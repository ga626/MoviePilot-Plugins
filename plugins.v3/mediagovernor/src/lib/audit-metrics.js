// 只投影既有计数；固定标签、不回显路径或可变的调用参数。
const stages = [
  ['目录与历史', ['下载目录配置读取', '媒体库目录配置读取', '整理历史读取', '下载目录读取', '目录读取', '源容器读取', '下载根读回']],
  ['身份搜索', ['源身份数据库搜索', '作品识别', '候选搜索']],
  ['候选详情', ['源身份数据库详情', '线索候选详情']],
  ['候选短补查', ['源身份候选补查']],
  ['预览与规则', ['预览规则读取', '官方预览']],
  ['文件关系', ['本地对象索引', '源对象索引', '文件关系核验']],
  ['AI 搜索线索', ['提取搜索词']]
]

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0
export const formatAuditSeconds = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
  ? (value >= 10 ? value.toFixed(0) : value.toFixed(1)) + ' 秒'
  : '未记录'

export function auditReadRows (metrics) {
  if (!metrics?.reads || typeof metrics.reads !== 'object') return []
  const known = new Set(stages.flatMap(([, keys]) => keys))
  return [...stages, ['其他只读调用', Object.keys(metrics.reads).filter(key => !known.has(key))]]
    .filter(([, keys]) => keys.some(key => Object.hasOwn(metrics.reads, key)))
    .map(([name, keys]) => {
      const total = { name, started: 0, returned: 0, errors: 0, deadline: 0, rejected: 0, work: 0, dispatch: 0 }
      for (const key of keys) {
        const row = metrics.reads[key]
        if (!row) continue
        total.started += count(row.started)
        total.returned += count(row.returned)
        total.errors += count(row.errors)
        total.deadline += count(row.deadline_exceeded)
        total.rejected += count(row.slot_rejected)
        total.work += typeof row.worker_seconds === 'number' && Number.isFinite(row.worker_seconds) && row.worker_seconds >= 0 ? row.worker_seconds : 0
        total.dispatch += typeof row.dispatch_seconds === 'number' && Number.isFinite(row.dispatch_seconds) && row.dispatch_seconds >= 0 ? row.dispatch_seconds : 0
      }
      return total
    })
}
