import pytest

from tests.v3.mediagovernor.test_source_translation import seeded
from tests.v3.mediagovernor.test_v5 import G


def db_row(media_id, title, orig='The Show', year='2020', kind='tv'):
    return dict(media_id=str(media_id), media_source='themoviedb', title=title, original_title=orig,
                year=year, media_type=kind)


@pytest.mark.parametrize('enabled', [True, False])
def test_catalog_name_served_for_episodes_without_model(tmp_path, enabled):
    service, fp, refs = seeded(tmp_path, enabled)
    rows = [db_row(1, '剧名'), db_row(2, '同名电影', kind='movie')]
    service.ledger.save_identity('case', 'candidate', fp, {}, rows, 'manual_database')
    service._translator.translate = lambda _: pytest.fail('catalog match should be free')
    reply = service.translate_source('case', fp, refs)
    assert reply['translations'] == {}
    assert reply['catalog_names'] == dict.fromkeys(refs, {'title': '剧名', 'source': 'TMDB', 'media_id': '1', 'media_type': 'tv'})
    assert set(reply['done_refs']) == set(refs)
    assert service.ledger.one('SELECT state FROM identities WHERE object_id=?', ('case',))['state'] == 'candidate'


def test_ambiguous_names_do_not_fall_back_to_guess_and_are_order_independent(tmp_path):
    service, fp, refs = seeded(tmp_path, True)
    service._translator.translate = lambda _: pytest.fail('ambiguous records need user comparison')
    rows = [db_row(1, '旧剧'), db_row(2, 'The Show', year='2024')]
    for order in (rows, list(reversed(rows))):
        service.ledger.save_identity('case', 'candidate', fp, {}, order, 'manual_database')
        reply = service.translate_source('case', fp, refs)
        assert reply['catalog_names'] == reply['translations'] == {}
        assert set(reply['ambiguous_refs']) == set(refs)
        assert reply['search_terms'] == dict.fromkeys(refs, 'The Show')


def test_exact_name_year_type_and_script():
    candidates = [db_row(1, '旧片', year='1990'), db_row(2, '新片', year='2020')]
    works = {'a': G.source_work_title('The.Show.2020.S01E01.mkv'), 'b': G.source_work_title('Other.Show.mkv')}
    found, ambiguous = G.catalog_work_names(works, candidates)
    assert set(found) == {'a'} and found['a']['title'] == '新片' and not ambiguous
    works = {'a': G.source_work_title('1923.S01E01.mkv')}
    assert G.catalog_work_names(works, [db_row(3, '1923', orig='1923')])[0]['a']['title'] == '1923'
    for text in ['日本の映画', '한글電影', '劇場版']:
        rows = [dict(db_row(6, text, orig=text), aliases=['The Show'])]
        assert not G.catalog_work_names({'a': G.source_work_title('The.Show.mkv')}, rows)[0]


def test_older_candidate_list_does_not_supply_names(tmp_path):
    service, fp, refs = seeded(tmp_path, False)
    service.ledger.save_identity('case', 'candidate', 'old-basis', {}, [db_row(1, '旧名')], 'manual_database')
    assert not service.translate_source('case', fp, refs)['catalog_names']
