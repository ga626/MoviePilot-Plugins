import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-pcqpp-6-.js';

const {createElementVNode:_createElementVNode,vModelCheckbox:_vModelCheckbox,withDirectives:_withDirectives,createTextVNode:_createTextVNode,openBlock:_openBlock,createElementBlock:_createElementBlock} = await importShared('vue');


const _hoisted_1 = { class: "config-page" };
const _hoisted_2 = {
  class: "model-options",
  "aria-labelledby": "model-heading"
};

const {reactive} = await importShared('vue');


const _sfc_main = {
  __name: 'Config',
  props: { initialConfig: { type: Object, default: () => ({}) } },
  emits: ['save', 'close'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;
const config = reactive({ enabled: false, ai_enabled: false, translate_enabled: false, read_only: true, task_evidence_enabled: false, ...props.initialConfig });

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("main", _hoisted_1, [
    _cache[17] || (_cache[17] = _createElementVNode("h2", null, "媒体治理设置", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((config.enabled) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.enabled]
      ]),
      _cache[7] || (_cache[7] = _createTextVNode(" 启用媒体治理", -1))
    ]),
    _cache[18] || (_cache[18] = _createElementVNode("p", null, "启用后才可打开治理台；检查只在你点击开始后发生。", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((config.read_only) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.read_only]
      ]),
      _cache[8] || (_cache[8] = _createTextVNode(" 只读模式（默认开启）", -1))
    ]),
    _cache[19] || (_cache[19] = _createElementVNode("p", null, "只检查、保存身份选择和生成预览，不修改媒体。关闭不等于批准修复，仍须逐项预览和确认。", -1)),
    _createElementVNode("label", null, [
      _withDirectives(_createElementVNode("input", {
        "onUpdate:modelValue": _cache[2] || (_cache[2] = $event => ((config.task_evidence_enabled) = $event)),
        type: "checkbox"
      }, null, 512), [
        [_vModelCheckbox, config.task_evidence_enabled]
      ]),
      _cache[9] || (_cache[9] = _createTextVNode(" 记录新下载和整理事件（试验，默认关闭）", -1))
    ]),
    _cache[20] || (_cache[20] = _createElementVNode("p", null, "仅在插件账本保留近期事件的必要字段。不读取下载器或回补旧任务，不触发检查和整理。下次检查只在事件精确对应到源文件时刷新相应对象的预览。关闭后不再接收新事件，已存记录不删除。", -1)),
    _createElementVNode("section", _hoisted_2, [
      _cache[12] || (_cache[12] = _createElementVNode("h3", { id: "model-heading" }, "AI 助手", -1)),
      _cache[13] || (_cache[13] = _createElementVNode("p", null, [
        _createTextVNode("使用 MoviePilot 已配置的模型，无需为这个插件部署另一个助手。先在 "),
        _createElementVNode("a", {
          href: "#/setting?tab=system",
          target: "_blank",
          rel: "noopener"
        }, "设定 → 系统 → 基础设置 ↗"),
        _createTextVNode(" 找到「启用智能助手」；展开后可以选择服务商和模型、配置授权，并用「测试调用」验证连接。")
      ], -1)),
      _createElementVNode("label", null, [
        _withDirectives(_createElementVNode("input", {
          "onUpdate:modelValue": _cache[3] || (_cache[3] = $event => ((config.translate_enabled) = $event)),
          type: "checkbox"
        }, null, 512), [
          [_vModelCheckbox, config.translate_enabled]
        ]),
        _cache[10] || (_cache[10] = _createTextVNode(" 查作品中文名时使用 AI 建议", -1))
      ]),
      _cache[14] || (_cache[14] = _createElementVNode("p", null, "点「查作品中文名」会先比对已有数据库候选。开启后，缺少匹配的作品可再向模型查询已知中文名。相同作品复用结果，每次最多查 12 部，每小时最多 8 次模型请求。", -1)),
      _createElementVNode("label", null, [
        _withDirectives(_createElementVNode("input", {
          "onUpdate:modelValue": _cache[4] || (_cache[4] = $event => ((config.ai_enabled) = $event)),
          type: "checkbox"
        }, null, 512), [
          [_vModelCheckbox, config.ai_enabled]
        ]),
        _cache[11] || (_cache[11] = _createTextVNode(" 检查时帮我提取搜索词", -1))
      ]),
      _cache[15] || (_cache[15] = _createElementVNode("p", null, "仅当本地规则找不到可用搜索词时使用。每部作品最多发 3 段脱敏文件名，每轮检查最多 8 批；模型只提取关键词，仍由数据库找候选。", -1)),
      _cache[16] || (_cache[16] = _createElementVNode("p", null, "两个开关默认关闭。调用可能消耗宿主模型额度，不发送目录或整份文件清单。AI 不选择作品，不决定文件去向。开关状态不代表已验证连接或余额。", -1))
    ]),
    _createElementVNode("footer", null, [
      _createElementVNode("button", {
        onClick: _cache[5] || (_cache[5] = $event => (emit('close')))
      }, "关闭"),
      _createElementVNode("button", {
        class: "primary",
        onClick: _cache[6] || (_cache[6] = $event => (emit('save', config)))
      }, "保存")
    ])
  ]))
}
}

};
const Config = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-afb286be"]]);

export { Config as default };
