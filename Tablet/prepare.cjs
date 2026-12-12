(function prepare(){
 const fs=require('node:fs'),path=require('node:path');
 const root=path.dirname(__dirname), read=f=>fs.readFileSync(path.join(root,f),'utf8');
 let app=read('app.js');
 const one=(a,b)=>{if(!app.includes(a))throw Error('No coincide '+a);app=app.replace(a,b)};
 one("const $=id=>document.getElementById(id);","const $=id=>document.getElementById(id); document.body.dataset.tablet='true';");
 one('Todo queda en este navegador.','Todo queda en Veyra, en esta tablet.');
 one("function choose(key,record=''){","function choose(key,record=''){ delete document.body.dataset.tabletList;");
 one("['characters','timeline','threads','ideas','relationships','plans'].includes(screen)?' narrative-workspace':'');","['characters','timeline','threads','ideas','relationships','plans'].includes(screen)?' narrative-workspace':'')+(screen==='chapters'?' tablet-writing':'');");
 one("navItems(tablet?Object.keys(titles):workspaceGroups[groupFor(screen)])","navItems(tablet?Object.keys(titles):workspaceGroups[groupFor(screen)])+(screen==='chapters'?'<button class=\"quiet tablet-chapters\" data-action=\"tablet-chapters\" aria-expanded=\"'+String(document.body.hasAttribute('data-tablet-list'))+'\">Capítulos</button>':'')");
 // The first chapter can always be reached even without an existing selection.
 one("if(action==='settings')return openSettings();","if(action==='tablet-chapters'){const shown=document.body.toggleAttribute('data-tablet-list');b.setAttribute('aria-expanded',shown);return;}\n if(action==='settings')return openSettings();");
 one("const x=fromPointer?fromPointer.clientX+9:bounds.left+12;\n  const y=fromPointer?fromPointer.clientY+12:bounds.top+8;","const vv=window.visualViewport, mobile=matchMedia('(pointer:coarse)').matches;\n  const x=mobile?Math.max(8,w-bw-10):fromPointer?fromPointer.clientX+9:bounds.left+12;\n  const y=mobile?Math.max(8,Math.min(h,(vv?.height??h)+(vv?.offsetTop??0))-bh-14):fromPointer?fromPointer.clientY+12:bounds.top+8;");
 one("const top=y+bh+8>h&&fromPointer?","const top=!mobile&&y+bh+8>h&&fromPointer?");
 one("document.addEventListener('pointercancel',()=>{heldSelection=false;hideSelectionTools()});","document.addEventListener('pointercancel',()=>{heldSelection=false;hideSelectionTools();if(matchMedia('(pointer:coarse)').matches)requestAnimationFrame(()=>openSelectionTools($('manuscript')))});\n document.addEventListener('selectionchange',()=>{if(!matchMedia('(pointer:coarse)').matches)return;const w=$('manuscript'),s=window.getSelection();if(s?.anchorNode&&w?.contains(s.anchorNode))openSelectionTools(w);});");
 one("window.addEventListener('resize',()=>{hideSelectionTools();chapterFind.place();});","window.addEventListener('resize',()=>{hideSelectionTools();chapterFind.place();});\n window.visualViewport?.addEventListener('resize',()=>{chapterFind.place();const w=$('manuscript');if(document.activeElement===w&&matchMedia('(pointer:coarse)').matches){selectionForMenu=null;openSelectionTools(w)}});");
 one("try{window.print()}catch","try{if(window.VeyraAndroid)requestAnimationFrame(()=>requestAnimationFrame(()=>window.VeyraAndroid.print(p.name||'Manuscrito',pageSize)));else window.print()}catch");
 one("function saveOrExport(file,data,type){","function saveOrExport(file,data,type){\n if(window.VeyraAndroid){window.VeyraAndroid.save(file,data,type);return;}");
 one("Taller de escritura · v0.6.34","Taller de escritura · Tablet 0.6.34");
 one('render();\n})();','render(); if(window.VeyraAndroid && typeof window.VeyraAndroid.started===\x22function\x22)window.VeyraAndroid.started();\n})();');
 const html=read('index.template.html').replace('<!--CSS-->',()=>read('style.css')+'\n'+fs.readFileSync(path.join(__dirname,'tablet.css'),'utf8')).replace('<!--JS-->',()=>['core.js','formatting.js','rich-editor.js','chapter-find.js','narrative.js','workbench.js','relationships-map.js'].map(read).concat(app).join('\n'));
 fs.mkdirSync(path.join(__dirname,'assets'),{recursive:true});
 fs.writeFileSync(path.join(__dirname,'assets','Veyra.html'),html);
})()