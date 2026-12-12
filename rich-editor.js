'use strict';
const VeyraRich=(()=>{
 const W=new WeakMap(),D=new WeakSet(),chapters=new Map(),BLOCK=new Set(['DIV','P','LI','UL','OL','PRE','BLOCKQUOTE','H1','H2','H3','H4','H5','H6']);
 const norm=x=>String(x??'').replace(/\r\n?/g,'\n'),H=x=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const typography={"font":["georgia","cambria","palatino","garamond","times","arial"],"size":["pequeno","normal","grande","muygrande","pt8","pt9","pt10","pt11","pt12","pt14","pt16","pt18","pt20","pt22","pt24","pt28","pt32","pt36","pt48","pt72"],"align":["left","center","right","justify"],"line":["compacto","medio","actual","doble","sencillo","word115","word150","word250","triple"],"indent":["ninguna","suave","libro","word075","word125","word150","word200"]};
 const formatKeys=Object.keys(typography),paragraphKeys=['align','line','indent'];
 const scoped=(r,keys=formatKeys)=>keys.some(k=>typography[k].includes(r?.[k]));
 const eq=(a,b)=>!!a?.bold===!!b?.bold&&!!a?.italic===!!b?.italic&&formatKeys.every(k=>a?.[k]===b?.[k]);
 const clamp=(i,n)=>Math.max(0,Math.min(n,Math.trunc(Number(i))||0));
 function normalStyle(r){
  const safe={bold:r?.bold===true,italic:r?.italic===true};
  for(const k of formatKeys)if(typography[k].includes(r?.[k]))safe[k]=r[k];
  return safe;
 }
 function add(out,start,end,r){
  const style=normalStyle(r);
  if(end<=start||(!style.bold&&!style.italic&&!scoped(style)))return;
  const p=out.at(-1);if(p&&p.end===start&&eq(p,style))p.end=end;else out.push({start,end,...style});
 }
 function clean(text,styles){
  const out=[];for(const r of (Array.isArray(styles)?styles:[]).filter(r=>r&&Number.isInteger(r.start)&&Number.isInteger(r.end)).slice().sort((a,b)=>a.start-b.start)){
   add(out,Math.max(out.at(-1)?.end||0,clamp(r.start,text.length)),clamp(r.end,text.length),r);
  }return out;
 }
 const attrs=(r,keys)=>keys.filter(k=>typography[k].includes(r?.[k])).map(k=>' data-v-'+k+'="'+r[k]+'"').join('');
 function html(text,styles){
  text=norm(text);let i=0,out='';for(const r of clean(text,styles)){
   out+=H(text.slice(i,r.start));let x=H(text.slice(r.start,r.end));if(r.italic)x='<em>'+x+'</em>';if(r.bold)x='<strong>'+x+'</strong>';
   const extras=attrs(r,['font','size']);if(extras)x='<span'+extras+'>'+x+'</span>';out+=x;i=r.end;
  }return out+H(text.slice(i));
 }
 function proseHtml(text,styles){
  const source=norm(text), spans=clean(source,styles), lines=source.split('\n');
  let start=0,index=0;
  return lines.map(line=>{
   const end=start+line.length, local=[],para={};
   while(index<spans.length&&spans[index].end<=start)index++;
   for(let i=index;i<spans.length&&spans[i].start<=end;i++){
    const s=spans[i];
    for(const k of paragraphKeys)if(para[k]===undefined&&s[k]!==undefined)para[k]=s[k];
    if(s.start<end)local.push({...s,start:Math.max(s.start,start)-start,end:Math.min(s.end,end)-start});
   }
   start=end+1;
   // The structural block separator round-trips newlines, including empty paragraphs.
   return '<p class="v-prose-paragraph"'+attrs(para,paragraphKeys)+'>'+((line&&html(line,local))||'<br>')+'</p>';
  }).join('');
 }
 function withTypography(text,styles,changes,start,end){
  const cleanStyles=clean(text,styles), inlineWidth={},paragraphWidth={};
  for(const k of formatKeys)if(Object.hasOwn(changes||{},k)&&typography[k].includes(changes[k]))(paragraphKeys.includes(k)?paragraphWidth:inlineWidth)[k]=changes[k];
  const zones=[];if(Object.keys(inlineWidth).length)zones.push([start,end,inlineWidth]);
  if(Object.keys(paragraphWidth).length){
   const a=start===0?0:text.lastIndexOf('\n',start-1)+1;
   const n=text.indexOf('\n',end-1);
   const b=n<0?text.length:n+1;
   if(b>a)zones.push([a,b,paragraphWidth]);
  }
  if(!zones.length)return cleanStyles;
  const cuts=[...new Set([...cleanStyles.flatMap(x=>[x.start,x.end]),...zones.flatMap(x=>x.slice(0,2))])].sort((a,b)=>a-b);
  let i=0;const out=[];
  for(let c=0;c+1<cuts.length;c++){
   const a=cuts[c],b=cuts[c+1];while(i<cleanStyles.length&&cleanStyles[i].end<=a)i++;
   const old=cleanStyles[i],props=old?.start<=a&&old.end>=b?{...old}:{};
   for(const [lo,hi,set] of zones)if(a>=lo&&b<=hi)Object.assign(props,set);
   add(out,a,b,props);
  }
  return out;
 }
 const blockStyle=node=>{
  const values={};for(const k of paragraphKeys){const v=node?.getAttribute?.('data-v-'+k);if(typography[k].includes(v))values[k]=v;}
  return values;
 };
 function walk(el){
  let text='';const styles=[],map=new WeakMap(),points=[],marks=new Map();
  const put=(v,r)=>{const start=text.length;text+=v;add(styles,start,text.length,r)};
  function go(node,prev={}){
   if(node.nodeType===3){const v=node.data,start=text.length;put(v,prev);map.set(node,start);points.push([node,start,text.length]);return}
   if(node.nodeType!==1&&node!==el)return;
   const tag=node.tagName,r={...prev};
   if(node!==el){
    r.bold=tag==='B'||tag==='STRONG'||r.bold;r.italic=tag==='I'||tag==='EM'||r.italic;
    const w=node.style?.fontWeight,it=node.style?.fontStyle;if(w)r.bold=w==='bold'||w==='bolder'||Number(w)>=600;if(it)r.italic=it==='italic'||it.startsWith('oblique');
    for(const k of formatKeys){const v=node.getAttribute('data-v-'+k);if(typography[k].includes(v))r[k]=v;}
   }
   const children=Array.from(node.childNodes||[]),bounds=[];map.set(node,bounds);let prevStart=text.length;
   for(let x=0;x<children.length;x++){
    const c=children[x],p=children[x-1];
    if(p&&(BLOCK.has(p.tagName)||BLOCK.has(c.tagName))&&!(text.length>prevStart&&text.endsWith('\n'))){put('\n',{...r,...blockStyle(p),bold:false,italic:false});marks.set(text.length,BLOCK.has(c.tagName)?[c,0]:[node,x])}
    bounds[x]=text.length;prevStart=text.length;
    if(c.tagName==='BR'){map.set(c,[text.length]);if(x<children.length-1){put('\n',r);marks.set(text.length,[node,x+1])}}
    else if(c.tagName!=='SCRIPT'&&c.tagName!=='STYLE')go(c,r);
   }bounds[children.length]=text.length;
  }go(el);return {text,styles,map,points,marks};
 }
 function offset(w,node,off){const at=w.map.get(node);if(typeof at==='number')return at+clamp(off,node.data.length);return at?.length?at[clamp(off,at.length-1)]:null}
 function point(el,w,v){
  if(w.marks.has(v))return w.marks.get(v);
  for(const [n,l,h] of w.points){if(v>=l&&v<=h)return [n,v-l];if(v<l)return [n,0]}
  return w.points.length?[w.points.at(-1)[0],w.points.at(-1)[2]-w.points.at(-1)[1]]:[el,0];
 }
 function read(el){const {text,styles}=walk(el);return {text,styles}}
 function capture(el){
  const s=W.get(el),sel=el.ownerDocument.getSelection();if(!sel?.anchorNode||!el.contains(sel.anchorNode)||!el.contains(sel.focusNode))return s;
  const w=walk(el),a=offset(w,sel.anchorNode,sel.anchorOffset),b=offset(w,sel.focusNode,sel.focusOffset);
  if(a!==null&&b!==null){s.start=Math.min(a,b);s.end=Math.max(a,b);s.direction=a>b?'backward':a===b?'none':'forward'}return s;
 }
 function select(el,a,b=a,d='none',force=false){
  const s=W.get(el),w=walk(el),n=w.text.length;s.start=clamp(a,n);s.end=clamp(b,n);if(s.end<s.start)s.start=s.end;s.direction=['forward','backward'].includes(d)?d:'none';
  const doc=el.ownerDocument;if(!force&&doc.activeElement!==el)return;
  const l=point(el,w,s.start),r=point(el,w,s.end),sel=doc.getSelection();if(sel?.setBaseAndExtent)sel.setBaseAndExtent(...(s.direction==='backward'?[...r,...l]:[...l,...r]));
 }
 function paint(el,text,styles){const paragraphs=Array.isArray(styles)&&styles.some(r=>scoped(r,paragraphKeys));el.innerHTML=paragraphs?proseHtml(text,styles):html(text,styles);if(!el.firstChild)el.append(el.ownerDocument.createTextNode(''))}

 function replace(el,value,start,end,mode='preserve'){
  const w=walk(el),s=capture(el),n=w.text.length,oldA=s.start,oldB=s.end,d=s.direction,a=clamp(start??oldA,n),b=clamp(end??oldB,n);
  if(a>b)throw new RangeError('Selección inválida.');
  value=norm(value);const newEnd=a+value.length,delta=newEnd-b,chosen=w.styles.find(r=>r.start<=a&&a<r.end)||w.styles.find(r=>r.start<a&&a<=r.end)||{},next=[];
  for(const r of w.styles)add(next,r.start,Math.min(r.end,a),r);
  add(next,a,newEnd,chosen);
  for(const r of w.styles)add(next,Math.max(r.start,b)+delta,r.end+delta,r);
  const doc=el.ownerDocument;
  let edited=false;
  if(value&&mode==='end'&&doc.activeElement===el&&!w.styles.some(r=>scoped(r))){
   select(el,a,b,'forward',true);
   edited=doc.execCommand('insertText',false,value);
  }
  if(!edited)paint(el,w.text.slice(0,a)+value+w.text.slice(b),next);
  const shift=(v,isEnd)=>v<a?v:v>b?v+delta:isEnd?newEnd:a;
  if(mode==='select')select(el,a,newEnd,d);else if(mode==='start')select(el,a,a);else if(mode==='end')select(el,newEnd,newEnd);else select(el,shift(oldA,false),shift(oldB,true),d);
 }
 function insertPlain(el,value){
  const doc=el.ownerDocument,s=capture(el),{start,end,direction}=s;
  value=norm(value).slice(0,Math.max(0,350000-read(el).text.length+end-start));if(!value)return;
  if(doc.activeElement!==el){el.focus({preventScroll:true});select(el,start,end,direction,true)}
  if(read(el).styles.some(r=>scoped(r))||!doc.execCommand('insertText',false,value)){replace(el,value,start,end,'end');el.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}))}
 }
 function sameDraft(a,b){return a.text===b.text&&JSON.stringify(a.styles)===JSON.stringify(b.styles);}
 function snapshot(el){const d=read(el),{start,end,direction}=capture(el);return {...d,start,end,direction};}
 function remember(el,e){
  const s=W.get(el),h=s.history;if(!h||h.restoring||e.isComposing)return;
  const next=snapshot(el),last=h.current;
  if(sameDraft(next,last))return;
  const before=h.before||last;
  const type=e.inputType||'';
  const plain=type==='insertText'&&Array.from(e.data||'').length===1&&next.text.length===last.text.length+e.data.length;
  const now=Date.now();
  const join=plain&&h.plain&&now-h.at<500&&before.start===last.end&&before.end===last.end;
  if(!join){
   const previous={...last,start:before.start,end:before.end,direction:before.direction};
   h.undo.push(previous);h.units+=previous.text.length+previous.styles.length*28+64;
   while(h.undo.length>1&&(h.undo.length>60||h.units>1500000)){
    const old=h.undo.shift();h.units-=old.text.length+old.styles.length*28+64;
   }
  }
  h.current=next;h.redo.length=0;h.before=null;h.at=now;h.plain=plain;
 }
 function restorePaint(el,d){
  const y=el.scrollTop,x=el.scrollLeft;paint(el,d.text,d.styles);select(el,d.start,d.end,d.direction,true);el.scrollTop=y;el.scrollLeft=x;
 }
 function installHistoryKeys(el){
  const doc=el.ownerDocument,wait=850;
  let pending=null,dead=null,deadPair=false;
  function clear(){const p=pending;pending=null;if(p)clearTimeout(p.timer);return p;}
  function flush(){
   const p=clear();if(!p||!el.isConnected)return;
   if(doc.activeElement===el){insertPlain(el,p.key);return;}
   replace(el,p.key,p.start,p.end,'end');el.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
  }
  function run(kind){
   if(!history(el,kind)){el.dispatchEvent(new doc.defaultView.CustomEvent('veyra-history-empty',{bubbles:true,detail:kind}));}
  }
  el.addEventListener('keydown',e=>{
   if(e.key==='Dead'&&!e.shiftKey&&!e.metaKey&&!e.repeat){
    flush();
    const now=Date.now();deadPair=!!dead&&e.code===dead.code&&now-dead.at<=wait;
    dead={code:e.code,at:now};return;
   }
   if(['Shift','Alt','AltGraph','Control','Meta'].includes(e.key))return;
   dead=null;deadPair=false;
   const key=e.code==='NumpadAdd'?'+':e.key;
   const control=(e.ctrlKey||e.metaKey)&&!e.altKey;
   if(control&&['z','y'].includes(key.toLowerCase())){
    flush();e.preventDefault();if(!e.repeat)run(key.toLowerCase()==='y'||e.shiftKey?'redo':'undo');return;
   }
   if(!['+','´'].includes(key)||!e.cancelable||e.isComposing||control||e.metaKey){flush();return;}
   if(e.repeat){if(pending?.key===key)e.preventDefault();return;}
   if(pending?.key===key){
    e.preventDefault();clear();run(key==='+'?'redo':'undo');return;
   }
   flush();e.preventDefault();
   const sel=capture(el);pending={key,start:sel.start,end:sel.end,timer:setTimeout(flush,wait)};
  });
  const accentPair=e=>((e.data==='´´'&&!e.isComposing)||(deadPair&&['´','´´','\u0301','\u0301\u0301'].includes(e.data)))&&['insertText','insertCompositionText','insertFromComposition'].includes(e.inputType);
  el.addEventListener('beforeinput',e=>{
   const h=W.get(el).history;
   const selection=capture(el);if(h)h.before={start:selection.start,end:selection.end,direction:selection.direction};
   if(!e.cancelable)return;
   if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){flush();e.preventDefault();run(e.inputType==='historyUndo'?'undo':'redo');return;}
   if(accentPair(e)){
    e.preventDefault();dead=null;deadPair=false;clear();run('undo');
   }
  });
  el.addEventListener('input',e=>{
   if(accentPair(e)){
    dead=null;deadPair=false;clear();e.stopImmediatePropagation();
    const h=W.get(el).history;
    queueMicrotask(()=>{if(!el.isConnected)return;restorePaint(el,h.current);run('undo');});return;
   }
   remember(el,e);
  });
  el.addEventListener('compositionend',()=>queueMicrotask(()=>{if(el.isConnected)remember(el,{});}));
  el.addEventListener('focusout',()=>{flush();dead=null;deadPair=false;});
  el.addEventListener('pointerdown',flush);
  el.addEventListener('paste',flush,true);
  el.addEventListener('drop',flush,true);
 }
 // Measure after edits and shortcut handlers have settled, without touching the text or the selection.
 function revealCaret(el){
  const doc=el.ownerDocument,win=doc.defaultView,sel=doc.getSelection();
  if(!el.isConnected||doc.activeElement!==el||!sel?.isCollapsed||!sel.rangeCount||!el.contains(sel.focusNode))return;
  const caret=sel.getRangeAt(0).cloneRange();
  let rect=caret.getBoundingClientRect();
  const node=caret.startContainer,at=caret.startOffset;
  const line=parseFloat(win.getComputedStyle(el).lineHeight)||28;
  if(node.nodeType===3&&at>0&&node.data[at-1]==='\n'){
   const prev=caret.cloneRange();prev.setStart(node,at-1);const last=prev.getBoundingClientRect();
   if(last.height&&(!rect.height||rect.top<=last.top+.5))rect={top:last.top+line,bottom:last.bottom+line,height:last.height};
  }
  if(!rect.height)return;
  let {top,bottom}=rect;
  const pad=Math.round(Math.min(14,line/2));
  function bringIntoView(box,start,height){
   if(height<line||box.scrollHeight<=box.clientHeight+1)return;
   const delta=bottom>start+height-pad?Math.ceil(bottom-(start+height-pad)):top<start+pad?Math.floor(top-(start+pad)):0;
   if(!delta)return;
   const before=box.scrollTop;box.scrollTop+=delta;
   const moved=box.scrollTop-before;top-=moved;bottom-=moved;
  }
  const page=doc.scrollingElement;
  for(let box=el;box&&box!==page;box=box.parentElement){
   if(box.scrollHeight>box.clientHeight+1&&/^(?:auto|scroll|overlay)$/.test(win.getComputedStyle(box).overflowY)){
    bringIntoView(box,box.getBoundingClientRect().top+box.clientTop,box.clientHeight);
   }
  }
  if(page)bringIntoView(page,win.visualViewport?.offsetTop??0,win.visualViewport?.height??doc.documentElement.clientHeight);
 }
 function mount(el,text='',styles,key){
  const doc=el.ownerDocument;if(!W.has(el)){
   W.set(el,{start:0,end:0,direction:'none'});el.contentEditable='true';el.setAttribute('role','textbox');el.setAttribute('aria-multiline','true');el.style.whiteSpace='pre-wrap';
   Object.defineProperties(el,{
    value:{configurable:true,get:()=>read(el).text,set:v=>{v=norm(v);if(read(el).text!==v){paint(el,v,[]);select(el,0,0)}}},
    selectionStart:{configurable:true,get:()=>capture(el).start},selectionEnd:{configurable:true,get:()=>capture(el).end},selectionDirection:{configurable:true,get:()=>capture(el).direction},
    setSelectionRange:{configurable:true,value:(a,b,d)=>select(el,a,b,d)},setRangeText:{configurable:true,value:(v,a,b,m)=>replace(el,v,a,b,m)}
   });
   installHistoryKeys(el);
   let followFrame=null;
   const follow=e=>{
    if(e.isComposing||followFrame!==null)return;
    const win=doc.defaultView;
    if(win?.requestAnimationFrame)followFrame=win.requestAnimationFrame(()=>{followFrame=null;revealCaret(el)});
   };
   el.addEventListener('input',follow);
   el.addEventListener('compositionend',follow);
   el.addEventListener('beforeinput',e=>{
    if(!e.cancelable)return;
    if(e.inputType==='insertParagraph'||e.inputType==='insertLineBreak'){e.preventDefault();insertPlain(el,'\n');return}
    if(e.inputType==='insertText'&&e.data){const {start,end}=capture(el);if(read(el).text.length-(end-start)+e.data.length>350000)e.preventDefault()}
   });
   el.addEventListener('paste',e=>{if(e.clipboardData){e.preventDefault();insertPlain(el,norm(e.clipboardData.getData('text/plain')))}});
   el.addEventListener('drop',e=>{if(e.dataTransfer){e.preventDefault();const at=doc.caretRangeFromPoint?.(e.clientX,e.clientY);if(at&&el.contains(at.startContainer)){const v=offset(walk(el),at.startContainer,at.startOffset);if(v!==null)select(el,v,v,'none',true)}const v=norm(e.dataTransfer.getData('text/plain'));if(v)insertPlain(el,v)}});
   for(const name of ['input','mouseup','keyup','focusout'])el.addEventListener(name,()=>capture(el));
   if(!D.has(doc)){D.add(doc);doc.addEventListener('selectionchange',()=>{for(let n=doc.getSelection()?.anchorNode;n;n=n.parentNode)if(W.has(n)){capture(n);break}})}
  }
  paint(el,norm(text),styles);select(el,0,0);
  const w=W.get(el),initial=snapshot(el);
  key=key??w.historyKey;w.historyKey=key;
  const existing=key?chapters.get(key):null;
  w.history=(existing&&sameDraft(existing.current,initial))?existing:{current:initial,undo:[],redo:[],units:0,plain:false,at:0,before:null};
  if(key){chapters.delete(key);chapters.set(key,w.history);if(chapters.size>4)chapters.delete(chapters.keys().next().value);}
  return el;
 }
 function format(el,kind){
  if(!W.has(el)||!['bold','italic'].includes(kind))return false;
  const {start,end,direction}=capture(el),doc=el.ownerDocument;
  if(doc.activeElement!==el){el.focus({preventScroll:true});select(el,start,end,direction,true)}
  if(!doc.execCommand(kind,false,null))return false;
  capture(el);el.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));return true;
 }
 function typographyAt(el,selection){
  if(!W.has(el))return {};
  const d=read(el),s=selection||capture(el),start=clamp(s.start,d.text.length),end=clamp(s.end,d.text.length),out={};
  if(start>=end)return out;
  for(const key of formatKeys){
   const paragraph=paragraphKeys.includes(key);
   const a=paragraph&&start>0?d.text.lastIndexOf('\n',start-1)+1:start;
   const e=paragraph?d.text.indexOf('\n',end-1):-1;
   const b=paragraph?(e<0?d.text.length:e+1):end;
   const spans=d.styles.filter(x=>x.end>a&&x.start<b);
   const value=spans[0]?.[key];let reached=a;
   if(value!==undefined&&spans.every(x=>{if(x.start>reached||x[key]!==value)return false;reached=x.end;return true;})&&reached>=b)out[key]=value;
  }
  return out;
 }
 function applyTypography(el,changes,selection){
  if(!W.has(el))return false;
  const d=read(el),s=selection||capture(el),start=clamp(s.start,d.text.length),end=clamp(s.end,d.text.length);
  if(start>=end)return false;
  const next=withTypography(d.text,d.styles,changes,start,end);
  if(next.length>50000)throw Error('La selección supera el límite de formatos del capítulo.');
  const doc=el.ownerDocument,x=el.scrollLeft,y=el.scrollTop,h=W.get(el).history;
  if(h)h.before={start,end,direction:s.direction};
  paint(el,d.text,next);el.focus({preventScroll:true});select(el,start,end,s.direction,true);el.scrollLeft=x;el.scrollTop=y;
  el.dispatchEvent(new doc.defaultView.InputEvent('input',{bubbles:true,inputType:'formatBlock'}));
  return true;
 }
 function history(el,kind){
  const h=W.get(el)?.history;if(!h||h.restoring||!['undo','redo'].includes(kind))return false;
  const frame=h[kind].pop();if(!frame)return false;
  const current=h.current;h[kind==='undo'?'redo':'undo'].push(current);
  h.units+=kind==='undo'?-(frame.text.length+frame.styles.length*28+64):current.text.length+current.styles.length*28+64;
  h.current=frame;h.before=null;h.plain=false;h.restoring=true;
  const doc=el.ownerDocument;
  try{
   el.focus({preventScroll:true});restorePaint(el,frame);
   el.dispatchEvent(new doc.defaultView.InputEvent('input',{inputType:kind==='undo'?'historyUndo':'historyRedo',bubbles:true}));
  }finally{h.restoring=false;}
  return true;
 }
 function range(el,a,b){
  if(!W.has(el))return null;
  const w=walk(el),l=point(el,w,a),r=point(el,w,b),out=el.ownerDocument.createRange();
  out.setStart(...l);out.setEnd(...r);return out;
 }
 function applyEdit(el,next){
  const x=el.scrollLeft,y=el.scrollTop;
  paint(el,next.text,next.styles);select(el,next.end,next.end);el.scrollLeft=x;el.scrollTop=y;
  el.dispatchEvent(new el.ownerDocument.defaultView.InputEvent('input',{bubbles:true,inputType:'insertReplacementText'}));
 }
 return {mount,read,format,html,proseHtml,clean,history,range,applyEdit,applyTypography,typographyAt};
})();
if(typeof module==='object')module.exports=VeyraRich;
