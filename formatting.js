'use strict';
const VeyraFormat=(()=>{
 const html=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const white=c=>!c||/\s/u.test(c),punct=c=>!!c&&/[\p{P}\p{S}]/u.test(c);
 function spans(s){
  const stack=[],pairs=[];
  for(let i=0;i<s.length;){
   if(s[i]==='\\'&&(s[i+1]==='\\'||s[i+1]==='*')){i+=2;continue}
   if(s[i]!=='*'){i++;continue}
   const j=i;while(s[i]==='*')i++;const n=i-j;if(n>3)continue;
   const l=s[j-1],r=s[i],t={at:j,n,left:n};
   const opens=!white(r)&&(!punct(r)||white(l)||punct(l)),closes=!white(l)&&(!punct(l)||white(r)||punct(r));
   if(closes)while(t.left&&stack.length){
    const o=stack.at(-1);if(/^\s*$/u.test(s.slice(o.at+o.n,j)))break;
    const k=Math.min(o.left,t.left);pairs.push({a:o.at+o.left-k,b:t.at+t.n-t.left,k});
    t.left-=k;o.left-=k;if(!o.left)stack.pop();
   }
   if(opens&&t.left){t.at+=t.n-t.left;t.n=t.left;stack.push(t)}
  }
  return pairs;
 }
 function convert(s,preview){
  s=String(s??'');const open=new Map(),close=new Map();
  for(const p of spans(s)){open.set(p.a,p.k);close.set(p.b,p.k)}
  const tag=['','em','strong','strong><em'],end=['','em','strong','em></strong'];let out='';
  for(let i=0;i<s.length;){
   if(open.has(i)){const k=open.get(i);if(preview)out+='<'+tag[k]+'>';i+=k;continue}
   if(close.has(i)){const k=close.get(i);if(preview)out+='</'+end[k]+'>';i+=k;continue}
   if(s[i]==='\\'&&(s[i+1]==='\\'||s[i+1]==='*'))i++;
   const j=i++;out+=preview?html(s[j]):s[j];
  }
  return out;
 }
 function edit(s,start,end,kind){
  const k=kind==='bold'?2:kind==='italic'?1:0;
  if(!k||typeof s!=='string'||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>s.length)return null;
  const m='*'.repeat(k);
  if(start===end)return {from:start,to:end,replacement:m+m,start:start+k,end:start+k};
  const raw=s.slice(start,end),lead=raw.match(/^\s*/u)[0].length,tail=raw.match(/\s*$/u)[0].length;
  if(lead===raw.length)return null;
  const a=start+lead,b=end-tail;
  const found=spans(s).find(p=>(p.k===k||p.k===3)&&((p.a+p.k===a&&p.b===b)||(p.a===a&&p.b+p.k===b)));
  if(found){
   const inner=s.slice(found.a+found.k,found.b),keep='*'.repeat(found.k-k);
   return {from:found.a,to:found.b+found.k,replacement:keep+inner+keep,start:found.a+keep.length,end:found.a+keep.length+inner.length};
  }
  const body=s.slice(a,b);return {from:a,to:b,replacement:m+body+m,start:a+k,end:b+k};
 }
 return {edit,render:s=>convert(s,true)};
})();
if(typeof module==='object')module.exports=VeyraFormat;
