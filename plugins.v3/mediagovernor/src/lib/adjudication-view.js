// 只展示各层回执；不能从“无错误”自行推导正常或修复权限。
export const layerLabel = value => ({ complete: '本层已查完', partial: '本层未查完或尚未证实', not_checked: '尚未检查', unsupported: '宿主不支持', not_applicable: '不适用', supported: '已有支持，尚未唯一确认', verified: '已核验', confirmed: '你已确认', conflict: '有实际冲突', unresolved: '尚无充分证据' }[value] || '尚未检查')

export function mappingCounts (mapping) {
  const result = { complete: 0, conflict: 0, pending: 0, notApplicable: 0 }
  for (const row of mapping?.per_file || []) {
    if (row.status === 'complete') result.complete++
    else if (row.status === 'conflict') result.conflict++
    else if (row.status === 'not_applicable') result.notApplicable++
    else result.pending++
  }
  return result
}
