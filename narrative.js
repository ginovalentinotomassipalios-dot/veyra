'use strict';
const VeyraNarrative=(()=>{
 const ranks={main:'Principal',support:'Secundario'},kinds={scene:'Hecho / aparición',mention:'Solo mención',memory:'Recuerdo',pending:'Pendiente',hint:'Presagio'};
 const trim=(x,n=160)=>String(x??'').trim().slice(0,n), list=(x)=>Array.isArray(x)?x:[], positive=x=>Number.isSafeInteger(x)&&x>0;
 const title=x=>x.title||'Sin nombre', seq=x=>positive(x.event?.num)?x.event.num:null;
 const tag=x=>seq(x)?'#'+String(seq(x)).padStart(2,'0'):'Anterior';
 const chapter=(p,id)=>p.chapters.find(c=>c.id===id);
 const same=(a,b)=>a.toLocaleLowerCase('es')===b.toLocaleLowerCase('es');
 function splitName(value){
  const cleaned=trim(value).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'').replace(/\s+/g,' ');
  const divider=cleaned.indexOf(' ');
  return divider<0?{first:cleaned,last:''}:{first:cleaned.slice(0,divider),last:cleaned.slice(divider+1)};
 }
 function profile(x){
  const m=x?.profile||{};
  return {first:trim(m.first||x?.title,160),last:trim(m.last),rank:m.rank==='main'?'main':'support',age:trim(m.age,40),occupation:trim(m.occupation,180),appearance:trim(m.appearance,3000),origin:trim(m.origin),species:trim(m.species,100)};
 }
 const portraitLimit=100000;
 function isPortrait(src){
  return typeof src==='string'&&src.length<=portraitLimit&&/^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+={0,2}$/.test(src);
 }
 async function makePortrait(file){
  if(!file.size||file.size>12*1024*1024)throw Error('Elegí una imagen de hasta 12 MB.');
  const h=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const png=h.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>h[i]===v);
  const jpg=h.length>=3&&h[0]===255&&h[1]===216&&h[2]===255;
  const webp=h.length>=12&&String.fromCharCode(...h.slice(0,4))==='RIFF'&&String.fromCharCode(...h.slice(8,12))==='WEBP';
  if(!png&&!jpg&&!webp)throw Error('Elegí un archivo PNG, JPG o WebP.');
  let bitmap;
  try{
   bitmap=await createImageBitmap(file);
  }catch{throw Error('No pude abrir el dibujo. Probá guardar una copia en PNG, JPG o WebP.')}
  try{
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});
   if(!ctx)throw Error('No pude preparar el dibujo.');
   for(const [max,quality] of [[600,.84],[540,.76],[450,.72],[340,.64],[240,.58]]){
    const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const src=canvas.toDataURL('image/webp',quality);
    if(isPortrait(src))return src;
   }
   throw Error('No pude reducir el tamaño del dibujo. Probá con una imagen más chica.');
  }finally{bitmap.close();}
 }
 function number(p){return Math.max(positive(p.eventSerial)?p.eventSerial:0,...p.timeline.map(x=>seq(x)||0))+1}
 function records(p,{exact='',limit='',sort='added',who=''}={}){
  const positions=new Map(p.chapters.map((c,i)=>[c.id,i+1]));
  const reveal=x=>positions.get(x.event?.chapterId)??Infinity;
  const where=x=>x.event?.when===null?Infinity:x.event?.when??reveal(x);
  const out=p.timeline.map((x,i)=>({x,i})).filter(({x})=>(!exact||(exact==='unassigned'?!positions.has(x.event?.chapterId):x.event?.chapterId===exact))&&(!limit||reveal(x)<=Number(limit))&&(!who||list(x.event?.characterIds).includes(who)));
  return out.sort((u,v)=>{const a=u.x,b=v.x, fallback=u.i-v.i;
   if(sort==='story')return where(a)-where(b)||(a.event?.position??Infinity)-(b.event?.position??Infinity)||fallback;
   if(sort==='read')return reveal(a)-reveal(b)||fallback;
   return fallback;
  }).map(z=>z.x);
 }
 function findQuotes(text,quote){
  const matches=[];if(!quote)return matches;
  for(let i=text.indexOf(quote);i>=0;i=text.indexOf(quote,i+1))matches.push(i);
  return matches;
 }
 function contextAt(text,quote,start){
  return {before:text.slice(Math.max(0,start-24),start),after:text.slice(start+quote.length,start+quote.length+24)};
 }
 function uniqueAt(text,quote){const all=findQuotes(text,quote);return all.length===1?all[0]:-1}
 function locate(text,quote,start,anchor){
  const all=findQuotes(text,quote);if(!all.length)return -1;
  if(!anchor)return all.length===1&&all[0]===start?start:-1;
  const present=(i,part,before)=>part&&text.slice(before?Math.max(0,i-part.length):i+quote.length,before?i:i+quote.length+part.length)===part;
  const scored=all.map(i=>({i,score:(present(i,anchor.before,true)?anchor.before.length:0)+(present(i,anchor.after,false)?anchor.after.length:0)})).sort((a,b)=>b.score-a.score);
  if(!anchor.before&&!anchor.after)return all.length===1&&all[0]===start?start:-1;
  const best=scored[0],min=Math.min(12,anchor.before.length+anchor.after.length);
  return best.score>=min&&best.score>(scored[1]?.score??-1)?best.i:-1;
 }
 function isValid(p){
  const s=(v,n)=>typeof v==='string'&&v.length<=n;
  const range=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
  if(p.eventSerial!==undefined&&!positive(p.eventSerial))return false;
  if(p.narrativeLinks!==undefined&&(!Array.isArray(p.narrativeLinks)||p.narrativeLinks.length>1000||!p.narrativeLinks.every(x=>x&&s(x.from,100)&&s(x.to,100)&&x.from!==x.to&&['cause','hint'].includes(x.kind))))return false;
  if(!p.characters.every(x=>x.profile===undefined||x.profile&&s(x.profile.first,160)&&s(x.profile.last,160)&&Object.hasOwn(ranks,x.profile.rank)&&s(x.profile.age,40)&&s(x.profile.occupation,180)&&s(x.profile.appearance,3000)&&(x.profile.origin===undefined||s(x.profile.origin,160))&&(x.profile.species===undefined||s(x.profile.species,100))))return false;
  if(!p.characters.every(x=>x.portrait===undefined||isPortrait(x.portrait)))return false;
  const ids=new Set();
  return p.timeline.every(x=>{
   if(x.event===undefined)return true;
   const e=x.event;if(!e||!positive(e.num)||ids.has(e.num))return false;
   ids.add(e.num);
   return s(e.chapterId,100)&&s(e.quote,4000)&&Number.isSafeInteger(e.start)&&e.start>=0&&e.start<=350000&&Object.hasOwn(kinds,e.kind)
   &&(e.when===null||Number.isInteger(e.when)&&range(e.when,0,9999))&&(e.position===null||range(e.position,0.001,10000))
   &&(e.anchor===undefined||e.anchor&&s(e.anchor.before,24)&&s(e.anchor.after,24))&&Array.isArray(e.characterIds)&&e.characterIds.length<=500&&e.characterIds.every(id=>s(id,100));
  });
 }
 function create(api){
 const {html:H,ico,btn,BLAH,dialog,project,selected,render,choose,tell,commit,$}=api;
 const sel=(a,b)=>a===b?' selected':'', chips=(v)=>'<span class="n-chip">'+H(v)+'</span>';
 const opts=(pairs,value)=>pairs.map(([k,v])=>'<option value="'+H(k)+'"'+sel(k,value)+'>'+H(v)+'</option>').join('');
 const dropdown=(name,label,pairs,value,extra='')=>'<label>'+H(label)+'<select name="'+name+'" '+extra+'>'+opts(pairs,value)+'</select></label>';
 const input=(name,label,value='',max=160,req=false)=>'<label>'+H(label)+'<input name="'+name+'" maxlength="'+max+'" value="'+H(value)+'"'+(req?' required':'')+'></label>';
 const area=(name,label,value='',max=3000)=>'<label>'+H(label)+'<textarea name="'+name+'" rows="3" maxlength="'+max+'">'+H(value)+'</textarea></label>';
 const numeric=(name,label,value,min,max,step)=>'<label>'+H(label)+'<input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+H(value??'')+'"></label>';
 const start='<section id="work" class="editor cardeditor narrative-pane">';
 let rank='main', byProject=new Map(), currentCard='', editorReturn=null;
 const settings=p=>{if(!byProject.has(p.id))byProject.set(p.id,{exact:'',mode:'universal',personalWho:''});return byProject.get(p.id)};
 function fromEditor(which){
  const p=project(), c=selected(), t=$('manuscript');
  if(!p||!c||!t)return;
  const a=t.selectionStart||0,b=t.selectionEnd||0,raw=t.value.slice(a,b),quote=raw.trim();
  if(which==='event'&&!quote){tell('Seleccioná una frase del manuscrito primero.');return}
  if(quote.length>4000){tell('Seleccioná una cita de hasta 4.000 caracteres.');return}
  editorReturn={t,a,b,top:t.scrollTop,left:t.scrollLeft,dir:t.selectionDirection};
  if(which==='event')return openEvent(p,null,{chapterId:c.id,quote,start:a+raw.indexOf(quote),anchor:contextAt(t.value,quote,a+raw.indexOf(quote))});
  return openCharacter(p,null,quote&&quote.length<=120&&!quote.includes('\n')?quote:'',true);
 }
 function restoreEditor(){
  const m=editorReturn;editorReturn=null;if(!m||!m.t.isConnected)return;
  m.t.focus({preventScroll:true});m.t.setSelectionRange(m.a,m.b,m.dir);m.t.scrollTop=m.top;m.t.scrollLeft=m.left;
 }
 function openCharacter(p,x,prefill='',fromWriting=false){
  const q=x?profile(x):{...splitName(prefill),rank:'support',age:'',occupation:'',appearance:''};
  dialog(x?'Editar ficha':'Nueva ficha de personaje','<div class="n-grid">'+input('first','Nombre',q.first,160,true)+input('last','Apellido',q.last,60)
  +input('age','Edad',q.age,40)+dropdown('rank','Importancia',Object.entries(ranks),q.rank)
  +input('role','Rol narrativo',x?.role,160)+input('occupation','Ocupación / qué hace',q.occupation,180)+input('origin','Origen / de dónde es',q.origin)+input('species','Naturaleza',q.species,100)+'</div>'
  +area('appearance','Descripción física',q.appearance)+area('arc','Evolución',x?.arc,30000)+area('knows','Qué sabe',x?.knows,30000)+area('secrets','Qué oculta',x?.secrets,30000),
  'Guardar ficha',form=>{
   const first=trim(form.get('first'),160),last=trim(form.get('last'),59),name=[first,last].filter(Boolean).join(' ');
   if(!first)throw Error('Escribí un nombre.');if(name.length>160)throw Error('Nombre y apellido juntos deben tener hasta 160 caracteres.');if(p.characters.some(c=>c.id!==x?.id&&same(c.title,name)))throw Error('Ya existe una ficha con ese nombre.');
   if(!x&&p.characters.length>=500)throw Error('No hay lugar para más fichas en esta novela.');
   const c={...(x||V.entry('characters',name)),title:name,role:trim(form.get('role'),160),arc:trim(form.get('arc'),30000),knows:trim(form.get('knows'),30000),secrets:trim(form.get('secrets'),30000),
    profile:{first,last,rank:form.get('rank')==='main'?'main':'support',age:trim(form.get('age'),40),occupation:trim(form.get('occupation'),180),appearance:trim(form.get('appearance'),3000),origin:trim(form.get('origin')),species:trim(form.get('species'),100)}};
   commit(p,{characters:x?p.characters.map(old=>old.id===x.id?c:old):[...p.characters,c]});
   currentCard=c.id;rank=c.profile.rank;if(!fromWriting)render();tell('Ficha guardada.');
  });
 }

 function openEvent(p,x,origin){
  const e=x?.event||{}, read=origin||{chapterId:e.chapterId||'',quote:e.quote||'',start:e.start||0,anchor:e.anchor};
  const n=p.chapters.findIndex(c=>c.id===read.chapterId)+1;
  const selectedIds=new Set(list(e.characterIds));
  const knowledgeCandidates=[['','Sin asignar'],...p.characters.map(c=>[c.id,title(c)])];
  const checks=p.characters.map(c=>'<label class="n-check"><input type="checkbox" name="people" value="'+H(c.id)+'"'+(selectedIds.has(c.id)?' checked':'')+'> '+H(title(c))+'</label>').join('');
  dialog(x?'Editar registro: '+x.title:'Registrar hecho',
    input('title','Hecho',x?.title,160,true)
    +(read.quote?'<div class="n-cite"><b>'+H(chapter(p,read.chapterId)?.title||'Cita original')+'</b><blockquote>'+H(read.quote)+'</blockquote></div>':
     dropdown('chapter','Capítulo donde se cuenta',[['','Sin asignar'],...p.chapters.map(c=>[c.id,c.title])],read.chapterId))
    +'<div class="n-grid">'+dropdown('kind','Tipo de registro',Object.entries(kinds),e.kind||'scene')
    +numeric('when','Ocurre en cap. (0 = antes del 1)',e.when===null?'':e.when??(n||''),0,9999,1)
    +numeric('position','Posición (opcional)',e.position,0.001,10000,'any')+'</div>'
    +'<fieldset class="n-people"><legend>Etiquetas de personaje</legend>'+(checks||'<small>No hay fichas todavía.</small>')+'</fieldset>'
    +'<details class="n-new"><summary>Crear un personaje rápido</summary><div class="n-grid">'+input('quick','Nombre o nombre completo')
    +dropdown('quickRank','Importancia',Object.entries(ranks),'support')+input('quickRole','Rol narrativo')+'</div></details>'
    +'<details class="n-new"><summary>Qué aprendió un personaje</summary>'+dropdown('knowledgeFor','Personaje',knowledgeCandidates,e.knowledgeFor||'')+area('knowledge','Qué sabe desde este hecho',e.knowledge||'',600)+'</details>'
    +(x&&read.quote&&chapter(p,read.chapterId)?'<details class="n-new"><summary>Reemplazar cita</summary><p class="hint">Copiá un fragmento que aparezca una sola vez en el mismo capítulo. En blanco conserva la cita actual.</p>'+area('newQuote','Cita nueva','',4000)+'</details>':'')
    +area('description','Notas del hecho',x?.details,30000)+linkedDetails(p,x),
    x?'Guardar cambios':'Registrar',form=>{
     const name=trim(form.get('title'));if(!name)throw Error('Escribí el hecho.');
     if(!x&&p.timeline.length>=500)throw Error('Alcanzaste el máximo de registros de esta novela.');
     const kind=form.get('kind');if(!Object.hasOwn(kinds,kind))throw Error('Elegí un tipo.');
     const chapterId=read.quote?read.chapterId:trim(form.get('chapter'),100);
     if(chapterId&&!chapter(p,chapterId))throw Error('El capítulo ya no está disponible.');
     const whenRaw=trim(form.get('when'),20),posRaw=trim(form.get('position'),30);
     const when=whenRaw?Number(whenRaw):null, position=posRaw?Number(posRaw):null;
     if(when!==null&&(!Number.isInteger(when)||when<0||when>9999)||position!==null&&(!Number.isFinite(position)||position<0.001||position>10000))throw Error('Revisá el orden del hecho.');
     const characterIds=new Set(form.getAll('people').filter(id=>p.characters.some(c=>c.id===id)));
     let characters=p.characters;const quick=trim(form.get('quick'));
     if(quick){
      let known=characters.find(c=>same(c.title,quick));
      if(!known){
       if(characters.length>=500)throw Error('No hay lugar para más fichas.');
       known={...V.entry('characters',quick),role:trim(form.get('quickRole')),
        profile:{first:quick,last:'',age:'',occupation:'',appearance:'',rank:form.get('quickRank')==='main'?'main':'support'}};
       characters=[...characters,known];
      }
      characterIds.add(known.id);
     }
     const knowledge=trim(form.get('knowledge'),600);
     const knownPerson=form.get('knowledgeFor');
      const orphanedNote=Boolean(e.knowledge&&!e.knowledgeFor);
      const knowledgeFor=knowledge?(p.characters.some(c=>c.id===knownPerson)?knownPerson:!orphanedNote&&characterIds.size===1?[...characterIds][0]:''):'';
      if(knowledge&&!knowledgeFor&&!orphanedNote)throw Error('Elegí el personaje que aprendió ese dato.');
     if(knowledgeFor)characterIds.add(knowledgeFor);
     const replacement=trim(form.get('newQuote'),4000);let quote=read.quote,start=read.start,anchor=read.anchor;
     if(x&&replacement){
      const text=chapter(p,chapterId)?.text||'';start=uniqueAt(text,replacement);
      if(start<0)throw Error('La cita nueva no está en ese capítulo o aparece más de una vez.');
      quote=replacement;anchor=contextAt(text,quote,start);
     }
     const num=seq(x||{})||number(p);
     const saved={...(x||V.entry('timeline',name)),title:name,details:trim(form.get('description'),30000),
      event:{num,chapterId,quote,start,anchor,kind,when,position,characterIds:[...characterIds],knowledge,knowledgeFor}};
     const timeline=x?p.timeline.map(a=>a.id===x.id?saved:a):[...p.timeline,saved];
     commit(p,{timeline,eventSerial:Math.max(p.eventSerial||0,num),characters});
     if(!origin)render();tell('Registro guardado en Cronología.');
    });
 }
 function portraitCard(c,editable=true){
  const has=isPortrait(c.portrait);
  const initials=title(c).trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]||"").join("").toLocaleUpperCase("es");
  return '<div class="n-portrait"><figure>'+(has?'<img alt="'+H('Retrato de '+title(c))+'" src="'+H(c.portrait)+'">':'<span aria-hidden="true">'+H(initials)+'</span>')+'</figure>'+(editable?'<div class="n-portrait-actions"><label class="n-portrait-file"><input type="file" class="sr-only" accept="image/png,image/jpeg,image/webp" data-portrait-for="'+H(c.id)+'" aria-label="'+(has?'Cambiar dibujo':'Cargar dibujo')+'"><span>'+(has?'Cambiar dibujo':'Cargar dibujo')+'</span></label>'+(has?BLAH('n-remove-portrait','Quitar dibujo','','',c.id):'')+'</div>':'')+'</div>';
 }
 if(typeof document!=='undefined')document.addEventListener('change',async e=>{
  const field=e.target, id=field?.dataset?.portraitFor;
  if(!id)return;
  const p=project(), previous=p?.characters.find(x=>x.id===id),file=field.files?.[0];
  if(!file||!previous)return;
  field.disabled=true;
  try{
   const portrait=await makePortrait(file);
   if(!field.isConnected||project()!==p)return;
   const current=p.characters.find(x=>x.id===id);
   if(!current||current.portrait!==previous.portrait)return;
   commit(p,{characters:p.characters.map(x=>x.id===id?{...x,portrait}:x)});
   render();tell('Dibujo de perfil guardado.');
  }catch(error){tell(error.message||'No se pudo guardar el dibujo.');}
  finally{field.value='';field.disabled=false;}
 });
 const fact=(label,value)=>value?'<div><dt>'+H(label)+'</dt><dd>'+H(value)+'</dd></div>':'';
 function idCard(c,editable=false){
  const q=profile(c);
   const role=trim(c.role);
   const facts=fact('Edad',q.age)+fact('Origen',q.origin)+fact('Naturaleza',q.species);
  return '<article class="n-id-card" aria-label="Credencial del personaje"><header class="n-id-heading"><span class="eyebrow">Ficha de personaje</span>'+(editable?BLAH('n-edit-card','Editar ficha','','',c.id):'')+'</header>'
    +'<div class="n-id-body">'+portraitCard(c,editable)+'<div class="n-id-copy"><h2>'+H(title(c))+'</h2>'
    +(role&&!/^(?:protagonistas?|principales|principal)$/i.test(role)?'<div class="n-id-role">'+chips(role)+'</div>':'')
    +(facts?'<dl class="n-id-facts">'+facts+'</dl>':'')+'</div></div></article>';
 }
 function cards(p,below=()=>'' ){
  const visible=p.characters.filter(x=>profile(x).rank===rank);
  const c=visible.find(x=>x.id===currentCard)||visible[0];if(c)currentCard=c.id;
  const tabs='<div class="n-bar n-character-views" role="group" aria-label="Vistas de personajes">'+[['main','Principales'],['support','Secundarios'],['all','Todos']].map(([key,label])=>
   '<button type="button" data-action="n-rank" data-id="'+key+'" aria-pressed="'+(rank===key)+'" class="'+(rank===key?'primary':'quiet')+'">'+label+'</button>').join('')+'</div>';
  const heading=start+'<div class="n-bar"><h1>Personajes</h1>'+BLAH('n-new-card','Nueva ficha','plus','primary')+'</div>';
  if(rank==='all')return heading+tabs+'<div class="n-id-gallery" aria-label="Credenciales de todos los personajes">'+
   (p.characters.map(x=>idCard(x)).join('')||'<p class="hint">Todavía no hay fichas.</p>')+'</div></section>';
  const cards=visible.map(x=>BLAH('n-card',title(x),'','entry'+(c?.id===x.id?' current':''),x.id)).join('')||'<p class="hint">Todavía no hay fichas aquí.</p>';
  let detail='<p class="hint">Creá una ficha para empezar.</p>';
  if(c){
   const q=profile(c), matches=records(p,{who:c.id}).reverse(), last=matches.find(x=>x.event?.kind==='scene'), mention=matches.find(x=>x.event?.kind==='mention');
   const extras=fact('Qué sabe',c.knows)+fact('Qué oculta',c.secrets)
    +fact('Última aparición registrada',last?tag(last)+' · '+last.title:'')+fact('Última mención registrada',mention?tag(mention)+' · '+mention.title:'');
   detail='<div class="n-profile-top">'+idCard(c,true)
    +(q.appearance||q.occupation?'<section class="n-profile-notes" aria-label="Descripción y ocupación">'+(q.appearance?'<dl class="n-id-appearance">'+fact('Descripción física',q.appearance)+'</dl>':'')
    +(q.occupation?'<dl class="n-occupation">'+fact('Ocupación',q.occupation)+'</dl>':'')+'</section>':'')+'</div>'
    +'<div class="n-arc">'
    +'<label for="characterArc">Evolución</label><textarea id="characterArc" rows="4" maxlength="30000" data-arc-for="'+H(c.id)+'" placeholder="Cómo cambia a lo largo de la historia…">\n'+H(c.arc||'')+'</textarea></div>'
    +'<div class="n-id-footer">'+(extras?'<details class="n-id-extras"><summary>Notas y apariciones</summary><dl>'+extras+'</dl></details>':'')
    +BLAH('n-person-events','Ver cronología','','quiet',c.id)+BLAH('n-delete-card','Eliminar personaje','','n-delete-card',c.id)+'</div>';
  }
  return heading+tabs+'<div class="n-card-layout"><aside>'+cards+'</aside><div class="n-card-stack"><div class="n-card-detail">'+detail+'</div>'+(c?below(p,c):'')+'</div></div></section>';
 }

 const ordinal=n=>'#'+String(n).padStart(2,'0');
 function linkedDetails(p,x){
  if(!x)return '';
  const entries=list(p.narrativeLinks).filter(l=>l.from===x.id||l.to===x.id).map(l=>{
   const outgoing=l.from===x.id, other=p.timeline.find(a=>a.id===(outgoing?l.to:l.from));
   if(!other)return '';
   const label=outgoing?(l.kind==='cause'?'Provoca: ':'Anticipa: '):(l.kind==='cause'?'Consecuencia de: ':'Presagio previo: ');
   return '<p class="n-link">'+H(label+other.title)+'</p>';
  }).join('');
  return entries?'<details class="n-new"><summary>Vínculos de este hecho</summary>'+entries+'</details>':'';
 }
 function timeline(p){
  const ui=settings(p), personal=ui.mode==='personal';
  const chosen=personal?(p.characters.find(c=>c.id===ui.personalWho)||p.characters[0]):null;
  const numbers=new Map(records(p,{sort:'story'}).map((x,i)=>[x.id,ordinal(i+1)]));
  const existing=personal&&!chosen?[]:records(p,{exact:ui.exact,sort:'story',who:chosen?.id||''});
  const modeButton=(id,label)=>'<button type="button" data-action="n-time-view" data-id="'+id+'" aria-pressed="'+(ui.mode===id)+'" class="'+(ui.mode===id?'primary':'quiet')+'">'+label+'</button>';
  const modes='<div class="n-bar" role="group" aria-label="Vista de cronología">'+modeButton('universal','Cronología universal')+modeButton('personal','Por personaje')+'</div>';
  const peopleFilter=personal?(chosen?dropdown('who','Elegí un personaje',p.characters.map(c=>[c.id,title(c)]),chosen.id,'data-narrative="who"'):'<p class="hint">Creá una ficha en Personajes para ver su cronología.</p>'):'';
  const action=(a,label,icon,id)=>'<button type="button" class="n-event-action" data-action="'+a+'" data-id="'+H(id)+'" aria-label="'+H(label)+'" title="'+H(label)+'">'+ico(icon)+'</button>';
  const one=x=>{
   const e=x.event,c=chapter(p,e?.chapterId);
   return '<article class="n-record n-event-row"><span class="n-event-number">'+numbers.get(x.id)+'</span>'
    +'<div class="n-event-body"><h2>'+H(x.title)+'</h2>'+(x.details?'<p class="n-note">'+H(x.details)+'</p>':'')
    +(e?.quote?'<details class="n-event-quote"><summary>Ver cita</summary><blockquote>'+H(e.quote)+'</blockquote></details>':'')+'</div>'
    +'<div class="n-event-actions">'+(c&&e?.quote?action('n-jump','Ir al fragmento','fragment',x.id):'')+action('n-edit-event','Editar registro','pen',x.id)
    +action('n-delete-event','Borrar registro','trash',x.id)+'</div></article>';
  };
  return start+'<div class="n-bar"><h1>Cronología</h1>'+BLAH('n-new-event','Nuevo registro','plus','primary')
   +(p.timeline.length>1?BLAH('n-link','Vincular hechos','','quiet'):'')+'</div>'+modes+'<div class="n-grid n-filters n-event-filters">'
   +dropdown('exact','Solo este capítulo',[['','Todos'],...p.chapters.map(c=>[c.id,c.title]),['unassigned','Sin capítulo']],ui.exact,'data-narrative="exact"')
   +peopleFilter+'</div><div class="n-records">'+(existing.map(one).join('')||'<p class="hint">No hay registros para esta vista.</p>')+'</div></section>';
 }
 function openLink(p){
  const items=records(p,{sort:'story'}).map((x,i)=>[x.id,ordinal(i+1)+' · '+x.title]);
  if(items.length<2){tell('Necesitás dos hechos visibles para vincularlos.');return}
  dialog('Consecuencias y presagios',dropdown('from','Hecho de origen',items,items[0][0])+dropdown('to','Hecho relacionado',items,items[1][0])
    +dropdown('kind','Conexión',[['cause','Provoca una consecuencia'],['hint','Anticipa un hecho (foreshadow)']],'cause'),'Vincular',form=>{
     const from=form.get('from'),to=form.get('to'),kind=form.get('kind'),links=list(p.narrativeLinks);
     if(from===to||!items.some(x=>x[0]===from)||!items.some(x=>x[0]===to)||!['cause','hint'].includes(kind))throw Error('Elegí dos hechos distintos.');
     if(links.some(x=>x.from===from&&x.to===to&&x.kind===kind))throw Error('Ese vínculo ya existe.');
     commit(p,{narrativeLinks:[...links,{from,to,kind}]});render();
    });
 }
 function act(action,id){
  if(action==='n-cite')return fromEditor('event');
  if(action==='n-cite-card')return fromEditor('character');
  const p=project();if(!p)return;
  if(action==='n-rank'){rank=id;render();return}
  if(action==='n-card'){currentCard=id;render();return}
  if(action==='n-new-card')return openCharacter(p,null);
  if(action==='n-edit-card'){const c=p.characters.find(x=>x.id===id);if(c)openCharacter(p,c);return}
  if(action==='n-delete-card'){
   const c=p.characters.find(x=>x.id===id);if(!c)return;
   dialog('Eliminar personaje','<p class="n-delete-confirm">¿Eliminar la ficha de <strong>'+H(title(c))+'</strong>? Se quitarán el retrato y las notas de la ficha. No se puede deshacer.</p><p>El manuscrito y los hechos se conservan. Se quitan las etiquetas de este personaje y sus vínculos del mapa pasan a ser notas.</p>','Eliminar personaje',()=>{
    if(project()!==p||!p.characters.some(x=>x.id===id))return;
    const timeline=p.timeline.map(x=>{
     const e=x.event;if(!e||!list(e.characterIds).includes(id)&&e.knowledgeFor!==id)return x;
     return {...x,event:{...e,characterIds:list(e.characterIds).filter(who=>who!==id),...(e.knowledgeFor===id?{knowledgeFor:''}:{})}};
    });
    const relationships=p.relationships.map(r=>{
     if(r.edge?.from!==id&&r.edge?.to!==id)return r;
     const {edge,...note}=r;
     const names=[edge.from,edge.to].map(who=>p.characters.find(x=>x.id===who)).filter(Boolean).map(title).join(' / ');
     const between=[names,note.between].filter(Boolean).join(' · ');
     return {...note,between:between.length<=30000?between:note.between};
    });
    commit(p,{characters:p.characters.filter(x=>x.id!==id),timeline,relationships});
    if(currentCard===id)currentCard='';
    const ui=settings(p);if(ui.who===id)ui.who='';if(ui.personalWho===id)ui.personalWho='';
    render();tell('Personaje eliminado.');
   });
   $('modalCancel')?.focus?.();return;
  }
  if(action==='n-remove-portrait'){
   const c=p.characters.find(x=>x.id===id);if(!c||!isPortrait(c.portrait))return;
   return dialog('Quitar dibujo de perfil','<p>Solo se quita el dibujo de esta ficha. El archivo original no se modifica.</p>','Quitar dibujo',()=>{
    commit(p,{characters:p.characters.map(x=>{if(x.id!==id)return x;const next={...x};delete next.portrait;return next;})});
    render();tell('Dibujo quitado.');
   });
  }
  if(action==='n-time-view'&&['universal','personal'].includes(id)){settings(p).mode=id;render();return}
  if(action==='n-person-events'){Object.assign(settings(p),{mode:'personal',personalWho:id,exact:''});choose('timeline');return}
  if(action==='n-new-event')return openEvent(p,null);
  if(action==='n-link')return openLink(p);
  const x=p.timeline.find(c=>c.id===id);if(!x)return;
  if(action==='n-edit-event')return openEvent(p,x);
  if(action==='n-delete-event'){
   return dialog('Borrar registro: '+x.title,'<p>Se quitará el hecho de todas las vistas junto con sus vínculos. No se modificará el manuscrito.</p>','Borrar',()=>{
    commit(p,{timeline:p.timeline.filter(y=>y.id!==id),narrativeLinks:list(p.narrativeLinks).filter(l=>l.from!==id&&l.to!==id)});render();tell('Registro borrado.');
   });
  }
  if(action==='n-jump'){
   const e=x.event,c=chapter(p,e?.chapterId);if(!c)return tell('El capítulo ya no está disponible.');
   const at=locate(c.text,e.quote,e.start,e.anchor);if(at<0)return tell('La cita ya no coincide con el manuscrito o se repite. La copia del registro sigue disponible.');
   choose('chapters',c.id);const area=$('manuscript');if(!area)return;
   area.focus({preventScroll:true});area.setSelectionRange(at,at+e.quote.length);
   const lines=c.text.slice(0,at).split('\n').length-1;const lineHeight=parseFloat(globalThis.getComputedStyle?.(area).lineHeight)||30;
   area.scrollTop=Math.max(0,lines*lineHeight-area.clientHeight/3);
  }
 }
 return {cards,timeline,act,restoreEditor,filter:(k,v)=>{const p=project();if(!p)return;const ui=settings(p);if(k==='exact')ui.exact=v;else if(k==='who'&&ui.mode==='personal'&&p.characters.some(c=>c.id===v))ui.personalWho=v;else return;render()}};
 }
 return {create,records,profile,number,locate,contextAt,isValid,splitName};
})();
if(typeof module==='object')module.exports=VeyraNarrative;
