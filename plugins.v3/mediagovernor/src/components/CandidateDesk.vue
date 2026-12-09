<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { candidateFacts, candidateKey, candidateList, candidateTitle, applyNameReceipt, pendingNameRefs, folderRows, inventoryTree, optionLabel, pathParts, scopeFiles, sourceFiles } from '../lib/candidate-desk.js'

const props = defineProps({ detail: { type: Object, required: true }, picked: Object, activeIdentity: Object, editable: Boolean,
  query: String, searchState: String, busy: Boolean, translationEnabled: Boolean, mapping: Object, fileRefs: { type: Array, default: () => [] }, apiPost: { type: Function, required: true } })
const emit = defineEmits(['update:query', 'update:fileRefs', 'search', 'pick', 'edit'])
const candidates = computed(() => candidateList(props.detail.candidates, props.activeIdentity))
const chosen = computed(() => props.editable ? props.picked : props.activeIdentity)
const chosenKey = computed(() => candidateKey(chosen.value))
const facts = computed(() => candidateFacts(chosen.value))
const files = computed(() => sourceFiles(props.detail.files))
const tree = computed(() => inventoryTree(files.value))
const directory = ref([])
const focused = ref('')
const fileLimit = ref(40)
const targetLimit = ref(24)
const sourceRows = computed(() => folderRows(tree.value, directory.value))
const visibleRows = computed(() => sourceRows.value.slice(0, fileLimit.value))
const inScope = computed(() => scopeFiles(files.value, directory.value, focused.value))
const needsScope = computed(() => Boolean(props.detail.digest?.membership_review_required) && !String(props.detail.source?.object?.group_key || '').startsWith('membership:'))
const refsSet = computed(() => new Set(props.fileRefs))
const rootName = computed(() => props.detail.source_root_name || '全部原文件')
const sourceTitle = computed(() => String(props.detail.title || '').split(/[\\/]/).filter(Boolean).pop() || '')
function navigate (parts) { directory.value = parts; focused.value = ''; fileLimit.value = 40; targetLimit.value = 24 }
function focusFile (id) { focused.value = focused.value === id ? '' : id; targetLimit.value = 24 }
function markRefs (ids, add = true) {
  const next = new Set(props.fileRefs)
  for (const id of ids) { if (add) next.add(id); else next.delete(id) }
  emit('update:fileRefs', [...next])
}
function displayTarget (row) { return row?.status === 'planned' && pathParts(row.target_parts).length ? [...(pathParts([row.target_library]).length ? [row.target_library] : []), ...row.target_parts].join(' / ') : row?.message || '没有可确认的目标位置' }
function choose (value) { emit('pick', candidates.value.find(c => candidateKey(c) === value) || null) }

// Send only registered file IDs. The user chooses when to look up a title.
const nameResults = ref({})
const nameQueries = ref({})
const doneRefs = ref(new Set())
const attempted = ref(new Map())
const rootInScope = computed(() => Boolean(props.detail.source_root_name && !directory.value.length && !focused.value))
const wantRoot = computed(() => rootInScope.value && !doneRefs.value.has('@title'))
const translating = ref(false)
const translationNote = ref('')
const translationScope = computed(() => pendingNameRefs(inScope.value, doneRefs.value, attempted.value))
const queryTerm = computed(() => {
  if (focused.value) return nameQueries.value[focused.value] || ''
  if (rootInScope.value && nameQueries.value['@title']) return nameQueries.value['@title']
  const known = new Set(inScope.value.map(f => nameQueries.value[f.ref]).filter(Boolean))
  return known.size === 1 ? [...known][0] : ''
})
function searchOriginal () {
  if (props.busy || !queryTerm.value) return
  if (!props.editable) emit('edit')
  emit('update:query', queryTerm.value)
  emit('search')
}
let translationGeneration = 0
const sourceSignature = computed(() => JSON.stringify([props.detail.id, props.detail.fingerprint]))
const nameEvidence = computed(() => JSON.stringify([sourceSignature.value, props.translationEnabled,
  candidates.value.map(c => [candidateKey(c), c.title, c.original_title, c.year, c.aliases])]))
watch(sourceSignature, () => navigate([]), { flush: 'sync' })
watch(nameEvidence, () => {
  translationGeneration++; translating.value = false; nameResults.value = {}; nameQueries.value = {}
  doneRefs.value = new Set(); attempted.value = new Map(); translationNote.value = ''
}, { flush: 'sync' })
watch(() => [directory.value, focused.value], () => { translationNote.value = '' })
async function translateHere () {
  if (translating.value) return
  const refs = translationScope.value.slice(0, 500)
  const includeRoot = wantRoot.value
  if (!refs.length && !includeRoot) return
  const seq = ++translationGeneration
  const view = JSON.stringify([directory.value, focused.value]); translating.value = true; translationNote.value = ''
  try {
    const result = await props.apiPost(`plugin/MediaGovernor/objects/${encodeURIComponent(props.detail.id)}/translate`, {
      fingerprint: props.detail.fingerprint, file_refs: refs, ...(includeRoot ? { include_title: true } : {})
    })
    if (seq !== translationGeneration) return
    const names = applyNameReceipt(result, includeRoot ? ['@title', ...refs] : refs)
    nameResults.value = { ...nameResults.value, ...names.display }
    nameQueries.value = { ...nameQueries.value, ...names.queries }
    doneRefs.value = new Set([...doneRefs.value, ...names.done])
    const visits = new Map(attempted.value)
    for (const id of refs) visits.set(id, seq)
    attempted.value = visits
    if (view === JSON.stringify([directory.value, focused.value])) {
      const beyondPage = translationScope.value.some(id => !attempted.value.has(id))
      translationNote.value = beyondPage ? '还有原文件未查询，可继续查作品中文名。' : result?.message || '暂时没有找到中文名，可以用原名查数据库。'
    }
  } catch {
    if (seq === translationGeneration && view === JSON.stringify([directory.value, focused.value])) translationNote.value = '暂时查不到中文名，可以再试一次。'
  } finally { if (seq === translationGeneration) translating.value = false }
}

// The request below is a simulation for this exact identity and file scope. Its result must never become a repair plan.
const preview = ref(null)
const previewState = ref('idle')
const previewMessage = ref('')
let generation = 0
let timer
const signature = computed(() => JSON.stringify([props.detail.id, props.detail.fingerprint, chosenKey.value, props.editable, props.mapping, [...props.fileRefs].sort()]))
const ready = computed(() => Boolean(chosenKey.value && props.detail.source?.object?.complete && (!needsScope.value || props.fileRefs.length)))
const previewRows = computed(() => new Map((preview.value?.rows || []).map(r => [r.ref, r])))
const targetFiles = computed(() => inScope.value.filter(f => !needsScope.value || refsSet.value.has(f.ref)))
const visibleTargets = computed(() => targetFiles.value.slice(0, targetLimit.value))
async function loadPreview () {
  clearTimeout(timer)
  if (!ready.value) return
  const seq = ++generation
  preview.value = null; previewState.value = 'loading'; previewMessage.value = ''
  const objectId = props.detail.id
  try {
    const receipt = await props.apiPost('plugin/MediaGovernor/identity/preview', {
      object_id: objectId, candidate_key: chosenKey.value, fingerprint: props.detail.fingerprint, mapping: props.mapping,
      ...(props.fileRefs.length ? { file_refs: [...props.fileRefs] } : {})
    })
    if (seq !== generation) return
    if (!receipt || receipt.candidate_key !== chosenKey.value || receipt.fingerprint !== props.detail.fingerprint || !Array.isArray(receipt.rows)) throw new Error('当前候选的预览未返回，请重试。')
    preview.value = receipt; previewState.value = 'done'
  } catch (err) {
    if (seq !== generation) return
    previewState.value = 'error'; previewMessage.value = err?.message || 'MoviePilot 没有返回预览，可稍后重试。'
  }
}
watch(signature, () => {
  generation++; clearTimeout(timer); preview.value = null; previewState.value = 'idle'; previewMessage.value = ''; targetLimit.value = 24
  if (ready.value && props.editable) { previewState.value = 'loading'; timer = setTimeout(loadPreview, 350) }
}, { immediate: true, flush: 'sync' })
onBeforeUnmount(() => { generation++; translationGeneration++; clearTimeout(timer) })
</script>

<template>
  <section class="desk" aria-label="候选作品与文件对照">
    <section class="chooser" aria-label="候选作品">
      <header class="heading"><h3>{{ editable ? '选择候选作品' : '当前采用的作品' }}</h3><button v-if="!editable" class="quiet" type="button" :disabled="busy" @click="emit('edit')">更换作品</button></header>
      <template v-if="editable">
        <form class="search" role="search" aria-label="搜索作品数据库" @submit.prevent="!busy && query?.trim() && emit('search')">
          <input type="search" aria-label="作品名称或关键词" :value="query" maxlength="120" placeholder="输入片名、原名或关键词" @input="emit('update:query', $event.target.value)" />
          <button class="action" type="submit" :disabled="busy || !query?.trim()">查数据库</button>
        </form>
        <p v-if="searchState" class="muted" role="status">{{ searchState }}</p>
        <label v-if="candidates.length" class="candidate-picker"><span>数据库候选（{{ candidates.length }}）</span><select :value="chosenKey" :disabled="busy" @change="choose($event.target.value)"><option value="">选择一部作品，查看整理预览</option><option v-for="c in candidates" :key="candidateKey(c)" :value="candidateKey(c)">{{ optionLabel(c) }}</option></select></label>
        <p v-else class="muted">还没有可选作品。可用原文件中的片名搜索；没有合适结果时，可以保留待办。</p>
      </template>
      <p v-else-if="chosen" class="adopted">{{ optionLabel(chosen) }}</p>
      <dl v-if="facts.length" class="candidate-facts"><div v-for="[label, value] in facts" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div></dl>
    </section>
    <div class="panes">
      <section class="pane" aria-label="原文件">
        <header class="heading"><h3>原文件</h3><span class="muted">{{ files.length }} 项</span></header>
        <p v-if="sourceTitle" class="source-name" title="原始名称">{{ sourceTitle }}</p>
        <div v-if="files.length || detail.source_root_name" class="translate-tools">
          <button type="button" class="quiet" :disabled="translating || (!wantRoot && !translationScope.length)" @click="translateHere">{{ translating ? '正在查作品中文名…' : '查作品中文名' }}</button>
          <button v-if="queryTerm" type="button" class="quiet" :disabled="busy" @click="searchOriginal">用原名搜索</button>
        </div>
        <p v-if="rootInScope && nameResults['@title']" class="translation">「{{ detail.source_root_name }}」 · {{ nameResults['@title'] }}</p>
        <p v-if="translationNote" class="muted" role="status">{{ translationNote }}</p>
        <nav class="crumbs" aria-label="原文件夹位置"><button type="button" :aria-current="!directory.length ? 'location' : undefined" @click="navigate([])">{{ rootName }}</button><template v-for="(part, i) in directory" :key="i"><span aria-hidden="true">/</span><button type="button" :aria-current="i === directory.length - 1 ? 'location' : undefined" @click="navigate(directory.slice(0, i + 1))">{{ part }}</button></template></nav>
        <p v-if="!detail.source?.object?.complete" class="muted">这里只显示已经读到的文件，清单还不完整。</p>
        <p v-if="sourceRows.some(f => !f.folder && !f.located)" class="muted">有些文件只记录了名称，上层目录未知。</p>
        <details v-if="needsScope" class="scope"><summary>选择属于这部作品的文件（已选 {{ fileRefs.length }}）</summary><p>有几组不同的标题，请勾选左侧文件，也可以按标题选一组。</p><div class="scope-actions"><button v-for="group in detail.file_groups || []" :key="group.hint" type="button" class="quiet" @click="markRefs(group.refs || [])">{{ group.hint }} · {{ group.count }} 项</button><button v-if="fileRefs.length" type="button" class="quiet" @click="emit('update:fileRefs', [])">清空所选</button></div></details>
        <ul class="files" aria-label="当前文件夹"><li v-for="row in visibleRows" :key="row.key">
          <input v-if="needsScope && row.ref" type="checkbox" :aria-label="`采用候选时包含 ${row.name}`" :checked="refsSet.has(row.ref)" @change="markRefs([row.ref], $event.target.checked)" />
          <button v-if="row.folder" type="button" class="entry" @click="navigate([...directory, row.name])"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7V5h6l2 2h10v13H3Z"/></svg><span class="entry-text">{{ row.name }}<span v-if="nameResults[row.ref]" class="translation">{{ nameResults[row.ref] }}</span></span><span class="arrow" aria-hidden="true">›</span></button>
          <template v-else><button type="button" class="entry" :aria-pressed="focused === row.ref" @click="focusFile(row.ref)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6Zm8 0v5h4"/></svg><span class="entry-text">{{ row.name }}<span v-if="!row.located" class="hint">上层目录未知</span><span v-if="nameResults[row.ref]" class="translation">{{ nameResults[row.ref] }}</span></span></button></template>
        </li></ul>
        <p v-if="!sourceRows.length" class="muted">没有已登记的下一级文件。</p>
        <button v-if="fileLimit < sourceRows.length" type="button" class="quiet" @click="fileLimit+=40">显示更多文件（还有 {{ sourceRows.length - fileLimit }} 项）</button>
      </section>
      <section class="pane" aria-label="采用后的预览"><header class="heading"><h3>采用后的预览</h3><span class="muted">只读</span></header>
        <p v-if="chosen" class="subtitle">{{ candidateTitle(chosen) }} · {{ chosen.year || '年份未知' }}</p>
        <p v-if="!chosenKey" class="empty-state">先在上方选择作品，再看每个文件会整理到哪里。</p>
        <p v-else-if="!detail.source?.object?.complete" class="empty-state">文件清单还没读全，暂时不能预览。</p>
        <p v-else-if="needsScope && !fileRefs.length" class="empty-state">左侧有几组不同的标题。选好属于这部作品的文件后，这里会列出对应结果。</p>
        <p v-else-if="previewState==='loading'" class="empty-state" role="status">正在向 MoviePilot 读取这个候选的整理预览…</p>
        <div v-else-if="previewState==='error'" class="empty-state" role="status"><p>{{ previewMessage }}</p><button class="quiet" type="button" @click="loadPreview">重试预览</button></div>
        <button v-else-if="previewState==='idle'" class="action" type="button" @click="loadPreview">查看整理预览</button>
        <template v-else>
          <p class="muted" role="status">{{ preview?.message }}</p><button v-if="preview?.status === 'unavailable'" class="quiet" type="button" @click="loadPreview">重试预览</button>
          <div v-if="focused" class="focus-note"><span>正在对照选中的原文件</span><button class="quiet" type="button" @click="focusFile(focused)">查看本目录</button></div>
          <ul class="targets" aria-label="逐文件整理预览"><li v-for="f in visibleTargets" :key="f.ref"><span class="from">{{ f.parts.join(' / ') }}</span><strong>{{ displayTarget(previewRows.get(f.ref)) }}</strong><span v-if="previewRows.get(f.ref)?.status === 'planned' && previewRows.get(f.ref)?.message" class="muted">{{ previewRows.get(f.ref).message }}</span></li></ul>
          <p v-if="!targetFiles.length" class="muted">当前文件夹没有选入预览的文件。</p>
          <button v-if="targetLimit < targetFiles.length" type="button" class="quiet" @click="targetLimit+=24">显示更多结果（还有 {{ targetFiles.length - targetLimit }} 项）</button>
        </template>
      </section>
    </div>
  </section>
</template>

<style scoped>
.desk,.chooser,.pane{min-width:0}.desk{display:grid;gap:1rem;color:var(--ink)}.chooser,.pane{padding:1rem;border:1px solid var(--line);border-radius:12px}.chooser{display:grid;gap:.65rem}.pane{align-self:stretch}.desk p,.desk h3,.desk dl,.desk dd,.desk ul{margin:0}.desk button,.desk select,.desk input{font:inherit}.desk button,.scope summary{cursor:pointer}.desk button:disabled,.desk select:disabled{opacity:.52;cursor:not-allowed}.desk :is(button,input,select,summary):focus-visible{outline:2px solid var(--primary);outline-offset:2px}.heading,.search,.focus-note{display:flex;align-items:center;justify-content:space-between;gap:.65rem}.heading h3{font-size:1.12rem;line-height:1.4}.desk .muted,.source-name,.subtitle,.from,.focus-note,.scope p{color:var(--muted)}.search input,.candidate-picker select,.action,.quiet{border:1px solid var(--line);border-radius:8px;background:var(--paper);color:var(--ink);padding:.45rem .65rem;line-height:1.4}.candidate-picker select option{background:rgb(var(--v-theme-surface,31,27,46));color:var(--ink)}.search input{min-width:0;flex:1}.search .action,.quiet{flex:none}.quiet{background:transparent}.candidate-picker{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.65rem}.candidate-picker select{appearance:auto;width:100%;height:2.65rem}.candidate-facts,.scope-actions{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem}.candidate-facts div{display:flex;gap:.4rem;overflow-wrap:anywhere}.candidate-facts dt{color:var(--muted)}.adopted{font-weight:650}.panes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.pane>*+*{margin-top:.65rem!important}.source-name,.subtitle,.empty-state,.scope p{overflow-wrap:anywhere;line-height:1.5}.crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem;color:var(--muted)}.crumbs button{border:0;color:inherit;background:transparent;text-decoration:underline;overflow-wrap:anywhere;padding:.18rem}.crumbs [aria-current]{text-decoration:none;color:var(--ink)}.files,.targets{list-style:none;padding:0;max-height:24rem;overflow-y:auto;overscroll-behavior:contain}.files li{display:flex;align-items:center;min-width:0}.files input[type=checkbox]{appearance:auto;margin:0 .2rem;flex:none}.entry{display:flex;align-items:center;gap:.55rem;flex:1;min-width:0;color:var(--ink);padding:.55rem .25rem;background:transparent;border:0;text-align:start;font-size:1rem}.entry svg{width:1.1rem;height:1.1rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.65}.entry span,.targets li{overflow-wrap:anywhere}.entry .arrow{margin-inline-start:auto;font-size:1.2rem}.entry:hover,.entry[aria-pressed=true]{background:var(--primary-soft)}.files li+li,.targets li+li{border-top:1px solid var(--line)}.targets li{display:grid;gap:.2rem;padding:.5rem .15rem}.targets strong{font-weight:600}.target-path{word-break:break-word}.targets .from{font-size:.95rem}.scope{border-block:1px solid var(--line);padding:.45rem 0}.scope p,.scope-actions{margin-top:.45rem!important}.scope .quiet{max-width:100%;overflow-wrap:anywhere}.empty-state{padding:.6rem 0}.empty-state button{margin-top:.55rem}.desk button:disabled:hover{background:var(--paper)}@media(max-width:700px){.panes{grid-template-columns:1fr}.chooser,.pane{padding:.8rem}.candidate-picker{grid-template-columns:1fr;gap:.2rem}.files,.targets{max-height:19rem}.search,.heading{flex-wrap:wrap}}
.entry-text{display:grid;gap:.18rem}.translation,.hint{color:var(--muted);font-size:.92rem}.translate-tools{display:flex;align-items:center;gap:.55rem;flex-wrap:wrap}
</style>
