"""翻译授权、成本、外发最小化与原文件隔离；模型均为本地合成替身。"""
import asyncio
import json
import sys
import threading
from types import SimpleNamespace

import pytest

from tests.v3.mediagovernor.test_v5 import FakeAdapter, G, load_plugin_with_host_boundary
from mediagovernor_v5_test import source_translation as T


@pytest.mark.parametrize('name', [
    '../Private/Film.2020.mkv', 'my@email.example.mkv', 'www.example.org.Movie.mkv', 'private.xyz.Title.mkv',
    'Movie.[api_key-xyz].mkv', 'abc123456789012345678901234567890.mkv', '纯中文.S01E01.1080p.mkv',
    '1923.S01E01.2160p.mkv', '1984.1080p.mkv', 'Movie.\nsecret.mkv', '123456789.mkv', 'poster.exe',
])
def test_private_non_title_or_uncertain_names_are_not_sent(name):
    assert T.title_segments(name) == ()


def seeded(tmp_path, enabled=False):
    service = G.GovernorService(tmp_path, FakeAdapter(), ai_enabled=True, translate_enabled=enabled)
    entries = [{'storage': 'local', 'type': 'file', 'path': '/fixture/private/' + name, 'name': name}
               for name in ('The.Show.S01E01.Early.Days.2160p.AMZN-GROUP.mkv', 'The.Show.S01E02.Later.Days.1080p-GROUP.mkv')]
    fp = G.fingerprint(entries)
    service.ledger.upsert_object({'id': 'case', 'label': 'private', 'entries': entries, 'fingerprint': fp})
    return service, fp, [G.stable_id('local', entry['path']) for entry in entries]


def test_disabled_default_even_when_search_word_ai_enabled_and_foreign_refs_send_nothing(tmp_path):
    service, fp, refs = seeded(tmp_path)
    def forbidden(_): pytest.fail('no model call expected')
    service._translator = T.SourceTranslator(forbidden)
    assert service.translate_source('case', fp, refs)['status'] == 'disabled'
    service.translate_enabled = True
    assert service.translate_source('case', fp + 'x', refs)['status'] == 'stale'
    assert service.translate_source('case', fp, refs + ['0' * 24])['status'] == 'stale'
    assert service.translate_source('case', fp, ['private title'])['status'] == 'invalid'
    assert service.translate_source('case', fp, refs * 251)['status'] == 'invalid'
    service.ledger.execute("UPDATE objects SET status='REMOVED' WHERE id='case'")
    assert service.translate_source('case', fp, refs)['status'] == 'stale'


def test_scoped_deduped_terms_cache_and_no_governance_writes(tmp_path):
    service, fp, refs = seeded(tmp_path, True)
    calls = []
    def invoke(terms):
        calls.append(terms)
        return {'0': '小剧场', '1': '早年', '2': '往后'}
    service._translator = T.SourceTranslator(invoke)
    before = service.ledger.one('SELECT * FROM objects WHERE id=?', ('case',))
    expected = {refs[0]: '小剧场 · 早年', refs[1]: '小剧场 · 往后'}
    for _ in range(2): assert service.translate_source('case', fp, refs)['translations'] == expected
    assert calls == [['The Show', 'Early Days', 'Later Days']]
    assert service.ledger.one('SELECT * FROM objects WHERE id=?', ('case',)) == before
    assert not service.ledger.query('SELECT * FROM identities')
    assert not service.adapter.preview_calls and not service.adapter.rebuild_calls


def test_stale_after_model_answer_discarded(tmp_path):
    service, fp, refs = seeded(tmp_path, True)
    def change(_):
        service.ledger.execute("UPDATE objects SET fingerprint='changed' WHERE id='case'")
        return {'0': '旧名'}
    service._translator = T.SourceTranslator(change)
    assert service.translate_source('case', fp, refs)['translations'] == {}


def test_partial_cache_next_click_budget_and_empty_translation():
    calls, now = [], [100.0]
    def invoke(terms):
        calls.append(terms)
        return {str(i): '标题' for i in range(len(terms))}
    translator = T.SourceTranslator(invoke, lambda: now[0])
    names = {str(i): (f'Alpha {i}.mkv', False) for i in range(110)}
    assert translator.translate(names)['remaining'] == 98
    for _ in range(7): assert translator.translate(names)['status'] == 'partial'
    assert translator.translate(names)['status'] == 'budget'
    assert len(calls) == 8 and all(len(call) == 12 for call in calls)
    now[0] += 3600
    assert translator.translate(names)['remaining'] == 2
    assert translator.translate(names)['remaining'] == 0
    assert len(set(term for call in calls for term in call)) == 110
    blank = T.SourceTranslator(lambda _: {})
    assert blank.translate({'a': ('Title.mkv', False)})['status'] == 'no_translation'
    blank._invoke = lambda _: pytest.fail('skipped title was already read')
    assert blank.translate({'b': ('Title.2022.mkv', False)})['status'] == 'no_translation'


@pytest.mark.parametrize('status,code,expected', [(429, None, 'rate_limited'), (429, 'insufficient_quota', 'quota'), (402, None, 'quota'), (403, None, 'auth'), (503, None, 'unavailable')])
def test_provider_error_not_exposed_and_no_retry(status, code, expected):
    error = ValueError('private-secret'); error.status_code = status; error.body = {'error': {'code': code}}
    def fail(_): raise error
    t = T.SourceTranslator(fail)
    assert t.translate({'a': ('Alpha.mkv', False)})['status'] == expected
    t._invoke = lambda _: pytest.fail('must respect cooldown')
    reply = t.translate({'a': ('Alpha.mkv', False)})
    assert reply['status'] == expected and 'private-secret' not in str(reply)


@pytest.mark.parametrize('response', [{'1': '错误编号'}, {'0':'<b>名称</b>'}, {'0':'English'}, {'0': {'data': '不是标题'}}, ['标题']])
def test_model_cannot_inject_into_view_or_cache(response):
    t = T.SourceTranslator(lambda _: response)
    assert t.translate({'a': ('Alpha.mkv', False)})['translations'] == {}
    assert not t._cache


def test_quick_second_click_never_queues_second_external_call():
    running, release = threading.Event(), threading.Event()
    def invoke(_):
        running.set(); assert release.wait(2); return {'0': '标题'}
    t = T.SourceTranslator(invoke)
    source = {'a': ('Alpha.mkv', False)}
    worker = threading.Thread(target=t.translate, args=(source,)); worker.start()
    try:
        assert running.wait(2) and t.translate(source)['status'] == 'busy'
    finally:
        release.set(); worker.join(2)


def test_host_prompt_only_contains_title_tokens_and_bounded_output(monkeypatch):
    calls = []
    class Model:
        model_fields = {'max_output_tokens': {}}
        def model_copy(self, *, update): calls.append(update); return self
        async def ainvoke(self, prompt): calls.append(prompt); return SimpleNamespace(content='{"0":"译文"}')
    class Helper:
        @staticmethod
        async def get_llm(*, streaming, thinking_level, web_search_mode):
            calls.append((streaming, thinking_level, web_search_mode)); return Model()
        @staticmethod
        async def close_llm(model): calls.append(type(model).__name__)
        extract_text_content = staticmethod(lambda value: value)
    monkeypatch.setitem(sys.modules, 'app.agent.llm.helper', SimpleNamespace(LLMHelper=Helper))
    assert T._invoke(['English Title']) == {'0': '译文'}
    assert calls[:2] == [(False, 'off', 'disabled'), {'max_output_tokens': 512}]
    assert json.loads(calls[2].split('\n')[-1]) == {'0': 'English Title'} and calls[3] == 'Model'


def test_api_rejects_free_text_and_reports_no_paid_call_when_off():
    plugin = load_plugin_with_host_boundary().MediaGovernor(); plugin.init_plugin({'enabled': True})
    class Req:
        def __init__(self, data): self.data = data
        async def json(self): return self.data
    def send(data): return asyncio.run(plugin.api_source_translation('test', Req(data)))
    assert not send({'fingerprint': 'fp', 'file_refs': [], 'text': 'unexpected'}).success
    assert send({'fingerprint': 'fp', 'file_refs': []}).data['status'] == 'disabled'
    assert not plugin._service.status()['translate_enabled']


def test_registered_root_title_shares_the_same_budget_and_never_sends_parent_or_candidate(tmp_path):
    service, fp, refs = seeded(tmp_path, True)
    raw = json.loads(service.ledger.one('SELECT source_json FROM objects WHERE id=?', ('case',))['source_json'])
    raw['root'] = {'type': 'dir', 'path': '/fixture/private/The.Show.2160p'}
    service.ledger.upsert_object(raw)
    calls = []
    def invoke(terms):
        calls.append(terms)
        return {str(i): '译注' for i in range(len(terms))}
    service._translator = T.SourceTranslator(invoke)
    assert service.translate_source('case', fp, [], include_title=False)['status'] == 'invalid'
    assert service.translate_source('case', fp, [], include_title=True)['translations'] == {'@title': '译注'}
    assert service.translate_source('case', fp, refs[:1], include_title=True)['translations'] == {'@title': '译注', refs[0]: '译注'}
    assert calls == [['The Show'], ['Early Days']]
