const fs=require('node:fs'),path=require('node:path');
const root=__dirname, read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.template.html').replace('<!--CSS-->',()=>read('style.css')).replace('<!--JS-->',()=>['core.js','formatting.js','rich-editor.js','chapter-find.js','narrative.js','workbench.js','relationships-map.js','app.js'].map(read).join('\n'));
fs.writeFileSync(path.join(root,'Veyra.html'),html);
process.stdout.write('Veyra.html · '+Buffer.byteLength(html)+' bytes\n');
