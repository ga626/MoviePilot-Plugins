<script setup>
import { computed, ref, watch } from 'vue'
import { inboxGroups, shortReason } from '../lib/review-inbox.js'
const props = defineProps({ snapshot: { type: Object, required: true } })
defineEmits(['open'])
const groups = computed(() => inboxGroups(props.snapshot))
const tabs = { decision: '等你决定', difference: '归档差异', system: '待程序核查', normal: '位置已核对', notice: '其他提醒', history: '以前的结果' }
const icons = { decision: 'M4 5h16v11H9l-5 4z', difference: 'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4', system: 'M12 3v9l5 3M3 12a9 9 0 1 0 3-7', normal: 'm4 12 5 5L20 6', notice: 'M12 4v10m0 3v2', history: 'M4 4v5h5m-5 0a9 9 0 1 1 0 7' }
const active = ref('decision'), query = ref(''), limit = ref(20)
const rows = computed(() => groups.value[active.value].filter(r => `${r.title} ${r.display_title || ''}`.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())))
watch([active, query], () => { limit.value = 20 })
</script>
<template>
  <section class="inbox" aria-label="作品审核收件箱">
    <nav aria-label="按任务查看"><button v-for="(label,key) in tabs" :key="key" :aria-pressed="active===key" @click="active=key; query=''">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="icons[key]"/></svg>{{ label }} <b>{{ groups[key].length }}</b>
    </button></nav>
    <header><h2>{{ tabs[active] }}</h2><input v-model="query" type="search" aria-label="在本栏搜索作品" placeholder="搜索本栏作品" /></header>
    <p v-if="active==='history'">这些结果未经本轮复核。</p>
    <button v-for="item in rows.slice(0,limit)" :key="item.object_id" class="work" @click="$emit('open',item)">
      <span><strong>{{ item.display_title || item.title }}</strong><small>{{ shortReason(item) }}</small></span><span class="act">{{ item.findings.length>1 ? `${item.findings.length} 项依据 · ` : '' }}{{ active==='decision' ? (item.kind==='mapping_confirmation'?'核对季集':'对比作品') : '查看依据' }} ›</span>
    </button>
    <p v-if="!rows.length">{{ query ? '本栏没有匹配的作品。' : active==='decision' ? '当前没有需要你选择作品或核对季集的项目。' : '本栏暂无记录。' }}</p>
    <button v-if="rows.length>limit" class="more" @click="limit+=20">再看 20 项（已显示 {{ limit }} / {{ rows.length }}）</button>
  </section>
</template>
<style scoped>
.inbox{border-block:1px solid var(--line);color:var(--ink)}nav,header,.work{display:flex;align-items:center;gap:.65rem}nav{flex-wrap:wrap;padding:.75rem 0;border-bottom:1px solid var(--line)}button,input{font:inherit;color:inherit}nav button,.more{background:transparent;border:1px solid transparent;padding:.55rem .65rem;cursor:pointer;border-radius:6px}nav button{display:inline-flex;align-items:center;gap:.4rem}nav button[aria-pressed=true]{color:var(--primary);background:var(--primary-soft);border-color:currentColor}svg{width:1.1rem;height:1.1rem;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}header{justify-content:space-between;padding:1.3rem 0 .6rem}h2{font-size:1.3rem;margin:0}input{border:1px solid var(--line);border-radius:6px;padding:.4rem .65rem;max-width:48%;background:var(--surface)}.work{width:100%;text-align:start;justify-content:space-between;background:transparent;border:0;border-top:1px solid var(--line);padding:.85rem .25rem;cursor:pointer}.work:hover,.more:hover{background:var(--primary-soft)}.work span:first-child{min-width:0;display:grid;gap:.25rem;overflow-wrap:anywhere}.work small,p{color:var(--muted);line-height:1.5}.act{color:var(--primary);font-size:.83rem;flex-shrink:0}button:focus-visible,input:focus-visible{outline:2px solid var(--primary);outline-offset:1px}@media(max-width:550px){nav{gap:.15rem}nav button{font-size:.85rem}.work{align-items:flex-start;flex-direction:column}}
</style>
