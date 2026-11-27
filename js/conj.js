/* Compact French conjugation engine (present, imparfait, futur, conditionnel, subjonctif présent, passé composé, participe).
   Used by the dictionary (lemma lookup) and the essay checker. Exposes window.FRC / module.exports. */
(function(root){
'use strict';
const P=['je','tu','il','nous','vous','ils'];
// irregular: inf: [present(6), pp, futStem, impStem(nous-stem), subjStem(ils)|[6 forms], aux]
const IRR={
'être':['suis,es,est,sommes,êtes,sont','été','ser','ét',['sois','sois','soit','soyons','soyez','soient'],'a'],
'avoir':['ai,as,a,avons,avez,ont','eu','aur','av',['aie','aies','ait','ayons','ayez','aient'],'a'],
'aller':['vais,vas,va,allons,allez,vont','allé','ir','all',['aille','ailles','aille','allions','alliez','aillent'],'e'],
'faire':['fais,fais,fait,faisons,faites,font','fait','fer','fais',['fasse','fasses','fasse','fassions','fassiez','fassent'],'a'],
'dire':['dis,dis,dit,disons,dites,disent','dit','dir','dis','diss','a'],
'pouvoir':['peux,peux,peut,pouvons,pouvez,peuvent','pu','pourr','pouv','puiss','a'],
'vouloir':['veux,veux,veut,voulons,voulez,veulent','voulu','voudr','voul',['veuille','veuilles','veuille','voulions','vouliez','veuillent'],'a'],
'savoir':['sais,sais,sait,savons,savez,savent','su','saur','sav',['sache','saches','sache','sachions','sachiez','sachent'],'a'],
'devoir':['dois,dois,doit,devons,devez,doivent','dû','devr','dev',['doive','doives','doive','devions','deviez','doivent'],'a'],
'voir':['vois,vois,voit,voyons,voyez,voient','vu','verr','voy',['voie','voies','voie','voyions','voyiez','voient'],'a'],
'venir':['viens,viens,vient,venons,venez,viennent','venu','viendr','ven',['vienne','viennes','vienne','venions','veniez','viennent'],'e'],
'tenir':['tiens,tiens,tient,tenons,tenez,tiennent','tenu','tiendr','ten',['tienne','tiennes','tienne','tenions','teniez','tiennent'],'a'],
'prendre':['prends,prends,prend,prenons,prenez,prennent','pris','prendr','pren',['prenne','prennes','prenne','prenions','preniez','prennent'],'a'],
'mettre':['mets,mets,met,mettons,mettez,mettent','mis','mettr','mett','mett','a'],
'écrire':['écris,écris,écrit,écrivons,écrivez,écrivent','écrit','écrir','écriv','écriv','a'],
'lire':['lis,lis,lit,lisons,lisez,lisent','lu','lir','lis','lis','a'],
'dormir':['dors,dors,dort,dormons,dormez,dorment','dormi','dormir','dorm','dorm','a'],
'partir':['pars,pars,part,partons,partez,partent','parti','partir','part','part','e'],
'sortir':['sors,sors,sort,sortons,sortez,sortent','sorti','sortir','sort','sort','e'],
'sentir':['sens,sens,sent,sentons,sentez,sentent','senti','sentir','sent','sent','a'],
'servir':['sers,sers,sert,servons,servez,servent','servi','servir','serv','serv','a'],
'ouvrir':['ouvre,ouvres,ouvre,ouvrons,ouvrez,ouvrent','ouvert','ouvrir','ouvr','ouvr','a'],
'offrir':['offre,offres,offre,offrons,offrez,offrent','offert','offrir','offr','offr','a'],
'souffrir':['souffre,souffres,souffre,souffrons,souffrez,souffrent','souffert','souffrir','souffr','souffr','a'],
'courir':['cours,cours,court,courons,courez,courent','couru','courr','cour','cour','a'],
'mourir':['meurs,meurs,meurt,mourons,mourez,meurent','mort','mourr','mour',['meure','meures','meure','mourions','mouriez','meurent'],'e'],
'vivre':['vis,vis,vit,vivons,vivez,vivent','vécu','vivr','viv','viv','a'],
'suivre':['suis,suis,suit,suivons,suivez,suivent','suivi','suivr','suiv','suiv','a'],
'connaître':['connais,connais,connaît,connaissons,connaissez,connaissent','connu','connaîtr','connaiss','connaiss','a'],
'conduire':['conduis,conduis,conduit,conduisons,conduisez,conduisent','conduit','conduir','conduis','conduis','a'],
'construire':['construis,construis,construit,construisons,construisez,construisent','construit','construir','construis','construis','a'],
'croire':['crois,crois,croit,croyons,croyez,croient','cru','croir','croy',['croie','croies','croie','croyions','croyiez','croient'],'a'],
'boire':['bois,bois,boit,buvons,buvez,boivent','bu','boir','buv',['boive','boives','boive','buvions','buviez','boivent'],'a'],
'recevoir':['reçois,reçois,reçoit,recevons,recevez,reçoivent','reçu','recevr','recev',['reçoive','reçoives','reçoive','recevions','receviez','reçoivent'],'a'],
'plaire':['plais,plais,plaît,plaisons,plaisez,plaisent','plu','plair','plais','plais','a'],
'rire':['ris,ris,rit,rions,riez,rient','ri','rir','ri','ri','a'],
'pleuvoir':['pleus,pleus,pleut,pleuvons,pleuvez,pleuvent','plu','pleuvr','pleuv','pleuv','a'],
'falloir':[',,faut,,,','fallu','faudr','fall','faill','a'],
'valoir':['vaux,vaux,vaut,valons,valez,valent','valu','vaudr','val',['vaille','vailles','vaille','valions','valiez','vaillent'],'a'],
'asseoir':['assieds,assieds,assied,asseyons,asseyez,asseyent','assis','assiér','assey',['asseye','asseyes','asseye','asseyions','asseyiez','asseyent'],'a'],
'naître':['nais,nais,naît,naissons,naissez,naissent','né','naîtr','naiss','naiss','e'],
'rendre':null,
'peindre':['peins,peins,peint,peignons,peignez,peignent','peint','peindr','peign','peign','a'],
'joindre':['joins,joins,joint,joignons,joignez,joignent','joint','joindr','joign','joign','a'],
'craindre':['crains,crains,craint,craignons,craignez,craignent','craint','craindr','craign','craign','a'],
'éteindre':['éteins,éteins,éteint,éteignons,éteignez,éteignent','éteint','éteindr','éteign','éteign','a'],
'résoudre':['résous,résous,résout,résolvons,résolvez,résolvent','résolu','résoudr','résolv','résolv','a'],
'vaincre':['vaincs,vaincs,vainc,vainquons,vainquez,vainquent','vaincu','vaincr','vainqu','vainqu','a'],
'cueillir':['cueille,cueilles,cueille,cueillons,cueillez,cueillent','cueilli','cueiller','cueill','cueill','a'],
'acquérir':['acquiers,acquiers,acquiert,acquérons,acquérez,acquièrent','acquis','acquerr','acquér',['acquière','acquières','acquière','acquérions','acquériez','acquièrent'],'a'],
'envoyer':['envoie,envoies,envoie,envoyons,envoyez,envoient','envoyé','enverr','envoy',['envoie','envoies','envoie','envoyions','envoyiez','envoient'],'a'],
'revenir':null,'devenir':null
};
const PREF={ // derived verbs
 'devenir':'venir','revenir':'venir','parvenir':'venir','convenir':'venir','prévenir':'venir','survenir':'venir','intervenir':'venir',
 'obtenir':'tenir','retenir':'tenir','maintenir':'tenir','appartenir':'tenir','soutenir':'tenir','contenir':'tenir',
 'apprendre':'prendre','comprendre':'prendre','surprendre':'prendre','reprendre':'prendre','entreprendre':'prendre',
 'permettre':'mettre','promettre':'mettre','remettre':'mettre','admettre':'mettre','émettre':'mettre','soumettre':'mettre','commettre':'mettre','transmettre':'mettre',
 'décrire':'écrire','inscrire':'écrire','souscrire':'écrire','relire':'lire','élire':'lire',
 'redire':'dire','prédire':'dire','contredire':'dire',
 'refaire':'faire','satisfaire':'faire','défaire':'faire',
 'revoir':'voir','prévoir':'voir','entrevoir':'voir',
 'repartir':'partir','ressortir':'sortir','consentir':'sentir','ressentir':'sentir','pressentir':'sentir','desservir':'servir','resservir':'servir',
 'découvrir':'ouvrir','couvrir':'ouvrir','recouvrir':'ouvrir','entrouvrir':'ouvrir','rouvrir':'ouvrir',
 'parcourir':'courir','secourir':'courir','accourir':'courir','concourir':'courir',
 'survivre':'vivre','revivre':'vivre','poursuivre':'suivre',
 'reconnaître':'connaître','paraître':'connaître','apparaître':'connaître','disparaître':'connaître','reparaître':'connaître','comparaître':'connaître','méconnaître':'connaître',
 'produire':'conduire','traduire':'conduire','introduire':'conduire','réduire':'conduire','séduire':'conduire','détruire':'construire','instruire':'construire',
 'décevoir':'recevoir','apercevoir':'recevoir','concevoir':'recevoir','percevoir':'recevoir',
 'déplaire':'plaire','se taire':null,'sourire':'rire',
 'convaincre':'vaincre','rejoindre':'joindre','atteindre':'éteindre','plaindre':'craindre','contraindre':'craindre','teindre':'éteindre','enfreindre':'éteindre',
 'renvoyer':'envoyer','devoir':'devoir','redevoir':'devoir','rasseoir':'asseoir','renaître':'naître','repeindre':'peindre',
 'accueillir':'cueillir','recueillir':'cueillir','mentir':'sentir','repentir':'sentir','sentir':'sentir','revêtir':null,
 'maintenir':'tenir','abstenir':'tenir','détenir':'tenir','entretenir':'tenir'
};
// aux être verbs (passé composé)
const ETRE=new Set('aller venir arriver partir entrer rentrer sortir monter descendre rester tomber naître mourir retourner devenir revenir parvenir intervenir passer(intr) apparaître'.split(' '));
const strip=s=>s.replace(/^se\s+|^s[’']\s*/,'');
function splitPres(s){ return s.split(','); }
function build(inf){
  let base=inf, refl=false;
  if(/^se\s|^s[’']/.test(inf)){refl=true; base=strip(inf);}
  let spec=IRR[base];
  if(!spec && PREF[base]){ // derive
    const root=PREF[base]; const r=IRR[root]; if(r){
      const pre=base.slice(0,base.length-root.length); 
      const mod=x=>Array.isArray(x)?x.map(y=>pre+y):pre+x;
      spec=[splitPres(r[0]).map(y=>y?pre+y:'').join(','),pre+r[1],pre+r[2],pre+r[3],mod(r[4]),r[5]];
      if(root==='prendre'||root==='mettre') spec[1]=pre+r[1];
      // special cases: prefix returns for 'dire' 'faire' keep regular
    }
  }
  const forms={};
  const add=(f,tag)=>{ if(!f)return; (forms[f]=forms[f]||[]).push(tag); };
  let pres,pp,fut,imp,subj,aux;
  if(spec){
    pres=splitPres(spec[0]); pp=spec[1]; fut=spec[2]; imp=spec[3]; aux=spec[5];
    subj=Array.isArray(spec[4])?spec[4]:null;
    if(!subj){ const st=spec[4]; subj=[st+'e',st+'es',st+'e',st+'ions',st+'iez',st+'ent']; }
    if(base==='être'||base==='avoir'||base==='aller'||base==='faire') {}
    const IMPE=['ais','ais','ait','ions','iez','aient'];
    const FUTE=['ai','as','a','ons','ez','ont'], CONDE=['ais','ais','ait','ions','iez','aient'];
    pres.forEach((f,i)=>add(f,['pr',i]));
    IMPE.forEach((e,i)=>add(imp+e,['im',i]));
    FUTE.forEach((e,i)=>add(fut+e,['fu',i]));
    CONDE.forEach((e,i)=>add(fut+e,['co',i]));
    subj.forEach((f,i)=>add(f,['su',i]));
  } else {
    let stem,type;
    if(base.endsWith('er')){type='er'; stem=base.slice(0,-2);}
    else if(base.endsWith('ir')){type='ir'; stem=base.slice(0,-2);}
    else if(base.endsWith('re')){type='re'; stem=base.slice(0,-2);}
    else return {forms,refl,pp:null,aux:'a'};
    aux='a';
    const cons=(s)=>s;
    if(type==='er'){
      let st=stem, stN=stem, stS=stem; // st: nous/vous stem; stS: strong (je,tu,il,ils) stem
      let nousE='ons', imE='';
      if(/ger$/.test(base)) { stN=stem; imE='geons'; }
      if(/cer$/.test(base)) { imE='çons'; }
      if(/(e|é)[^aeiouyéèê]+er$/.test(base) && !/ger$|cer$/.test(base)){
        // é/e → è change
        if(/[eé][mnprtvlc]er$/.test(base)||/e[tl]er$/.test(base)){}
      }
      const c=base;
      let strong=stem;
      if(/^(acheter|lever|se lever|mener|amener|emmener|promener|peser|geler|peler|achever|crever|élever|enlever|soulever)$/.test(base)) strong=stem.replace(/e([^e]*)$/,'è$1');
      else if(/^(appeler|rappeler|jeter|projeter|rejeter|épeler)$/.test(base)) strong=stem+stem.slice(-1);
      else if(/^(préférer|espérer|répéter|célébrer|considérer|posséder|compléter|inquiéter|protéger|exagérer|suggérer|révéler|opérer|gérer|décéder|régler)$/.test(base)) strong=stem.replace(/é([^é]*)$/,'è$1');
      else if(/(ayer|oyer|uyer)$/.test(base)) strong=stem.slice(0,-1)+'i';
      let fstem=base.replace(/er$/,'');
      if(strong!==stem && /^(acheter|lever|mener|amener|emmener|promener|peser|geler|peler|achever|crever|élever|enlever|soulever|appeler|rappeler|jeter|projeter|rejeter|épeler)$/.test(base)) fstem=strong;
      else if(/(ayer|oyer|uyer)$/.test(base)) fstem=strong;
      else if(/^(préférer|espérer|répéter|célébrer|considérer|posséder|compléter|inquiéter|protéger|exagérer|suggérer|révéler|opérer|gérer)$/.test(base)) fstem=stem;
      pres=[strong+'e',strong+'es',strong+'e',(/cer$/.test(base)?stem.slice(0,-1)+'çons':stem+(/ger$/.test(base)?'eons':'ons')),stem+(/(ayer|oyer|uyer)$/.test(base)?'ez':'ez'),strong+'ent'];
      if(/(ayer|oyer|uyer)$/.test(base)){ pres[3]=stem+'ons'; }
      imp=null;
      const stIm=/ger$/.test(base)?stem+'e':/cer$/.test(base)?stem.slice(0,-1)+'ç':stem;
      ['ais','ais','ait','ions','iez','aient'].forEach((e,i)=>add(stIm+e,['im',i]));
      ['ai','as','a','ons','ez','ont'].forEach((e,i)=>add(fstem+'er'+e,['fu',i]));
      ['ais','ais','ait','ions','iez','aient'].forEach((e,i)=>add(fstem+'er'+e,['co',i]));
      pres.forEach((f,i)=>add(f,['pr',i]));
      const sNous=stem+(/(ayer|oyer|uyer)$/.test(base)?'i':'')+(/ger$/.test(base)?'i':'')+'ions';
      const sub=[strong+'e',strong+'es',strong+'e',stem+'ions',stem+'iez',strong+'ent'];
      sub.forEach((f,i)=>add(f,['su',i]));
      pp=stem+'é';
    } else if(type==='ir'){
      pres=[stem+'is',stem+'is',stem+'it',stem+'issons',stem+'issez',stem+'issent'];
      pres.forEach((f,i)=>add(f,['pr',i]));
      ['issais','issais','issait','issions','issiez','issaient'].forEach((e,i)=>add(stem+e,['im',i]));
      ['irai','iras','ira','irons','irez','iront'].forEach((e,i)=>add(stem+e,['fu',i]));
      ['irais','irais','irait','irions','iriez','iraient'].forEach((e,i)=>add(stem+e,['co',i]));
      [stem+'isse',stem+'isses',stem+'isse',stem+'issions',stem+'issiez',stem+'issent'].forEach((f,i)=>add(f,['su',i]));
      pp=stem+'i';
    } else {
      const sg=stem.endsWith('d')? ['s','s','',]:['s','s','t'];
      pres=[stem+'s',stem+'s',stem+(stem.endsWith('d')?'':'t'),stem+'ons',stem+'ez',stem+'ent'];
      pres.forEach((f,i)=>add(f,['pr',i]));
      ['ais','ais','ait','ions','iez','aient'].forEach((e,i)=>add(stem+e.replace(/^/,''),['im',i]));
      // imparfait: stem+ais (vendais)
      ['rai','ras','ra','rons','rez','ront'].forEach((e,i)=>add(stem+e,['fu',i]));
      ['rais','rais','rait','rions','riez','raient'].forEach((e,i)=>add(stem+e,['co',i]));
      [stem+'e',stem+'es',stem+'e',stem+'ions',stem+'iez',stem+'ent'].forEach((f,i)=>add(f,['su',i]));
      pp=stem+'u';
    }
  }
  // fix imparfait for irregular (already added) ; add participle forms
  const ppf=[pp,pp+'e',pp+'s',pp+'es'].map(x=>x.replace(/ss$/,'s').replace(/ée$/,'ée')); 
  let ppForms=[pp,pp.replace(/(é|i|u|s|t)$/,m=>m)+'e',pp+'s',pp+'es'];
  ppForms=[pp,pp+'e',(/s$/.test(pp)?pp:pp+'s'),pp+'es'];
  ppForms.forEach((f,i)=>add(f,['pp',i]));
  // present participle (gérondif): nous-stem + ant
  if(pres){ const nous=pres[3]; if(nous) add(nous.replace(/ons$/,'ant'),['ger',0]); }
  add(base,['inf',0]);
  // imperative
  if(pres){ add(pres[1].replace(/^(.+)es$/,(m,a)=>/er$/.test(base)?a+'e':m),['imp',1]); }
  return {forms,refl,pp,aux:(spec?spec[5]:(ETRE.has(base)||refl?'e':'a')),pres,inf:inf};
}
// Build index for a list of infinitives.  idx[form] = [{inf,t,p}]
function buildIndex(infs){
  const idx={}, info={};
  for(const inf of infs){
    const b=build(inf); info[inf]={aux:(refl(inf)?'e':b.aux),pp:b.pp,pres:b.pres};
    for(const f in b.forms) for(const tag of b.forms[f]) (idx[f]=idx[f]||[]).push({inf:inf,t:tag[0],p:tag[1]});
  }
  return {idx,info};
}
function refl(inf){return /^se\s|^s[’']/.test(inf);}
const api={build,buildIndex,P,IRR,PREF,ETRE};
if(typeof module!=='undefined') module.exports=api; else root.FRC=api;
})(typeof window!=='undefined'?window:globalThis);
