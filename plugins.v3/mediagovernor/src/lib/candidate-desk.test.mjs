import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nameReceipt, candidateOptions, searchFeedback, candidateFacts, candidateKey, candidateList, folderRows, inventoryTree, optionLabel, pathParts, scopeFiles, sourceFiles } from './candidate-desk.js'

test('same-title records with different database identities remain individually selectable', () => {
  const c = { title: '潮汐', year: '2022', media_type: 'tv', media_source: 'tmdb', media_id: '14', original_title: 'Tides', aliases: ['Tides', '海潮'], genres: [{ name: '剧情' } ] }
  const movie = { ...c, year: '2010', media_type: 'movie', media_id: '21' }
  const list = candidateList([c, movie, { ...c, media_source: 'the_movie_db' }], c)
  assert.deepEqual(list.map(candidateKey), ['themoviedb:14:tv', 'themoviedb:21:movie'])
  assert.notEqual(optionLabel(c), optionLabel(movie))
  assert.deepEqual(candidateFacts(c), [['原名', 'Tides'], ['别名', '海潮'], ['题材', '剧情']])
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

test('one title receipt keeps its provenance and leaves unanswered lookups retryable', () => {
  const receipt = { catalog_names: { a: { source: 'TMDB', title: '潮汐' } }, translations: { a: '错名', b: '海岸' },
    search_terms: { a: 'Tides' }, ambiguous_refs: ['mix'], done_refs: ['none'] }
  assert.deepEqual(nameReceipt(receipt, 'a'), { name: '潮汐', source: 'TMDB', note: '', query: 'Tides', done: true })
  assert.equal(nameReceipt(receipt, 'b').source, 'AI 建议')
  assert.match(nameReceipt(receipt, 'mix').note, /同名/)
  assert.equal(nameReceipt(receipt, 'none').name, '')
  assert.equal(nameReceipt(receipt, 'none').done, true)
  assert.equal(nameReceipt(receipt, 'unanswered').done, false)
})

test('identical candidate labels stay distinguishable without showing IDs for ordinary titles', () => {
  const row = { title: '潮汐', original_title: 'Tides', year: '2022', media_source: 'douban', media_type: 'tv', media_id: '10' }
  const other = { ...row, media_id: '11' }
  assert.match(candidateOptions([row])[0].label, /潮汐 \/ Tides · 2022 · 剧集 · 豆瓣$/)
  assert.deepEqual(candidateOptions([row, other]).map(r => r.label.slice(-7)), ['（条目 10）','（条目 11）'])
})
