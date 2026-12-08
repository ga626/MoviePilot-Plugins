import { importShared } from './__federation_fn_import-JrT3xvdd.js';
import { _ as _export_sfc } from './_plugin-vue_export-helper-pcqpp-6-.js';

const humanIdentity = new Set(['source_identifier_conflict', 'source_identifier_ambiguous', 'source_structure_ambiguous', 'source_year_missing', 'source_title_unresolved', 'database_ambiguous', 'database_no_exact_match', 'database_detail_conflict', 'database_detail_missing']);
const reasons = {
  database_ambiguous: '有几个名称相近的作品，需要区分。', database_no_exact_match: '还没有找到完全匹配的作品。',
  database_detail_conflict: '候选作品的资料与源文件对不上。', database_detail_missing: '候选作品缺少用来区分版本的资料。',
  database_error: '作品资料暂时没有读到。', database_budget_exhausted: '还有候选作品的资料没有查完。',
  source_identifier_conflict: '不同线索指向了不同作品。', source_year_missing: '缺少可以核对的年份。',
  source_structure_ambiguous: '从文件名还看不出是电影还是剧集。', source_title_unresolved: '还不能从文件名确定是哪部作品。',
  source_identifier_ambiguous: '文件中的作品编号不一致，或只有部分文件有编号。',
  source_incomplete: '源文件还没有读全。', source_ambiguous: '从已读到的文件还不能确定作品。',
  database_unavailable: '暂时无法查询作品详情。', database_page_full: '还有候选作品没有查完。',
  database_detail_contract: '查回的详情和要查的不是同一部作品。',
  identity_confirmation: '还不能确定是哪部作品。', mapping_confirmation: '还不能确定文件对应哪一季、哪一集。',
  native_failure: '在预计的媒体库位置没有找到文件。', expected_target_missing: '在预计的媒体库位置没有找到文件。',
  target_occupied: '预计的位置上是别的文件或文件夹。', false_success: '媒体库里的结果和整理预览不一致。',
  relation_confirmation: '还不能确定两处指向的是不是同一个文件。', preview_error: '没能读到 MoviePilot 的整理预览。',
  preview_unresolved: '整理预览没有给出完整位置。', read_error: '有些信息这次没能读到。',
  path_deviation: '在别处找到了文件，预计的位置还要核对。', additional_entrance: '在其他位置也找到了这个文件。',
  attachment_notice: '配套附件的预览有问题，正片的位置单独核对。', rule_change: '当前的整理规则需要再核对。',
  manual_change: '媒体库文件有过手动改动。'
};
function shortReason (item, group) {
  if (group === 'history' || item.current_job === false) return '这是以前的记录，这次还没有核对。'
  if (group === 'normal') return '这次在预计的媒体库位置找到了对应文件。'
  return reasons[item.audit_reason] || reasons[item.kind] || '打开作品可以查看具体情况。'
}
function inboxGroups (snapshot) {
  const groups = Object.fromEntries(['decision', 'difference', 'system', 'normal', 'notice', 'history'].map(key => [key, new Map()]));
  function add (key, item) {
    const map = groups[key]; const id = item.object_id;
    if (!id) return
    if (!map.has(id)) map.set(id, { ...item, findings: [] });
    map.get(id).findings.push(item);
  }
  for (const item of snapshot.confirmations || []) {
    const human = item.kind === 'mapping_confirmation' || (item.kind === 'identity_confirmation' && humanIdentity.has(item.audit_reason));
    add(human ? 'decision' : 'system', item);
  }
  for (const [field, key] of [['errors','system'], ['problems','difference'], ['normal','normal'], ['notices','notice'], ['history','history']]) {
    for (const item of snapshot[field] || []) add(key, item);
  }
  return Object.fromEntries(Object.entries(groups).map(([key, map]) => [key, [...map.values()]]))
}

const {renderList:_renderList$1,Fragment:_Fragment$1,openBlock:_openBlock$1,createElementBlock:_createElementBlock$1,createElementVNode:_createElementVNode$1,toDisplayString:_toDisplayString$1,createTextVNode:_createTextVNode$1,vModelText:_vModelText$1,withDirectives:_withDirectives$1,unref:_unref$1,createCommentVNode:_createCommentVNode$1} = await importShared('vue');


const _hoisted_1$1 = {
  class: "inbox",
  "aria-label": "作品审核收件箱"
};
const _hoisted_2$1 = { "aria-label": "按任务查看" };
const _hoisted_3$1 = ["aria-pressed", "onClick"];
const _hoisted_4$1 = {
  "aria-hidden": "true",
  viewBox: "0 0 24 24"
};
const _hoisted_5$1 = ["d"];
const _hoisted_6$1 = { class: "tools" };
const _hoisted_7$1 = {
  role: "group",
  "aria-label": "显示方式",
  class: "view-choices"
};
const _hoisted_8$1 = ["aria-pressed"];
const _hoisted_9$1 = ["aria-pressed"];
const _hoisted_10$1 = ["data-view"];
const _hoisted_11$1 = ["onClick"];
const _hoisted_12$1 = { class: "work-content" };
const _hoisted_13$1 = { class: "act" };
const _hoisted_14$1 = {
  key: 0,
  role: "status"
};

const {computed: computed$1,ref: ref$1,watch} = await importShared('vue');

const _sfc_main$1 = {
  __name: 'ReviewInbox',
  props: { snapshot: { type: Object, required: true } },
  emits: ['open'],
  setup(__props) {

const props = __props;

const groups = computed$1(() => inboxGroups(props.snapshot));
const tabs = { decision: '需要你确认', difference: '整理结果有出入', system: '暂时查不清', normal: '已在预计位置找到', notice: '其他提醒', history: '以前的结果' };
const icons = { decision: 'M4 5h16v11H9l-5 4z', difference: 'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4', system: 'M12 3v9l5 3M3 12a9 9 0 1 0 3-7', normal: 'm4 12 5 5L20 6', notice: 'M12 4v10m0 3v2', history: 'M4 4v5h5m-5 0a9 9 0 1 1 0 7' };
const active = ref$1('decision'), query = ref$1(''), limit = ref$1(20);
const view = ref$1('cards');
const rows = computed$1(() => groups.value[active.value].filter(r => `${r.title} ${r.display_title || ''}`.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())));
watch([active, query], () => { limit.value = 20; });

return (_ctx, _cache) => {
  return (_openBlock$1(), _createElementBlock$1("section", _hoisted_1$1, [
    _createElementVNode$1("nav", _hoisted_2$1, [
      (_openBlock$1(), _createElementBlock$1(_Fragment$1, null, _renderList$1(tabs, (label, key) => {
        return _createElementVNode$1("button", {
          key: key,
          "aria-pressed": active.value===key,
          onClick: $event => {active.value=key; query.value='';}
        }, [
          (_openBlock$1(), _createElementBlock$1("svg", _hoisted_4$1, [
            _createElementVNode$1("path", {
              d: icons[key]
            }, null, 8, _hoisted_5$1)
          ])),
          _createTextVNode$1(_toDisplayString$1(label) + " ", 1),
          _createElementVNode$1("b", null, _toDisplayString$1(groups.value[key].length), 1)
        ], 8, _hoisted_3$1)
      }), 64))
    ]),
    _createElementVNode$1("header", null, [
      _createElementVNode$1("h2", null, _toDisplayString$1(tabs[active.value]), 1),
      _createElementVNode$1("div", _hoisted_6$1, [
        _withDirectives$1(_createElementVNode$1("input", {
          "onUpdate:modelValue": _cache[0] || (_cache[0] = $event => ((query).value = $event)),
          type: "search",
          "aria-label": "在本栏搜索作品",
          placeholder: "搜索本栏作品"
        }, null, 512), [
          [_vModelText$1, query.value]
        ]),
        _createElementVNode$1("div", _hoisted_7$1, [
          _createElementVNode$1("button", {
            type: "button",
            "aria-pressed": view.value==='cards',
            onClick: _cache[1] || (_cache[1] = $event => (view.value='cards'))
          }, "卡片", 8, _hoisted_8$1),
          _createElementVNode$1("button", {
            type: "button",
            "aria-pressed": view.value==='list',
            onClick: _cache[2] || (_cache[2] = $event => (view.value='list'))
          }, "列表", 8, _hoisted_9$1)
        ])
      ])
    ]),
    _createElementVNode$1("div", {
      class: "work-list",
      "data-view": view.value
    }, [
      (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(rows.value.slice(0,limit.value), (item) => {
        return (_openBlock$1(), _createElementBlock$1("button", {
          key: item.object_id,
          type: "button",
          class: "work",
          onClick: $event => (_ctx.$emit('open',item,active.value))
        }, [
          _createElementVNode$1("span", _hoisted_12$1, [
            _createElementVNode$1("strong", null, _toDisplayString$1(item.display_title || item.title), 1),
            _createElementVNode$1("span", null, _toDisplayString$1(_unref$1(shortReason)(item, active.value)), 1)
          ]),
          _createElementVNode$1("span", _hoisted_13$1, [
            _createTextVNode$1(_toDisplayString$1(active.value==='decision' ? (item.kind==='mapping_confirmation'?'核对季集':'查看作品') : '查看详情'), 1),
            _cache[4] || (_cache[4] = _createElementVNode$1("span", { "aria-hidden": "true" }, " ›", -1))
          ])
        ], 8, _hoisted_11$1))
      }), 128))
    ], 8, _hoisted_10$1),
    (!rows.value.length)
      ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_14$1, _toDisplayString$1(query.value ? '本栏没有匹配的作品。' : active.value==='decision' ? '目前没有列出需要你确认的作品。' : '本栏暂无记录。'), 1))
      : _createCommentVNode$1("", true),
    (rows.value.length>limit.value)
      ? (_openBlock$1(), _createElementBlock$1("button", {
          key: 1,
          class: "more",
          onClick: _cache[3] || (_cache[3] = $event => (limit.value+=20))
        }, "再看 20 项（已显示 " + _toDisplayString$1(limit.value) + " / " + _toDisplayString$1(rows.value.length) + "）", 1))
      : _createCommentVNode$1("", true)
  ]))
}
}

};
const ReviewInbox = /*#__PURE__*/_export_sfc(_sfc_main$1, [['__scopeId',"data-v-9eb30ca5"]]);

/**
 * MoviePilot 的联邦页面在不同宿主版本会多包一层或两层 data。
 * 业务代码只接受最终负载；失败响应始终原样抛出，不能被误当成空数据。
 */
function unwrapMoviePilotResponse (value) {
  let current = value;
  const seen = new Set();
  for (let depth = 0; depth < 6 && current && typeof current === 'object'; depth += 1) {
    if (seen.has(current)) break
    seen.add(current);
    if (current.success === false) throw new Error(current.message || 'MoviePilot 请求失败')
    if (!Object.prototype.hasOwnProperty.call(current, 'data') || current.data === undefined) break
    current = current.data;
  }
  return current
}

// 只展示各层回执；不能从“无错误”自行推导正常或修复权限。
const layerLabel = value => ({ complete: '本层已查完', partial: '本层未查完或尚未证实', not_checked: '尚未检查', unsupported: '宿主不支持', not_applicable: '不适用', supported: '已有支持，尚未唯一确认', verified: '已核验', confirmed: '你已确认', conflict: '有实际冲突', unresolved: '尚无充分证据' }[value] || '尚未检查');

function mappingCounts (mapping) {
  const result = { complete: 0, conflict: 0, pending: 0, notApplicable: 0 };
  for (const row of mapping?.per_file || []) {
    if (row.status === 'complete') result.complete++;
    else if (row.status === 'conflict') result.conflict++;
    else if (row.status === 'not_applicable') result.notApplicable++;
    else result.pending++;
  }
  return result
}

function discProbeFacts (receipt) {
  const path = receipt?.path_match?.status;
  const target = receipt?.target;
  const relation = receipt?.relation?.status;
  const matched = path === 'matched';
  const present = matched && target?.presence === 'present';
  const file = present && target?.actual_type === 'file';
  return [
    { label: '保存的预览路径', value: matched ? '相对路径一致' : path === 'mismatch' ? '路径不一致' : '尚未证实' },
    { label: '目标实际状态', value: present ? (target.actual_type === 'dir' ? '位置被目录占用' : file ? '文件存在' : '存在，类型未知') : matched && target?.presence === 'confirmed_absent' ? '确认不存在' : '尚未证实' },
    { label: '与源文件的关系', value: file && relation === 'same' ? '同一文件对象' : file && relation === 'different' ? '不同文件对象' : '尚未证实' }
  ]
}

// 只投影既有计数；固定标签、不回显路径或可变的调用参数。
const stages = [
  ['目录与历史', ['下载目录配置读取', '媒体库目录配置读取', '整理历史读取', '下载目录读取', '目录读取', '源容器读取', '下载根读回']],
  ['身份搜索', ['源身份数据库搜索', '作品识别', '候选搜索']],
  ['候选详情', ['源身份数据库详情', '线索候选详情']],
  ['候选短补查', ['源身份候选补查']],
  ['预览与规则', ['预览规则读取', '官方预览']],
  ['文件关系', ['本地对象索引', '源对象索引', '文件关系核验']],
  ['AI 搜索线索', ['提取搜索词']]
];

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
const formatAuditSeconds = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
  ? (value >= 10 ? value.toFixed(0) : value.toFixed(1)) + ' 秒'
  : '未记录';

function auditReadRows (metrics) {
  if (!metrics?.reads || typeof metrics.reads !== 'object') return []
  const known = new Set(stages.flatMap(([, keys]) => keys));
  return [...stages, ['其他只读调用', Object.keys(metrics.reads).filter(key => !known.has(key))]]
    .filter(([, keys]) => keys.some(key => Object.hasOwn(metrics.reads, key)))
    .map(([name, keys]) => {
      const total = { name, started: 0, returned: 0, errors: 0, deadline: 0, rejected: 0, work: 0, dispatch: 0 };
      for (const key of keys) {
        const row = metrics.reads[key];
        if (!row) continue
        total.started += count(row.started);
        total.returned += count(row.returned);
        total.errors += count(row.errors);
        total.deadline += count(row.deadline_exceeded);
        total.rejected += count(row.slot_rejected);
        total.work += typeof row.worker_seconds === 'number' && Number.isFinite(row.worker_seconds) && row.worker_seconds >= 0 ? row.worker_seconds : 0;
        total.dispatch += typeof row.dispatch_seconds === 'number' && Number.isFinite(row.dispatch_seconds) && row.dispatch_seconds >= 0 ? row.dispatch_seconds : 0;
      }
      return total
    })
}

const {createElementVNode:_createElementVNode,toDisplayString:_toDisplayString,openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode,normalizeStyle:_normalizeStyle,createTextVNode:_createTextVNode,Fragment:_Fragment,unref:_unref,renderList:_renderList,vShow:_vShow,withDirectives:_withDirectives,createVNode:_createVNode,vModelText:_vModelText,withModifiers:_withModifiers,vModelCheckbox:_vModelCheckbox} = await importShared('vue');


const _hoisted_1 = { class: "governor-shell" };
const _hoisted_2 = { class: "hero" };
const _hoisted_3 = { class: "lead small" };
const _hoisted_4 = { class: "actions" };
const _hoisted_5 = ["disabled"];
const _hoisted_6 = ["disabled"];
const _hoisted_7 = ["aria-expanded"];
const _hoisted_8 = { class: "advanced" };
const _hoisted_9 = ["disabled"];
const _hoisted_10 = {
  class: "status-card",
  "aria-live": "polite"
};
const _hoisted_11 = { class: "status-line" };
const _hoisted_12 = { key: 0 };
const _hoisted_13 = { key: 0 };
const _hoisted_14 = {
  key: 0,
  class: "bar"
};
const _hoisted_15 = {
  key: 1,
  class: "warning"
};
const _hoisted_16 = {
  key: 2,
  class: "notice"
};
const _hoisted_17 = {
  key: 3,
  class: "notice"
};
const _hoisted_18 = {
  id: "mg-check-record",
  class: "status-card",
  "aria-label": "检查记录"
};
const _hoisted_19 = {
  key: 0,
  class: "warning"
};
const _hoisted_20 = { key: 1 };
const _hoisted_21 = {
  key: 2,
  class: "notice"
};
const _hoisted_22 = {
  key: 3,
  class: "notice"
};
const _hoisted_23 = {
  key: 4,
  class: "notice"
};
const _hoisted_24 = {
  key: 5,
  class: "warning"
};
const _hoisted_25 = {
  key: 6,
  class: "notice"
};
const _hoisted_26 = {
  key: 7,
  class: "notice"
};
const _hoisted_27 = {
  key: 8,
  class: "notice"
};
const _hoisted_28 = {
  key: 9,
  class: "notice"
};
const _hoisted_29 = { key: 10 };
const _hoisted_30 = { class: "notice" };
const _hoisted_31 = {
  key: 0,
  class: "notice"
};
const _hoisted_32 = {
  key: 1,
  class: "notice"
};
const _hoisted_33 = ["aria-label"];
const _hoisted_34 = {
  key: 0,
  class: "lead"
};
const _hoisted_35 = {
  key: 1,
  class: "warning",
  role: "alert"
};
const _hoisted_36 = {
  key: 2,
  class: "notice"
};
const _hoisted_37 = { class: "facts" };
const _hoisted_38 = {
  key: 3,
  class: "warning"
};
const _hoisted_39 = {
  key: 4,
  class: "warning"
};
const _hoisted_40 = {
  key: 5,
  "aria-label": "源与预期位置"
};
const _hoisted_41 = { class: "trail" };
const _hoisted_42 = {
  key: 6,
  "aria-label": "季集差异"
};
const _hoisted_43 = { class: "map-table" };
const _hoisted_44 = {
  key: 7,
  "aria-label": "原盘结构核对"
};
const _hoisted_45 = { class: "leaf-strip" };
const _hoisted_46 = {
  key: 8,
  "aria-label": "原盘单项诊断"
};
const _hoisted_47 = ["disabled"];
const _hoisted_48 = {
  key: 0,
  role: "status"
};
const _hoisted_49 = { class: "facts" };
const _hoisted_50 = { class: "notice" };
const _hoisted_51 = { class: "evidence" };
const _hoisted_52 = {
  key: 0,
  "aria-label": "独立证据状态"
};
const _hoisted_53 = { class: "notice" };
const _hoisted_54 = {
  key: 0,
  class: "warning"
};
const _hoisted_55 = {
  key: 1,
  class: "warning"
};
const _hoisted_56 = {
  key: 2,
  class: "warning"
};
const _hoisted_57 = { class: "notice" };
const _hoisted_58 = { class: "notice" };
const _hoisted_59 = {
  key: 3,
  class: "notice"
};
const _hoisted_60 = { key: 4 };
const _hoisted_61 = { key: 0 };
const _hoisted_62 = ["disabled"];
const _hoisted_63 = ["disabled"];
const _hoisted_64 = {
  key: 5,
  class: "notice"
};
const _hoisted_65 = {
  key: 1,
  class: "notice"
};
const _hoisted_66 = {
  key: 2,
  class: "notice"
};
const _hoisted_67 = {
  key: 3,
  class: "warning"
};
const _hoisted_68 = { key: 4 };
const _hoisted_69 = {
  key: 5,
  class: "warning"
};
const _hoisted_70 = {
  key: 6,
  class: "notice"
};
const _hoisted_71 = {
  key: 7,
  class: "notice"
};
const _hoisted_72 = {
  key: 8,
  class: "notice"
};
const _hoisted_73 = {
  key: 9,
  class: "notice"
};
const _hoisted_74 = ["disabled"];
const _hoisted_75 = {
  key: 10,
  class: "choice-area"
};
const _hoisted_76 = {
  key: 0,
  class: "warning"
};
const _hoisted_77 = {
  key: 1,
  class: "warning"
};
const _hoisted_78 = {
  key: 2,
  class: "warning"
};
const _hoisted_79 = { key: 3 };
const _hoisted_80 = ["onClick"];
const _hoisted_81 = ["value"];
const _hoisted_82 = ["disabled"];
const _hoisted_83 = ["disabled"];
const _hoisted_84 = { class: "candidate-grid" };
const _hoisted_85 = ["aria-pressed", "disabled", "onClick"];
const _hoisted_86 = { key: 5 };
const _hoisted_87 = ["disabled"];
const _hoisted_88 = {
  key: 11,
  class: "choice-area"
};
const _hoisted_89 = ["disabled"];
const _hoisted_90 = ["disabled"];
const _hoisted_91 = {
  key: 12,
  class: "preview"
};
const _hoisted_92 = {
  key: 0,
  class: "notice"
};
const _hoisted_93 = { key: 1 };
const _hoisted_94 = {
  key: 2,
  class: "notice"
};
const _hoisted_95 = ["disabled"];
const _hoisted_96 = {
  key: 4,
  class: "final-confirm"
};
const _hoisted_97 = ["disabled"];

const {computed,onBeforeUnmount,onMounted,ref} = await importShared('vue');


const _sfc_main = {
  __name: 'AppPage',
  props: { api: { type: Object, default: () => ({}) } },
  setup(__props) {

const props = __props;
const snapshot = ref({ status: { job: { status: 'idle', phase: 'IDLE', total: 0, done: 0, current: '尚未检查', error: '' }, counts: {}, objects: 0 }, problems: [], confirmations: [], errors: [] });
const busy = ref(false);
const showRecord = ref(false);
const message = ref('');
const resultSyncError = ref(false);
const selected = ref(null);
const discReceipt = ref(null);
const discProbing = ref(false);
const repairPlan = ref(null);
const confirmingRepair = ref(false);
const identityQuery = ref('');
const selectedFileRefs = ref([]);
const choosingIdentity = ref(false);
const picked = ref(null);
const showAllCandidates = ref(false);
const mapLimit = ref(6);
const mappingIssues = computed(() => (selected.value?.adjudication?.mapping?.per_file || []).filter(row => ['partial','conflict'].includes(row.status)));
const episodeLabel = ([season, start, end] = []) => `${season == null ? '季未知' : `S${season}`} · ${start == null ? '集未知' : `E${start}${end != null && end !== start ? `–${end}` : ''}`}`;
const discLabels = { same: '同一文件', different: '不同文件', directory: '目录占位', missing: '入口缺失', unknown: '未证实' };
const cleanupApproved = ref(false);
const previewing = ref(false);
const mappingSeason = ref('');
const mappingGroup = ref('');
const mappingFormat = ref('');
const mappingOffset = ref('');
const filePage = ref(0);
const visibleFiles = computed(() => (selected.value?.files || []).slice(filePage.value * 100, (filePage.value + 1) * 100));
const liveStatus = ref(null);
const status = computed(() => liveStatus.value || snapshot.value.status || {});
const receiptMetrics = computed(() => snapshot.value.status?.metrics);
const readRows = computed(() => auditReadRows(receiptMetrics.value));
const placementByRef = computed(() => new Map((selected.value?.adjudication?.placement?.files || []).map(row => [row.ref, row])));
const placementLabels = {
  expected_associated: '预期入口已关联', target_occupied: '预期入口是另一文件',
  misplaced: '已查到明确错放', rule_change: '另有旧规则入口',
  missing_with_alternate: '预期入口缺失，另处有关联', expected_missing: '预期入口缺失',
  mapping_pending: '季集待核，保留文件关系', not_checked: '尚无可核对目标', unproven: '预期入口未证实'
};
let timer = null;
let refreshRevision = 0;
let detailRevision = 0;
let refreshing = false;
let polling = false;
let lastResultsAt = 0;

const job = computed(() => status.value.job || {});
const running = computed(() => job.value.status === 'running');
const sameTerminal = (live, result) => Boolean(live?.id && live.id === result?.id &&
  live.status === result.status && live.finished_at === result.finished_at);
const awaitingResults = computed(() => {
  const live = liveStatus.value?.job;
  return Boolean(live?.id && live.status !== 'running' && live.status !== 'idle' &&
    !sameTerminal(live, snapshot.value.status?.job))
});
const readOnly = computed(() => status.value.read_only !== false);
const needsCleanupApproval = computed(() => repairPlan.value?.entries?.some(row => row.cleanup_attributable) && !cleanupApproved.value);
const stopping = computed(() => running.value && Boolean(job.value.cancel_requested));
const progress = computed(() => job.value.total ? Math.round((job.value.done || 0) * 100 / job.value.total) : 0);
const pendingObjects = computed(() => status.value.pending_objects || 0);
const identityReady = computed(() => ['confirmed', 'verified'].includes(selected.value?.identity_state));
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
}[selected.value?.provenance] || '尚无确认依据'));
const statusTitle = computed(() => awaitingResults.value ? '正在同步检查结果' : ({
  running: stopping.value ? '正在停止' : '正在后台检查',
  completed: '检查完成',
  failed: '检查失败',
  cancelled: '检查已停止',
  interrupted: '上次检查已中断'
}[job.value.status] || '等待检查'));

function failure (error, fallback) {
  message.value = error?.message || fallback;
}

async function get (path) {
  return unwrapMoviePilotResponse(await props.api.get(path, { feedback: 'silent' }))
}

async function post (path, body) {
  return unwrapMoviePilotResponse(await props.api.post(path, body, { feedback: 'silent' }))
}

async function refresh () {
  if (refreshing) return
  refreshing = true;
  const revision = ++refreshRevision;
  try {
    const result = await get('plugin/MediaGovernor/findings');
    if (revision === refreshRevision) {
      if (awaitingResults.value && !sameTerminal(liveStatus.value.job, result?.status?.job)) return
      snapshot.value = result;
      liveStatus.value = null;
      resultSyncError.value = false;
      lastResultsAt = Date.now();
    }
  } catch (error) {
    if (awaitingResults.value) resultSyncError.value = true;
    else failure(error, '没有读到媒体治理状态');
  } finally { refreshing = false; }
}

async function pollAudit () {
  if (polling || refreshing) return
  polling = true;
  const revision = refreshRevision;
  try {
    const latest = await get('plugin/MediaGovernor/audit/status');
    if (revision !== refreshRevision) return
    const shown = snapshot.value.status?.job || {};
    const next = latest.job || {};
    liveStatus.value = latest;
    if (next.id !== shown.id) {
      if (next.status === 'running') {
        const history = [...snapshot.value.problems, ...snapshot.value.confirmations, ...snapshot.value.errors, ...(snapshot.value.notices || []), ...(snapshot.value.history || [])];
        snapshot.value = { status: latest, problems: [], confirmations: [], errors: [], notices: [], normal: [], history };
      }
      await refresh();
    } else if (awaitingResults.value || next.status !== shown.status || (next.status !== 'running' && latest.metrics && !snapshot.value.status?.metrics)
      || (next.phase === 'RECONCILING' && next.done !== shown.done && Date.now() - lastResultsAt >= 5000)) {
      await refresh();
    }
  } catch (error) {
    if (awaitingResults.value) resultSyncError.value = true;
    else failure(error, '没有读到媒体治理进度');
  } finally { polling = false; }
}

async function start (mode) {
  busy.value = true;
  message.value = '';
  try {
    await post('plugin/MediaGovernor/audit/start', { mode });
    await refresh();
  } catch (error) {
    failure(error, '没有启动检查');
  } finally {
    busy.value = false;
  }
}

async function cancel () {
  if (stopping.value) return
  message.value = '正在停止当前只读检查，已经完成的结果会保留。';
  try {
    await post('plugin/MediaGovernor/audit/start', { mode: 'cancel' });
    await refresh();
  } catch (error) {
    failure(error, '没有提交停止请求');
  }
}

async function openItem (item, group) {
  const revision = ++detailRevision;
  discReceipt.value = null;
  busy.value = true;
  message.value = '';
  repairPlan.value = null;
  confirmingRepair.value = false;
  try {
    const detail = await get(`plugin/MediaGovernor/objects/${encodeURIComponent(item.object_id)}`);
    if (revision !== detailRevision) return
    selected.value = detail;
    picked.value = null;
    showAllCandidates.value = false;
    mapLimit.value = 6;
    selected.value.finding = group === 'history' ? { ...item, current_job: false } : item;
    selected.value.reviewGroup = group;
    identityQuery.value = selected.value.digest?.container_hint || '';
    selectedFileRefs.value = [];
    choosingIdentity.value = false;
    filePage.value = 0;
    cleanupApproved.value = false;
    mappingSeason.value = detail.identity?.season ?? '';
    mappingGroup.value = detail.identity?.episode_group || '';
    mappingFormat.value = detail.identity?.epformat?.format || '';
    mappingOffset.value = detail.identity?.epformat?.offset || '';
  } catch (error) {
    failure(error, '没有读到这部作品的证据');
  } finally {
    busy.value = false;
  }
}

async function probeDisc () {
  if (!selected.value?.preview?.disc_readonly || discProbing.value || running.value || !readOnly.value) return
  const revision = detailRevision;
  const objectId = selected.value.id;
  discProbing.value = true;
  discReceipt.value = null;
  message.value = '';
  try {
    const receipt = await post(`plugin/MediaGovernor/objects/${encodeURIComponent(objectId)}/disc-probe`, {});
    if (revision !== detailRevision || selected.value?.id !== objectId) return
    if (receipt?.scope !== 'single_saved_disc_leaf') throw new Error('没有收到单项诊断回执')
    discReceipt.value = receipt;
  } catch (error) {
    if (revision === detailRevision && selected.value?.id === objectId) message.value = '原盘单项诊断未完成，未改变已有结论。';
  } finally {
    discProbing.value = false;
  }
}

function candidateKey (candidate) {
  const source = ['tmdb', 'the_movie_db'].includes(String(candidate?.media_source || '').toLowerCase()) ? 'themoviedb' : String(candidate?.media_source || '').toLowerCase();
  return `${source}:${candidate?.media_id || ''}:${candidate?.media_type || 'unknown'}`
}

function editIdentity () {
  picked.value = null;
  choosingIdentity.value = true;
  repairPlan.value = null;
  confirmingRepair.value = false;
  cleanupApproved.value = false;
}

async function confirmIdentity (candidate) {
  if (!selected.value) return
  busy.value = true;
  try {
    const mapping = { season: mappingSeason.value === '' ? null : Number(mappingSeason.value), episode_group: mappingGroup.value || null,
      epformat: mappingFormat.value || mappingOffset.value ? { ...(selected.value.identity?.epformat || {}), format: mappingFormat.value || null, offset: mappingOffset.value || null } : selected.value.identity?.epformat || null };
    const result = await post('plugin/MediaGovernor/identity/confirm', { object_id: selected.value.id, candidate_key: candidateKey(candidate), mapping, ...(selectedFileRefs.value.length ? { file_refs: selectedFileRefs.value } : {}) });
    message.value = result?.queued_rechecks ? '身份已保存，已排队局部重查，不会重新扫描全部目录。' : '身份已保存，只重新核对这个源容器。';
    selected.value = null;
    await refresh();
  } catch (error) {
    failure(error, '没有保存作品身份');
  } finally {
    busy.value = false;
  }
}

async function searchCandidates () {
  if (!selected.value) return
  if (previewing.value) {
    message.value = '请等待当前只读预览结束后再改选作品。';
    return
  }
  const revision = detailRevision;
  const objectId = selected.value.id;
  busy.value = true;
  repairPlan.value = null;
  try {
    const { finding, reviewGroup } = selected.value;
    const result = await post('plugin/MediaGovernor/identity/search', { object_id: objectId, query: identityQuery.value });
    if (revision !== detailRevision || selected.value?.id !== objectId) return
    selected.value = result;
    picked.value = null;
    showAllCandidates.value = false;
    selected.value.finding = finding;
    selected.value.reviewGroup = reviewGroup;
    choosingIdentity.value = true;
    message.value = '数据库只提供候选，请核对年份和类型后选择。';
  } catch (error) {
    failure(error, '没有读到数据库候选');
  } finally {
    busy.value = false;
  }
}

async function previewRepair () {
  if (!selected.value) return
  const revision = detailRevision;
  const objectId = selected.value.id;
  busy.value = true;
  try {
    previewing.value = true;
    repairPlan.value = null;
    const result = await post(`plugin/MediaGovernor/repair/${encodeURIComponent(objectId)}`, { action: 'preview' });
    if (revision !== detailRevision || selected.value?.id !== objectId) return
    acceptPreview(result);
    confirmingRepair.value = false;
    cleanupApproved.value = false;
  } catch (error) {
    previewing.value = false;
    failure(error, '没有生成当前修复预览');
  } finally {
    busy.value = false;
  }
}

function acceptPreview (result) {
  if (result.status === 'completed') { repairPlan.value = result.plan; previewing.value = false; }
  else if (['failed', 'interrupted'].includes(result.status)) { message.value = result.message || '预览未完成，请重试'; previewing.value = false; }
  else if (result.token) { repairPlan.value = result; previewing.value = false; }
}

let pollingPreview = false;
async function refreshPreview () {
  if (!selected.value || !previewing.value || pollingPreview) return
  const revision = detailRevision;
  const objectId = selected.value.id;
  pollingPreview = true;
  try {
    const result = await post(`plugin/MediaGovernor/repair/${encodeURIComponent(objectId)}`, { action: 'preview_status' });
    if (revision === detailRevision && selected.value?.id === objectId) acceptPreview(result);
  } catch (error) { if (revision === detailRevision) failure(error, '读取后台预览状态失败，可稍后重新预览'); }
  finally { pollingPreview = false; }
}

async function executeRepair () {
  if (!selected.value || !repairPlan.value?.token) return
  busy.value = true;
  try {
    const result = await post(`plugin/MediaGovernor/repair/${encodeURIComponent(selected.value.id)}`, { action: 'execute', token: repairPlan.value.token, cleanup_approved: cleanupApproved.value });
    message.value = result.message || 'MoviePilot 已完成重建，正在复核。';
    selected.value = null;
    repairPlan.value = null;
    await refresh();
  } catch (error) {
    failure(error, 'MoviePilot 没有完成重建');
  } finally {
    busy.value = false;
  }
}

function closeDetail () {
  detailRevision++;
  discReceipt.value = null;
  selected.value = null;
  repairPlan.value = null;
  confirmingRepair.value = false;
  previewing.value = false;
}

onMounted(async () => {
  await refresh();
  timer = window.setInterval(() => { if (running.value || awaitingResults.value || status.value.readonly_inflight || status.value.queued_rechecks) pollAudit(); refreshPreview(); }, 1500);
});
onBeforeUnmount(() => { window.clearInterval(timer); refreshRevision++; detailRevision++; });

return (_ctx, _cache) => {
  return (_openBlock(), _createElementBlock("main", _hoisted_1, [
    _createElementVNode("section", _hoisted_2, [
      _createElementVNode("div", null, [
        _cache[20] || (_cache[20] = _createElementVNode("h1", null, "作品审核台", -1)),
        _createElementVNode("p", _hoisted_3, "MediaGovernor 5.1.17 · " + _toDisplayString(readOnly.value ? '只读模式' : '已允许修复预览与确认'), 1)
      ]),
      _createElementVNode("div", _hoisted_4, [
        (running.value)
          ? (_openBlock(), _createElementBlock("button", {
              key: 0,
              class: "secondary",
              disabled: stopping.value,
              onClick: cancel
            }, _toDisplayString(stopping.value ? '正在停止…' : '停止检查'), 9, _hoisted_5))
          : _createCommentVNode("", true),
        _createElementVNode("button", {
          class: "primary",
          disabled: busy.value || running.value || awaitingResults.value,
          onClick: _cache[0] || (_cache[0] = $event => (start('incremental')))
        }, "检查现在", 8, _hoisted_6),
        _createElementVNode("button", {
          type: "button",
          class: "secondary",
          "aria-expanded": showRecord.value,
          "aria-controls": "mg-check-record",
          onClick: _cache[1] || (_cache[1] = $event => (showRecord.value = !showRecord.value))
        }, _toDisplayString(showRecord.value ? '返回作品' : '检查记录'), 9, _hoisted_7),
        _createElementVNode("details", _hoisted_8, [
          _cache[21] || (_cache[21] = _createElementVNode("summary", null, "高级操作", -1)),
          _createElementVNode("button", {
            class: "secondary",
            disabled: busy.value || running.value || awaitingResults.value,
            onClick: _cache[2] || (_cache[2] = $event => (start('full')))
          }, "重建全部基线", 8, _hoisted_9),
          _cache[22] || (_cache[22] = _createElementVNode("p", null, "只在首次使用、目录配置改变或诊断时运行。", -1))
        ])
      ])
    ]),
    _createElementVNode("section", _hoisted_10, [
      _createElementVNode("div", _hoisted_11, [
        _createElementVNode("div", null, [
          _createElementVNode("b", null, _toDisplayString(statusTitle.value), 1),
          (running.value && !awaitingResults.value)
            ? (_openBlock(), _createElementBlock("span", _hoisted_12, _toDisplayString(job.value.current), 1))
            : _createCommentVNode("", true)
        ]),
        (running.value && job.value.total)
          ? (_openBlock(), _createElementBlock("strong", _hoisted_13, _toDisplayString(job.value.done || 0) + "/" + _toDisplayString(job.value.total), 1))
          : _createCommentVNode("", true)
      ]),
      (running.value)
        ? (_openBlock(), _createElementBlock("div", _hoisted_14, [
            _createElementVNode("i", {
              style: _normalizeStyle({ width: `${progress.value}%` })
            }, null, 4)
          ]))
        : _createCommentVNode("", true),
      (job.value.error && !showRecord.value)
        ? (_openBlock(), _createElementBlock("p", _hoisted_15, "检查遇到了问题，原因见检查记录。"))
        : _createCommentVNode("", true),
      (message.value)
        ? (_openBlock(), _createElementBlock("p", _hoisted_16, _toDisplayString(message.value), 1))
        : _createCommentVNode("", true),
      (awaitingResults.value)
        ? (_openBlock(), _createElementBlock("p", _hoisted_17, _toDisplayString(resultSyncError.value ? '最终结果暂未读到，将自动重试。' : '后台任务已结束，正在读取本轮最终结果。') + "下方卡片尚未同步，不作为本轮结论。", 1))
        : _createCommentVNode("", true)
    ]),
    _withDirectives(_createElementVNode("section", _hoisted_18, [
      _cache[24] || (_cache[24] = _createElementVNode("h2", null, "检查记录", -1)),
      (job.value.error)
        ? (_openBlock(), _createElementBlock("p", _hoisted_19, _toDisplayString(job.value.error), 1))
        : _createCommentVNode("", true),
      (job.value.status === 'idle' && !receiptMetrics.value)
        ? (_openBlock(), _createElementBlock("p", _hoisted_20, "还没有本轮检查记录。"))
        : _createCommentVNode("", true),
      (snapshot.value.coverage?.note)
        ? (_openBlock(), _createElementBlock("p", _hoisted_21, "核查范围：" + _toDisplayString(snapshot.value.coverage.note), 1))
        : _createCommentVNode("", true),
      (pendingObjects.value)
        ? (_openBlock(), _createElementBlock("p", _hoisted_22, "本轮还有 " + _toDisplayString(pendingObjects.value) + " 个作品未处理，不能把它们算成正常。", 1))
        : _createCommentVNode("", true),
      (job.value.status !== 'idle' && status.value.discovery_complete === false)
        ? (_openBlock(), _createElementBlock("p", _hoisted_23, "尚未完成目录发现，未处理作品总数仍未知。"))
        : _createCommentVNode("", true),
      (status.value.inventory_errors)
        ? (_openBlock(), _createElementBlock("p", _hoisted_24, "本轮有 " + _toDisplayString(status.value.inventory_errors) + " 处目录读取异常，不代表已经查全。", 1))
        : _createCommentVNode("", true),
      (status.value.readonly_inflight)
        ? (_openBlock(), _createElementBlock("p", _hoisted_25, "仍有 " + _toDisplayString(status.value.readonly_inflight) + " 个只读调用未退出。停止等待不代表底层请求已结束。", 1))
        : _createCommentVNode("", true),
      (status.value.queued_rechecks)
        ? (_openBlock(), _createElementBlock("p", _hoisted_26, _toDisplayString(status.value.queued_rechecks) + " 个局部重查已排队；停止后保留，下一次检查继续处理。", 1))
        : _createCommentVNode("", true),
      (status.value.registration?.enabled)
        ? (_openBlock(), _createElementBlock("p", _hoisted_27, [
            (!status.value.registration.subscribed_kinds?.length)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                  _createTextVNode("当前没有可用的事件监听，不代表没有新下载或整理。")
                ], 64))
              : _createCommentVNode("", true),
            _createTextVNode(" 有 " + _toDisplayString(status.value.registration.pending_receipts) + " 条整理事件尚未完成预览复查。 ", 1),
            (status.value.registration.last_scope?.unmatched_pending_receipts != null)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                  _createTextVNode(" 上次完整枚举未能精确关联 " + _toDisplayString(status.value.registration.last_scope.unmatched_pending_receipts) + " 条待查事件。 ", 1)
                ], 64))
              : _createCommentVNode("", true),
            (status.value.registration.discarded_receipts)
              ? (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                  _createTextVNode("近期记录已轮替 " + _toDisplayString(status.value.registration.discarded_receipts) + " 条，不是完整历史。", 1)
                ], 64))
              : _createCommentVNode("", true)
          ]))
        : _createCommentVNode("", true),
      (receiptMetrics.value && !awaitingResults.value)
        ? (_openBlock(), _createElementBlock("p", _hoisted_28, "本轮耗时 " + _toDisplayString(_unref(formatAuditSeconds)(receiptMetrics.value.wall_seconds)) + "；任务结束时仍未返回的只读调用 " + _toDisplayString(receiptMetrics.value.readonly_residual) + " 个。", 1))
        : _createCommentVNode("", true),
      (receiptMetrics.value && !awaitingResults.value)
        ? (_openBlock(), _createElementBlock("details", _hoisted_29, [
            _cache[23] || (_cache[23] = _createElementVNode("summary", null, "查看检查耗时与调用", -1)),
            _createElementVNode("p", _hoisted_30, "清单发现 " + _toDisplayString(_unref(formatAuditSeconds)(receiptMetrics.value.inventory_seconds)) + "；逐项核对与收口 " + _toDisplayString(_unref(formatAuditSeconds)(receiptMetrics.value.reconciliation_seconds)) + "。无记录不表示零耗时。", 1),
            (receiptMetrics.value.pairs?.checked_pairs != null)
              ? (_openBlock(), _createElementBlock("p", _hoisted_31, "本轮核过 " + _toDisplayString(receiptMetrics.value.pairs.checked_pairs) + " 个文件关系候选对；候选对数不是作品或视频数。", 1))
              : _createCommentVNode("", true),
            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(readRows.value, (row) => {
              return (_openBlock(), _createElementBlock("p", {
                key: row.name,
                class: "notice"
              }, _toDisplayString(row.name) + "：启动 " + _toDisplayString(row.started) + "，返回 " + _toDisplayString(row.returned) + "，异常 " + _toDisplayString(row.errors) + "， 超时 " + _toDisplayString(row.deadline) + "，无可用槽位 " + _toDisplayString(row.rejected) + "；累计执行 " + _toDisplayString(_unref(formatAuditSeconds)(row.work)) + "，累计派发 " + _toDisplayString(_unref(formatAuditSeconds)(row.dispatch)) + "。 ", 1))
            }), 128)),
            (readRows.value.length)
              ? (_openBlock(), _createElementBlock("p", _hoisted_32, "并发调用的累计时间可以重叠，不能相加当成本轮耗时；返回数包含异常返回，超时与最终返回也可重叠。"))
              : _createCommentVNode("", true)
          ]))
        : _createCommentVNode("", true)
    ], 512), [
      [_vShow, showRecord.value]
    ]),
    _withDirectives(_createVNode(ReviewInbox, {
      snapshot: snapshot.value,
      onOpen: openItem
    }, null, 8, ["snapshot"]), [
      [_vShow, !showRecord.value]
    ]),
    (selected.value)
      ? (_openBlock(), _createElementBlock("div", {
          key: 0,
          class: "backdrop",
          onClick: _withModifiers(closeDetail, ["self"])
        }, [
          _createElementVNode("section", {
            class: "modal",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": selected.value.title
          }, [
            _createElementVNode("button", {
              class: "close",
              "aria-label": "关闭",
              onClick: closeDetail
            }, "×"),
            _createElementVNode("h2", null, _toDisplayString(selected.value.identity?.title || selected.value.title), 1),
            (selected.value.finding)
              ? (_openBlock(), _createElementBlock("p", _hoisted_34, _toDisplayString(_unref(shortReason)(selected.value.finding, selected.value.reviewGroup)), 1))
              : _createCommentVNode("", true),
            (message.value)
              ? (_openBlock(), _createElementBlock("p", _hoisted_35, _toDisplayString(message.value), 1))
              : _createCommentVNode("", true),
            (selected.value.repair_result?.status)
              ? (_openBlock(), _createElementBlock("p", _hoisted_36, "最近修复回读：" + _toDisplayString(({ running: '执行中，尚未完成', partial_or_failed: '部分执行或失败；旧许可已失效，请重新检查和预览', verification_pending: '等待回读，不能算成功', verification_read_error: '回读失败，不能算成功', verification_failed: '回读未通过，请重新检查', verified: '新入口与清理范围已回读通过' })[selected.value.repair_result.status] || '尚未完成') + "。已处理 " + _toDisplayString(selected.value.repair_result.completed_sources?.length || 0) + " 个源文件。", 1))
              : _createCommentVNode("", true),
            _createElementVNode("div", _hoisted_37, [
              _createElementVNode("div", null, [
                _cache[25] || (_cache[25] = _createElementVNode("span", null, "文件读取", -1)),
                _createElementVNode("b", null, _toDisplayString(selected.value.source?.object?.complete ? '完整' : '未完整'), 1)
              ]),
              _createElementVNode("div", null, [
                _cache[26] || (_cache[26] = _createElementVNode("span", null, "作品身份", -1)),
                _createElementVNode("b", null, _toDisplayString(selected.value.identity_state === 'confirmed' ? '你已确认' : selected.value.identity_state === 'verified' ? '自动核验通过' : '尚未确定'), 1)
              ]),
              _createElementVNode("div", null, [
                _cache[27] || (_cache[27] = _createElementVNode("span", null, "预期归档位置", -1)),
                _createElementVNode("b", null, _toDisplayString(selected.value.relations?.stale ? '需重新核对' : selected.value.relations?.leaf_counts ? `${selected.value.relations.leaf_counts.same} 项同一文件` : _unref(layerLabel)(selected.value.adjudication?.physical?.status)), 1)
              ])
            ]),
            (selected.value.relations?.stale)
              ? (_openBlock(), _createElementBlock("p", _hoisted_38, "关系记录需要重新核验，本轮尚不能据此确认文件关联。"))
              : _createCommentVNode("", true),
            (selected.value.adjudication?.stale || selected.value.finding?.current_job === false)
              ? (_openBlock(), _createElementBlock("p", _hoisted_39, "这是以前的记录，尚未在本轮证实。"))
              : _createCommentVNode("", true),
            (selected.value.adjudication?.physical?.coverage?.source_video_count != null && !selected.value.relations?.disc_status)
              ? (_openBlock(), _createElementBlock("section", _hoisted_40, [
                  _cache[31] || (_cache[31] = _createElementVNode("h3", null, "归档位置对照", -1)),
                  _createElementVNode("div", _hoisted_41, [
                    _createElementVNode("div", null, [
                      _cache[28] || (_cache[28] = _createTextVNode("下载源", -1)),
                      _createElementVNode("b", null, _toDisplayString(selected.value.adjudication.physical.coverage.source_video_count) + " 个视频", 1)
                    ]),
                    _cache[30] || (_cache[30] = _createElementVNode("svg", {
                      "aria-hidden": "true",
                      viewBox: "0 0 32 16"
                    }, [
                      _createElementVNode("path", { d: "M1 8h28m-7-6 7 6-7 6" })
                    ], -1)),
                    _createElementVNode("div", null, [
                      _cache[29] || (_cache[29] = _createTextVNode("官方预期入口", -1)),
                      _createElementVNode("b", null, _toDisplayString(selected.value.adjudication.physical.expected_associated ?? '—') + " 对关联 · " + _toDisplayString(selected.value.adjudication.physical.expected_missing ?? '—') + " 对缺失", 1)
                    ])
                  ])
                ]))
              : _createCommentVNode("", true),
            (mappingIssues.value.length)
              ? (_openBlock(), _createElementBlock("section", _hoisted_42, [
                  _createElementVNode("h3", null, "需要核对的季集 · " + _toDisplayString(mappingIssues.value.length) + " 项", 1),
                  _createElementVNode("table", _hoisted_43, [
                    _cache[32] || (_cache[32] = _createElementVNode("thead", null, [
                      _createElementVNode("tr", null, [
                        _createElementVNode("th", null, "源文件标记"),
                        _createElementVNode("th", null, "官方预览"),
                        _createElementVNode("th", null, "结论")
                      ])
                    ], -1)),
                    _createElementVNode("tbody", null, [
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(mappingIssues.value.slice(0,mapLimit.value), (row) => {
                        return (_openBlock(), _createElementBlock("tr", {
                          key: row.ref
                        }, [
                          _createElementVNode("td", null, _toDisplayString(episodeLabel([row.season,...(row.episodes || [])])) + _toDisplayString(row.origin==='inferred' ? '（推断）' : ''), 1),
                          _createElementVNode("td", null, _toDisplayString(row.official_mapping ? episodeLabel(row.official_mapping) : '未返回'), 1),
                          _createElementVNode("td", null, _toDisplayString(row.status==='conflict' ? '不一致' : '资料不足'), 1)
                        ]))
                      }), 128))
                    ])
                  ]),
                  (mapLimit.value<mappingIssues.value.length)
                    ? (_openBlock(), _createElementBlock("button", {
                        key: 0,
                        class: "secondary",
                        onClick: _cache[3] || (_cache[3] = $event => (mapLimit.value+=20))
                      }, "查看更多季集"))
                    : _createCommentVNode("", true)
                ]))
              : _createCommentVNode("", true),
            (selected.value.relations?.leaf_counts)
              ? (_openBlock(), _createElementBlock("section", _hoisted_44, [
                  _createElementVNode("h3", null, "原盘结构 · " + _toDisplayString(selected.value.relations.coverage?.disc_leaf_count) + " 项", 1),
                  _createElementVNode("dl", _hoisted_45, [
                    (_openBlock(), _createElementBlock(_Fragment, null, _renderList(discLabels, (label, key) => {
                      return _createElementVNode("div", { key: key }, [
                        _createElementVNode("dt", null, _toDisplayString(label), 1),
                        _createElementVNode("dd", null, _toDisplayString(selected.value.relations.leaf_counts[key] ?? '—'), 1)
                      ])
                    }), 64)),
                    _createElementVNode("div", null, [
                      _cache[33] || (_cache[33] = _createElementVNode("dt", null, "未查", -1)),
                      _createElementVNode("dd", null, _toDisplayString(selected.value.relations.coverage?.pending_pairs ?? '—'), 1)
                    ])
                  ])
                ]))
              : _createCommentVNode("", true),
            (selected.value.preview?.disc_readonly && selected.value.relations?.disc_status === 'checked')
              ? (_openBlock(), _createElementBlock("section", _hoisted_46, [
                  _cache[34] || (_cache[34] = _createElementVNode("h3", null, "原盘单项诊断", -1)),
                  _cache[35] || (_cache[35] = _createElementVNode("p", { class: "notice" }, "按上次保存的预览，核对一个文件。不会重扫、重新预览或修复整盘。", -1)),
                  _createElementVNode("button", {
                    class: "secondary",
                    disabled: discProbing.value || busy.value || running.value || !readOnly.value,
                    onClick: probeDisc
                  }, _toDisplayString(discProbing.value ? '正在核对…' : '核对一个原盘文件'), 9, _hoisted_47),
                  (discReceipt.value)
                    ? (_openBlock(), _createElementBlock("div", _hoisted_48, [
                        _createElementVNode("div", _hoisted_49, [
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_unref(discProbeFacts)(discReceipt.value), (fact) => {
                            return (_openBlock(), _createElementBlock("div", {
                              key: fact.label
                            }, [
                              _createElementVNode("span", null, _toDisplayString(fact.label), 1),
                              _createElementVNode("b", null, _toDisplayString(fact.value), 1)
                            ]))
                          }), 128))
                        ]),
                        _createElementVNode("p", _hoisted_50, "查询次数 " + _toDisplayString(discReceipt.value.strict_read_attempts) + "；目标读取 " + _toDisplayString(discReceipt.value.timing_ms?.target ?? '—') + " ms，源读取 " + _toDisplayString(discReceipt.value.timing_ms?.source ?? '—') + " ms。仅代表单个文件和保存的预览，不证明独立硬链接。", 1)
                      ]))
                    : _createCommentVNode("", true)
                ]))
              : _createCommentVNode("", true),
            _createElementVNode("details", _hoisted_51, [
              _cache[38] || (_cache[38] = _createElementVNode("summary", null, "查看判断依据和原文件名", -1)),
              _createElementVNode("p", null, _toDisplayString(selected.value.title) + " · " + _toDisplayString(provenanceLabel.value), 1),
              (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.finding?.findings || [selected.value.finding], (fact) => {
                return (_openBlock(), _createElementBlock("p", {
                  key: fact?.id || fact?.reason,
                  class: "notice"
                }, _toDisplayString(fact?.reason), 1))
              }), 128)),
              (selected.value.adjudication?.schema_version)
                ? (_openBlock(), _createElementBlock("section", _hoisted_52, [
                    _cache[36] || (_cache[36] = _createElementVNode("h3", null, "各层事实分别保留", -1)),
                    _createElementVNode("p", _hoisted_53, "身份：" + _toDisplayString(_unref(layerLabel)(selected.value.adjudication.identity?.decision)) + "；季集：" + _toDisplayString(_unref(layerLabel)(selected.value.adjudication.mapping?.status)) + "；物理关系：" + _toDisplayString(_unref(layerLabel)(selected.value.adjudication.physical?.status)) + "；当前策略：" + _toDisplayString(_unref(layerLabel)(selected.value.adjudication.policy?.status)) + "。", 1),
                    (selected.value.adjudication.stale)
                      ? (_openBlock(), _createElementBlock("p", _hoisted_54, "这份分层记录的版本或源范围已经变化，需要重新核验，不能当作当前结论。"))
                      : _createCommentVNode("", true),
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.supported_candidates || [], (candidate) => {
                      return (_openBlock(), _createElementBlock("p", {
                        key: candidate.key,
                        class: "notice"
                      }, "已有证据支持：" + _toDisplayString(candidate.identity?.title || candidate.key) + "。支持结果不会因其他层未知而消失，也不等于已经允许修复。", 1))
                    }), 128)),
                    (selected.value.adjudication.identity?.unknown_competitors?.length)
                      ? (_openBlock(), _createElementBlock("p", _hoisted_55, "仍有 " + _toDisplayString(selected.value.adjudication.identity.unknown_competitors.length) + " 个相关未知竞争候选；已支持身份保留，暂不自动选中。", 1))
                      : _createCommentVNode("", true),
                    (selected.value.adjudication.identity?.coverage?.details_pending)
                      ? (_openBlock(), _createElementBlock("p", _hoisted_56, "候选详情尚有 " + _toDisplayString(selected.value.adjudication.identity.coverage.details_pending) + " 项未查完；这不是没有匹配。", 1))
                      : _createCommentVNode("", true),
                    _createElementVNode("p", _hoisted_57, "已证实同对象 " + _toDisplayString(selected.value.adjudication.physical?.same_object_pairs || 0) + " 对，其中独立硬链接已核 " + _toDisplayString(selected.value.adjudication.physical?.verified_pairs || 0) + " 对。公开接口不能区分软链接或路径别名时，不扩大结论。", 1),
                    _createElementVNode("p", _hoisted_58, "预期位置已关联 " + _toDisplayString(selected.value.adjudication.physical?.expected_associated || 0) + " 项，明确缺失 " + _toDisplayString(selected.value.adjudication.physical?.expected_missing || 0) + " 项，另处已关联 " + _toDisplayString(selected.value.adjudication.physical?.other_associated || 0) + " 对。目标缺失不代表全库没有整理。", 1),
                    (selected.value.adjudication.mapping?.per_file?.length)
                      ? (_openBlock(), _createElementBlock("p", _hoisted_59, "逐文件季集：已核 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).complete) + " 项，冲突 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).conflict) + " 项，待查 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).pending) + " 项，不适用 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).notApplicable) + " 项。一项冲突不撤回其他文件的结果。", 1))
                      : _createCommentVNode("", true),
                    (placementByRef.value.size)
                      ? (_openBlock(), _createElementBlock("details", _hoisted_60, [
                          _createElementVNode("summary", null, "逐文件归档核对（" + _toDisplayString(placementByRef.value.size) + " 项）", 1),
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(visibleFiles.value.filter(row => placementByRef.value.has(row.ref)), (file) => {
                            return (_openBlock(), _createElementBlock("p", {
                              key: file.ref
                            }, _toDisplayString(file.name) + "：" + _toDisplayString(placementLabels[placementByRef.value.get(file.ref).status]) + "；另有关联 " + _toDisplayString(placementByRef.value.get(file.ref).other_associated) + " 个 ", 1))
                          }), 128)),
                          (selected.value.files.length > 100)
                            ? (_openBlock(), _createElementBlock("div", _hoisted_61, [
                                _createElementVNode("button", {
                                  class: "secondary",
                                  disabled: filePage.value === 0,
                                  onClick: _cache[4] || (_cache[4] = $event => (filePage.value--))
                                }, "上一页", 8, _hoisted_62),
                                _createTextVNode(" 第 " + _toDisplayString(filePage.value + 1) + " 页 ", 1),
                                _createElementVNode("button", {
                                  class: "secondary",
                                  disabled: (filePage.value + 1) * 100 >= selected.value.files.length,
                                  onClick: _cache[5] || (_cache[5] = $event => (filePage.value++))
                                }, "下一页", 8, _hoisted_63)
                              ]))
                            : _createCommentVNode("", true)
                        ]))
                      : _createCommentVNode("", true),
                    (selected.value.query_extraction?.status !== 'not_requested')
                      ? (_openBlock(), _createElementBlock("p", _hoisted_64, "AI 搜索词提取：" + _toDisplayString(({ queries: '已提取搜索词，不代表数据库验证通过', empty: '无可提取线索', unsupported: '公开能力不支持', timeout: '已超时', error: '调用错误', format_error: '输出格式或片段不合规', authentication_error: '密钥认证失败', permission_error: '没有访问权限', rate_limited: '服务商限流', request_rejected: '协议或参数被拒绝', endpoint_or_model_unavailable: '接口或模型不存在', network_error: '网络连接失败', budget_deferred: '本轮预算用完，尚未尝试' })[selected.value.query_extraction?.status] || '尚未请求') + "。模型只提供搜索线索，不决定身份。", 1))
                      : _createCommentVNode("", true)
                  ]))
                : _createCommentVNode("", true),
              (selected.value.identity_state === 'verified')
                ? (_openBlock(), _createElementBlock("p", _hoisted_65, "数据库核验时间：" + _toDisplayString(selected.value.identity_audit?.checked_at || '未知') + "。缓存绑定当前源指纹与核验策略，最长复用 24 小时；文件变化或核验失效后会重新检查。", 1))
                : _createCommentVNode("", true),
              (selected.value.registration && !selected.value.registration.stale)
                ? (_openBlock(), _createElementBlock("p", _hoisted_66, [
                    _createTextVNode(" 源文件登记：" + _toDisplayString(selected.value.registration.observed_file_count) + " 个路径" + _toDisplayString(selected.value.registration.source_inventory === 'incomplete' ? '（范围未读完）' : '') + "。 ", 1),
                    (selected.value.registration.intent_status === 'competing_intents')
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                          _createTextVNode("有冲突的下载意图，仅供参考。")
                        ], 64))
                      : (selected.value.registration.intents?.length)
                        ? (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                            _createTextVNode("有下载意图线索，仅供参考。")
                          ], 64))
                        : _createCommentVNode("", true),
                    (selected.value.registration.receipts?.length)
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 2 }, [
                          _createTextVNode("有 " + _toDisplayString(selected.value.registration.receipts.length) + " 条对应到源路径的整理事件，不代表当前已整理或作品认对。", 1)
                        ], 64))
                      : _createCommentVNode("", true),
                    (selected.value.registration.task_membership === 'members_observed')
                      ? (_openBlock(), _createElementBlock(_Fragment, { key: 3 }, [
                          _createTextVNode("本对象正片的任务成员路径与大小已对应；不代表整个下载任务完整或身份正确。")
                        ], 64))
                      : (_openBlock(), _createElementBlock(_Fragment, { key: 4 }, [
                          _createTextVNode("下载任务的完整文件归属未核验（已对应 " + _toDisplayString(selected.value.registration.task_members?.length || 0) + " 个正片）。", 1)
                        ], 64))
                  ]))
                : _createCommentVNode("", true),
              (selected.value.digest?.episode_mapping_review)
                ? (_openBlock(), _createElementBlock("p", _hoisted_67, "作品身份与季集映射分开核验：存在推断集号，官方预览映射状态为 " + _toDisplayString(selected.value.preview?.mapping?.status || '尚未核对') + "；身份通过不代表集号已通过。", 1))
                : _createCommentVNode("", true),
              (selected.value.identity_audit?.detail_comparisons?.length)
                ? (_openBlock(), _createElementBlock("details", _hoisted_68, [
                    _cache[37] || (_cache[37] = _createElementVNode("summary", null, "数据库详情字段核对（不含原始详情）", -1)),
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.identity_audit.detail_comparisons, (receipt, index) => {
                      return (_openBlock(), _createElementBlock("p", {
                        key: index,
                        class: "notice"
                      }, _toDisplayString(receipt.requested_key || '请求身份缺失') + " → " + _toDisplayString(receipt.returned_key || '详情身份缺失') + "：" + _toDisplayString(Object.entries(receipt.fields).map(([key, value]) => `${key}=${value}`).join('；')), 1))
                    }), 128))
                  ]))
                : _createCommentVNode("", true),
              (selected.value.relations?.coverage?.unsupported_source_count)
                ? (_openBlock(), _createElementBlock("p", _hoisted_69, _toDisplayString(selected.value.relations.coverage.unsupported_source_count) + " 个原盘或目录未进入逐文件配对；当前合同不支持其物理关系，不会算成正常或整理失败。", 1))
                : _createCommentVNode("", true),
              (selected.value.relations?.disc_status === 'checked')
                ? (_openBlock(), _createElementBlock("p", _hoisted_70, "原盘按官方预期目录核对 " + _toDisplayString(selected.value.relations.coverage.disc_leaf_count) + " 个结构文件；不代表播放或独立硬链接类型通过，不提供原盘修复。", 1))
                : _createCommentVNode("", true),
              (selected.value.identity_audit?.decision?.noncompetitive_unread?.length)
                ? (_openBlock(), _createElementBlock("p", _hoisted_71, "另有 " + _toDisplayString(selected.value.identity_audit.decision.noncompetitive_unread.length) + " 个标题不相交的低相关候选未读取详情，已保留供审核。", 1))
                : _createCommentVNode("", true),
              (selected.value.relations?.coverage)
                ? (_openBlock(), _createElementBlock("p", _hoisted_72, "候选已记录 " + _toDisplayString(selected.value.relations.pairs?.length || 0) + " 对，本轮已查 " + _toDisplayString(selected.value.relations.coverage.checked_pairs || 0) + " 对，待查 " + _toDisplayString(selected.value.relations.coverage.pending_pairs || 0) + " 对。" + _toDisplayString(selected.value.relations.coverage.note), 1))
                : _createCommentVNode("", true),
              (selected.value.relations?.coverage)
                ? (_openBlock(), _createElementBlock("p", _hoisted_73, "源视频 " + _toDisplayString(selected.value.relations.coverage.source_video_count ?? '未知') + " 个，已证实关联 " + _toDisplayString(selected.value.relations.coverage.linked_source_count ?? '未知') + " 个，未关联或未证实 " + _toDisplayString(selected.value.relations.coverage.unlinked_or_unproven_sources ?? '未知') + " 个；候选对数不是已覆盖视频数。", 1))
                : _createCommentVNode("", true)
            ]),
            (!identityReady.value || choosingIdentity.value)
              ? (_openBlock(), _createElementBlock("form", {
                  key: 9,
                  class: "choice-area",
                  onSubmit: _withModifiers(searchCandidates, ["prevent"])
                }, [
                  _cache[39] || (_cache[39] = _createElementVNode("label", { for: "identity-query" }, "搜索正确作品（不使用 AI）", -1)),
                  _withDirectives(_createElementVNode("input", {
                    id: "identity-query",
                    "onUpdate:modelValue": _cache[6] || (_cache[6] = $event => ((identityQuery).value = $event)),
                    type: "search",
                    maxlength: "120",
                    required: ""
                  }, null, 512), [
                    [_vModelText, identityQuery.value]
                  ]),
                  _createElementVNode("button", {
                    class: "secondary",
                    disabled: busy.value || previewing.value
                  }, "查询数据库候选", 8, _hoisted_74)
                ], 32))
              : _createCommentVNode("", true),
            (!identityReady.value || choosingIdentity.value)
              ? (_openBlock(), _createElementBlock("section", _hoisted_75, [
                  _cache[48] || (_cache[48] = _createElementVNode("h3", null, "请选择正确作品", -1)),
                  _cache[49] || (_cache[49] = _createElementVNode("p", { class: "notice" }, "先比较名称、年份和类型。没有合适的可以直接关闭，保留待办。", -1)),
                  (!selected.value.source?.object?.complete)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_76, "源文件尚未读取完整，请重新检查后再确认身份。"))
                    : _createCommentVNode("", true),
                  (!selected.value.candidates.length)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_77, "尚无可用候选。可以在上方搜索作品；本项不会被算成正常。"))
                    : _createCommentVNode("", true),
                  _createElementVNode("details", null, [
                    _cache[44] || (_cache[44] = _createElementVNode("summary", null, "季集映射（可选，0 表示特别篇）", -1)),
                    _createElementVNode("label", null, [
                      _cache[40] || (_cache[40] = _createTextVNode("固定季度 ", -1)),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[7] || (_cache[7] = $event => ((mappingSeason).value = $event)),
                        type: "number",
                        min: "0",
                        max: "999",
                        placeholder: "自动解析"
                      }, null, 512), [
                        [_vModelText, mappingSeason.value]
                      ])
                    ]),
                    _createElementVNode("label", null, [
                      _cache[41] || (_cache[41] = _createTextVNode("官方剧集组 ID ", -1)),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[8] || (_cache[8] = $event => ((mappingGroup).value = $event)),
                        maxlength: "200"
                      }, null, 512), [
                        [_vModelText, mappingGroup.value]
                      ])
                    ]),
                    _createElementVNode("label", null, [
                      _cache[42] || (_cache[42] = _createTextVNode("官方集数识别格式 ", -1)),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[9] || (_cache[9] = $event => ((mappingFormat).value = $event)),
                        maxlength: "200"
                      }, null, 512), [
                        [_vModelText, mappingFormat.value]
                      ])
                    ]),
                    _createElementVNode("label", null, [
                      _cache[43] || (_cache[43] = _createTextVNode("集数偏移 ", -1)),
                      _withDirectives(_createElementVNode("input", {
                        "onUpdate:modelValue": _cache[10] || (_cache[10] = $event => ((mappingOffset).value = $event)),
                        maxlength: "30"
                      }, null, 512), [
                        [_vModelText, mappingOffset.value]
                      ])
                    ]),
                    _cache[45] || (_cache[45] = _createElementVNode("p", { class: "notice" }, "只在默认季集不适用时填写；确认后会同作品身份一起保存，并用于官方预览和执行。", -1))
                  ]),
                  (selected.value.digest?.episode_mapping_review)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_78, "部分裸集号依据同容器共同标题归纳，仅用于搜索；执行集号仍须检查官方预览，必要时设置映射。"))
                    : _createCommentVNode("", true),
                  (selected.value.digest?.membership_review_required)
                    ? (_openBlock(), _createElementBlock("details", _hoisted_79, [
                        _createElementVNode("summary", null, "选择适用文件 · 已选 " + _toDisplayString(selectedFileRefs.value.length) + " 个", 1),
                        _createElementVNode("fieldset", null, [
                          _cache[46] || (_cache[46] = _createElementVNode("legend", null, "这里有多组标题线索：请先选出属于同一作品的文件", -1)),
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.file_groups || [], (group) => {
                            return (_openBlock(), _createElementBlock("button", {
                              key: group.hint,
                              type: "button",
                              class: "secondary",
                              onClick: $event => (selectedFileRefs.value = [...new Set([...selectedFileRefs.value, ...group.refs])])
                            }, "选择 " + _toDisplayString(group.hint) + "（" + _toDisplayString(group.count) + " 个）", 9, _hoisted_80))
                          }), 128)),
                          _createElementVNode("button", {
                            type: "button",
                            class: "secondary",
                            onClick: _cache[11] || (_cache[11] = $event => (selectedFileRefs.value = []))
                          }, "清空所选"),
                          (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(visibleFiles.value, (file) => {
                            return (_openBlock(), _createElementBlock("label", {
                              key: file.ref
                            }, [
                              _withDirectives(_createElementVNode("input", {
                                "onUpdate:modelValue": _cache[12] || (_cache[12] = $event => ((selectedFileRefs).value = $event)),
                                type: "checkbox",
                                value: file.ref
                              }, null, 8, _hoisted_81), [
                                [_vModelCheckbox, selectedFileRefs.value]
                              ]),
                              _createTextVNode(" " + _toDisplayString(file.name), 1)
                            ]))
                          }), 128)),
                          _createElementVNode("div", null, [
                            _createElementVNode("button", {
                              class: "secondary",
                              disabled: filePage.value === 0,
                              onClick: _cache[13] || (_cache[13] = $event => (filePage.value--))
                            }, "上一页", 8, _hoisted_82),
                            _createTextVNode(" 第 " + _toDisplayString(filePage.value + 1) + " 页 ", 1),
                            _createElementVNode("button", {
                              class: "secondary",
                              disabled: (filePage.value + 1) * 100 >= selected.value.files.length,
                              onClick: _cache[14] || (_cache[14] = $event => (filePage.value++))
                            }, "下一页", 8, _hoisted_83)
                          ]),
                          _cache[47] || (_cache[47] = _createElementVNode("p", { class: "notice" }, "未选择的文件会继续保留在待确认区，不会遗漏或跟着这部作品整理。", -1))
                        ])
                      ]))
                    : _createCommentVNode("", true),
                  _createElementVNode("div", _hoisted_84, [
                    (_openBlock(true), _createElementBlock(_Fragment, null, _renderList((showAllCandidates.value ? selected.value.candidates : selected.value.candidates.slice(0,3)), (candidate) => {
                      return (_openBlock(), _createElementBlock("button", {
                        key: candidateKey(candidate),
                        class: "candidate",
                        "aria-pressed": picked.value === candidate,
                        disabled: busy.value,
                        onClick: $event => (picked.value = candidate)
                      }, [
                        _createElementVNode("b", null, _toDisplayString(candidate.title || candidate.original_title || '未命名候选'), 1),
                        _createElementVNode("span", null, _toDisplayString(candidate.year || '年份未知') + " · " + _toDisplayString(({movie:'电影',tv:'剧集'})[candidate.media_type] || candidate.media_type || '类型未知'), 1),
                        _createElementVNode("span", null, _toDisplayString(candidate.original_title || '原名未提供'), 1)
                      ], 8, _hoisted_85))
                    }), 128))
                  ]),
                  (!showAllCandidates.value && selected.value.candidates.length>3)
                    ? (_openBlock(), _createElementBlock("button", {
                        key: 4,
                        class: "secondary",
                        onClick: _cache[15] || (_cache[15] = $event => (showAllCandidates.value=true))
                      }, "查看其余 " + _toDisplayString(selected.value.candidates.length-3) + " 个候选", 1))
                    : _createCommentVNode("", true),
                  (picked.value)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_86, "将保存「" + _toDisplayString(picked.value.title || picked.value.original_title) + "」 · " + _toDisplayString(selectedFileRefs.value.length ? `所选 ${selectedFileRefs.value.length} 个文件` : '当前对象') + "。只保存身份和映射。", 1))
                    : _createCommentVNode("", true),
                  _createElementVNode("button", {
                    class: "primary",
                    disabled: !picked.value || busy.value || !selected.value.source?.object?.complete || (selected.value.digest?.membership_review_required && !selectedFileRefs.value.length),
                    onClick: _cache[16] || (_cache[16] = $event => (confirmIdentity(picked.value)))
                  }, "保存所选身份", 8, _hoisted_87)
                ]))
              : (_openBlock(), _createElementBlock("section", _hoisted_88, [
                  _createElementVNode("h3", null, _toDisplayString(selected.value.identity.title || selected.value.identity.original_title), 1),
                  _createElementVNode("p", null, _toDisplayString(selected.value.identity.year || '年份未知') + " · " + _toDisplayString(selected.value.identity.media_type) + " · " + _toDisplayString(selected.value.identity.media_source) + "/" + _toDisplayString(selected.value.identity.media_id), 1),
                  _createElementVNode("button", {
                    class: "secondary",
                    disabled: busy.value || previewing.value,
                    onClick: editIdentity
                  }, "身份或季集不对？纠正它", 8, _hoisted_89),
                  (!selected.value.relations?.disc_status && !selected.value.source?.object?.disc_title)
                    ? (_openBlock(), _createElementBlock("button", {
                        key: 0,
                        class: "secondary",
                        disabled: busy.value || previewing.value || !selected.value.source?.object?.complete,
                        onClick: previewRepair
                      }, _toDisplayString(previewing.value ? '正在后台生成只读预览…' : '重新读取并生成修复预览'), 9, _hoisted_90))
                    : _createCommentVNode("", true)
                ])),
            (repairPlan.value)
              ? (_openBlock(), _createElementBlock("section", _hoisted_91, [
                  _cache[51] || (_cache[51] = _createElementVNode("h3", null, "整理前后对比", -1)),
                  _cache[52] || (_cache[52] = _createElementVNode("div", { class: "compare-head" }, [
                    _createElementVNode("b", null, "原文件"),
                    _createElementVNode("b", null, "当前硬链接"),
                    _createElementVNode("b", null, "修复后")
                  ], -1)),
                  (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(repairPlan.value.entries, (row, index) => {
                    return (_openBlock(), _createElementBlock("div", {
                      key: index,
                      class: "compare-row"
                    }, [
                      _createElementVNode("span", null, _toDisplayString(row.source?.path), 1),
                      _createElementVNode("span", null, _toDisplayString(row.old_items?.map(item => item.path).join('；') || row.current || '没有旧入口'), 1),
                      _createElementVNode("span", null, _toDisplayString(row.expected) + " · " + _toDisplayString(row.action === 'keep' ? '保留，不重建' : '建立新链接'), 1)
                    ]))
                  }), 128)),
                  _cache[53] || (_cache[53] = _createElementVNode("p", { class: "warning" }, "先由 MoviePilot 建立缺少的新链接，全部回读证实后，才用官方单文件删除清理获准的旧入口。不清理父目录，不删除原始下载；执行失败会保留部分完成回执。", -1)),
                  (repairPlan.value.unplanned_files?.length)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_92, "另有 " + _toDisplayString(repairPlan.value.unplanned_files.length) + " 个附件或不支持的项目未列入官方计划，本次不会擅自处理。", 1))
                    : _createCommentVNode("", true),
                  (repairPlan.value.entries.some(row => row.cleanup_attributable))
                    ? (_openBlock(), _createElementBlock("label", _hoisted_93, [
                        _withDirectives(_createElementVNode("input", {
                          "onUpdate:modelValue": _cache[17] || (_cache[17] = $event => ((cleanupApproved).value = $event)),
                          type: "checkbox"
                        }, null, 512), [
                          [_vModelCheckbox, cleanupApproved.value]
                        ]),
                        _cache[50] || (_cache[50] = _createTextVNode(" 我另外同意清理预览中列出的旧入口", -1))
                      ]))
                    : _createCommentVNode("", true),
                  (readOnly.value)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_94, "这是只读预览，不会执行。完成只读验收并获单项许可后，才在设置中关闭只读模式。"))
                    : (!confirmingRepair.value)
                      ? (_openBlock(), _createElementBlock("button", {
                          key: 3,
                          class: "danger",
                          disabled: busy.value || needsCleanupApproval.value,
                          onClick: _cache[18] || (_cache[18] = $event => (confirmingRepair.value = true))
                        }, "继续到最终确认", 8, _hoisted_95))
                      : (_openBlock(), _createElementBlock("div", _hoisted_96, [
                          _createElementVNode("b", null, "确认按 " + _toDisplayString(selected.value.identity.title) + "（" + _toDisplayString(selected.value.identity.year) + " · " + _toDisplayString(selected.value.identity.media_type) + " · " + _toDisplayString(selected.value.identity.media_source) + "/" + _toDisplayString(selected.value.identity.media_id) + "）执行此计划？", 1),
                          _createElementVNode("button", {
                            class: "secondary",
                            onClick: _cache[19] || (_cache[19] = $event => (confirmingRepair.value = false))
                          }, "返回"),
                          _createElementVNode("button", {
                            class: "danger",
                            disabled: busy.value || readOnly.value || needsCleanupApproval.value,
                            onClick: executeRepair
                          }, "确认修复", 8, _hoisted_97)
                        ]))
                ]))
              : _createCommentVNode("", true)
          ], 8, _hoisted_33)
        ]))
      : _createCommentVNode("", true)
  ]))
}
}

};
const AppPage = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-449ba264"]]);

export { AppPage as default };
