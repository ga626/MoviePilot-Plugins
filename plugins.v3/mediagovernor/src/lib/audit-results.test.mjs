import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { auditReadRows, formatAuditSeconds } from './audit-metrics.js'

const page = readFileSync(new URL('../components/AppPage.vue', import.meta.url), 'utf8')
const script = page.split('<script setup>')[1].split('</script>')[0].replace(/^import .*$/gm, '')
const status = (state, id = 'job') => ({
  job: { id, status: state, phase: state === 'running' ? 'RECONCILING' : 'DONE',
    current: state === 'running' ? '核对' : '检查完成', total: 2, done: state === 'running' ? 1 : 2 },
  pending_objects: state === 'running' ? 1 : 0,
  ...(state === 'running' ? {} : { metrics: { wall_seconds: 10 } })
})
const results = (state, id = 'job') => ({
  status: status(state, id), errors: [], confirmations: [], notices: [], history: [],
  problems: state === 'running' ? [{ id: 'first' }] : [{ id: 'first' }, { id: 'second' }]
})

async function pageTask (initial) {
  let mount, timer
  const replies = [initial]
  const calls = []
  const ui = runInNewContext(`${script}\n;({ statusTitle, snapshot, resultSyncError, awaitingResults })`, {
    Date, encodeURIComponent,
    ref: value => ({ value }),
    computed: get => ({ get value () { return get() } }),
    defineProps: () => ({ api: { async get (path) {
      calls.push(path)
      assert.ok(replies.length, `unexpected request: ${path}`)
      return replies.shift()
    } } }),
    unwrapMoviePilotResponse: value => value,
    auditReadRows,
    onMounted: fn => { mount = fn },
    onBeforeUnmount: () => {},
    window: { setInterval: fn => { timer = fn } }
  })
  await mount()
  return { ui, replies, calls, async tick () {
    timer()
    await new Promise(resolve => setImmediate(resolve))
  } }
}

test('terminal progress does not claim completion before all cards have arrived', async () => {
  const task = await pageTask(results('running'))
  let deliver
  task.replies.push(status('completed'), new Promise(resolve => { deliver = resolve }))
  await task.tick()
  const before = { label: task.ui.statusTitle.value, cards: task.ui.snapshot.value.problems.length }
  deliver(results('completed'))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(before.label, '正在同步检查结果')
  assert.equal(before.cards, 1)
  assert.equal(task.ui.statusTitle.value, '检查完成')
  assert.equal(task.ui.snapshot.value.problems.length, 2)
})

test('failed final result fetch leaves completion unclaimed and the timer retries', async () => {
  const task = await pageTask(results('running'))
  const rejection = Promise.reject(new Error('fixture request interrupted'))
  rejection.catch(() => {})
  task.replies.push(status('completed'), rejection)
  await task.tick()
  const before = task.ui.statusTitle.value
  assert.equal(task.ui.resultSyncError.value, true)
  task.replies.push(status('completed'), results('completed'))
  await task.tick()
  assert.equal(before, '正在同步检查结果')
  assert.equal(task.ui.statusTitle.value, '检查完成')
  assert.equal(task.ui.snapshot.value.problems.length, 2)
  assert.equal(task.ui.resultSyncError.value, false)
  assert.equal(task.calls.length, 5)
})

test('a terminal status for a different job does not relabel any old cards as current', async () => {
  const task = await pageTask(results('running', 'old'))
  const rejection = Promise.reject(new Error('new job cards unavailable'))
  rejection.catch(() => {})
  task.replies.push(status('completed', 'new'), rejection)
  await task.tick()
  const before = task.ui.statusTitle.value
  task.replies.push(status('completed', 'new'), results('completed', 'new'))
  await task.tick()
  assert.equal(before, '正在同步检查结果')
  assert.equal(task.ui.snapshot.value.status.job.id, 'new')
  assert.equal(task.ui.snapshot.value.problems.length, 2)
})

test('a stale running snapshot cannot clear the terminal synchronization gate', async () => {
  const task = await pageTask(results('running'))
  task.replies.push(status('completed'), results('running'), status('completed'), results('completed'))
  await task.tick()
  const pending = task.ui.awaitingResults.value
  await task.tick()
  assert.equal(pending, true)
  assert.equal(task.ui.awaitingResults.value, false)
  assert.equal(task.ui.snapshot.value.problems.length, 2)
})

test('cancelled tasks release the gate only after their own partial result arrives', async () => {
  const task = await pageTask(results('running'))
  const cancelled = { ...results('running'), status: status('cancelled') }
  task.replies.push(status('cancelled'), cancelled)
  await task.tick()
  assert.equal(task.ui.statusTitle.value, '检查已停止')
  assert.equal(task.ui.snapshot.value.problems.length, 1)
})

test('timing reads preserve contract counts without exposing unknown raw labels or inventing timing', () => {
  const raw = { reads: {
    '源身份数据库搜索': { started: 3, returned: 2, errors: 1, deadline_exceeded: 1, worker_seconds: 12, dispatch_seconds: 2 },
    '候选搜索': { started: 1, returned: 1, worker_seconds: 0.5, dispatch_seconds: 0.25 },
    '源身份候选补查': { started: 1, returned: 1, worker_seconds: 1.2, dispatch_seconds: 0.1 },
    '/fixture/opaque': { slot_rejected: 1 }
  } }
  assert.deepEqual(auditReadRows(raw), [
    { name: '身份搜索', started: 4, returned: 3, errors: 1, deadline: 1, rejected: 0, work: 12.5, dispatch: 2.25 },
    { name: '候选短补查', started: 1, returned: 1, errors: 0, deadline: 0, rejected: 0, work: 1.2, dispatch: 0.1 },
    { name: '其他只读调用', started: 0, returned: 0, errors: 0, deadline: 0, rejected: 1, work: 0, dispatch: 0 }
  ])
  assert.deepEqual(auditReadRows({ wall_seconds: 3 }), [])
  assert.equal(formatAuditSeconds(null), '未记录')
  assert.equal(formatAuditSeconds(0), '0.0 秒')
})
