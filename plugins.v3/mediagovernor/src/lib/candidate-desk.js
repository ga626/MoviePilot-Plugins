// Display helpers only. A folder path never supplies an identity or a predicted target.
export function candidateKey (candidate) {
  const rawSource = String(candidate?.media_source || '').toLowerCase()
  const source = ['tmdb', 'the_movie_db'].includes(rawSource) ? 'themoviedb' : rawSource
  const id = String(candidate?.media_id ?? '').trim()
  const type = ({ movie: 'movie', '电影': 'movie', tv: 'tv', '电视剧': 'tv', '电视': 'tv' })[String(candidate?.media_type || candidate?.type || '').toLowerCase()] || 'unknown'
  return source && id && id !== '0' ? `${source}:${id}:${type}` : ''
}
export const typeLabel = type => ({ movie: '电影', tv: '剧集', '电影': '电影', '电视剧': '剧集', '电视': '剧集' })[String(type || '').toLowerCase()] || '类型未知'
export const candidateTitle = c => c?.title || c?.original_title || '未提供名称'
export function catalogLabel (c) {
  const source = String(c?.media_source || '')
  return ({ themoviedb: 'TMDB', tmdb: 'TMDB', the_movie_db: 'TMDB', douban: '豆瓣', bangumi: 'Bangumi', imdb: 'IMDb' })[source.toLowerCase()] || source || '来源未记录'
}
export function optionLabel (c) {
  const names = [candidateTitle(c), c.original_title].filter((v, i, all) => v && all.indexOf(v) === i)
  return [names.join(' / '), c.year || '年份未知', typeLabel(c.media_type), catalogLabel(c)].join(' · ')
}
export function candidateOptions (rows) {
  const labels = rows.map(optionLabel)
  return rows.map((c, i) => ({
    key: candidateKey(c),
    label: labels.indexOf(labels[i]) === labels.lastIndexOf(labels[i]) ? labels[i] : `${labels[i]}（条目 ${c.media_id}）`
  }))
}
export function candidateList (rows, active) {
  const entries = [...(active ? [active] : []), ...(Array.isArray(rows) ? rows : [])]
  return [...new Map(entries.filter(c => candidateKey(c)).map(c => [candidateKey(c), c])).values()]
}
export function candidateFacts (c) {
  if (!c) return []
  const aliases = (Array.isArray(c.aliases) ? c.aliases : []).filter(s => typeof s === 'string' && s && s !== c.title && s !== c.original_title)
  const genres = (Array.isArray(c.genres) ? c.genres : []).map(v => typeof v === 'string' ? v : v?.name).filter(v => typeof v === 'string' && !/^\d+$/.test(v))
  const premiere = typeLabel(c.media_type) === '剧集' ? ['首播', c.first_air_date] : ['上映', c.release_date]
  const directors = Array.isArray(c.directors) ? c.directors.filter(v => typeof v === 'string').join('、') : ''
  return [['原名', c.original_title !== c.title && c.original_title], ['别名', [...new Set(aliases)].slice(0, 4).join('、')],
    premiere, ['导演', directors], ['题材', [...new Set(genres)].join('、')], ['简介', c.overview]].filter(([, value]) => typeof value === 'string' && value.trim())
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
export const sortedNames = (a,b) => a.localeCompare(b, 'zh-Hans', { numeric: true }) || (a < b ? -1 : a > b ? 1 : 0)
// Flatten in the same directory-first, natural order as the source tree. Refs remain the join key.
export function sourceOrder (a, b) {
  for (let i = 0; i < Math.min(a.parts.length, b.parts.length); i++) {
    const aDir = i < a.parts.length - 1 || a.directory
    const bDir = i < b.parts.length - 1 || b.directory
    if (aDir !== bDir) return aDir ? -1 : 1
    const name = sortedNames(a.parts[i], b.parts[i])
    if (name) return name
  }
  return a.parts.length - b.parts.length || sortedNames(a.ref, b.ref)
}
export function folderRows (tree, path) {
  const f = folderAt(tree, path)
  return f ? [...[...f.dirs.keys()].sort(sortedNames).map(name => ({ ...f.dirs.get(name).record, key: `dir:${name}`, name, folder: true })),
    ...[...f.files].sort(sourceOrder).map(file => ({ ...file, key: `file:${file.ref}` }))] : []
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
    return { ref: row.ref, parts: relative.length ? relative : [name], located: Boolean(relative.length), name, searchTerm: row.search_term || '', directory: row.kind === 'dir', role: row.role }
  })
}
export function scopeFiles (files, directory, focusedRef) {
  return files.filter(f => (!focusedRef || f.ref === focusedRef) && directory.every((part, i) => i < f.parts.length - (f.directory ? 0 : 1) && f.parts[i] === part)).sort(sourceOrder)
}

export function searchFeedback (result) {
  const r = result?.search_result
  if (!Number.isInteger(r?.matched) || !Number.isInteger(r?.shown_current)) return '查询完成。可以在菜单中比较候选。'
  if (!r.matched) return result.candidates?.length ? '这次没有搜到匹配作品。菜单保留了之前的候选，可以换个关键词再查。' : '这次没有搜到匹配作品。可以换个片名、原名或关键词再查。'
  if (r.shown_current < r.matched) return `这次找到 ${r.matched} 部，菜单先列出 ${r.shown_current} 部。可以加上年份或换一个更具体的片名。`
  return `这次找到 ${r.shown_current} 部${result.candidates?.length > r.shown_current ? '，排在之前的候选前面' : ''}。`
}


export function nameReceipt (receipt, ref, candidates = []) {
  const record = receipt?.catalog_names?.[ref]
  const suggestion = receipt?.translations?.[ref]
  let name = '', source = '', note = ''
  if (typeof record?.title === 'string' && record.title) {
    name = record.title
    source = record.source || '作品数据库'
    if (receipt?.detail_name_refs?.includes(ref)) source += ' · 平台名称吻合'
  } else if (receipt?.unresolved_refs?.includes(ref)) {
    note = '有候选的年份或名称还没查全，暂时无法确定中文名。可稍后重试，或在上方查平台详情。'
  } else if (receipt?.ambiguous_refs?.includes(ref)) {
    note = '有同名作品，请在上方比较年份和类型。'
  } else if (typeof suggestion === 'string' && suggestion) {
    name = suggestion
    source = 'AI 建议'
  } else {
    note = receipt?.message || '暂时没有找到中文名，可以用原名查数据库。'
  }
  const key = receipt?.comparison_keys?.[ref]
  const similar = key && candidates.find(c => candidateKey(c) === key)
  if (similar && !record && !receipt?.ambiguous_refs?.includes(ref) && !receipt?.unresolved_refs?.includes(ref)) {
    const hint = `同年候选《${candidateTitle(similar)}》名称相近，请对照平台详情。`
    note = ['no_translation', 'disabled'].includes(receipt.status) ? hint : hint + note
  }
  return { name, source, note, query: receipt?.search_terms?.[ref] || '',
    done: Boolean(name || receipt?.done_refs?.includes(ref) || receipt?.ambiguous_refs?.includes(ref)) }
}
