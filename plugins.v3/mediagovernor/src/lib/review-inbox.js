const humanIdentity = new Set(['source_identifier_conflict', 'source_identifier_ambiguous', 'source_structure_ambiguous', 'source_year_missing', 'source_title_unresolved', 'database_ambiguous', 'database_no_exact_match', 'database_detail_conflict', 'database_detail_missing'])
const reasons = {
  database_ambiguous: '有几个名称相近的作品，需要区分。', database_no_exact_match: '还没有找到完全匹配的作品。',
  database_detail_conflict: '候选作品的资料与源文件对不上。', database_detail_missing: '候选作品缺少用来区分版本的资料。',
  database_error: '作品资料暂时没有读到。', database_budget_exhausted: '还有候选作品的资料没有查完。',
  source_identifier_conflict: '不同线索指向了不同作品。', source_year_missing: '缺少可以核对的年份。',
  source_structure_ambiguous: '从文件名还看不出是电影还是剧集。', source_title_unresolved: '还不能从文件名确定是哪部作品。',
  source_identifier_ambiguous: '文件中的作品编号不一致，或只有部分文件有编号。',
  source_incomplete: '源文件还没有读全。', source_ambiguous: '从已读到的文件还不能确定作品。',
  database_unavailable: '暂时无法查询作品详情。', database_page_full: '还有候选作品没有查完。',
  database_detail_contract: '查回的详情和要查的不是同一部作品。',
  identity_confirmation: '还不能确定是哪部作品。', mapping_confirmation: '还不能确定文件对应哪一季、哪一集。',
  native_failure: '在预计的媒体库位置没有找到文件。', expected_target_missing: '在预计的媒体库位置没有找到文件。',
  target_occupied: '预计的位置上是别的文件或文件夹。', false_success: '媒体库里的结果和整理预览不一致。',
  relation_confirmation: '还不能确定两处指向的是不是同一个文件。', preview_error: '没能读到 MoviePilot 的整理预览。',
  preview_unresolved: '整理预览没有给出完整位置。', read_error: '有些信息这次没能读到。',
  path_deviation: '在别处找到了文件，预计的位置还要核对。', additional_entrance: '在其他位置也找到了这个文件。',
  attachment_notice: '配套附件的预览有问题，正片的位置单独核对。', rule_change: '当前的整理规则需要再核对。',
  manual_change: '媒体库文件有过手动改动。'
}
export function shortReason (item, group) {
  if (group === 'history' || item.current_job === false) return '这是以前的记录，这次还没有核对。'
  if (group === 'normal') return '这次在预计的媒体库位置找到了对应文件。'
  return reasons[item.audit_reason] || reasons[item.kind] || '打开作品可以查看具体情况。'
}
export function inboxGroups (snapshot) {
  const groups = Object.fromEntries(['decision', 'difference', 'system', 'normal', 'notice', 'history'].map(key => [key, new Map()]))
  function add (key, item) {
    const map = groups[key]; const id = item.object_id
    if (!id) return
    if (!map.has(id)) map.set(id, { ...item, findings: [] })
    map.get(id).findings.push(item)
  }
  for (const item of snapshot.confirmations || []) {
    const human = item.kind === 'mapping_confirmation' || (item.kind === 'identity_confirmation' && humanIdentity.has(item.audit_reason))
    add(human ? 'decision' : 'system', item)
  }
  for (const [field, key] of [['errors','system'], ['problems','difference'], ['normal','normal'], ['notices','notice'], ['history','history']]) {
    for (const item of snapshot[field] || []) add(key, item)
  }
  return Object.fromEntries(Object.entries(groups).map(([key, map]) => [key, [...map.values()]]))
}
