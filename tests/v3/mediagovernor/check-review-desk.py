"""Replay the built MoviePilot federation page with synthetic APIs. No NAS or model traffic."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[3]
PLUGIN = ROOT / 'plugins.v3/mediagovernor'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--dist', type=Path, default=PLUGIN/'dist')
parser.add_argument('--out', type=Path, help='Optional local screenshot and verification JSON directory')
parser.add_argument('--receipt', type=Path, help='JSON verification receipt without screenshots')
args = parser.parse_args()
version = json.loads((PLUGIN/'package.json').read_text('utf-8'))['version']
module = f'/bundle/v{version}/assets/remoteEntry.js'
fixture = '''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;color:rgb(var(--v-theme-on-surface));background:rgb(var(--v-theme-background));--v-theme-surface:255,255,255;--v-theme-on-surface:29,27,32;--v-theme-background:245,244,248;--v-theme-primary:110,69,179;--v-theme-warning:126,79,0}#app{max-width:1280px;margin:auto}</style></head><body><div id="app"></div><script type="module">
import * as vue from '/vue.mjs';import{init,get}from'MODULE';init({vue:{[vue.version]:{get:()=>()=>vue}}});const Page=(await get('./Page'))();window.calls=[];
const query=new URLSearchParams(location.search),multi=query.has('multi'), ids=['a'.repeat(24),'b'.repeat(24),'c'.repeat(24),'d'.repeat(24)];
const candidates=[{title:'潮汐',original_title:'Tides',aliases:['海潮'],year:'2022',media_source:'themoviedb',media_type:'tv',media_id:'71'},{title:'潮汐',original_title:'Tides',year:'2010',media_source:'themoviedb',media_type:'movie',media_id:'83'}];
const files=ids.map((ref,i)=>({ref,name:i===2?'Cover.jpg':i===3?'Loose.mkv':'Tides.mkv',kind:'file',search_term:i<2?'Tides':'',role:i===2?'attachment':'video',relative_parts:i===3?[]:[i===0?'Season 1':'Season 2',i===2?'Cover.jpg':'Tides.mkv']}));
if(query.has('season'))files.splice(0,files.length,...[4,7,1,6,2,5,8,3].map(n=>({ref:String(n).repeat(24),name:`Tides.S01E${String(n).padStart(2,'0')}.mkv`,kind:'file',role:'video',relative_parts:[`Tides.S01E${String(n).padStart(2,'0')}.mkv`]})));
const object={ id:'desk-test',fingerprint:'fixture:current',title:'Tides.1080p.TEST', source_root_name:'Tides',source_search_term:'Tides',digest:{container_hint:'Tides', membership_review_required:multi}, source:{object:{complete:!query.has('incomplete')}}, files,candidates:query.has('empty')?[]:candidates, file_groups:[{hint:'Tides',count:2,refs:ids.slice(0,2)}],identity_state:query.has('confirmed')?'confirmed':query.has('verified')?'verified':'candidate',identity:query.has('confirmed')||query.has('verified')?candidates[1]:{} };
const audit={status:{job:{status:'completed',id:'audit',total:1,done:1},read_only:true,translate_enabled:!query.has('off')},problems:[],errors:[],confirmations:[{id:'f',object_id:'desk-test',title:'潮汐 · 合成样本',kind:'identity_confirmation',current_job:true,audit_reason:'database_ambiguous'}]};
const wrap=x=>({data:{success:true,data:structuredClone(x)}}),api={get:async path=>wrap(path.endsWith('/findings')?audit:object),post:async(path,body)=>{calls.push([path,structuredClone(body)]);if(path.endsWith('/identity/search')){object.candidates=[{...candidates[0],title:'新候选名'}];return wrap(object)}
if(path.endsWith('/identity/details')){
 const record=candidates.find(row=>row.media_id===body.candidate_key.split(':')[1]);
 return wrap({fingerprint:body.fingerprint,candidate_key:body.candidate_key,record:{...record,directors:['林导演'],release_date:'2010-09-02',overview:'两个同名作品中的电影版。'}})}
if(path.endsWith('/translate')){
 const requested=body.include_title?['@title',...body.file_refs]:body.file_refs;
 if(query.has('late'))await new Promise(resolve=>window.firstNameRequest=resolve);
 if(query.has('missingyear')&&calls.filter(c=>c[0].endsWith('/translate')).length===1)return wrap({status:'incomplete',unresolved_refs:requested,done_refs:[],translations:{}});
 if(query.has('retry')&&calls.filter(c=>c[0].endsWith('/translate')).length===1)return wrap({status:'no_translation',message:'还没找到中文名。',done_refs:[],translations:{}});
 const indexed=query.has('off')?requested:requested.filter(id=>id==='@title');
 return wrap({status:'translated',message:'请对照片名、年份和类型。',search_terms:Object.fromEntries(requested.map(id=>[id,'Tides'])),done_refs:requested,
 catalog_names:Object.fromEntries(indexed.map(id=>[id,{title:'潮汐根名',source:'TMDB',media_id:'71',media_type:'tv'}])),
 translations:Object.fromEntries(requested.filter(id=>!indexed.includes(id)).map(id=>[id,'潮汐示例'])),remaining:0})}
if(path.endsWith('/identity/preview')){if(body.candidate_key.endsWith(':tv')&& !multi && !query.has('season')) await new Promise(resolve=>window.firstPreview=resolve);return wrap({candidate_key:body.candidate_key,fingerprint:body.fingerprint,status:'partial',message:'有些文件需要另核。',rows:files.filter(f=>!body.file_refs || body.file_refs.includes(f.ref)).map((f,i)=>({ref:f.ref,status:f.role==='attachment'?'not_applicable':!f.relative_parts.length?'unavailable':'planned',target_library:'默认媒体库',target_parts:f.role==='attachment'||!f.relative_parts.length?[]:[body.candidate_key.endsWith(':tv')?'剧集':'电影',f.ref[0]+'.mkv'],message:f.role==='attachment'?'附件不参与正片预览。':!f.relative_parts.length?'缺少上层目录。':''}))})}throw Error('unexpected operation: '+path)}};vue.createApp(Page,{api}).mount('#app');</script></body></html>'''.replace('MODULE', module)

results = {}
errors = []
external = []
if args.out:
    args.out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context(viewport={'width': 1200, 'height': 840}, service_workers='block')
    def fulfill(route):
        url = urlsplit(route.request.url)
        if url.netloc != 'review-fixture.invalid':
            external.append(url.netloc)
            return route.abort()
        if url.path == '/':
            return route.fulfill(content_type='text/html;charset=utf-8', body=fixture)
        if url.path == '/vue.mjs':
            return route.fulfill(content_type='text/javascript', body=(PLUGIN/'node_modules/vue/dist/vue.runtime.esm-browser.prod.js').read_bytes())
        if url.path.startswith('/bundle/'):
            path = (args.dist/url.path.removeprefix('/bundle/')).resolve()
            if path.is_relative_to(args.dist.resolve()) and path.is_file():
                return route.fulfill(content_type='text/css' if path.suffix == '.css' else 'text/javascript', body=path.read_bytes())
        return route.fulfill(status=404, body='not found')
    context.route('**/*', fulfill)
    page = context.new_page()
    page.set_default_timeout(6000)
    page.on('pageerror', lambda err: errors.append(str(err)))
    def open_case(q=''):
        page.goto('http://review-fixture.invalid/'+q)
        page.get_by_role('button', name='潮汐 · 合成样本', exact=False).click()
        return page.get_by_role('region', name='原文件', exact=True), page.get_by_role('region', name='采用后的预览', exact=True)
    source, target = open_case()
    expect(page.get_by_role('combobox')).to_have_value('')
    expect(target).to_contain_text('先在上方选择作品')
    assert page.evaluate('window.calls.length') == 0
    page.get_by_role('combobox').select_option('themoviedb:71:tv')
    page.get_by_text('调整季数和集数', exact=True).click()
    page.get_by_role('spinbutton').fill('3')
    page.wait_for_function('typeof window.firstPreview === "function"')
    assert page.evaluate("calls.filter(c => c[0].endsWith('/identity/preview')).at(-1)[1].mapping.season") == 3
    page.get_by_role('combobox').select_option('themoviedb:83:movie')
    expect(target).to_contain_text('默认媒体库 / 电影 / a.mkv')
    assert page.evaluate("calls.filter(c => c[0].endsWith('/identity/preview')).at(-1)[1].mapping") is None
    chooser = page.get_by_role('region', name='候选作品', exact=True)
    expect(chooser.get_by_role('option', name='潮汐 / Tides · 2010 · 电影 · TMDB', exact=True)).to_be_attached()
    assert not page.evaluate("calls.some(c => c[0].endsWith('/identity/details'))")
    chooser.get_by_role('button', name='查平台详情').click()
    expect(chooser).to_contain_text('两个同名作品中的电影版。')
    expect(chooser).to_contain_text('林导演')
    expect(chooser).to_contain_text('2010-09-02')
    assert page.evaluate("calls.filter(c => c[0].endsWith('/identity/details')).length") == 1
    page.evaluate('window.firstPreview()')
    expect(target).not_to_contain_text('剧集 / a.mkv')
    expect(target).to_contain_text('附件不参与正片预览')
    expect(target).to_contain_text('缺少上层目录')
    results['candidate_switch'] = 'Two same-title candidates; late first response discarded; unknown and sidecar distinct.'
    source.get_by_role('button', name='Season 2').click()
    source.get_by_role('button', name='Tides.mkv', exact=True).click()
    expect(target).to_contain_text('电影 / b.mkv')
    expect(target).not_to_contain_text('电影 / a.mkv')
    file_list = source.get_by_role('list', name='当前文件夹')
    before_tree = file_list.inner_text()
    expect(chooser.get_by_role('button', name='用原名搜索')).to_be_visible()
    source.get_by_role('button', name='查作品中文名').click()
    caption = source.locator('.source-caption')
    expect(caption).to_contain_text('潮汐示例')
    expect(caption).to_contain_text('AI 建议')
    assert file_list.inner_text() == before_tree
    assert source.get_by_role('button', name='查作品中文名').bounding_box()['y'] < caption.bounding_box()['y']
    expect(caption.locator('p').first).to_contain_text('潮汐示例')
    expect(caption.locator('p').nth(1)).to_have_text('Tides.mkv')
    expect(source).to_contain_text('Tides.mkv')
    assert page.evaluate("calls.at(-1)[1].file_refs") == ['b'*24]
    assert not any('Tides.mkv' in json.dumps(call, ensure_ascii=False) for call in page.evaluate('calls'))
    if args.out:
        page.get_by_role('dialog').screenshot(path=args.out/'desk-desktop.png')
    left, right = source.bounding_box(), target.bounding_box()
    assert left['x'] + left['width'] <= right['x'] + 1 and abs(left['y']-right['y']) < 2
    results['source_target'] = 'Source folder drill-down and original ref align two equal basenames; translation retained original.'
    page.set_viewport_size({'width':390,'height':844})
    left, right = source.bounding_box(), target.bounding_box()
    assert left['y']+left['height'] <= right['y'] + 1
    assert page.get_by_role('dialog').evaluate('el => el.scrollWidth <= el.clientWidth+1')
    results['layout'] = 'Desktop two columns, mobile stacked, no dialog horizontal overflow.'
    if args.out:
        page.screenshot(path=args.out/'desk-mobile.png')
    page.set_viewport_size({'width':1200,'height':840})
    source.get_by_role('button', name='Tides', exact=True).click()
    source.get_by_role('button', name='查作品中文名').click()
    expect(source.locator('.translated-title')).to_contain_text('潮汐根名')
    expect(source.locator('.translated-title')).to_contain_text('TMDB')
    assert page.evaluate('calls.at(-1)[1].file_refs') == []
    assert page.evaluate('calls.at(-1)[1].include_title') is True
    source, target = open_case('?multi&off')
    page.get_by_role('combobox').select_option('themoviedb:83:movie')
    expect(target).to_contain_text('选好属于这部作品的文件')
    page.get_by_text('选择属于这部作品的文件', exact=False).click()
    source.get_by_role('button', name='Tides · 2 项').click()
    expect(target).to_contain_text('电影 / b.mkv')
    assert page.evaluate("calls.at(-1)[1].file_refs") == ['a'*24,'b'*24]
    source.get_by_role('button', name='查作品中文名').click()
    expect(source.locator('.translated-title')).to_contain_text('潮汐根名')
    expect(source.locator('.translated-title')).to_contain_text('TMDB')
    expect(source).not_to_contain_text('AI 建议')
    expect(source.get_by_role('button', name='用原名搜索')).to_have_count(0)
    page.get_by_role('region', name='候选作品', exact=True).get_by_role('button', name='用原名搜索').click()
    expect(page.get_by_role('searchbox', name='作品名称或关键词')).to_have_value('Tides')
    expect(source).not_to_contain_text('潮汐根名')
    expect(source.get_by_role('button', name='查作品中文名')).to_be_enabled()
    assert page.evaluate("calls.find(c=>c[0].endsWith('/identity/search'))[1].query") == 'Tides'
    expect(page.get_by_role('combobox')).to_have_value('')
    expect(target).not_to_contain_text('电影 / b.mkv')
    assert page.evaluate("calls.filter(c=>c[0].endsWith('/identity/confirm') || c[0].includes('/repair/')).length") == 0
    results['explicit_scope_and_search'] = 'Mixed titles preview only chosen refs; database lookup with AI off; manual original-title search clears old preview and credits. No confirm/repair.'
    source, _ = open_case('?retry')
    source.get_by_role('button', name='查作品中文名').click()
    expect(source).to_contain_text('还没找到中文名')
    source.get_by_role('button', name='查作品中文名').click()
    expect(source.locator('.translated-title')).to_contain_text('潮汐根名')
    source, _ = open_case('?late')
    source.get_by_role('button', name='查作品中文名').click()
    page.wait_for_function('typeof window.firstNameRequest === "function"')
    page.get_by_role('searchbox',name='作品名称或关键词').fill('新名字')
    page.get_by_role('button',name='查数据库').click()
    expect(page.get_by_role('option',name='新候选名',exact=False)).to_be_attached()
    page.evaluate('window.firstNameRequest()')
    page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    expect(source).not_to_contain_text('潮汐根名')
    expect(source.get_by_role('button', name='查作品中文名')).to_be_enabled()
    results['name_lookup_retry'] = 'Unknown result can retry; a late lookup against older candidates cannot restore old names.'
    source, target = open_case('?season')
    page.get_by_role('combobox').select_option('themoviedb:71:tv')
    expect(target.locator('.targets li')).to_have_count(8)
    names = [f'Tides.S01E{n:02d}.mkv' for n in range(1,9)]
    assert source.locator('.entry-text').all_text_contents() == names
    assert target.locator('.targets .from').all_text_contents() == names
    assert target.locator('.targets strong').all_text_contents() == [f'默认媒体库 / 剧集 / {n}.mkv' for n in range(1,9)]
    source.get_by_role('button', name='Tides.S01E03.mkv', exact=True).click()
    expect(target.locator('.targets li')).to_have_count(1)
    expect(target.locator('.targets strong')).to_have_text('默认媒体库 / 剧集 / 3.mkv')
    results['natural_episode_order'] = 'Eight shuffled episodes align with source order, keeping each target joined by ref; focus narrows to the correct episode.'
    source, _ = open_case('?missingyear')
    source.get_by_role('button', name='查作品中文名').click()
    expect(source).to_contain_text('缺少年份')
    expect(source.get_by_role('button', name='查作品中文名')).to_be_enabled()
    source.get_by_role('button', name='查作品中文名').click()
    expect(source.locator('.translated-title')).to_contain_text('潮汐根名')
    expect(source).not_to_contain_text('缺少年份')
    results['missing_year_retry'] = 'Incomplete catalog year is explained and retry remains enabled; successful second lookup clears the earlier message.'
    for state in ('confirmed', 'verified', 'empty', 'incomplete'):
        source, target = open_case('?' + state)
        chooser = page.get_by_role('region', name='候选作品', exact=True)
        expect(chooser.get_by_role('heading', name='选择候选作品')).to_be_visible()
        expect(chooser.get_by_role('searchbox')).to_be_visible()
        expect(chooser.get_by_role('combobox')).to_be_visible()
        expect(source).to_be_visible()
        expect(target).to_be_visible()
        expect(page.get_by_role('region', name='作品与文件', exact=True)).to_be_visible()
        assert not page.get_by_text('查看检查记录', exact=True).evaluate('e => e.parentElement.open')
        if state in ('confirmed', 'verified'):
            expect(chooser).to_contain_text('当前已采用')
            expect(page.get_by_role('button', name='查看可修复的文件')).to_be_visible()
            expect(chooser.get_by_role('combobox')).to_have_value('themoviedb:83:movie')
            chooser.get_by_role('combobox').select_option('themoviedb:71:tv')
            expect(page.get_by_role('button', name='保存所选身份')).to_be_visible()
        elif state == 'empty':
            expect(chooser.get_by_role('combobox')).to_be_disabled()
            chooser.get_by_role('button', name='用原名搜索').click()
            expect(chooser.get_by_role('option', name='新候选名', exact=False)).to_be_attached()
            assert not page.evaluate("calls.some(c => c[0].endsWith('/translate'))")
        else:
            chooser.get_by_role('combobox').select_option('themoviedb:83:movie')
            expect(target).to_contain_text('文件清单还没读全')
            expect(page.get_by_role('button', name='保存所选身份')).to_be_disabled()
        assert not page.evaluate("calls.some(c => c[0].endsWith('/identity/confirm') || c[0].includes('/repair/'))")
    results['review_states'] = 'Confirmed, verified, empty and incomplete objects keep the same regions and restrict actions to the current state.'
    assert not errors and not external, (errors, external)
    browser.close()
if args.out:
    (args.out/'desk-checks.json').write_text(json.dumps({'scope':'synthetic host API, actual compiled federation page','checks':results,'runtime_errors':errors,'external_requests':external}, ensure_ascii=False, indent=2)+'\n', 'utf-8')
if args.receipt:
    args.receipt.parent.mkdir(parents=True, exist_ok=True)
    args.receipt.write_text(json.dumps({'scope':'synthetic host API, actual compiled federation page','checks':results,'runtime_errors':errors,'external_requests':external}, ensure_ascii=False, indent=2)+'\n', 'utf-8')
print(json.dumps(results, ensure_ascii=False))
