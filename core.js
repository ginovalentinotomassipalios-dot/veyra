'use strict';
const V = (() => {
  const KEY='veyra.workspace.v1';
  const LIMIT=2_500_000;
  const SHELVES={
    characters:{label:'Personajes',singular:'personaje',icon:'persons',fields:[['role','Rol'],['arc','Evolución'],['knows','Qué sabe'],['secrets','Qué oculta']]},
    world:{label:'Universo',singular:'entrada',icon:'world',fields:[['category','Lugar, regla, magia o término'],['canon','Estado del canon','select',['Provisional','Confirmado','Descartado']],['details','Descripción y reglas']]},
    timeline:{label:'Cronología',singular:'evento',icon:'clock',fields:[['when','Cuándo sucede'],['details','Qué pasa y qué cambia']]},
    relationships:{label:'Relaciones',singular:'vínculo',icon:'relation',fields:[['between','Entre quiénes'],['details','Historia y tensiones']]},
    ideas:{label:'Ideas y cabos',singular:'nota',icon:'spark',fields:[['tag','Tipo','select',['Idea','Cabo suelto','Alternativa','Secreto']],['details','Anotaciones']]}
  };
  const id=()=>globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const s=(t,n)=>typeof t==='string'&&t.length<=n;
  const nw=(name='Mi novela')=>({id:id(),name,plans:[],chapters:[chapter('Capítulo 1')],...Object.fromEntries(Object.keys(SHELVES).map(k=>[k,[]]))});
  function chapter(title){return {id:id(),title,status:'Borrador',text:'',summary:'',versions:[]}}
  function entry(key,title){return {id:id(),title,...Object.fromEntries(SHELVES[key].fields.map(([k,,,opts])=>[k,opts?.[0]??'']))}}
  const fresh=()=>({version:1,projects:[]});
  const words=t=>t.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length??0;
  const unique=a=>a.every(x=>s(x?.id,100)&&x.id)&&new Set(a.map(x=>x.id)).size===a.length;
  const fonts={georgia:'Georgia',cambria:'Cambria',palatino:'Palatino Linotype',garamond:'Garamond',times:'Times New Roman',arial:'Arial'};
  function doubleHyphen(text,start,end,insert){
    if(insert!=='-'||start!==end||start<1||text[start-1]!=='-')return null;
    return {from:start-1,to:start,replacement:'—'};
  }
  function guillemets(text,start,end,insert){
    if(start!==end||start<1||(insert!=='<'&&insert!=='>')||text[start-1]!==insert)return null;
    return {from:start-1,to:start,replacement:insert==='<'?'«':'»'};
  }
  function autoCap(text,start,end,insert){
    if(start!==end||typeof insert!=='string'||!/^\p{Ll}\p{M}*$/u.test(insert))return null;
    const line=text.slice(text.lastIndexOf('\n',start-1)+1,start);
    const atStart=/^\s*(?:[—«“"¿¡]\s*)*$/u.test(line);
    if(!atStart&&/\s—\s*$/u.test(line))return null;
    if(!atStart&&/(?:\b(?:Sr|Sra|Srta|Dr|Dra|Ud|Uds|pág|art|núm|etc)\.|\b\p{L}\.)\s+$/iu.test(line))return null;
    if(!atStart&&!/[.!?…](?:[»”"’)]*)\s+(?:[«“"¿¡]\s*)*$/u.test(line))return null;
    const replacement=insert.toLocaleUpperCase('es');
    return replacement===insert?null:{from:start,to:end,replacement};
  }
  function latestOnly(item,date=new Date().toISOString()){return [{id:id(),date,text:item.text,...(item.styles?.length?{styles:item.styles.map(x=>({...x}))}:{})}]}
  function validStyles(item){
   if(item.styles===undefined)return true;
   if(!Array.isArray(item.styles)||item.styles.length>50000)return false;
   let ptr=0;
   return item.styles.every(s=>{
    if(!s||!Number.isInteger(s.start)||!Number.isInteger(s.end)||s.start<ptr||s.end<=s.start||s.end>item.text.length||typeof s.bold!=='boolean'||typeof s.italic!=='boolean')return false;
    const typography={"font":["georgia","cambria","palatino","garamond","times","arial"],"size":["pequeno","normal","grande","muygrande","pt8","pt9","pt10","pt11","pt12","pt14","pt16","pt18","pt20","pt22","pt24","pt28","pt32","pt36","pt48","pt72"],"align":["left","center","right","justify"],"line":["compacto","medio","actual","doble","sencillo","word115","word150","word250","triple"],"indent":["ninguna","suave","libro","word075","word125","word150","word200"]};
    for(const [key,values] of Object.entries(typography))if(s[key]!==undefined&&!values.includes(s[key]))return false;
    if(!s.bold&&!s.italic&&!Object.keys(typography).some(key=>s[key]!==undefined))return false;
    ptr=s.end;return true;
   });
  }
  function persist(store,expected,state){
    const next=JSON.stringify(state);
    parse(next);
    if(store.getItem(KEY)!==expected)throw Error('El guardado cambió en otra pestaña. Descargá un respaldo antes de recargar.');
    if(next!==expected)store.setItem(KEY,next);
    return next;
  }
  const statusList=['Borrador','En revisión','Listo'];
  function valid(project){
    if(!project||!s(project.id,100)||!s(project.name,160)||!Array.isArray(project.chapters)||project.chapters.length>250||!unique(project.chapters))return false;
    if(!project.chapters.every(x=>s(x.title,160)&&statusList.includes(x.status)&&s(x.text,350000)&&validStyles(x)&&s(x.summary,30000)&&Array.isArray(x.versions)&&x.versions.length<=8&&unique(x.versions)&&x.versions.every(v=>s(v.date,40)&&s(v.text,350000)&&validStyles(v))))return false;
    if(project.plans!==undefined&&(!Array.isArray(project.plans)||project.plans.length>250||!unique(project.plans)||!project.plans.every(x=>s(x.title,160)&&x.title.trim()&&s(x.note,2400))))return false;
    const Narrative=typeof VeyraNarrative!=='undefined'?VeyraNarrative:typeof require==='function'?require('./narrative.js'):null;
    const Workbench=typeof VeyraWorkbench!=='undefined'?VeyraWorkbench:typeof require==='function'?require('./workbench.js'):null;
    return Object.entries(SHELVES).every(([k,{fields}])=>Array.isArray(project[k])&&project[k].length<=500&&unique(project[k])&&project[k].every(x=>s(x.title,160)&&fields.every(([n,,type,opts])=>s(x[n],30000)&&(type!=='select'||opts.includes(x[n])))))&&(!Narrative||Narrative.isValid(project))&&(!Workbench||Workbench.isValid(project))&&project.relationships.every(r=>r.edge===undefined||r.edge&&s(r.edge.from,100)&&s(r.edge.to,100)&&r.edge.from!==r.edge.to);
  }
  function parse(raw){
    if(!s(raw,LIMIT))throw Error('El archivo supera el tamaño de esta versión.');
    const a=JSON.parse(raw);
    if(a.version!==1||!Array.isArray(a.projects)||a.projects.length>24||!unique(a.projects)||!a.projects.every(valid))throw Error('No es un respaldo compatible de Veyra.');
    return a;
  }
  function restoreCopy(own,raw){
    const incoming=parse(raw);
    if(!incoming.projects.length)throw Error('El respaldo no contiene novelas.');
    return {version:1,projects:[...own.projects,...incoming.projects.map(p=>({...p,id:id(),name:(p.name+' (copia)').slice(0,160)}))]};
  }
  function move(items,current,delta){
    const i=items.findIndex(a=>a.id===current), j=i+delta;
    if(i<0||j<0||j>=items.length)return items;
    const next=items.slice();[next[i],next[j]]=[next[j],next[i]];return next;
  }
  function find(p,query){
    const fold=x=>x.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es');
    const q=fold(query.trim());if(!q)return [];
    return ['chapters',...Object.keys(SHELVES)].flatMap(key=>p[key].filter(x=>[x.title,...(key==='chapters'?[x.text,x.summary]:SHELVES[key].fields.map(([f])=>x[f]))].some(t=>fold(t).includes(q))).map(x=>({key,id:x.id,title:x.title}))).slice(0,60);
  }
  const asText=p=>[p.name,...p.chapters.map(c=>c.title+'\n\n'+c.text)].join('\n\n'+'─'.repeat(24)+'\n\n');
  return {KEY,LIMIT,SHELVES,id,nw,chapter,entry,fresh,words,valid,parse,restoreCopy,move,find,asText,statusList,fonts,doubleHyphen,guillemets,autoCap,latestOnly,persist};
})();
if(typeof module==='object')module.exports=V;