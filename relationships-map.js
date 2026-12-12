'use strict';
const VeyraGraph=(()=>{
 const E=p=>p.relationships||[],C=p=>p.characters||[],get=(p,id)=>C(p).find(c=>c.id===id);
 const edge=(p,r)=>r.edge&&r.edge.from!==r.edge.to&&get(p,r.edge.from)&&get(p,r.edge.to)?r.edge:null;
 const short=(s,n)=>{let a=Array.from(String(s??''));return a.length>n?a.slice(0,n-1).join('')+'…':a.join('')};
 function create(api){
 const {html:H,btn,dialog,project,render,tell,commit}=api,filters=new Map();
 const options=(pairs,id)=>pairs.map(([v,label])=>'<option value="'+H(v)+'"'+(v===id?' selected':'')+'>'+H(label)+'</option>').join('');
 function graph(p,focus){
  const chars=C(p), edges=E(p).map(r=>({r,e:edge(p,r)})).filter(x=>x.e);
  const ordered=focus?[focus,...new Set(edges.filter(x=>x.e.from===focus||x.e.to===focus).map(x=>x.e.from===focus?x.e.to:x.e.from))]:[...new Set([...edges.flatMap(x=>[x.e.from,x.e.to]),...chars.map(c=>c.id)])];
  const ids=ordered.slice(0,12),nodes=new Map();
  if(!ids.length)return '<p class="hint">Creá personajes y vinculalos para armar el mapa.</p>';
  const ring=focus?ids.slice(1):ids;if(focus)nodes.set(focus,{x:400,y:245});
  ring.forEach((id,i)=>{const a=-Math.PI/2+i*2*Math.PI/ring.length,c=ring.length===1&&!focus;nodes.set(id,{x:c?400:400+Math.cos(a)*295,y:c?245:245+Math.sin(a)*176})});
  const groups=new Map();
  const shapes=edges.filter(({e})=>nodes.has(e.from)&&nodes.has(e.to)&&(!focus||e.from===focus||e.to===focus)).map(({r,e})=>{
   const [f,t]=[e.from,e.to].sort(),a=nodes.get(f),b=nodes.get(t),k=JSON.stringify([f,t]),i=groups.get(k)||0;groups.set(k,i+1);
   const d=Math.hypot(b.x-a.x,b.y-a.y)||1,offset=i===0?0:Math.ceil(i/2)*(i%2?1:-1);
   const x=(a.x+b.x)/2-(b.y-a.y)/d*18*offset,y=(a.y+b.y)/2+(b.x-a.x)/d*18*offset,tx=(a.x+b.x+2*x)/4,ty=(a.y+b.y+2*y)/4-4;
   return '<g><title>'+H(get(p,e.from).title+' / '+get(p,e.to).title+': '+r.title)+'</title><path d="M '+a.x+' '+a.y+' Q '+x+' '+y+' '+b.x+' '+b.y+'" fill="none" stroke="var(--accent)" opacity=".65"/><text x="'+tx+'" y="'+ty+'" text-anchor="middle" font-size="12" fill="var(--ink)" stroke="var(--surface)" stroke-width="4" paint-order="stroke">'+H(short(r.title,24))+'</text></g>';
  }).join('');
  const marks=ids.map(id=>{const {x,y}=nodes.get(id),label=get(p,id).title;return '<g><title>'+H(label)+'</title><rect x="'+(x-66)+'" y="'+(y-15)+'" width="132" height="30" rx="12" fill="var(--panel)" stroke="var(--accent)"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="var(--ink)" font-size="13">'+H(short(label,17))+'</text></g>'}).join('');
  return '<svg class="rel-map" viewBox="0 0 800 490" width="100%" role="img" aria-label="Mapa de relaciones. Las mismas relaciones están en la lista.">'+shapes+marks+'</svg>'+(ordered.length>12?'<p class="hint">El mapa muestra hasta 12 personajes a la vez. Elegí uno para explorar sus conexiones.</p>':'');
 }
 function open(p,r){
  const current=edge(p,r||{}),pairs=[['','Sin elegir'],...C(p).map(c=>[c.id,c.title])];
  const field=(n,label,id)=>'<label>'+label+'<select name="'+n+'">'+options(pairs,id)+'</select></label>';
  dialog(r?'Editar relación':'Nueva relación','<label>Título<input name="title" required maxlength="160" value="'+H(r?.title||'')+'"></label>'+field('from','Primer personaje',current?.from)+field('to','Segundo personaje',current?.to)+'<p class="hint">Elegí dos personajes para que aparezca en el mapa. Si todavía no tienen ficha, podés guardar la relación como nota.</p><label>Entre quiénes (nota opcional)<input name="between" maxlength="30000" value="'+H(r?.between||'')+'"></label><label>Historia y tensiones<textarea name="details" maxlength="30000" rows="4">'+H(r?.details||'')+'</textarea></label>','Guardar relación',f=>{
   const title=String(f.get('title')||'').trim(),from=String(f.get('from')||''),to=String(f.get('to')||'');
   if(!title||title.length>160)throw Error('Escribí un título de hasta 160 caracteres.');
   if((from||to)&&(!get(p,from)||!get(p,to)||from===to))throw Error('Elegí dos personajes distintos o dejá ambas opciones vacías.');
   if(!r&&E(p).length>=500)throw Error('Alcanzaste el máximo de 500 relaciones.');
   const next={...(r||V.entry('relationships',title)),title,between:String(f.get('between')||'').slice(0,30000),details:String(f.get('details')||'').slice(0,30000)};
   if(from&&to)next.edge={from,to};else delete next.edge;
   commit(p,{relationships:r?E(p).map(x=>x.id===r.id?next:x):[...E(p),next]});render();tell('Relación guardada.');
  });
 }
 function view(p){
  const focus=get(p,filters.get(p.id))?.id||'',chars=C(p);
  const rows=E(p).map(r=>{const e=edge(p,r);if(focus&&(!e||e.from!==focus&&e.to!==focus))return '';
   const names=e?get(p,e.from).title+' ↔ '+get(p,e.to).title:r.between||'Nota sin personajes vinculados';
   return '<article class="n-record"><h2>'+H(r.title)+'</h2><p class="hint">'+H(names)+'</p>'+(e&&r.between?'<p>'+H(r.between)+'</p>':'')+(r.details?'<p class="n-note">'+H(r.details)+'</p>':'')+btn('g-edit','Editar relación','','quiet',r.id)+'</article>';
  }).join('');
  return '<section id="work" class="editor cardeditor narrative-pane"><div class="n-bar"><h1>Relaciones</h1>'+btn('g-new','Nueva relación','plus','primary')+'</div><label>Explorar desde un personaje<select data-graph="focus">'+options([['','Todos'],...chars.map(c=>[c.id,c.title])],focus)+'</select></label>'+graph(p,focus)+'<div class="n-records" aria-label="Lista de relaciones">'+(rows||'<p class="hint">No hay relaciones para mostrar.</p>')+'</div></section>';
 }
 return {render:view,act(action,id){const p=project();if(!p)return;if(action==='g-new')open(p,null);if(action==='g-edit'){const r=E(p).find(x=>x.id===id);if(r)open(p,r)}},change(k,v){const p=project();if(p&&k==='focus'){filters.set(p.id,get(p,v)?.id||'');render()}}};
 }
 return {create};
})();
if(typeof module==='object')module.exports=VeyraGraph;
