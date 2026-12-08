import test from 'node:test'
import assert from 'node:assert/strict'
import { inboxGroups, shortReason } from './review-inbox.js'

test('同一对象的多条原因按栏归并；预算、旧记录和查不清不算人工决定或正常', () => {
  const row = {object_id:'a', kind:'identity_confirmation', audit_reason:'database_ambiguous'}
  const groups = inboxGroups({confirmations:[row,{...row,kind:'mapping_confirmation'},{...row,kind:'relation_confirmation'},
    {...row,object_id:'b',audit_reason:'database_budget_exhausted'},{...row,object_id:'c',audit_reason:null}],history:[{...row,object_id:'old'}]})
  assert.deepEqual(groups.decision.map(x=>x.object_id), ['a'])
  assert.equal(groups.decision[0].findings.length,2)
  assert.deepEqual(groups.system.map(x=>x.object_id), ['a','b','c'])
  assert.equal(groups.normal.length,0)
  assert.equal(groups.history.length,1)
})
test('首页提示按当前栏目解释证据；不能把旧结果说成本轮查清', () => {
  const row = { kind: 'expected_target_missing', reason: '返回 51 超时 3' }
  assert.match(shortReason(row, 'difference'), /预计的媒体库位置/)
  assert.match(shortReason(row, 'history'), /这次还没有核对/)
  assert.match(shortReason({current_job:false}, 'normal'), /以前的记录/)
  assert.doesNotMatch(shortReason({kind:'unknown', reason:'返回 51 超时 3'}, 'system'), /返回|超时/)
})
import { layerLabel, mappingCounts, discProbeFacts } from './adjudication-view.js'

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

test('原盘单项将目录占位、缺失和未知分别显示', () => {
  const path_match = { status: 'matched' }
  assert.equal(discProbeFacts({ path_match, target: { presence: 'present', actual_type: 'dir' } })[1].value, '位置被目录占用')
  assert.equal(discProbeFacts({ path_match, target: { presence: 'confirmed_absent' } })[1].value, '确认不存在')
  assert.equal(discProbeFacts({ path_match, target: { presence: 'unknown' } })[1].value, '尚未证实')
})

test('原盘单项只有路径一致且目标是文件才展示关系结论', () => {
  const receipt = { path_match: { status: 'matched' }, target: { presence: 'present', actual_type: 'file' }, relation: { status: 'same' } }
  assert.equal(discProbeFacts(receipt)[2].value, '同一文件对象')
  assert.equal(discProbeFacts({ ...receipt, relation: { status: 'different' } })[2].value, '不同文件对象')
  assert.equal(discProbeFacts({ ...receipt, path_match: { status: 'mismatch' } })[2].value, '尚未证实')
  assert.equal(discProbeFacts({ ...receipt, target: { presence: 'present', actual_type: 'dir' } })[2].value, '尚未证实')
})
