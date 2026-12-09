import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyNameReceipt, pendingNameRefs, searchFeedback, candidateFacts, candidateKey, candidateList, folderRows, inventoryTree, optionLabel, pathParts, scopeFiles, sourceFiles } from './candidate-desk.js'

test('same-title records with different database identities remain individually selectable', () => {
  const c = { title: '潮汐', year: '2022', media_type: 'tv', media_source: 'tmdb', media_id: '14', original_title: 'Tides', aliases: ['Tides', '海潮'], genres: [{ name: '剧情' } ] }
  const movie = { ...c, year: '2010', media_type: 'movie', media_id: '21' }
  const list = candidateList([c, movie, { ...c, media_source: 'the_movie_db' }], c)
  assert.deepEqual(list.map(candidateKey), ['themoviedb:14:tv', 'themoviedb:21:movie'])
  assert.notEqual(optionLabel(c), optionLabel(movie))
  assert.deepEqual(candidateFacts(c), [['原名', 'Tides'], ['别名', '海潮'], ['类别', '剧情'], ['数据库', 'TMDB #14']])
})

test('source list uses confirmed relative components; two equal basenames in distinct subfolders never become the same row', () => {
  const files = sourceFiles([
    { ref: '2', name: 'episode.mkv', relative_parts: ['Season 2', 'episode.mkv'] },
    { ref: '1', name: 'episode.mkv', relative_parts: ['Season 1', 'episode.mkv'] },
    { ref: '0', name: 'ZZ', kind: 'dir', relative_parts: ['ZZ'] },
    { ref: 'other', name: 'D:\\private\\orphan.mkv', relative_parts: ['..', 'private', 'orphan.mkv'] }
  ])
  assert.equal(files.at(-1).located, false)
  assert.deepEqual(files.at(-1).parts, ['orphan.mkv'])
  const tree = inventoryTree(files)
  assert.deepEqual(folderRows(tree, []).map(r => r.name), ['Season 1', 'Season 2', 'ZZ', 'orphan.mkv'])
  assert.deepEqual(folderRows(tree, ['Season 1']).map(r=>r.ref), ['1'])
  assert.deepEqual(folderRows(tree, ['ZZ']), [])
  assert.deepEqual(scopeFiles(files, ['Season 2'], '1'), [])
  assert.deepEqual(scopeFiles(files, ['Season 2'], '2').map(r=>r.ref), ['2'])
  for (const unsafe of [['C:', 'a'], ['mount/other', 'b'], ['\\unc'], ['a', '..'], ['','x']]) assert.deepEqual(pathParts(unsafe), [])
})

test('same-title candidates can be compared by synopsis and current search is distinct from old candidates', () => {
  assert.deepEqual(candidateFacts({title:'灯塔', media_source:'tmdb', media_id:'1',overview:'海岸的故事。'}).at(-1), ['简介','海岸的故事。'])
  assert.match(searchFeedback({search_result:{matched:0, shown_current:0},candidates:[{}]}), /之前的候选/)
  assert.match(searchFeedback({search_result:{matched:19, shown_current:12}}), /19 部.*12 部/)
})

test('only current, answered titles are marked complete; uncertainty can be retried', () => {
  const data = applyNameReceipt({status: 'partial', done_refs: ['raw','foreign'], catalog_names: {a: {source: 'TMDB', title:'中文片名'}},
    ambiguous_refs: ['mix'], translations: {a: '低优先级', b: '建议片名', mix: '错误',foreign: '忽略'}, search_terms: {mix:'Original', foreign:'Ignored'}},
  ['a','b','raw','mix','pending'])
  assert.deepEqual(data.display, {a:'TMDB 候选名 · 中文片名', b:'AI 建议 · 建议片名', mix:'有同名候选，请比较年份和类型。'})
  assert.deepEqual(data.queries, {mix:'Original'})
  assert.deepEqual([...data.done].sort(), ['a','b','mix','raw'])
})

test('more than 500 unanswered files rotate between user requests', () => {
  const rows = Array.from({length:1002}, (_, i) => ({ref:String(i)}))
  const visits = new Map(), done = new Set(['0'])
  const seen = new Set()
  for (let click = 1; click <= 3; click++) {
    const batch = pendingNameRefs(rows, done, visits).slice(0,500)
    for (const id of batch) { seen.add(id); visits.set(id,click) }
  }
  assert.equal(seen.size, 1001)
  assert.equal(seen.has('0'), false)
})
