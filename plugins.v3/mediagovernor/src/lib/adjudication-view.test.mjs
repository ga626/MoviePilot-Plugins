import test from 'node:test'
import assert from 'node:assert/strict'
import { layerLabel, mappingCounts } from './adjudication-view.js'

test('独立层状态不把支持、冲突或未知显示成整体正常', () => {
  assert.match(layerLabel('supported'), /尚未唯一确认/)
  assert.match(layerLabel('unsupported'), /不支持/)
  assert.match(layerLabel('conflict'), /冲突/)
  assert.equal(layerLabel('future_state'), '尚未检查')
})
test('一项映射冲突保留其他九项已核回执', () => {
  const mapping = { status: 'partial', per_file: [...Array.from({ length: 9 }, () => ({ status: 'complete' })), { status: 'conflict' }] }
  assert.deepEqual(mappingCounts(mapping), { complete: 9, conflict: 1, pending: 0, notApplicable: 0 })
})
test('缺失和未来未知状态不计作完成', () => {
  assert.deepEqual(mappingCounts({ per_file: [{}, { status: 'partial' }, { status: 'not_applicable' }] }), { complete: 0, conflict: 0, pending: 2, notApplicable: 1 })
  assert.equal(mappingCounts(null).complete, 0)
})
