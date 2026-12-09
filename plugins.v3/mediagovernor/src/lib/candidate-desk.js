// Display helpers only. A folder path never supplies an identity or a predicted target.
export function candidateKey (candidate) {
  const rawSource = String(candidate?.media_source || '').toLowerCase()
  const source = ['tmdb', 'the_movie_db'].includes(rawSource) ? 'themoviedb' : rawSource
  const id = String(candidate?.media_id ?? '').trim()
  const type = ({ movie: 'movie', '电影': 'movie', tv: 'tv', '电视剧': 'tv', '电视': 'tv' })[String(candidate?.media_type || candidate?.type || '').toLowerCase()] || 'unknown'
  return source && id ? `${source}:${id}:${type}` : ''
}
export const typeLabel = type => ({ movie: '电影', tv: '剧集', '电影': '电影', '电视剧': '剧集' })[type] || '类型未知'
export const candidateTitle = c => c?.title || c?.original_title || '未提供名称'
export function optionLabel (c) { return `${candidateTitle(c)} · ${c.year || '年份未知'} · ${typeLabel(c.media_type)} · #${c.media_id}` }
export function candidateList (rows, active) {
  const entries = [...(active ? [active] : []), ...(Array.isArray(rows) ? rows : [])]
  return [...new Map(entries.filter(c => candidateKey(c)).map(c => [candidateKey(c), c])).values()]
}
export function candidateFacts (c) {
  if (!c) return []
  const names = [...new Set((Array.isArray(c.aliases) ? c.aliases : []).filter(s => typeof s === 'string' && s && s !== c.title && s !== c.original_title))]
  const genres = (Array.isArray(c.genres) ? c.genres : []).map(v => typeof v === 'string' ? v : v?.name).filter(v => typeof v === 'string' && !/^\d+$/.test(v))
  const sources = { themoviedb: 'TMDB', tmdb: 'TMDB', the_movie_db: 'TMDB', douban: '豆瓣' }
  return [['原名', c.original_title], ['别名', names.slice(0, 4).join('、')], ['类别', [c.category, ...genres].filter(Boolean).join(' · ')], ['数据库', `${sources[String(c.media_source).toLowerCase()] || c.media_source} #${c.media_id}`], ['简介', typeof c.overview === 'string' ? c.overview.slice(0,320) : '']].filter(([, v]) => v)
}

export function inventoryTree (files) {
  const root = { dirs: new Map(), files: [] }
  for (const file of files) {
    let parent = root
    for (const part of file.directory ? file.parts : file.parts.slice(0, -1)) {
      if (!parent.dirs.has(part)) parent.dirs.set(part, { dirs: new Map(), files: [] })
      parent = parent.dirs.get(part)
    }
    if (file.directory) parent.record = file
    else parent.files.push(file)
  }
  return root
}
export function folderAt (tree, parts) {
  let folder = tree
  for (const part of parts) { folder = folder.dirs.get(part); if (!folder) return null }
  return folder
}
export const sortedNames = (a,b) => a.localeCompare(b, 'zh-Hans', { numeric: true })
export function folderRows (tree, path) {
  const f = folderAt(tree, path)
  return f ? [...[...f.dirs.keys()].sort(sortedNames).map(name => ({ ...f.dirs.get(name).record, key: `dir:${name}`, name, folder: true })),
    ...[...f.files].sort((a,b) => sortedNames(a.name,b.name)).map(file => ({ ...file, key: `file:${file.ref}` }))] : []
}
// Only server-confirmed components may become folders. Never recover a hierarchy from an absolute path.
export function pathParts (value) {
  if (!Array.isArray(value) || !value.length || value.some(p => typeof p !== 'string' || !p || p === '.' || p === '..' || /[\\/\u0000-\u001f]/.test(p) || /^[A-Za-z]:/.test(p))) return []
  return value.slice()
}
export function sourceFiles (rows) {
  return (Array.isArray(rows) ? rows : []).filter(row => typeof row?.ref === 'string' && row.ref).map(row => {
    const relative = pathParts(row.relative_parts)
    const fallback = String(row.name || '').split(/[\\/]/).filter(Boolean).pop()
    const name = relative.at(-1) || fallback || '未记录文件名'
    return { ref: row.ref, parts: relative.length ? relative : [name], located: Boolean(relative.length), name, directory: row.kind === 'dir', role: row.role }
  })
}
export function scopeFiles (files, directory, focusedRef) {
  return files.filter(f => (!focusedRef || f.ref === focusedRef) && directory.every((part, i) => i < f.parts.length - (f.directory ? 0 : 1) && f.parts[i] === part))
}

export function searchFeedback (result) {
  const r = result?.search_result
  if (!Number.isInteger(r?.matched) || !Number.isInteger(r?.shown_current)) return '查询完成。可以在菜单中比较候选。'
  if (!r.matched) return result.candidates?.length ? '这次没有搜到匹配作品。菜单保留了之前的候选，可以换个关键词再查。' : '这次没有搜到匹配作品。可以换个片名、原名或关键词再查。'
  if (r.shown_current < r.matched) return `这次找到 ${r.matched} 部，菜单先列出 ${r.shown_current} 部。可以加上年份或换一个更具体的片名。`
  return `这次找到 ${r.shown_current} 部${result.candidates?.length > r.shown_current ? '，排在之前的候选前面' : ''}。`
}


// Prioritize untouched refs across pages. Unanswered refs stay eligible.
export function pendingNameRefs (files, done, attempted) {
  return files.map(file => file.ref).filter(ref => !done.has(ref))
    .sort((a, b) => (attempted.get(a) || 0) - (attempted.get(b) || 0))
}

export function applyNameReceipt (receipt, requested) {
  const known = new Set(requested), display = {}, queries = {}
  const done = new Set((Array.isArray(receipt?.done_refs) ? receipt.done_refs : []).filter(id => known.has(id)))
  const ambiguous = new Set(Array.isArray(receipt?.ambiguous_refs) ? receipt.ambiguous_refs : [])
  for (const id of known) {
    const record = receipt?.catalog_names?.[id]
    const suggestion = receipt?.translations?.[id]
    const term = receipt?.search_terms?.[id]
    if (typeof term === 'string' && term.trim()) queries[id] = term
    if (typeof record?.title === 'string' && record.title) {
      display[id] = `${record.source || '数据库'} 候选名 · ${record.title}`
    } else if (ambiguous.has(id)) {
      display[id] = '有同名候选，请比较年份和类型。'
    } else if (typeof suggestion === 'string' && suggestion) {
      display[id] = `AI 建议 · ${suggestion}`
    }
    if (display[id]) done.add(id)
  }
  return { display, queries, done }
}
