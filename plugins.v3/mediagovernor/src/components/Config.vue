<script setup>
import { reactive } from 'vue'
const props = defineProps({ initialConfig: { type: Object, default: () => ({}) } })
const emit = defineEmits(['save', 'close'])
const config = reactive({ enabled: false, ai_enabled: false, read_only: true, task_evidence_enabled: false, ...props.initialConfig })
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
    <label><input v-model="config.ai_enabled" type="checkbox" /> 允许 AI 提取脏文件名搜索词（默认关闭）</label>
    <p>只在本地规则提取不出可用搜索词时使用；数据库报错、候选多或季集未知不会触发。开启表示允许将最多三个脱敏基名片段发给宿主已配置模型，可能计费；不发送路径、历史或整包文件清单。每项一次、最多两个搜索词，再回查数据库；AI不决定身份。</p>
    <p>模型地址、协议、模型名和密钥在 MoviePilot 全局 LLM 设置配置；本插件不另存密钥。请勿把密钥粘贴到聊天。此开关不代表连接已验证，也不启用全局 Agent 或自动整理。关闭 AI 不影响规则、数据库和物理调查。</p>
    <aside>本轮开发版本用于只读验证。公开接口不支持的关系只标未知；不会用 AI 猜测硬链接，也不会删除原始下载。</aside>
    <footer><button @click="emit('close')">关闭</button><button class="primary" @click="emit('save', config)">保存</button></footer>
  </main>
</template>
<style scoped>.config-page{padding:24px;color:rgb(var(--v-theme-on-background,232,231,241))}.config-page label{display:block;margin-top:18px;font-weight:650}.config-page p{margin:6px 0;color:rgba(var(--v-theme-on-surface,232,231,241),.65);font-size:13px}.config-page aside{margin-top:22px;padding:12px;border-radius:9px;background:rgba(33,150,243,.16);font-size:13px}.config-page footer{display:flex;justify-content:flex-end;gap:9px;margin-top:22px}.config-page button{border:0;border-radius:8px;padding:8px 13px;cursor:pointer}.config-page .primary{background:rgb(var(--v-theme-primary,139,92,246));color:white}</style>
