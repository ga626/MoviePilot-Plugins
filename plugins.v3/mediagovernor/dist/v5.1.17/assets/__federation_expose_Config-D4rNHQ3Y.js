import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-pcqpp-6-.js';

const {createElementVNode:_createElementVNode,vModelCheckbox:_vModelCheckbox,withDirectives:_withDirectives,createTextVNode:_createTextVNode,openBlock:_openBlock,createElementBlock:_createElementBlock} = await importShared('vue');


const _hoisted_1 = { class: "config-page" };

const {reactive} = await importShared('vue');


const _sfc_main = {
  __name: 'Config',
  props: { initialConfig: { type: Object, default: () => ({}) } },
  emits: ['save', 'close'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;
const config = reactive({ enabled: false, ai_enabled: false, read_only: true, task_evidence_enabled: false, ...props.initialConfig });

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("main", _hoisted_1, [
    _cache[10] || (_cache[10] = _createElementVNode("h2", null, "媒体治理设置", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((config.enabled) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.enabled]
      ]),
      _cache[6] || (_cache[6] = _createTextVNode(" 启用媒体治理", -1))
    ]),
    _cache[11] || (_cache[11] = _createElementVNode("p", null, "启用后才可打开治理台；检查只在你点击开始后发生。", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((config.read_only) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.read_only]
      ]),
      _cache[7] || (_cache[7] = _createTextVNode(" 只读模式（默认开启）", -1))
    ]),
    _cache[12] || (_cache[12] = _createElementVNode("p", null, "只检查、保存身份选择和生成预览，不修改媒体。关闭不等于批准修复，仍须逐项预览和确认。", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((config.task_evidence_enabled) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.task_evidence_enabled]
      ]),
      _cache[8] || (_cache[8] = _createTextVNode(" 记录新下载和整理事件（试验，默认关闭）", -1))
    ]),
    _cache[13] || (_cache[13] = _createElementVNode("p", null, "仅在插件账本保留近期事件的必要字段。不读取下载器或回补旧任务，不触发检查和整理。下次检查只在事件精确对应到源文件时刷新相应对象的预览。关闭后不再接收新事件，已存记录不删除。", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[3] || (_cache[3] = $event => ((config.ai_enabled) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.ai_enabled]
      ]),
      _cache[9] || (_cache[9] = _createTextVNode(" 允许 AI 提取脏文件名搜索词（默认关闭）", -1))
    ]),
    _cache[14] || (_cache[14] = _createElementVNode("p", null, "只在本地规则提取不出可用搜索词时使用；数据库报错、候选多或季集未知不会触发。开启表示允许将最多三个脱敏基名片段发给宿主已配置模型，可能计费；不发送路径、历史或整包文件清单。每项一次、最多两个搜索词，再回查数据库；AI不决定身份。", -1)),
    _cache[15] || (_cache[15] = _createElementVNode("p", null, "模型地址、协议、模型名和密钥在 MoviePilot 全局 LLM 设置配置；本插件不另存密钥。请勿把密钥粘贴到聊天。此开关不代表连接已验证，也不启用全局 Agent 或自动整理。关闭 AI 不影响规则、数据库和物理调查。", -1)),
    _cache[16] || (_cache[16] = _createElementVNode("aside", null, "本轮开发版本用于只读验证。公开接口不支持的关系只标未知；不会用 AI 猜测硬链接，也不会删除原始下载。", -1)),
    _createElementVNode("footer", null, [
      _createElementVNode("button", {
        onClick: _cache[4] || (_cache[4] = $event => (emit('close')))
      }, "关闭"),
      _createElementVNode("button", {
        class: "primary",
        onClick: _cache[5] || (_cache[5] = $event => (emit('save', config)))
      }, "保存")
    ])
  ]))
}
}

};
const Config = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-1fb98584"]]);

export { Config as default };
