'use strict';
const VeyraFind=(()=>{
 const word=/[\p{L}\p{M}\p{N}_]/u, escape=s=>Array.from(s,c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('');
 function matches(text,query,caseSensitive=false,whole=false){
  if(!query)return [];
  const pattern=new RegExp((whole?'(?<![\\p{L}\\p{M}\\p{N}_])':'')+escape(query)+(whole?'(?![\\p{L}\\p{M}\\p{N}_])':''),caseSensitive?'gu':'giu');
  const results=[];for(let m;(m=pattern.exec(text));)results.push([m.index,m.index+m[0].length]);return results;
 }
 function plan(text,styles,hits,value,limit=350000){
  let total=text.length;
  for(const [a,b] of hits)total+=value.length-(b-a);
  if(total>limit)throw Error('El reemplazo superaría el límite de texto del capítulo.');
  const parts=[],next=[];let src=0,dst=0,i=0,end=0;
     const keys=Object.keys({"font":["georgia","cambria","palatino","garamond","times","arial"],"size":["pequeno","normal","grande","muygrande","pt8","pt9","pt10","pt11","pt12","pt14","pt16","pt18","pt20","pt22","pt24","pt28","pt32","pt36","pt48","pt72"],"align":["left","center","right","justify"],"line":["compacto","medio","actual","doble","sencillo","word115","word150","word250","triple"],"indent":["ninguna","suave","libro","word075","word125","word150","word200"]});
   const put=(a,b,r)=>{
     if(a>=b||!r||(!r.bold&&!r.italic&&!keys.some(k=>r[k]!==undefined)))return;
     const p=next.at(-1);
     if(p&&p.end===a&&p.bold===r.bold&&p.italic===r.italic&&keys.every(k=>p[k]===r[k]))p.end=b;
     else{const span={start:a,end:b,bold:!!r.bold,italic:!!r.italic};for(const k of keys)if(r[k]!==undefined)span[k]=r[k];next.push(span);}
   };
const copy=until=>{
   parts.push(text.slice(src,until));
   while(i<styles.length&&styles[i].start<until){
    const r=styles[i];put(dst+Math.max(r.start,src)-src,dst+Math.min(r.end,until)-src,r);
    if(r.end>until)break;i++;
   }
   dst+=until-src;src=until;
  };
  for(const [a,b] of hits){
   copy(a);
   while(i<styles.length&&styles[i].end<=a)i++;
   const r=styles[i];
   put(dst,dst+value.length,r&&r.start<=a&&a<r.end?r:null);
   parts.push(value);dst+=value.length;end=dst;src=b;
   while(i<styles.length&&styles[i].end<=b)i++;
  }
  copy(text.length);
  return {text:parts.join(''),styles:next,end};
 }
 function create({$,tell,allow,exitPreview,leaveFocus}){
  let editor=null,key='',query='',replacement='',caseSensitive=false,whole=false,results=[],index=0,confirm=false,lastText='',queued;
  const ranges=()=>window.CSS?.highlights;
  function clearHighlight(){ranges()?.delete('veyra-find');}
  function reset(){
   clearTimeout(queued);clearHighlight();editor=null;
  }
  function show(move=false){
   const box=$('chapterFind');if(!box||box.hidden||!editor)return;
   const active=results[index], count=$('chapterFindCount'), preview=$('chapterFindPreview');
   count.textContent=!query?'Buscá en este capítulo':active?(index+1)+' de '+results.length:'Sin coincidencias';
   preview.replaceChildren();preview.hidden=!active;
   for(const id of ['chapterFindPrev','chapterFindNext','chapterFindOne','chapterFindAll'])$(id).disabled=!active;
   $('chapterFindAll').textContent=confirm?'Confirmar ('+results.length+')':'Reemplazar todo';
   $('chapterFindAll').classList.toggle('primary',confirm);
   clearHighlight();
   if(!active)return;
   const [a,b]=active,mark=document.createElement('mark');mark.textContent=lastText.slice(a,b);
   preview.append(document.createTextNode((a>24?'…':'')+lastText.slice(Math.max(0,a-24),a)),mark,document.createTextNode(lastText.slice(b,b+24)+(b+24<lastText.length?'…':'')));
   if(typeof Highlight==='function'&&ranges()){const r=VeyraRich.range(editor,a,b);if(r){ranges().set('veyra-find',new Highlight(r));
    if(move){
     const rect=r.getBoundingClientRect(), area=editor.getBoundingClientRect(), work=$('work'), w=work?.getBoundingClientRect();
     if(rect.height&&rect.top<area.top+10)editor.scrollTop+=rect.top-area.top-24;
     else if(rect.height&&rect.bottom>area.bottom-10)editor.scrollTop+=rect.bottom-area.bottom+24;
     if(w){const z=r.getBoundingClientRect();if(z.height&&(z.top<w.top+6||z.bottom>w.bottom-6))work.scrollTop+=z.top-w.top-w.height*.35;}
    }
   }}
  }
  function scan(near=0,move=false){if(!editor)return;lastText=VeyraRich.read(editor).text;results=matches(lastText,query,caseSensitive,whole);index=results.findIndex(([a])=>a>=near);if(index<0)index=0;confirm=false;show(move);}
  function start(nextKey){
   if(key!==nextKey){key=nextKey;query='';replacement='';caseSensitive=false;whole=false;results=[];index=0;confirm=false;}
  }
  function open(nextKey,replaceMode=false){
   const box=$('chapterFind'),ed=$('manuscript');if(!box||!ed)return false;
   leaveFocus();exitPreview();const selection=ed.selectionEnd-ed.selectionStart<=160?ed.value.slice(ed.selectionStart,ed.selectionEnd):'';
   start(nextKey);editor=ed;
   const existing=!box.hidden;box.hidden=false;$('chapterFindToggle')?.setAttribute('aria-expanded','true');place();
   if(!existing&&selection&&!selection.includes('\n'))query=selection;
   $('chapterFindQuery').value=query;$('chapterFindReplacement').value=replacement;
   $('chapterFindCase').checked=caseSensitive;$('chapterFindWhole').checked=whole;
   const input=$(replaceMode&&query?'chapterFindReplacement':'chapterFindQuery');input.focus({preventScroll:true});input.select();
   scan(ed.selectionStart,true);return true;
  }
  function place(){
   const box=$('chapterFind'),work=$('work');
   if(!box||box.hidden||!work)return;
   const b=work.getBoundingClientRect(), hdr=$('top').getBoundingClientRect(), vv=window.visualViewport;
   const width=document.documentElement.clientWidth, height=vv?.height||window.innerHeight;
   const w=Math.min(264,Math.max(100,width-20));
   const y=Math.max(8,Math.min(height-130,Math.max(b.top,hdr.bottom)+9));
   const x=Math.max(10,Math.min(width-w-10,b.right-w-16));
   box.style.setProperty('--find-x',x+'px');box.style.setProperty('--find-y',y+'px');box.style.setProperty('--find-height',Math.max(110,height-y-12)+'px');
  }
  function close(back=false){const box=$('chapterFind'),toggle=$('chapterFindToggle');if(box)box.hidden=true;toggle?.setAttribute('aria-expanded','false');reset();if(back)toggle?.focus({preventScroll:true});}
  function input(e){
   const t=e.target, id=t.id;
   if(id==='chapterFindQuery')query=t.value;
   else if(id==='chapterFindReplacement'){replacement=t.value;confirm=false;show();return true;}
   else if(id==='chapterFindCase')caseSensitive=t.checked;
   else if(id==='chapterFindWhole')whole=t.checked;
   else return false;
   scan(editor?.selectionStart??0,true);return true;
  }
  function step(n){
   if(!editor)return;const current=VeyraRich.read(editor).text;if(current!==lastText)scan(results[index]?.[0]??0);
   if(!results.length)return;index=(index+n+results.length)%results.length;confirm=false;show(true);
  }
  function apply(all){
   if(!editor)return;
   const current=VeyraRich.read(editor);
   if(current.text!==lastText){scan(results[index]?.[0]??0,true);return tell('El texto cambió. Revisá las coincidencias antes de reemplazar.');}
   if(!results[index])return;
   if(all&&!confirm){confirm=true;show();$('chapterFindCount').textContent='Confirmá el cambio en '+results.length+(results.length===1?' coincidencia':' coincidencias');return;}
   try{
    const hits=all?results:[results[index]];
    const change=plan(current.text,current.styles,hits,replacement);
    if(change.text!==current.text||JSON.stringify(change.styles)!==JSON.stringify(current.styles)){
     allow(change);VeyraRich.applyEdit(editor,change);
    }
    scan(change.end,!all);tell(hits.length===1?'1 reemplazo en este capítulo.':hits.length+' reemplazos en este capítulo.');
   }catch(e){confirm=false;show();tell(e.message);}
  }
  function edited(el){if(el!==editor)return;confirm=false;clearHighlight();clearTimeout(queued);queued=setTimeout(()=>scan(results[index]?.[0]??0),90);}
  return {open,close,input,step,apply,edited,reset,place};
 }
 return {matches,plan,create};
})();
if(typeof module==='object')module.exports=VeyraFind;