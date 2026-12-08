const humanIdentity = new Set(['source_identifier_conflict', 'source_identifier_ambiguous', 'source_structure_ambiguous', 'source_year_missing', 'source_title_unresolved', 'database_ambiguous', 'database_no_exact_match', 'database_detail_conflict', 'database_detail_missing'])
export const shortReason = item => ({ database_ambiguous:'同名候选，需区分版本', database_error:'数据库未读完', database_budget_exhausted:'还有候选未查', source_identifier_conflict:'编号与名称不一致' }[item.audit_reason] || {mapping_confirmation:'源季集与预览尚未对齐', expected_target_missing:'预期位置缺少入口', target_occupied:'预期位置由其他对象占用', relation_confirmation:'文件关系尚未证实', preview_error:'官方预览未完成', read_error:'文件读取未完成', path_deviation:'另有入口，预期位置待核'}[item.kind] || item.reason)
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
