<script setup>
import { computed, ref, watch } from 'vue'
import { inboxGroups, shortReason } from '../lib/review-inbox.js'
const props = defineProps({ snapshot: { type: Object, required: true } })
defineEmits(['open'])
const groups = computed(() => inboxGroups(props.snapshot))
const tabs = { decision: '需要你确认', difference: '整理结果有出入', system: '暂时查不清', normal: '已在预计位置找到', notice: '其他提醒', history: '以前的结果' }
const icons = { decision: 'M4 5h16v11H9l-5 4z', difference: 'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4', system: 'M12 3v9l5 3M3 12a9 9 0 1 0 3-7', normal: 'm4 12 5 5L20 6', notice: 'M12 4v10m0 3v2', history: 'M4 4v5h5m-5 0a9 9 0 1 1 0 7' }
const active = ref('decision'), query = ref(''), limit = ref(20)
const view = ref('cards')
const rows = computed(() => groups.value[active.value].filter(r => `${r.title} ${r.display_title || ''}`.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())))
watch([active, query], () => { limit.value = 20 })
</script>
<template>
  <section class="inbox" aria-label="作品审核收件箱">
    <nav aria-label="按任务查看"><button v-for="(label,key) in tabs" :key="key" :aria-pressed="active===key" @click="active=key; query=''">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path :d="icons[key]"/></svg>{{ label }} <b>{{ groups[key].length }}</b>
    </button></nav>
    <header>
      <h2>{{ tabs[active] }}</h2>
      <div class="tools">
        <input v-model="query" type="search" aria-label="在本栏搜索作品" placeholder="搜索本栏作品" />
        <div role="group" aria-label="显示方式" class="view-choices">
          <button type="button" :aria-pressed="view==='cards'" @click="view='cards'">卡片</button>
          <button type="button" :aria-pressed="view==='list'" @click="view='list'">列表</button>
        </div>
      </div>
    </header>
    <div class="work-list" :data-view="view">
      <button v-for="item in rows.slice(0,limit)" :key="item.object_id" type="button" class="work" @click="$emit('open',item,active)">
        <span class="work-content"><strong>{{ item.display_title || item.title }}</strong><span>{{ shortReason(item, active) }}</span></span>
        <span class="act">{{ active==='decision' ? (item.kind==='mapping_confirmation'?'核对季集':'查看作品') : '查看详情' }}<span aria-hidden="true"> ›</span></span>
      </button>
    </div>
    <p v-if="!rows.length" role="status">{{ query ? '本栏没有匹配的作品。' : active==='decision' ? '目前没有列出需要你确认的作品。' : '本栏暂无记录。' }}</p>
    <button v-if="rows.length>limit" class="more" @click="limit+=20">再看 20 项（已显示 {{ limit }} / {{ rows.length }}）</button>
  </section>
</template>
<style scoped>
.inbox { color: var(--ink); min-width: 0 }
nav, header, .tools, .view-choices { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap }
nav { padding-block: .75rem; border-block: 1px solid var(--line) }
button, input { font: inherit; color: inherit }
button { cursor: pointer }
nav button, .more, .view-choices button { background: transparent; border: 1px solid transparent; padding: .45rem .7rem; border-radius: .4rem }
nav button { display: inline-flex; align-items: center; gap: .4rem }
nav button[aria-pressed=true], .view-choices button[aria-pressed=true] { background: var(--primary-soft); border-color: currentColor; color: var(--primary) }
svg { width: 1.1rem; height: 1.1rem; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round }
header { justify-content: space-between; padding: 1.2rem 0 .8rem }
h2 { margin: 0; font-size: 1.3rem }
input, .view-choices { border: 1px solid var(--line); border-radius: .5rem; background: var(--surface) }
input { padding: .45rem .65rem; min-width: 0; width: min(100%, 13rem) }
.view-choices { gap: 0; flex-wrap: nowrap; padding: .125rem }
.work-list { display: grid }
.work-list[data-view=cards] { grid-template-columns: repeat(auto-fill,minmax(min(100%,15rem),1fr)); gap: .75rem }
.work { min-width: 0; color: var(--ink); background: var(--surface); text-align: start; display: flex; justify-content: space-between; gap: .75rem }
[data-view=cards] .work { flex-direction: column; align-items: start; padding: 1rem; border: 1px solid var(--line); border-radius: .75rem }
[data-view=list] .work { align-items: center; padding: .7rem .25rem; border: 0; border-bottom: 1px solid var(--line); background: transparent }
.work-content { display: grid; min-width: 0; gap: .35rem; overflow-wrap: anywhere }
.work-content > span, .act, p { color: var(--muted); line-height: 1.5 }
.act { white-space: nowrap }
.work:hover, .more:hover { background: var(--primary-soft) }
button:focus-visible, input:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px }
</style>
