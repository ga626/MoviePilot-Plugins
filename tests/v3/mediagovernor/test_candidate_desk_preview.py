"""Read-only candidate previews are bound to the selected source and do not save an identity."""
import json

import pytest

from tests.v3.mediagovernor.test_v5 import G, FakeAdapter


def desk(tmp_path):
    host = FakeAdapter()
    svc = G.GovernorService(tmp_path / 'ledger', host)
    root = {'storage': 'local', 'path': '/fixture/download/collection', 'type': 'dir'}
    entries = [{'type': 'file', 'storage': 'local', 'path': root['path'] + '/' + name, 'name': name.split('/')[-1]} for name in
               ('A/title.mkv', 'B/title.mkv', 'B/title.en.srt', 'extras/trailer.mkv')]
    obj = {'id': 'one', 'label': 'Collection', 'complete': True, 'root': root, 'entries': entries, 'fingerprint': G.fingerprint(entries)}
    choices = [{'media_source': 'themoviedb', 'media_id': str(i), 'title': title, 'media_type': 'movie'} for i, title in ((100, 'A Film'), (101, 'Another Film'))]
    svc.ledger.upsert_object(obj)
    svc.ledger.save_identity('one', 'candidate', obj['fingerprint'], {}, choices, 'needs_user_confirmation')
    def host_preview(source, selected, candidate):
        host.preview_calls += 1
        items = [{'source': row['path'], 'target': '/fixture/library/Films/' + candidate['title'] + '/' + row['path'].split('/')[-2] + '.mkv', 'success': True} for row in selected]
        return {'items': items, 'summary': {'total': len(items), 'failed': 0}}
    host.preview_files = host_preview
    return svc, host, obj, choices


def test_desk_shows_same_name_in_two_folders_and_uses_only_selected_candidate(tmp_path):
    svc, host, obj, candidates = desk(tmp_path)
    detail = svc.detail('one')
    assert detail['source_root_name'] == 'collection'
    files = detail['files']
    assert [f['relative_parts'] for f in files[:2]] == [['A', 'title.mkv'], ['B', 'title.mkv']]
    assert files[0]['ref'] != files[1]['ref'] and files[0]['name'] == files[1]['name']
    assert [f['role'] for f in files] == ['video', 'video', 'attachment', 'sample']
    def snapshot():
        return {table: svc.ledger.query(f'SELECT * FROM {table}') for table in ('objects', 'identities', 'memberships', 'observations', 'jobs')}
    before = snapshot()
    for c in candidates:
        key = G.identity_key(c)
        answer = svc.candidate_preview('one', obj['fingerprint'], key)
        assert answer['candidate_key'] == key and answer['status'] == 'ready'
        assert answer['rows'][1]['target_parts'] == ['Films', c['title'], 'B.mkv']
        assert [r['ref'] for r in answer['rows']] == [f['ref'] for f in files]
        assert [r['status'] for r in answer['rows']] == ['planned', 'planned', 'not_applicable', 'not_applicable']
        assert '/fixture' not in json.dumps(answer)
    subset = svc.candidate_preview('one', obj['fingerprint'], G.identity_key(candidates[0]), [files[1]['ref']])
    assert [r['ref'] for r in subset['rows']] == [files[1]['ref']]
    assert snapshot() == before and host.rebuild_calls == [] and host.preview_calls == 3


@pytest.mark.parametrize('field,value', [('fingerprint', 'stale'), ('candidate_key', 'new:100:movie'), ('file_refs', []), ('file_refs', ['stale']), ('mapping', {'season': -1})])
def test_rejects_stale_or_invalid_input_before_host_call(tmp_path, field, value):
    svc, host, obj, choices = desk(tmp_path)
    params = {'object_id': 'one', 'fingerprint': obj['fingerprint'], 'candidate_key': G.identity_key(choices[0]), field: value}
    with pytest.raises(ValueError):
        svc.candidate_preview(**params)
    assert host.preview_calls == 0


@pytest.mark.parametrize('bad', ['foreign', 'colliding_target', 'wrong_storage', 'escaped', 'timeout', 'removed', 'missing'])
def test_bad_results_never_leak_or_show_the_wrong_folder(tmp_path, bad):
    svc, host, obj, choices = desk(tmp_path)
    original = host.preview_files
    def bad_host(src, selected, identity):
        if bad == 'timeout':
            raise TimeoutError('/private/secret')
        answer = original(src, selected, identity)
        a, b = answer['items']
        if bad == 'foreign': a['source'] = '/private/foreign'
        if bad == 'colliding_target': b['target'] = a['target']
        if bad == 'wrong_storage': a['target_storage'] = 'other'
        if bad == 'escaped': a['target'] = '/fixture/library/../private/secret'
        if bad == 'missing': del a['target']
        if bad == 'removed': svc.ledger.execute("UPDATE objects SET status='REMOVED' WHERE id='one'")
        return answer
    host.preview_files = bad_host
    if bad == 'removed':
        with pytest.raises(ValueError, match='已变化'): svc.candidate_preview('one', obj['fingerprint'], G.identity_key(choices[0]))
        return
    result = svc.candidate_preview('one', obj['fingerprint'], G.identity_key(choices[0]))
    assert result['status'] == ('partial' if bad in ('wrong_storage', 'escaped', 'missing') else 'unavailable')
    assert result['rows'][0]['target_parts'] == []
    assert 'private' not in json.dumps(result)


def test_details_only_for_registered_candidate_and_returned_identity(tmp_path):
    svc, host, obj, choices = desk(tmp_path)
    first, other = choices
    key = G.identity_key(first)
    reads = []
    def detail(c):
        reads.append(G.identity_key(c))
        return {**first, "release_date": "2024-09-02", "overview": "一个故事",
                "directors": [{"name": "Example", "other": "private"}], "private": "omit"}
    host.media_info = detail
    for fp, k in [('expired', key), (obj['fingerprint'], 'douban:100:movie')]:
        with pytest.raises(ValueError):
            svc.candidate_details('one', fp, k)
    assert not reads
    before = svc.ledger.one("SELECT * FROM identities WHERE object_id=?", ('one',))
    receipt = svc.candidate_details('one', obj['fingerprint'], key)
    assert reads == [key] and receipt['candidate_key'] == key
    assert receipt['record']['directors'] == ['Example'] and receipt['record']['overview'] == '一个故事'
    assert 'private' not in json.dumps(receipt)
    assert svc.ledger.one("SELECT * FROM identities WHERE object_id=?", ('one',)) == before
    host.media_info = lambda _: other
    with pytest.raises(ValueError):
        svc.candidate_details('one', obj['fingerprint'], key)
    def removed(_):
        svc.ledger.execute("UPDATE objects SET status='REMOVED' WHERE id='one'")
        return first
    host.media_info = removed
    with pytest.raises(ValueError):
        svc.candidate_details('one', obj['fingerprint'], key)


def test_unknown_source_scope_cannot_supply_a_fake_tree_or_target(tmp_path):
    svc, host, obj, choices = desk(tmp_path)
    for index, row in enumerate(obj['entries'][:2]):
        row['path'] = ('/fixture/download/other/Film.mkv', '/fixture/download/collection/../Film.mkv')[index]
    obj['fingerprint'] = G.fingerprint(obj['entries'])
    svc.ledger.upsert_object(obj)
    svc.ledger.save_identity('one', 'candidate', obj['fingerprint'], {}, choices, 'needs_user_confirmation')
    assert all(not file['relative_parts'] for file in svc.detail('one')['files'][:2])
    result = svc.candidate_preview('one', obj['fingerprint'], G.identity_key(choices[0]))
    assert result['status'] == 'unavailable' and host.preview_calls == 0


def test_legacy_host_timeout_keeps_only_previously_completed_exact_files(tmp_path):
    svc, host, obj, choices = desk(tmp_path)
    host.supports_selected_preview = lambda: False
    def individual(src, _candidate):
        assert src['_governor_exact_file'] is True
        host.preview_calls += 1
        if host.preview_calls == 2:
            raise TimeoutError('injected')
        return {'summary': {'total': 1}, 'items': [{'source': src['path'], 'target': '/fixture/library/Films/A.mkv', 'success': True}]}
    host.preview = individual
    result = svc.candidate_preview('one', obj['fingerprint'], G.identity_key(choices[0]))
    assert result['status'] == 'partial' and [r['status'] for r in result['rows'][:2]] == ['planned', 'unavailable']


@pytest.mark.parametrize('sibling', [False, True])
def test_disc_preview_reports_only_whole_folder_and_does_not_traverse_leaves(tmp_path, sibling):
    svc, host, obj, choices = desk(tmp_path)
    root = obj['root']
    marker = {'name': 'BDMV', 'path': root['path'] + '/BDMV', 'storage': 'local', 'type': 'dir'}
    obj.update(entries=[marker], fingerprint=G.fingerprint([marker]), disc_title='One movie')
    svc.ledger.upsert_object(obj)
    svc.ledger.save_identity('one', 'candidate', obj['fingerprint'], {}, choices, 'needs_user_confirmation')
    host.present[root['path']] = root
    listed = []
    def list_directory(value):
        listed.append(value['path'])
        assert value['path'] == root['path']
        return [marker, {'name': 'Second', 'type': 'dir', 'storage': 'local', 'path': root['path'] + '/Second'}] if sibling else [marker]
    host.list_dir = list_directory
    host.preview_value = {'summary': {'total': 1}, 'items': [{'source': root['path'], 'target': '/fixture/library/Films/A disc', 'success': True}]}
    result = svc.candidate_preview('one', obj['fingerprint'], G.identity_key(choices[0]))
    assert listed == [root['path']]
    assert result['status'] == ('unavailable' if sibling else 'ready')
    assert host.preview_calls == (0 if sibling else 1)
    if not sibling:
        assert result['rows'][0]['target_parts'] == ['Films', 'A disc'] and '整张原盘' in result['rows'][0]['message']


def test_season_conflict_describes_only_the_affected_file(tmp_path):
    svc, host, obj, choices = desk(tmp_path)
    for index, row in enumerate(obj['entries'][:2], start=1):
        row['name'] = f'Tides.S01E0{index}.mkv'
        row['path'] = obj['root']['path'] + '/' + row['name']
    obj['fingerprint'] = G.fingerprint(obj['entries'])
    svc.ledger.upsert_object(obj)
    choice = {**choices[0], 'media_type': 'tv'}
    svc.ledger.save_identity('one', 'candidate', obj['fingerprint'], {}, [choice], 'needs_user_confirmation')
    def preview(_source, files, _candidate):
        return {'summary': {'total': 2, 'failed': 0}, 'items': [
            {'source': row['path'], 'target': f'/fixture/library/Tides/Tides.S01E{episode:02d}.mkv',
             'success': True} for row, episode in zip(files, [3, 2])]}
    host.preview_files = preview
    result = svc.candidate_preview('one', obj['fingerprint'], G.identity_key(choice))
    assert result['status'] == 'partial'
    assert result['rows'][0]['status'] == 'planned'
    assert result['rows'][0]['message'] == '原文件为第 1 季 第 1 集，预览为第 1 季 第 3 集。'
    assert result['rows'][1]['message'] == ''


def test_display_destinations_distinguish_duplicate_library_names_and_prefer_deepest_root():
    libraries = [{'storage': 'local', 'path': '/fixture/a/TV'}, {'storage': 'local', 'path': '/fixture/b/TV'}, {'storage': 'remote', 'path': '/fixture'}, {'storage': 'local', 'path': '/fixture'}]
    assert G.review_destination({'target': '/fixture/b/TV/Show/episode.mkv'}, libraries) == ('TV（2）', ['Show', 'episode.mkv'])
    assert G.review_destination({'target': '/fixture/b/TV/Show/episode.mkv', 'target_storage': 'other'}, libraries) == ('', [])


def test_api_only_accepts_bound_ids_and_discards_exception_details(tmp_path):
    import asyncio
    from tests.v3.mediagovernor.test_v5 import load_plugin_with_host_boundary
    module = load_plugin_with_host_boundary()
    plugin = module.MediaGovernor()
    svc, host, obj, choices = desk(tmp_path)
    plugin._service, plugin._enabled = svc, True
    class Body:
        def __init__(self, data): self.data = data
        async def json(self): return self.data
    body = {'object_id': 'one', 'fingerprint': obj['fingerprint'], 'candidate_key': G.identity_key(choices[0])}
    assert not asyncio.run(plugin.api_identity_preview(Body({**body, 'path': '/forbidden/arbitrary'}))).success
    assert host.preview_calls == 0
    result = asyncio.run(plugin.api_identity_preview(Body(body)))
    assert result.success and result.data['candidate_key'] == body['candidate_key']
    plugin._enabled = False
    assert not asyncio.run(plugin.api_identity_preview(Body(body))).success and host.preview_calls == 1


def test_entire_mixed_title_container_never_sent_for_one_candidate_without_members(tmp_path):
    svc, host, obj, choices = desk(tmp_path)
    for row, name in zip(obj['entries'][:2], ('Beacon.2021.1080p.mkv', 'Island.2010.1080p.mkv')):
        row['path'] = row['path'].rsplit('/', 1)[0] + '/' + name
        row['name'] = name
    obj['fingerprint'] = G.fingerprint(obj['entries'])
    svc.ledger.upsert_object(obj)
    svc.ledger.save_identity('one', 'candidate', obj['fingerprint'], {}, choices, 'needs_user_confirmation')
    key = G.identity_key(choices[0]); detail = svc.detail('one')
    assert detail['digest']['membership_review_required']
    with pytest.raises(ValueError, match='先选择'):
        svc.candidate_preview('one', obj['fingerprint'], key)
    assert host.preview_calls == 0
    ref = detail['files'][1]['ref']
    result = svc.candidate_preview('one', obj['fingerprint'], key, [ref])
    assert [row['ref'] for row in result['rows']] == [ref] and host.preview_calls == 1
