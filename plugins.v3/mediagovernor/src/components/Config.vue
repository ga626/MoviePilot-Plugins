<script setup>
import { reactive } from 'vue'
const props = defineProps({ initialConfig: { type: Object, default: () => ({}) } })
const emit = defineEmits(['save', 'close'])
const config = reactive({ enabled: false, ai_enabled: false, translate_enabled: false, read_only: true, task_evidence_enabled: false, ...props.initialConfig })
</script>
<template>
  <main class="config-page">
    <h2>媒体治理设置</h2>
    <label><input v-model="config.enabled" type="checkbox" /> 启用媒体治理</label>
    <p>启用后才可打开治理台；检查只在你点击开始后发生。</p>
    <label><input v-model="config.read_only" type="checkbox" /> 只读模式（默认开启）</label>
    <p>只检查、保存身份选择和生成预览，不修改媒体。关闭不等于批准修复，仍须逐项预览和确认。</p>
    <label><input v-model="config.task_evidence_enabled" type="checkbox" /> 记录新下载和整理事件（试验，默认关闭）</label>
    <p>仅在插件账本保留近期事件的必要字段。不读取下载器或回补旧任务，不触发检查和整理。下次检查只在事件精确对应到源文件时刷新相应对象的预览。关闭后不再接收新事件，已存记录不删除。</p>
    <section class="model-options" aria-labelledby="model-heading">
      <h3 id="model-heading">AI 助手</h3>
      <p>使用 MoviePilot 已配置的模型，无需为这个插件部署另一个助手。先在 <a href="#/setting?tab=system" target="_blank" rel="noopener">设定 → 系统 → 基础设置 ↗</a> 找到「启用智能助手」；展开后可以选择服务商和模型、配置授权，并用「测试调用」验证连接。</p>
      <label><input v-model="config.translate_enabled" type="checkbox" /> 查作品中文名时使用 AI 建议</label>
      <p>点「查作品中文名」会先比对已有数据库候选。开启后，缺少匹配的作品可再向模型查询已知中文名。相同作品复用结果，每次最多查 12 部，每小时最多 8 次模型请求。</p>
      <label><input v-model="config.ai_enabled" type="checkbox" /> 检查时帮我提取搜索词</label>
      <p>仅当本地规则找不到可用搜索词时使用。每部作品最多发 3 段脱敏文件名，每轮检查最多 8 批；模型只提取关键词，仍由数据库找候选。</p>
      <p>两个开关默认关闭。调用可能消耗宿主模型额度，不发送目录或整份文件清单。AI 不选择作品，不决定文件去向。开关状态不代表已验证连接或余额。</p>
    </section>
    <footer><button @click="emit('close')">关闭</button><button class="primary" @click="emit('save', config)">保存</button></footer>
  </main>
</template>
<style scoped>.config-page{padding:24px;color:rgb(var(--v-theme-on-background,232,231,241))}.config-page label{display:block;margin-top:18px;font-weight:650}.config-page p{margin:6px 0;color:rgba(var(--v-theme-on-surface,232,231,241),.65);font-size:13px}.model-options{margin-top:22px;padding-top:16px;border-top:1px solid rgba(var(--v-theme-on-surface),.14)}.model-options h3{font-size:1rem}.model-options a{color:rgb(var(--v-theme-primary));text-decoration:underline}.model-options a:focus-visible{outline:2px solid currentColor;outline-offset:3px}.config-page footer{display:flex;justify-content:flex-end;gap:9px;margin-top:22px}.config-page button{border:0;border-radius:8px;padding:8px 13px;cursor:pointer}.config-page .primary{background:rgb(var(--v-theme-primary,139,92,246));color:white}</style>
