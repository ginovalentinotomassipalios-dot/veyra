'use strict';
(() => {
const $=id=>document.getElementById(id);
const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 pen:'M4 20l4-1 11-11-3-3L5 16l-1 4zm10-13 3 3',book:'M3 5c3-1 6 0 9 2 3-2 6-3 9-2v13c-3-1-6 0-9 2-3-2-6-3-9-2zM12 7v13',
 persons:'M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1m9-10a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm4-3a3 3 0 0 1 0 6m0 3a4 4 0 0 1 3 4',
 world:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c4 4 4 14 0 18m0-18c-4 4-4 14 0 18',
 clock:'M12 8v5l3 2m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',relation:'M10 8l2-2a4 4 0 0 1 6 6l-2 2m-2 2-2 2a4 4 0 0 1-6-6l2-2m1 5 6-6',
 spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',search:'M16 11a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-1 4 5 5',
 disk:'M4 3h13l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm3 0v6h9V3M7 21v-8h10v8',
 focus:'M9 4H4v5m11-5h5v5m-5 11h5v-5M9 20H4v-5',moon:'M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11Z',
 undo:'M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10h-3',redo:'m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3',
 cog:'M10 3h4l.65 2.2 1.6.95 2.24-.52 2 3.46-1.58 1.7v1.92l1.58 1.7-2 3.46-2.24-.52-1.6.95L14 21h-4l-.65-2.2-1.6-.95-2.24.52-2-3.46 1.58-1.7v-1.92L3.51 9.6l2-3.46 2.24.52 1.6-.95L10 3Zm5 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 fragment:'M13 5h6v6m0-6-8 8m4 0v6H5V9h6',trash:'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
 plus:'M12 5v14M5 12h14',down:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',chevron:'m9 6 6 6-6 6'
};
const ico=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
const mark="<svg class=\"veyra-mark\" viewBox=\"0 0 26 26\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"currentColor\" stroke=\"none\" d=\"M1.3 2.5C6.8 4 10.8 7.8 11.2 14.6 6.8 12.6 3.9 8.4 1.3 2.5Z\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M25 2.2C18.3 4.1 13.9 7.5 11.6 13.4 10.5 16.2 10 20.4 9.1 25 12.2 20.9 14.6 18.6 17.5 16.1 21.8 12.2 23.5 7.9 25 2.2Z\"/></svg>";
let state=V.fresh(),raw=null,blocked=false,problem='',timer,toastTimer,dirty=false,lastSaved=null;
try{raw=localStorage.getItem(V.KEY);if(raw!==null)state=V.parse(raw)}catch{blocked=true;problem='No pude leer el guardado previo. No lo voy a sobrescribir.'}
let projectId=state.projects[0]?.id??'', screen='chapters',selected='',focus=false,theme='night',searchText='', modalDone=null;
const themes={night:'Noche violeta',paper:'Papel lila',forest:'Bosque',midnight:'Medianoche',parchment:'Pergamino',forestLight:'Bosque claro',midnightLight:'Medianoche clara'};
const sheetModes={theme:'Según el tema',light:'Clara',muted:'Tenue',dark:'Oscura'};
let sheetMode='theme',font='georgia',dash=true,caps=true,quotes=true;
try{
 const storedTheme=localStorage.getItem('veyra.theme');const previousTheme=storedTheme==='lavender'?'paper':storedTheme==='ivory'?'parchment':storedTheme;if(Object.hasOwn(themes,previousTheme||''))theme=previousTheme;
 const savedSheet=localStorage.getItem('veyra.sheetMode');if(Object.hasOwn(sheetModes,savedSheet??''))sheetMode=savedSheet;
 const savedFont=localStorage.getItem('veyra.font');
 if(Object.hasOwn(V.fonts,savedFont??''))font=savedFont;
 dash=localStorage.getItem('veyra.doubleHyphen')!=='off';
 caps=localStorage.getItem('veyra.autoCaps')!=='off';
 quotes=localStorage.getItem('veyra.guillemets')!=='off';
}catch{}
const pageSizes={a5:{label:'A5',w:148,h:210,preview:740},a4:{label:'A4',w:210,h:297,preview:900},letter:{label:'Carta',w:215.9,h:279.4,preview:925}};
const pageMargins={compact:{label:'Ajustados',top:13,bottom:15,inner:14,outer:11},book:{label:'Libro',top:18,bottom:20,inner:20,outer:15},wide:{label:'Amplios',top:23,bottom:25,inner:25,outer:21}};
let pageSize='a5',pageMargin='book';
try{
 const saved=JSON.parse(localStorage.getItem('veyra.page-format')||'{}');
 if(Object.hasOwn(pageSizes,saved?.size))pageSize=saved.size;
 if(Object.hasOwn(pageMargins,saved?.margin))pageMargin=saved.margin;
}catch{}
function pageFormatControls(){
 const select=(key,label,entries,active)=>'<label>'+label+'<select data-page-format="'+key+'">'+Object.entries(entries).map(([id,v])=>'<option value="'+id+'"'+(active===id?' selected':'')+'>'+v.label+'</option>').join('')+'</select></label>';
 const m=pageMargins[pageMargin];
 return '<fieldset class="page-format-controls"><legend>Hoja y PDF</legend>'+select('size','Tamaño de hoja',pageSizes,pageSize)+select('margin','Márgenes',pageMargins,pageMargin)
  +'<p class="hint">Arriba '+m.top+' · abajo '+m.bottom+' · interior '+m.inner+' · exterior '+m.outer+' mm. Se aplican al PDF.</p></fieldset>';
}
function applyPageFormat(){
 const s=pageSizes[pageSize],m=pageMargins[pageMargin],styles=document.body.style;if(!styles)return;
 styles.setProperty('--page-preview-width',s.preview+'px');
 styles.setProperty('--page-preview-top',(m.top/18)+'');
 styles.setProperty('--page-preview-bottom',(m.bottom/20)+'');
 styles.setProperty('--page-preview-inset',((m.inner+m.outer)/35)+'');
}
function patchPrintPage(paper){
 const s=pageSizes[pageSize],m=pageMargins[pageMargin],rules=document.createElement('style');
 paper.dataset.pageSize=pageSize;
 rules.textContent='@media print{@page veyra-manuscript{size:'+s.w+'mm '+s.h+'mm;margin:'+m.top+'mm '+m.outer+'mm '+m.bottom+'mm '+m.inner+'mm}'
  +'@page veyra-manuscript:left{margin-left:'+m.outer+'mm;margin-right:'+m.inner+'mm}'
  +'@page veyra-manuscript:right{margin-left:'+m.inner+'mm;margin-right:'+m.outer+'mm}}';
 document.head.append(rules);
 return ()=>{rules.remove();delete paper.dataset.pageSize;};
}
document.addEventListener('change',e=>{
 const k=e.target.dataset?.pageFormat,v=e.target.value;if(!k)return;
 if(k==='size'&&Object.hasOwn(pageSizes,v))pageSize=v;
 else if(k==='margin'&&Object.hasOwn(pageMargins,v))pageMargin=v;
 else return;
 try{localStorage.setItem('veyra.page-format',JSON.stringify({size:pageSize,margin:pageMargin}));}catch{}
 applyPageFormat();
 const current=e.target.closest('.page-format-controls'),m=pageMargins[pageMargin];
 if(current)current.querySelector('.hint').textContent='Arriba '+m.top+' · abajo '+m.bottom+' · interior '+m.inner+' · exterior '+m.outer+' mm. Se aplican al PDF.';
});
const project=()=>state.projects.find(x=>x.id===projectId);
const selectedItem=()=>project()?.[screen]?.find(x=>x.id===selected);
const titles={chapters:'Manuscrito',...Object.fromEntries(Object.entries(V.SHELVES).map(([k,x])=>[k,x.label])),ideas:'Ideas e inspiración',threads:'Presagios y cabos',plans:'Próximos capítulos'};
const glyphs={chapters:'book',...Object.fromEntries(Object.entries(V.SHELVES).map(([k,x])=>[k,x.icon])),threads:'spark'};
function tell(text){const b=$('toast');b.textContent=text;b.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.hidden=true,3800)}
function saveNow(){
 clearTimeout(timer);timer=undefined;
 if(blocked){paintSave();return false}
 try{
   raw=V.persist(localStorage,raw,state);dirty=false;lastSaved=new Date();problem='';paintSave();return true;
 }catch(e){
   dirty=true;
   problem=e.message?.includes('otra pestaña')?e.message:'No se pudo guardar en este navegador. Descargá un respaldo antes de cerrar.';
   paintSave();return false;
 }
}
function schedule(){dirty=true;clearTimeout(timer);timer=setTimeout(saveNow,260);paintSave(true)}
function paintSave(wait=false){
 const el=$('save');if(!el)return;
 el.textContent=problem?problem:wait?'Guardando cambios…':lastSaved?'Guardado automáticamente · '+lastSaved.toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'}):'Guardado automático activo';
 el.classList.toggle('error',Boolean(problem));
}
window.addEventListener('pagehide',()=>{if(dirty)saveNow()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty)saveNow()});
window.addEventListener('beforeunload',e=>{if(dirty&&!saveNow()){e.preventDefault();e.returnValue=''}});
window.addEventListener('storage',e=>{if(e.key===V.KEY&&e.newValue!==raw){problem='El guardado cambió en otra pestaña. Resguardá tus cambios antes de recargar.';paintSave()}});
function addProject(name){
 if(state.projects.length>=24)return tell('Esta versión admite hasta 24 novelas.');
 const p=V.nw(name);
 state.projects.push(p);projectId=p.id;screen='chapters';selected=p.chapters[0].id;saveNow();render();
}
function dialog(title,body,ok,fn){
 if($('modal').open)$('modal').close();
 $('modal').classList?.remove?.('n-index-dialog');
 $('modalTitle').textContent=title;$('modalBody').innerHTML=body;$('modalOk').textContent=ok;$('modalOk').disabled=false;
 modalDone=fn;$('modal').showModal();$('modalBody').querySelector('input,textarea')?.focus();
}
function editName(title,start,fn){
 dialog(title,'<label>Nombre<input name="name" maxlength="160" required value="'+html(start)+'"></label>','Guardar',form=>{const v=form.get('name')?.trim();if(!v)throw Error('Escribí un nombre.');fn(v)});
}
$('modalCancel').onclick=()=>$('modal').close();
$('dialogForm').onsubmit=e=>{
 e.preventDefault();
 try{modalDone?.(new FormData(e.currentTarget));$('modal').close()}catch(error){tell(error.message)}
};
function choose(key,record=''){
 const old=selected,pid=projectId;if(screen==='chapters'&&old)remembered.set(pid+'|chapter',old);
 if(workspaceGroups[groupFor(key)]?.includes(key))remembered.set(pid+'|'+groupFor(key),key);
 screen=key;selected=record||(key==='chapters'?remembered.get(pid+'|chapter'):'')||project()?.[key]?.[0]?.id||'';focus=false;render();
}
const btn=(action,label,icon='',cls='',id='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+html(id)+'">'+(icon?ico(icon):'')+html(label)+'</button>';
const field=(label,name,value,long=false,max=30000)=>'<label>'+html(label)+(long?'<textarea data-field="'+name+'" maxlength="'+max+'" rows="4">'+html(value)+'</textarea>':'<input data-field="'+name+'" maxlength="'+max+'" value="'+html(value)+'">')+'</label>';
const menu=(name,label,value,opts)=>'<label>'+html(label)+'<select data-field="'+name+'">'+opts.map(s=>'<option'+(s===value?' selected':'')+'>'+html(s)+'</option>').join('')+'</select></label>';
function commitNarrative(p,patch){
  const previous=Object.entries(patch).map(([key])=>[key,Object.hasOwn(p,key),p[key]]);
  const before=dirty;Object.assign(p,patch);dirty=true;
  if(saveNow())return;
  for(const [key,present,value] of previous){if(present)p[key]=value;else delete p[key]}
  dirty=before;throw Error(problem||'No se pudo guardar el registro.');
 }
 const narrative=VeyraNarrative.create({ico,html,BLAH:btn,dialog,project,selected:selectedItem,render,choose,tell,commit:commitNarrative,$});
 const workbench=VeyraWorkbench.create({html,btn,dialog,project,render,tell,commit:commitNarrative});
 const graph=VeyraGraph.create({html,btn,dialog,project,render,tell,commit:commitNarrative});
 $('modal')?.addEventListener?.('close',()=>narrative.restoreEditor());
 let selectionForMenu=null, heldSelection=false, ignoredSelection=null;
 function hideSelectionTools(ignore=false){
  if(ignore&&selectionForMenu)ignoredSelection=selectionForMenu;
  selectionForMenu=null;const bar=$('selectionTools');if(bar)bar.hidden=true;
 }
 function openSelectionTools(t,fromPointer=null){
  const bar=$('selectionTools');if(!bar||!t||t.id!=='manuscript'||heldSelection||$('modal')?.open)return;
  if(t!==$('manuscript'))return;
  const a=t.selectionStart,b=t.selectionEnd,quote=t.value.slice(a,b);
  if(a===b||!quote.trim()){ignoredSelection=null;hideSelectionTools();return}
  if(ignoredSelection?.t===t&&ignoredSelection.a===a&&ignoredSelection.b===b&&ignoredSelection.quote===quote)return;
  ignoredSelection=null;
  if(!fromPointer&&selectionForMenu?.t===t&&selectionForMenu.a===a&&selectionForMenu.b===b&&selectionForMenu.quote===quote)return;
  selectionForMenu={t,a,b,quote,dir:t.selectionDirection};
  const bounds=t.getBoundingClientRect(),w=document.documentElement.clientWidth,h=document.documentElement.clientHeight;
  bar.hidden=false;
  const bw=bar.offsetWidth,bh=bar.offsetHeight;
  const x=fromPointer?fromPointer.clientX+9:bounds.left+12;
  const y=fromPointer?fromPointer.clientY+12:bounds.top+8;
  const top=y+bh+8>h&&fromPointer?fromPointer.clientY-bh-10:y;
  bar.style.left=Math.max(8,Math.min(x,w-bw-8))+'px';bar.style.top=Math.max(8,Math.min(top,h-bh-8))+'px';
 }
 document.addEventListener('pointerup',e=>{
  if(!heldSelection)return;heldSelection=false;
  const t=$('manuscript');if(document.activeElement===t)openSelectionTools(t,e);
 });
 document.addEventListener('pointercancel',()=>{heldSelection=false;hideSelectionTools()});
 document.addEventListener('mousedown',e=>{if(e.target.closest?.('#selectionTools,#textFormatToggle,[data-action="format"],[data-action="insert-angle"],[data-action="n-cite"],[data-action="n-cite-card"]'))e.preventDefault()});
 document.addEventListener('select',e=>openSelectionTools(e.target),true);
 document.addEventListener('keyup',e=>{if(e.key!=='Escape'&&e.target?.id==='manuscript')openSelectionTools(e.target)});
 document.addEventListener('scroll',e=>{if(!heldSelection&&(!e.target.closest?.('#selectionTools')))hideSelectionTools()},true);
 window.addEventListener('resize',()=>{hideSelectionTools();chapterFind.place();});

const workspaceGroups={write:['chapters'],history:['characters','timeline','relationships','world'],plan:['ideas','threads','plans']};
const workspaceNames={write:'Escribir',history:'Historia',plan:'Planear'};
const groupFor=k=>Object.keys(workspaceGroups).find(g=>workspaceGroups[g].includes(k))||'history';
const remembered=new Map(), quickPeople=new Map();
let quickMode='people';
function workspaceNav(){
 return '<nav class="workspace-switch" aria-label="Áreas de Veyra">'+Object.entries(workspaceNames).map(([k,label])=>
  '<button type="button" data-action="workspace" data-id="'+k+'"'+(groupFor(screen)===k?' aria-current="page"':'')+'>'+label+'</button>').join('')+'</nav>';
}
function quickPanel(){
 return '<aside class="quick-pane" id="quickPane" aria-label="Consulta rápida" hidden><header><h2>Consulta rápida</h2><button type="button" data-action="quick-close" aria-label="Cerrar consulta rápida">×</button></header><div id="quickBody"></div></aside>';
}
function paintQuick(p){
 const out=$('quickBody');if(!out||!p)return;
 const upto=Math.max(1,p.chapters.findIndex(c=>c.id===selected)+1);
 const label=id=>p.chapters.find(c=>c.id===id)?.title||'Sin capítulo';
 const quickTabs='<div class="quick-tabs" role="group" aria-label="Tipo de consulta">'+[['people','Personajes'],['timeline','Cronología']].map(([k,v])=>
  '<button type="button" class="quiet" data-action="quick-mode" data-id="'+k+'" aria-pressed="'+(quickMode===k)+'">'+v+'</button>').join('')+'</div>';
 const row=event=>'<article class="quick-record"><strong>'+html(event.title)+'</strong><small>'+html(label(event.event?.chapterId))+'</small></article>';
 if(quickMode==='timeline'){
  const order=new Map(p.chapters.map((c,i)=>[c.id,i]));
  const events=p.timeline.map((x,i)=>[x,i]).filter(([e])=>order.has(e.event?.chapterId)&&order.get(e.event.chapterId)<upto)
   .sort(([a,i],[b,j])=>order.get(b.event.chapterId)-order.get(a.event.chapterId)||(b.event.start||0)-(a.event.start||0)||j-i).slice(0,5);
  out.innerHTML=quickTabs+(events.length?events.map(([e])=>row(e)).join(''):'<p class="hint">Todavía no hay hechos registrados hasta este capítulo.</p>')
   +btn('screen','Ver cronología completa','clock','quiet','timeline');return;
 }
 const c=p.characters.find(x=>x.id===quickPeople.get(p.id))||p.characters[0];
 if(!c){out.innerHTML=quickTabs+'<p class="hint">Cuando agregues un personaje, podés consultar su última aparición acá.</p>'+btn('screen','Ir a Personajes','persons','quiet','characters');return;}
 const m=VeyraWorkbench.snapshot(p,c.id,upto);
 const event=m.appearance||m.mention;
 out.innerHTML=quickTabs+'<label>Personaje<select id="quickPerson">'+p.characters.map(x=>'<option value="'+html(x.id)+'"'+(x.id===c.id?' selected':'')+'>'+html(x.title)+'</option>').join('')+'</select></label>'
  +'<section class="quick-card"><h3>¿Dónde lo dejé?</h3><p class="hint">Hasta '+html(p.chapters[upto-1]?.title||'este capítulo')+'</p>'
  +(event?'<p class="hint">'+(m.appearance?'Última aparición':'Última mención')+'</p>'+row(event):'<p class="hint">No hay apariciones ni menciones registradas.</p>')
  +(event?.event?.quote?btn('n-jump','Ir a la cita','','quiet',event.id):'')+'</section>'+btn('screen','Ver cronología','clock','quiet','timeline');
}
function placeQuick(){
 const panel=$('quickPane');if(!panel||panel.hidden)return;
 const top=$('top').getBoundingClientRect().bottom;
 panel.style.setProperty('--quick-top',(top+6)+'px');
}
function toggleQuick(open,restore=false){
 const panel=$('quickPane'),trigger=$('quickToggle');if(!panel||!trigger)return;
 panel.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
 if(open){toggleFocusChapter(false);paintQuick(project());placeQuick();}
 else if(restore){trigger.focus({preventScroll:true});}
}

function chapterBadge(){
 const p=project();
 const index=screen==='chapters'?p?.chapters.findIndex(c=>c.id===selected)??-1:-1;
 return index<0?'':String(index+1).padStart(2,'0');
}
function top(){
 const active=project();
 const projects=state.projects.map(p=>'<button type="button" class="head-menu-item'+(p.id===projectId?' current':'')+'" data-action="pick-project" data-id="'+html(p.id)+'"'+(p.id===projectId?' aria-current="true"':'')+'><span>'+html(p.name)+'</span>'+(p.id===projectId?'<span aria-hidden="true">✓</span>':'')+'</button>').join('');
 $('top').innerHTML='<button type="button" class="brand home-brand" data-action="home" aria-label="Inicio: mis novelas" title="Inicio: mis novelas">'+mark+'<span class="brand-word"><b>Veyra</b><span>Taller de escritura · v0.6.35</span></span></button>'
 +'<details class="head-menu head-project"><summary title="'+html(active?.name||'Novelas')+'"><span>'+html(screen==='home'?'Mis novelas':active?.name||'Novelas')+'</span>'+ico('chevron')+'</summary><div class="head-popover" aria-label="Novelas">'
 +(projects?'<div class="head-project-list">'+projects+'</div>':'')
 +btn('home','Inicio · Mis novelas','book','head-menu-item')+(active&&screen!=='home'?btn('rename','Renombrar novela','pen','head-menu-item'):'')+btn('new-project','Nueva novela','plus','head-menu-item')+'</div></details>'
 +(active&&screen!=='home'&&!Boolean(document.body.dataset.tablet)?workspaceNav():'')
 +'<div class="header-end">'+(chapterBadge()&&!Boolean(document.body.dataset.tablet)?'<button type="button" id="quickToggle" class="quick-toggle quiet" data-action="quick-toggle" aria-expanded="false" aria-controls="quickPane">Consulta rápida'+ico('chevron')+'</button>':'')+(chapterBadge()?'<button type="button" id="focusChapterToggle" class="focus-chapter-toggle quiet" data-action="focus-chapter" aria-expanded="false" aria-controls="chapterSettings">Capítulo '+chapterBadge()+ico('chevron')+'</button>':'')
 +(document.body.dataset.tablet?'<details class="head-menu head-actions"><summary aria-label="Más opciones" title="Más opciones"><span aria-hidden="true">⋯</span></summary><div class="head-popover" aria-label="Más opciones">'
 +btn('export','Exportar','down','head-menu-item')+btn('settings','Ajustes','','head-menu-item')+'</div></details>'
  :(!chapterBadge()?footerIcon('export','Exportar o importar','down'): '')+footerIcon('settings','Ajustes','cog'))+'</div>';
}
let readPreview=false;
const chapterFind=VeyraFind.create({$,tell,exitPreview:()=>{if(readPreview){readPreview=false;updateReadingPreview();}},
 leaveFocus:()=>{if(Boolean(document.body.dataset.tablet)){if(focus)setFocus(false,true);}else toggleFocusChapter(false);},
 allow:change=>{const chapter=selectedItem();if(!chapter||blocked)throw Error('No se puede editar este capítulo.');
   const old=chapter.text,styles=chapter.styles;
   try{chapter.text=change.text;chapter.styles=change.styles;if(JSON.stringify(state).length>V.LIMIT)throw Error('El reemplazo superaría el tamaño del archivo de Veyra.');}
   finally{chapter.text=old;chapter.styles=styles;}
 }});
 const findKey=()=>projectId+'|'+selected;
 function openIndex(p){
  const rows=p.chapters.map((x,i)=>'<li><button type="button" class="n-index-title" data-action="index-open-chapter" data-id="'+html(x.id)+'" title="'+html(x.title||'Sin título')+'"><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+html(x.title||'Sin título')+'</strong></button><p>'+html(x.summary||'Sin resumen')+'</p></li>').join('');
  dialog('Índice del manuscrito ('+p.chapters.length+')',rows?'<ol class="n-index-list">'+rows+'</ol>':'<p class="hint">Todavía no hay capítulos.</p>','Cerrar',()=>{});
  $('modal').classList.add('n-index-dialog');
 }
 function openSettings(){
  const pick=(name,label,values,current)=>'<label>'+html(label)+'<select name="'+name+'">'+Object.entries(values).map(([k,v])=>'<option value="'+html(k)+'"'+(k===current?' selected':'')+'>'+html(v)+'</option>').join('')+'</select></label>';
  const check=(key,label,val)=>'<label class="dash-option"><input type="checkbox" name="'+key+'"'+(val?' checked':'')+'> '+html(label)+'</label>';
  dialog('Ajustes',pick('theme','Tema visual',themes,theme)+pick('sheetMode','Hoja',sheetModes,sheetMode)+pick('font','Tipografía del manuscrito',V.fonts,font)
   +'<h3>Atajos de escritura</h3>'+check('dash','Dos guiones insertan la raya',dash)+check('caps','Mayúsculas automáticas',caps)+check('quotes','Dos signos angulares insertan comillas',quotes)
   +'<p class="hint">Ctrl+N o Ctrl+B: negrita · Ctrl+I o Ctrl+K: cursiva · Alt+coma y Alt+punto: comillas angulares. ´´: deshacer · ++: rehacer.</p>','Guardar ajustes',form=>{
    const chosenTheme=form.get('theme'),chosenFont=form.get('font'),chosenSheet=form.get('sheetMode');
    if(Object.hasOwn(sheetModes,chosenSheet))sheetMode=chosenSheet;
    if(Object.hasOwn(themes,chosenTheme))theme=chosenTheme;if(Object.hasOwn(V.fonts,chosenFont))font=chosenFont;
    dash=form.has('dash');caps=form.has('caps');quotes=form.has('quotes');
    try{for(const [k,v] of Object.entries({'veyra.theme':theme,'veyra.sheetMode':sheetMode,'veyra.font':font,'veyra.doubleHyphen':dash?'on':'off','veyra.autoCaps':caps?'on':'off','veyra.guillemets':quotes?'on':'off'}))localStorage.setItem(k,v)}catch{}
    render();tell('Ajustes guardados.');
   });
 }
 function updateReadingPreview(){
  const a=$('manuscript'),b=$('readingPreview'),button=$('togglePreview');if(!a||!b)return;
  const changed=a.hidden!==readPreview, prior=readPreview?a:b, next=readPreview?b:a;
  const y=prior.scrollTop,x=prior.scrollLeft;
  a.hidden=readPreview;b.hidden=!readPreview;if(button){button.setAttribute('aria-pressed',String(readPreview));const label=readPreview?'Volver a editar':'Vista de lectura';button.title=label;button.setAttribute('aria-label',label);button.innerHTML=ico(readPreview?'pen':'book')}
  if(readPreview)b.innerHTML=(a.value?VeyraRich.proseHtml(a.value,selectedItem()?.styles):"")||'<p class="hint">Este capítulo todavía no tiene texto.</p>';
  if(changed){next.scrollTop=y;next.scrollLeft=x;}

 }
 function formatSelected(kind){
   const t=$('manuscript');if(!t||readPreview||!['bold','italic'].includes(kind))return;
   VeyraRich.format(t,kind);
 }
function listPane(p){
 const title=titles[screen],items=p[screen],details=screen==='chapters'?'Capítulos':'Entradas';
 return '<aside class="list-pane"><div class="section-caption"><span>'+details+'</span>'+btn('add','Nuevo','plus','add')+'</div>'+(screen==='chapters'?btn('index','Ver índice completo','','quiet'):'')+'<div class="entry-list">'+(items.length?items.map((x,i)=>'<button type="button" data-action="select" class="entry'+(x.id===selected?' current':'')+'" data-id="'+html(x.id)+'"'+(x.id===selected?' aria-current="true"':'')+'><span class="entry-num">'+String(i+1).padStart(2,'0')+'</span><span class="entry-info"><strong>'+html(x.title||'Sin título')+'</strong><small>'+html(screen==='chapters'?x.status+' · '+V.words(x.text)+' palabras':x.canon||x.tag||x.role||x.when||x.between||'Ficha')+'</small></span></button>').join(''):'<p class="hint">Todavía no hay entradas.</p>')+'</div><small class="list-footer">'+html(title)+' · '+items.length+'</small></aside>';
}
function blank(label,help,action,text,icon='book'){
 return '<section class="empty" id="work"><div class="big-glyph">'+ico(icon)+'</div><h1>'+html(label)+'</h1><p>'+html(help)+'</p>'+btn(action,text,'plus','primary')+'</section>';
}
const textViewOptions={
 line:{label:'Interlineado',default:'actual',values:{sencillo:'1,0 (sencillo)',word115:'1,15',compacto:'1,35',word150:'1,5',medio:'1,6',actual:'1,82',doble:'2,0 (doble)',word250:'2,5',triple:'3,0'}},
 indent:{label:'Sangría de primera línea',default:'ninguna',values:{ninguna:'0 cm (sin sangría)',suave:'0,5 cm',word075:'0,75 cm',libro:'1 cm',word125:'1,25 cm',word150:'1,5 cm',word200:'2 cm'}},
 align:{label:'Alineación',default:'left',values:{left:'Izquierda',center:'Centrada',right:'Derecha',justify:'Justificada'}},
 size:{label:'Tamaño de texto',default:'normal',values:{pt8:'8 pt',pt9:'9 pt',pt10:'10 pt',pequeno:'10,5 pt',pt11:'11 pt',normal:'11,5 pt',pt12:'12 pt',grande:'13,5 pt',pt14:'14 pt',muygrande:'15 pt',pt16:'16 pt',pt18:'18 pt',pt20:'20 pt',pt22:'22 pt',pt24:'24 pt',pt28:'28 pt',pt32:'32 pt',pt36:'36 pt',pt48:'48 pt',pt72:'72 pt'}}
};
const textView=Object.fromEntries(Object.entries(textViewOptions).map(([key,opt])=>{
 let value;try{value=localStorage.getItem('veyra.textView.'+key)}catch{}
 return [key,Object.hasOwn(opt.values,value??'')?value:opt.default];
}));
function applyTextView(){
 const d=document.body.dataset;
 d.proseLine=textView.line;d.proseIndent=textView.indent;d.proseAlign=textView.align;d.proseSize=textView.size;
}
function textViewControls(){
 return '<fieldset class="text-view-controls"><legend>Vista del manuscrito</legend>'+
 Object.entries(textViewOptions).map(([key,opt])=>'<label>'+html(opt.label)+'<select data-text-view="'+key+'">'+
 Object.entries(opt.values).map(([v,name])=>'<option value="'+v+'"'+(v===textView[key]?' selected':'')+'>'+html(name)+'</option>').join('')+'</select></label>').join('')
 +'<small class="hint">La tipografía, el tamaño, el interlineado, la sangría y la alineación también se aplican al PDF.</small></fieldset>';
}
function fontPicker(){
 return '<label>Tipografía<select id="fontChoice">'+Object.entries(V.fonts).map(([id,name])=>'<option value="'+id+'"'+(id===font?' selected':'')+'>'+html(name)+'</option>').join('')+'</select></label>';
}
function footerIcon(action,label,icon,pressed){
 return '<button type="button" class="quiet footer-icon" data-action="'+action+'" title="'+html(label)+'" aria-label="'+html(label)+'"'+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+ico(icon)+'</button>';
}
function writingSaveControls(){
 const save=footerIcon('save-draft','Guardar borrador','disk');
 return document.body.dataset.tablet?save:'<div class="save-split">'+save+'<details class="save-options"><summary aria-label="Opciones de guardado" title="Guardar una copia editable">'+ico('chevron')+'</summary><div class="save-menu">'+btn('save-document','Guardar copia editable (.veyra)','disk','quiet')+'</div></details></div>';
}
function writingFooter(x){
 return '<footer class="editor-foot"><div class="editor-foot-controls"><span id="wc">'+V.words(x.text)+' palabras</span>'+menu('status','Estado',x.status,V.statusList)+footerIcon('focus',focus?'Salir de enfoque':'Enfoque','focus',focus) +writingSaveControls()+(document.body.dataset.tablet?'':footerIcon('export','Exportar','down'))+'</div><span id="save" role="status"></span></footer>';
}
function editor(p){
 const x=selectedItem();
 if(!x)return blank(screen==='chapters'?'Empezá a escribir':titles[screen],'Creá una entrada desde acá.','add',screen==='chapters'?'Nuevo capítulo':'Nueva ficha',glyphs[screen]);
 if(screen!=='chapters'){
  const fields=V.SHELVES[screen].fields.map(([k,label,type,opts])=>type==='select'?menu(k,label,x[k],opts):field(label,k,x[k],['arc','knows','secrets','details'].includes(k),30000)).join('');
  return '<section class="editor cardeditor" id="work"><div class="eyebrow">'+html(titles[screen])+'</div>'+field('Título','title',x.title,false,160)+'<div class="card-fields">'+fields+'</div></section>';
 }
 return '<section class="editor manuscript-editor" id="work"><div class="editor-inner"><div class="chapter-settings" id="chapterSettings" role="region" aria-label="Datos del capítulo"><div class="editor-head"><div class="eyebrow">Manuscrito <span> / </span> Capítulo '+chapterBadge()+'</div>'
 + (document.body.dataset.tablet?fontPicker()+textViewControls():'')+'</div><label class="title-block"><span class="sr-only">Título del capítulo</span><input id="chapterTitle" data-field="title" maxlength="160" value="'+html(x.title)+'"></label>'+(Boolean(document.body.dataset.tablet)?'':sidePane())+'</div>'
 + (document.body.dataset.tablet?writingTools():'')+'<div id="manuscript" data-field="text" role="textbox" aria-multiline="true" aria-label="Texto del capítulo" contenteditable="true" data-placeholder="Empezá a escribir."></div><div id="readingPreview" aria-label="Vista de lectura" tabindex="0" hidden></div></div>'
 + (document.body.dataset.tablet?writingFooter(x):'')+findDialog()+'</section>';
}
function versionPane(x){
 const v=x.versions[0];
 return '<p class="hint">Guardar versión reemplaza la copia anterior, no tu borrador.</p>'+btn('snapshot','Guardar versión','','quiet')
 +(v?'<div class="version-list">'+btn('restore-version','Última: '+new Date(v.date).toLocaleString('es-AR',{dateStyle:'short',timeStyle:'short'}),'','version',v.id)+'</div>':'');
}


let textFormatRange=null;
function getTextFormatRange(){
 const ed=$('manuscript'),sel=window.getSelection?.();
 if(!ed||ed.hidden||!sel?.anchorNode||!sel.focusNode||!ed.contains(sel.anchorNode)||!ed.contains(sel.focusNode))return null;
 if(ed.selectionEnd<=ed.selectionStart)return null;
 return {id:selected,start:ed.selectionStart,end:ed.selectionEnd,direction:ed.selectionDirection};
}
function syncTextFormatScope(){
 const scope=$('textFormatScope'),ed=$('manuscript'),range=textFormatRange;
 if(!scope)return;
 const values=scope.value==='selection'&&range&&ed?VeyraRich.typographyAt?.(ed,range)||{}:{};
 for(const [key,value] of Object.entries({font,...textView,...values})){
  const control=key==='font'?$('fontChoice'):$('textFormatPanel')?.querySelector('[data-text-view="'+key+'"]');
  if(control&&[...control.options].some(o=>o.value===String(value)))control.value=String(value);
 }
}
function applySelectedFormat(key,value,control){
 const range=textFormatRange,scope=$('textFormatScope');
 if(scope?.value!=='selection'||!range)return false;
 const ed=$('manuscript');
 if(selected!==range.id||!ed||ed.hidden){tell('Volvé a seleccionar el texto.');return true;}
 try{
  if(VeyraRich.applyTypography(ed,{[key]:value},range)){control.focus({preventScroll:true});}
  else tell('Volvé a seleccionar el texto.');
 }catch(error){tell(error.message);}
 return true;
}
function textFormatPanel(){
 return '<section id="textFormatPanel" class="text-format-panel" role="region" aria-label="Formato del manuscrito" hidden><header><strong>Formato del manuscrito</strong><button type="button" data-action="text-format-close" aria-label="Cerrar formato">×</button></header><label id="textScopeLabel" hidden>Aplicar a<select id="textFormatScope"><option value="selection">Texto seleccionado</option><option value="document">Todo el manuscrito</option></select></label>'+fontPicker()+textViewControls()+pageFormatControls()+'</section>';
}
function placeTextFormat(){
 const panel=$('textFormatPanel'),t=$('textFormatToggle');if(!t||!panel||panel.hidden)return;
 const box=t.getBoundingClientRect(),vw=document.documentElement.clientWidth;
 panel.style.setProperty('--text-format-left',Math.max(8,Math.min(box.left,vw-panel.offsetWidth-8))+'px');
 panel.style.setProperty('--text-format-top',(box.bottom+8)+'px');
}
function toggleTextFormat(open,restore=false){
 const panel=$('textFormatPanel'),t=$('textFormatToggle');if(!t||!panel)return;
 panel.hidden=!open;t.setAttribute('aria-expanded',String(open));
 if(open){textFormatRange=getTextFormatRange();const scope=$('textFormatScope');$('textScopeLabel').hidden=!textFormatRange;scope.value=textFormatRange?'selection':'document';syncTextFormatScope();toggleQuick(false);toggleFocusChapter(false);placeTextFormat();}else{textFormatRange=null;if(restore)t.focus({preventScroll:true});}
}

function writingTools(){
 const tool=(action,label,glyph,id='',attrs='')=>'<button type="button" class="tool-icon" data-action="'+action+'" data-id="'+id+'" aria-label="'+html(label)+'" title="'+html(label)+'" '+attrs+'>'+glyph+'</button>';
 return '<div class="chapter-tools" id="writingTools" role="group" aria-label="Herramientas de escritura">'
 +(!document.body.dataset.tablet?'<span class="chapter-tool-set">'+tool('text-format','Formato del manuscrito','Aa','','id="textFormatToggle" aria-expanded="false" aria-controls="textFormatPanel"')+'</span>':'')
 +'<span class="chapter-tool-set" role="group" aria-label="Historial">'+tool('edit-history','Deshacer (Ctrl+Z)',ico('undo'),'undo')+tool('edit-history','Rehacer (Ctrl+Y)',ico('redo'),'redo')+'</span>'
 +'<span class="chapter-tool-set" role="group" aria-label="Formato">'+tool('format','Negrita (Ctrl+B)','<strong aria-hidden="true">B</strong>','bold')+tool('format','Cursiva (Ctrl+I)','<em aria-hidden="true">I</em>','italic')+'</span>'
 +'<span class="chapter-tool-set" role="group" aria-label="Registros">'+tool('n-cite','Registrar selección',ico('clock'))+tool('n-cite-card','Nueva ficha de personaje',ico('persons'))+'</span>'
 +'<span class="chapter-tool-set" role="group" aria-label="Lectura y búsqueda">'+tool('preview','Vista de lectura',ico('book'),'','id="togglePreview" aria-pressed="false"')+tool('open-find','Buscar y reemplazar (Ctrl+F / Ctrl+H)',ico('search'),'','id="chapterFindToggle" aria-controls="chapterFind" aria-haspopup="dialog" aria-expanded="false"')+'</span></div>';
}
function findDialog(){
 return '<section class="chapter-find" id="chapterFind" role="dialog" aria-labelledby="chapterFindTitle" hidden><header><strong id="chapterFindTitle">Buscar en el capítulo</strong><button type="button" data-action="close-find" aria-label="Cerrar búsqueda">×</button></header><label>Buscar<input id="chapterFindQuery" type="search" maxlength="160" placeholder="Palabra o frase"></label><div class="chapter-find-nav"><button type="button" class="quiet" id="chapterFindPrev" data-action="chapter-find-prev" aria-label="Coincidencia anterior">↑</button><output id="chapterFindCount" aria-live="polite"></output><button type="button" class="quiet" id="chapterFindNext" data-action="chapter-find-next" aria-label="Coincidencia siguiente">↓</button></div><p id="chapterFindPreview" hidden></p><div class="chapter-find-options"><label><input id="chapterFindCase" type="checkbox"> Mayúsculas exactas</label><label><input id="chapterFindWhole" type="checkbox"> Solo palabras completas</label></div><label>Reemplazar por<input id="chapterFindReplacement" type="text" maxlength="512" placeholder="Dejá vacío para borrar"></label><div class="chapter-find-actions"><button type="button" class="quiet" id="chapterFindOne" data-action="chapter-find-one">Reemplazar</button><button type="button" class="quiet" id="chapterFindAll" data-action="chapter-find-all">Reemplazar todo</button></div></section>';
}
function sidePane(){
 const x=selectedItem();
 if(screen!=='chapters'||!x)return '<aside class="side tips"><div class="section-caption">Archivo</div><p class="hint">Tus fichas quedan vinculadas a esta novela.</p></aside>';
 const nums=project().chapters.findIndex(c=>c.id===selected);
 return '<aside class="side"><div class="section-caption">Notas del capítulo</div>'+field('Resumen','summary',x.summary,true)
 +'<div class="section-caption second">Orden</div><div class="side-actions">'+(nums>0?btn('up','↑ Subir','','quiet'):'')+(nums<project().chapters.length-1?btn('down','↓ Bajar','','quiet'):'')+'</div>'
 +'<div class="section-caption second">Versión guardada</div><div id="versionPane">'+versionPane(x)+'</div><div class="chapter-delete">'+btn('delete-chapter','Eliminar capítulo','','n-danger',x.id)+'</div>'
 +'<section class="chapter-shortcuts"><div class="section-caption second">Atajos</div><dl><div><dt>Buscar</dt><dd>Ctrl+F</dd></div><div><dt>Reemplazar</dt><dd>Ctrl+H</dd></div><div><dt>Deshacer</dt><dd>Ctrl+Z / ´´</dd></div><div><dt>Rehacer</dt><dd>Ctrl+Y / ++</dd></div><div><dt>Negrita</dt><dd>Ctrl+B / Ctrl+N</dd></div><div><dt>Cursiva</dt><dd>Ctrl+I / Ctrl+K</dd></div><div><dt>Comillas « »</dt><dd>Alt+, / Alt+.</dd></div></dl><label class="dash-option"><input type="checkbox" id="dashToggle"'+(dash?' checked':'')+'> Dos guiones (--) → raya (—)</label><label class="dash-option"><input type="checkbox" id="capToggle"'+(caps?' checked':'')+'> Mayúsculas automáticas</label><label class="dash-option"><input type="checkbox" id="quotesToggle"'+(quotes?' checked':'')+'> Comillas angulares: &lt;&lt; y &gt;&gt;</label></section></aside>';
}
function libraryPane(){
 const rows=state.projects.map(p=>'<article class="novel-tile"><button type="button" class="novel-open" data-action="pick-project" data-id="'+html(p.id)+'">'+ico('book')+'<span><strong>'+html(p.name)+'</strong><small>'+p.chapters.length+(p.chapters.length===1?' capítulo':' capítulos')+'</small></span>'+ico('chevron')+'</button></article>').join('');
 return '<section id="work" class="novel-library"><div class="eyebrow">Inicio</div><div class="novel-library-top"><h1>Mis novelas</h1>'+btn('new-project','Nueva novela','plus','primary')+'</div><div class="novel-grid">'+rows+'</div></section>';
}
function searchPane(p){
 return '<section class="editor search" id="work"><div class="eyebrow">Archivo de la novela</div><h1>Buscar</h1><label>Texto, personaje o idea<input id="searchInput" type="search" value="'+html(searchText)+'" placeholder="Escribí para buscar"></label><div id="matches"></div></section>';
}
function updateMatches(){
 const p=project(),m=$('matches');if(!p||!m)return;
 const hits=V.find(p,searchText);
 m.innerHTML=hits.map(h=>btn('hit',titles[h.key]+' · '+(h.title||'Sin título'),'chevron','hit',h.key+'|'+h.id)).join('')||(searchText.trim()?'<p class="hint">No encontré coincidencias.</p>':'');
}
const viewportPositions=new Map(), manuscriptPositions=new Map();
 let paintedTab='',paintedChapter='';
 const viewportParts=['#work','.rail','.list-pane','.side'];
 function captureViewport(){
  if(!paintedTab)return;
  const parts=viewportParts.map(q=>{const e=document.querySelector(q);return e?[e.scrollTop,e.scrollLeft]:null});
  viewportPositions.set(paintedTab,{parts,x:window.scrollX||0,y:window.scrollY||0});
  const a=$('manuscript');if(a&&paintedChapter)manuscriptPositions.set(paintedChapter,[a.scrollTop||0,a.scrollLeft||0]);
 }
 function restoreViewport(p){
  paintedTab=p.id+'|'+screen;paintedChapter=screen==='chapters'?p.id+'|'+selected:'';
  const old=viewportPositions.get(paintedTab);
  if(old){viewportParts.forEach((q,i)=>{const e=document.querySelector(q),v=old.parts[i];if(e&&v){e.scrollTop=v[0];e.scrollLeft=v[1]}});
   if((window.scrollX||0)!==old.x||(window.scrollY||0)!==old.y)window.scrollTo?.(old.x,old.y);
  }
  const a=$('manuscript'),v=paintedChapter&&manuscriptPositions.get(paintedChapter);
  if(a&&v){a.scrollTop=v[0];a.scrollLeft=v[1]}
 }
 function insertAngle(side){
  const t=$('manuscript');if(!t||t.value.length>=350000)return;
  const at=side==='open'?t.selectionStart:t.selectionEnd, y=t.scrollTop,x=t.scrollLeft;
  t.focus({preventScroll:true});t.setRangeText(side==='open'?'«':'»',at,at,'end');t.scrollTop=y;t.scrollLeft=x;
  t.dispatchEvent(new Event('input',{bubbles:true}));
 }
 const navItems=keys=>keys.map(k=>btn('screen',titles[k],glyphs[k]||'book','nav-item'+(screen===k?' on':''),k)).join('');
 function render(){
 chapterFind.reset();
 captureViewport();
 hideSelectionTools();heldSelection=false;
 const p=project();
 if(p&&Object.hasOwn(titles,screen)&&!selectedItem())selected=p[screen]?.[0]?.id??'';
 document.body.dataset.theme=theme;document.body.dataset.sheetMode=sheetMode;document.body.dataset.font=font;applyTextView();applyPageFormat();document.body.classList.toggle('focus-mode',focus);top();
 if(!p){
  paintedTab='';paintedChapter='';$('shell').className='welcome';
  $('shell').innerHTML='<section id="work" class="welcome-card"><div class="big-glyph">'+mark+'</div><div class="eyebrow">VE Y RA  /  Cuaderno privado</div><h1>Un lugar para<br><em>tu próxima novela.</em></h1><p>Escribí por capítulos y llevá tu mundo, tus personajes y tus cabos sueltos en el mismo lugar.</p><div class="welcome-actions">'+btn('new-project','Empezar una novela','plus','primary')+'</div><small>Sin cuenta. Sin envíos. Todo queda en este navegador.</small></section>';
  if(problem)$('shell').insertAdjacentHTML('beforeend','<p class="error">'+html(problem)+'</p>');
  return;
 }
 if(screen==='home'){
  paintedTab='';paintedChapter='';$('shell').className='novel-home';
  $('shell').innerHTML=libraryPane();return;
 }
 const tablet=Boolean(document.body.dataset.tablet), writing=screen==='chapters'&&!tablet;
 $('shell').className=(writing?'writing-workspace ':'')+'workspace'+(['characters','timeline','threads','ideas','relationships','plans'].includes(screen)?' narrative-workspace':'');
 $('shell').innerHTML=(writing?'':'<nav class="rail" aria-label="Secciones de la novela">'+(tablet?'<div class="project-pin"><strong>'+html(p.name)+'</strong>'+btn('rename','Renombrar','','text-button')+'</div>':'<div class="section-caption workspace-group-caption">'+workspaceNames[groupFor(screen)]+'</div>')
 +navItems(tablet?Object.keys(titles):workspaceGroups[groupFor(screen)])+(tablet||groupFor(screen)==='history'?btn('screen','Buscar','search','nav-item'+(screen==='search'?' on':''),'search'):'')
 +'<span class="local">'+ico('spark')+' Guardado local</span>'+(screen!=='chapters'||!selectedItem()?'<span id="save" class="local" role="status"></span>':'')+'</nav>')
 +(screen==='search'?searchPane(p):screen==='characters'?narrative.cards(p,workbench.characterPane):screen==='timeline'?narrative.timeline(p):screen==='threads'?workbench.threadScreen(p):screen==='ideas'?workbench.ideaScreen(p):screen==='relationships'?graph.render(p):screen==='plans'?workbench.planScreen(p):writing&&selectedItem()?listPane(p)+writingTools()+editor(p)+writingFooter(selectedItem())+quickPanel()+textFormatPanel():listPane(p)+editor(p)+(writing?'':sidePane()));
 for(const area of $('shell').querySelectorAll('textarea[data-field]')) if(selectedItem())area.value=selectedItem()[area.dataset.field]??'';
 const writer=$('manuscript'),current=selectedItem();
 if(writer?.isContentEditable&&current)VeyraRich.mount(writer,current.text,current.styles,current.id);
 paintSave();updateMatches();updateReadingPreview();restoreViewport(p);
}
function placeFocusChapter(){
 const trigger=$('focusChapterToggle'),panel=$('chapterSettings');if(!trigger||!panel||!panel.hasAttribute('data-open'))return;
 const bar=$('top').getBoundingClientRect(),anchor=trigger.getBoundingClientRect();
 panel.style.setProperty('--focus-panel-top',(bar.bottom+6)+'px');
 panel.style.setProperty('--focus-panel-right',Math.max(8,document.documentElement.clientWidth-anchor.right)+'px');
}
function toggleFocusChapter(open,restore=false){
 const trigger=$('focusChapterToggle'),panel=$('chapterSettings');if(!trigger||!panel)return;
 open=Boolean(open);
 panel.toggleAttribute('data-open',open);trigger.setAttribute('aria-expanded',String(open));
 if(open){toggleQuick(false);placeFocusChapter();}
 else if(restore)trigger.focus({preventScroll:true});
}
function placeWritingTools(){
 const tools=$('writingTools'),work=$('work');if(!document.body.dataset.tablet||!focus||!tools||!work)return;
 const box=work.getBoundingClientRect();
 tools.style.setProperty('--focus-tools-edge',box.left+'px');
 tools.style.setProperty('--focus-tools-top',(box.top+14)+'px');
}
window.addEventListener('resize',()=>{placeFocusChapter();placeQuick();placeTextFormat();placeWritingTools();});
let focusWriting={editor:null,at:null,words:0,paused:false};
function setFocus(next,manual=false){
 const t=$('manuscript');
 if(manual&&!next&&t)focusWriting={editor:t,at:Date.now(),words:0,paused:true};
 if(next===focus)return;
 const page=t?.hidden?$('readingPreview'):t;
 const before=page?.getBoundingClientRect();
 const scroll=page?.scrollTop;
 const desktop=!Boolean(document.body.dataset.tablet);
 const motion=desktop&&window.matchMedia('(prefers-reduced-motion:no-preference)').matches;
 const chrome=[...document.querySelectorAll('.manuscript-editor .editor-head,.manuscript-editor .title-block,#focusChapterToggle')];
 page?.getAnimations().forEach(a=>{if(a.id==='veyra-focus-page')a.cancel()});
 chrome.forEach(el=>el.getAnimations().forEach(a=>{if(a.id==='veyra-focus-chrome')a.cancel()}));
 toggleFocusChapter(false);toggleQuick(false);toggleTextFormat(false);
 focus=next;document.body.classList.toggle('focus-mode',focus);
 const b=document.querySelector('[data-action=focus]');if(b){const label=focus?'Salir de enfoque':'Enfoque';b.setAttribute('aria-pressed',String(focus));b.setAttribute('aria-label',label);b.title=label;}
 placeWritingTools();
 if(page&&scroll!=null)page.scrollTop=scroll;
 if(motion&&before&&page){
   const after=page.getBoundingClientRect(),delta=before.top-after.top;
   // Move only on desktop, where the text column keeps its width through the transition.
   if(window.innerWidth>850&&Math.abs(delta)>1)page.animate([{transform:'translateY('+delta+'px)'},{transform:'translateY(0)'}],{
     id:'veyra-focus-page',duration:980,easing:'cubic-bezier(.34,0,.24,1)'
   });
   for(const el of chrome){
     if(!el.getClientRects().length)continue;
     const delay=!focus&&el.matches('.editor-head,.title-block')?300:0;
     el.animate([{opacity:0},{opacity:1}],{id:'veyra-focus-chrome',duration:delay?670:980,delay,fill:'backwards',easing:'ease-in-out'});
   }
 }
}
function countFocusWriting(editor,e,previous,nextCount){
 if(e.isComposing||!['insertText','insertCompositionText','insertFromComposition','insertParagraph','insertLineBreak','deleteContentBackward','deleteContentForward','deleteWordBackward','deleteWordForward'].includes(e.inputType))return;
 const now=Date.now();
 if(focusWriting.editor!==editor||focusWriting.at===null||now-focusWriting.at>=60000)focusWriting={editor,at:now,words:0,paused:false};
 focusWriting.at=now;
 if(focus||focusWriting.paused)return;
 focusWriting.words=Math.max(0,focusWriting.words+nextCount-V.words(previous));
 if(focusWriting.words>20)setFocus(true);
}
function choosePdfChapters(p){
 if(!p.chapters.length)return tell('Creá un capítulo antes de exportar.');
 const rows=p.chapters.map((c,i)=>'<label class="pdf-chapter-option"><input type="checkbox" name="pdfChapter" value="'+html(c.id)+'" checked><span class="pdf-chapter-number">'+(i+1)+'.</span><span class="pdf-chapter-title">'+html(c.title||'Sin título')+'</span></label>').join('');
 const body='<p class="hint">Marcá los capítulos que querés incluir. Se exportan en el orden de la novela.</p>'
  +'<div class="pdf-chapter-actions"><button type="button" class="quiet" id="pdfSelectAll">Seleccionar todos</button><button type="button" class="quiet" id="pdfSelectNone">Desmarcar todos</button><span class="hint" id="pdfSelectionCount" role="status"></span></div>'
  +'<fieldset class="pdf-chapter-list"><legend>Capítulos</legend>'+rows+'</fieldset>';
 dialog('Exportar capítulos a PDF ('+pageSizes[pageSize].label+')',body,'Exportar PDF',form=>{
  const ids=new Set(form.getAll('pdfChapter'));
  const chapters=p.chapters.filter(c=>ids.has(c.id));
  if(!chapters.length)throw Error('Elegí al menos un capítulo.');
  printManuscript(p,chapters);
 });
 const choices=[...$('modalBody').querySelectorAll('input[name="pdfChapter"]')];
 const refresh=()=>{
  const count=choices.filter(c=>c.checked).length;
  $('pdfSelectionCount').textContent=count+' de '+choices.length+' seleccionados';
  $('modalOk').disabled=count===0;
 };
 const select=checked=>{for(const choice of choices)choice.checked=checked;refresh()};
 $('pdfSelectAll').onclick=()=>select(true);
 $('pdfSelectNone').onclick=()=>select(false);
 for(const choice of choices)choice.onchange=refresh;
 refresh();
}
function printManuscript(p,chapters){
 if(document.body.classList.contains('printing-manuscript'))return;
 const paper=$('printManuscript'), title=document.title;
 const restorePrintPage=patchPrintPage(paper);
 paper.innerHTML='<h1 class="print-title">'+html(p.name)+'</h1>'+chapters.map(c=>'<section class="print-chapter"><h2>'+html(c.title||'Sin título')+'</h2><div class="print-prose">'+VeyraRich.proseHtml(c.text,c.styles)+'</div></section>').join('');
 $('modal').close();hideSelectionTools();document.title=p.name||'Manuscrito';
 document.body.classList.add('printing-manuscript');
 const finish=()=>{document.body.classList.remove('printing-manuscript');paper.replaceChildren();restorePrintPage();document.title=title;};
 window.addEventListener('afterprint',finish,{once:true});
 try{window.print()}catch{window.removeEventListener('afterprint',finish);finish();tell('No se pudo abrir la vista de impresión.');}
}
function captureDocumentFormat(){
 return {font,textView:{...textView},pageSize,pageMargin};
}
function validateDocumentFormat(format){
 if(!format||typeof format!=='object'||!Object.hasOwn(V.fonts,format.font)||!Object.hasOwn(pageSizes,format.pageSize)||!Object.hasOwn(pageMargins,format.pageMargin))throw Error('El formato de página de esta copia no es compatible.');
 const checked={};
 for(const [key,opt] of Object.entries(textViewOptions)){
  const value=format.textView?.[key];
  if(!Object.hasOwn(opt.values,value))throw Error('El formato del texto de esta copia no es compatible.');
  checked[key]=value;
 }
 return {font:format.font,textView:checked,pageSize:format.pageSize,pageMargin:format.pageMargin};
}
function restoreDocumentFormat(format){
 font=format.font;Object.assign(textView,format.textView);pageSize=format.pageSize;pageMargin=format.pageMargin;
 try{
  localStorage.setItem('veyra.font',font);
  for(const [key,value] of Object.entries(textView))localStorage.setItem('veyra.textView.'+key,value);
  localStorage.setItem('veyra.page-format',JSON.stringify({size:pageSize,margin:pageMargin}));
 }catch{}
}
function saveVeyraDocument(p){
 if(!p)return;
 try{
  const workspace={version:1,projects:[p]};V.parse(JSON.stringify(workspace));
  let name=p.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').trim().slice(0,95).replace(/[ .]+$/,'')||'Manuscrito';
  if(/^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/i.test(name))name='_'+name;
  const filename=name+'.veyra',payload=JSON.stringify({format:'veyra-document',version:1,project:p,appearance:captureDocumentFormat()});
  if(typeof window.veyraSaveDocument==='function')window.veyraSaveDocument(filename,payload);
  else saveOrExport(filename,payload,'application/octet-stream');
 }catch(error){tell(error.message||'No se pudo preparar la copia editable.');}
}
function readVeyraDocument(raw,filename){
 if(!/\.veyra$/i.test(filename))return {workspace:raw};
 if(raw.length>V.LIMIT+4096)throw Error('La copia de Veyra es demasiado grande.');
 const doc=JSON.parse(raw.replace(/^\uFEFF/,''));
 if(!doc||doc.format!=='veyra-document'||doc.version!==1||!doc.project)throw Error('No es un documento editable de Veyra compatible.');
 return {workspace:JSON.stringify({version:1,projects:[doc.project]}),appearance:validateDocumentFormat(doc.appearance)};
}
function saveOrExport(file,data,type){
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));
 link.href=url;link.download=file;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
document.addEventListener('click',e=>{
 const choice=e.target.closest('[data-selection-action]');
 if(choice){
  const m=selectionForMenu;hideSelectionTools(true);
  if(!m||m.t!==$('manuscript')||m.t.value.slice(m.a,m.b)!==m.quote)return tell('Volvé a seleccionar el texto.');
  m.t.setSelectionRange(m.a,m.b,m.dir);return narrative.act(choice.dataset.selectionAction);
 }
 const head=e.target.closest('#top .head-menu'),summary=e.target.closest('#top .head-menu > summary');
 for(const opened of $('top').querySelectorAll('.head-menu[open]'))if(opened!==head)opened.open=false;
 const settings=$('chapterSettings'),focusToggle=e.target.closest('#focusChapterToggle');
 if(settings?.hasAttribute('data-open')&&!focusToggle&&!settings.contains(e.target))toggleFocusChapter(false);
 for(const saveMenu of (document.querySelectorAll?.('.save-options[open]')||[]))if(!saveMenu.contains(e.target))saveMenu.open=false;
 const quick=$('quickPane');if(quick&&!quick.hidden&&!e.target.closest('#quickToggle')&&!quick.contains(e.target))toggleQuick(false);
 const formatPane=$('textFormatPanel');if(formatPane&&!formatPane.hidden&&!e.target.closest('#textFormatToggle')&&!formatPane.contains(e.target))toggleTextFormat(false);
 const b=e.target.closest('[data-action]');if(!b)return;
 if(b.dataset.action==='focus-chapter'){const open=!settings?.hasAttribute('data-open');toggleFocusChapter(open);
  if(open&&e.detail===0)$('chapterTitle')?.focus({preventScroll:true});return;
 }
 if(head&&!summary)head.open=false;
 const {action,id}=b.dataset;
 if(action==='home'){if(dirty&&!saveNow())return;focus=false;screen='home';render();return;}
 if(action==='pick-project'){if((id!==projectId||screen==='home')&&state.projects.some(x=>x.id===id)){if(dirty&&!saveNow())return;projectId=id;choose('chapters');}return;}const p=project(),x=selectedItem();
 if(action==='open-find')return $('chapterFind').hidden?chapterFind.open(findKey()):chapterFind.close(true);
 if(action==='close-find')return chapterFind.close(true);
 if(action==='chapter-find-prev'||action==='chapter-find-next')return chapterFind.step(action.endsWith('next')?1:-1);
 if(action==='chapter-find-one'||action==='chapter-find-all')return chapterFind.apply(action.endsWith('all'));
 if(action==='settings')return openSettings();
 if(action==='index'&&p)return openIndex(p);
 if(action==='index-open-chapter'&&p){$('modal').close();return choose('chapters',id)}
 if(action==='edit-history'){const t=$('manuscript');if(t&&!readPreview&&!VeyraRich.history(t,id))tell(id==='undo'?'No hay cambios para deshacer en este capítulo.':'No hay cambios para rehacer en este capítulo.');return;}
 if(action==='format')return formatSelected(id);
 if(action==='preview'){chapterFind.close();readPreview=!readPreview;hideSelectionTools();updateReadingPreview();if(readPreview)$('readingPreview')?.focus({preventScroll:true});else $('manuscript')?.focus({preventScroll:true});return}
 if(action==='insert-angle')return insertAngle(id);
 if(action.startsWith('n-'))return narrative.act(action,id);
 if(action.startsWith('wb-'))return workbench.act(action,id);
 if(action.startsWith('g-'))return graph.act(action,id);
 if(action==='new-project')return editName('Nueva novela','',name=>addProject(name));
 if(action==='rename'&&p)return editName('Renombrar novela',p.name,name=>{
  const previous=p.name; p.name=name;
  if(!saveNow()){p.name=previous;throw Error(problem||'No se pudo guardar el nombre.');}
  render();
 });

 if(action==='workspace'&&p){const k=remembered.get(p.id+'|'+id)||workspaceGroups[id]?.[0];if(k&&k!==screen)choose(k);return;}
 if(action==='quick-toggle'){const opening=$('quickPane')?.hidden;toggleQuick(opening);if(opening&&e.detail===0)$('quickPane')?.querySelector('button')?.focus({preventScroll:true});return;}
 if(action==='text-format'){const opening=$('textFormatPanel')?.hidden;toggleTextFormat(opening);if(opening&&e.detail===0)$('fontChoice')?.focus({preventScroll:true});return;}
 if(action==='text-format-close')return toggleTextFormat(false,true);
 if(action==='quick-close')return toggleQuick(false,true);
 if(action==='quick-mode'&&p){quickMode=id==='timeline'?'timeline':'people';paintQuick(p);$('quickBody')?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});return;}
 if(action==='screen')return choose(id);
 if(action==='select')return choose(screen,id);
 if(action==='hit'){const [key,target]=id.split('|');return choose(key,target)}
 if(action==='focus'){setFocus(!focus,true);$('manuscript')?.focus({preventScroll:true});return}
 if(action==='save-document'&&p){b.closest('.save-options')?.removeAttribute('open');return saveVeyraDocument(p);}
 if(action==='save-draft'&&p&&x){if(saveNow())tell('Borrador guardado.');return}
 if(action==='delete-chapter'&&p&&x&&screen==='chapters'&&x.id===id){
  dialog('Eliminar capítulo','<p>¿Eliminar <strong>'+html(x.title||'Sin título')+'</strong>? Se borrarán su texto, sus notas y su versión guardada. No se puede deshacer.</p><p>Los hechos y citas de la cronología se conservan, pero quedan sin capítulo.</p>','Eliminar capítulo',()=>{
   if(project()?.id!==p.id||!p.chapters.some(c=>c.id===id))throw Error('El capítulo ya no está disponible.');
   const slot=p.chapters.findIndex(c=>c.id===id),chapters=p.chapters.filter(c=>c.id!==id);
   const timeline=p.timeline.map(record=>{
    if(record.event?.chapterId!==id)return record;
    const {anchor,...event}=record.event;
    return {...record,event:{...event,chapterId:'',start:0}};
   });
   commitNarrative(p,{chapters,timeline});
   choose('chapters',chapters[Math.min(slot,chapters.length-1)]?.id);
   tell('Capítulo eliminado.');
  });
  $('modalCancel').focus({preventScroll:true});return;
 }
 if(action==='add'&&p){
  const name=screen==='chapters'?'Capítulo '+(p.chapters.length+1):'';
  return editName(screen==='chapters'?'Nuevo capítulo':'Nueva ficha de '+V.SHELVES[screen].singular,name,v=>{
   if(p[screen].length>=(screen==='chapters'?250:500))throw Error('Alcanzaste el máximo de esta sección.');
   const item=screen==='chapters'?V.chapter(v):V.entry(screen,v);
   p[screen].push(item);selected=item.id;saveNow();render();$('manuscript')?.focus();
  });
 }
 if((action==='up'||action==='down')&&p&&x){p.chapters=V.move(p.chapters,x.id,action==='up'?-1:1);saveNow();render();return}
 if(action==='snapshot'&&x){
  if(!x.text.trim())return tell('Primero escribí algo en el capítulo.');
  const old=x.versions;
  x.versions=V.latestOnly(x);dirty=true;
  if(!saveNow()){x.versions=old;return tell('No se pudo guardar la versión. El borrador sigue abierto.')}
  const memory=$('manuscript');
  const selection=memory?{start:memory.selectionStart,end:memory.selectionEnd,direction:memory.selectionDirection,top:memory.scrollTop,left:memory.scrollLeft}:null;
  const pane=$('versionPane');if(pane)pane.innerHTML=versionPane(x);
  if(selection&&memory){memory.focus({preventScroll:true});memory.setSelectionRange(selection.start,selection.end,selection.direction);memory.scrollTop=selection.top;memory.scrollLeft=selection.left;}
  tell('Última versión guardada.');return;
 }
 if(action==='restore-version'&&x){
  const version=x.versions[0];if(!version||version.id!==id)return;
  return dialog('Restaurar la última versión','<p>Esta copia reemplaza el borrador actual. Si querés conservar el borrador, exportalo antes de restaurar.</p>','Restaurar',()=>{
   if(x.text===version.text&&JSON.stringify(x.styles||[])===JSON.stringify(version.styles||[]))return;
   const previous=x.text,previousStyles=x.styles,before=dirty;x.text=version.text;x.styles=version.styles?.map(a=>({...a}));dirty=true;
   if(!saveNow()){x.text=previous;x.styles=previousStyles;dirty=before;throw Error(problem||'No se pudo restaurar la versión.');}
   const memory=$('manuscript');if(memory){if(memory.isContentEditable)VeyraRich.mount(memory,x.text,x.styles);else memory.value=x.text;memory.dispatchEvent(new Event('input',{bubbles:true}));}
   tell('Versión restaurada.');
  });
 }
 if(action==='export'){
  const body='<p>Las copias quedan donde elijas descargarlas. No se suben a internet. Para el PDF, elegí «Guardar como PDF» en la vista de impresión.</p><div class="export-buttons">'+(p?btn('export-pdf','Exportar manuscrito a PDF ('+pageSizes[pageSize].label+')','down','quiet')+btn('export-text','Descargar manuscrito (.txt)','down','quiet')+btn('save-veyra-document','Guardar copia editable (.veyra)','down','quiet'):'')+btn('export-json','Respaldo de todas las novelas','down','quiet')+'</div><label>Abrir copia<input id="importFile" type="file" accept=".veyra,.json,application/json"></label><p class="hint">Podés abrir un documento .veyra o un respaldo .json. Se agrega una copia, sin reemplazar tus novelas.</p>';
  dialog('Exportar y respaldar',body,'Cerrar',()=>{});return;
 }
 if(action==='export-pdf'&&p)return choosePdfChapters(p);
 if(action==='save-veyra-document')return saveVeyraDocument(p);
 if(action==='export-json')return saveOrExport('Veyra-respaldo.json',JSON.stringify(state),'application/json');
 if(action==='export-text'&&p)return saveOrExport((p.name.replace(/[<>:"/\\|?*]/g,'-').slice(0,95)||'Manuscrito')+'.txt','\ufeff'+V.asText(p),'text/plain;charset=utf-8');
});
document.addEventListener('beforeinput',e=>{
 const area=e.target;
 if(area.id!=='manuscript'||e.inputType!=='insertText'||e.isComposing||!e.cancelable)return;
 const edit=(dash?V.doubleHyphen(area.value,area.selectionStart,area.selectionEnd,e.data):null)
  ??(quotes?V.guillemets(area.value,area.selectionStart,area.selectionEnd,e.data):null)
  ??(caps?V.autoCap(area.value,area.selectionStart,area.selectionEnd,e.data):null);
 if(!edit)return;
 e.preventDefault();
 const y=area.scrollTop,x=area.scrollLeft;
 area.setRangeText(edit.replacement,edit.from,edit.to,'end');
 area.scrollTop=y;area.scrollLeft=x;
 area.dispatchEvent(new Event('input',{bubbles:true}));
});
document.addEventListener('pointerdown',e=>{
 delete document.body.dataset.keynav;

 if(e.target.closest?.('[data-action="edit-history"],#focusChapterToggle'))e.preventDefault();
 if(e.target.closest?.('#selectionTools'))return;
 heldSelection=e.target.id==='manuscript';
 if(heldSelection)ignoredSelection=null;
 hideSelectionTools();
});
document.addEventListener('veyra-history-empty',e=>tell(e.detail==='undo'?'No hay cambios para deshacer en este capítulo.':'No hay cambios para rehacer en este capítulo.'));
document.addEventListener('input',e=>{
 const el=e.target;
 if(chapterFind.input(e))return;
 if(el.dataset.arcFor&&screen==='characters'){
  const c=project()?.characters.find(x=>x.id===el.dataset.arcFor);
  if(c&&c.arc!==el.value){c.arc=el.value.slice(0,30000);schedule()}
  return;
 }
 if(el.id==='searchInput'){searchText=el.value;updateMatches();return}
 const key=el.dataset.field,x=selectedItem();if(!key||!x)return;
 if(el.id==='manuscript'){ignoredSelection=null;hideSelectionTools()}
 const previousText=key==='text'?x.text:'';
 if(key==='text'&&el.isContentEditable){const out=VeyraRich.read(el);x.text=out.text;x.styles=out.styles;}
 else x[key]=el.value;
 schedule();
 if(key==='text'&&$('wc'))$('wc').textContent=V.words(x.text)+' palabras';
 const row=document.querySelector('.entry.current');
 if(row&&key==='title')row.querySelector('strong').textContent=x.title||'Sin título';
 if(row&&(key==='text'||key==='status'))row.querySelector('small').textContent=x.status+' · '+V.words(x.text)+' palabras';
 if(el.id==='manuscript'&&key==='text'){chapterFind.edited(el);countFocusWriting(el,e,previousText,V.words(x.text));}
});
document.addEventListener('change',async e=>{
 if(e.target.dataset?.workbench){workbench.change(e.target.dataset.workbench,e.target.value,e.target);return}
 if(e.target.dataset?.graph){graph.change(e.target.dataset.graph,e.target.value);return}
 if(e.target.id==='quickPerson'){const p=project();if(p){quickPeople.set(p.id,e.target.value);paintQuick(p);$('quickPerson')?.focus({preventScroll:true});}return;}
 if(e.target.dataset?.narrative){narrative.filter(e.target.dataset.narrative,e.target.value);return}
 if(e.target.id==='textFormatScope'){syncTextFormatScope();return;}
 const viewKey=e.target.dataset?.textView;
 if(viewKey&&Object.hasOwn(textViewOptions,viewKey)&&Object.hasOwn(textViewOptions[viewKey].values,e.target.value)){
   if(applySelectedFormat(viewKey,e.target.value,e.target))return;
   textView[viewKey]=e.target.value;applyTextView();
   try{localStorage.setItem('veyra.textView.'+viewKey,e.target.value)}catch{}
   return;
 }
 if(e.target.id==='fontChoice'&&Object.hasOwn(V.fonts,e.target.value)){
   if(applySelectedFormat('font',e.target.value,e.target))return;
   font=e.target.value;document.body.dataset.font=font;try{localStorage.setItem('veyra.font',font)}catch{}return;
 }
 if(e.target.id==='quotesToggle'){quotes=e.target.checked;try{localStorage.setItem('veyra.guillemets',quotes?'on':'off')}catch{}return;}
 if(e.target.id==='capToggle'){caps=e.target.checked;try{localStorage.setItem('veyra.autoCaps',caps?'on':'off')}catch{}return;}
 if(e.target.id==='dashToggle'){dash=e.target.checked;try{localStorage.setItem('veyra.doubleHyphen',dash?'on':'off')}catch{}return;}

 if(e.target.id!=='importFile')return;
 const file=e.target.files?.[0];if(!file)return;
 try{
  if(file.size>V.LIMIT*4)throw Error('El respaldo es demasiado grande.');
  const incoming=readVeyraDocument(await file.text(),file.name);
  const next=V.restoreCopy(state,incoming.workspace);V.parse(JSON.stringify(next));
  const previous=state,before=dirty;state=next;dirty=true;
  if(!saveNow()){state=previous;dirty=before;throw Error(problem||'No se pudo guardar la copia importada.');}
  if(incoming.appearance)restoreDocumentFormat(incoming.appearance);
  projectId=state.projects.at(-1).id;$('modal').close();choose('chapters');tell(incoming.appearance?'Documento de Veyra abierto como copia.':'Copia importada.');
 }catch(e){tell(e.message)}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  const menu=$('top').querySelector('.head-menu[open]');
  if(menu){e.preventDefault();menu.open=false;menu.querySelector('summary').focus({preventScroll:true});return;}
 }
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&!e.isComposing&&!$('modal').open&&$('manuscript')&&['f','h'].includes(e.key.toLowerCase())){e.preventDefault();chapterFind.open(findKey(),e.key.toLowerCase()==='h');return;}
 if(e.target?.id==='chapterFindQuery'&&e.key==='Enter'){e.preventDefault();chapterFind.step(e.shiftKey?-1:1);return;}
 if(e.target?.id==='chapterFindReplacement'&&e.key==='Enter'){e.preventDefault();chapterFind.apply(false);return;}
 if(e.key==='Escape'&&$('chapterFind')&&!$('chapterFind').hidden){e.preventDefault();chapterFind.close(true);return;}
 if(e.altKey&&!e.ctrlKey&&!e.metaKey&&e.target?.id==='manuscript'&&(e.code==='Comma'||e.code==='Period')){e.preventDefault();insertAngle(e.code==='Comma'?'open':'close');return}
 if(e.altKey&&!e.ctrlKey&&e.key.toLowerCase()==='r'&&e.target?.id==='manuscript'){e.preventDefault();narrative.act('n-cite');return}
 if(e.key==='Escape'&&$('chapterSettings')?.hasAttribute('data-open')){e.preventDefault();toggleFocusChapter(false,true);return;}
 if(e.key==='Escape'){const saveMenu=document.querySelector('.save-options[open]');if(saveMenu){e.preventDefault();saveMenu.open=false;saveMenu.querySelector('summary').focus({preventScroll:true});return;}}
 if(e.key==='Escape'&&$('textFormatPanel')&&!$('textFormatPanel').hidden){e.preventDefault();toggleTextFormat(false,true);return;}
 if(e.key==='Escape'&&$('quickPane')&&!$('quickPane').hidden){e.preventDefault();toggleQuick(false,true);return;}
 if(e.key==='Escape'&&selectionForMenu){hideSelectionTools(true);return}
 const key=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&!e.isComposing&&e.target?.id==='manuscript'&&key==='e'){
  e.preventDefault();if(!e.repeat){const t=e.target;t.setSelectionRange(0,t.value.length);openSelectionTools(t);}return;
 }
 if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&!e.isComposing&&e.target?.id==='manuscript'&&['b','n','i','k'].includes(key)){
  e.preventDefault();if(!e.repeat)formatSelected(key==='b'||key==='n'?'bold':'italic');return
 }
 if(e.key==='Tab')document.body.dataset.keynav='true';
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(saveNow())tell('Guardado.')}
 if(e.key==='Escape'&&focus)setFocus(false,true);
});
render();
})();