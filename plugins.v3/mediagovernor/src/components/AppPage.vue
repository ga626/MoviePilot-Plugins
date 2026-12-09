<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import ReviewInbox from './ReviewInbox.vue'
import CandidateDesk from './CandidateDesk.vue'
import { candidateKey, searchFeedback } from '../lib/candidate-desk.js'
import { version as pluginVersion } from '../../package.json'
import { shortReason } from '../lib/review-inbox.js'
import { unwrapMoviePilotResponse } from '../lib/moviepilot-response.js'
import { layerLabel, mappingCounts, discProbeFacts } from '../lib/adjudication-view.js'
import { auditReadRows, formatAuditSeconds } from '../lib/audit-metrics.js'

const props = defineProps({ api: { type: Object, default: () => ({}) } })
const snapshot = ref({ status: { job: { status: 'idle', phase: 'IDLE', total: 0, done: 0, current: '尚未检查', error: '' }, counts: {}, objects: 0 }, problems: [], confirmations: [], errors: [] })
const busy = ref(false)
const showRecord = ref(false)
const message = ref('')
const resultSyncError = ref(false)
const selected = ref(null)
const detailDialog = ref(null)
let returnTo = null
const discReceipt = ref(null)
const discProbing = ref(false)
const repairPlan = ref(null)
const confirmingRepair = ref(false)
const identityQuery = ref('')
const selectedFileRefs = ref([])
const choosingIdentity = ref(false)
const pickingScopeNeeded = computed(() => Boolean(selected.value?.digest?.membership_review_required) && !String(selected.value?.source?.object?.group_key || '').startsWith('membership:'))
const picked = ref(null)
const detailSearchState = ref('')
const candidateMapping = computed(() => ({ season: mappingSeason.value === '' ? null : Number(mappingSeason.value), episode_group: mappingGroup.value || null,
  epformat: mappingFormat.value || mappingOffset.value ? { ...(selected.value?.identity?.epformat || {}), format: mappingFormat.value || null, offset: mappingOffset.value || null } : selected.value?.identity?.epformat || null }))
const mapLimit = ref(6)
const mappingIssues = computed(() => (selected.value?.adjudication?.mapping?.per_file || []).filter(row => ['partial','conflict'].includes(row.status)))
const episodeLabel = ([season, start, end] = []) => `${season == null ? '季未知' : `S${season}`} · ${start == null ? '集未知' : `E${start}${end != null && end !== start ? `–${end}` : ''}`}`
const discLabels = { same: '同一文件', different: '不同文件', directory: '目录占位', missing: '入口缺失', unknown: '未证实' }
const cleanupApproved = ref(false)
const previewing = ref(false)
const mappingSeason = ref('')
const mappingGroup = ref('')
const mappingFormat = ref('')
const mappingOffset = ref('')
const filePage = ref(0)
const visibleFiles = computed(() => (selected.value?.files || []).slice(filePage.value * 100, (filePage.value + 1) * 100))
const liveStatus = ref(null)
const status = computed(() => liveStatus.value || snapshot.value.status || {})
const receiptMetrics = computed(() => snapshot.value.status?.metrics)
const readRows = computed(() => auditReadRows(receiptMetrics.value))
const placementByRef = computed(() => new Map((selected.value?.adjudication?.placement?.files || []).map(row => [row.ref, row])))
const placementLabels = {
  expected_associated: '预期入口已关联', target_occupied: '预期入口是另一文件',
  misplaced: '已查到明确错放', rule_change: '另有旧规则入口',
  missing_with_alternate: '预期入口缺失，另处有关联', expected_missing: '预期入口缺失',
  mapping_pending: '季集待核，保留文件关系', not_checked: '尚无可核对目标', unproven: '预期入口未证实'
}
let timer = null
let refreshRevision = 0
let detailRevision = 0
let refreshing = false
let polling = false
let lastResultsAt = 0

const job = computed(() => status.value.job || {})
const running = computed(() => job.value.status === 'running')
const sameTerminal = (live, result) => Boolean(live?.id && live.id === result?.id &&
  live.status === result.status && live.finished_at === result.finished_at)
const awaitingResults = computed(() => {
  const live = liveStatus.value?.job
  return Boolean(live?.id && live.status !== 'running' && live.status !== 'idle' &&
    !sameTerminal(live, snapshot.value.status?.job))
})
const readOnly = computed(() => status.value.read_only !== false)
const needsCleanupApproval = computed(() => repairPlan.value?.entries?.some(row => row.cleanup_attributable) && !cleanupApproved.value)
const stopping = computed(() => running.value && Boolean(job.value.cancel_requested))
const progress = computed(() => job.value.total ? Math.round((job.value.done || 0) * 100 / job.value.total) : 0)
const pendingObjects = computed(() => status.value.pending_objects || 0)
const identityReady = computed(() => ['confirmed', 'verified'].includes(selected.value?.identity_state))
const provenanceLabel = computed(() => ({
  user_confirmed: '已由你确认',
  rule_database_verified: selected.value?.identity_state === 'verified' ? '源文件规则与数据库核验通过（非人工确认）' : '旧的自动核验已失效，需要重新检查',
  native_and_history_agree: '原生识别与历史一致，等待你确认',
  needs_user_confirmation: '候选尚未确认',
  search_error: '数据库查询失败，不是没有匹配作品',
  native_error: '原生识别失败，可直接搜索数据库',
  ai_error: '智能候选请求失败，可以稍后重试',
  ai_budget_deferred: '本轮智能候选预算已用完，尚未尝试',
  source_incomplete: '源文件尚未读完整'
}[selected.value?.provenance] || '尚无确认依据'))
const statusTitle = computed(() => awaitingResults.value ? '正在同步检查结果' : ({
  running: stopping.value ? '正在停止' : '正在后台检查',
  completed: '检查完成',
  failed: '检查失败',
  cancelled: '检查已停止',
  interrupted: '上次检查已中断'
}[job.value.status] || '等待检查'))

function failure (error, fallback) {
  message.value = error?.message || fallback
}

async function get (path) {
  return unwrapMoviePilotResponse(await props.api.get(path, { feedback: 'silent' }))
}

async function post (path, body) {
  return unwrapMoviePilotResponse(await props.api.post(path, body, { feedback: 'silent' }))
}

async function refresh () {
  if (refreshing) return
  refreshing = true
  const revision = ++refreshRevision
  try {
    const result = await get('plugin/MediaGovernor/findings')
    if (revision === refreshRevision) {
      if (awaitingResults.value && !sameTerminal(liveStatus.value.job, result?.status?.job)) return
      snapshot.value = result
      liveStatus.value = null
      resultSyncError.value = false
      lastResultsAt = Date.now()
    }
  } catch (error) {
    if (awaitingResults.value) resultSyncError.value = true
    else failure(error, '没有读到媒体治理状态')
  } finally { refreshing = false }
}

async function pollAudit () {
  if (polling || refreshing) return
  polling = true
  const revision = refreshRevision
  try {
    const latest = await get('plugin/MediaGovernor/audit/status')
    if (revision !== refreshRevision) return
    const shown = snapshot.value.status?.job || {}
    const next = latest.job || {}
    liveStatus.value = latest
    if (next.id !== shown.id) {
      if (next.status === 'running') {
        const history = [...snapshot.value.problems, ...snapshot.value.confirmations, ...snapshot.value.errors, ...(snapshot.value.notices || []), ...(snapshot.value.history || [])]
        snapshot.value = { status: latest, problems: [], confirmations: [], errors: [], notices: [], normal: [], history }
      }
      await refresh()
    } else if (awaitingResults.value || next.status !== shown.status || (next.status !== 'running' && latest.metrics && !snapshot.value.status?.metrics)
      || (next.phase === 'RECONCILING' && next.done !== shown.done && Date.now() - lastResultsAt >= 5000)) {
      await refresh()
    }
  } catch (error) {
    if (awaitingResults.value) resultSyncError.value = true
    else failure(error, '没有读到媒体治理进度')
  } finally { polling = false }
}

async function start (mode) {
  busy.value = true
  message.value = ''
  try {
    await post('plugin/MediaGovernor/audit/start', { mode })
    await refresh()
  } catch (error) {
    failure(error, '没有启动检查')
  } finally {
    busy.value = false
  }
}

async function cancel () {
  if (stopping.value) return
  message.value = '正在停止当前只读检查，已经完成的结果会保留。'
  try {
    await post('plugin/MediaGovernor/audit/start', { mode: 'cancel' })
    await refresh()
  } catch (error) {
    failure(error, '没有提交停止请求')
  }
}

async function openItem (item, group) {
  returnTo = typeof document !== 'undefined' ? document.activeElement : null
  const revision = ++detailRevision
  discReceipt.value = null
  busy.value = true
  message.value = ''
  repairPlan.value = null
  confirmingRepair.value = false
  try {
    const detail = await get(`plugin/MediaGovernor/objects/${encodeURIComponent(item.object_id)}`)
    if (revision !== detailRevision) return
    selected.value = detail
    picked.value = null
    detailSearchState.value = ''
    mapLimit.value = 6
    selected.value.finding = group === 'history' ? { ...item, current_job: false } : item
    selected.value.reviewGroup = group
    identityQuery.value = selected.value.digest?.container_hint || ''
    selectedFileRefs.value = []
    choosingIdentity.value = false
    filePage.value = 0
    cleanupApproved.value = false
    mappingSeason.value = detail.identity?.season ?? ''
    mappingGroup.value = detail.identity?.episode_group || ''
    mappingFormat.value = detail.identity?.epformat?.format || ''
    mappingOffset.value = detail.identity?.epformat?.offset || ''
    await nextTick()
    if (revision === detailRevision) detailDialog.value?.querySelector('.close')?.focus({ preventScroll: true })
  } catch (error) {
    failure(error, '没有读到这部作品的证据')
  } finally {
    busy.value = false
  }
}

async function probeDisc () {
  if (!selected.value?.preview?.disc_readonly || discProbing.value || running.value || !readOnly.value) return
  const revision = detailRevision
  const objectId = selected.value.id
  discProbing.value = true
  discReceipt.value = null
  message.value = ''
  try {
    const receipt = await post(`plugin/MediaGovernor/objects/${encodeURIComponent(objectId)}/disc-probe`, {})
    if (revision !== detailRevision || selected.value?.id !== objectId) return
    if (receipt?.scope !== 'single_saved_disc_leaf') throw new Error('没有收到单项诊断回执')
    discReceipt.value = receipt
  } catch (error) {
    if (revision === detailRevision && selected.value?.id === objectId) message.value = '原盘单项诊断未完成，未改变已有结论。'
  } finally {
    discProbing.value = false
  }
}

function editIdentity () {
  picked.value = null
  choosingIdentity.value = true
  repairPlan.value = null
  confirmingRepair.value = false
  cleanupApproved.value = false
}

async function confirmIdentity (candidate) {
  if (!selected.value) return
  const revision = detailRevision
  busy.value = true
  try {
    const mapping = candidateMapping.value
    const result = await post('plugin/MediaGovernor/identity/confirm', { object_id: selected.value.id, candidate_key: candidateKey(candidate), mapping, ...(selectedFileRefs.value.length ? { file_refs: selectedFileRefs.value } : {}) })
    if (revision !== detailRevision) { await refresh(); return }
    message.value = result?.queued_rechecks ? '身份已保存，已排队局部重查，不会重新扫描全部目录。' : '身份已保存，只重新核对这个源容器。'
    selected.value = null
    await refresh()
  } catch (error) {
    failure(error, '没有保存作品身份')
  } finally {
    busy.value = false
  }
}

async function searchCandidates () {
  if (!selected.value) return
  if (previewing.value) {
    message.value = '请等待当前只读预览结束后再改选作品。'
    return
  }
  const revision = detailRevision
  const objectId = selected.value.id
  busy.value = true
  repairPlan.value = null
  try {
    const { finding, reviewGroup } = selected.value
    const result = await post('plugin/MediaGovernor/identity/search', { object_id: objectId, query: identityQuery.value })
    if (revision !== detailRevision || selected.value?.id !== objectId) return
    selected.value = result
    picked.value = null
    detailSearchState.value = ''
    selected.value.finding = finding
    selected.value.reviewGroup = reviewGroup
    choosingIdentity.value = true
    detailSearchState.value = searchFeedback(result)
    message.value = ''
  } catch (error) {
    if (revision === detailRevision && selected.value?.id === objectId) detailSearchState.value = '这次没能查到数据库。之前的候选仍保留，可以稍后重试。'
  } finally {
    busy.value = false
  }
}

async function previewRepair () {
  if (!selected.value) return
  const revision = detailRevision
  const objectId = selected.value.id
  busy.value = true
  try {
    previewing.value = true
    repairPlan.value = null
    const result = await post(`plugin/MediaGovernor/repair/${encodeURIComponent(objectId)}`, { action: 'preview' })
    if (revision !== detailRevision || selected.value?.id !== objectId) return
    acceptPreview(result)
    confirmingRepair.value = false
    cleanupApproved.value = false
  } catch (error) {
    previewing.value = false
    failure(error, '没有生成当前修复预览')
  } finally {
    busy.value = false
  }
}

function acceptPreview (result) {
  if (result.status === 'completed') { repairPlan.value = result.plan; previewing.value = false }
  else if (['failed', 'interrupted'].includes(result.status)) { message.value = result.message || '预览未完成，请重试'; previewing.value = false }
  else if (result.token) { repairPlan.value = result; previewing.value = false }
}

let pollingPreview = false
async function refreshPreview () {
  if (!selected.value || !previewing.value || pollingPreview) return
  const revision = detailRevision
  const objectId = selected.value.id
  pollingPreview = true
  try {
    const result = await post(`plugin/MediaGovernor/repair/${encodeURIComponent(objectId)}`, { action: 'preview_status' })
    if (revision === detailRevision && selected.value?.id === objectId) acceptPreview(result)
  } catch (error) { if (revision === detailRevision) failure(error, '读取后台预览状态失败，可稍后重新预览') }
  finally { pollingPreview = false }
}

async function executeRepair () {
  if (!selected.value || !repairPlan.value?.token) return
  busy.value = true
  try {
    const result = await post(`plugin/MediaGovernor/repair/${encodeURIComponent(selected.value.id)}`, { action: 'execute', token: repairPlan.value.token, cleanup_approved: cleanupApproved.value })
    message.value = result.message || 'MoviePilot 已完成重建，正在复核。'
    selected.value = null
    repairPlan.value = null
    await refresh()
  } catch (error) {
    failure(error, 'MoviePilot 没有完成重建')
  } finally {
    busy.value = false
  }
}

function containFocus (event) {
  if (event.key !== 'Tab' || !detailDialog.value) return
  const controls = [...detailDialog.value.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[href]')].filter(el => el.getClientRects().length)
  if (!controls.length) return
  const first = controls[0], last = controls[controls.length - 1]
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
}
function closeDetail () {
  detailRevision++
  discReceipt.value = null
  selected.value = null
  repairPlan.value = null
  confirmingRepair.value = false
  previewing.value = false
  const trigger = returnTo; returnTo = null
  nextTick(() => { if (!selected.value && trigger?.isConnected) trigger.focus({ preventScroll: true }) })
}

onMounted(async () => {
  await refresh()
  timer = window.setInterval(() => { if (running.value || awaitingResults.value || status.value.readonly_inflight || status.value.queued_rechecks) pollAudit(); refreshPreview() }, 1500)
})
onBeforeUnmount(() => { window.clearInterval(timer); refreshRevision++; detailRevision++ })
</script>

<template>
  <main class="governor-shell">
    <section class="hero">
      <div>
        <h1>作品审核台</h1>
        <p class="lead small">MediaGovernor {{ pluginVersion }} · {{ readOnly ? '只读模式' : '已允许修复预览与确认' }}</p>
      </div>
      <div class="actions">
        <button v-if="running" class="secondary" :disabled="stopping" @click="cancel">{{ stopping ? '正在停止…' : '停止检查' }}</button>
        <button class="primary" :disabled="busy || running || awaitingResults" @click="start('incremental')">检查现在</button>
        <button type="button" class="secondary" :aria-expanded="showRecord" aria-controls="mg-check-record" @click="showRecord = !showRecord">{{ showRecord ? '返回作品' : '检查记录' }}</button>
        <details class="advanced">
          <summary>高级操作</summary>
          <button class="secondary" :disabled="busy || running || awaitingResults" @click="start('full')">重建全部基线</button>
          <p>只在首次使用、目录配置改变或诊断时运行。</p>
        </details>
      </div>
    </section>

    <section class="status-card" aria-live="polite">
      <div class="status-line">
        <div>
          <b>{{ statusTitle }}</b>
          <span v-if="running && !awaitingResults">{{ job.current }}</span>
        </div>
        <strong v-if="running && job.total">{{ job.done || 0 }}/{{ job.total }}</strong>
      </div>
      <div v-if="running" class="bar"><i :style="{ width: `${progress}%` }" /></div>
      <p v-if="job.error && !showRecord" class="warning">检查遇到了问题，原因见检查记录。</p>
      <p v-if="message" class="notice">{{ message }}</p>
      <p v-if="awaitingResults" class="notice">{{ resultSyncError ? '最终结果暂未读到，将自动重试。' : '后台任务已结束，正在读取本轮最终结果。' }}下方卡片尚未同步，不作为本轮结论。</p>
    </section>

    <section v-show="showRecord" id="mg-check-record" class="status-card" aria-label="检查记录">
      <h2>检查记录</h2>
      <p v-if="job.error" class="warning">{{ job.error }}</p>
      <p v-if="job.status === 'idle' && !receiptMetrics">还没有本轮检查记录。</p>
      <p v-if="snapshot.coverage?.note" class="notice">核查范围：{{ snapshot.coverage.note }}</p>
      <p v-if="pendingObjects" class="notice">本轮还有 {{ pendingObjects }} 个作品未处理，不能把它们算成正常。</p>
      <p v-if="job.status !== 'idle' && status.discovery_complete === false" class="notice">尚未完成目录发现，未处理作品总数仍未知。</p>
      <p v-if="status.inventory_errors" class="warning">本轮有 {{ status.inventory_errors }} 处目录读取异常，不代表已经查全。</p>
      <p v-if="status.readonly_inflight" class="notice">仍有 {{ status.readonly_inflight }} 个只读调用未退出。停止等待不代表底层请求已结束。</p>
      <p v-if="status.queued_rechecks" class="notice">{{ status.queued_rechecks }} 个局部重查已排队；停止后保留，下一次检查继续处理。</p>
      <p v-if="status.registration?.enabled" class="notice">
        <template v-if="!status.registration.subscribed_kinds?.length">当前没有可用的事件监听，不代表没有新下载或整理。</template>
        有 {{ status.registration.pending_receipts }} 条整理事件尚未完成预览复查。
        <template v-if="status.registration.last_scope?.unmatched_pending_receipts != null">
          上次完整枚举未能精确关联 {{ status.registration.last_scope.unmatched_pending_receipts }} 条待查事件。
        </template>
        <template v-if="status.registration.discarded_receipts">近期记录已轮替 {{ status.registration.discarded_receipts }} 条，不是完整历史。</template>
      </p>
      <p v-if="receiptMetrics && !awaitingResults" class="notice">本轮耗时 {{ formatAuditSeconds(receiptMetrics.wall_seconds) }}；任务结束时仍未返回的只读调用 {{ receiptMetrics.readonly_residual }} 个。</p>
      <details v-if="receiptMetrics && !awaitingResults">
        <summary>查看检查耗时与调用</summary>
        <p class="notice">清单发现 {{ formatAuditSeconds(receiptMetrics.inventory_seconds) }}；逐项核对与收口 {{ formatAuditSeconds(receiptMetrics.reconciliation_seconds) }}。无记录不表示零耗时。</p>
        <p v-if="receiptMetrics.pairs?.checked_pairs != null" class="notice">本轮核过 {{ receiptMetrics.pairs.checked_pairs }} 个文件关系候选对；候选对数不是作品或视频数。</p>
        <p v-for="row in readRows" :key="row.name" class="notice">
          {{ row.name }}：启动 {{ row.started }}，返回 {{ row.returned }}，异常 {{ row.errors }}，
          超时 {{ row.deadline }}，无可用槽位 {{ row.rejected }}；累计执行 {{ formatAuditSeconds(row.work) }}，累计派发 {{ formatAuditSeconds(row.dispatch) }}。
        </p>
        <p v-if="readRows.length" class="notice">并发调用的累计时间可以重叠，不能相加当成本轮耗时；返回数包含异常返回，超时与最终返回也可重叠。</p>
      </details>
    </section>

    <ReviewInbox v-show="!showRecord" :snapshot="snapshot" @open="openItem" />

    <div v-if="selected" class="backdrop" @click.self="closeDetail">
      <section ref="detailDialog" class="modal" role="dialog" aria-modal="true" :aria-label="selected.title" @keydown.tab="containFocus" @keydown.esc.stop.prevent="closeDetail">
        <button class="close" aria-label="关闭" @click="closeDetail">×</button>
        <h2 class="object-heading">{{ selected.identity?.title || selected.digest?.container_hint || selected.title }}</h2>
        <p v-if="selected.finding" class="lead">{{ shortReason(selected.finding, selected.reviewGroup) }}</p>
        <p v-if="message" class="warning" role="alert">{{ message }}</p>
        <p v-if="selected.repair_result?.status" class="notice">最近修复回读：{{ ({ running: '执行中，尚未完成', partial_or_failed: '部分执行或失败；旧许可已失效，请重新检查和预览', verification_pending: '等待回读，不能算成功', verification_read_error: '回读失败，不能算成功', verification_failed: '回读未通过，请重新检查', verified: '新入口与清理范围已回读通过' })[selected.repair_result.status] || '尚未完成' }}。已处理 {{ selected.repair_result.completed_sources?.length || 0 }} 个源文件。</p>

        <CandidateDesk :key="selected.id" :detail="selected" :picked="picked" :active-identity="identityReady && !choosingIdentity ? selected.identity : null"
          :editable="!identityReady || choosingIdentity" :api-post="post" :busy="busy || previewing" :mapping="candidateMapping" :file-refs="selectedFileRefs"
          :query="identityQuery" :search-state="detailSearchState" :translation-enabled="status.translate_enabled === true" @update:file-refs="selectedFileRefs=$event" @update:query="identityQuery=$event" @search="searchCandidates" @pick="picked=$event" @edit="editIdentity" />
        <section v-if="!identityReady || choosingIdentity" class="choice-area save-choice">
          <h3>采用这个候选</h3>
          <p v-if="!selected.source?.object?.complete" class="warning">文件清单还没读全，请重新检查后再保存。</p>
          <details>
            <summary>季集映射（可选，0 表示特别篇）</summary>
            <label>固定季度 <input v-model="mappingSeason" type="number" min="0" max="999" placeholder="自动解析" /></label>
            <label>官方剧集组 ID <input v-model="mappingGroup" maxlength="200" /></label>
            <label>官方集数识别格式 <input v-model="mappingFormat" maxlength="200" /></label>
            <label>集数偏移 <input v-model="mappingOffset" maxlength="30" /></label>
            <p class="notice">只在默认季集不适用时填写；确认后会同作品身份一起保存，并用于官方预览和执行。</p>
          </details>
          <p v-if="selected.digest?.episode_mapping_review" class="warning">部分裸集号依据同容器共同标题归纳，仅用于搜索；执行集号仍须检查官方预览，必要时设置映射。</p>
          <p>所选作品：{{ picked ? (picked.title || picked.original_title) : '尚未选择候选' }} · {{ selectedFileRefs.length ? `所选 ${selectedFileRefs.length} 个文件` : pickingScopeNeeded ? '请先选适用文件' : '当前作品' }}。只保存作品身份和季集设置，不整理文件。</p>
          <button class="primary" :disabled="!picked || busy || !selected.source?.object?.complete || (pickingScopeNeeded && !selectedFileRefs.length)" @click="confirmIdentity(picked)">保存所选身份</button>
        </section>
        <section v-if="identityReady && !choosingIdentity" class="choice-area">
          <h3>已采用的作品</h3>
          <p>{{ selected.identity.title || selected.identity.original_title }} · {{ selected.identity.year || '年份未知' }} · {{ selected.identity.media_type }} · {{ selected.identity.media_source }}/{{ selected.identity.media_id }}</p>
          <button v-if="!selected.relations?.disc_status && !selected.source?.object?.disc_title" class="secondary" :disabled="busy || previewing || !selected.source?.object?.complete" @click="previewRepair">{{ previewing ? '正在后台生成只读预览…' : '重新读取并生成修复预览' }}</button>
        </section>

        <details class="evidence previous"><summary>上次检查的依据</summary>
        <div class="facts">
          <div><span>文件读取</span><b>{{ selected.source?.object?.complete ? '完整' : '未完整' }}</b></div>
          <div><span>作品身份</span><b>{{ selected.identity_state === 'confirmed' ? '你已确认' : selected.identity_state === 'verified' ? '自动核验通过' : '尚未确定' }}</b></div>
          <div><span>预期归档位置</span><b>{{ selected.relations?.stale ? '需重新核对' : selected.relations?.leaf_counts ? `${selected.relations.leaf_counts.same} 项同一文件` : layerLabel(selected.adjudication?.physical?.status) }}</b></div>
        </div>

        <p v-if="selected.relations?.stale" class="warning">关系记录需要重新核验，本轮尚不能据此确认文件关联。</p>
        <p v-if="selected.adjudication?.stale || selected.finding?.current_job === false" class="warning">这是以前的记录，尚未在本轮证实。</p>
        <section v-if="selected.adjudication?.physical?.coverage?.source_video_count != null && !selected.relations?.disc_status" aria-label="源与预期位置"><h3>归档位置对照</h3>
          <div class="trail"><div>下载源<b>{{ selected.adjudication.physical.coverage.source_video_count }} 个视频</b></div><svg aria-hidden="true" viewBox="0 0 32 16"><path d="M1 8h28m-7-6 7 6-7 6"/></svg><div>官方预期入口<b>{{ selected.adjudication.physical.expected_associated ?? '—' }} 对关联 · {{ selected.adjudication.physical.expected_missing ?? '—' }} 对缺失</b></div></div>
        </section>
        <section v-if="mappingIssues.length" aria-label="季集差异"><h3>需要核对的季集 · {{ mappingIssues.length }} 项</h3>
          <table class="map-table"><thead><tr><th>源文件标记</th><th>官方预览</th><th>结论</th></tr></thead><tbody><tr v-for="row in mappingIssues.slice(0,mapLimit)" :key="row.ref"><td>{{ episodeLabel([row.season,...(row.episodes || [])]) }}{{ row.origin==='inferred' ? '（推断）' : '' }}</td><td>{{ row.official_mapping ? episodeLabel(row.official_mapping) : '未返回' }}</td><td>{{ row.status==='conflict' ? '不一致' : '资料不足' }}</td></tr></tbody></table>
          <button v-if="mapLimit<mappingIssues.length" class="secondary" @click="mapLimit+=20">查看更多季集</button>
        </section>
        <section v-if="selected.relations?.leaf_counts" aria-label="原盘结构核对"><h3>原盘结构 · {{ selected.relations.coverage?.disc_leaf_count }} 项</h3>
          <dl class="leaf-strip"><div v-for="(label,key) in discLabels" :key="key"><dt>{{ label }}</dt><dd>{{ selected.relations.leaf_counts[key] ?? '—' }}</dd></div><div><dt>未查</dt><dd>{{ selected.relations.coverage?.pending_pairs ?? '—' }}</dd></div></dl>
        </section>
        <section v-if="selected.preview?.disc_readonly && selected.relations?.disc_status === 'checked'" aria-label="原盘单项诊断">
          <h3>原盘单项诊断</h3>
          <p class="notice">按上次保存的预览，核对一个文件。不会重扫、重新预览或修复整盘。</p>
          <button class="secondary" :disabled="discProbing || busy || running || !readOnly" @click="probeDisc">{{ discProbing ? '正在核对…' : '核对一个原盘文件' }}</button>
          <div v-if="discReceipt" role="status">
            <div class="facts">
              <div v-for="fact in discProbeFacts(discReceipt)" :key="fact.label"><span>{{ fact.label }}</span><b>{{ fact.value }}</b></div>
            </div>
            <p class="notice">查询次数 {{ discReceipt.strict_read_attempts }}；目标读取 {{ discReceipt.timing_ms?.target ?? '—' }} ms，源读取 {{ discReceipt.timing_ms?.source ?? '—' }} ms。仅代表单个文件和保存的预览，不证明独立硬链接。</p>
          </div>
        </section>
        <details class="evidence"><summary>更多核对细节</summary><p>{{ selected.title }} · {{ provenanceLabel }}</p>
        <p v-for="fact in selected.finding?.findings || [selected.finding]" :key="fact?.id || fact?.reason" class="notice">{{ fact?.reason }}</p>
        <section v-if="selected.adjudication?.schema_version" aria-label="独立证据状态">
          <h3>各层事实分别保留</h3>
          <p class="notice">身份：{{ layerLabel(selected.adjudication.identity?.decision) }}；季集：{{ layerLabel(selected.adjudication.mapping?.status) }}；物理关系：{{ layerLabel(selected.adjudication.physical?.status) }}；当前策略：{{ layerLabel(selected.adjudication.policy?.status) }}。</p>
          <p v-if="selected.adjudication.stale" class="warning">这份分层记录的版本或源范围已经变化，需要重新核验，不能当作当前结论。</p>
          <p v-for="candidate in selected.supported_candidates || []" :key="candidate.key" class="notice">已有证据支持：{{ candidate.identity?.title || candidate.key }}。支持结果不会因其他层未知而消失，也不等于已经允许修复。</p>
          <p v-if="selected.adjudication.identity?.unknown_competitors?.length" class="warning">仍有 {{ selected.adjudication.identity.unknown_competitors.length }} 个相关未知竞争候选；已支持身份保留，暂不自动选中。</p>
          <p v-if="selected.adjudication.identity?.coverage?.details_pending" class="warning">候选详情尚有 {{ selected.adjudication.identity.coverage.details_pending }} 项未查完；这不是没有匹配。</p>
          <p class="notice">已证实同对象 {{ selected.adjudication.physical?.same_object_pairs || 0 }} 对，其中独立硬链接已核 {{ selected.adjudication.physical?.verified_pairs || 0 }} 对。公开接口不能区分软链接或路径别名时，不扩大结论。</p>
          <p class="notice">预期位置已关联 {{ selected.adjudication.physical?.expected_associated || 0 }} 项，明确缺失 {{ selected.adjudication.physical?.expected_missing || 0 }} 项，另处已关联 {{ selected.adjudication.physical?.other_associated || 0 }} 对。目标缺失不代表全库没有整理。</p>
          <p v-if="selected.adjudication.mapping?.per_file?.length" class="notice">逐文件季集：已核 {{ mappingCounts(selected.adjudication.mapping).complete }} 项，冲突 {{ mappingCounts(selected.adjudication.mapping).conflict }} 项，待查 {{ mappingCounts(selected.adjudication.mapping).pending }} 项，不适用 {{ mappingCounts(selected.adjudication.mapping).notApplicable }} 项。一项冲突不撤回其他文件的结果。</p>
          <details v-if="placementByRef.size">
            <summary>逐文件归档核对（{{ placementByRef.size }} 项）</summary>
            <p v-for="file in visibleFiles.filter(row => placementByRef.has(row.ref))" :key="file.ref">
              {{ file.name }}：{{ placementLabels[placementByRef.get(file.ref).status] }}；另有关联 {{ placementByRef.get(file.ref).other_associated }} 个
            </p>
            <div v-if="selected.files.length > 100"><button class="secondary" :disabled="filePage === 0" @click="filePage--">上一页</button> 第 {{ filePage + 1 }} 页 <button class="secondary" :disabled="(filePage + 1) * 100 >= selected.files.length" @click="filePage++">下一页</button></div>
          </details>
          <p v-if="selected.query_extraction?.status !== 'not_requested'" class="notice">AI 搜索词提取：{{ ({ queries: '已提取搜索词，不代表数据库验证通过', empty: '无可提取线索', unsupported: '公开能力不支持', timeout: '已超时', error: '调用错误', format_error: '输出格式或片段不合规', authentication_error: '密钥认证失败', permission_error: '没有访问权限', rate_limited: '服务商限流', request_rejected: '协议或参数被拒绝', endpoint_or_model_unavailable: '接口或模型不存在', network_error: '网络连接失败', budget_deferred: '本轮预算用完，尚未尝试' })[selected.query_extraction?.status] || '尚未请求' }}。模型只提供搜索线索，不决定身份。</p>
        </section>
        <p v-if="selected.identity_state === 'verified'" class="notice">数据库核验时间：{{ selected.identity_audit?.checked_at || '未知' }}。缓存绑定当前源指纹与核验策略，最长复用 24 小时；文件变化或核验失效后会重新检查。</p>
        <p v-if="selected.registration && !selected.registration.stale" class="notice">
          源文件登记：{{ selected.registration.observed_file_count }} 个路径{{ selected.registration.source_inventory === 'incomplete' ? '（范围未读完）' : '' }}。
          <template v-if="selected.registration.intent_status === 'competing_intents'">有冲突的下载意图，仅供参考。</template>
          <template v-else-if="selected.registration.intents?.length">有下载意图线索，仅供参考。</template>
          <template v-if="selected.registration.receipts?.length">有 {{ selected.registration.receipts.length }} 条对应到源路径的整理事件，不代表当前已整理或作品认对。</template>
          <template v-if="selected.registration.task_membership === 'members_observed'">本对象正片的任务成员路径与大小已对应；不代表整个下载任务完整或身份正确。</template>
          <template v-else>下载任务的完整文件归属未核验（已对应 {{ selected.registration.task_members?.length || 0 }} 个正片）。</template>
        </p>
        <p v-if="selected.digest?.episode_mapping_review" class="warning">作品身份与季集映射分开核验：存在推断集号，官方预览映射状态为 {{ selected.preview?.mapping?.status || '尚未核对' }}；身份通过不代表集号已通过。</p>
        <details v-if="selected.identity_audit?.detail_comparisons?.length">
          <summary>数据库详情字段核对（不含原始详情）</summary>
          <p v-for="(receipt, index) in selected.identity_audit.detail_comparisons" :key="index" class="notice">{{ receipt.requested_key || '请求身份缺失' }} → {{ receipt.returned_key || '详情身份缺失' }}：{{ Object.entries(receipt.fields).map(([key, value]) => `${key}=${value}`).join('；') }}</p>
        </details>
        <p v-if="selected.relations?.coverage?.unsupported_source_count" class="warning">{{ selected.relations.coverage.unsupported_source_count }} 个原盘或目录未进入逐文件配对；当前合同不支持其物理关系，不会算成正常或整理失败。</p>
        <p v-if="selected.relations?.disc_status === 'checked'" class="notice">原盘按官方预期目录核对 {{ selected.relations.coverage.disc_leaf_count }} 个结构文件；不代表播放或独立硬链接类型通过，不提供原盘修复。</p>
        <p v-if="selected.identity_audit?.decision?.noncompetitive_unread?.length" class="notice">另有 {{ selected.identity_audit.decision.noncompetitive_unread.length }} 个标题不相交的低相关候选未读取详情，已保留供审核。</p>
        <p v-if="selected.relations?.coverage" class="notice">候选已记录 {{ selected.relations.pairs?.length || 0 }} 对，本轮已查 {{ selected.relations.coverage.checked_pairs || 0 }} 对，待查 {{ selected.relations.coverage.pending_pairs || 0 }} 对。{{ selected.relations.coverage.note }}</p>
        <p v-if="selected.relations?.coverage" class="notice">源视频 {{ selected.relations.coverage.source_video_count ?? '未知' }} 个，已证实关联 {{ selected.relations.coverage.linked_source_count ?? '未知' }} 个，未关联或未证实 {{ selected.relations.coverage.unlinked_or_unproven_sources ?? '未知' }} 个；候选对数不是已覆盖视频数。</p>
        </details>
        </details>
        <section v-if="repairPlan" class="preview">
          <h3>整理前后对比</h3>
          <div class="compare-head"><b>原文件</b><b>当前硬链接</b><b>修复后</b></div>
          <div v-for="(row, index) in repairPlan.entries" :key="index" class="compare-row">
            <span>{{ row.source?.path }}</span><span>{{ row.old_items?.map(item => item.path).join('；') || row.current || '没有旧入口' }}</span><span>{{ row.expected }} · {{ row.action === 'keep' ? '保留，不重建' : '建立新链接' }}</span>
          </div>
          <p class="warning">先由 MoviePilot 建立缺少的新链接，全部回读证实后，才用官方单文件删除清理获准的旧入口。不清理父目录，不删除原始下载；执行失败会保留部分完成回执。</p>
          <p v-if="repairPlan.unplanned_files?.length" class="notice">另有 {{ repairPlan.unplanned_files.length }} 个附件或不支持的项目未列入官方计划，本次不会擅自处理。</p>
          <label v-if="repairPlan.entries.some(row => row.cleanup_attributable)"><input v-model="cleanupApproved" type="checkbox" /> 我另外同意清理预览中列出的旧入口</label>
          <p v-if="readOnly" class="notice">这是只读预览，不会执行。完成只读验收并获单项许可后，才在设置中关闭只读模式。</p>
          <button v-else-if="!confirmingRepair" class="danger" :disabled="busy || needsCleanupApproval" @click="confirmingRepair = true">继续到最终确认</button>
          <div v-else class="final-confirm"><b>确认按 {{ selected.identity.title }}（{{ selected.identity.year }} · {{ selected.identity.media_type }} · {{ selected.identity.media_source }}/{{ selected.identity.media_id }}）执行此计划？</b><button class="secondary" @click="confirmingRepair = false">返回</button><button class="danger" :disabled="busy || readOnly || needsCleanupApproval" @click="executeRepair">确认修复</button></div>
        </section>
      </section>
    </div>
  </main>
</template>

<style scoped>
.trail{display:flex;gap:1rem;align-items:center;flex-wrap:wrap}.trail div{display:grid;gap:.2rem;color:var(--muted)}.trail svg{width:2rem;stroke:var(--primary);fill:none;stroke-width:2}.map-table{width:100%;border-collapse:collapse;text-align:start}.map-table th,.map-table td{padding:.45rem;text-align:start;border-bottom:1px solid var(--line)}.candidate-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:.6rem}.candidate[aria-pressed=true]::after{content:'已选';color:var(--primary);font-weight:700}summary:focus-visible,button:focus-visible{outline:2px solid var(--primary);outline-offset:1px}.governor-shell .bar i{transition:none}
.evidence{margin:1rem 0}.evidence summary,summary{cursor:pointer}.leaf-strip{display:flex;flex-wrap:wrap;gap:1.2rem;padding:.8rem 0}.leaf-strip dt{color:var(--muted);font-size:.85rem}.leaf-strip dd{margin:0;font-size:1.4rem;font-variant-numeric:tabular-nums}.candidate[aria-pressed=true]{border-color:var(--primary);background:var(--primary-soft)}
.choice-area input[type=search]{max-width:100%;padding:8px;margin:8px;border:1px solid var(--line);border-radius:8px;color:var(--ink);background:var(--paper)}.choice-area fieldset{border:1px solid var(--line);margin-top:12px}.choice-area fieldset label{display:block;overflow-wrap:anywhere;margin:6px 0}
.governor-shell{--ink:rgb(var(--v-theme-on-surface,242,245,250));--muted:rgba(var(--v-theme-on-surface,242,245,250),.68);--line:rgba(var(--v-theme-on-surface,242,245,250),.13);--paper:rgba(var(--v-theme-surface-variant,var(--v-theme-surface,31,27,46)),.54);--surface:rgba(var(--v-theme-surface,31,27,46),.88);--primary:rgb(var(--v-theme-primary,179,157,219));--primary-soft:rgba(var(--v-theme-primary,179,157,219),.15);--amber:rgb(var(--v-theme-warning,255,183,77));--red:rgb(var(--v-theme-error,239,83,80));color:var(--ink);display:grid;gap:16px;padding:20px;max-width:1180px;margin:auto}.governor-shell h1,.governor-shell h2,.governor-shell h3,.governor-shell b,.governor-shell strong{color:var(--ink)}.hero,.status-card,.panel{background:var(--surface);border:1px solid var(--line);border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.18);backdrop-filter:blur(16px)}.hero{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding:26px;background:linear-gradient(135deg,var(--primary-soft),rgba(var(--v-theme-surface,31,27,46),.94) 56%,rgba(var(--v-theme-background,18,15,28),.9))}.eyebrow{margin:0 0 7px;color:var(--primary);font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.hero h1,.modal h2{margin:0;font-size:30px;line-height:1.15}.lead{max-width:720px;color:var(--muted);line-height:1.65}.lead.small{font-size:14px}.actions{display:flex;align-items:flex-start;gap:9px;flex-wrap:wrap;justify-content:flex-end}button{font:inherit}.primary,.secondary,.danger{border-radius:11px;padding:10px 15px;font-weight:700;cursor:pointer}.primary{border:0;color:rgb(var(--v-theme-on-primary,255,255,255));background:var(--primary)}.secondary{border:1px solid var(--line);background:var(--paper);color:var(--ink)}.danger{border:0;color:white;background:var(--red)}button:disabled{opacity:.48;cursor:not-allowed}.advanced{position:relative}.advanced summary{cursor:pointer;color:var(--muted);padding:10px}.advanced[open]{min-width:210px}.advanced p{font-size:12px;color:var(--muted);max-width:220px}.status-card{padding:17px 20px}.status-line{display:flex;justify-content:space-between;align-items:center}.status-line div{display:grid;gap:3px}.status-line span{color:var(--muted);font-size:13px}.bar{height:6px;background:rgba(var(--v-theme-on-surface,242,245,250),.09);border-radius:99px;margin-top:12px;overflow:hidden}.bar i{display:block;height:100%;background:var(--primary);transition:width .25s}.notice,.warning{font-size:1rem;line-height:1.55}.notice{color:var(--ink)}.warning{color:var(--amber)}.summary-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.summary-grid article{display:grid;gap:4px;padding:17px 19px;background:var(--paper);border:1px solid var(--line);border-radius:14px}.summary-grid strong{font-size:27px}.summary-grid span{font-size:12px;color:var(--muted)}.panel{overflow:hidden}.panel header{display:flex;justify-content:space-between;align-items:center;padding:20px 22px 14px}.panel h2{margin:0;font-size:19px}.panel header>span{color:var(--muted);font-size:13px}.result-row{width:100%;display:flex;justify-content:space-between;gap:18px;text-align:left;padding:15px 22px;border:0;border-top:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}.result-row:hover{background:var(--primary-soft)}.result-row span{display:grid;gap:5px}.result-row small{color:var(--muted);line-height:1.45}.result-row i{font-style:normal;color:var(--primary);white-space:nowrap}.review-panel{border-color:rgba(var(--v-theme-warning,255,183,77),.3)}.error-panel{border-color:rgba(var(--v-theme-error,239,83,80),.3)}.empty{padding:4px 22px 22px;color:var(--muted)}.backdrop{position:fixed;inset:0;background:rgba(5,4,9,.74);display:grid;place-items:center;padding:20px;z-index:50}.modal{position:relative;width:min(920px,96vw);max-height:90vh;overflow:auto;background:rgb(var(--v-theme-surface,31,27,46));color:var(--ink);border:1px solid var(--line);border-radius:20px;padding:28px;box-shadow:0 24px 80px #0008}.close{position:absolute;right:18px;top:14px;border:0;background:transparent;color:var(--ink);font-size:28px;cursor:pointer}.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:20px 0}.facts div{display:grid;gap:5px;padding:12px;background:var(--paper);border-radius:10px}.facts span{font-size:12px;color:var(--muted)}.choice-area{border-top:1px solid var(--line);padding-top:18px}.candidate{width:100%;display:grid;gap:5px;text-align:left;border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:11px;padding:12px;margin:8px 0;cursor:pointer}.candidate:hover{border-color:var(--primary)}.candidate span{font-size:12px;color:var(--muted)}.preview{margin-top:22px;padding-top:18px;border-top:1px solid var(--line)}.compare-head,.compare-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px;padding:10px;border-bottom:1px solid var(--line)}.compare-head{background:var(--paper);font-size:12px}.compare-row span{overflow-wrap:anywhere;font-size:12px}.final-confirm{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:12px}@media(max-width:760px){.governor-shell{padding:12px}.hero{display:grid}.actions{justify-content:flex-start}.summary-grid{grid-template-columns:1fr 1fr}.facts{grid-template-columns:1fr}.compare-head{display:none}.compare-row{grid-template-columns:1fr}.result-row{display:grid}.modal{padding:22px 16px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
.modal{width:min(1120px,calc(100vw - 2rem));padding:clamp(1rem,2.5vw,2rem);overscroll-behavior:contain}.modal .object-heading{font-size:clamp(1.35rem,2.3vw,1.8rem);line-height:1.3;overflow-wrap:anywhere;padding-inline-end:2.5rem}.modal>.lead{margin:.25rem 0 1rem}.previous{border-block-start:1px solid var(--line);padding-block-start:1rem}.save-choice{margin-block:1rem;display:grid;gap:.55rem}.save-choice>.primary{justify-self:start}.save-choice>p{margin:0}.choice-area label{overflow-wrap:anywhere}.modal .close:focus-visible{outline:2px solid var(--primary)}@media(max-width:760px){.backdrop{padding:0}.modal{max-height:94dvh;width:calc(100vw - .75rem);padding:1rem;border-radius:.8rem}.modal .close{top:.45rem;right:.65rem}}
</style>
