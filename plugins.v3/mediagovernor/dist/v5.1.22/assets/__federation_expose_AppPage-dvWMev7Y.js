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

const {renderList:_renderList$2,Fragment:_Fragment$2,openBlock:_openBlock$2,createElementBlock:_createElementBlock$2,createElementVNode:_createElementVNode$2,toDisplayString:_toDisplayString$2,createTextVNode:_createTextVNode$2,createCommentVNode:_createCommentVNode$2,vModelText:_vModelText$1,withDirectives:_withDirectives$1,unref:_unref$2} = await importShared('vue');


const _hoisted_1$2 = {
  class: "inbox",
  "aria-label": "作品审核收件箱"
};
const _hoisted_2$2 = ["aria-pressed", "onClick"];
const _hoisted_3$2 = {
  "aria-hidden": "true",
  viewBox: "0 0 24 24"
};
const _hoisted_4$2 = ["d"];
const _hoisted_5$2 = ["onPointerenter", "onPointerleave"];
const _hoisted_6$2 = ["aria-label", "aria-expanded", "aria-describedby", "onFocus", "onClick"];
const _hoisted_7$2 = ["id"];
const _hoisted_8$2 = { class: "tools" };
const _hoisted_9$2 = {
  role: "group",
  "aria-label": "显示方式",
  class: "view-choices"
};
const _hoisted_10$2 = ["aria-pressed"];
const _hoisted_11$2 = ["aria-pressed"];
const _hoisted_12$2 = ["data-view"];
const _hoisted_13$2 = ["onClick"];
const _hoisted_14$2 = { class: "work-content" };
const _hoisted_15$2 = { class: "act" };
const _hoisted_16$2 = {
  key: 0,
  role: "status"
};

const {computed: computed$2,onMounted: onMounted$1,onBeforeUnmount: onBeforeUnmount$2,ref: ref$2,watch: watch$1} = await importShared('vue');

const _sfc_main$2 = {
  __name: 'ReviewInbox',
  props: { snapshot: { type: Object, required: true } },
  emits: ['open'],
  setup(__props) {

const props = __props;

const groups = computed$2(() => inboxGroups(props.snapshot));
const tabs = { decision: '需要你确认', difference: '整理结果有出入', system: '暂时查不清', normal: '已在预计位置找到', notice: '其他提醒', history: '以前的结果' };
const help = {
  decision: '需要你认出作品，或确认文件对应哪一季、哪一集。点开作品可比较候选；查看不会保存选择。',
  difference: '已经找到具体出入，例如预计的位置没有文件，或那里是另一个文件。点开可核对是哪一项。',
  system: '有些资料没读到，或现有线索还不够。你暂时不用做选择，也不能据此判定文件缺失。'
};
const openHelp = ref$2(''), pinned = ref$2(''), helpNav = ref$2(null);
function dismissHelp () { openHelp.value = ''; pinned.value = ''; }
function toggleHelp (key) {
  if (pinned.value === key) dismissHelp();
  else { pinned.value = key; openHelp.value = key; }
}
function leaveHelp (key) { if (openHelp.value === key && pinned.value !== key) openHelp.value = ''; }
function outsideHelp (event) { if (!helpNav.value?.contains(event.target)) dismissHelp(); }
function escapeHelp (event) { if (event.key === 'Escape' && openHelp.value) { dismissHelp(); event.stopPropagation(); } }
onMounted$1(() => { document.addEventListener('pointerdown', outsideHelp); document.addEventListener('keydown', escapeHelp, true); });
onBeforeUnmount$2(() => { document.removeEventListener('pointerdown', outsideHelp); document.removeEventListener('keydown', escapeHelp, true); });
const icons = { decision: 'M4 5h16v11H9l-5 4z', difference: 'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4', system: 'M12 3v9l5 3M3 12a9 9 0 1 0 3-7', normal: 'm4 12 5 5L20 6', notice: 'M12 4v10m0 3v2', history: 'M4 4v5h5m-5 0a9 9 0 1 1 0 7' };
const active = ref$2('decision'), query = ref$2(''), limit = ref$2(20);
const view = ref$2('cards');
const rows = computed$2(() => groups.value[active.value].filter(r => `${r.title} ${r.display_title || ''}`.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())));
watch$1([active, query], () => { limit.value = 20; });

return (_ctx, _cache) => {
  return (_openBlock$2(), _createElementBlock$2("section", _hoisted_1$2, [
    _createElementVNode$2("nav", {
      ref_key: "helpNav",
      ref: helpNav,
      "aria-label": "按任务查看"
    }, [
      (_openBlock$2(), _createElementBlock$2(_Fragment$2, null, _renderList$2(tabs, (label, key) => {
        return _createElementVNode$2("div", {
          key: key,
          class: "nav-item"
        }, [
          _createElementVNode$2("button", {
            type: "button",
            "aria-pressed": active.value===key,
            onClick: $event => {active.value=key; query.value=''; dismissHelp();}
          }, [
            (_openBlock$2(), _createElementBlock$2("svg", _hoisted_3$2, [
              _createElementVNode$2("path", {
                d: icons[key]
              }, null, 8, _hoisted_4$2)
            ])),
            _createTextVNode$2(_toDisplayString$2(label) + " ", 1),
            _createElementVNode$2("b", null, _toDisplayString$2(groups.value[key].length), 1)
          ], 8, _hoisted_2$2),
          (help[key])
            ? (_openBlock$2(), _createElementBlock$2("span", {
                key: 0,
                class: "hint",
                onPointerenter: e => { if (e.pointerType==='mouse') openHelp.value=key; },
                onPointerleave: $event => (leaveHelp(key)),
                onFocusout: _cache[0] || (_cache[0] = $event => (dismissHelp()))
              }, [
                _createElementVNode$2("button", {
                  type: "button",
                  class: "hint-button",
                  "aria-label": `${label}：栏目说明`,
                  "aria-expanded": openHelp.value===key,
                  "aria-describedby": openHelp.value===key ? 'review-section-help-'+key : undefined,
                  onFocus: $event => (openHelp.value=key),
                  onClick: $event => (toggleHelp(key))
                }, "?", 40, _hoisted_6$2),
                (openHelp.value===key)
                  ? (_openBlock$2(), _createElementBlock$2("span", {
                      key: 0,
                      id: 'review-section-help-'+key,
                      role: "tooltip",
                      class: "hint-body"
                    }, _toDisplayString$2(help[key]), 9, _hoisted_7$2))
                  : _createCommentVNode$2("", true)
              ], 40, _hoisted_5$2))
            : _createCommentVNode$2("", true)
        ])
      }), 64))
    ], 512),
    _createElementVNode$2("header", null, [
      _createElementVNode$2("h2", null, _toDisplayString$2(tabs[active.value]), 1),
      _createElementVNode$2("div", _hoisted_8$2, [
        _withDirectives$1(_createElementVNode$2("input", {
          "onUpdate:modelValue": _cache[1] || (_cache[1] = $event => ((query).value = $event)),
          type: "search",
          "aria-label": "在本栏搜索作品",
          placeholder: "搜索本栏作品"
        }, null, 512), [
          [_vModelText$1, query.value]
        ]),
        _createElementVNode$2("div", _hoisted_9$2, [
          _createElementVNode$2("button", {
            type: "button",
            "aria-pressed": view.value==='cards',
            onClick: _cache[2] || (_cache[2] = $event => (view.value='cards'))
          }, "卡片", 8, _hoisted_10$2),
          _createElementVNode$2("button", {
            type: "button",
            "aria-pressed": view.value==='list',
            onClick: _cache[3] || (_cache[3] = $event => (view.value='list'))
          }, "列表", 8, _hoisted_11$2)
        ])
      ])
    ]),
    _createElementVNode$2("div", {
      class: "work-list",
      "data-view": view.value
    }, [
      (_openBlock$2(true), _createElementBlock$2(_Fragment$2, null, _renderList$2(rows.value.slice(0,limit.value), (item) => {
        return (_openBlock$2(), _createElementBlock$2("button", {
          key: item.object_id,
          type: "button",
          class: "work",
          onClick: $event => (_ctx.$emit('open',item,active.value))
        }, [
          _createElementVNode$2("span", _hoisted_14$2, [
            _createElementVNode$2("strong", null, _toDisplayString$2(item.display_title || item.title), 1),
            _createElementVNode$2("span", null, _toDisplayString$2(_unref$2(shortReason)(item, active.value)), 1)
          ]),
          _createElementVNode$2("span", _hoisted_15$2, [
            _createTextVNode$2(_toDisplayString$2(active.value==='decision' ? (item.kind==='mapping_confirmation'?'核对季集':'查看作品') : '查看详情'), 1),
            _cache[5] || (_cache[5] = _createElementVNode$2("span", { "aria-hidden": "true" }, " ›", -1))
          ])
        ], 8, _hoisted_13$2))
      }), 128))
    ], 8, _hoisted_12$2),
    (!rows.value.length)
      ? (_openBlock$2(), _createElementBlock$2("p", _hoisted_16$2, _toDisplayString$2(query.value ? '本栏没有匹配的作品。' : active.value==='decision' ? '目前没有列出需要你确认的作品。' : '本栏暂无记录。'), 1))
      : _createCommentVNode$2("", true),
    (rows.value.length>limit.value)
      ? (_openBlock$2(), _createElementBlock$2("button", {
          key: 1,
          class: "more",
          onClick: _cache[4] || (_cache[4] = $event => (limit.value+=20))
        }, "再看 20 项（已显示 " + _toDisplayString$2(limit.value) + " / " + _toDisplayString$2(rows.value.length) + "）", 1))
      : _createCommentVNode$2("", true)
  ]))
}
}

};
const ReviewInbox = /*#__PURE__*/_export_sfc(_sfc_main$2, [['__scopeId',"data-v-2648cc5d"]]);

// Display helpers only. A folder path never supplies an identity or a predicted target.
function candidateKey (candidate) {
  const rawSource = String(candidate?.media_source || '').toLowerCase();
  const source = ['tmdb', 'the_movie_db'].includes(rawSource) ? 'themoviedb' : rawSource;
  const id = String(candidate?.media_id ?? '').trim();
  const type = ({ movie: 'movie', '电影': 'movie', tv: 'tv', '电视剧': 'tv', '电视': 'tv' })[String(candidate?.media_type || candidate?.type || '').toLowerCase()] || 'unknown';
  return source && id && id !== '0' ? `${source}:${id}:${type}` : ''
}
const typeLabel = type => ({ movie: '电影', tv: '剧集', '电影': '电影', '电视剧': '剧集', '电视': '剧集' })[String(type || '').toLowerCase()] || '类型未知';
const candidateTitle = c => c?.title || c?.original_title || '未提供名称';
function catalogLabel (c) {
  const source = String(c?.media_source || '');
  return ({ themoviedb: 'TMDB', tmdb: 'TMDB', the_movie_db: 'TMDB', douban: '豆瓣', bangumi: 'Bangumi', imdb: 'IMDb' })[source.toLowerCase()] || source || '来源未记录'
}
function optionLabel (c) {
  const names = [candidateTitle(c), c.original_title].filter((v, i, all) => v && all.indexOf(v) === i);
  return [names.join(' / '), c.year || '年份未知', typeLabel(c.media_type), catalogLabel(c)].join(' · ')
}
function candidateOptions (rows) {
  const labels = rows.map(optionLabel);
  return rows.map((c, i) => ({
    key: candidateKey(c),
    label: labels.indexOf(labels[i]) === labels.lastIndexOf(labels[i]) ? labels[i] : `${labels[i]}（条目 ${c.media_id}）`
  }))
}
function candidateList (rows, active) {
  const entries = [...(active ? [active] : []), ...(Array.isArray(rows) ? rows : [])];
  return [...new Map(entries.filter(c => candidateKey(c)).map(c => [candidateKey(c), c])).values()]
}
function candidateFacts (c) {
  if (!c) return []
  const aliases = (Array.isArray(c.aliases) ? c.aliases : []).filter(s => typeof s === 'string' && s && s !== c.title && s !== c.original_title);
  const genres = (Array.isArray(c.genres) ? c.genres : []).map(v => typeof v === 'string' ? v : v?.name).filter(v => typeof v === 'string' && !/^\d+$/.test(v));
  const premiere = typeLabel(c.media_type) === '剧集' ? ['首播', c.first_air_date] : ['上映', c.release_date];
  const directors = Array.isArray(c.directors) ? c.directors.filter(v => typeof v === 'string').join('、') : '';
  return [['原名', c.original_title !== c.title && c.original_title], ['别名', [...new Set(aliases)].slice(0, 4).join('、')],
    premiere, ['导演', directors], ['题材', [...new Set(genres)].join('、')], ['简介', c.overview]].filter(([, value]) => typeof value === 'string' && value.trim())
}

function inventoryTree (files) {
  const root = { dirs: new Map(), files: [] };
  for (const file of files) {
    let parent = root;
    for (const part of file.directory ? file.parts : file.parts.slice(0, -1)) {
      if (!parent.dirs.has(part)) parent.dirs.set(part, { dirs: new Map(), files: [] });
      parent = parent.dirs.get(part);
    }
    if (file.directory) parent.record = file;
    else parent.files.push(file);
  }
  return root
}
function folderAt (tree, parts) {
  let folder = tree;
  for (const part of parts) { folder = folder.dirs.get(part); if (!folder) return null }
  return folder
}
const sortedNames = (a,b) => a.localeCompare(b, 'zh-Hans', { numeric: true }) || (a < b ? -1 : a > b ? 1 : 0);
// Flatten in the same directory-first, natural order as the source tree. Refs remain the join key.
function sourceOrder (a, b) {
  for (let i = 0; i < Math.min(a.parts.length, b.parts.length); i++) {
    const aDir = i < a.parts.length - 1 || a.directory;
    const bDir = i < b.parts.length - 1 || b.directory;
    if (aDir !== bDir) return aDir ? -1 : 1
    const name = sortedNames(a.parts[i], b.parts[i]);
    if (name) return name
  }
  return a.parts.length - b.parts.length || sortedNames(a.ref, b.ref)
}
function folderRows (tree, path) {
  const f = folderAt(tree, path);
  return f ? [...[...f.dirs.keys()].sort(sortedNames).map(name => ({ ...f.dirs.get(name).record, key: `dir:${name}`, name, folder: true })),
    ...[...f.files].sort(sourceOrder).map(file => ({ ...file, key: `file:${file.ref}` }))] : []
}
// Only server-confirmed components may become folders. Never recover a hierarchy from an absolute path.
function pathParts (value) {
  if (!Array.isArray(value) || !value.length || value.some(p => typeof p !== 'string' || !p || p === '.' || p === '..' || /[\\/\u0000-\u001f]/.test(p) || /^[A-Za-z]:/.test(p))) return []
  return value.slice()
}
function sourceFiles (rows) {
  return (Array.isArray(rows) ? rows : []).filter(row => typeof row?.ref === 'string' && row.ref).map(row => {
    const relative = pathParts(row.relative_parts);
    const fallback = String(row.name || '').split(/[\\/]/).filter(Boolean).pop();
    const name = relative.at(-1) || fallback || '未记录文件名';
    return { ref: row.ref, parts: relative.length ? relative : [name], located: Boolean(relative.length), name, searchTerm: row.search_term || '', directory: row.kind === 'dir', role: row.role }
  })
}
function scopeFiles (files, directory, focusedRef) {
  return files.filter(f => (!focusedRef || f.ref === focusedRef) && directory.every((part, i) => i < f.parts.length - (f.directory ? 0 : 1) && f.parts[i] === part)).sort(sourceOrder)
}

function searchFeedback (result) {
  const r = result?.search_result;
  if (!Number.isInteger(r?.matched) || !Number.isInteger(r?.shown_current)) return '查询完成。可以在菜单中比较候选。'
  if (!r.matched) return result.candidates?.length ? '这次没有搜到匹配作品。菜单保留了之前的候选，可以换个关键词再查。' : '这次没有搜到匹配作品。可以换个片名、原名或关键词再查。'
  if (r.shown_current < r.matched) return `这次找到 ${r.matched} 部，菜单先列出 ${r.shown_current} 部。可以加上年份或换一个更具体的片名。`
  return `这次找到 ${r.shown_current} 部${result.candidates?.length > r.shown_current ? '，排在之前的候选前面' : ''}。`
}


function nameReceipt (receipt, ref, candidates = []) {
  const record = receipt?.catalog_names?.[ref];
  const suggestion = receipt?.translations?.[ref];
  let name = '', source = '', note = '';
  if (typeof record?.title === 'string' && record.title) {
    name = record.title;
    source = record.source || '作品数据库';
    if (receipt?.detail_name_refs?.includes(ref)) source += ' · 平台名称吻合';
  } else if (receipt?.unresolved_refs?.includes(ref)) {
    note = '有候选的年份或名称还没查全，暂时无法确定中文名。可稍后重试，或在上方查平台详情。';
  } else if (receipt?.ambiguous_refs?.includes(ref)) {
    note = '有同名作品，请在上方比较年份和类型。';
  } else if (typeof suggestion === 'string' && suggestion) {
    name = suggestion;
    source = 'AI 建议';
  } else {
    note = receipt?.message || '暂时没有找到中文名，可以用原名查数据库。';
  }
  const key = receipt?.comparison_keys?.[ref];
  const similar = key && candidates.find(c => candidateKey(c) === key);
  if (similar && !record && !receipt?.ambiguous_refs?.includes(ref) && !receipt?.unresolved_refs?.includes(ref)) {
    const hint = `同年候选《${candidateTitle(similar)}》名称相近，请对照平台详情。`;
    note = ['no_translation', 'disabled'].includes(receipt.status) ? hint : hint + note;
  }
  return { name, source, note, query: receipt?.search_terms?.[ref] || '',
    done: Boolean(name || receipt?.done_refs?.includes(ref) || receipt?.ambiguous_refs?.includes(ref)) }
}

const {createElementVNode:_createElementVNode$1,openBlock:_openBlock$1,createElementBlock:_createElementBlock$1,createCommentVNode:_createCommentVNode$1,withModifiers:_withModifiers$1,toDisplayString:_toDisplayString$1,renderList:_renderList$1,Fragment:_Fragment$1,unref:_unref$1,createTextVNode:_createTextVNode$1} = await importShared('vue');


const _hoisted_1$1 = {
  class: "desk",
  "aria-label": "候选作品与文件对照"
};
const _hoisted_2$1 = {
  class: "chooser",
  "aria-label": "候选作品"
};
const _hoisted_3$1 = { class: "heading" };
const _hoisted_4$1 = ["disabled"];
const _hoisted_5$1 = ["value"];
const _hoisted_6$1 = ["disabled"];
const _hoisted_7$1 = {
  key: 0,
  class: "muted",
  role: "status"
};
const _hoisted_8$1 = { class: "candidate-picker" };
const _hoisted_9$1 = ["value", "disabled"];
const _hoisted_10$1 = { value: "" };
const _hoisted_11$1 = ["value"];
const _hoisted_12$1 = {
  key: 1,
  class: "catalog-record",
  "aria-label": "候选资料"
};
const _hoisted_13$1 = { class: "heading" };
const _hoisted_14$1 = ["disabled"];
const _hoisted_15$1 = {
  key: 0,
  role: "status"
};
const _hoisted_16$1 = { class: "muted" };
const _hoisted_17$1 = {
  key: 1,
  class: "candidate-facts"
};
const _hoisted_18$1 = {
  key: 2,
  class: "muted"
};
const _hoisted_19$1 = { class: "panes" };
const _hoisted_20$1 = {
  class: "pane",
  "aria-label": "原文件"
};
const _hoisted_21$1 = { class: "heading" };
const _hoisted_22$1 = ["disabled"];
const _hoisted_23$1 = {
  class: "source-caption",
  "aria-live": "polite"
};
const _hoisted_24$1 = {
  key: 0,
  class: "translated-title"
};
const _hoisted_25$1 = { class: "muted" };
const _hoisted_26$1 = {
  key: 1,
  class: "source-name"
};
const _hoisted_27$1 = {
  key: 2,
  class: "muted"
};
const _hoisted_28$1 = {
  key: 3,
  class: "muted"
};
const _hoisted_29$1 = {
  class: "crumbs",
  "aria-label": "原文件夹位置"
};
const _hoisted_30$1 = ["aria-current"];
const _hoisted_31$1 = ["aria-current", "onClick"];
const _hoisted_32$1 = {
  key: 0,
  class: "muted"
};
const _hoisted_33$1 = {
  key: 1,
  class: "muted"
};
const _hoisted_34$1 = {
  key: 2,
  class: "scope"
};
const _hoisted_35$1 = { class: "scope-actions" };
const _hoisted_36$1 = ["onClick"];
const _hoisted_37$1 = {
  class: "files",
  "aria-label": "当前文件夹"
};
const _hoisted_38$1 = ["aria-label", "checked", "onChange"];
const _hoisted_39$1 = ["onClick"];
const _hoisted_40$1 = { class: "entry-text" };
const _hoisted_41$1 = ["aria-pressed", "onClick"];
const _hoisted_42$1 = { class: "entry-text" };
const _hoisted_43$1 = {
  key: 0,
  class: "hint"
};
const _hoisted_44$1 = {
  key: 3,
  class: "muted"
};
const _hoisted_45$1 = {
  class: "pane",
  "aria-label": "采用后的预览"
};
const _hoisted_46$1 = {
  key: 0,
  class: "subtitle"
};
const _hoisted_47$1 = {
  key: 1,
  class: "empty-state"
};
const _hoisted_48$1 = {
  key: 2,
  class: "empty-state"
};
const _hoisted_49$1 = {
  key: 3,
  class: "empty-state"
};
const _hoisted_50$1 = {
  key: 4,
  class: "empty-state",
  role: "status"
};
const _hoisted_51$1 = {
  key: 5,
  class: "empty-state",
  role: "status"
};
const _hoisted_52$1 = {
  key: 0,
  class: "muted",
  role: "status"
};
const _hoisted_53$1 = {
  key: 2,
  class: "focus-note"
};
const _hoisted_54$1 = {
  class: "targets",
  "aria-label": "逐文件整理预览"
};
const _hoisted_55$1 = { class: "from" };
const _hoisted_56$1 = {
  key: 0,
  class: "muted"
};
const _hoisted_57$1 = {
  key: 3,
  class: "muted"
};

const {computed: computed$1,onBeforeUnmount: onBeforeUnmount$1,ref: ref$1,watch} = await importShared('vue');


const _sfc_main$1 = {
  __name: 'CandidateDesk',
  props: { detail: { type: Object, required: true }, picked: Object, activeIdentity: Object, editable: Boolean,
  query: String, searchState: String, busy: Boolean, translationEnabled: Boolean, mapping: Object, fileRefs: { type: Array, default: () => [] }, apiPost: { type: Function, required: true } },
  emits: ['update:query', 'update:fileRefs', 'search', 'pick', 'edit'],
  setup(__props, { emit: __emit }) {

const props = __props;
const emit = __emit;
const candidates = computed$1(() => candidateList(props.detail.candidates, props.activeIdentity));
const chosen = computed$1(() => props.editable ? props.picked : props.activeIdentity);
const chosenKey = computed$1(() => candidateKey(chosen.value));
const fullRecords = ref$1({});
const detailLoading = ref$1(false);
const detailError = ref$1('');
let detailRequest = 0;
const record = computed$1(() => fullRecords.value[chosenKey.value] || chosen.value);
const facts = computed$1(() => candidateFacts(record.value));
async function fetchDetails () {
  const key = chosenKey.value;
  if (!key || detailLoading.value || fullRecords.value[key]) return
  const seq = ++detailRequest;
  const fingerprint = props.detail.fingerprint;
  detailLoading.value = true;
  detailError.value = '';
  try {
    const reply = await props.apiPost('plugin/MediaGovernor/identity/details', {
      object_id: props.detail.id, fingerprint, candidate_key: key
    });
    if (seq !== detailRequest) return
    if (reply?.fingerprint !== fingerprint || reply?.candidate_key !== key || candidateKey(reply.record) !== key) throw Error()
    // Search summaries sometimes have fields missing from the detail record.
    fullRecords.value[key] = { ...chosen.value, ...Object.fromEntries(Object.entries(reply.record)
      .filter(([, value]) => Array.isArray(value) ? value.length : value != null && value !== '')) };
  } catch {
    if (seq === detailRequest) detailError.value = '暂时查不到详情，可以稍后重试。';
  } finally {
    if (seq === detailRequest) detailLoading.value = false;
  }
}
const options = computed$1(() => candidateOptions(candidates.value));
const files = computed$1(() => sourceFiles(props.detail.files));
const tree = computed$1(() => inventoryTree(files.value));
const directory = ref$1([]);
const focused = ref$1('');
const fileLimit = ref$1(40);
const targetLimit = ref$1(24);
const sourceRows = computed$1(() => folderRows(tree.value, directory.value));
const visibleRows = computed$1(() => sourceRows.value.slice(0, fileLimit.value));
const inScope = computed$1(() => scopeFiles(files.value, directory.value, focused.value));
const needsScope = computed$1(() => Boolean(props.detail.digest?.membership_review_required) && !String(props.detail.source?.object?.group_key || '').startsWith('membership:'));
const refsSet = computed$1(() => new Set(props.fileRefs));
const rootName = computed$1(() => props.detail.source_root_name || '全部原文件');
const selectedFile = computed$1(() => files.value.find(f => f.ref === focused.value));
const lookupFile = computed$1(() => selectedFile.value || (!props.detail.source_root_name && files.value.length === 1 ? files.value[0] : null));
const sourceTitle = computed$1(() => lookupFile.value?.name || props.detail.source_root_name || String(props.detail.title || '').split(/[\\/]/).filter(Boolean).pop() || '');
function navigate (parts) { directory.value = parts; focused.value = ''; fileLimit.value = 40; targetLimit.value = 24; }
function focusFile (id) { focused.value = focused.value === id ? '' : id; targetLimit.value = 24; }
function markRefs (ids, add = true) {
  const next = new Set(props.fileRefs);
  for (const id of ids) { if (add) next.add(id); else next.delete(id); }
  emit('update:fileRefs', [...next]);
}
function displayTarget (row) { return row?.status === 'planned' && pathParts(row.target_parts).length ? [...(pathParts([row.target_library]).length ? [row.target_library] : []), ...row.target_parts].join(' / ') : row?.message || '没有可确认的目标位置' }
function choose (key) {
  if (!props.editable) emit('edit');
  emit('pick', candidates.value.find(c => candidateKey(c) === key) || null);
}

// Look up the title currently displayed above the tree, one registered reference per click.
const lookupRef = computed$1(() => lookupFile.value?.ref || (props.detail.source_root_name ? '@title' : ''));
const nameResults = ref$1({});
const currentName = computed$1(() => nameResults.value[lookupRef.value]);
const translating = ref$1(false);
const originalTerm = computed$1(() => currentName.value?.query || lookupFile.value?.searchTerm || (lookupRef.value === '@title' ? props.detail.source_search_term : '') || '');
function searchOriginal () {
  if (props.busy || !originalTerm.value) return
  emit('update:query', originalTerm.value);
  emit('search');
}
let translationGeneration = 0;
const sourceSignature = computed$1(() => JSON.stringify([props.detail.id, props.detail.fingerprint]));
const nameEvidence = computed$1(() => JSON.stringify([sourceSignature.value, props.translationEnabled,
  candidates.value.map(c => [candidateKey(c), c.title, c.original_title, c.year, c.original_language, c.aliases])]));
watch(sourceSignature, () => navigate([]), { flush: 'sync' });
watch(() => props.detail, () => { fullRecords.value = {}; }, { flush: 'sync' });
watch([chosenKey, () => props.detail], () => {
  detailRequest++; detailLoading.value = false; detailError.value = '';
}, { flush: 'sync' });
watch(nameEvidence, () => {
  translationGeneration++;
  translating.value = false;
  nameResults.value = {};
}, { flush: 'sync' });
watch(lookupRef, () => { translationGeneration++; translating.value = false; }, { flush: 'sync' });
async function translateHere () {
  const id = lookupRef.value;
  if (!id || translating.value || currentName.value?.done) return
  const seq = ++translationGeneration;
  translating.value = true;
  try {
    const result = await props.apiPost(`plugin/MediaGovernor/objects/${encodeURIComponent(props.detail.id)}/translate`, {
      fingerprint: props.detail.fingerprint, file_refs: id === '@title' ? [] : [id], ...(id === '@title' ? { include_title: true } : {})
    });
    if (seq === translationGeneration) nameResults.value[id] = nameReceipt(result, id, candidates.value);
  } catch {
    if (seq === translationGeneration) nameResults.value[id] = { note: '暂时查不到中文名，可以再试一次。' };
  } finally { if (seq === translationGeneration) translating.value = false; }
}

// The request below is a simulation for this exact identity and file scope. Its result must never become a repair plan.
const preview = ref$1(null);
const previewState = ref$1('idle');
const previewMessage = ref$1('');
let generation = 0;
let timer;
const signature = computed$1(() => JSON.stringify([props.detail.id, props.detail.fingerprint, chosenKey.value, props.editable, props.mapping, [...props.fileRefs].sort()]));
const ready = computed$1(() => Boolean(chosenKey.value && props.detail.source?.object?.complete && (!needsScope.value || props.fileRefs.length)));
const previewRows = computed$1(() => new Map((preview.value?.rows || []).map(r => [r.ref, r])));
const targetFiles = computed$1(() => inScope.value.filter(f => !needsScope.value || refsSet.value.has(f.ref)));
const visibleTargets = computed$1(() => targetFiles.value.slice(0, targetLimit.value));
async function loadPreview () {
  clearTimeout(timer);
  if (!ready.value) return
  const seq = ++generation;
  preview.value = null; previewState.value = 'loading'; previewMessage.value = '';
  const objectId = props.detail.id;
  try {
    const receipt = await props.apiPost('plugin/MediaGovernor/identity/preview', {
      object_id: objectId, candidate_key: chosenKey.value, fingerprint: props.detail.fingerprint, mapping: props.mapping,
      ...(props.fileRefs.length ? { file_refs: [...props.fileRefs] } : {})
    });
    if (seq !== generation) return
    if (!receipt || receipt.candidate_key !== chosenKey.value || receipt.fingerprint !== props.detail.fingerprint || !Array.isArray(receipt.rows)) throw new Error('当前候选的预览未返回，请重试。')
    preview.value = receipt; previewState.value = 'done';
  } catch (err) {
    if (seq !== generation) return
    previewState.value = 'error'; previewMessage.value = err?.message || 'MoviePilot 没有返回预览，可稍后重试。';
  }
}
watch(signature, () => {
  generation++; clearTimeout(timer); preview.value = null; previewState.value = 'idle'; previewMessage.value = ''; targetLimit.value = 24;
  if (ready.value && props.editable) { previewState.value = 'loading'; timer = setTimeout(loadPreview, 350); }
}, { immediate: true, flush: 'sync' });
onBeforeUnmount$1(() => { generation++; detailRequest++; translationGeneration++; clearTimeout(timer); });

return (_ctx, _cache) => {
  return (_openBlock$1(), _createElementBlock$1("section", _hoisted_1$1, [
    _createElementVNode$1("section", _hoisted_2$1, [
      _createElementVNode$1("header", _hoisted_3$1, [
        _cache[8] || (_cache[8] = _createElementVNode$1("h3", null, "选择候选作品", -1)),
        (originalTerm.value)
          ? (_openBlock$1(), _createElementBlock$1("button", {
              key: 0,
              class: "quiet",
              type: "button",
              disabled: __props.busy,
              onClick: searchOriginal
            }, "用原名搜索", 8, _hoisted_4$1))
          : _createCommentVNode$1("", true)
      ]),
      _createElementVNode$1("form", {
        class: "search",
        role: "search",
        "aria-label": "搜索作品数据库",
        onSubmit: _cache[1] || (_cache[1] = _withModifiers$1($event => (!__props.busy && __props.query?.trim() && emit('search')), ["prevent"]))
      }, [
        _createElementVNode$1("input", {
          type: "search",
          "aria-label": "作品名称或关键词",
          value: __props.query,
          maxlength: "120",
          placeholder: "输入片名、原名或关键词",
          onInput: _cache[0] || (_cache[0] = $event => (emit('update:query', $event.target.value)))
        }, null, 40, _hoisted_5$1),
        _createElementVNode$1("button", {
          class: "action",
          type: "submit",
          disabled: __props.busy || !__props.query?.trim()
        }, "查数据库", 8, _hoisted_6$1)
      ], 32),
      (__props.searchState)
        ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_7$1, _toDisplayString$1(__props.searchState), 1))
        : _createCommentVNode$1("", true),
      _createElementVNode$1("label", _hoisted_8$1, [
        _createElementVNode$1("span", null, "数据库候选（" + _toDisplayString$1(candidates.value.length) + "）", 1),
        _createElementVNode$1("select", {
          value: chosenKey.value,
          disabled: __props.busy || !candidates.value.length,
          onChange: _cache[2] || (_cache[2] = $event => (choose($event.target.value)))
        }, [
          _createElementVNode$1("option", _hoisted_10$1, _toDisplayString$1(candidates.value.length ? '选择一部作品，查看整理预览' : '还没有候选，可在上方搜索'), 1),
          (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(options.value, (c) => {
            return (_openBlock$1(), _createElementBlock$1("option", {
              key: c.key,
              value: c.key
            }, _toDisplayString$1(c.label), 9, _hoisted_11$1))
          }), 128))
        ], 40, _hoisted_9$1)
      ]),
      (chosen.value)
        ? (_openBlock$1(), _createElementBlock$1("article", _hoisted_12$1, [
            _createElementVNode$1("div", _hoisted_13$1, [
              _createElementVNode$1("h4", null, _toDisplayString$1(_unref$1(candidateTitle)(record.value)), 1),
              (!fullRecords.value[chosenKey.value])
                ? (_openBlock$1(), _createElementBlock$1("button", {
                    key: 0,
                    class: "quiet",
                    type: "button",
                    disabled: __props.busy || detailLoading.value,
                    onClick: fetchDetails
                  }, _toDisplayString$1(detailLoading.value ? '正在查资料…' : '查平台详情'), 9, _hoisted_14$1))
                : _createCommentVNode$1("", true)
            ]),
            (detailError.value)
              ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_15$1, _toDisplayString$1(detailError.value), 1))
              : _createCommentVNode$1("", true),
            _createElementVNode$1("p", _hoisted_16$1, [
              _createTextVNode$1(_toDisplayString$1(_unref$1(catalogLabel)(record.value)) + " · " + _toDisplayString$1(record.value.year || '年份未知') + " · " + _toDisplayString$1(_unref$1(typeLabel)(chosen.value.media_type)), 1),
              (!__props.editable)
                ? (_openBlock$1(), _createElementBlock$1(_Fragment$1, { key: 0 }, [
                    _createTextVNode$1(" · 当前已采用")
                  ], 64))
                : _createCommentVNode$1("", true)
            ]),
            (facts.value.length)
              ? (_openBlock$1(), _createElementBlock$1("dl", _hoisted_17$1, [
                  (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(facts.value, ([label, value]) => {
                    return (_openBlock$1(), _createElementBlock$1("div", { key: label }, [
                      _createElementVNode$1("dt", null, _toDisplayString$1(label), 1),
                      _createElementVNode$1("dd", null, _toDisplayString$1(value), 1)
                    ]))
                  }), 128))
                ]))
              : (_openBlock$1(), _createElementBlock$1("p", _hoisted_18$1, "这个条目暂时只提供了基本资料。"))
          ]))
        : _createCommentVNode$1("", true)
    ]),
    _createElementVNode$1("div", _hoisted_19$1, [
      _createElementVNode$1("section", _hoisted_20$1, [
        _createElementVNode$1("header", _hoisted_21$1, [
          _cache[9] || (_cache[9] = _createElementVNode$1("h3", null, "原文件", -1)),
          (lookupRef.value)
            ? (_openBlock$1(), _createElementBlock$1("button", {
                key: 0,
                type: "button",
                class: "quiet",
                disabled: translating.value || currentName.value?.done,
                onClick: translateHere
              }, _toDisplayString$1(translating.value ? '正在查中文名…' : '查作品中文名'), 9, _hoisted_22$1))
            : _createCommentVNode$1("", true)
        ]),
        _createElementVNode$1("div", _hoisted_23$1, [
          (currentName.value?.name)
            ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_24$1, [
                _createElementVNode$1("strong", null, _toDisplayString$1(currentName.value.name), 1),
                _createElementVNode$1("span", _hoisted_25$1, _toDisplayString$1(currentName.value.source), 1)
              ]))
            : _createCommentVNode$1("", true),
          (sourceTitle.value)
            ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_26$1, _toDisplayString$1(sourceTitle.value), 1))
            : _createCommentVNode$1("", true),
          (currentName.value?.note)
            ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_27$1, _toDisplayString$1(currentName.value.note), 1))
            : (!lookupRef.value && files.value.length)
              ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_28$1, "选中一个原文件，就能查它的作品中文名。"))
              : _createCommentVNode$1("", true)
        ]),
        _createElementVNode$1("nav", _hoisted_29$1, [
          _createElementVNode$1("button", {
            type: "button",
            "aria-current": !directory.value.length ? 'location' : undefined,
            onClick: _cache[3] || (_cache[3] = $event => (navigate([])))
          }, _toDisplayString$1(rootName.value), 9, _hoisted_30$1),
          (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(directory.value, (part, i) => {
            return (_openBlock$1(), _createElementBlock$1(_Fragment$1, { key: i }, [
              _cache[10] || (_cache[10] = _createElementVNode$1("span", { "aria-hidden": "true" }, "/", -1)),
              _createElementVNode$1("button", {
                type: "button",
                "aria-current": i === directory.value.length - 1 ? 'location' : undefined,
                onClick: $event => (navigate(directory.value.slice(0, i + 1)))
              }, _toDisplayString$1(part), 9, _hoisted_31$1)
            ], 64))
          }), 128))
        ]),
        (!__props.detail.source?.object?.complete)
          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_32$1, "这里只显示已经读到的文件，清单还不完整。"))
          : _createCommentVNode$1("", true),
        (sourceRows.value.some(f => !f.folder && !f.located))
          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_33$1, "有些文件只记录了名称，上层目录未知。"))
          : _createCommentVNode$1("", true),
        (needsScope.value)
          ? (_openBlock$1(), _createElementBlock$1("details", _hoisted_34$1, [
              _createElementVNode$1("summary", null, "选择属于这部作品的文件（已选 " + _toDisplayString$1(__props.fileRefs.length) + "）", 1),
              _cache[11] || (_cache[11] = _createElementVNode$1("p", null, "有几组不同的标题，请勾选左侧文件，也可以按标题选一组。", -1)),
              _createElementVNode$1("div", _hoisted_35$1, [
                (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(__props.detail.file_groups || [], (group) => {
                  return (_openBlock$1(), _createElementBlock$1("button", {
                    key: group.hint,
                    type: "button",
                    class: "quiet",
                    onClick: $event => (markRefs(group.refs || []))
                  }, _toDisplayString$1(group.hint) + " · " + _toDisplayString$1(group.count) + " 项", 9, _hoisted_36$1))
                }), 128)),
                (__props.fileRefs.length)
                  ? (_openBlock$1(), _createElementBlock$1("button", {
                      key: 0,
                      type: "button",
                      class: "quiet",
                      onClick: _cache[4] || (_cache[4] = $event => (emit('update:fileRefs', [])))
                    }, "清空所选"))
                  : _createCommentVNode$1("", true)
              ])
            ]))
          : _createCommentVNode$1("", true),
        _createElementVNode$1("ul", _hoisted_37$1, [
          (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(visibleRows.value, (row) => {
            return (_openBlock$1(), _createElementBlock$1("li", {
              key: row.key
            }, [
              (needsScope.value && row.ref)
                ? (_openBlock$1(), _createElementBlock$1("input", {
                    key: 0,
                    type: "checkbox",
                    "aria-label": `采用候选时包含 ${row.name}`,
                    checked: refsSet.value.has(row.ref),
                    onChange: $event => (markRefs([row.ref], $event.target.checked))
                  }, null, 40, _hoisted_38$1))
                : _createCommentVNode$1("", true),
              (row.folder)
                ? (_openBlock$1(), _createElementBlock$1("button", {
                    key: 1,
                    type: "button",
                    class: "entry",
                    onClick: $event => (navigate([...directory.value, row.name]))
                  }, [
                    _cache[12] || (_cache[12] = _createElementVNode$1("svg", {
                      viewBox: "0 0 24 24",
                      "aria-hidden": "true"
                    }, [
                      _createElementVNode$1("path", { d: "M3 7V5h6l2 2h10v13H3Z" })
                    ], -1)),
                    _createElementVNode$1("span", _hoisted_40$1, _toDisplayString$1(row.name), 1),
                    _cache[13] || (_cache[13] = _createElementVNode$1("span", {
                      class: "arrow",
                      "aria-hidden": "true"
                    }, "›", -1))
                  ], 8, _hoisted_39$1))
                : (_openBlock$1(), _createElementBlock$1("button", {
                    key: 2,
                    type: "button",
                    class: "entry",
                    "aria-pressed": focused.value === row.ref,
                    onClick: $event => (focusFile(row.ref))
                  }, [
                    _cache[14] || (_cache[14] = _createElementVNode$1("svg", {
                      viewBox: "0 0 24 24",
                      "aria-hidden": "true"
                    }, [
                      _createElementVNode$1("path", { d: "M6 3h8l4 4v14H6Zm8 0v5h4" })
                    ], -1)),
                    _createElementVNode$1("span", _hoisted_42$1, [
                      _createTextVNode$1(_toDisplayString$1(row.name), 1),
                      (!row.located)
                        ? (_openBlock$1(), _createElementBlock$1("span", _hoisted_43$1, "上层目录未知"))
                        : _createCommentVNode$1("", true)
                    ])
                  ], 8, _hoisted_41$1))
            ]))
          }), 128))
        ]),
        (!sourceRows.value.length)
          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_44$1, "没有已登记的下一级文件。"))
          : _createCommentVNode$1("", true),
        (fileLimit.value < sourceRows.value.length)
          ? (_openBlock$1(), _createElementBlock$1("button", {
              key: 4,
              type: "button",
              class: "quiet",
              onClick: _cache[5] || (_cache[5] = $event => (fileLimit.value+=40))
            }, "显示更多文件（还有 " + _toDisplayString$1(sourceRows.value.length - fileLimit.value) + " 项）", 1))
          : _createCommentVNode$1("", true)
      ]),
      _createElementVNode$1("section", _hoisted_45$1, [
        _cache[16] || (_cache[16] = _createElementVNode$1("header", { class: "heading" }, [
          _createElementVNode$1("h3", null, "采用后的预览"),
          _createElementVNode$1("span", { class: "muted" }, "只读")
        ], -1)),
        (chosen.value)
          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_46$1, _toDisplayString$1(_unref$1(candidateTitle)(chosen.value)) + " · " + _toDisplayString$1(chosen.value.year || '年份未知'), 1))
          : _createCommentVNode$1("", true),
        (!chosenKey.value)
          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_47$1, "先在上方选择作品，再看每个文件会整理到哪里。"))
          : (!__props.detail.source?.object?.complete)
            ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_48$1, "文件清单还没读全，暂时不能预览。"))
            : (needsScope.value && !__props.fileRefs.length)
              ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_49$1, "左侧有几组不同的标题。选好属于这部作品的文件后，这里会列出对应结果。"))
              : (previewState.value==='loading')
                ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_50$1, "正在向 MoviePilot 读取这个候选的整理预览…"))
                : (previewState.value==='error')
                  ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_51$1, [
                      _createElementVNode$1("p", null, _toDisplayString$1(previewMessage.value), 1),
                      _createElementVNode$1("button", {
                        class: "quiet",
                        type: "button",
                        onClick: loadPreview
                      }, "重试预览")
                    ]))
                  : (previewState.value==='idle')
                    ? (_openBlock$1(), _createElementBlock$1("button", {
                        key: 6,
                        class: "action",
                        type: "button",
                        onClick: loadPreview
                      }, "查看整理预览"))
                    : (_openBlock$1(), _createElementBlock$1(_Fragment$1, { key: 7 }, [
                        (preview.value?.status !== 'ready')
                          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_52$1, _toDisplayString$1(preview.value?.message), 1))
                          : _createCommentVNode$1("", true),
                        (preview.value?.status === 'unavailable')
                          ? (_openBlock$1(), _createElementBlock$1("button", {
                              key: 1,
                              class: "quiet",
                              type: "button",
                              onClick: loadPreview
                            }, "重试预览"))
                          : _createCommentVNode$1("", true),
                        (focused.value)
                          ? (_openBlock$1(), _createElementBlock$1("div", _hoisted_53$1, [
                              _cache[15] || (_cache[15] = _createElementVNode$1("span", null, "正在对照选中的原文件", -1)),
                              _createElementVNode$1("button", {
                                class: "quiet",
                                type: "button",
                                onClick: _cache[6] || (_cache[6] = $event => (focusFile(focused.value)))
                              }, "查看本目录")
                            ]))
                          : _createCommentVNode$1("", true),
                        _createElementVNode$1("ul", _hoisted_54$1, [
                          (_openBlock$1(true), _createElementBlock$1(_Fragment$1, null, _renderList$1(visibleTargets.value, (f) => {
                            return (_openBlock$1(), _createElementBlock$1("li", {
                              key: f.ref
                            }, [
                              _createElementVNode$1("span", _hoisted_55$1, _toDisplayString$1(f.parts.join(' / ')), 1),
                              _createElementVNode$1("strong", null, _toDisplayString$1(displayTarget(previewRows.value.get(f.ref))), 1),
                              (previewRows.value.get(f.ref)?.status === 'planned' && previewRows.value.get(f.ref)?.message)
                                ? (_openBlock$1(), _createElementBlock$1("span", _hoisted_56$1, _toDisplayString$1(previewRows.value.get(f.ref).message), 1))
                                : _createCommentVNode$1("", true)
                            ]))
                          }), 128))
                        ]),
                        (!targetFiles.value.length)
                          ? (_openBlock$1(), _createElementBlock$1("p", _hoisted_57$1, "当前文件夹没有选入预览的文件。"))
                          : _createCommentVNode$1("", true),
                        (targetLimit.value < targetFiles.value.length)
                          ? (_openBlock$1(), _createElementBlock$1("button", {
                              key: 4,
                              type: "button",
                              class: "quiet",
                              onClick: _cache[7] || (_cache[7] = $event => (targetLimit.value+=24))
                            }, "显示更多结果（还有 " + _toDisplayString$1(targetFiles.value.length - targetLimit.value) + " 项）", 1))
                          : _createCommentVNode$1("", true)
                      ], 64))
      ])
    ])
  ]))
}
}

};
const CandidateDesk = /*#__PURE__*/_export_sfc(_sfc_main$1, [['__scopeId',"data-v-d8bb4304"]]);

const version = "5.1.22";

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

const {createElementVNode:_createElementVNode,unref:_unref,toDisplayString:_toDisplayString,openBlock:_openBlock,createElementBlock:_createElementBlock,createCommentVNode:_createCommentVNode,normalizeStyle:_normalizeStyle,createTextVNode:_createTextVNode,Fragment:_Fragment,renderList:_renderList,vShow:_vShow,withDirectives:_withDirectives,createVNode:_createVNode,createBlock:_createBlock,vModelText:_vModelText,vModelCheckbox:_vModelCheckbox,withKeys:_withKeys,withModifiers:_withModifiers} = await importShared('vue');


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
const _hoisted_33 = ["aria-label", "onKeydown"];
const _hoisted_34 = { class: "object-heading" };
const _hoisted_35 = {
  key: 0,
  class: "lead"
};
const _hoisted_36 = {
  key: 1,
  class: "warning",
  role: "alert"
};
const _hoisted_37 = {
  key: 2,
  class: "notice"
};
const _hoisted_38 = {
  class: "choice-area save-choice",
  "aria-label": "作品与文件"
};
const _hoisted_39 = {
  key: 0,
  class: "warning"
};
const _hoisted_40 = { key: 1 };
const _hoisted_41 = {
  key: 2,
  class: "warning"
};
const _hoisted_42 = ["disabled"];
const _hoisted_43 = { class: "review-actions" };
const _hoisted_44 = ["disabled"];
const _hoisted_45 = ["disabled"];
const _hoisted_46 = { class: "evidence previous" };
const _hoisted_47 = { class: "facts" };
const _hoisted_48 = {
  key: 0,
  class: "warning"
};
const _hoisted_49 = {
  key: 1,
  class: "warning"
};
const _hoisted_50 = {
  key: 2,
  "aria-label": "源与预期位置"
};
const _hoisted_51 = { class: "trail" };
const _hoisted_52 = {
  key: 3,
  "aria-label": "季集差异"
};
const _hoisted_53 = { class: "map-table" };
const _hoisted_54 = {
  key: 4,
  "aria-label": "原盘结构核对"
};
const _hoisted_55 = { class: "leaf-strip" };
const _hoisted_56 = {
  key: 5,
  "aria-label": "原盘单项诊断"
};
const _hoisted_57 = ["disabled"];
const _hoisted_58 = {
  key: 0,
  role: "status"
};
const _hoisted_59 = { class: "facts" };
const _hoisted_60 = { class: "notice" };
const _hoisted_61 = { class: "evidence" };
const _hoisted_62 = {
  key: 0,
  "aria-label": "独立证据状态"
};
const _hoisted_63 = { class: "check-list" };
const _hoisted_64 = {
  key: 0,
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
const _hoisted_67 = { key: 3 };
const _hoisted_68 = { key: 0 };
const _hoisted_69 = ["disabled"];
const _hoisted_70 = ["disabled"];
const _hoisted_71 = {
  key: 4,
  class: "notice"
};
const _hoisted_72 = {
  key: 1,
  class: "notice"
};
const _hoisted_73 = {
  key: 2,
  class: "notice"
};
const _hoisted_74 = { key: 3 };
const _hoisted_75 = {
  key: 4,
  class: "warning"
};
const _hoisted_76 = {
  key: 5,
  class: "notice"
};
const _hoisted_77 = {
  key: 6,
  class: "notice"
};
const _hoisted_78 = {
  key: 7,
  class: "notice"
};
const _hoisted_79 = {
  key: 8,
  class: "notice"
};
const _hoisted_80 = {
  key: 3,
  class: "preview"
};
const _hoisted_81 = {
  key: 0,
  class: "notice"
};
const _hoisted_82 = { key: 1 };
const _hoisted_83 = {
  key: 2,
  class: "notice"
};
const _hoisted_84 = ["disabled"];
const _hoisted_85 = {
  key: 4,
  class: "final-confirm"
};
const _hoisted_86 = ["disabled"];

const {computed,nextTick,onBeforeUnmount,onMounted,ref} = await importShared('vue');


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
const detailDialog = ref(null);
let returnTo = null;
const discReceipt = ref(null);
const discProbing = ref(false);
const repairPlan = ref(null);
const confirmingRepair = ref(false);
const identityQuery = ref('');
const selectedFileRefs = ref([]);
const choosingIdentity = ref(false);
const pickingScopeNeeded = computed(() => Boolean(selected.value?.digest?.membership_review_required) && !String(selected.value?.source?.object?.group_key || '').startsWith('membership:'));
const picked = ref(null);
const detailSearchState = ref('');
const mappingIdentity = computed(() => picked.value || selected.value?.identity);
const candidateMapping = computed(() => typeLabel(mappingIdentity.value?.media_type) !== '剧集' ? null : ({ season: mappingSeason.value === '' ? null : Number(mappingSeason.value), episode_group: mappingGroup.value || null,
  epformat: mappingFormat.value || mappingOffset.value ? { ...(mappingIdentity.value?.epformat || {}), format: mappingFormat.value || null, offset: mappingOffset.value || null } : mappingIdentity.value?.epformat || null }));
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
  returnTo = typeof document !== 'undefined' ? document.activeElement : null;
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
    detailSearchState.value = '';
    mapLimit.value = 6;
    selected.value.finding = group === 'history' ? { ...item, current_job: false } : item;
    selected.value.reviewGroup = group;
    identityQuery.value = detail.source_search_term || detail.digest?.container_hint || '';
    selectedFileRefs.value = [];
    choosingIdentity.value = false;
    filePage.value = 0;
    cleanupApproved.value = false;
    setMapping(detail.identity);
    await nextTick();
    if (revision === detailRevision) detailDialog.value?.querySelector('.close')?.focus({ preventScroll: true });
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

function setMapping (record) {
  mappingSeason.value = record?.season ?? '';
  mappingGroup.value = record?.episode_group || '';
  mappingFormat.value = record?.epformat?.format || '';
  mappingOffset.value = record?.epformat?.offset ?? '';
}
function selectCandidate (record) {
  picked.value = record;
  setMapping(record);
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
  const revision = detailRevision;
  busy.value = true;
  try {
    const mapping = candidateMapping.value;
    const result = await post('plugin/MediaGovernor/identity/confirm', { object_id: selected.value.id, candidate_key: candidateKey(candidate), mapping, ...(selectedFileRefs.value.length ? { file_refs: selectedFileRefs.value } : {}) });
    if (revision !== detailRevision) { await refresh(); return }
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
    detailSearchState.value = '';
    selected.value.finding = finding;
    selected.value.reviewGroup = reviewGroup;
    choosingIdentity.value = true;
    detailSearchState.value = searchFeedback(result);
    message.value = '';
  } catch (error) {
    if (revision === detailRevision && selected.value?.id === objectId) detailSearchState.value = '这次没能查到数据库。之前的候选仍保留，可以稍后重试。';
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

function containFocus (event) {
  if (event.key !== 'Tab' || !detailDialog.value) return
  const controls = [...detailDialog.value.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[href]')].filter(el => el.getClientRects().length);
  if (!controls.length) return
  const first = controls[0], last = controls[controls.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}
function closeDetail () {
  detailRevision++;
  discReceipt.value = null;
  selected.value = null;
  repairPlan.value = null;
  confirmingRepair.value = false;
  previewing.value = false;
  const trigger = returnTo; returnTo = null;
  nextTick(() => { if (!selected.value && trigger?.isConnected) trigger.focus({ preventScroll: true }); });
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
        _cache[16] || (_cache[16] = _createElementVNode("h1", null, "作品审核台", -1)),
        _createElementVNode("p", _hoisted_3, "MediaGovernor " + _toDisplayString(_unref(version)) + " · " + _toDisplayString(readOnly.value ? '只读模式' : '已允许修复预览与确认'), 1)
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
          _cache[17] || (_cache[17] = _createElementVNode("summary", null, "高级操作", -1)),
          _createElementVNode("button", {
            class: "secondary",
            disabled: busy.value || running.value || awaitingResults.value,
            onClick: _cache[2] || (_cache[2] = $event => (start('full')))
          }, "重建全部基线", 8, _hoisted_9),
          _cache[18] || (_cache[18] = _createElementVNode("p", null, "只在首次使用、目录配置改变或诊断时运行。", -1))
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
      _cache[20] || (_cache[20] = _createElementVNode("h2", null, "检查记录", -1)),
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
            _cache[19] || (_cache[19] = _createElementVNode("summary", null, "查看检查耗时与调用", -1)),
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
            ref_key: "detailDialog",
            ref: detailDialog,
            class: "modal",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": selected.value.title,
            onKeydown: [
              _withKeys(containFocus, ["tab"]),
              _withKeys(_withModifiers(closeDetail, ["stop","prevent"]), ["esc"])
            ]
          }, [
            _createElementVNode("button", {
              class: "close",
              "aria-label": "关闭",
              onClick: closeDetail
            }, "×"),
            _createElementVNode("h2", _hoisted_34, _toDisplayString(selected.value.identity?.title || selected.value.digest?.container_hint || selected.value.title), 1),
            (selected.value.finding)
              ? (_openBlock(), _createElementBlock("p", _hoisted_35, _toDisplayString(_unref(shortReason)(selected.value.finding, selected.value.reviewGroup)), 1))
              : _createCommentVNode("", true),
            (message.value)
              ? (_openBlock(), _createElementBlock("p", _hoisted_36, _toDisplayString(message.value), 1))
              : _createCommentVNode("", true),
            (selected.value.repair_result?.status)
              ? (_openBlock(), _createElementBlock("p", _hoisted_37, "最近修复回读：" + _toDisplayString(({ running: '执行中，尚未完成', partial_or_failed: '部分执行或失败；旧许可已失效，请重新检查和预览', verification_pending: '等待回读，不能算成功', verification_read_error: '回读失败，不能算成功', verification_failed: '回读未通过，请重新检查', verified: '新入口与清理范围已回读通过' })[selected.value.repair_result.status] || '尚未完成') + "。已处理 " + _toDisplayString(selected.value.repair_result.completed_sources?.length || 0) + " 个源文件。", 1))
              : _createCommentVNode("", true),
            (_openBlock(), _createBlock(CandidateDesk, {
              key: selected.value.id,
              detail: selected.value,
              picked: picked.value,
              "active-identity": identityReady.value && !choosingIdentity.value ? selected.value.identity : null,
              editable: !identityReady.value || choosingIdentity.value,
              "api-post": post,
              busy: busy.value || previewing.value,
              mapping: candidateMapping.value,
              "file-refs": selectedFileRefs.value,
              query: identityQuery.value,
              "search-state": detailSearchState.value,
              "translation-enabled": status.value.translate_enabled === true,
              "onUpdate:fileRefs": _cache[3] || (_cache[3] = $event => (selectedFileRefs.value=$event)),
              "onUpdate:query": _cache[4] || (_cache[4] = $event => (identityQuery.value=$event)),
              onSearch: searchCandidates,
              onPick: selectCandidate,
              onEdit: editIdentity
            }, null, 8, ["detail", "picked", "active-identity", "editable", "busy", "mapping", "file-refs", "query", "search-state", "translation-enabled"])),
            _createElementVNode("section", _hoisted_38, [
              _cache[27] || (_cache[27] = _createElementVNode("h3", null, "作品与文件", -1)),
              (!identityReady.value || choosingIdentity.value)
                ? (_openBlock(), _createElementBlock(_Fragment, { key: 0 }, [
                    (!selected.value.source?.object?.complete)
                      ? (_openBlock(), _createElementBlock("p", _hoisted_39, "文件清单还没读全，请重新检查后再保存。"))
                      : _createCommentVNode("", true),
                    (_unref(typeLabel)(picked.value?.media_type) === '剧集')
                      ? (_openBlock(), _createElementBlock("details", _hoisted_40, [
                          _cache[25] || (_cache[25] = _createElementVNode("summary", null, "调整季数和集数", -1)),
                          _createElementVNode("label", null, [
                            _cache[21] || (_cache[21] = _createTextVNode("指定季数（特别篇填 0） ", -1)),
                            _withDirectives(_createElementVNode("input", {
                              "onUpdate:modelValue": _cache[5] || (_cache[5] = $event => ((mappingSeason).value = $event)),
                              type: "number",
                              min: "0",
                              max: "999",
                              placeholder: "自动解析"
                            }, null, 512), [
                              [_vModelText, mappingSeason.value]
                            ])
                          ]),
                          _createElementVNode("label", null, [
                            _cache[22] || (_cache[22] = _createTextVNode("官方剧集组 ID ", -1)),
                            _withDirectives(_createElementVNode("input", {
                              "onUpdate:modelValue": _cache[6] || (_cache[6] = $event => ((mappingGroup).value = $event)),
                              maxlength: "200"
                            }, null, 512), [
                              [_vModelText, mappingGroup.value]
                            ])
                          ]),
                          _createElementVNode("label", null, [
                            _cache[23] || (_cache[23] = _createTextVNode("官方集数识别格式 ", -1)),
                            _withDirectives(_createElementVNode("input", {
                              "onUpdate:modelValue": _cache[7] || (_cache[7] = $event => ((mappingFormat).value = $event)),
                              maxlength: "200"
                            }, null, 512), [
                              [_vModelText, mappingFormat.value]
                            ])
                          ]),
                          _createElementVNode("label", null, [
                            _cache[24] || (_cache[24] = _createTextVNode("集数偏移 ", -1)),
                            _withDirectives(_createElementVNode("input", {
                              "onUpdate:modelValue": _cache[8] || (_cache[8] = $event => ((mappingOffset).value = $event)),
                              maxlength: "30"
                            }, null, 512), [
                              [_vModelText, mappingOffset.value]
                            ])
                          ]),
                          _cache[26] || (_cache[26] = _createElementVNode("p", { class: "notice" }, "预览中的季集有误时可以调整。保存后，MoviePilot 将使用这些设置。", -1))
                        ]))
                      : _createCommentVNode("", true),
                    (selected.value.digest?.episode_mapping_review)
                      ? (_openBlock(), _createElementBlock("p", _hoisted_41, "有些文件只写了集数，请对照右侧预览中的季数。"))
                      : _createCommentVNode("", true),
                    _createElementVNode("p", null, "所选作品：" + _toDisplayString(picked.value ? (picked.value.title || picked.value.original_title) : '尚未选择候选') + " · " + _toDisplayString(selectedFileRefs.value.length ? `所选 ${selectedFileRefs.value.length} 个文件` : pickingScopeNeeded.value ? '请先选适用文件' : '当前作品') + "。保存只记录这次选择。", 1),
                    _createElementVNode("button", {
                      class: "primary",
                      disabled: !picked.value || busy.value || !selected.value.source?.object?.complete || (pickingScopeNeeded.value && !selectedFileRefs.value.length),
                      onClick: _cache[9] || (_cache[9] = $event => (confirmIdentity(picked.value)))
                    }, "保存所选身份", 8, _hoisted_42)
                  ], 64))
                : (_openBlock(), _createElementBlock(_Fragment, { key: 1 }, [
                    _createElementVNode("p", null, _toDisplayString(selected.value.identity_state === 'confirmed' ? '你已确认这部作品。' : '文件信息与数据库中的作品相符。'), 1),
                    _createElementVNode("div", _hoisted_43, [
                      _createElementVNode("button", {
                        class: "secondary",
                        disabled: busy.value || previewing.value,
                        onClick: editIdentity
                      }, "重新选择作品", 8, _hoisted_44),
                      (!selected.value.relations?.disc_status && !selected.value.source?.object?.disc_title)
                        ? (_openBlock(), _createElementBlock("button", {
                            key: 0,
                            class: "secondary",
                            disabled: busy.value || previewing.value || !selected.value.source?.object?.complete,
                            onClick: previewRepair
                          }, _toDisplayString(previewing.value ? '正在比较文件…' : '查看可修复的文件'), 9, _hoisted_45))
                        : _createCommentVNode("", true)
                    ])
                  ], 64))
            ]),
            _createElementVNode("details", _hoisted_46, [
              _cache[46] || (_cache[46] = _createElementVNode("summary", null, "查看检查记录", -1)),
              _createElementVNode("div", _hoisted_47, [
                _createElementVNode("div", null, [
                  _cache[28] || (_cache[28] = _createElementVNode("span", null, "文件读取", -1)),
                  _createElementVNode("b", null, _toDisplayString(selected.value.source?.object?.complete ? '完整' : '未完整'), 1)
                ]),
                _createElementVNode("div", null, [
                  _cache[29] || (_cache[29] = _createElementVNode("span", null, "作品身份", -1)),
                  _createElementVNode("b", null, _toDisplayString(selected.value.identity_state === 'confirmed' ? '你已确认' : selected.value.identity_state === 'verified' ? '自动核验通过' : '尚未确定'), 1)
                ]),
                _createElementVNode("div", null, [
                  _cache[30] || (_cache[30] = _createElementVNode("span", null, "媒体库位置", -1)),
                  _createElementVNode("b", null, _toDisplayString(selected.value.relations?.stale ? '需重新核对' : selected.value.relations?.leaf_counts ? `${selected.value.relations.leaf_counts.same} 项同一文件` : _unref(layerLabel)(selected.value.adjudication?.physical?.status)), 1)
                ])
              ]),
              (selected.value.relations?.stale)
                ? (_openBlock(), _createElementBlock("p", _hoisted_48, "上次记录的位置还需要重新检查。"))
                : _createCommentVNode("", true),
              (selected.value.adjudication?.stale || selected.value.finding?.current_job === false)
                ? (_openBlock(), _createElementBlock("p", _hoisted_49, "这是以前的记录，尚未在本轮证实。"))
                : _createCommentVNode("", true),
              (selected.value.adjudication?.physical?.coverage?.source_video_count != null && !selected.value.relations?.disc_status)
                ? (_openBlock(), _createElementBlock("section", _hoisted_50, [
                    _cache[34] || (_cache[34] = _createElementVNode("h3", null, "归档位置对照", -1)),
                    _createElementVNode("div", _hoisted_51, [
                      _createElementVNode("div", null, [
                        _cache[31] || (_cache[31] = _createTextVNode("下载源", -1)),
                        _createElementVNode("b", null, _toDisplayString(selected.value.adjudication.physical.coverage.source_video_count) + " 个视频", 1)
                      ]),
                      _cache[33] || (_cache[33] = _createElementVNode("svg", {
                        "aria-hidden": "true",
                        viewBox: "0 0 32 16"
                      }, [
                        _createElementVNode("path", { d: "M1 8h28m-7-6 7 6-7 6" })
                      ], -1)),
                      _createElementVNode("div", null, [
                        _cache[32] || (_cache[32] = _createTextVNode("官方预期入口", -1)),
                        _createElementVNode("b", null, _toDisplayString(selected.value.adjudication.physical.expected_associated ?? '—') + " 对关联 · " + _toDisplayString(selected.value.adjudication.physical.expected_missing ?? '—') + " 对缺失", 1)
                      ])
                    ])
                  ]))
                : _createCommentVNode("", true),
              (mappingIssues.value.length)
                ? (_openBlock(), _createElementBlock("section", _hoisted_52, [
                    _createElementVNode("h3", null, "需要核对的季集 · " + _toDisplayString(mappingIssues.value.length) + " 项", 1),
                    _createElementVNode("table", _hoisted_53, [
                      _cache[35] || (_cache[35] = _createElementVNode("thead", null, [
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
                          onClick: _cache[10] || (_cache[10] = $event => (mapLimit.value+=20))
                        }, "查看更多季集"))
                      : _createCommentVNode("", true)
                  ]))
                : _createCommentVNode("", true),
              (selected.value.relations?.leaf_counts)
                ? (_openBlock(), _createElementBlock("section", _hoisted_54, [
                    _createElementVNode("h3", null, "原盘结构 · " + _toDisplayString(selected.value.relations.coverage?.disc_leaf_count) + " 项", 1),
                    _createElementVNode("dl", _hoisted_55, [
                      (_openBlock(), _createElementBlock(_Fragment, null, _renderList(discLabels, (label, key) => {
                        return _createElementVNode("div", { key: key }, [
                          _createElementVNode("dt", null, _toDisplayString(label), 1),
                          _createElementVNode("dd", null, _toDisplayString(selected.value.relations.leaf_counts[key] ?? '—'), 1)
                        ])
                      }), 64)),
                      _createElementVNode("div", null, [
                        _cache[36] || (_cache[36] = _createElementVNode("dt", null, "未查", -1)),
                        _createElementVNode("dd", null, _toDisplayString(selected.value.relations.coverage?.pending_pairs ?? '—'), 1)
                      ])
                    ])
                  ]))
                : _createCommentVNode("", true),
              (selected.value.preview?.disc_readonly && selected.value.relations?.disc_status === 'checked')
                ? (_openBlock(), _createElementBlock("section", _hoisted_56, [
                    _cache[37] || (_cache[37] = _createElementVNode("h3", null, "原盘单项诊断", -1)),
                    _cache[38] || (_cache[38] = _createElementVNode("p", { class: "notice" }, "按上次保存的预览，核对一个文件。不会重扫、重新预览或修复整盘。", -1)),
                    _createElementVNode("button", {
                      class: "secondary",
                      disabled: discProbing.value || busy.value || running.value || !readOnly.value,
                      onClick: probeDisc
                    }, _toDisplayString(discProbing.value ? '正在核对…' : '核对一个原盘文件'), 9, _hoisted_57),
                    (discReceipt.value)
                      ? (_openBlock(), _createElementBlock("div", _hoisted_58, [
                          _createElementVNode("div", _hoisted_59, [
                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(_unref(discProbeFacts)(discReceipt.value), (fact) => {
                              return (_openBlock(), _createElementBlock("div", {
                                key: fact.label
                              }, [
                                _createElementVNode("span", null, _toDisplayString(fact.label), 1),
                                _createElementVNode("b", null, _toDisplayString(fact.value), 1)
                              ]))
                            }), 128))
                          ]),
                          _createElementVNode("p", _hoisted_60, "查询次数 " + _toDisplayString(discReceipt.value.strict_read_attempts) + "；目标读取 " + _toDisplayString(discReceipt.value.timing_ms?.target ?? '—') + " ms，源读取 " + _toDisplayString(discReceipt.value.timing_ms?.source ?? '—') + " ms。仅代表单个文件和保存的预览，不证明独立硬链接。", 1)
                        ]))
                      : _createCommentVNode("", true)
                  ]))
                : _createCommentVNode("", true),
              _createElementVNode("details", _hoisted_61, [
                _cache[45] || (_cache[45] = _createElementVNode("summary", null, "查看详细记录", -1)),
                _createElementVNode("p", null, _toDisplayString(selected.value.title) + " · " + _toDisplayString(provenanceLabel.value), 1),
                (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.finding?.findings || [selected.value.finding], (fact) => {
                  return (_openBlock(), _createElementBlock("p", {
                    key: fact?.id || fact?.reason,
                    class: "notice"
                  }, _toDisplayString(fact?.reason), 1))
                }), 128)),
                (selected.value.adjudication?.schema_version)
                  ? (_openBlock(), _createElementBlock("section", _hoisted_62, [
                      _cache[43] || (_cache[43] = _createElementVNode("h3", null, "上次检查了哪些项目", -1)),
                      _createElementVNode("dl", _hoisted_63, [
                        _createElementVNode("div", null, [
                          _cache[39] || (_cache[39] = _createElementVNode("dt", null, "作品", -1)),
                          _createElementVNode("dd", null, _toDisplayString(_unref(layerLabel)(selected.value.adjudication.identity?.decision)), 1)
                        ]),
                        _createElementVNode("div", null, [
                          _cache[40] || (_cache[40] = _createElementVNode("dt", null, "季集", -1)),
                          _createElementVNode("dd", null, _toDisplayString(_unref(layerLabel)(selected.value.adjudication.mapping?.status)), 1)
                        ]),
                        _createElementVNode("div", null, [
                          _cache[41] || (_cache[41] = _createElementVNode("dt", null, "文件关联", -1)),
                          _createElementVNode("dd", null, _toDisplayString(_unref(layerLabel)(selected.value.adjudication.physical?.status)), 1)
                        ]),
                        _createElementVNode("div", null, [
                          _cache[42] || (_cache[42] = _createElementVNode("dt", null, "整理规则", -1)),
                          _createElementVNode("dd", null, _toDisplayString(_unref(layerLabel)(selected.value.adjudication.policy?.status)), 1)
                        ])
                      ]),
                      (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.supported_candidates || [], (candidate) => {
                        return (_openBlock(), _createElementBlock("p", {
                          key: candidate.key,
                          class: "notice"
                        }, "与文件信息相符的作品：" + _toDisplayString(candidate.identity?.title || '未记录名称'), 1))
                      }), 128)),
                      (selected.value.adjudication.identity?.unknown_competitors?.length)
                        ? (_openBlock(), _createElementBlock("p", _hoisted_64, "还有 " + _toDisplayString(selected.value.adjudication.identity.unknown_competitors.length) + " 部作品可能匹配。", 1))
                        : _createCommentVNode("", true),
                      (selected.value.adjudication.identity?.coverage?.details_pending)
                        ? (_openBlock(), _createElementBlock("p", _hoisted_65, "还有 " + _toDisplayString(selected.value.adjudication.identity.coverage.details_pending) + " 部候选的资料没有查全。", 1))
                        : _createCommentVNode("", true),
                      (selected.value.adjudication.mapping?.per_file?.length)
                        ? (_openBlock(), _createElementBlock("p", _hoisted_66, "季集相符 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).complete) + " 项，冲突 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).conflict) + " 项，待查 " + _toDisplayString(_unref(mappingCounts)(selected.value.adjudication.mapping).pending) + " 项。", 1))
                        : _createCommentVNode("", true),
                      (placementByRef.value.size)
                        ? (_openBlock(), _createElementBlock("details", _hoisted_67, [
                            _createElementVNode("summary", null, "各文件的整理位置（" + _toDisplayString(placementByRef.value.size) + " 项）", 1),
                            (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(visibleFiles.value.filter(row => placementByRef.value.has(row.ref)), (file) => {
                              return (_openBlock(), _createElementBlock("p", {
                                key: file.ref
                              }, _toDisplayString(file.name) + "：" + _toDisplayString(placementLabels[placementByRef.value.get(file.ref).status]) + "；另有关联 " + _toDisplayString(placementByRef.value.get(file.ref).other_associated) + " 个 ", 1))
                            }), 128)),
                            (selected.value.files.length > 100)
                              ? (_openBlock(), _createElementBlock("div", _hoisted_68, [
                                  _createElementVNode("button", {
                                    class: "secondary",
                                    disabled: filePage.value === 0,
                                    onClick: _cache[11] || (_cache[11] = $event => (filePage.value--))
                                  }, "上一页", 8, _hoisted_69),
                                  _createTextVNode(" 第 " + _toDisplayString(filePage.value + 1) + " 页 ", 1),
                                  _createElementVNode("button", {
                                    class: "secondary",
                                    disabled: (filePage.value + 1) * 100 >= selected.value.files.length,
                                    onClick: _cache[12] || (_cache[12] = $event => (filePage.value++))
                                  }, "下一页", 8, _hoisted_70)
                                ]))
                              : _createCommentVNode("", true)
                          ]))
                        : _createCommentVNode("", true),
                      (selected.value.query_extraction?.status && selected.value.query_extraction.status !== 'not_requested')
                        ? (_openBlock(), _createElementBlock("p", _hoisted_71, "AI 搜索词提取：" + _toDisplayString(({ queries: '已提取搜索词，不代表数据库验证通过', empty: '无可提取线索', unsupported: '公开能力不支持', timeout: '已超时', error: '调用错误', format_error: '输出格式或片段不合规', authentication_error: '密钥认证失败', permission_error: '没有访问权限', rate_limited: '服务商限流', request_rejected: '协议或参数被拒绝', endpoint_or_model_unavailable: '接口或模型不存在', network_error: '网络连接失败', budget_deferred: '本轮预算用完，尚未尝试' })[selected.value.query_extraction?.status] || '尚未请求') + "。模型只提供搜索线索，不决定身份。", 1))
                        : _createCommentVNode("", true)
                    ]))
                  : _createCommentVNode("", true),
                (selected.value.identity_state === 'verified')
                  ? (_openBlock(), _createElementBlock("p", _hoisted_72, "数据库核验时间：" + _toDisplayString(selected.value.identity_audit?.checked_at || '未知') + "。缓存绑定当前源指纹与核验策略，最长复用 24 小时；文件变化或核验失效后会重新检查。", 1))
                  : _createCommentVNode("", true),
                (selected.value.registration && !selected.value.registration.stale)
                  ? (_openBlock(), _createElementBlock("p", _hoisted_73, [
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
                (selected.value.identity_audit?.detail_comparisons?.length)
                  ? (_openBlock(), _createElementBlock("details", _hoisted_74, [
                      _cache[44] || (_cache[44] = _createElementVNode("summary", null, "数据库条目核对", -1)),
                      _createElementVNode("ul", null, [
                        (_openBlock(true), _createElementBlock(_Fragment, null, _renderList(selected.value.identity_audit.detail_comparisons, (receipt, index) => {
                          return (_openBlock(), _createElementBlock("li", { key: index }, _toDisplayString(receipt.requested_key || '无条目编号') + " · " + _toDisplayString(receipt.requested_key && receipt.requested_key === receipt.returned_key ? '返回了所查的条目' : '未能核实同一条目'), 1))
                        }), 128))
                      ])
                    ]))
                  : _createCommentVNode("", true),
                (selected.value.relations?.coverage?.unsupported_source_count)
                  ? (_openBlock(), _createElementBlock("p", _hoisted_75, _toDisplayString(selected.value.relations.coverage.unsupported_source_count) + " 个原盘或目录未进入逐文件配对；当前合同不支持其物理关系，不会算成正常或整理失败。", 1))
                  : _createCommentVNode("", true),
                (selected.value.relations?.disc_status === 'checked')
                  ? (_openBlock(), _createElementBlock("p", _hoisted_76, "原盘按官方预期目录核对 " + _toDisplayString(selected.value.relations.coverage.disc_leaf_count) + " 个结构文件；不代表播放或独立硬链接类型通过，不提供原盘修复。", 1))
                  : _createCommentVNode("", true),
                (selected.value.identity_audit?.decision?.noncompetitive_unread?.length)
                  ? (_openBlock(), _createElementBlock("p", _hoisted_77, "另有 " + _toDisplayString(selected.value.identity_audit.decision.noncompetitive_unread.length) + " 个标题不相交的低相关候选未读取详情，已保留供审核。", 1))
                  : _createCommentVNode("", true),
                (selected.value.relations?.coverage)
                  ? (_openBlock(), _createElementBlock("p", _hoisted_78, "候选已记录 " + _toDisplayString(selected.value.relations.pairs?.length || 0) + " 对，本轮已查 " + _toDisplayString(selected.value.relations.coverage.checked_pairs || 0) + " 对，待查 " + _toDisplayString(selected.value.relations.coverage.pending_pairs || 0) + " 对。" + _toDisplayString(selected.value.relations.coverage.note), 1))
                  : _createCommentVNode("", true),
                (selected.value.relations?.coverage)
                  ? (_openBlock(), _createElementBlock("p", _hoisted_79, "源视频 " + _toDisplayString(selected.value.relations.coverage.source_video_count ?? '未知') + " 个，已证实关联 " + _toDisplayString(selected.value.relations.coverage.linked_source_count ?? '未知') + " 个，未关联或未证实 " + _toDisplayString(selected.value.relations.coverage.unlinked_or_unproven_sources ?? '未知') + " 个；候选对数不是已覆盖视频数。", 1))
                  : _createCommentVNode("", true)
              ])
            ]),
            (repairPlan.value)
              ? (_openBlock(), _createElementBlock("section", _hoisted_80, [
                  _cache[48] || (_cache[48] = _createElementVNode("h3", null, "整理前后对比", -1)),
                  _cache[49] || (_cache[49] = _createElementVNode("div", { class: "compare-head" }, [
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
                  _cache[50] || (_cache[50] = _createElementVNode("p", { class: "warning" }, "先由 MoviePilot 建立缺少的新链接，全部回读证实后，才用官方单文件删除清理获准的旧入口。不清理父目录，不删除原始下载；执行失败会保留部分完成回执。", -1)),
                  (repairPlan.value.unplanned_files?.length)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_81, "另有 " + _toDisplayString(repairPlan.value.unplanned_files.length) + " 个附件或不支持的项目未列入官方计划，本次不会擅自处理。", 1))
                    : _createCommentVNode("", true),
                  (repairPlan.value.entries.some(row => row.cleanup_attributable))
                    ? (_openBlock(), _createElementBlock("label", _hoisted_82, [
                        _withDirectives(_createElementVNode("input", {
                          "onUpdate:modelValue": _cache[13] || (_cache[13] = $event => ((cleanupApproved).value = $event)),
                          type: "checkbox"
                        }, null, 512), [
                          [_vModelCheckbox, cleanupApproved.value]
                        ]),
                        _cache[47] || (_cache[47] = _createTextVNode(" 我另外同意清理预览中列出的旧入口", -1))
                      ]))
                    : _createCommentVNode("", true),
                  (readOnly.value)
                    ? (_openBlock(), _createElementBlock("p", _hoisted_83, "这是只读预览，不会执行。完成只读验收并获单项许可后，才在设置中关闭只读模式。"))
                    : (!confirmingRepair.value)
                      ? (_openBlock(), _createElementBlock("button", {
                          key: 3,
                          class: "danger",
                          disabled: busy.value || needsCleanupApproval.value,
                          onClick: _cache[14] || (_cache[14] = $event => (confirmingRepair.value = true))
                        }, "继续到最终确认", 8, _hoisted_84))
                      : (_openBlock(), _createElementBlock("div", _hoisted_85, [
                          _createElementVNode("b", null, "确认按 " + _toDisplayString(selected.value.identity.title) + "（" + _toDisplayString(selected.value.identity.year) + " · " + _toDisplayString(selected.value.identity.media_type) + " · " + _toDisplayString(selected.value.identity.media_source) + "/" + _toDisplayString(selected.value.identity.media_id) + "）执行此计划？", 1),
                          _createElementVNode("button", {
                            class: "secondary",
                            onClick: _cache[15] || (_cache[15] = $event => (confirmingRepair.value = false))
                          }, "返回"),
                          _createElementVNode("button", {
                            class: "danger",
                            disabled: busy.value || readOnly.value || needsCleanupApproval.value,
                            onClick: executeRepair
                          }, "确认修复", 8, _hoisted_86)
                        ]))
                ]))
              : _createCommentVNode("", true)
          ], 40, _hoisted_33)
        ]))
      : _createCommentVNode("", true)
  ]))
}
}

};
const AppPage = /*#__PURE__*/_export_sfc(_sfc_main, [['__scopeId',"data-v-93b801b0"]]);

export { AppPage as default };
