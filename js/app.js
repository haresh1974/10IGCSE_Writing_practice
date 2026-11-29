(function(){
'use strict';
const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const strip=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const norm=w=>w.toLowerCase().replace(/'/g,'’');
LEX.init(window.DICTDATA); CHK.init();
const PAPERS=window.PAPERS, PBY={}; PAPERS.forEach(p=>PBY[p.id]=p);
const app=$('#app');

/* ---------- chunk matcher + word annotator ---------- */
const CH=window.CHUNKS||{}; const CHN={};
Object.keys(CH).forEach(k=>{ const n=norm(k).replace(/\s+/g,' ').trim(); CHN[n]=[k,CH[k]]; });
const WTOK=/([A-Za-zÀ-ÿŒœ0-9]+(?:[’'-][A-Za-zÀ-ÿŒœ0-9]+)*(?:\((?:e|es|s|ne)\))?)|([^A-Za-zÀ-ÿŒœ0-9]+)/g;
function annotate(text){
  const parts=[]; let m; WTOK.lastIndex=0;
  while((m=WTOK.exec(text))){ parts.push(m[1]?{w:m[1]}:{p:m[2]}); }
  const wi=[]; parts.forEach((x,i)=>{ if(x.w) wi.push(i); });
  const used=new Array(parts.length).fill(null);
  for(let a=0;a<wi.length;a++){
    if(used[wi[a]]) continue;
    for(let n=Math.min(8,wi.length-a);n>=2;n--){
      const key=norm(wi.slice(a,a+n).map(i=>parts[i].w).join(' '));
      if(CHN[key]){ const id='c'+a; for(let b=a;b<a+n;b++){ for(let t=wi[b];t<=(b===a+n-1?wi[b]:wi[b+1]-1)&&t<parts.length;t++) used[t]={id,key,first:b===a&&t===wi[b],last:b===a+n-1&&t===wi[b]}; } 
        a+=n-1; break; }
    }
  }
  let out='',open=null;
  parts.forEach((x,i)=>{
    const u=used[i];
    if(u&&(!open||open!==u.id)){ out+=`<span class="ch" data-c="${esc(u.key)}">`; open=u.id; }
    if(!u&&open){ out+='</span>'; open=null; }
    if(x.w) out+=`<span class="w" data-w="${esc(x.w)}">${esc(x.w)}</span>`; else out+=esc(x.p);
    if(u&&u.last){ out+='</span>'; open=null; }
  });
  if(open) out+='</span>';
  return out;
}
/* ---------- meanings ---------- */
function shortMeaning(w){
  const r=LEX.lookup(w);
  if(!r) return `<b>${esc(w)}</b> <i>— not in the dictionary yet</i>`;
  let h='';
  if(r.pre) h+=`<i>${esc(r.pre)}</i><br>`;
  if(r.main) h+=`<b>${esc(r.main.fr)}</b>${r.main.g?` <i>${esc(r.main.g)}</i>`:''} — ${esc(r.main.en)}`;
  else if(r.verbs) h+=`<b>${esc(w)}</b> — `+r.verbs.slice(0,2).map(v=>`${esc(v.inf)} (${esc(v.en||'verb')})<br><i>${esc(v.forms.join(', '))}</i>`).join('<br>');
  else if(r.morph) h+=`<b>${esc(w)}</b> — <i>${esc(r.morph.note)}</i>${esc(r.morph.fr)}: ${esc(r.morph.en)}`;
  return h;
}
function say(t){ try{ const u=new SpeechSynthesisUtterance(t); u.lang='fr-FR'; u.rate=.85; speechSynthesis.cancel(); speechSynthesis.speak(u);}catch(e){} }
const pop=$('#pop'), sheet=$('#sheet'), sbody=$('#sheetBody');
let hoverEl=null;
function showPop(el,ev){
  const c=el.closest('.ch'); let h='';
  if(c){ const ck=c.dataset.c; h+=`<div style="color:#ffb454;font-weight:700">🟧 ${esc(CHN[ck]?CHN[ck][0]:ck)}</div><div>${esc(CHN[ck]?CHN[ck][1]:'')}</div><hr style="border:0;border-top:1px solid #435">`; }
  h+=shortMeaning(el.dataset.w);
  pop.innerHTML=h; pop.hidden=false;
  const r=el.getBoundingClientRect(), pw=pop.offsetWidth, ph=pop.offsetHeight;
  let x=Math.min(Math.max(8,r.left),innerWidth-pw-8), y=r.bottom+6; if(y+ph>innerHeight-8) y=r.top-ph-6;
  pop.style.left=x+'px'; pop.style.top=Math.max(8,y)+'px';
}
function hidePop(){ pop.hidden=true; }
function stars(){ return LS.get('wstars',[]); }
function showSheet(el){
  const w=el.dataset.w, c=el.closest('.ch'); const key=norm(w);
  const r=LEX.lookup(w); let h='';
  if(c){ const ck=c.dataset.c; h+=`<div class="chunkbox"><b>🟧 ${esc(CHN[ck]?CHN[ck][0]:ck)}</b><div>${esc(CHN[ck]?CHN[ck][1]:'')}</div><div class="note">Learn this group of words as one unit.</div></div>`; }
  h+=`<div class="big">${esc(w)} <small>${r&&r.main&&r.main.g?esc(r.main.g):''}</small></div><div class="ln">${shortMeaning(w)}</div>`;
  if(r&&r.main&&r.main.note) h+=`<div class="note">${esc(r.main.note)}</div>`;
  const st=stars().includes(key);
  h+=`<div class="acts"><button class="btn" data-say="${esc(w)}">🔊 Listen</button><button class="btn" data-star="${esc(key)}">${st?'⭐ Saved':'☆ Save word'}</button><a class="btn" href="#/dict/${encodeURIComponent(strip(w))}">📘 Dictionary</a><button class="btn" data-close>Close</button></div>`;
  sbody.innerHTML=h; sheet.hidden=false;
}
document.addEventListener('mouseover',e=>{ if(matchMedia('(hover:none)').matches) return; const el=e.target.closest&&e.target.closest('.w'); if(el&&el!==hoverEl){ hoverEl=el; showPop(el,e);} else if(!el&&hoverEl){ hoverEl=null; hidePop(); } });
document.addEventListener('click',e=>{
  const sw=e.target.closest('.w'); if(sw){ hidePop(); showSheet(sw); return; }
  const sy=e.target.closest('[data-say]'); if(sy){ say(sy.dataset.say); return; }
  const stb=e.target.closest('[data-star]'); if(stb){ let s=stars(); const k=stb.dataset.star; if(s.includes(k)) s=s.filter(x=>x!==k); else s.push(k); LS.set('wstars',s); stb.textContent=s.includes(k)?'⭐ Saved':'☆ Save word'; return; }
  if(e.target.closest('[data-close]')){ sheet.hidden=true; return; }
  if(!e.target.closest('#sheet')) sheet.hidden=true;
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ sheet.hidden=true; hidePop(); const tp=$('#tbp'); if(tp&&!tp.hidden){ tp.hidden=true; document.body.classList.remove('tbopen'); } } });
window.addEventListener('scroll',hidePop,true);

/* ---------- textbook hint chips ---------- */
function chip(r,forceKind){
  let k=r.k||forceKind; if(!k) k=/^\d+[A-Z]\s/.test(r.t)?'unit':'vocab';
  const cls=k==='gram'?'gram':k==='vocab'?'voc':'';
  const icon=k==='gram'?'🧩':k==='vocab'?'🔤':'📘';
  return `<button type="button" class="pg ${cls}" data-tb="${esc(r.t)}" data-pp="${esc(r.p)}" data-k="${k}" title="Tap to read the sentences from these pages, with English">${icon} <b>${esc(r.t.replace(/^Grammar: /,''))}</b> · ${esc(r.p)} <span class="rd">read ▸</span></button>`;
}

/* ---------- textbook content panel ---------- */
let tbP=null;
function loadTB(){
  if(window.TB) return Promise.resolve(window.TB);
  if(tbP) return tbP;
  tbP=new Promise(res=>{ const s=document.createElement('script'); s.src='data/tb.js'; s.onload=()=>res(window.TB); s.onerror=()=>res(null); document.head.appendChild(s); });
  return tbP;
}
function ppList(p){ const m=String(p).match(/(\d+)(?:\D+(\d+))?/); if(!m) return []; const a=+m[1], b=m[2]?+m[2]:a; const o=[]; for(let i=a;i<=b;i++) o.push(i); return o; }
async function openTB(title,pp,k){
  const box=$('#tbp'); box.hidden=false; document.body.classList.add('tbopen');
  $('#tbTitle').textContent=title.replace(/^Grammar: /,''); $('#tbSub').textContent='Tricolore 4 · '+pp;
  const body=$('#tbBody'); body.innerHTML='<p class="note">Loading…</p>';
  const T=await loadTB(); if(!T){ body.innerHTML='<p class="note">Could not load the textbook text. Check your connection and try again.</p>'; return; }
  let html='', found=0;
  ppList(pp).forEach(pg=>{
    const S=T.s[pg]||[], V=(k==='vocab'?T.v[pg]:null)||[];
    if(!S.length&&!V.length) return; found++;
    html+=`<h4 class="tbpg">Page ${pg}</h4>`;
    if(S.length) html+=S.map(([f,e])=>`<div class="tbs"><div class="fr">${annotate(f)}</div><div class="en">${esc(e)}</div></div>`).join('');
    if(V.length) html+=`<div class="tbv">${V.map(l=>`<div>${esc(l)}</div>`).join('')}</div>`;
  });
  body.innerHTML=(html||`<p class="note">No readable text could be extracted for these pages — please open them in your textbook.</p>`)+
    `<p class="note" style="margin-top:12px">Text read from the scanned book, so a few words may be slightly off. Sentences that could not be read clearly are left out — check the book page itself for the full content.</p>`;
  body.scrollTop=0;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-tb]'); if(b){ e.preventDefault(); openTB(b.dataset.tb,b.dataset.pp,b.dataset.k); return; }
  if(e.target.closest('#tbClose')){ $('#tbp').hidden=true; document.body.classList.remove('tbopen'); }
});
document.addEventListener('change',e=>{ if(e.target.id==='tbEn') $('#tbp').classList.toggle('noen',!e.target.checked); });
/* ---------- sentence ideas (own content, per pointer) ---------- */
let idP=null;
function loadIdeas(){
  if(window.IDEAS) return Promise.resolve(window.IDEAS);
  if(idP) return idP;
  idP=new Promise(res=>{ const s=document.createElement('script'); s.src='data/ideas.js'; s.onload=()=>res(window.IDEAS); s.onerror=()=>{ idP=null; res(null); }; document.head.appendChild(s); });
  return idP;
}
const TAGN={PRES:'present',IMP:'imparfait',PC:'passé composé',PQP:'plus-que-parfait',FUT:'future',VPROCHE:'near future',COND:'conditional',SI:'si-clause',SUBJ:'subjunctive',NEG:'negation',COMP:'comparison',REL:'relative pronoun',GER:'gérondif',AVD:'avant de…',APR:'après avoir…',CONN:'connectives',OPIN:'opinion',PRON:'pronouns'};
function ideaTags(t){ const seen=new Set(); return t.split('+').map(x=>TAGN[x]).filter(x=>x&&!seen.has(x)&&seen.add(x)).map(x=>`<span class="itag${x==='negation'?' neg':''}">${x}</span>`).join(''); }
async function toggleIdeas(btn){
  const box=btn.closest('li').querySelector('.ideas'); const open=box.hidden;
  if(!open){ box.hidden=true; btn.setAttribute('aria-expanded','false'); btn.querySelector('.rd').textContent='show ▾'; return; }
  box.hidden=false; btn.setAttribute('aria-expanded','true'); btn.querySelector('.rd').textContent='hide ▴';
  if(box.dataset.done) return;
  box.innerHTML='<p class="note">Loading…</p>';
  const D=await loadIdeas(); const L=D&&D[btn.dataset.ideas];
  if(!L){ box.innerHTML='<p class="note">Sentence ideas could not be loaded. Check your connection and try again.</p>'; return; }
  box.innerHTML=`<div class="ideahead">Build-your-own ideas for this pointer — adapt the details so they are true for <b>you</b>, then join them with your own sentences.</div>`+
    L.map(([t,fr,en])=>`<div class="idea"><div class="itags">${ideaTags(t)}</div><div class="fr">${annotate(fr)}</div><div class="en">${esc(en)}</div></div>`).join('');
  box.dataset.done='1';
}
document.addEventListener('click',e=>{ const b=e.target.closest('[data-ideas]'); if(b){ e.preventDefault(); toggleIdeas(b); } });
function hintLine(refs,label){
  if(!refs||!refs.length) return '';
  return `<div class="hint"><span class="lbl">📖 ${esc(label||'Tricolore 4 — look up:')}</span>${refs.map(r=>chip(r)).join('')}</div>`;
}
/* ---------- router ---------- */
function setNav(k){ $('#nav-papers').classList.toggle('on',k==='papers'); $('#nav-dict').classList.toggle('on',k==='dict'); }
function route(){
  const h=location.hash.replace(/^#\/?/,''); const p=h.split('/').map(decodeURIComponent);
  hidePop(); sheet.hidden=true; { const tp=$('#tbp'); if(tp){ tp.hidden=true; document.body.classList.remove('tbopen'); } }
  if(p[0]==='p'&&PBY[p[1]]){ setNav('papers'); renderPaper(PBY[p[1]],p[2]||'q1'); }
  else if(p[0]==='dict'){ setNav('dict'); renderDict(p[1]||''); }
  else { setNav('papers'); renderHome(); }
  app.scrollTop=0;
}
window.addEventListener('hashchange',route);
/* ---------- home ---------- */
function renderHome(){
  document.title='IGCSE French 0520 · Writing practice';
  const years=[...new Set(PAPERS.map(p=>p.year))].sort((a,b)=>b-a);
  let h=`<div class="hero"><h1>IGCSE French 0520 · Paper 4 Writing</h1><p>Every past paper from 2021 to June 2026 — with textbook page hints, instant word meanings and a writing checker.</p><div class="pills"><span>🟧 Orange = chunks that mean something as a whole</span><span>🖱️ Hover / tap any word</span><span>⭐ A* toolkit</span><span>📘 Dictionary</span></div></div><div class="wrap">`;
  for(const y of years){
    h+=`<div class="yr"><h2>${y}</h2>`;
    PAPERS.filter(p=>p.year===y).forEach(p=>{
      const draft=['q2','q3a','q3b'].some(k=>(LS.get('wd:'+p.id+':'+k,'')||'').length>10);
      h+=`<a class="pc" href="#/p/${p.id}"><span class="badge">${esc(p.badge)}</span><span><b>${esc(p.session)} · Paper ${p.code.split('/')[1]}</b><small>${p.code} · Q1 form · Q2 (80–90) · Q3 (a)/(b) (130–140)${p.q1.gaps.length?'':' · no mark scheme for Q1'}</small></span>${draft?'<span class="dot" title="You have a saved draft"></span>':''}<span class="go">›</span></a>`;
    });
    h+='</div>';
  }
  h+=`</div><div class="foot">Past-paper questions © Cambridge University Press &amp; Assessment, used here for classroom practice. Your writing is checked inside your browser and is never sent anywhere.</div>`;
  app.innerHTML=h;
}
/* ---------- paper ---------- */
let curPaper=null;
function renderPaper(p,sec){
  curPaper=p; document.title=`${p.session} · ${p.code} · Writing`;
  const tabs=[['q1','Q1 · Form'],['q2','Q2 · 12 marks'],['q3a','Q3 (a) · 28'],['q3b','Q3 (b) · 28']];
  if(!tabs.some(t=>t[0]===sec)) sec='q1';
  let h=`<div class="ph"><div class="row"><a class="ib" href="#/" style="display:grid;place-items:center;text-decoration:none" aria-label="Back to papers">‹</a><h2>${esc(p.session)} · Paper ${p.code.split('/')[1]}<small>${esc(p.code)} · Writing</small></h2></div><div class="chips">${tabs.map(t=>`<button data-sec="${t[0]}" class="${t[0]===sec?'on':''}">${t[1]}</button>`).join('')}</div></div><div class="q" id="qbody"></div>`;
  app.innerHTML=h;
  $$('.chips button').forEach(b=>b.onclick=()=>{ location.hash='#/p/'+p.id+'/'+b.dataset.sec; });
  const host=$('#qbody');
  if(sec==='q1') renderQ1(host,p); else if(sec==='q2') renderQ2(host,p); else renderQ3(host,p,sec==='q3a'?'a':'b');
}
function bulletList(bullets,maps){
  return `<ol class="bl" style="counter-reset:b">`+bullets.map((b,i)=>{
    const m=maps&&maps[i]; return `<li><span class="n">${i+1}</span>${annotate(b)}${m?hintLine(m.refs):''}<div class="ideabar"><button type="button" class="ideab" data-ideas="${esc(b)}" aria-expanded="false">💡 Sentence ideas <span class="rd">show ▾</span></button></div><div class="ideas" hidden></div></li>`;
  }).join('')+'</ol>';
}
function renderQ2(host,p){
  const q=p.q2, m=p.maps.q2;
  host.innerHTML=`<div class="card"><h3>Question 2 <span class="marks">12 marks</span></h3><p class="instr">Write <b>${q.min}–${q.max} words</b> in French about:</p><p style="font-size:17px;font-weight:700;margin:4px 0">${annotate(q.title)}</p>${bulletList(q.bullets,m)}<div class="note">Cover every bullet. Don’t write a model answer for yourself here — use the hints above to find vocabulary, then write below.</div><div id="edhost"></div></div>`;
  $('#edhost',host).appendChild(editor({key:p.id+':q2',min:q.min,max:q.max,bullets:q.bullets,title:q.title}));
}
function renderQ3(host,p,k){
  const q=p.q3, o=q[k], m=p.maps['q3'+k];
  host.innerHTML=`<div class="card"><h3>Question 3 (${k}) <span class="marks">28 marks</span></h3><p class="instr">Write <b>${q.min}–${q.max} words</b> in French. You answer <b>either (a) or (b)</b> — both are here for practice.</p><p style="font-size:17px;font-weight:700;margin:4px 0">${annotate(o.title)}</p><p class="instr">${annotate(o.intro||'')}</p>${bulletList(o.bullets,m)}<div class="note">Marks: task completion /10 · range of language /10 · accuracy /8. Aim for 2–3 time frames and a few complex structures.</div><div id="edhost"></div></div>`;
  $('#edhost',host).appendChild(editor({key:p.id+':q3'+k,min:q.min,max:q.max,bullets:o.bullets,title:o.title}));
}
/* ---------- Q1 ---------- */
function critOf(t){ const c=(t||'').split(/e\.g\.?[:,]?/i)[0].replace(/[\s,:;]+$/,''); return (c.length>3?c:(t||'')).replace(/([^.])$/,'$1.'); }
const REFSTOP=new Set('refuse vocabulary which cannot considered considered as the any not appropriate word words spelling spellings that than with from for and are is can what such'.split(' '));
function refSet(txt){ return new Set(strip(txt||'').replace(/[^a-z0-9’' \-]/g,' ').split(/\s+/).filter(x=>x.length>2&&!REFSTOP.has(x))); }
function exsOf(txt){ const t=txt||''; const i=t.search(/e\.g\.?[:,]?|:/); const part=i>=0?t.slice(i).replace(/^e\.g\.?[:,]?|^:/,''):''; return part.split(/[,;\/]|\s+|\(|\)/).map(x=>strip(x.replace(/[.“”"]/g,'')).trim()).filter(x=>x.length>1); }
function ovHtml(p,F){
  const W=F.w,H=F.h;
  const ins=F.f.map((f,i)=>{ const n=i+1,x0=f[0]-4,x1=f[2]+4,y=f[1]; const l=x0/W*100,t=(y-21)/H*100,w=(x1-x0)/W*100,h=27/H*100;
    return `<span class="gin q1o" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-gap="${n}" aria-label="Gap ${n}" placeholder="${n}" value="${esc(LS.get('wd:'+p.id+':g'+n,''))}"></span>`; }).join('');
  return `<div class="q1wrap"><div class="q1ov"><img src="img/q1/${p.id}.png" alt="Original Q1 form" draggable="false">${ins}</div></div><p class="note" style="margin:6px 0">Write directly on the original form. The numbered boxes are the gaps (swipe sideways on a phone). Prefer words you can tap? Open the text version below.</p>`;
}
function renderQ1(host,p){
  const q=p.q1; const maps=p.maps.q1; let n=0;
  const F=(window.Q1F||{})[p.id]; const OV=!!F;
  const rows=q.rows.map(r=>{
    const val=annotate(r[1]).replace(/\{<span class="w" data-w="GAP">GAP<\/span>\}|\{GAP\}/g,()=>{ n++; return OV?`<span class="gmark">▢ ${n}</span>`:`<span class="gin" data-n="${n}"><i>${n}</i><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-gap="${n}" aria-label="Gap ${n}" value="${esc(LS.get('wd:'+p.id+':g'+n,''))}"></span>`; });
    return `<tr><td>${annotate(r[0])}</td><td>${val}</td></tr>`;
  }).join('');
  let gh='';
  if(q.gaps.length){
    gh=q.gaps.map((g,gi)=>{
      const label=g.gaps.length>1?`Gaps ${g.gaps.join(' &amp; ')}`:`Gap ${g.gaps[0]}`;
      return `<div class="gc"><h4>${label}</h4><div class="crit">${esc(critOf(g.accept))}</div>${hintLine(maps[gi],'Tricolore 4 — vocabulary:')}<div class="tipbar"><button class="btn sm" data-rev="acc${gi}">Show examples from the mark scheme</button>${g.refuse?`<button class="btn sm" data-rev="ref${gi}">Show what is refused</button>`:''}</div><div class="reveal acc" id="acc${gi}" hidden>${esc(g.accept)}</div><div class="reveal ref" id="ref${gi}" hidden>${esc(g.refuse||'')}</div></div>`;
    }).join('');
  } else gh='<div class="note">The mark scheme for this paper’s Q1 isn’t available, so there are no accepted/refused examples — use the textbook pages below.</div>';
  host.innerHTML=`<div class="card"><h3>Question 1 <span class="marks">5 marks</span></h3><p class="instr">${annotate(q.intro||'Complétez la fiche en français.')} <em>Write <b>one word or a short phrase</b> in each gap. Spelling must be accurate.</em></p>${OV?ovHtml(p,F):''}${OV?`<details class="txtver"><summary>Text version — tap words for meanings</summary><table class="form"><tbody>${rows}</tbody></table></details>`:`<table class="form"><tbody>${rows}</tbody></table>`}<div class="tipbar"><button class="btn pri" id="q1check">Check my spelling</button>${OV?'':'<button class="btn" id="q1img">Show the original form</button>'}<button class="btn" id="q1clear">Clear</button></div><div id="q1res" class="note" style="margin-top:6px"></div>${OV?'':`<img id="q1pic" class="q1img" hidden alt="Original Q1 form" src="img/q1/${p.id}.png">`}</div><div class="card"><h3>Help for each gap</h3><div class="note">Reveal the mark-scheme examples only after you have tried.</div>${gh}</div>`;
  $$('input[data-gap]',host).forEach(i=>i.addEventListener('input',()=>{ LS.set('wd:'+p.id+':g'+i.dataset.gap,i.value); i.parentNode.classList.remove('ok','bad','warn'); }));
  $$('[data-rev]',host).forEach(b=>b.onclick=()=>{ const e=$('#'+b.dataset.rev,host); e.hidden=!e.hidden; });
  if($('#q1img',host)) $('#q1img',host).onclick=e=>{ const im=$('#q1pic',host); im.hidden=!im.hidden; e.target.textContent=im.hidden?'Show the original form':'Hide the original form'; };
  $('#q1clear',host).onclick=()=>{ $$('input[data-gap]',host).forEach(i=>{ i.value=''; LS.set('wd:'+p.id+':g'+i.dataset.gap,''); i.parentNode.classList.remove('ok','bad','warn'); }); $('#q1res',host).textContent=''; };
  $('#q1check',host).onclick=async()=>{
    const sp=await loadSpell(); let ok=0,bad=0,empty=0; const out=[];
    $$('input[data-gap]',host).forEach(inp=>{
      const n=+inp.dataset.gap, v=inp.value.trim(), wrap=inp.parentNode; wrap.classList.remove('ok','bad','warn');
      if(!v){ empty++; return; }
      const g=q.gaps.find(g=>g.gaps.includes(n));
      const sv=strip(v).replace(/[^a-z0-9’' -]/g,'');
      if(g&&refSet(g.refuse).has(sv)){ wrap.classList.add('bad'); bad++; out.push(`Gap ${n}: “${esc(v)}” is listed as a <b>refused</b> answer.`); return; }
      const words=v.split(/\s+/); const unknown=words.filter(w=>!(LEX.lookup(w)||LEX.known(norm(w))||(sp&&(sp.correct(w)||sp.correct(w.toLowerCase())))));
      if(unknown.length){ wrap.classList.add('bad'); bad++; const sug=sp?sp.suggest(unknown[0]).slice(0,3):[]; out.push(`Gap ${n}: “${esc(unknown.join(' '))}” — check the spelling${sug.length?` (${sug.map(esc).join(' / ')}?)`:''}.`); return; }
      const listed=g&&exsOf(g.accept).includes(sv);
      wrap.classList.add(listed?'ok':'warn'); if(listed) ok++; else out.push(`Gap ${n}: spelled correctly. Check it fits the category — the mark scheme accepts <i>any appropriate</i> answer.`);
    });
    $('#q1res',host).innerHTML=`<b>${ok}</b> matched an example in the mark scheme · <b>${bad}</b> to fix · ${empty} empty<br>`+out.join('<br>');
  };
}
/* ---------- spell loader ---------- */
let spellP=null;
function loadSpell(){
  if(spellP) return spellP;
  spellP=new Promise(res=>{
    const s=document.createElement('script'); s.src='js/spell.js';
    s.onload=()=>Promise.all([fetch('fr/index.aff').then(r=>r.text()),fetch('fr/index.dic').then(r=>r.text())]).then(([a,d])=>res(window.NSPELL(a,d))).catch(()=>res(null));
    s.onerror=()=>res(null); document.head.appendChild(s);
  });
  return spellP;
}
/* ---------- editor ---------- */
const ACC=['é','è','ê','ë','à','â','ç','î','ï','ô','ù','û','œ','’','«','»'];
function wordCount(t){ return t.trim()?t.trim().split(/\s+/).filter(x=>/[A-Za-zÀ-ÿ0-9]/.test(x)).length:0; }
function editor(o){
  const box=document.createElement('div'); box.className='ed';
  box.innerHTML=`<div class="bar">${ACC.map(c=>`<button type="button" data-ch="${c}" aria-label="Insert ${c}">${c}</button>`).join('')}</div><textarea spellcheck="false" lang="fr" placeholder="Écrivez votre réponse ici…" aria-label="Your answer"></textarea><div class="foot2"><span class="wc" id="wc">0 words</span><span class="note">target ${o.min}–${o.max}</span><button class="btn pri" data-act="check">✔ Check my writing</button><button class="btn" data-act="tk">⭐ Toolkit</button><button class="btn" data-act="copy">Copy</button><button class="btn" data-act="dl">Download .txt</button><button class="btn" data-act="clr">Clear</button></div><div class="res" id="res"></div>`;
  const ta=$('textarea',box), wc=$('#wc',box), res=$('#res',box); const key='wd:'+o.key.replace(':','-').replace(/^(.+?)-/,'$1:');
  const skey='wd:'+o.key;
  ta.value=LS.get(skey,'')||'';
  const upd=()=>{ const n=wordCount(ta.value); wc.textContent=n+' word'+(n===1?'':'s'); wc.className='wc '+(n===0?'':n<o.min?'low':n>o.max?'high':'ok'); };
  upd();
  ta.addEventListener('input',()=>{ upd(); LS.set(skey,ta.value); });
  box.addEventListener('click',e=>{
    const c=e.target.closest('[data-ch]'); if(c){ const s=ta.selectionStart,t=ta.selectionEnd; ta.value=ta.value.slice(0,s)+c.dataset.ch+ta.value.slice(t); ta.focus(); ta.selectionStart=ta.selectionEnd=s+1; ta.dispatchEvent(new Event('input')); return; }
    const a=e.target.closest('[data-act]'); if(!a) return; const act=a.dataset.act;
    if(act==='check') runCheck(); else if(act==='tk') toggleToolkit(true);
    else if(act==='copy'){ navigator.clipboard&&navigator.clipboard.writeText(ta.value); a.textContent='Copied ✓'; setTimeout(()=>a.textContent='Copy',1200); }
    else if(act==='dl'){ const b=new Blob([ta.value],{type:'text/plain;charset=utf-8'}); const l=document.createElement('a'); l.href=URL.createObjectURL(b); l.download='my-answer.txt'; l.click(); }
    else if(act==='clr'){ if(!ta.value||confirm('Clear your answer?')){ ta.value=''; ta.dispatchEvent(new Event('input')); res.innerHTML=''; } }
  });
  let ignored=new Set();
  async function runCheck(){
    const text=ta.value; if(!text.trim()){ res.innerHTML='<div class="note">Write something first, then press Check.</div>'; return; }
    res.innerHTML='<div class="note">Checking…</div>'; const sp=await loadSpell();
    const an=CHK.analyze(text,{spell:sp}); render(an,text,!!sp);
  }
  function render(an,text,hasSpell){
    const iss=an.issues.filter((x,i)=>!ignored.has(x.i+':'+x.msg));
    const cnt={err:0,warn:0,tip:0}; iss.forEach(x=>cnt[x.sev]++);
    const catN={}; iss.filter(x=>x.sev!=='tip').forEach(x=>catN[x.cat]=(catN[x.cat]||0)+1);
    const CATL={spelling:'Spelling',verb:'Verbs',article:'Articles',agreement:'Agreement',adjective:'Adjectives',relative:'Relative pronouns',pattern:'Set patterns',style:'Style'};
    let h=`<div class="sec">Your result</div><div class="sum">${cnt.err?`<span class="pill err">${cnt.err} to fix</span>`:'<span class="pill good">No clear errors found ✓</span>'}${cnt.warn?`<span class="pill warn">${cnt.warn} to check</span>`:''}${cnt.tip?`<span class="pill tip">${cnt.tip} tip${cnt.tip>1?'s':''}</span>`:''}${Object.keys(catN).map(c=>`<span class="pill warn">${CATL[c]||c}: ${catN[c]}</span>`).join('')}</div>`;
    if(!hasSpell) h+='<div class="note">Spell-check dictionary couldn’t load (open the site over the web, not as a local file) — spelling is checked against the school vocabulary only.</div>';
    // annotated text
    let last=0,ann='',sorted=iss.map((x,i)=>({x,i})).sort((a,b)=>a.x.i-b.x.i);
    sorted.forEach(({x,i})=>{ if(x.i<last) return; ann+=esc(text.slice(last,x.i))+`<mark class="${x.sev}" data-iss="${i}" title="${esc(x.msg)}">${esc(text.slice(x.i,x.j))}</mark>`; last=x.j; });
    ann+=esc(text.slice(last));
    h+=`<div class="ann" id="ann">${ann}</div>`;
    // issues
    if(iss.length){
      h+=`<div class="sec">What to look at (${iss.length})</div>`;
      h+=iss.map((x,i)=>`<div class="iss ${x.sev==='err'?'':x.sev}" id="iss${i}"><div class="cat">${esc(CATL[x.cat]||x.cat)} · ${x.sev==='err'?'fix':x.sev==='warn'?'check':'tip'}</div><div>“<b>${esc(text.slice(x.i,x.j))}</b>” — ${esc(x.msg)}</div>${x.why&&x.why!==x.msg?`<details><summary>Why?</summary>${esc(x.why)}</details>`:''}<div class="fix">${x.fix?`<button class="btn sm pri" data-fix="${i}">Use “${esc(x.fix)}”</button>`:''}${(x.alts||[]).slice(1,4).map((a,k)=>`<button class="btn sm" data-alt="${i}:${k+1}">${esc(a)}</button>`).join('')}<button class="btn sm" data-ign="${i}">Ignore</button></div></div>`).join('');
    }
    // time frames and coverage
    const T=an.tenses; const past=T.pc+T.im+T.pqp, fut=T.fu+T.fp+T.co;
    h+=`<div class="sec">Time frames</div><div class="st"><span class="${T.pr?'u':''}" ${T.pr?'':'style="background:#f3f4f8;border-color:#e2e5ee;color:#667085"'}>present ${T.pr?'✓':'–'}</span><span class="${past?'u':''}" ${past?'':'style="background:#f3f4f8;border-color:#e2e5ee;color:#667085"'}>past ${past?'✓':'–'}</span><span class="${fut?'u':''}" ${fut?'':'style="background:#f3f4f8;border-color:#e2e5ee;color:#667085"'}>future / conditional ${fut?'✓':'–'}</span></div>`;
    const need=timeNeeds(o.bullets); const miss=[]; if(need.past&&!past) miss.push('a <b>past tense</b> (passé composé / imparfait)'); if(need.fut&&!fut) miss.push('a <b>future or conditional</b> (je vais…, je ferai…, j’aimerais…)');
    if(miss.length) h+=`<div class="sg">The questions ask for ${miss.join(' and ')}, but I can’t see one in your answer yet.</div>`;
    const kw=text?strip(text).replace(/[^a-z0-9’' -]/g,' ').split(/\s+/):[];
    h+=`<div class="sec">Bullets covered?</div><div class="cov">`+o.bullets.map((b,i)=>{ const ks=keysOf(b); const hit=ks.length?ks.filter(k=>kw.some(w=>w.startsWith(k))).length:0; const on=ks.length?hit>=Math.max(1,Math.ceil(ks.length/3)):false; return `<div class="${on?'on':''}"><span class="tick">${on?'✔':'○'}</span><span>${i+1}. ${esc(b)}</span></div>`; }).join('')+`</div><div class="note">A rough guide based on keywords — you decide whether each bullet is really answered.</div>`;
    // structures
    const S=an.structures; const lvlOrder=S.missing.slice().sort((a,b)=>(b.lvl-a.lvl)||0);
    h+=`<div class="sec">Complex structures</div><div class="st">${S.used.length?S.used.map(s=>`<span class="u">✓ ${esc(s.name.split('(')[0].trim())}</span>`).join(''):'<span class="note">None detected yet.</span>'}</div>`;
    const pick=[]; const want=(past?[]:['pc','im']).concat(fut?[]:['fp','fu','co']); S.missing.forEach(s=>{ if(want.includes(s.id)) pick.push(s); });
    S.missing.filter(s=>s.lvl>=2&&!pick.includes(s)&&!['neg','time','int','quant'].includes(s.id)||['si','su','ger','apres','dont','conn','op'].includes(s.id)&&!pick.includes(s)&&S.missing.includes(s)).forEach(s=>{ if(!pick.includes(s)) pick.push(s); });
    h+=`<div class="sec">Try adding (one or two)</div>`+pick.slice(0,4).map(s=>`<div class="sg"><b>${esc(s.name)}</b><div class="exs">${esc(s.ex)}</div></div>`).join('')+`<div class="tipbar"><button class="btn" data-act2="tk">Open the A* toolkit ⭐</button></div>`;
    const vt=CHK.variety(text,an.toks); if(vt.length) h+=`<div class="sec">Make it more varied</div>`+vt.map(t=>`<div class="sg">${esc(t.msg)} <span class="note">(used ${t.count}×)</span></div>`).join('');
    h+=`<div class="note" style="margin-top:12px">⚠️ This checker is a helper, not a marker. It catches common patterns (verb endings, avoir/être, gender, adjective agreement and position, relative pronouns, spelling) but it can miss mistakes and can occasionally be wrong — always double-check with your textbook and teacher. Your text never leaves this device.</div>`;
    res.innerHTML=h; res._iss=iss; res._text=text;
  }
  res.addEventListener('click',e=>{
    const iss=res._iss; if(!iss) return;
    const f=e.target.closest('[data-fix]'), alt=e.target.closest('[data-alt]'), ig=e.target.closest('[data-ign]'), mk=e.target.closest('mark[data-iss]'), t2=e.target.closest('[data-act2]');
    if(t2){ toggleToolkit(true); return; }
    if(mk){ const c=$('#iss'+mk.dataset.iss,res); if(c){ c.scrollIntoView({block:'center',behavior:'smooth'}); c.style.outline='2px solid #2457d6'; setTimeout(()=>c.style.outline='',1400); } return; }
    if(ig){ const x=iss[+ig.dataset.ign]; ignored.add(x.i+':'+x.msg); runCheck(); return; }
    let x,fixTxt; if(f){ x=iss[+f.dataset.fix]; fixTxt=x.fix; } else if(alt){ const [i,k]=alt.dataset.alt.split(':').map(Number); x=iss[i]; fixTxt=x.alts[k]; if(/^[A-ZÀ-Ý]/.test(res._text.slice(x.i,x.j))) fixTxt=fixTxt[0].toUpperCase()+fixTxt.slice(1); } else return;
    const t=res._text; ta.value=t.slice(0,x.i)+fixTxt+t.slice(x.j); ta.dispatchEvent(new Event('input')); ignored=new Set(); runCheck();
  });
  return box;
}
function timeNeeds(bullets){
  const t=bullets.join(' ').toLowerCase();
  return {past:/avez\s+\w*(é|i|u|is|it)\b|étiez|a été|dernier|dernière|êtes\s+(allé|arrivé|parti)|hier|qu’est-ce qui s’est passé|s’est passé|avez fait|avez vu|avez pensé|avez visité|avez rencontré|avez eu|vous avez/.test(t), fut:/allez\s+\w+er\b|ferez|aimeriez|voudriez|prochain|avenir|serez|pourrez|allez faire|allez organiser|allez/.test(t)&&/allez\s+(faire|organiser|visiter|inviter|passer|aller)|ferez|aimeriez|voudriez|prochain|avenir|serez|pourrez/.test(t)};
}
const STOP=new Set('vous votre vos quel quelle quels quelles quand comment pourquoi est-ce avez avoir être faire ecrivez ecrire decrivez expliquez donnez details avec pour dans cette cette leur leurs plus tout tous sont etait sera quoi quel dont mais aussi entre apres avant sans sous chez cela ceci elle elles ils votre'.split(' '));
function keysOf(b){ return strip(b).replace(/[^a-z0-9’' -]/g,' ').split(/\s+/).filter(w=>w.length>=5&&!STOP.has(w)).map(w=>w.slice(0,5)).filter((v,i,a)=>a.indexOf(v)===i); }
/* ---------- toolkit ---------- */
function buildToolkit(){
  $('#tkBody').innerHTML='<div class="tkintro">'+window.TOOLKIT_HEAD+'<p><a class="dl" href="IGCSE_French_A_Star_Toolkit.docx" download>⬇ Download as Word (.docx)</a></p></div>'+window.TOOLKIT_SECS.map((s,i)=>`<details class="tks" ${i===0?'open':''}><summary>${esc(s.t)}</summary><div class="tkc">${s.html}</div></details>`).join('');
}
function toggleToolkit(force){
  const tk=$('#toolkit'); const open=force===undefined?tk.hidden:force; tk.hidden=!open; $('#tkBtn').setAttribute('aria-pressed',open?'true':'false'); LS.set('tkOpen',open);
}
$('#tkBtn').onclick=()=>toggleToolkit(); $('#tkClose').onclick=()=>toggleToolkit(false);
buildToolkit();
/* ---------- dictionary ---------- */
let dirFE=true, enP=null;
const D=window.DICTDATA, VSET=new Set(D.V);
const FR_KEYS=(()=>{ const all=new Set(Object.keys(D.D).concat(Object.keys(D.S||{}))); return Array.from(all).filter(k=>k.length>0&&!/^[0-9]/.test(k)).map(k=>({k,s:strip(k)})).sort((a,b)=>a.s<b.s?-1:a.s>b.s?1:0); })();
function loadEN(){ if(window.ENDATA) return Promise.resolve(); if(enP) return enP; enP=new Promise(r=>{ const s=document.createElement('script'); s.src='data/en.js'; s.onload=()=>r(); s.onerror=()=>r(); document.head.appendChild(s); }); return enP; }
function conj(inf){
  const b=FRC.build(inf); const refl=/^se\s|^s’/.test(inf); const base=inf.replace(/^se\s+|^s’/,'');
  const get=(t,p)=>{ for(const f in b.forms) if(b.forms[f].some(x=>x[0]===t&&x[1]===p)) return f; return ''; };
  const rp=['me','te','se','nous','vous','se'], sp=['je','tu','il/elle/on','nous','vous','ils/elles'];
  const line=(t,pre)=>[0,1,2,3,4,5].map(p=>{ let f=get(t,p); if(!f) return ''; let s=sp[p]; if(refl){ let r=rp[p]; if(p===0&&/^[aeiouyéèêàâîïôûhœ]/i.test(f)) return (pre||'')+'je m’'+f; return (pre?pre:'')+s+' '+r+' '+f; } if(p===0&&/^[aeiouyéèêàâîïôûhœ]/i.test(f)) return (pre||'')+'j’'+f; return (pre||'')+s+' '+f; });
  const aux=(LEX.VINFO()[inf]||{}).aux==='e'||refl?['suis','es','est','sommes','êtes','sont']:['ai','as','a','avons','avez','ont']; const pp=b.pp;
  const pc=[0,1,2,3,4,5].map(p=>{ const s=sp[p]; if(refl){ const r=rp[p]; const a=['suis','es','est','sommes','êtes','sont'][p]; return (p===0?'je me ':s+' '+r+' ')+a+' '+pp; } if(!pp) return ''; const ppx=aux[0]==='suis'?(p<3?pp+'(e)':pp+'(e)s'):pp; return (p===0&&aux[0]==='ai'?'j’ai ':s+' '+aux[p]+' ')+ppx; });
  return [['Présent',line('pr')],['Passé composé',pc],['Imparfait',line('im')],['Futur',line('fu')],['Conditionnel',line('co')],['Subjonctif',line('su','que ')]];
}
function deHTML(k){
  const e=LEX.get(k); if(!e) return '';
  const isV=VSET.has(k)||/^(être|avoir|aller|faire)$/.test(k);
  return `<div class="de" data-k="${esc(k)}"><span class="hw">${esc(k)}</span><span class="g">${esc(e[1]||'')}</span><button class="say" data-say="${esc(k)}" aria-label="Listen">🔊</button><button class="say" data-star="${esc(norm(k))}">${stars().includes(norm(k))?'⭐':'☆'}</button><div class="mn">${esc(e[0])}</div>${e[2]&&e[2]!==e[1]+'.'?`<div class="nt">${esc(e[2])}</div>`:''}${isV?`<div class="tipbar"><button class="btn sm" data-conj="${esc(k)}">Conjugation</button></div><div class="cj"></div>`:''}</div>`;
}
/* ---------- sentence translator (on-device, Transformers.js + Opus-MT) ---------- */
const TR={pipes:{},lib:null};
const TR_MODEL={'en-fr':'Xenova/opus-mt-en-fr','fr-en':'Xenova/opus-mt-fr-en'};
async function trPipe(dir,onP){
  if(TR.pipes[dir]) return TR.pipes[dir];
  if(!TR.lib) TR.lib=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/+esm');
  const {pipeline,env}=TR.lib; env.allowLocalModels=false; env.useBrowserCache=true;
  TR.pipes[dir]=await pipeline('translation',TR_MODEL[dir],{dtype:'q8',progress_callback:onP});
  return TR.pipes[dir];
}
function trSplit(t){ return (t.replace(/\s+/g,' ').trim().match(/[^.!?…]+[.!?…]*/g)||[]).map(x=>x.trim()).filter(Boolean); }
function setupTranslate(){
  const box=$('#trd'); if(!box) return; let dir='en-fr', last='';
  const st=$('#trst'), bar=$('#trbar'), out=$('#trout');
  $('#trdir').onclick=e=>{ const b=e.target.closest('[data-t]'); if(!b) return; dir=b.dataset.t; $$('#trdir button').forEach(x=>x.classList.toggle('on',x===b)); out.innerHTML=''; $('#trcp').hidden=true; };
  $('#trcp').onclick=async()=>{ try{ await navigator.clipboard.writeText(last); st.textContent='Copied ✔'; }catch(_){ st.textContent='Select the text to copy.'; } };
  $('#trgo').onclick=async()=>{
    const src=$('#trin').value.trim(); if(!src) return;
    const go=$('#trgo'); go.disabled=true; out.innerHTML=''; $('#trcp').hidden=true;
    try{
      st.textContent='Loading the translation model…'; bar.hidden=false; const fill=bar.firstElementChild; fill.style.width='3%';
      const files={};
      const pipe=await trPipe(dir,pr=>{ if(pr.status==='progress'&&pr.total){ files[pr.file]=[pr.loaded,pr.total]; let l=0,t=0; for(const k in files){ l+=files[k][0]; t+=files[k][1]; } fill.style.width=Math.max(3,Math.round(100*l/t))+'%'; st.textContent='Downloading model… '+Math.round(l/1048576)+' / '+Math.round(t/1048576)+' MB (only the first time)'; } });
      bar.hidden=true; st.textContent='Translating…';
      const parts=trSplit(src), res=[];
      for(const part of parts){ const r=await pipe(part,{max_new_tokens:200}); res.push(((r[0]||{}).translation_text||'').trim()); }
      last=res.join(' '); const fr=dir==='en-fr';
      out.innerHTML=`<div class="trres ${fr?'fr':'en'}">${fr?annotate(last):esc(last)}</div>`; $('#trcp').hidden=false; st.textContent='Done ✔ (hover or tap French words for their meaning)';
    }catch(err){
      bar.hidden=true; st.textContent=''; out.innerHTML='<p class="note">The translator could not start. It needs an internet connection the first time, to download the model, and a recent browser. Please check your connection and try again.</p>'; console.error(err);
    }finally{ go.disabled=false; }
  };
}
function renderDict(q0){
  document.title='Dictionary · IGCSE French Writing';
  app.innerHTML=`<div class="wrap"><div class="dsr"><div class="row"><input id="dq" type="search" placeholder="${dirFE?'Search a French word…':'Search an English word…'}" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="seg"><button data-d="fe" class="${dirFE?'on':''}">FR→EN</button><button data-d="ef" class="${dirFE?'':'on'}">EN→FR</button></div></div><div class="az" id="az">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l=>`<button data-l="${l}">${l}</button>`).join('')}<button data-l="*" title="My saved words">⭐</button></div></div><details class="trd" id="trd"><summary>🌐 Translate a sentence (EN ⇄ FR)</summary><div class="trb"><div class="seg" id="trdir"><button data-t="en-fr" class="on">English → French</button><button data-t="fr-en">French → English</button></div><textarea id="trin" rows="4" placeholder="Type or paste a sentence…" spellcheck="false"></textarea><div class="row" style="gap:8px;margin-top:6px"><button class="btn" id="trgo">Translate</button><button class="btn sm" id="trcp" hidden>Copy</button><span class="note" id="trst" style="margin:0"></span></div><div class="trbar" id="trbar" hidden><i></i></div><div id="trout" class="trout"></div><p class="note">Runs <b>on your device</b> — nothing you type is sent anywhere. The first use downloads a translation model (about 100&nbsp;MB per direction); after that it works offline. Machine translation can be wrong, so use it to check meaning, not as an answer to copy.</p></div></details><div id="dres"></div></div>`;
  const inp=$('#dq'); inp.value=q0||'';
  const out=$('#dres');
  async function doSearch(){
    const q=strip(inp.value.trim().replace(/’/g,"'")); 
    if(!q){ out.innerHTML=`<div class="sub">Type a word, or pick a letter. ${FR_KEYS.length.toLocaleString()} French entries from the Tricolore glossaries, your school lists and the exam papers. Hover or tap any word on a paper to see it here.</div>`; return; }
    if(dirFE){
      const res=[]; const ex=[],st=[],ws=[],inc=[];
      for(const o of FR_KEYS){ const s=o.s.replace(/’/g,"'"); if(s===q) ex.push(o.k); else if(s.startsWith(q)) st.push(o.k); else if(s.includes(' '+q)) ws.push(o.k); else if(q.length>2&&s.includes(q)) inc.push(o.k); if(ex.length+st.length>200) break; }
      const list=[...ex,...st,...ws,...inc].slice(0,80);
      let h='';
      const lk=LEX.lookup(inp.value.trim());
      if(lk&&!list.includes(norm(inp.value.trim()))&&(lk.verbs||lk.morph)) h+=`<div class="de"><div class="hw">${esc(inp.value.trim())}</div><div class="mn">${shortMeaning(inp.value.trim())}</div></div>`;
      h+=list.map(deHTML).join('')||(h?'':`<div class="sub">No entry for “${esc(inp.value)}”. Try the English side, or a different spelling.</div>`);
      out.innerHTML=h;
    } else {
      await loadEN(); const E=window.ENDATA||{}; const keys=Object.keys(E);
      const ex=[],st=[],inc=[]; for(const k of keys){ const s=strip(k); if(s===q) ex.push(k); else if(s.startsWith(q)) st.push(k); else if(q.length>2&&s.includes(q)) inc.push(k); }
      const list=[...ex,...st.sort(),...inc].slice(0,80);
      out.innerHTML=list.map(k=>`<div class="de"><span class="hw">${esc(E[k][0])}</span> → <b>${esc(E[k][1])}</b> <button class="say" data-say="${esc(E[k][1].split(/[;,(]/)[0])}">🔊</button></div>`).join('')||`<div class="sub">No entry for “${esc(inp.value)}”.</div>`;
    }
  }
  inp.addEventListener('input',doSearch);
  app.querySelector('.seg').onclick=e=>{ const b=e.target.closest('[data-d]'); if(!b) return; dirFE=b.dataset.d==='fe'; renderDict(inp.value); };
  $('#az').onclick=async e=>{ const b=e.target.closest('[data-l]'); if(!b) return; const l=b.dataset.l;
    if(l==='*'){ const s=stars(); out.innerHTML=s.length?s.map(w=>LEX.get(w)?deHTML(w):`<div class="de"><span class="hw">${esc(w)}</span><div class="mn">${shortMeaning(w)}</div></div>`).join(''):'<div class="sub">Tap “☆ Save word” on any word to collect it here.</div>'; return; }
    if(dirFE) out.innerHTML=FR_KEYS.filter(o=>o.s[0]===l.toLowerCase()).slice(0,250).map(o=>deHTML(o.k)).join('');
    else { await loadEN(); const E=window.ENDATA||{}; out.innerHTML=Object.keys(E).filter(k=>strip(k)[0]===l.toLowerCase()).sort().slice(0,250).map(k=>`<div class="de"><span class="hw">${esc(E[k][0])}</span> → <b>${esc(E[k][1])}</b></div>`).join(''); } };
  setupTranslate();
  out.onclick=e=>{ const c=e.target.closest('[data-conj]'); if(!c) return; const box=c.closest('.de').querySelector('.cj'); if(box.innerHTML){ box.innerHTML=''; return; } box.innerHTML='<div class="conj">'+conj(c.dataset.conj).map(([t,l])=>`<div><b>${t}</b>${l.filter(Boolean).map(esc).join('<br>')}</div>`).join('')+'</div>'; };
  doSearch(); if(q0) inp.focus();
}
/* ---------- boot ---------- */
if(LS.get('tkOpen',false)&&innerWidth>900) toggleToolkit(true);
route();
if('serviceWorker' in navigator&&false) navigator.serviceWorker.register('sw.js');
})();
