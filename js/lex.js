/* Lexicon lookup: exact → elision/hyphen → verb forms → agreement morphology → null.  window.LEX */
(function(root){
'use strict';
const FRC=root.FRC||require('./conj.js');
const TN={pr:'present',im:'imperfect',fu:'future',co:'conditional',su:'subjunctive',pp:'past participle',ger:'-ing form',inf:'infinitive',imp:'imperative'};
const PN=['je','tu','il/elle','nous','vous','ils/elles'];
let D=null,VIDX=null,VINFO=null,SUP=null,GEN={},XS=new Set();
const norm=w=>w.toLowerCase().replace(/'/g,'’');
function init(data){ D=data.D; SUP=data.S||{}; GEN=data.G||{}; XS=new Set(data.X||[]); const r=FRC.buildIndex(data.V); VIDX=r.idx; VINFO=r.info; }
function get(k){ return SUP[k]||D[k]||null; }
function entry(k){ const e=get(k); return e?{fr:k,en:e[0],g:e[1]||'',note:e[2]||''}:null; }
function morph(w){
  const out=[];
  const t=(x,note)=>{ const e=get(x); if(e) out.push({fr:x,en:e[0],g:e[1]||'',note,from:x}); };
  if(/s$/.test(w)){ t(w.slice(0,-1),'plural of '); }
  if(/x$/.test(w)){ t(w.slice(0,-1),'plural of '); t(w.replace(/aux$/,'al'),'plural of '); t(w.replace(/eaux$/,'eau'),'plural of ');t(w.replace(/eux$/,'eu'),'plural of '); t(w.replace(/oux$/,'ou'),'plural of ');}
  if(/aux$/.test(w)) t(w.replace(/aux$/,'al'),'plural of ');
  if(/es$/.test(w)){ t(w.slice(0,-1),'feminine/plural of '); t(w.slice(0,-2),'feminine plural of '); t(w.replace(/ées$/,'é'),'feminine plural of '); }
  if(/e$/.test(w)){ t(w.slice(0,-1),'feminine of '); t(w.replace(/ée$/,'é'),'feminine of '); t(w.replace(/ale$/,'al'),'feminine of ');t(w.replace(/elle$/,'el'),'feminine of ');t(w.replace(/enne$/,'en'),'feminine of ');t(w.replace(/ive$/,'if'),'feminine of ');t(w.replace(/euse$/,'eux'),'feminine of ');t(w.replace(/ère$/,'er'),'feminine of ');t(w.replace(/rice$/,'teur'),'feminine of ');t(w.replace(/ette$/,'et'),'feminine of '); t(w.replace(/onne$/,'on'),'feminine of '); t(w.replace(/euse$/,'eur'),'feminine of ');t(w.replace(/ienne$/,'ien'),'feminine of '); t(w.replace(/ouce$/,'ou'),'feminine of ');t(w.replace(/ille$/,'il'),'feminine of '); t(w.replace(/ale$/,'al'),'feminine of '); }
  if(/ales$/.test(w)) t(w.replace(/ales$/,'al'),'feminine plural of ');
  if(/elles$/.test(w)) t(w.replace(/elles$/,'el'),'feminine plural of ');
  if(/ives$/.test(w)) t(w.replace(/ives$/,'if'),'feminine plural of ');
  if(/ées$|és$/.test(w)) t(w.replace(/ées?$|és$/,'é'),'participle/adj. of ');
  if(/ement$/.test(w)){ t(w.replace(/ement$/,'e'),'adverb of '); t(w.replace(/ement$/,''),'adverb of '); t(w.replace(/ment$/,''),'adverb of '); t(w.replace(/amment$/,'ant'),'adverb of '); t(w.replace(/emment$/,'ent'),'adverb of '); }
  if(/ment$/.test(w)) t(w.replace(/ment$/,''),'adverb of ');
  if(/ée?s?$/.test(w)) t(w.replace(/ées?s?$/,'er'),'from the verb ');
  return out;
}
function verbs(w){
  const r=VIDX[w]; if(!r) return null;
  const seen={}; const outs=[];
  for(const x of r){ const key=x.inf; const tn=TN[x.t]+(x.t==='pp'||x.t==='ger'||x.t==='inf'?'':' ('+(x.t==='imp'?'tu':PN[x.p])+')');
    (seen[key]=seen[key]||[]).push(tn); }
  for(const inf in seen){ const e=get(inf); const en=e?e[0]:''; outs.push({inf,en,forms:[...new Set(seen[inf])].slice(0,3)}); }
  return outs;
}
function one(w){
  w=norm(w).replace(/^[-–]+|[-–]+$/g,'');
  const r=[];
  let e=entry(w); if(e) return {fr:w,main:e};
  const v=verbs(w);
  if(v) return {fr:w,verbs:v};
  const m=morph(w); if(m.length) return {fr:w,morph:m[0]};
  return null;
}
function lookup(word){
  let w=norm(word.trim());
  if(!w) return null;
  let res=one(w); if(res) return res;
  // elision l’ d’ j’ n’ s’ qu’ c’ m’ t’
  const em=w.match(/^(l|d|j|n|s|qu|c|m|t|jusqu|lorsqu|puisqu)’(.+)$/);
  if(em){ const ref={l:'l’ = the',d:'d’ = of/some',j:'j’ = I',n:'n’ = not (ne)',s:'s’ = se/si',qu:'qu’ = que',c:'c’ = ce',m:'m’ = me',t:'t’ = te'}[em[1]]||'';
    // s’ + verb may be reflexive
    if(em[1]==='s'){ const rr=one('s’'+em[2]); if(rr) return rr; }
    res=one(em[2]); if(res){ res.pre=ref; return res; } }
  // inversion: verb-subject, -t-
  if(/-/.test(w)){
    const parts=w.split('-').filter(x=>x&&x!=='t');
    const first=parts[0]; const rr=lookup(first.replace(/’$/,''));
    if(rr && /-(je|tu|il|elle|on|nous|vous|ils|elles|moi|toi|lui|leur|ce|y|en|là|ci)$/.test(w)){ rr.inv=true; return rr; }
  }
  return null;
}
const api={init,known:(w)=>XS.has(w),gender:(w)=>GEN[w]||null,lookup,entry,get,verbs:(w)=>VIDX&&verbs(w),isVerbForm:(w)=>!!(VIDX&&VIDX[w]),VIDX:()=>VIDX,VINFO:()=>VINFO,TN,PN};
if(typeof module!=='undefined') module.exports=api; else root.LEX=api;
})(typeof window!=='undefined'?window:globalThis);
