"""Synthetic title evidence only. No library, provider or live model."""
import asyncio
import json
import sys
from types import SimpleNamespace

import pytest

from tests.v3.mediagovernor.test_catalog_names import db_row
from tests.v3.mediagovernor.test_source_translation import G, T, load_plugin_with_host_boundary, seeded


def concert(tmp_path, count=1, names=('River.Lane.Concert.2022.mkv',)):
    svc, _, _ = seeded(tmp_path, True)
    entries = [dict(storage='local', type='file', name=name, path='/fixture/' + name) for name in names]
    fp = G.fingerprint(entries)
    svc.ledger.upsert_object(dict(id='case', label='fixture', entries=entries, fingerprint=fp))
    rows = [db_row(i + 1, f'河畔演出{i}', 'River Lane Anniversary Concert', '2022', 'movie') for i in range(count)]
    svc.ledger.save_identity('case', 'candidate', fp, {}, rows, 'manual_database')
    refs = [G.stable_id('local', entry['path']) for entry in entries]
    svc._translator = T.SourceTranslator(lambda _: pytest.fail('do not ask a model to resolve catalog evidence'))
    return svc, fp, refs


@pytest.mark.parametrize('field', ['original_title', 'names', 'aliases'])
def test_platform_detail_match_is_scoped_and_never_saved(tmp_path, field):
    svc, fp, refs = concert(tmp_path, names=('River.Lane.Concert.2022.mkv', 'River.Lane.Concert.mkv'))
    before = svc.ledger.one('SELECT * FROM identities WHERE object_id=?', ('case',))
    calls = []
    def read(row):
        calls.append(row['media_id'])
        return {**row, field: 'River Lane Concert' if field == 'original_title' else ['River Lane Concert']}
    svc.adapter.media_info = read
    svc.translate_enabled = False
    for _ in range(2):
        reply = svc.translate_source('case', fp, refs)
        assert reply['detail_name_refs'] == [refs[0]]
        assert set(reply['catalog_names']) == {refs[0]}
        assert reply['catalog_names'][refs[0]]['title'] == '河畔演出0'
        assert not reply['ai_receipt']['model_called']
    assert calls == ['1']
    assert svc.ledger.one('SELECT * FROM identities WHERE object_id=?', ('case',)) == before
    assert not svc.adapter.preview_calls and not svc.adapter.rebuild_calls


@pytest.mark.parametrize('mode', ['timeout', 'budget', 'wrong_id', 'wrong_type', 'wrong_year', 'same_name'])
def test_competing_detail_cannot_silently_disappear(tmp_path, mode):
    svc, fp, refs = concert(tmp_path, 4 if mode == 'budget' else 2)
    calls = []
    def read(row):
        calls.append(row['media_id'])
        result = dict(row, aliases=['River Lane Concert'])
        if row['media_id'] != '1':
            if mode == 'timeout':
                raise TimeoutError('secret')
            result.update({'wrong_id': {'media_id': '9'}, 'wrong_type': {'media_type': 'tv'},
                           'wrong_year': {'year': '2001'}}.get(mode, {}))
        return result
    svc.adapter.media_info = read
    reply = svc.translate_source('case', fp, refs)
    assert not reply['catalog_names'] and not reply['comparison_keys']
    assert reply['status'] == ('ambiguous' if mode == 'same_name' else 'incomplete')
    assert len(calls) == (G.MAX_NAME_DETAILS if mode == 'budget' else 2)
    assert 'secret' not in str(reply)


@pytest.mark.parametrize('count,expected', [(1, True), (2, False)])
def test_similar_name_is_at_most_a_hint_even_when_model_abstains(tmp_path, count, expected):
    svc, fp, refs = concert(tmp_path, count)
    svc.adapter.media_info = lambda row: row
    svc._translator = T.SourceTranslator(lambda _: {})
    result = svc.translate_source('case', fp, refs)
    assert result['comparison_keys'] == ({refs[0]: 'themoviedb:1:movie'} if expected else {})
    assert not result['catalog_names'] and not result['translations']
    assert result['ai_receipt']['abstentions'] == 1
    assert not svc.translate_source('case', fp, refs)['ai_receipt']['model_called']


@pytest.mark.parametrize('body,outcome', [('{}', 'abstained'), ('not JSON', 'invalid_reply'), ('{"0":"剧名"}', 'translated')])
def test_model_usage_survives_parse_errors_but_is_never_recounted(monkeypatch, body, outcome):
    class Model:
        model_fields = {'max_tokens': {}}
        def model_copy(self, *, update): return self
        async def ainvoke(self, prompt):
            return SimpleNamespace(content=body, usage_metadata={'input_tokens': 20, 'output_tokens': 0,
                                   'total_tokens': -1, 'raw': 'secret'})
    async def get_llm(*, streaming, thinking_level, web_search_mode): return Model()
    helper = SimpleNamespace(get_llm=get_llm, extract_text_content=lambda value: value)
    monkeypatch.setitem(sys.modules, 'app.agent.llm.helper', SimpleNamespace(LLMHelper=helper))
    translator = T.SourceTranslator()
    source = {'private': ('River.Lane.mkv', False)}
    first, second = [translator.translate(source)['ai_receipt'] for _ in range(2)]
    assert first['outcome'] == outcome and first['model_called'] and first['model_seconds'] >= 0
    assert first['usage'] == {'input_tokens': 20, 'output_tokens': 0}
    assert second['outcome'] == ('cooldown' if outcome == 'invalid_reply' else 'cache')
    assert second['cached_abstentions'] == int(outcome == 'abstained')
    assert not second['model_called'] and second['usage'] is None and second['model_seconds'] is None
    assert not any(label in str(first) for label in ('secret', 'private', 'River', '剧名'))


def test_unavailable_model_before_invocation_is_not_a_call(monkeypatch):
    monkeypatch.setitem(sys.modules, 'app.agent.llm.helper', SimpleNamespace(LLMHelper=SimpleNamespace(get_llm=lambda: None)))
    receipt = T.SourceTranslator().translate({'one': ('River.mkv', False)})['ai_receipt']
    assert receipt['outcome'] == 'unsupported' and receipt['submitted'] == 0
    assert not receipt['model_called'] and receipt['usage'] is None


def test_stale_lookup_keeps_only_anonymous_diagnostics_in_log(tmp_path, monkeypatch):
    svc, fp, refs = seeded(tmp_path, True)
    def changed(terms):
        svc.ledger.execute("UPDATE objects SET status='REMOVED' WHERE id='case'")
        return {'0': '旧答案'}
    svc._translator = T.SourceTranslator(changed)
    log = []
    plugin = load_plugin_with_host_boundary().MediaGovernor()
    plugin._enabled, plugin._service = True, svc
    monkeypatch.setitem(sys.modules, 'app.sdk.logging', SimpleNamespace(logger=SimpleNamespace(info=log.append)))
    async def body(): return {'fingerprint': fp, 'file_refs': refs}
    result = asyncio.run(plugin.api_source_translation('case', SimpleNamespace(json=body)))
    assert result.success and result.data['status'] == 'stale' and not result.data['translations']
    assert len(log) == 1 and json.loads(log[0].split(' ', 2)[2]) == result.data['ai_receipt']
    assert result.data['ai_receipt']['model_called']
    assert all(v not in log[0] for v in [fp, *refs, 'The Show', '旧答案', 'case'])

@pytest.mark.parametrize('other', ['River Lane 2 Concert', 'River Lane West Concert', 'River Land East Concert'])
def test_different_part_or_edition_is_not_a_similar_hint(other):
    assert not G.related_name('River Lane East Concert', [other])
    assert not G.related_name('River Lane Concert', ['River Lane 2 Concert'])


def test_transient_detail_conflict_can_retry_and_disabled_ai_never_runs(tmp_path):
    svc, fp, refs = concert(tmp_path)
    svc.translate_enabled = False
    years = iter(['1998', '2022'])
    svc.adapter.media_info = lambda row: dict(row, year=next(years), aliases=['River Lane Concert'])
    first = svc.translate_source('case', fp, refs)
    assert not first['catalog_names'] and not first['comparison_keys']
    assert svc.translate_source('case', fp, refs)['detail_name_refs'] == refs
