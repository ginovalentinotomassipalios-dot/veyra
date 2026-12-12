'use strict';
const VeyraWorkbench=(()=>{
 const ideas={open:'Por explorar',done:'Hecha',discarded:'Descartada'}, threadStates={open:'Abierto',resolved:'Resuelto',discarded:'Descartado'};
 const has=(o,k)=>Object.hasOwn(o,k), text=(x,n=160)=>String(x??'').trim().slice(0,n);
 const arr=x=>Array.isArray(x)?x:[], pos=(p,id)=>p.chapters.findIndex(c=>c.id===id)+1;
 const cap=(p,id)=>p.chapters.find(c=>c.id===id)?.title||'Sin capítulo';
 const linkSet=p=>arr(p.narrativeLinks), validMeta=(v)=>v&&has(threadStates,v.state)&&typeof v.closed==='string'&&v.closed.length<=100&&(v.hidden===undefined||typeof v.hidden==='boolean')&&(v.seed===undefined||typeof v.seed==='string'&&v.seed.length<=100)&&(v.from===undefined||typeof v.from==='string'&&v.from.length<=100)&&(v.kind===undefined||['hint','cabo'].includes(v.kind));
 function isValid(p){
  return p.ideas.every(x=>(x.ideaState===undefined||has(ideas,x.ideaState))&&(x.thread===undefined||validMeta(x.thread)))
   &&p.timeline.every(x=>(x.thread===undefined||validMeta(x.thread))&&(!x.event||x.event.knowledge===undefined||typeof x.event.knowledge==='string'&&x.event.knowledge.length<=600&&typeof x.event.knowledgeFor==='string'&&x.event.knowledgeFor.length<=100));
 }
 function threads(p,includeHidden=false){
  const seeds=new Set(linkSet(p).filter(x=>x.kind==='hint').map(x=>x.from));
  return [...p.timeline.filter(x=>(includeHidden||!x.thread?.hidden)&&(x.thread||['hint','pending'].includes(x.event?.kind)||seeds.has(x.id))).map(x=>({x,source:'timeline'})),
   ...p.ideas.filter(x=>x.tag==='Cabo suelto').map(x=>({x,source:'ideas'}))];
 }
 function closure(p,x,upto=Infinity){
  const m=x.thread, c=pos(p,m?.closed);
  if(m){if(m.state==='open'||(!c&&upto===Infinity)||(c&&c<=upto))return {state:m.state,closed:m.closed};return {state:'open',closed:''}}
  const linked=linkSet(p).filter(l=>l.from===x.id&&l.kind==='hint').map(l=>p.timeline.find(t=>t.id===l.to)).filter(Boolean);
  const resolved=linked.filter(y=>pos(p,y.event?.chapterId)>0&&pos(p,y.event?.chapterId)<=upto).sort((a,b)=>pos(p,a.event.chapterId)-pos(p,b.event.chapterId))[0];
  return resolved?{state:'resolved',closed:resolved.event.chapterId}:linked.length&&upto===Infinity?{state:'resolved',closed:''}:{state:'open',closed:''};
 }
 function snapshot(p,who,upto){
  const rows=p.timeline.map((x,i)=>({x,i})).filter(({x})=>pos(p,x.event?.chapterId)>0&&pos(p,x.event.chapterId)<=upto&&arr(x.event.characterIds).includes(who))
   .sort((a,b)=>pos(p,b.x.event.chapterId)-pos(p,a.x.event.chapterId)||b.x.event.start-a.x.event.start||b.i-a.i).map(k=>k.x);
  return {appearance:rows.find(x=>x.event.kind==='scene'),mention:rows.find(x=>x.event.kind==='mention'),knowledge:rows.find(x=>x.event.knowledgeFor===who&&x.event.knowledge),
   pending:rows.filter(x=>!x.thread?.hidden&&['pending','hint'].includes(x.event.kind)&&closure(p,x,upto).state==='open')};
 }
 function create({html:H,btn:B,dialog,project,render,commit,tell,actNarrative}){
 const start='<section id="work" class="editor cardeditor narrative-pane">';
 const chip=s=>'<span class="n-chip">'+H(s)+'</span>';
 const select=(name,label,pairs,current,attr='')=>'<label>'+H(label)+'<select name="'+name+'" '+attr+'>'+pairs.map(([k,v])=>'<option value="'+H(k)+'"'+(k===current?' selected':'')+'>'+H(v)+'</option>').join('')+'</select></label>';
 const input=(name,label,value,max=160)=>'<label>'+H(label)+'<input name="'+name+'" maxlength="'+max+'" required value="'+H(value)+'"></label>';
 const area=(name,label,value,max=30000)=>'<label>'+H(label)+'<textarea name="'+name+'" rows="5" maxlength="'+max+'">'+H(value)+'</textarea></label>';
 const settings=new Map();
 const ui=p=>{if(!settings.has(p.id))settings.set(p.id,{cut:'',ideaState:'',threadKind:''});return settings.get(p.id)};
 const found=(p,id)=>threads(p,true).find(r=>r.x.id===id);
 function editPlan(p,x){
  dialog(x?'Editar capítulo planeado':'Planear capítulo',
   input('title','Título tentativo',x?.title||'')+area('note','¿Qué querés que pase?',x?.note||'',2400),
   'Guardar plan',form=>{
    const title=text(form.get('title')),plans=arr(p.plans);
    if(!title)throw Error('Escribí un título.');
    if(!x&&plans.length>=250)throw Error('Alcanzaste el máximo de capítulos planeados.');
    const item={id:x?.id||V.id(),title,note:text(form.get('note'),2400)};
    commit(p,{plans:x?plans.map(y=>y.id===x.id?item:y):[...plans,item]});render();tell('Plan guardado.');
   });
 }
 function planScreen(p){
  return start+'<div class="n-bar"><h1>Próximos capítulos</h1>'+B('wb-new-plan','Planear capítulo','plus','primary')+'</div>'
   +'<p class="hint">Anotá qué podría pasar más adelante. Estos planes no crean capítulos ni aparecen en el manuscrito.</p>'
   +'<div class="n-records">'+(arr(p.plans).map(x=>'<article class="n-record"><h2>'+H(x.title)+'</h2><p class="n-note">'+H(x.note)
   +'</p><div class="n-bar">'+B('wb-edit-plan','Editar plan','','quiet',x.id)+B('wb-delete-plan','Eliminar plan','','n-danger',x.id)+'</div></article>').join('')||'<p class="hint">Todavía no hay capítulos planeados.</p>')+'</div></section>';
 }
 function editIdea(p,x,isThread){
  const m=x?.thread||{state:'open',closed:''};
  dialog(x?(isThread?'Editar seguimiento':'Editar idea'):isThread?'Nuevo seguimiento':'Nueva idea',
   input('title','Título',x?.title||'')+(isThread?
    select('kind','Tipo',[['cabo','Cabo'],['hint','Presagio']],m.kind||'cabo')+select('from','Capítulo de origen',[['','Sin asignar'],...p.chapters.map(c=>[c.id,c.title])],m.from||'')+select('state','Estado',Object.entries(threadStates),m.state)+select('closed','Capítulo de resolución',[['','Sin asignar'],...p.chapters.map(c=>[c.id,c.title])],m.closed)+select('seed','Hecho donde se sembró la pista',[['','Sin vincular'],...p.timeline.map(e=>[e.id,(e.event?.chapterId?cap(p,e.event.chapterId)+' · ':'')+e.title])],m.seed||''):
    select('state','Estado',Object.entries(ideas),x?.ideaState||'open'))+area('details',isThread?'Qué falta resolver':'Idea, inspiración o notas',x?.details||''),'Guardar',form=>{
    const title=text(form.get('title'));if(!title)throw Error('Escribí un título.');
    if(!x&&p.ideas.length>=500)throw Error('Alcanzaste el máximo de notas.');
    const saved={...(x||V.entry('ideas',title)),title,details:text(form.get('details'),30000)};
    if(isThread){saved.tag='Cabo suelto';saved.thread=readThread(p,form);const seed=form.get('seed'),from=form.get('from');if(p.timeline.some(e=>e.id===seed))saved.thread.seed=seed;if(pos(p,from))saved.thread.from=from;if(form.get('kind')==='hint')saved.thread.kind='hint'}
    else saved.ideaState=has(ideas,form.get('state'))?form.get('state'):'open';
    commit(p,{ideas:x?p.ideas.map(a=>a.id===x.id?saved:a):[...p.ideas,saved]});render();tell(isThread?'Seguimiento guardado.':'Idea guardada.');
   });
 }
 function readThread(p,form){
  const state=has(threadStates,form.get('state'))?form.get('state'):'open',closed=form.get('closed');
  return {state,closed:state!=='open'&&pos(p,closed)?closed:''};
 }
 function ideaScreen(p){
  const u=ui(p),items=p.ideas.filter(x=>x.tag!=='Cabo suelto'&&(!u.ideaState||(x.ideaState||'open')===u.ideaState));
  return start+'<div class="n-bar"><h1>Ideas e inspiración</h1>'+B('wb-new-idea','Nueva idea','plus','primary')+'</div>'
   +select('ideaState','Ver',[['','Todas'],...Object.entries(ideas)],u.ideaState,'data-workbench="ideaState"')
   +'<div class="n-records">'+(items.map(x=>'<article class="n-record">'+chip(ideas[x.ideaState]||ideas.open)+chip(x.tag)+'<h2>'+H(x.title)+'</h2><p class="n-note">'+H(x.details)+'</p>'+'<div class="n-bar">'+B('wb-edit-idea','Editar idea','','quiet',x.id)+B('wb-delete-idea','Eliminar idea','','n-danger',x.id)+'</div></article>').join('')||'<p class="hint">No hay ideas con este filtro.</p>')+'</div></section>';
 }

 function threadScreen(p){
  const u=ui(p), items=threads(p,true), seeds=new Set(linkSet(p).filter(l=>l.kind==='hint').map(l=>l.from));
  const meta=({x,source})=>{
   const seed=source==='ideas'?p.timeline.find(e=>e.id===x.thread?.seed):x;
   const kind=source==='ideas'?(x.thread?.kind||'cabo'):(x.event?.kind==='hint'||seeds.has(x.id)?'hint':'cabo');
   const now=closure(p,x),origin=seed?.event?.chapterId||x.thread?.from;
   const linked=now.state==='resolved'&&source==='timeline'?linkSet(p).filter(l=>l.from===x.id&&l.kind==='hint').map(l=>p.timeline.find(e=>e.id===l.to)).find(e=>e?.event?.chapterId&&e.event.chapterId===now.closed):null;
   return {x,source,seed,kind,now,origin,linked};
  };
  const shown=items.map(meta).filter(r=>!u.threadKind||r.kind===u.threadKind);
  const visible=shown.filter(r=>!r.x.thread?.hidden), archived=shown.filter(r=>r.x.thread?.hidden||r.now.state==='discarded');
  const compactChapter=id=>{const i=pos(p,id);return i?'<span class="thread-chapter" title="'+H(cap(p,id))+'">Cap. '+i+'</span>':''};
  const card=({x,source,seed,kind,now,origin,linked})=>{
   const chapterFrom=compactChapter(origin), chapterTo=compactChapter(now.closed), hidden=Boolean(x.thread?.hidden);
   const quote=seed?.event?.quote, actionJump=quote&&pos(p,seed.event.chapterId)>0;
   const stateHint=now.state==='resolved'?'Sin capítulo de cierre':now.state==='discarded'?'Descartado':'Sin resolución';
   const actions=hidden?B('wb-restore-thread','Volver a seguir','','quiet',x.id):
     B('wb-edit-thread','Editar seguimiento','','quiet',x.id)
      +(actionJump?B('n-jump','Ir al fragmento','','quiet',seed.id):'')
      +(source==='timeline'?B('n-edit-event','Editar hecho','','quiet',x.id):seed?B('n-edit-event','Abrir hecho vinculado','','quiet',seed.id):'')
      +B('wb-remove-thread',source==='timeline'?'Quitar del seguimiento':'Eliminar tarjeta','','n-danger',x.id)
      +(source==='timeline'?B('n-delete-event','Eliminar hecho de Cronología','','n-danger',x.id):'');
   const details=(x.details?'<p class="n-note">'+H(x.details)+'</p>':'')
    +(seed&&source==='ideas'?'<p class="n-note">Sembrado en: '+H(seed.title)+'</p>':'')
    +(quote?'<blockquote>'+H(quote)+'</blockquote>':'')
    +(linked?'<p class="n-note">Resolución: '+H(linked.title)+'</p>':'');
   return '<article class="thread-card" data-thread-id="'+H(x.id)+'"><div class="thread-kind">'+(kind==='hint'?'Presagio':'Cabo')+'</div><h3>'+H(x.title)+'</h3>'
    +'<div class="thread-route"><span>'+(chapterFrom||'Sin capítulo de origen')+'</span><span class="thread-arrow" aria-hidden="true">→</span>'
    +'<span class="thread-destination '+now.state+'">'+(chapterTo||stateHint)+'</span></div>'
    +(details?'<details class="thread-disclosure"><summary>'+(quote?'Nota y cita':'Ver detalles')+'</summary>'+details+'</details>':'')
    +'<details class="thread-menu"><summary title="Acciones" aria-label="Acciones: '+H(x.title)+'"><span aria-hidden="true">⋯</span></summary><div class="thread-menu-list">'+actions+'</div></details></article>';
  };
  const lane=(state,label,empty)=>{
   const rows=visible.filter(r=>r.now.state===state);
   return '<section class="thread-lane '+state+'"><header><h2>'+label+'</h2><span class="thread-count">'+rows.length+'</span></header>'
    +(rows.map(card).join('')||'<p class="hint thread-empty">'+empty+'</p>')+'</section>';
  };
  const filters=[['','Todos'],['hint','Presagios'],['cabo','Cabos']].map(([k,label])=>'<button type="button" data-action="wb-thread-kind" data-id="'+k+'" aria-pressed="'+(u.threadKind===k)+'">'+label+'</button>').join('');
  return start+'<div class="thread-wrap"><div class="thread-head"><div><h1>Presagios y cabos</h1><p class="hint">De dónde sale cada pista y en qué capítulo se resuelve.</p></div>'
   +B('wb-new-thread','Nuevo seguimiento','plus','primary')+'</div><div class="thread-filters" role="group" aria-label="Tipo de seguimiento">'+filters+'</div>'
   +'<div class="thread-board">'+lane('open','Abiertos','No hay seguimientos abiertos.')+lane('resolved','Resueltos','Todavía no hay seguimientos resueltos.')+'</div>'
   +(archived.length?'<details class="thread-archive"><summary>Archivo · '+archived.length+'</summary><div class="thread-board">'+archived.map(card).join('')+'</div></details>':'')
   +'</div></section>';
 }
 function snapshotCard(p,c,upto){
   const m=snapshot(p,c.id,upto);
   const option=(label,event,value)=>'<div class="n-snapshot-row"><b>'+H(label)+'</b><p>'+H(value||event?.title||'Sin registrar para este corte')+'</p>'
    +(event?'<small>'+H(cap(p,event.event.chapterId))+'</small>':'')+(event?.event.quote&&pos(p,event.event.chapterId)>0?B('n-jump','Ver cita','','quiet',event.id):'')+'</div>';
   return '<article class="n-card-detail"><h2>'+H(c.title)+'</h2>'+option('Última aparición',m.appearance)+option('Última mención',m.mention)
    +option('Qué sabe',m.knowledge,m.knowledge?.event.knowledge)+'<div class="n-snapshot-row"><b>Qué quedó pendiente</b>'
    +(m.pending.length?m.pending.map(x=>'<p>'+H(x.title)+' '+(x.event?.quote?B('n-jump','Ver cita','','quiet',x.id):'')+'</p>').join(''):'<p>Sin pendientes registrados.</p>')+'</div></article>';
 }
 function cutoffControl(p){
  const upto=Number(ui(p).cut)||p.chapters.length;
  return select('cut','Leer hasta',p.chapters.map((c,i)=>[String(i+1),c.title]),String(upto),'data-workbench="cut"');
 }
 function characterPane(p,c){
  const upto=Number(ui(p).cut)||p.chapters.length;
  return '<details class="n-card-snapshot" data-snapshot-for="'+H(c.id)+'"><summary>¿Dónde lo dejé?</summary>'+cutoffControl(p)+'<div data-snapshot-output>'+snapshotCard(p,c,upto)+'</div></details>';
 }
 function snapshotScreen(p){
  const upto=Number(ui(p).cut)||p.chapters.length,cards=p.characters.map(c=>snapshotCard(p,c,upto)).join('');
  return start+'<h1>¿Dónde los dejé?</h1><p class="hint">Muestra únicamente los registros del manuscrito disponibles hasta el capítulo elegido.</p>'
   +cutoffControl(p)
   +'<div class="n-snapshot">'+(cards||'<p class="hint">Creá fichas y vinculalas a los hechos para verlas acá.</p>')+'</div></section>';
 }
 function act(action,id){
  const p=project();if(!p)return;
  if(action==='wb-new-plan')return editPlan(p,null);
  if(action==='wb-edit-plan'||action==='wb-delete-plan'){
   const x=arr(p.plans).find(y=>y.id===id);if(!x)return;
   if(action==='wb-edit-plan')return editPlan(p,x);
   return dialog('Eliminar plan','<p>Se quitará «'+H(x.title)+'» de la planificación. No se borra ningún capítulo.</p>','Eliminar',()=>{
    commit(p,{plans:arr(p.plans).filter(y=>y.id!==x.id)});render();tell('Plan eliminado.');
   });
  }
  if(action==='wb-new-idea')return editIdea(p,null,false);
  if(action==='wb-thread-kind'&&['','hint','cabo'].includes(id)){ui(p).threadKind=id;render();return}
  if(action==='wb-new-thread')return editIdea(p,null,true);
  if(action==='wb-delete-idea'){
   const x=p.ideas.find(y=>y.id===id&&y.tag!=='Cabo suelto');if(!x)return;
   return dialog('Eliminar idea','<p>Se quitará la tarjeta «'+H(x.title)+'». No se eliminarán hechos ni cabos.</p>','Eliminar',()=>{
    commit(p,{ideas:p.ideas.filter(y=>y.id!==x.id)});render();tell('Idea eliminada.');
   });
  }
  if(action==='wb-edit-idea'){const x=p.ideas.find(y=>y.id===id&&y.tag!=='Cabo suelto');if(x)editIdea(p,x,false);return}
  if(action==='wb-remove-thread'||action==='wb-restore-thread'){
   const r=found(p,id);if(!r)return;
   if(action==='wb-restore-thread'){
    if(r.source!=='timeline'||!r.x.thread?.hidden)return;
    const restored={...r.x,thread:{...r.x.thread}};delete restored.thread.hidden;
    if(!r.x.thread.manual)delete restored.thread;
    commit(p,{timeline:p.timeline.map(x=>x.id===id?restored:x)});render();tell('Seguimiento recuperado.');return;
   }
   if(r.source==='timeline')return dialog('Quitar del seguimiento','<p>Oculta este presagio o cabo sin borrar su hecho ni sus vínculos de Cronología. Podés recuperarlo en Quitados del seguimiento.</p>','Quitar',()=>{
    const m=closure(p,r.x),previous=r.x.thread;
    commit(p,{timeline:p.timeline.map(x=>x.id===id?{...x,thread:{state:m.state,closed:m.closed,hidden:true,manual:Boolean(previous)}}:x)});render();tell('Quitado del seguimiento.');
   });
   return dialog('Eliminar cabo','<p>Se quitará esta tarjeta de Presagios y cabos. No se modifica el manuscrito.</p>','Eliminar',()=>{
    commit(p,{ideas:p.ideas.filter(x=>x.id!==id)});render();tell('Cabo eliminado.');
   });
  }
  if(action==='wb-edit-thread'){
   const r=found(p,id);if(!r)return;
   if(r.source==='ideas')return editIdea(p,r.x,true);
   const x=r.x,m=closure(p,x);
   return dialog('Seguimiento: '+x.title,select('state','Estado',Object.entries(threadStates),m.state)
    +select('closed','Capítulo de resolución',[['','Sin asignar'],...p.chapters.map(c=>[c.id,c.title])],m.closed),'Guardar seguimiento',form=>{
     commit(p,{timeline:p.timeline.map(y=>y.id===x.id?{...y,thread:readThread(p,form)}:y)});render();tell('Seguimiento guardado.');
    });
  }
 }
 function change(k,v,control){
  const p=project();if(!p||!['cut','ideaState'].includes(k))return;
  ui(p)[k]=v;
  if(k==='cut'){
   const pane=control?.closest?.('[data-snapshot-for]');
   const output=pane?.querySelector('[data-snapshot-output]');
   const c=output&&p.characters.find(x=>x.id===pane.dataset.snapshotFor);
   if(c){output.innerHTML=snapshotCard(p,c,Number(ui(p).cut)||p.chapters.length);return}
  }
  render();
 }
 return {ideaScreen,threadScreen,planScreen,snapshotScreen,characterPane,act,change};
 }
 return {create,isValid,threads,closure,snapshot};
})();
if(typeof module==='object')module.exports=VeyraWorkbench;
