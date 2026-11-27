/* In-browser French writing checker (rule-based, nothing leaves the device).  window.CHK */
(function(root){
'use strict';
const FRC=root.FRC||require('./conj.js'), LEX=root.LEX||require('./lex.js');
const VOW=/^[aeiouyàâäéèêëîïôöùûüœh]/i;
const SUBJ={'je':0,'j’':0,'tu':1,'il':2,'elle':2,'on':2,'nous':3,'vous':4,'ils':5,'elles':5};
const CLIT=new Set(['ne','n’','me','m’','te','t’','se','s’','le','la','l’','les','lui','leur','y','en']);
const ADV=new Set(['pas','déjà','jamais','toujours','bien','souvent','beaucoup','trop','vraiment','enfin','aussi','tout','rien','encore','vite','mal','peu','plus','même','vraiment','déja','parfois','surtout','déjà','tellement','très','assez','presque','récemment','tôt','tard','longtemps','heureusement','ensuite','alors']);
let NOUN=null,ADJ=null,ADJF=null,ready=false;
const strip=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');
/* ---------- adjectives ---------- */
const ADJ_IRR={ // base: [f, mp, fp]
 beau:['belle','beaux','belles'],nouveau:['nouvelle','nouveaux','nouvelles'],vieux:['vieille','vieux','vieilles'],blanc:['blanche','blancs','blanches'],
 long:['longue','longs','longues'],gros:['grosse','gros','grosses'],faux:['fausse','faux','fausses'],doux:['douce','doux','douces'],roux:['rousse','roux','rousses'],
 frais:['fraîche','frais','fraîches'],sec:['sèche','secs','sèches'],fou:['folle','fous','folles'],mou:['molle','mous','molles'],public:['publique','publics','publiques'],
 gentil:['gentille','gentils','gentilles'],bas:['basse','bas','basses'],gris:['grise','gris','grises'],épais:['épaisse','épais','épaisses'],
 favori:['favorite','favoris','favorites'],turc:['turque','turcs','turques'],grec:['grecque','grecs','grecques'],
 tout:['toute','tous','toutes'],
 bon:['bonne','bons','bonnes'],mauvais:['mauvaise','mauvais','mauvaises'],français:['française','français','françaises'],anglais:['anglaise','anglais','anglaises'],
 japonais:['japonaise','japonais','japonaises'],chinois:['chinoise','chinois','chinoises'],suisse:['suisse','suisses','suisses'],
 jeune:['jeune','jeunes','jeunes'],
};
const ADJ_LIST=`grand petit beau joli jeune vieux nouveau bon mauvais gros long haut court premier dernier prochain autre meilleur ancien cher pauvre propre même
rouge bleu vert jaune noir blanc gris rose orange violet marron brun
français anglais allemand espagnol italien suisse belge canadien américain africain chinois japonais indien européen marocain algérien portugais irlandais écossais gallois
content heureux triste fatigué malade fâché furieux surpris déçu inquiet nerveux timide sympa sympathique gentil méchant drôle amusant intéressant ennuyeux passionnant barbant
sportif actif paresseux généreux honnête poli impoli curieux courageux sérieux calme tranquille bavard travailleur intelligent stupide idiot sociable ambitieux créatif organisé
facile difficile important utile inutile possible impossible nécessaire dangereux calme propre sale fort faible riche pauvre lourd léger rapide lent
chaud froid tiède frais humide sec mouillé ensoleillé nuageux pluvieux orageux
délicieux savoureux sucré salé épicé végétarien gras maigre cru cuit frit
moderne ancien historique touristique culturel naturel original traditionnel typique local national international régional rural urbain industriel
confortable agréable désagréable spacieux ensoleillé calme bruyant animé vivant joli laid magnifique splendide superbe merveilleux fantastique formidable génial incroyable parfait excellent affreux horrible terrible
scolaire sportif musical artistique scientifique médical social politique économique écologique numérique électrique
ouvert fermé libre occupé complet plein vide seul prêt sûr certain vrai faux fier jaloux amoureux jaloux marié célibataire étonnant
mignon adorable célèbre connu populaire fréquent récent futur passé présent quotidien hebdomadaire mensuel annuel
vacciné étranger végétal biologique durable plastique recyclable propre vert polluant pollué`.split(/\s+/);
function genAdj(m){
  const o=ADJ_IRR[m]; let f,mp,fp;
  if(o){[f,mp,fp]=o;}
  else if(/e$/.test(m)){f=m;mp=m+'s';fp=m+'s';}
  else if(/eux$/.test(m)){f=m.slice(0,-3)+'euse';mp=m;fp=f+'s';}
  else if(/if$/.test(m)){f=m.slice(0,-2)+'ive';mp=m+'s';fp=f+'s';}
  else if(/er$/.test(m)){f=m.slice(0,-2)+'ère';mp=m+'s';fp=f+'s';}
  else if(/eur$/.test(m)){f=m.slice(0,-3)+'euse';mp=m+'s';fp=f+'s'; if(m==='meilleur'||m==='supérieur'||m==='inférieur'||m==='extérieur'||m==='intérieur'){f=m+'e';fp=f+'s';}}
  else if(/teur$/.test(m)){f=m.slice(0,-3)+'trice';mp=m+'s';fp=f+'s';}
  else if(/(ien|on)$/.test(m)){f=m+'ne';mp=m+'s';fp=f+'s'; if(m==='bon'){f='bonne'}}
  else if(/el$/.test(m)){f=m+'le';mp=m+'s';fp=f+'s';}
  else if(/al$/.test(m)){f=m+'e';mp=m.slice(0,-2)+'aux';fp=f+'s';}
  else if(/et$/.test(m)){f=m+'te';mp=m+'s';fp=f+'s'; if(/^(secret|complet|discret|inquiet|concret)$/.test(m)) f=m.slice(0,-2)+'ète'; if(m==='coquet'||m==='muet'||m==='net'||m==='violet'||m==='mignon') f=m==='violet'?'violette':m+'te';}
  else if(/s$/.test(m)||/x$/.test(m)){f=m+(/[sx]$/.test(m)?'e':'e');mp=m;fp=f+'s';}
  else {f=m+'e';mp=m+'s';fp=f+'s';}
  if(m==='mignon'){f='mignonne';}
  if(m==='violet'){f='violette';}
  if(m==='prêt'){f='prête';}
  if(m==='gentil'){f='gentille';}
  if(m==='ancien'){f='ancienne';}
  if(m==='européen'||m==='canadien'||m==='américain'||m==='africain'||m==='marocain'||m==='algérien'||m==='indien'||m==='italien'||m==='végétarien'||m==='musical'){}
  return {m,f,mp,fp};
}
const INVAR=new Set('orange marron rose sympa super cool chic génial bien mal'.split(' '));
const INVAR_COL=new Set(['orange','marron']);
const BAGS=new Set('grand petit beau joli jeune vieux nouveau bon mauvais gros long haut premier autre meilleur'.split(' '));
const BEFORE_OK=new Set([...BAGS,'futur','actuel','éventuel','dernier','prochain','ancien','cher','pauvre','propre','même','seul','vrai','certain','tel','différent','joli','court','chaque','faux','merveilleux','magnifique','splendide','superbe','formidable','fantastique','excellent','horrible','terrible','affreux','incroyable','énorme','parfait','charmant','charmante','mignon','délicieux','agréable','gentil','sympathique','laid','large','pire','moindre','principal','double','simple','sacré']);
function initAdj(){
  ADJ={};ADJF={};
  for(const m of ADJ_LIST){ if(ADJ[m])continue; const g=genAdj(m); ADJ[m]=g;
    const reg=(f,tag)=>{ (ADJF[f]=ADJF[f]||[]).push({m,tag}); };
    reg(g.m,'ms'); reg(g.f,'fs'); reg(g.mp,'mp'); reg(g.fp,'fp'); }
  // Extra forms
  for(const k of ['bel','nouvel','vieil']) ADJF[k]=[{m:k==='bel'?'beau':k==='nouvel'?'nouveau':'vieux',tag:'ms'}];
}
/* ---------- nouns ---------- */
function initNouns(){
  NOUN={};
  const D=LEX._D?LEX._D():null; 
}
function nounGender(w){ if(!w||FUNC.has(w)||MF.has(w)) return null; return LEX.gender(w); }
function isNoun(w){ return !!nounGender(w); }
/* ---------- tokenizer ---------- */
const WRE=/[Aa]ujourd['’]hui|[Qq]uelqu['’]une?|presqu['’]île|[A-Za-zÀ-ÿŒœ]+(?=['’][A-Za-zÀ-ÿŒœ])['’]|[A-Za-zÀ-ÿŒœ]+(?:-[A-Za-zÀ-ÿŒœ]+)*(?:\((?:e|es|s|ne)\))?|\d+(?:[.,:]\d+)?|\S/g;
function tokenize(text){
  const toks=[]; let m;
  WRE.lastIndex=0;
  while((m=WRE.exec(text))){
    const s=m[0]; const isW=/^[A-Za-zÀ-ÿŒœ]/.test(s);
    toks.push({s,w:s.toLowerCase().replace(/'/g,'’'),i:m.index,j:m.index+s.length,k:isW?'w':/^\d/.test(s)?'n':'p'});
  }
  return toks;
}
function sentences(toks){
  const out=[]; let cur=[];
  for(const t of toks){ cur.push(t); if(t.k==='p'&&/^[.!?…]$/.test(t.s)){ out.push(cur); cur=[]; } }
  if(cur.length) out.push(cur);
  return out;
}
/* ---------- verb helpers ---------- */
function vtags(w){ const x=LEX.VIDX()[w]; return x||null; }
function finTags(w){ const x=vtags(w); return x?x.filter(a=>a.t==='pr'||a.t==='im'||a.t==='fu'||a.t==='co'||a.t==='su'):[]; }
function formOf(inf,t,p){ const b=FRC.build(inf); for(const f in b.forms) if(b.forms[f].some(x=>x[0]===t&&x[1]===p)) return f; return null; }
function ppOf(inf){ const b=FRC.build(inf); return b.pp; }
function isInf(w){ const x=vtags(w); return !!x&&x.some(a=>a.t==='inf'); }
function auxOf(inf){ const base=inf.replace(/^se\s+|^s’/,''); return LEX.VINFO()[inf]?LEX.VINFO()[inf].aux:'a'; }
const ETRE_V=new Set('aller venir arriver partir entrer rester tomber naître mourir retourner devenir revenir parvenir'.split(' '));
const AVOIR_V=new Set('manger boire faire voir prendre avoir mettre dire lire écrire jouer regarder acheter visiter parler nager danser chanter travailler finir choisir commencer découvrir apprendre comprendre rencontrer trouver utiliser écouter chercher'.split(' '));
const MODALS=new Set('veux veut voulons voulez veulent peux peut pouvons pouvez peuvent dois doit devons devez doivent sais sait savons savez savent vais va allons allez vont voudrais voudrait voudriez voudrions voudraient pourrais pourrait pourriez pourrions pourraient devrais devrait devriez devrions devraient aimerais aimerait aimeriez aimerions aimeraient aime aimes aimons aimez aiment adore adores adorons adorez adorent déteste détestes détestons détestez détestent préfère préfères préférons préférez préfèrent espère espères espérons espérez espèrent vaudrait faut'.split(' '));
const MODAL_VERBS={veux:1,veut:1,voulons:1,voulez:1,veulent:1};
/* ---------- analysis ---------- */
function analyze(text,opts){
  opts=opts||{};
  const issues=[]; const toks=tokenize(text);
  const add=(a)=>{ issues.push(a); };
  const sents=sentences(toks);
  const W=toks.filter(t=>t.k==='w'||t.k==='n');
  const wordsCount=text.trim()?text.trim().split(/\s+/).filter(x=>/[A-Za-zÀ-ÿ0-9]/.test(x)).length:0;
  const tenses={pr:0,pc:0,im:0,fu:0,fp:0,co:0,su:0,pqp:0,imp:0};
  let flagged=new Set();
  const flag=(t,issue)=>{ issue.i=issue.i!=null?issue.i:t.i; issue.j=issue.j!=null?issue.j:t.j; add(issue); };
  for(const s of sents){
    const w=s.filter(t=>t.k==='w'); const n=w.length;
    if(!n) continue;
    // sentence-initial capital
    const f=s.find(t=>t.k==='w'||t.k==='n');
    if(f&&f.k==='w'&&/^[a-zà-ÿ]/.test(f.s)) add({sev:'tip',cat:'style',i:f.i,j:f.j,msg:'Start every sentence with a capital letter.',fix:f.s[0].toUpperCase()+f.s.slice(1),why:'Capital letter at the start of a sentence.'});
    for(let k=0;k<n;k++){
      const t=w[k], prev=w[k-1], next=w[k+1], nx2=w[k+2];
      const wd=t.w;
      /* contractions */
      if((wd==='à'||wd==='de')&&next&&(next.w==='le'||next.w==='les')&&!(nx2&&vtags(nx2.w)&&!nounGender(nx2.w)&&!ADJF[nx2.w])){
        const fx=wd==='à'?(next.w==='le'?'au':'aux'):(next.w==='le'?'du':'des');
        add({sev:'err',cat:'article',i:t.i,j:next.j,msg:`“${t.s} ${next.s}” must contract to “${fx}”.`,fix:fx,why:'à + le → au; à + les → aux; de + le → du; de + les → des (contractions).'});
      }
      /* elision */
      if(next && /^\s*$/.test(text.slice(t.j,next.i)) && VOW.test(strip(next.w)) && !/^(h(?:aricot|éros|ibou|aut|onte|asard|uit|achis|ockey|anbal|asch|amburger))/i.test(next.w) ){
        const el={'je':'j’','le':'l’','la':'l’','de':'d’','ne':'n’','me':'m’','te':'t’','se':'s’','que':'qu’','ce':'c’'};
        if(el[wd] && !(wd==='le'&&nx2&&false)){
          // skip when next is a number/uppercase? keep simple; "le onze" exceptions skipped
          if(!(next.w==='onze'||next.w==='onzième'||/^(yaourt|yoga|yacht)$/.test(next.w)) && !(wd==='la'&&false)){
            const fx=el[wd]+next.s; const isH=/^h/i.test(next.w);
            if(!(isH&&hAspire(next.w))) add({sev:'err',cat:'article',i:t.i,j:next.j,msg:`Elision needed: “${t.s} ${next.s}” → “${fx}”.`,fix:fx,why:'Before a vowel or a silent h, je/le/la/de/ne/me/te/se/que/ce lose their vowel: j’ai, l’école, d’abord, n’est…'});
          }
        }
      }
      if((wd==='si')&&next&&(next.w==='il'||next.w==='ils')) add({sev:'err',cat:'article',i:t.i,j:next.j,msg:`“si ${next.s}” → “s’${next.s}”.`,fix:'s’'+next.s,why:'si + il(s) → s’il(s) (but si elle stays si elle).'});
      /* ce + vowel */
      if(wd==='ce'&&next&&/^[aeiouéèêh]/.test(next.w)&&isNoun(next.w)&&nounGender(next.w)==='m'&&!isInf(next.w)) add({sev:'err',cat:'article',i:t.i,j:t.j,msg:`Before a masculine noun starting with a vowel use “cet”: cet ${next.s}.`,fix:'cet',why:'ce → cet before a vowel or silent h (cet homme, cet ami).'});
      /* negation: pas un/une/des → pas de */
      if(wd==='pas'&&next&&(next.w==='un'||next.w==='une'||next.w==='des'||next.w==='du'||next.w==='de la'||next.w==='de')&&k>0){
        const vb=w.slice(Math.max(0,k-4),k).some(x=>/^(ai|as|a|avons|avez|ont|n’ai|n’as|n’a|mange|mangeons|mangez|mangent|bois|buvons|buvez|boivent|prends|prend|prenons|prenez|prennent|achète|achetons|achetez|achètent|aime|aimes|aiment|aimez|aimons|fais|fait|faisons|faites|font|vois|voit|voyons|voyez|voient|veux|veut|voulons|voulez|veulent)$/.test(x.w))&&!w.slice(Math.max(0,k-4),k).some(x=>/^(suis|es|est|sommes|êtes|sont|c’|c’est|était|étaient|sera|seront)$/.test(x.w));
        if(vb&&!(next.w==='un'&&nx2&&/^(seul|autre|des?)$/.test(nx2.w)) ) {
          const n2=w[k+1]; const fx=(nx2&&VOW.test(strip(nx2.w)))?'d’':'de';
          if(next.w!=='de'&&next.w!=='du') add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`After a negative (ne … pas) “${next.s}” becomes “de/d’”: pas ${fx}.`,fix:fx,why:'un/une/des/du/de la → de (d’ before a vowel) after ne … pas / jamais / plus — except with être.',join:fx==='d’'});
        }
      }
      if((wd==='beaucoup'||wd==='trop'||wd==='assez'||wd==='peu')&&next&&(next.w==='des'||next.w==='du'||next.w==='de')&&next.w!=='de'&&nx2) add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`After “${t.s}” use “de/d’”, not “${next.s}”.`,fix:VOW.test(strip(nx2.w))?'d’':'de',why:'Quantity word + de (beaucoup de gens, trop de bruit). No article after de.',join:VOW.test(strip(nx2.w))});
      /* plus bon / plus bien / très beaucoup */
      if(wd==='plus'&&next&&next.w==='bon') add({sev:'err',cat:'adjective',i:t.i,j:next.j,msg:'“plus bon” → “meilleur” (better).',fix:'meilleur',why:'Irregular comparative: bon → meilleur; bien → mieux.'});
      if(wd==='plus'&&next&&next.w==='meilleur') add({sev:'err',cat:'adjective',i:t.i,j:next.j,msg:'“plus meilleur” — just say “meilleur”.',fix:'meilleur',why:'meilleur already means “better”.'});
      if(wd==='très'&&next&&next.w==='beaucoup') add({sev:'err',cat:'style',i:t.i,j:next.j,msg:'“très beaucoup” is not French: use “beaucoup” or “très”.',fix:'beaucoup',why:'très + adjective/adverb; beaucoup + verb or de + noun.'});
      /* avoir expressions with être */
      if(prev&&(prev.w==='suis'||prev.w==='es'||prev.w==='est'||prev.w==='sommes'||prev.w==='êtes'||prev.w==='sont')&&/^(faim|soif|peur|raison|tort|sommeil|chaud|froid|mal|envie|besoin|honte)$/.test(wd)&&k>=2&&SUBJ[w[k-2].w]!=null&&!(wd==='mal'||wd==='chaud'&&false)){
        const ps=SUBJ[w[k-2].w]; const aux=['ai','as','a','avons','avez','ont'][ps];
        if(wd!=='mal'&&!(wd==='chaud'&&prev.w==='est'&&w[k-2].w==='il'&&false)) add({sev:'err',cat:'verb',i:prev.i,j:t.j,msg:`In French you “have” ${wd}: ${w[k-2].s} ${aux} ${wd}.`,fix:aux+' '+t.s,why:'avoir faim/soif/peur/chaud/froid/raison/tort/sommeil/besoin/envie — never être. (Weather is different: il fait chaud/froid.)'});
      }
      /* age */
      if(wd==='ans'&&prev&&prev.k==='n'&&k>=2&&/^(suis|es|est|sommes|êtes|sont)$/.test(w[k-2].w)){
        const sp=w[k-3]; const ps=sp&&SUBJ[sp.w]!=null?SUBJ[sp.w]:null;
        const aux=ps!=null?['ai','as','a','avons','avez','ont'][ps]:'ai';
        add({sev:'err',cat:'verb',i:w[k-2].i,j:t.j,msg:`Age uses avoir: “${sp?sp.s+' ':''}${aux} ${prev.s} ans”.`,fix:aux+' '+prev.s+' ans',why:'In French you HAVE an age: j’ai 15 ans (never je suis 15 ans).'});
      }
      /* jouer à / de */
      if(/^(joue|joues|jouons|jouez|jouent|jouais|jouait|jouer|joué|jouerai|jouera|jouerais|jouait)$/.test(wd)&&next){
        const isSport=/^(football|foot|tennis|basket|basket-ball|basketball|rugby|golf|cricket|badminton|volley|volley-ball|hockey|ping-pong|handball|cartes|échecs|boules|pétanque)$/;
        const isInstr=/^(guitare|piano|violon|flûte|batterie|trompette|clarinette|saxophone|violoncelle|harmonica|tambour|harpe|accordéon|basse)$/;
        if((next.w==='le'||next.w==='la'||next.w==='l’'||next.w==='les')&&nx2){
          if(isSport.test(nx2.w)) add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`jouer + sport uses “à” (au/à la): jouer au ${nx2.s}.`,fix:(next.w==='la'||next.w==='l’'&&nounGender(nx2.w)==='f')?'à la':next.w==='les'?'aux':'au',why:'jouer à + game/sport (au foot, à la pétanque); jouer de + instrument (de la guitare).'});
          else if(isInstr.test(nx2.w)) add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`jouer + instrument uses “de”: jouer de la ${nx2.s}.`,fix:next.w==='le'?'du':next.w==='la'?'de la':next.w==='les'?'des':'de l’',why:'jouer de + instrument (du piano, de la guitare); jouer à + sport.'});
        }
      }
      if(/^(fais|fait|faisons|faites|font|faisais|faisait|faire|ferai|ferais)$/.test(wd)&&next&&(next.w==='le'||next.w==='la')&&nx2&&/^(sport|natation|musique|danse|judo|karaté|camping|football|cuisine|vélo|ski|yoga|shopping|surf|golf|théâtre|photographie|peinture|équitation|voile|escalade|gymnastique|boxe|planche|randonnée|piscine)$/.test(nx2.w)&&!/^(cuisine|natation|danse|randonnée|photographie|peinture|équitation|voile|escalade|gymnastique|boxe)$/.test(nx2.w)){
        add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`With faire + activity use du/de la: faire ${nx2.w==='musique'?'de la':'du'} ${nx2.s}.`,fix:next.w==='la'?'de la':'du',why:'faire du sport, faire de la natation, faire de l’équitation (partitive), not faire le sport.'});
      }
      /* countries & cities */
      if(/^(vais|vas|va|allons|allez|vont|aller|allé|allée|habite|habites|habitons|habitez|habitent|habiter|vit|vivons|vivez|vivent|suis allé)$/.test(wd)&&next&&next.w==='à'&&nx2&&/^(france|angleterre|espagne|italie|allemagne|belgique|suisse|inde|chine|grèce|irlande|écosse|australie|russie|turquie|norvège|suède|afrique|europe|asie|amérique)$/.test(nx2.w))
        add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`Feminine countries take “en”: en ${nx2.s}.`,fix:'en',why:'en + feminine country (en France); au + masculine country (au Canada); aux + plural (aux États-Unis); à + city (à Paris).'});
      if(/^(vais|vas|va|allons|allez|vont|aller|allé|allée|habite|habites|habitons|habitez|habitent|habiter|vit|vivons|vivez|vivent)$/.test(wd)&&next&&/^(à|en)$/.test(next.w)&&nx2&&/^(paris|londres|lyon|marseille|nice|bordeaux|toulouse|mumbai|nashik|delhi|pune|rome|madrid|berlin|new|genève|lille)$/.test(nx2.w)&&next.w==='en')
        add({sev:'err',cat:'article',i:next.i,j:next.j,msg:`Cities take “à”: à ${nx2.s}.`,fix:'à',why:'à + city (à Paris, à Londres).'});
      if(/^(vais|vas|va|allons|allez|vont|aller)$/.test(wd)&&next&&next.w==='à'&&nx2&&/^(pied|vélo|cheval|moto)$/.test(nx2.w)===false&&false){}
      /* "par pied" */
      if(wd==='par'&&next&&next.w==='pied') add({sev:'err',cat:'pattern',i:t.i,j:next.j,msg:'“à pied” (on foot).',fix:'à pied',why:'à pied, à vélo, à cheval; en voiture/bus/train/avion.'});
      if(wd==='en'&&next&&/^(vélo|moto|cheval|pied)$/.test(next.w)) add({sev:'warn',cat:'pattern',i:t.i,j:next.j,msg:`“à ${next.w}” (not en ${next.w}).`,fix:'à '+next.s,why:'à pied / à vélo / à moto / à cheval; en voiture / en bus / en train / en avion / en bateau.'});
      if(wd==='à'&&next&&/^(voiture|bus|train|avion|bateau|métro|taxi|autocar)$/.test(next.w)&&prev&&/^(vais|vas|va|allons|allez|vont|voyage|voyages|voyageons|voyagez|voyagent|vient|viens|venons|venez|viennent|y|vais)$/.test(prev.w)) add({sev:'err',cat:'pattern',i:t.i,j:t.j,msg:`en ${next.s} (not à ${next.s}).`,fix:'en',why:'en voiture/bus/train/avion/bateau/métro; à pied/vélo/moto/cheval.'});
      /* avant/après + infinitive */
      if(wd==='avant'&&next&&isInf(next.w)&&!isNoun(next.w)&&/er$|ir$|re$/.test(next.w)&&next.w!=='être') add({sev:'err',cat:'pattern',i:t.i,j:next.j,msg:`avant DE + infinitive: avant de ${next.s}.`,fix:'avant de '+next.s,why:'avant de + infinitive; après avoir/être + past participle (après avoir mangé).'});
      if(wd==='après'&&next&&isInf(next.w)&&!/^(avoir|être)$/.test(next.w)&&/(er|ir|re)$/.test(next.w)&&!isNoun(next.w)&&next.w!=='être'){
        const inf=vtags(next.w).find(a=>a.t==='inf').inf; const pp=ppOf(inf); const aux=auxOf(inf)==='e'?'être':'avoir';
        add({sev:'err',cat:'pattern',i:t.i,j:next.j,msg:`après + perfect infinitive: après ${aux} ${pp}.`,fix:'après '+aux+' '+pp,why:'après avoir/être + past participle: après avoir mangé, après être arrivé(e).'});
      }
      if(wd==='après'&&next&&next.w==='de'&&nx2&&isInf(nx2.w)&&!isNoun(nx2.w)){
        const inf=vtags(nx2.w).find(a=>a.t==='inf').inf; const pp=ppOf(inf); const aux=auxOf(inf)==='e'?'être':'avoir';
        add({sev:'err',cat:'pattern',i:t.i,j:nx2.j,msg:`après (no “de”) + avoir/être + participle: après ${aux} ${pp}.`,fix:'après '+aux+' '+pp,why:'après avoir/être + past participle.'});
      }
    }
    /* ---- verb agreement & tenses ---- */
    for(let k=0;k<n;k++){
      const t=w[k]; const wd=t.w;
      // subject pronoun directly before verb (allowing clitics/ne/adverbs in between)
      if(SUBJ[wd]!=null){
        const ps=SUBJ[wd]; let q=k+1; const clit=[];
        while(q<n&&(CLIT.has(w[q].w)||w[q].w==='pas'&&false)) { clit.push(w[q]); q++; }
        // object-pronoun ambiguity: nous/vous as object after subject
        const v=w[q]; if(!v) continue;
        if(['nous','vous'].includes(wd)&&k>0&&SUBJ[w[k-1].w]!=null&&!['nous','vous','il','elle','on','ils','elles','je','tu'].includes(w[k-1].w)) {}
        if(['nous','vous'].includes(wd)&&k>0){ const pw=w[k-1]; const gapTxt=text.slice(pw.j,t.i); if(SUBJ[pw.w]!=null) continue; if(!/[,;:]/.test(gapTxt)&&!/^(et|mais|que|qu’|où|si|quand|lorsque|parce|car|donc|puis|alors|ensuite|aussi|ou|comme|puisque|hier|demain|d’abord|enfin|après|avant|bientôt|souvent|toujours|jamais|maintenant|ici|là|déjà|pourtant|cependant)$/.test(pw.w)) continue; }
        if(['nous','vous'].includes(wd)&&k>0&&/^(qui|que|qu’|où|si|et|mais|donc|parce|puisque|quand|lorsque|comme)$/.test(w[k-1].w)===false&&w[k-1].k==='w'&&!/^(que|qu’)$/.test(w[k-1].w)&&false){}
        const x=vtags(v.w); const fin=finTags(v.w);
        if(!x) continue;
        const isFin=fin.length>0;
        if(isFin){
          // tense counting
          const okp=fin.filter(a=>a.p===ps);
          if(okp.length){ for(const a of okp){ if(a.t==='pr')tenses.pr++; if(a.t==='im')tenses.im++; if(a.t==='fu')tenses.fu++; if(a.t==='co')tenses.co++; } }
          else{
            // wrong person
            const first=fin.find(a=>a.t==='pr')||fin[0]; let cand=null;
            if(!(wd==='on'&&false)){
              // prefer same verb/tense
              for(const a of fin){ const c=formOf(a.inf,a.t,ps); if(c&&c!==v.w){cand=c;break;} }
              if(!cand) continue;
              // don't flag when previous word is a subject-like word making this an object use e.g. "il nous"
              add({sev:'err',cat:'verb',i:v.i,j:v.j,msg:`Verb ending doesn’t match “${t.s}”: ${t.s} ${cand.replace(/^/,'')}.`,fix:capLike(v.s,cand),why:`${t.s} needs the ${FRC.P[ps]} form of ${first.inf}.`});
            }
          }
        } else {
          const onlyInf=x.some(a=>a.t==='inf')&&!x.some(a=>a.t==='pp');
          const hasPP=x.some(a=>a.t==='pp');
          if(x.some(a=>a.t==='inf')&&/(er|ir|re|oir)$/.test(v.w)&&!x.some(a=>a.t==='pp')){
            const inf=x.find(a=>a.t==='inf').inf; const pr=formOf(inf,'pr',ps);
            if(pr&&pr!==v.w&&!(w[k-1]&&/^(pour|sans|avant|après|afin|à|de|d’|vouloir|pouvoir|devoir|aller|aimer|préférer|détester|adorer|savoir|faut|et|ou|mais|comment|que|qu’)$/.test(w[k-1].w)&&false))
              add({sev:'err',cat:'verb',i:v.i,j:v.j,msg:`Conjugate the verb after “${t.s}”: ${t.s} ${pr}.`,fix:pr,why:`After a subject you need a conjugated verb, not the infinitive (${inf}). Present: ${pr}.`});
          } else if(hasPP&&!x.some(a=>a.t==='inf')&&clit.length===0){
            const a=x.find(a=>a.t==='pp'); const inf=a.inf; const aux=(auxOf(inf)==='e')?['suis','es','est','sommes','êtes','sont'][ps]:(wd==='je'?'j’ai':['ai','as','a','avons','avez','ont'][ps]);
            if(!ADJF[v.w]&&!/^(été|eu)$/.test(v.w)) add({sev:'err',cat:'verb',i:t.i,j:v.j,msg:`Missing auxiliary: “${wd==='je'&&auxOf(inf)!=='e'?'j’ai':t.s+' '+aux} ${v.s}”.`,fix:(wd==='je'&&auxOf(inf)!=='e')?'j’ai '+v.s:t.s+' '+aux+' '+v.s,why:'Passé composé = avoir/être + past participle.'});
          }
        }
      }
      /* aux + participle patterns */
      if(AUXA[wd]!=null||AUXE[wd]!=null){
        const subj=w[k-1]; let sp=null; let q=k-1; 
        // subject pronoun before aux (allow clitics ne/n’/me/te/se/s’ before)
        while(q>=0&&CLIT.has(w[q].w)&&!/^(le|la|l’|les|lui|leur|y|en)$/.test(w[q].w)&&false) q--;
        let refl=false; let qq=k-1;
        while(qq>=0&&(w[qq].w==='ne'||w[qq].w==='n’'||['me','m’','te','t’','se','s’','nous','vous','y','en','l’','le','la','les'].includes(w[qq].w))){ if(['me','m’','te','t’','se','s’'].includes(w[qq].w)) refl=true; if(w[qq].w==='nous'||w[qq].w==='vous'){ if(qq-1>=0&&SUBJ[w[qq-1].w]!=null){} else break;} qq--; }
        const sub=w[qq]; const ps=sub&&SUBJ[sub.w]!=null?SUBJ[sub.w]:(sub&&(sub.w==='j’'||sub.w==='je')?0:null);
        if(ps==null||ps!==(AUXA[wd]!=null?AUXA[wd]:AUXE[wd])&&!(wd==='a'&&ps===2)&&!(wd==='est'&&ps===2)) { /* subject unknown / mismatch */ if(ps==null) continue; }
        let r=k+1; while(r<n&&(ADV.has(w[r].w))) r++; const X=w[r]; if(!X) continue;
        const xt=vtags(X.w); if(!xt) continue;
        const xpp=xt.filter(a=>a.t==='pp'), xinf=xt.some(a=>a.t==='inf'), xfin=finTags(X.w).length>0;
        if(AUXA[wd]!=null){
          // avoir + infinitive instead of participle
          if(xinf&&!xpp.length&&/(er|ir|re|oir)$/.test(X.w)&&!/^(être|avoir)$/.test(X.w)){
            const inf=xt.find(a=>a.t==='inf').inf; const pp=ppOf(inf);
            if(ETRE_V.has(inf)&&!refl&&ps<=5&&sub&&text.slice(sub.j,t.i).trim()===''||ETRE_V.has(inf)&&!refl&&sub&&sub.w==='j’'){ const au=['suis','es','est','sommes','êtes','sont'][ps]; const sj=sub.w==='j’'?'je':sub.s; add({sev:'err',cat:'verb',i:sub.i,j:X.j,msg:`“${inf}” takes être in the passé composé: ${sj} ${au} ${pp}.`,fix:capLike(sub.s,sj+' '+au+' '+pp),why:'aller, venir, arriver, partir, entrer, rester, tomber, naître, mourir, retourner, devenir, revenir and reflexive verbs use être, and the participle agrees with the subject.'}); continue; }
            add({sev:'err',cat:'verb',i:X.i,j:X.j,msg:`After “${t.s}” use the past participle: ${pp}.`,fix:pp,why:'Passé composé = avoir + past participle (-er → -é): j’ai mangé, il a fini, nous avons vendu.'});
          } else if(xpp.length&&!xinf){
            tenses.pc++;
            const inf=xpp[0].inf;
            if(ETRE_V.has(inf)&&!refl){ const au=['suis','es','est','sommes','êtes','sont'][ps]; 
              add({sev:'err',cat:'verb',i:(wd==='ai'&&w[k-1]&&w[k-1].w==='j’')?w[k-1].i:t.i,j:t.j,msg:`“${inf}” takes être in the passé composé: ${ps===0?'je':sub.s} ${au} ${X.s}.`,fix:(ps===0?'je ':'')+au,why:'DR MRS VANDERTRAMP verbs (aller, venir, arriver, partir, entrer, rester, tomber, naître, mourir, retourner, devenir…) and reflexive verbs use être.'}); }
          }
          // pluperfect
        } else if(AUXE[wd]!=null){
          if(xinf&&!xpp.length&&/(er|ir|re)$/.test(X.w)&&!isNoun(X.w)&&!ADJF[X.w]&&false){}
          if(xpp.length){
            const inf=xpp[0].inf; const ptag=xpp.map(a=>a.p);
            tenses.pc++;
            const pos=xpp[0].p; // 0 ms 1 fs 2 mp 3 fp
            if(ETRE_V.has(inf)||refl){
              const gen=(sub.w==='elle'||sub.w==='elles')?'f':(sub.w==='ils')?'m':null;
              const plural=(sub.w==='ils'||sub.w==='elles'||sub.w==='nous'||sub.w==='vous'&&false);
              const want=sub.w==='elle'?1:sub.w==='elles'?3:sub.w==='ils'?2:(sub.w==='nous'?2:null);
              if(want!=null&&!ptag.includes(want)&&!(refl&&/^(se|s’)$/.test(w[qq+1]&&w[qq+1].w||''))&&true){
                const b=FRC.build(inf).forms; let fx=null; for(const f in b) if(b[f].some(x=>x[0]==='pp'&&x[1]===want)) fx=f;
                if(refl&&false){}
                if(fx&&fx!==X.w&&!/^(s’|se|me|m’|te|t’|nous|vous)$/.test(w[qq+1]?w[qq+1].w:'')|| (fx&&fx!==X.w&&!refl)) add({sev:'err',cat:'agreement',i:X.i,j:X.j,msg:`Agree the participle with “${sub.s}”: ${fx}.`,fix:fx,why:`With être, the past participle agrees with the subject (elle → -e, ils → -s, elles → -es).`});
              }
            } else if(AVOIR_V.has(inf)&&ps<=1&&!refl&&xpp.some(a=>a.p===0)&&X.w===ppOf(inf)){
              add({sev:'warn',cat:'verb',i:t.i,j:t.j,msg:`“${inf}” normally takes avoir: ${ps===0?'j’ai':sub.s+' '+['ai','as','a','avons','avez','ont'][ps]} ${X.s}.`,fix:(ps===0?'j’ai':['ai','as','a','avons','avez','ont'][ps]),why:'Only a short list of verbs (aller, venir, arriver, partir… and reflexives) takes être.'});
            }
          }
        }
        if((wd==='avais'||wd==='avait'||wd==='avions'||wd==='aviez'||wd==='avaient'||wd==='étais'||wd==='était'||wd==='étions'||wd==='étiez'||wd==='étaient')&&xpp.length) tenses.pqp++;
      }
      /* modal + conjugated verb */
      if(MODALS.has(wd)&&!(k>=2&&/^(que|qu’|dont|où)$/.test(w[k-2].w))&&k>0&&(SUBJ[w[k-1].w]!=null||/^(qui|que|qu’)$/.test(w[k-1].w)===false&&false)||(MODALS.has(wd)&&k>1&&SUBJ[w[k-2].w]!=null&&(w[k-1].w==='ne'||w[k-1].w==='n’'))){
        let r=k+1; while(r<n&&(CLIT.has(w[r].w)||w[r].w==='pas'||w[r].w==='jamais'||w[r].w==='plus'||w[r].w==='bien'||w[r].w==='tous'||w[r].w==='toujours')) { if(/^(le|la|l’|les|lui|leur|y|en|me|m’|te|t’|se|s’|nous|vous)$/.test(w[r].w)) {} r++; }
        const X=w[r]; if(X&&X.w!=='à'&&X.w!=='de'){
          const xt=vtags(X.w);
          if(xt&&!xt.some(a=>a.t==='inf')&&!xt.some(a=>a.t==='pp')&&finTags(X.w).length&&!(wd==='aime'&&false)&&!isNoun(X.w)){
            const a=finTags(X.w)[0]; const inf=a.inf; add({sev:'err',cat:'verb',i:X.i,j:X.j,msg:`After “${t.s}” use the infinitive: ${inf}.`,fix:inf,why:'modal / aimer / aller + infinitive: je veux manger, il peut venir, nous allons jouer.'});
          }
        }
      }
      if((wd==='pour'||wd==='sans')&&w[k+1]){ const X=w[k+1]; const xt=vtags(X.w);
        if(xt&&!xt.some(a=>a.t==='inf')&&!xt.some(a=>a.t==='pp')&&finTags(X.w).length&&!isNoun(X.w)&&!ADJF[X.w]&&!LEX.get(X.w)){ const inf=finTags(X.w)[0].inf; add({sev:'err',cat:'verb',i:X.i,j:X.j,msg:`After “${t.s}” use the infinitive: ${inf}.`,fix:inf,why:'pour/sans + infinitive.'}); } }
      /* tense detection */
      if((wd==='vais'||wd==='vas'||wd==='va'||wd==='allons'||wd==='allez'||wd==='vont')&&w[k+1]&&isInf(w[k+1].w)&&!isNoun(w[k+1].w)) tenses.fp++;
      if(/^(viens|vient|venons|venez|viennent)$/.test(wd)&&w[k+1]&&w[k+1].w==='de'&&w[k+2]&&isInf(w[k+2].w)) tenses.pr+=0;
      if(wd==='si'&&w[k+1]){ // si + future/conditional
        let r=k+1; if(SUBJ[w[r].w]!=null) r++; else if(w[r].k==='w') r+=1; 
        const subjP=SUBJ[w[k+1].w]; if(subjP!=null){ let r2=k+2; while(r2<n&&CLIT.has(w[r2].w)) r2++; const V=w[r2];
          if(V){ const tg=vtags(V.w); if(tg){ const bad=tg.find(a=>(a.t==='fu'||a.t==='co')&&a.p===subjP); const good=tg.some(a=>a.t==='pr'||a.t==='im'); if(bad&&!good){
            const inf=bad.inf; add({sev:'err',cat:'verb',i:V.i,j:V.j,msg:`No future/conditional right after “si”.`,fix:formOf(inf,bad.t==='fu'?'pr':'im',subjP)||V.s,why:'si + présent → futur (Si il pleut, je resterai). si + imparfait → conditionnel (Si j’avais de l’argent, j’achèterais…). Never si + futur/conditionnel.'}); } } } } }
      /* subjunctive triggers */
      if(/^(que|qu’)$/.test(wd)&&k>0){ const trig=(w[k-1].w==='faut'||(w[k-2]&&w[k-2].w==='il'&&w[k-1].w==='faut')||/^(pour|bien|avant|afin|jusqu’à|sans)$/.test(w[k-1].w)||/^(faut|pour|bien|avant|afin|sans)$/.test(w[k-1].w));
        const trigWord=w[k-1].w;
        const okTrig=(trigWord==='faut'&&w[k-2]&&w[k-2].w==='il')||(/^(pour|bien|avant|afin|sans)$/.test(trigWord)&&!(trigWord==='afin'&&false));
        if(okTrig){ let r=k+1; const sp=w[r]; if(sp&&SUBJ[sp.w]!=null){ const ps=SUBJ[sp.w]; const V=w[r+1]; if(V){ const tg=vtags(V.w); if(tg){
          const isSub=tg.some(a=>a.t==='su'&&a.p===ps); const isPr=tg.some(a=>a.t==='pr'&&a.p===ps); const isFut=tg.some(a=>(a.t==='fu'||a.t==='co'||a.t==='im')&&a.p===ps);
          tenses.su+=isSub?1:0;
          if(!isSub&&(isPr||isFut)){ const inf=tg.find(a=>a.p===ps).inf; const sf=formOf(inf,'su',ps);
            if(sf&&sf!==V.s) add({sev:'err',cat:'verb',i:sp.i,j:V.j,msg:`“${w[k-1].w==='faut'?'il faut que':w[k-1].s+' que'}” needs the subjunctive: ${sp.w==='je'&&/^[aeiouéèêh]/.test(sf)?'j’':sp.s+' '}${sf}.`,fix:(sp.w==='je'&&/^[aeiouéèêh]/.test(sf)?'j’':sp.s+' ')+sf,why:'Subjunctive after il faut que, pour que, bien que, avant que, afin que, sans que… (e.g. il faut que j’aille, bien qu’il soit).'}); } } } } } }
    }
    /* ---- nouns, determiners, adjectives ---- */
    for(let k=0;k<n;k++){
      const d=w[k]; const D=DET[d.w]; if(!D) continue;
      // find the noun after optional adverbs & adjectives
      let q=k+1; const adjs=[];
      if(d.w==='de'&&w[q]&&w[q].w==='la'&&false) q++;
      while(q<n){ const a=w[q]; if(/^(très|trop|assez|si|vraiment|plus|moins|aussi|tellement|extrêmement|bien|fort|super|totalement|complètement|particulièrement)$/.test(a.w)){q++;continue;} if(ADJF[a.w]&&!isNoun(a.w)||(ADJF[a.w]&&nounGender(w[q+1]&&w[q+1].w)!=null)){ adjs.push(a); q++; continue;} break; }
      const N=w[q]; if(!N||FUNC.has(N.w)||DET[N.w]) continue; if(adjs.length&&finTags(N.w).length&&!MF.has(N.w)) continue; if(/[,;:.()]/.test(text.slice(d.j,N.i))) continue;
      const ng=nounGender(N.w); let nplural=false, nsing=N.w, g=ng;
      // plural noun detection: token not itself a noun, but stripped form is
      if(!ng){ const st=N.w.replace(/(s|x)$/,''); const sg=N.w.replace(/aux$/,'al'); if(/(s|x)$/.test(N.w)&&nounGender(st)) { g=nounGender(st); nplural=true; nsing=st; } else if(/aux$/.test(N.w)&&nounGender(sg)){ g=nounGender(sg); nplural=true; nsing=sg; } else continue; }
      else { if(/(s|x|z)$/.test(N.w)&&!/^(bras|pays|fois|repas|cours|temps|corps|avis|prix|choix|nez|voix|gaz|bus|souris|dos|jus|bois|pas|mois|palais|poids|puits|tapis|fils|héros|gros|bas|rubis|sourcils|croix|noix|paix|toux|riz)$/.test(N.w)&&LEX.get(N.w.replace(/(s|x)$/,''))&&nounGender(N.w.replace(/(s|x)$/,''))) { nplural=true; nsing=N.w.replace(/(s|x)$/,''); g=nounGender(nsing);} }
      // skip if the "noun" is also a common verb form directly preceded by subject/pronoun (ambiguity) 
      if(FRC&&vtags(N.w)&&!ng&&false) continue;
      const first=(adjs[0]||N); const startV=VOW.test(strip(first.w.replace(/^[^a-zà-ÿ]+/,'')))&&!hAspire(first.w);
      // determiner agreement
      const dg=D.g, dn=D.n;
      if(dn==='p'&&!nplural&&!/(s|x|z)$/.test(N.w)&&ng){
        add({sev:'err',cat:'agreement',i:N.i,j:N.j,msg:`“${d.s}” is plural — the noun needs a plural form: ${N.s}${/(eau|eu)$/.test(N.w)?'x':/al$/.test(N.w)?'':'s'}.`,fix:pluralOf(N.s),why:'Plural determiner (les, des, mes, ces…) → plural noun (add -s; -eau/-eu → -x; -al → -aux).'});
      } else if(dn==='s'&&nplural&&!['l’'].includes(d.w)){
        add({sev:'err',cat:'agreement',i:N.i,j:N.j,msg:`“${d.s}” is singular: use the singular noun “${nsing}”.`,fix:nsing,why:'Singular determiner → singular noun.'});
      }
      if(dg&&g&&!nplural&&dn!=='p'){
        let mism=(dg==='m'&&g==='f')||(dg==='f'&&g==='m'); if(mism&&dg==='m'&&g==='f'&&startV&&/^(mon|ton|son|cet)$/.test(d.w)) mism=false; if(mism&&d.w==='ce'&&g==='f') mism=true;
        if(mism){
          const fixDet=fixDetFor(d.w,g,startV);
          if(fixDet) add({sev:'err',cat:'article',i:d.i,j:d.j,msg:`“${N.s}” is ${g==='f'?'feminine':'masculine'}: ${fixDet} ${N.s}.`,fix:fixDet,why:`Check gender: ${g==='f'?'la/une/cette/ma/ta/sa':'le/un/ce/mon/ton/son'} ${N.s}.`});
        } else if(dg==='f'&&g==='f'&&startV&&/^(ma|ta|sa)$/.test(d.w)) add({sev:'err',cat:'article',i:d.i,j:d.j,msg:`Before a vowel use mon/ton/son: ${({ma:'mon',ta:'ton',sa:'son'})[d.w]} ${N.s}.`,fix:({ma:'mon',ta:'ton',sa:'son'})[d.w],why:'ma/ta/sa → mon/ton/son before a vowel or silent h (mon amie, ton école).'});
      }
      // adjective agreement (adjectives before noun)
      for(const a of adjs){ const tg=ADJF[a.w]; if(!tg) continue; if(!g) continue;
        const want=(nplural||dn==='p'&&!nplural&&false)?(g==='f'?'fp':'mp'):(dn==='p'?(g==='f'?'fp':'mp'):(g==='f'?'fs':'ms'));
        if(!tg.some(x=>x.tag===want)&&!ADJ[tg[0].m].invar){ const base=ADJ[tg[0].m]; const fx={ms:base.m,fs:base.f,mp:base.mp,fp:base.fp}[want];
          if(fx&&fx!==a.w&&!(tg.some(x=>x.tag==='ms'&&(a.w==='bel'||a.w==='nouvel'||a.w==='vieil'))&&startV)) add({sev:'err',cat:'adjective',i:a.i,j:a.j,msg:`Adjective must agree with “${N.s}”: ${fx}.`,fix:fx,why:'Adjectives agree in gender and number with their noun (un grand garçon / une grande fille / de grands garçons).'}); }
        if(!BEFORE_OK.has(ADJF[a.w][0].m)&&!BAGS.has(ADJF[a.w][0].m)){ const base=ADJ[ADJF[a.w][0].m]; const asp=(want==='fs'?base.f:want==='mp'?base.mp:want==='fp'?base.fp:base.m);
          add({sev:'err',cat:'adjective',i:d.i,j:N.j,msg:`Most adjectives go AFTER the noun: ${d.s} ${N.s} ${asp}.`,fix:d.s+' '+(adjs.filter(x=>x!==a).map(x=>x.s).join(' ')+' ').trimStart()+N.s+' '+asp,why:'Only BAGS adjectives (Beauty, Age, Goodness, Size: beau, joli, jeune, vieux, nouveau, bon, mauvais, grand, petit, gros, long…) go before the noun. Colours, nationalities, shapes and most others go after.'}); }
      }
      // adjectives after noun (nom + adj)
      let r=q+1; while(r<n&&/^(très|trop|assez|si|vraiment|plus|moins|aussi|tellement|extrêmement|bien|super|totalement|complètement|particulièrement)$/.test(w[r].w)) r++;
      let M=w[r]; if(M&&/[,;:.()]/.test(text.slice(N.j,M.i))) M=null; if(M&&r>q+1&&/[éiu]s?$|ée?s?$/.test(M.w)) M=null;
      while(M&&ADJF[M.w]&&!(isNoun(M.w)&&!ADJ[ADJF[M.w][0].m])){
        const tg=ADJF[M.w]; if(g){ const want=(nplural||dn==='p')?(g==='f'?'fp':'mp'):(g==='f'?'fs':'ms');
          if(!tg.some(x=>x.tag===want)){ const base=ADJ[tg[0].m]; const fx={ms:base.m,fs:base.f,mp:base.mp,fp:base.fp}[want]; if(fx&&fx!==M.w&&!INVAR.has(M.w)) add({sev:'err',cat:'adjective',i:M.i,j:M.j,msg:`Adjective must agree with “${N.s}”: ${fx}.`,fix:fx,why:`${N.s} is ${g==='f'?'feminine':'masculine'}${(nplural||dn==='p')?' plural':' singular'} → ${fx}.`}); }
          else if(BAGS.has(tg[0].m)&&!ADV.has(w[q+1]&&w[q+1].w)&&r===q+1&&adjs.length===0&&/^(grand|petit|beau|joli|jeune|vieux|nouveau|bon|mauvais|gros)$/.test(tg[0].m)){
            const base=ADJ[tg[0].m]; const form=({ms:base.m,fs:base.f,mp:base.mp,fp:base.fp})[want]; const dfx=d.s;
            add({sev:'tip',cat:'adjective',i:d.i,j:M.j,msg:`BAGS adjective: normally BEFORE the noun — ${dfx} ${form} ${N.s}.`,fix:dfx+' '+form+' '+N.s,why:'Beauty, Age, Goodness, Size adjectives (beau, joli, jeune, vieux, nouveau, bon, mauvais, grand, petit, gros…) usually go before the noun.'}); }
        }
        r++; M=w[r]&&/^(et|ou|,)$/.test(w[r].w)?w[r+1]:null; break;
      }
    }

    /* ---- noun subject + verb agreement ---- */
    for(let k=0;k<n-1;k++){
      const d=w[k], N=w[k+1], V=w[k+2]; const D=DET[d.w]; if(!D||!N||!V) continue;
      if(d.w==='l’'||d.w==='du'||d.w==='au'||d.w==='plusieurs'||d.w==='quelques'||d.w==='chaque'||d.w==='aux') continue; if(k>0){ const pw=w[k-1]; const gp=text.slice(pw.j,d.i); if(!/[,;:]/.test(gp)&&!/^(et|mais|que|qu’|où|si|quand|lorsque|parce|car|donc|puis|alors|ensuite|aussi|ou|comme|puisque|hier|demain|d’abord|enfin|après|avant|pourtant|cependant)$/.test(pw.w)) continue; } if(/[,;:.()]/.test(text.slice(d.j,N.i))) continue; if(w[k+3]&&false) continue; if(k>0&&/^(à|de|d’|dans|sur|avec|pour|chez|par|sans|en|vers|que|qu’|où|et|ou|mais|parce|comme|quand|si)$/.test(w[k-1].w)&&false) continue;
      if(k>0&&/^(à|de|d’|dans|sur|avec|pour|chez|par|sans|en|vers|après|avant|pendant|depuis|jusqu’à|devant|derrière|sous|entre|contre|selon|que|qu’|aime|aiment|aimes|aimons|aimez|adore|adorent|déteste|visite|visitons|visitez|regarde|regardons|regardez|prends|prend|prenons|prenez|prennent|mange|mangeons|mangez|ai|as|a|avons|avez|ont|vois|voit|voyons|voyez|voient|fais|fait|faisons|faites|font|et|ou|mais)$/.test(w[k-1].w)) continue;
      const plN=D.n==='p', sgN=D.n==='s'; if(!plN&&!sgN) continue;
      const sgW=N.w.replace(/(s|x)$/,''); const nn=nounGender(N.w)||(/(s|x)$/.test(N.w)&&nounGender(sgW))||MF.has(N.w)||MF.has(sgW); if(!nn) continue;
      const tg=vtags(V.w); if(!tg) continue; const fin=finTags(V.w); if(!fin.length) continue; if(ADJF[V.w]||nounGender(V.w)) continue;
      if(FUNC.has(V.w)) continue; const hasSg=fin.some(a=>a.p===2), hasPl=fin.some(a=>a.p===5);
      if(!hasSg&&!hasPl){ const a=fin[0]; const c=formOf(a.inf,a.t,plN?5:2); if(c&&c!==V.s) add({sev:'err',cat:'verb',i:V.i,j:V.j,msg:`Verb ending doesn’t match “${d.s} ${N.s}” (${plN?'ils/elles':'il/elle'} form): ${c}.`,fix:c,why:`A noun subject takes the ${plN?'ils/elles':'il/elle'} form of the verb.`}); continue; }
      if(plN&&hasSg&&!hasPl){ const a=fin[0]; const c=formOf(a.inf,a.t,5); if(c&&c!==V.s) add({sev:'err',cat:'verb',i:V.i,j:V.j,msg:`Plural subject “${d.s} ${N.s}” needs a plural verb: ${c}.`,fix:c,why:'Plural noun subject → ils/elles form (-ent, -ont, -sont, -font, -vont).'}); }
      else if(sgN&&hasPl&&!hasSg&&!/^(ils|elles)$/.test(V.w)){ const a=fin[0]; const c=formOf(a.inf,a.t,2); if(c&&c!==V.s) add({sev:'err',cat:'verb',i:V.i,j:V.j,msg:`Singular subject “${d.s} ${N.s}” needs a singular verb: ${c}.`,fix:c,why:'Singular noun subject → il/elle form.'}); }
    }
    /* ---- être + adjective ---- */
    for(let k=0;k<n-1;k++){
      const s=w[k]; if(!(s.w==='il'||s.w==='elle'||s.w==='ils'||s.w==='elles')) continue;
      let q=k+1; while(q<n&&(w[q].w==='ne'||w[q].w==='n’')) q++;
      const be=w[q]; if(!be||!/^(est|sont|était|étaient|sera|seront|serait|seraient|semble|semblent|reste|restent)$/.test(be.w)) continue;
      let r=q+1; while(r<n&&/^(pas|très|trop|assez|si|vraiment|plus|moins|aussi|tellement|extrêmement|bien|super|totalement|complètement|toujours)$/.test(w[r].w)) r++;
      const A=w[r]; if(!A||!ADJF[A.w]) continue; if(isNoun(A.w)&&nounGender(A.w)&&!ADJF[A.w]) continue;
      const tg=ADJF[A.w]; const want=s.w==='il'?'ms':s.w==='elle'?'fs':s.w==='ils'?'mp':'fp';
      if(!tg.some(x=>x.tag===want)&&!INVAR.has(A.w)){ const base=ADJ[tg[0].m]; const fx={ms:base.m,fs:base.f,mp:base.mp,fp:base.fp}[want]; if(fx&&fx!==A.w) add({sev:'err',cat:'adjective',i:A.i,j:A.j,msg:`Adjective must agree with “${s.s}”: ${fx}.`,fix:fx,why:`${s.s} ${be.s} + adjective: agree with the subject (${s.w==='elle'?'add -e':s.w==='ils'?'add -s':s.w==='elles'?'add -es':'masculine singular'}).`}); }
    }

    /* ---- noun subject + être + adjective ---- */
    for(let k=0;k<n-2;k++){
      const d=w[k], N=w[k+1]; const D=DET[d.w]; if(!D||!N) continue; if(d.w==='du'||d.w==='au'||d.w==='aux') continue;
      if(k>0){ const pw=w[k-1]; const gp=text.slice(pw.j,d.i); if(!/[,;:]/.test(gp)&&!/^(et|mais|que|qu’|où|si|quand|lorsque|parce|car|donc|puis|alors|ensuite|aussi|ou|comme|puisque|hier|demain|d’abord|enfin|après|avant|pourtant|cependant)$/.test(pw.w)) continue; }
      const sgW=N.w.replace(/(s|x)$/,''); let g=nounGender(N.w)||(/(s|x)$/.test(N.w)&&nounGender(sgW)); if(!g||g==='1') g=null; if(!g) continue;
      let plural=D.n==='p'; let q=k+2; const be=w[q]; if(!be||!/^(est|sont|était|étaient|sera|seront|serait|seraient|semble|semblent)$/.test(be.w)) continue;
      let r=q+1; while(r<n&&/^(pas|très|trop|assez|si|vraiment|plus|moins|aussi|tellement|extrêmement|bien|super|totalement|complètement|toujours)$/.test(w[r].w)) r++;
      const A=w[r]; if(!A||!ADJF[A.w]) continue; if(A.w==='bon'&&w[r+1]&&w[r+1].w==='marché') continue; const tg=ADJF[A.w]; const want=plural?(g==='f'?'fp':'mp'):(g==='f'?'fs':'ms');
      if(!tg.some(x=>x.tag===want)&&!INVAR.has(A.w)){ const base=ADJ[tg[0].m]; const fx={ms:base.m,fs:base.f,mp:base.mp,fp:base.fp}[want]; if(fx&&fx!==A.w) add({sev:'err',cat:'adjective',i:A.i,j:A.j,msg:`Adjective must agree with “${N.s}”: ${fx}.`,fix:fx,why:`${N.s} is ${g==='f'?'feminine':'masculine'}${plural?' plural':' singular'} → ${fx}.`}); }
    }
    /* ---- relative pronouns ---- */
    for(let k=1;k<n;k++){
      const t=w[k], pv=w[k-1], nx=w[k+1];
      if(t.w==='qui'&&nx&&/^(je|j’|tu|il|elle|on|nous|vous|ils|elles)$/.test(nx.w)&&!(pv&&/^(à|de|avec|pour|sans|chez|par|dans|sur)$/.test(pv.w))) add({sev:'err',cat:'relative',i:t.i,j:t.j,msg:`“qui” is followed directly by its verb. With a subject (${nx.s}) use “que/qu’”.`,fix:/^[aeiouhéèê]/.test(strip(nx.w))||nx.w==='j’'?'que':'que',why:'qui = subject (la fille qui parle); que = direct object, followed by a subject (la fille que je connais).'});
      if((t.w==='que'||t.w==='qu’')&&nx&&k>0&&pv&&isNoun(pv.w)&&!(w[k+2]&&(DET[w[k+2].w]||nounGender(w[k+2].w)||/^(il|elle|ils|elles|on|je|tu|nous|vous)$/.test(w[k+2].w)))&&!/^(je|j’|tu|il|elle|on|nous|vous|ils|elles|le|la|l’|les|ne|n’|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leur|leurs|un|une|ce|cette|ces|y|en|me|m’|te|t’|se|s’|lui|moi|toi|eux|elles|nous|vous|celle|ceux|celui|ça)$/.test(nx.w)&&vtags(nx.w)&&finTags(nx.w).some(a=>a.p===2||a.p===5)&&!isNoun(nx.w)&&!ADJF[nx.w]&&!/^(plus|moins|aussi|autant|bien)$/.test(nx.w)){
        add({sev:'err',cat:'relative',i:t.i,j:t.j,msg:`After “que” you need a subject. If “${pv.s}” is the subject of “${nx.s}”, use “qui”.`,fix:'qui',why:'qui + verb (subject); que + subject + verb (object). La ville qui est belle / la ville que j’adore.'}); }
      if((t.w==='que'||t.w==='qu’')&&pv&&/^(ville|pays|endroit|maison|quartier|région|village|restaurant|plage|collège|école|magasin|lieu|île|parc|rue|salle|hôtel|pièce|jour|année|moment|fois|époque|semaine|soir|matin|samedi|dimanche|lundi|mardi|mercredi|jeudi|vendredi)$/.test(pv.w)&&nx&&/^(je|j’|tu|il|elle|on|nous|vous|ils|elles)$/.test(nx.w)&&w[k+2]&&/^(habite|habites|habitons|habitez|habitent|vais|vas|va|allons|allez|vont|suis|es|est|sommes|êtes|étais|étais|était|travaille|travailles|travaillons|travaillez|travaillent|vis|vit|vivons|vivez|vivent|étudie|étudions|mange|mangeons|joue|jouons|joue|rencontre|nous|rentre|reste|restons|passe|passons|dort|dors|dormons)$/.test(w[k+2].w)&&!/^(que|qu’)$/.test(w[k-2]&&w[k-2].w==='que'?'':'')){
        add({sev:'warn',cat:'relative',i:t.i,j:t.j,msg:`For a place or a time (“${pv.s}”) with a verb like ${w[k+2].s}, use “où”.`,fix:'où',why:'où = where / when, replacing “in which”: la ville où j’habite, le jour où je suis arrivé.'}); }
      if(t.w==='ce'&&nx&&nx.w==='que'&&w[k+2]&&finTags(w[k+2].w).length&&!/^(je|j’|tu|il|elle|on|nous|vous|ils|elles|ne|n’|le|la|l’|les|me|te|se|y|en|nous|vous)$/.test(w[k+2].w)&&w[k+2].k==='w'&&!isNoun(w[k+2].w)&&!ADJF[w[k+2].w]) add({sev:'warn',cat:'relative',i:t.i,j:nx.j,msg:'“ce que” + verb without a subject → “ce qui”.',fix:'ce qui',why:'ce qui = what (subject): ce qui est important. ce que = what (object): ce que j’aime.'});
      if(t.w==='ce'&&nx&&nx.w==='qui'&&w[k+2]&&/^(je|j’|tu|il|elle|on|nous|vous|ils|elles)$/.test(w[k+2].w)) add({sev:'err',cat:'relative',i:t.i,j:nx.j,msg:'“ce qui” can’t be followed by a subject → “ce que”.',fix:'ce que',why:'ce que + subject (ce que je préfère). ce qui + verb (ce qui me plaît).'});
      if(t.w==='dont'&&nx&&/^(de|du|des|d’)$/.test(nx.w)) add({sev:'err',cat:'relative',i:t.i,j:nx.j,msg:'“dont” already means “of which/whose” — don’t add de.',fix:'dont',why:'dont replaces de + noun: le livre dont je parle.'});
      if(t.w==='de'&&nx&&nx.w==='qui'&&pv&&false){}
    }
  } // sentences
  /* ---------- regex pattern checks on the raw text ---------- */
  const lower=text; 
  const PAT=[
   [/\b([Ii]l)\s+y\s+a\s+un\s+(\d+)\s+an\b/g,null],
   [/\bje\s+suis\s+(\d+)\s*ans\b/gi,m=>({fix:'j’ai '+m[1]+' ans',msg:'Age: “j’ai '+m[1]+' ans”.'})],
   [/\bje\s+suis\s+allé\s+à\s+la\s+maison\b/gi,null],
   [/\bje\s+(?:vais|vas)\s+à\s+le\b/gi,null],
   [/\bje\s+n’?ai\s+pas\s+de\s+ans\b/gi,null],
   [/\bj[’']aime\s+beaucoup\s+de\b(?!\s+(?:gens|monde|choses|temps))/gi,null],
   [/\bje\s+voudrai(?:s)?\s+(?:à\s+)?(?:que\s+)?(?=je\b)/gi,null],
   [/\bje\s+suis\s+(?:très\s+)?(?:content|heureux|triste|fatigué)e?\s+(?:à|pour)\s+(?=\w)/gi,null],
   [/\bplus\s+(bon|bonne|bons|bonnes)\b/gi,m=>({fix:({bon:'meilleur',bonne:'meilleure',bons:'meilleurs',bonnes:'meilleures'})[m[1].toLowerCase()],msg:'“plus bon(ne)” → “meilleur(e)” (better).'})],
   [/(?:^|[.!?]\s+)(A)(?=\s+(?:mon|ton|son|notre|votre|leur|mes|la|l’|le|les|côté|cause|part|Paris|cette|ce)\b)/g,m=>({fix:'À',msg:'Capital À needs its accent: À mon avis…',span:1})],
   [/\bplus\s+bien\b/gi,m=>({fix:'mieux',msg:'“plus bien” → “mieux” (better, adverb).'})],
   [/\bplus\s+petit\s+que\s+moi\b/gi,null],
   [/\ben\s+(janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\b/gi,null],
   [/(?<=[a-zà-ÿ,;:]\s)(Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)\b/g,m=>({fix:m[1].toLowerCase(),msg:'Days of the week don’t take a capital letter in French.'})],
   [/(?<=[a-zà-ÿ,;:]\s)(Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Août|Septembre|Octobre|Novembre|Décembre)\b/g,m=>({fix:m[1].toLowerCase(),msg:'Months don’t take a capital letter in French.'})],
   [/\b(?:parle|parles|parlons|parlez|parlent|apprends|apprend|étudie|étudions|en|le)\s+(Français|Anglais|Espagnol|Allemand|Italien|Hindi)\b/g,m=>({fix:m[1].toLowerCase(),msg:'Adjectives of nationality and languages have no capital (un garçon français, je parle français). Only the noun for a person may take one: un Français.'})],
   [/\b[Jj]e\s+suis\s+(?:très\s+)?(?:faim|soif|chaud|froid|peur)\b/g,null],
   
   [/\bje\s+préfère\s+de\s+/gi,m=>({fix:'je préfère ',msg:'préférer + infinitive (no “de”): je préfère manger.'})],
   [/\bdans\s+(?:le\s+)?(?:week-?end)\b/gi,m=>({fix:'le week-end',msg:'“le week-end” (no “dans”) for “at the weekend”.'})],
   [/\bje\s+suis\s+venu\s+de\s+/gi,null],
   [/\bje\s+(?:veux|voudrais)\s+à\s+/gi,m=>({fix:m[0].replace(/\s+à\s+$/,' '),msg:'vouloir + infinitive directly: je veux manger (no “à”).'})],
   [/\bmoi\s+je\s+(?:suis|ai)\s+un\s+(?:petit|grand)\s+(?:frère|sœur)\b/gi,null],
   [/\bparce\s+que\s+(?:le|la|les)\s+(?:même)\b/gi,null],
   [/\bje\s+(?:ne\s+)?(?:suis|vais)\s+(?:aller|allé)\s+(?:à|au|en)\s+/gi,null],
   [/\bje\s+habite\s+au\s+(?:inde|france|angleterre|espagne|italie|allemagne)\b/gi,null],
   [/\bje\s+habite\s+à\s+(?:inde|france|angleterre|espagne|italie|allemagne)\b/gi,m=>({fix:m[0].replace(/\s+à\s+/,' en '),msg:'Feminine country → en: j’habite en Inde.'})],
   [/\bje\s+vais\s+(?:à\s+)?(?:l’école)\s+par\s+/gi,null],
   [/\bc[’']est\s+très\s+beaucoup\b/gi,null],
   [/\bj[’']ai\s+(\d+)\s+années?\b/gi,m=>({fix:'j’ai '+m[1]+' ans',msg:'Age: “ans”, not “années”.'})],
   [/\bje\s+suis\s+d['’]accord\s+avec\s+(?:de\s+)?(?=\w)/gi,null],
   [/\bje\s+vais\s+aller\s+aller\b/gi,m=>({fix:'je vais aller',msg:'Repeated word.'})],
  ];
  for(const [re,f] of PAT){ if(!f) continue; re.lastIndex=0; let m; while((m=re.exec(text))){ const r=f(m); if(r){ let ii=m.index, jj=m.index+m[0].length; if(r.span){ ii=m.index+m[0].indexOf(m[1]); jj=ii+m[1].length; } add({sev:'err',cat:'pattern',i:ii,j:jj,msg:r.msg,fix:r.fix,why:r.msg}); } if(m.index===re.lastIndex) re.lastIndex++; } }
  /* ne without pas */
  for(const s of sents){ const w=s.filter(t=>t.k==='w'); const idx=w.findIndex(t=>t.w==='ne'||t.w==='n’');
    if(idx>=0){ const rest=w.slice(idx+1,idx+7).map(x=>x.w); const hasNeg=w.some(x=>/^(pas|jamais|rien|plus|personne|aucun|aucune|que|qu’|guère|ni|nulle|nul|nulle|nullement)$/.test(x.w))||rest.some(x=>/^(pas|jamais|rien|plus|personne|aucun|aucune|que|guère|ni|nulle)$/.test(x))||/^(sais|sait|peux|peut|puis|ose|cesse|n’importe|importe|faut)$/.test(w[idx+1]&&w[idx+1].w)===false&&false; const nx=w[idx+1];
      if(!hasNeg&&nx&&finTags(nx.w).length&&!/^(ne|n’)$/.test(nx.w)&&!/^(sais|sait|savons|savez|savent|puis|pouvez|ose|cesse|importe)$/.test(nx.w)) add({sev:'err',cat:'pattern',i:w[idx].i,j:nx.j,msg:'“ne” needs a second part: ne … pas / jamais / rien / plus / personne.',fix:null,why:'Negation = ne + verb + pas (n’ + vowel): je ne mange pas.'}); }
    const pi=w.findIndex(t=>t.w==='pas'); if(pi>0&&!w.some(t=>t.w==='ne'||t.w==='n’')&&w[pi-1]&&finTags(w[pi-1].w).length&&!/^(pas)$/.test(w[pi-1].w)&&!/^(est|a|ai|as|vais|va|fait)$/.test('')&&SUBJ[(w[pi-2]||{}).w]!=null) add({sev:'warn',cat:'pattern',i:w[pi-2].i,j:w[pi].j,msg:'In writing, negation needs “ne” as well: je ne … pas.',fix:null,why:'Spoken French drops ne; written French (and the exam) needs ne … pas.'}); }
  /* spelling */
  const checkSpell=opts.spell;
  const sp=[];
  for(const t of toks){ if(t.k!=='w') continue; const wd=t.w; if(/[0-9]/.test(wd)) continue;
    if(LEX.lookup(wd)||LEX.known(wd)) continue; if(SUBJ[wd]!=null||CLIT.has(wd)||wd.endsWith('’')) { if(wd.endsWith('’')){ const b=wd.slice(0,-1); if(/^(j|l|d|n|m|t|s|c|qu|jusqu|lorsqu|puisqu)$/.test(b)) continue; } else continue; }
    if(/\((e|es|s|ne)\)$/.test(wd)){ const b=wd.replace(/\((e|es|s|ne)\)$/,''); if(LEX.lookup(b)) continue; }
    if(/-/.test(wd)){ const parts=wd.split('-'); if(parts.every(p=>!p||LEX.lookup(p)||(checkSpell&&checkSpell.correct(p)))) continue; }
    if(/^[A-ZÀ-Ý]/.test(t.s)&&!/^[.!?]$/.test((toks[toks.indexOf(t)-1]||{s:'.'}).s)&&toks.indexOf(t)>0) continue; // proper noun mid-sentence
    if(checkSpell&&(checkSpell.correct(t.s)||checkSpell.correct(wd))) continue;
    if(checkSpell){ const up=t.s[0].toUpperCase()+t.s.slice(1); if(checkSpell.correct(up)&&/^[A-ZÀ-Ý]/.test(t.s)) continue; }
    let sug=spellSug(wd,checkSpell);
    add({sev:/^[A-ZÀ-Ý]/.test(t.s)?'warn':'err',cat:'spelling',i:t.i,j:t.j,msg:`“${t.s}” isn’t a French word I recognise${sug.length?' — did you mean '+sug.slice(0,3).join(' / ')+'?':'.'}`,fix:sug[0]?capLike(t.s,sug[0]):null,alts:sug.slice(0,4),why:'Check the spelling and the accents (é è ê à ù ç).'});
  }
  /* de-duplicate overlapping */
  issues.sort((a,b)=>a.i-b.i||(a.sev==='err'?-1:1));
  const out=[]; let lastJ=-1; for(const x of issues){ if(x.i<lastJ&&out.length){ const p=out[out.length-1]; if(x.i>=p.i&&x.j<=p.j&&x.cat===p.cat&&x.msg===p.msg) continue; if(x.sev==='tip'&&p.sev!=='tip') continue; if(x.i<p.j&&x.cat===p.cat) continue; } out.push(x); lastJ=Math.max(lastJ,x.j); }
  /* tense summary from full-text scan */
  const full=text.toLowerCase().replace(/'/g,'’');
  const st=structures(full,toks,tenses);
  return {issues:out,words:wordsCount,tenses,structures:st,toks};
}
const FUNC=new Set('pour le la les l’ de des du d’ à au aux en un une sont est que qui qu’ et ou mais par sur dans avec sans chez vers sous entre contre selon peu tas groupe lot tout tous toute toutes ce cette ces cet mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ne n’ pas plus moins très trop assez si comme où quand donc car puis alors aussi ensuite mon fait font vont va vais suis es sommes êtes ont ai as a avons avez était étaient serait ça cela ceci ici là y entre contre sous vers chez malgré pendant depuis devant derrière avant après selon parmi sauf durant dont lequel laquelle'.split(' '));
const MF0=1;const MF=new Set('prof basket basket-ball professeur médecin ministre juge docteur personne vedette victime star enfant élève collègue touriste camarade ami amie adulte artiste cousin cousine voisin voisine partenaire jeune malade gens parent élèves'.split(' '));
const AUXA={ai:0,as:1,a:2,avons:3,avez:4,ont:5,avais:0,avait:2,avions:3,aviez:4,avaient:5};
const AUXE={suis:0,es:1,est:2,sommes:3,êtes:4,sont:5,étais:0,était:2,étions:3,étiez:4,étaient:5};
function hAspire(w){ return /^h(aine|anche|all\b|angar|aricot|éros|ibou|aut|onte|asard|uit|achis|ockey|andball|amburger|ors|ollande|ongrie|ublot|urler|ausse|aleter|asch|alte|âte|arcel|ippo)/i.test(w); }
function pluralOf(s){ if(/(s|x|z)$/.test(s)) return s; if(/(eau|eu)$/.test(s)) return s+'x'; if(/al$/.test(s)) return s.slice(0,-2)+'aux'; return s+'s'; }
function capLike(orig,fx){ return /^[A-ZÀ-Ý]/.test(orig)?fx[0].toUpperCase()+fx.slice(1):fx; }
const DET={le:{g:'m',n:'s'},la:{g:'f',n:'s'},'l’':{g:null,n:'s'},les:{g:null,n:'p'},un:{g:'m',n:'s'},une:{g:'f',n:'s'},des:{g:null,n:'p'},du:{g:'m',n:'s'},au:{g:'m',n:'s'},aux:{g:null,n:'p'},
 mon:{g:'m',n:'s'},ma:{g:'f',n:'s'},mes:{g:null,n:'p'},ton:{g:'m',n:'s'},ta:{g:'f',n:'s'},tes:{g:null,n:'p'},son:{g:'m',n:'s'},sa:{g:'f',n:'s'},ses:{g:null,n:'p'},notre:{g:null,n:'s'},nos:{g:null,n:'p'},votre:{g:null,n:'s'},vos:{g:null,n:'p'},leur:{g:null,n:'s'},leurs:{g:null,n:'p'},
 ce:{g:'m',n:'s'},cet:{g:'m',n:'s'},cette:{g:'f',n:'s'},ces:{g:null,n:'p'},chaque:{g:null,n:'s'},plusieurs:{g:null,n:'p'},quelques:{g:null,n:'p'}};
function fixDetFor(d,g,startV){
  const mf={le:['le','la'],la:['le','la'],un:['un','une'],une:['un','une'],du:['du','de la'],au:['au','à la'],mon:['mon','ma'],ma:['mon','ma'],ton:['ton','ta'],ta:['ton','ta'],son:['son','sa'],sa:['son','sa'],ce:['ce','cette'],cet:['ce','cette'],cette:['ce','cette']};
  const p=mf[d]; if(!p) return null; let r=g==='m'?p[0]:p[1];
  if(startV&&g==='f'&&/^(ma|ta|sa|mon|ton|son)$/.test(d)) r=({ma:'mon',ta:'ton',sa:'son',mon:'mon',ton:'ton',son:'son'})[d];
  if(startV&&g==='m'&&r==='ce') r='cet';
  return r;
}
function spellSug(wd,sp){
  const out=[]; const nz=strip(wd);
  const COMMON={soeur:'sœur',oeuf:'œuf',coeur:'cœur',voeux:'vœux',enviroment:'environnement',environement:'environnement',beacoup:'beaucoup',beaucou:'beaucoup',tres:'très',ecole:'école',apres:'après',etre:'être',deja:'déjà',ete:'été',elève:'élève',elêve:'élève',college:'collège',lycee:'lycée',francais:'français',musee:'musée',restaurent:'restaurant',aujourdhui:'aujourd’hui',sa:'ça',parceque:'parce que',cest:'c’est',jai:'j’ai',weekend:'week-end',frere:'frère',mere:'mère',pere:'père',cafe:'café',foret:'forêt',ma:'ma',interessant:'intéressant',intéressent:'intéressant',diferent:'différent',different:'différent',amusent:'amusant',facil:'facile',dificile:'difficile',appartment:'appartement',apartement:'appartement',maisson:'maison',manger:'manger',mangé:'mangé',visité:'visité',differents:'différents',recompense:'récompense',exemple:'exemple',samdi:'samedi',dimanch:'dimanche',septembr:'septembre',janvier:'janvier',fevrier:'février',aout:'août',decembre:'décembre',annee:'année',equipe:'équipe',etudier:'étudier',etudiant:'étudiant',ordinateur:'ordinateur',telephone:'téléphone',televison:'télévision',television:'télévision',cinema:'cinéma',theatre:'théâtre',musique:'musique',amie:'amie',reponse:'réponse',probleme:'problème',systeme:'système',themes:'thèmes',tele:'télé',eleve:'élève',etranger:'étranger',pres:'près',meme:'même',ou:'où',a:'à',voila:'voilà',regle:'règle',poisson:'poisson',generalement:'généralement',generalment:'généralement',activite:'activité',activites:'activités',sante:'santé',securite:'sécurité',beaute:'beauté',liberte:'liberté',qualite:'qualité'};
  if(COMMON[wd]&&COMMON[wd]!==wd) out.push(COMMON[wd]);
  if(sp){ let s=[]; try{ s=sp.suggest(wd).slice(0,12);}catch(e){} s=s.map(x=>x); const ranked=s.sort((a,b)=>{ const sa=(strip(a)===nz?-3:0)+(LEX.lookup(a)?-2:0); const sb=(strip(b)===nz?-3:0)+(LEX.lookup(b)?-2:0); return sa-sb; });
    for(const x of ranked) if(!out.includes(x)&&!/\s/.test(x)) out.push(x); }
  return out;
}
/* ---------- structures: detect used vs. suggest ---------- */
const STRUCT=[
 {id:'pc',lvl:1,name:'Passé composé',rx:/\b(?:j’ai|ai|as|a|avons|avez|ont|suis|es|est|sommes|êtes|sont)\s+(?:\w+\s+)?\w+(?:é|i|u|is|it|rt|ert)(?:e|s|es)?\b/,ex:'Hier, j’ai visité le musée avec ma classe.'},
 {id:'im',lvl:1,name:'Imparfait (description / habits in the past)',rx:/\b\w+(?:ais|ait|aient|ions|iez)\b(?!\s+(?:que|de))/,ex:'Quand j’étais petit, je jouais au foot tous les jours.'},
 {id:'fp',lvl:1,name:'Futur proche (aller + infinitive)',rx:/\b(?:vais|vas|va|allons|allez|vont)\s+(?:\w+\s+)?\w+(?:er|ir|re)\b/,ex:'Le week-end prochain, je vais aller au cinéma.'},
 {id:'fu',lvl:2,name:'Futur simple',rx:/\b\w+(?:rai|ras|ra|rons|rez|ront)\b/,ex:'Un jour, je travaillerai à l’étranger.'},
 {id:'co',lvl:2,name:'Conditionnel (wishes, polite)',rx:/\b\w+(?:rais|rait|rions|riez|raient)\b/,ex:'J’aimerais habiter à Paris parce que ce serait passionnant.'},
 {id:'si',lvl:3,name:'Si-clauses (si + présent → futur / si + imparfait → conditionnel)',rx:/\bsi\s+(?:je|j’|tu|il|elle|on|nous|vous|ils|elles)\b/,ex:'Si j’avais plus de temps, je ferais du bénévolat.'},
 {id:'pqp',lvl:3,name:'Plus-que-parfait',rx:/\b(?:avais|avait|avions|aviez|avaient|étais|était|étions|étiez|étaient)\s+(?:\w+\s+)?\w+(?:é|i|u|is|it|rt|ert)(?:e|s|es)?\b/,ex:'Quand je suis arrivé, le film avait déjà commencé.'},
 {id:'su',lvl:3,name:'Subjonctif (il faut que, pour que, bien que…)',rx:/\b(?:il\s+faut\s+que|pour\s+que|bien\s+que|avant\s+que|afin\s+que|il\s+est\s+important\s+que|il\s+vaut\s+mieux\s+que|je\s+veux\s+que|je\s+voudrais\s+que|sans\s+que)\b/,ex:'Il faut que tout le monde fasse attention à l’environnement.'},
 {id:'ger',lvl:3,name:'Gérondif (en + -ant)',rx:/\ben\s+\w+ant\b/,ex:'J’apprends le français en regardant des films.'},
 {id:'apres',lvl:3,name:'Après avoir / être + participe passé',rx:/\baprès\s+(?:avoir|être|m’être|s’être)\s+\w+/,ex:'Après avoir mangé, nous sommes allés à la plage.'},
 {id:'avant',lvl:2,name:'Avant de + infinitif',rx:/\bavant\s+d[e’]\s*\w+(?:er|ir|re)\b/,ex:'Avant de partir, j’ai fait mes valises.'},
 {id:'pour',lvl:1,name:'Pour + infinitif (purpose)',rx:/\bpour\s+\w+(?:er|ir|re)\b/,ex:'Je fais du sport pour rester en forme.'},
 {id:'vd',lvl:2,name:'Venir de + infinitif (passé récent)',rx:/\b(?:viens|vient|venons|venez|viennent)\s+de\s+\w+/,ex:'Je viens de rentrer d’un voyage fantastique.'},
 {id:'depuis',lvl:2,name:'Depuis + présent',rx:/\bdepuis\s+(?:\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|dix|longtemps|l’âge|que)/,ex:'J’apprends le français depuis cinq ans.'},
 {id:'rel',lvl:2,name:'Relative pronouns (qui, que, où, dont)',rx:/\b(?:qui|que|qu’|où|dont|lequel|laquelle|auquel)\b/,ex:'C’est une ville où il y a beaucoup de choses à faire.'},
 {id:'dont',lvl:3,name:'dont / ce qui / ce que / ce dont',rx:/\b(?:dont|ce\s+qui|ce\s+que|ce\s+dont|ce\s+qu’)\b/,ex:'Ce que j’ai préféré, c’est l’ambiance.'},
 {id:'comp',lvl:1,name:'Comparatives / superlatives',rx:/\b(?:plus|moins|aussi)\s+\w+\s+que\b|\ble\s+(?:plus|moins)\b|\bla\s+(?:plus|moins)\b|\bles\s+(?:plus|moins)\b|\bmeilleur|\bmieux\b/,ex:'Paris est plus grand que Nashik, mais c’est la ville la plus romantique.'},
 {id:'neg',lvl:2,name:'Varied negatives (jamais, rien, plus, personne, ne … que)',rx:/\bne\s+\w+\s+(?:jamais|rien|plus|personne|que|aucun|aucune)\b|\bn’\w+\s+(?:jamais|rien|plus|personne|que|aucun)\b/,ex:'Je ne mange jamais de viande et je ne bois que de l’eau.'},
 {id:'pron',lvl:2,name:'Pronouns y / en / lui / leur / le-la-les',rx:/\b(?:j’y|y\s+vais|y\s+suis|j’en|en\s+ai|en\s+prends|en\s+fais|y\s+est|lui\s+ai|leur\s+ai|je\s+le|je\s+la|je\s+les|l’ai)\b/,ex:'J’adore Paris : j’y suis allé deux fois et j’y retournerai.'},
 {id:'refl',lvl:1,name:'Reflexive verbs',rx:/\b(?:me|m’|te|t’|se|s’)\s*\w*(?:lève|couche|promène|repose|détends|réveille|amuse|dispute|entends|intéresse|appelle|habille|douche|brosse|sens|souviens|suis\s+levé|suis\s+couché)\w*/,ex:'Je me suis bien amusé et je me suis couché très tard.'},
 {id:'pass',lvl:3,name:'Passive (être + participe + par)',rx:/\b(?:est|sont|était|étaient|sera|seront)\s+\w+(?:é|i|u)(?:e|s|es)?\s+par\b/,ex:'Ce festival est organisé par les élèves.'},
 {id:'conn',lvl:2,name:'Connectives (cependant, pourtant, en revanche, donc, car…)',rx:/\b(?:cependant|pourtant|en revanche|par contre|d’ailleurs|de plus|en plus|donc|car|alors|puis|ensuite|d’abord|enfin|mais|toutefois|malgré|grâce à|à cause de|bien que|par exemple|en effet|d’un côté|de l’autre côté|c’est pourquoi)\b/,ex:'Le prix est élevé ; en revanche, le service est excellent.'},
 {id:'op',lvl:1,name:'Opinions (à mon avis, je trouve que, selon moi…)',rx:/\b(?:à mon avis|selon moi|je pense que|je crois que|je trouve que|il me semble que|pour moi|d’après moi|je suis convaincu|je suis sûr|je suis d’accord|je ne suis pas d’accord)\b/,ex:'À mon avis, les réseaux sociaux ont autant d’avantages que d’inconvénients.'},
 {id:'avoir',lvl:2,name:'Avoir expressions (avoir envie de, besoin de, peur de…)',rx:/\b(?:ai|as|a|avons|avez|ont|avais|avait)\s+(?:très\s+)?(?:envie|besoin|peur|l’intention|l’habitude|l’occasion|raison|tort|chaud|froid|faim|soif)\b/,ex:'J’ai très envie de voyager et j’ai l’intention d’apprendre l’espagnol.'},
 {id:'quant',lvl:1,name:'Quantities + de (beaucoup de, assez de, trop de)',rx:/\b(?:beaucoup|assez|trop|peu|plein|tant|autant|moins|plus)\s+d(?:e|’)\s*\w+/,ex:'Il y a beaucoup de choses à faire et peu de touristes.'},
 {id:'time',lvl:1,name:'Time expressions (hier, la semaine dernière, l’année prochaine…)',rx:/\b(?:hier|demain|la semaine dernière|l’année dernière|le mois dernier|l’été dernier|le week-end dernier|l’année prochaine|la semaine prochaine|le week-end prochain|dans\s+(?:deux|trois|quelques|\d+)\s+\w+|il y a\s+\w+\s+(?:ans|mois|jours|semaines)|à l’avenir|plus tard|un jour|autrefois|à cette époque)\b/,ex:'Il y a deux ans, nous sommes allés en Inde ; dans cinq ans, je voudrais y retourner.'},
 {id:'int',lvl:1,name:'Intensifiers (vraiment, extrêmement, tellement…)',rx:/\b(?:vraiment|extrêmement|tellement|particulièrement|incroyablement|tout à fait|absolument|franchement)\b/,ex:'C’était vraiment extraordinaire et tout à fait inoubliable.'},
 {id:'cleft',lvl:3,name:'C’est … qui / que (emphasis)',rx:/\bc’est\s+[^.,;!?]{1,30}\s+(?:qui|que|qu’)\b/,ex:'C’est ma sœur qui m’a donné cette idée.'},
 {id:'ques',lvl:2,name:'Rhetorical/indirect questions (est-ce que, pourquoi…)',rx:/\b(?:est-ce que|est-ce qu’|pourquoi)\b/,ex:'Pourquoi pas ? Est-ce qu’on ne devrait pas protéger la planète ?'},
];
function structures(full,toks,tenses){
  const used=[],missing=[];
  const norm=full.replace(/’/g,'’');
  for(const s of STRUCT){ let hit=false; try{ hit=s.rx.test(norm); }catch(e){} (hit?used:missing).push({id:s.id,name:s.name,ex:s.ex,lvl:s.lvl}); }
  return {used,missing};
}
/* variety tips */
function variety(text,toks){
  const tips=[]; const cnt={}; for(const t of toks){ if(t.k==='w'){ cnt[t.w]=(cnt[t.w]||0)+1; } }
  const R=[['et',5,'Too many “et”: link ideas with puis, ensuite, de plus, en plus, ainsi.'],['très',3,'Replace some “très” with vraiment, extrêmement, tellement, super.'],['aime',4,'Vary “j’aime”: j’adore, je préfère, je suis passionné(e) de, ça me plaît.'],['bien',4,'Vary “bien”: super, excellent, agréable, génial, formidable.'],['aussi',3,'Vary “aussi”: de plus, également, en plus.'],['mais',4,'Vary “mais”: cependant, pourtant, en revanche, par contre.'],['parce',3,'Vary “parce que”: car, puisque, à cause de, grâce à.'],['beaucoup',4,'Vary “beaucoup”: énormément, plein de, un tas de.'],['faire',4,'Vary “faire”: pratiquer, visiter, organiser, réaliser.'],['avoir',5,'Vary “avoir”: posséder, disposer de, il y a.']];
  for(const [w,n,msg] of R){ const c=(cnt[w]||0)+(w==='aime'?(cnt['j’aime']||0):0)+(w==='parce'?0:0); if(c>=n) tips.push({word:w,count:c,msg}); }
  const j=(cnt['j’']||0)+(cnt['je']||0); const wc=toks.filter(t=>t.k==='w').length;
  if(wc>20&&j/wc>0.18) tips.push({word:'je',count:j,msg:'Many sentences start with “je / j’”. Mix in other subjects: on, nous, mes amis, ma famille, ce, il y a.'});
  return tips;
}
const api={tokenize,analyze,variety,STRUCT,init:function(){ initAdj(); ready=true; },ADJ:()=>ADJ,ADJF:()=>ADJF,nounGender,pluralOf,genAdj};
if(typeof module!=='undefined') module.exports=api; else root.CHK=api;
})(typeof window!=='undefined'?window:globalThis);
