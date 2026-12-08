// Bundle the actual Vue page and fixture API as a standalone, offline review file.
import { readFile, writeFile } from 'node:fs/promises'
import { build } from '../../../plugins.v3/mediagovernor/node_modules/vite/dist/node/index.js'
import config from './ui-harness.config.mjs'
const html = await readFile(new URL('./ui-harness.html', import.meta.url), 'utf8')
const block = /<script type="module">([\s\S]+?)<\/script>/
const bundles = await build({...config, configFile:false, define:{'process.env.NODE_ENV':'"production"'}, plugins:[...config.plugins, {
  name:'review-demo',resolveId:id=>id.endsWith('fixture-entry')?'\0fixture-entry':null,
  load:id=>id==='\0fixture-entry'?html.match(block)[1]:null
}], build:{write:false,lib:{entry:'fixture-entry',fileName:'review-demo',name:'ReviewDemo',formats:['iife']}}})
const {output} = [].concat(bundles)[0]
const css=output.filter(f=>f.type==='asset' && f.fileName.endsWith('.css')).map(f=>f.source).join('\n')
const js=output.find(f=>f.type==='chunk').code.replace(/<\/script/gi,'<\\/script')
await writeFile(process.argv[2],html.replace('</head>',()=>`<style>${css}</style></head>`).replace(block,()=>`<script>${js}</script>`),'utf8')
