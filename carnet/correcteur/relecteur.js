// La relecture d'un texte du carnet, dans un fil à part du navigateur (Worker) : rien n'est envoyé nulle part.
// Reçoit {id, texte} ; répond {id, fautes:[{debut, fin, mot, choix:[…], raison, genre}]} ou {id, erreur}. Dit {pret:true} une fois chargé.
'use strict';
self.window=self;self.browser={runtime:{getURL:u=>u}}; // ce qu'attendent les fichiers de Grammalecte
self.console={...console,log(){}};
const DONNEES=['conj_data','mfsp_data','phonet_data','fr-allvars'],VERSION='?v=1';
const pret=(async()=>{
  const textes=Object.fromEntries(await Promise.all(DONNEES.map(async n=>{const r=await fetch(n+'.json'+VERSION);if(!r.ok)throw Error(n);return[n+'.json',await r.text()]})));
  // Ses fichiers demandent leurs données par XMLHttpRequest : on les leur donne, déjà lues.
  self.XMLHttpRequest=class{open(m,u){this.responseText=textes[u.split('/').pop()]??''}overrideMimeType(){}send(){}};
  self.document={location:{protocol:'',host:'',pathname:''}};
  importScripts('grammalecte.js'+VERSION);
  const g=self.grammalecte;
  g.mfsp.init(textes['mfsp_data.json']);
  g.gc_engine.load('JavaScript');
  if(!g.gc_engine.getSpellChecker())throw Error('dictionnaire');
  // Plus aucune sortie possible vers le réseau : les textes restent ici.
  for(const n of ['fetch','XMLHttpRequest','WebSocket','EventSource','importScripts','WebTransport'])try{Object.defineProperty(self,n,{value:undefined,configurable:false,writable:false})}catch{}
  // Les fautes, non le style. Les espaces et les apostrophes sont déjà arrangées par la page (image.typo).
  const non=['typo','apos','eepi','esp','tab','nbsp','num','nf','unit','liga','mapos','ocr','chim','poncfin','bs','pleo','eleu','neg','redon1','redon2','date','idrule','html','latex','md'];
  for(const o of non)g.gc_engine.setOption?.(o,false);
  return g.gc_engine})();
pret.then(()=>postMessage({pret:true}),()=>{});
const LETTRE=/\p{L}/u,AILLEURS=/(?<!\p{L})(?:the|and|of|is|was|are|with|you|it|this|und|der|das|nicht|ist|ich|ein|quod|sed|atque|sunt|esse|enim)(?!\p{L})/giu;
// Les propositions les plus proches d'abord : un accent oublié, puis une lettre.
const nu=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae');
const ecart=(a,b)=>{let p=Array.from({length:b.length+1},(_,j)=>j),pp=null;
  for(let i=1;i<=a.length;i++){const l=[i];
    for(let j=1;j<=b.length;j++){l[j]=Math.min(p[j]+1,l[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])l[j]=Math.min(l[j],pp[j-2]+1)}
    pp=p;p=l}
  return p[b.length]};
const deja=new Map(); // une ligne inchangée n'est pas relue
const relire=(g,texte)=>{
  const fautes=[],o=g.getSpellChecker();let base=0;
  for(const ligne of texte.split('\n')){
    let ici=deja.get(ligne);
    if(!ici){ici=[];deja.set(ligne,ici);
      const vue=ligne.replace(/[\u00a0\u202f]/g,' ').replace(/(\p{L})'(?=\p{L})/gu,'$1’');
      const inconnus=o.parseParagraph(vue),mots=(vue.match(/\p{L}+/gu)||[]).length;
      // Une ligne pleine de mots inconnus est dans une autre langue : on n'y touche pas.
      if(!mots||inconnus.length>=4&&inconnus.length/mots>=.5||inconnus.length>=3&&(vue.match(AILLEURS)||[]).length>=2){base+=ligne.length+1;continue}
      for(const t of inconnus){
        const mot=ligne.slice(t.nStart,t.nEnd),avant=vue.slice(0,t.nStart);
        if(!LETTRE.test(mot)||/\d/.test(mot))continue;
        // Un nom propre inconnu n'est pas une faute ; en tête de phrase, on ne peut pas savoir : on propose.
        if(/^\p{Lu}/u.test(mot)&&!/(^|[.!?…»]\s*)["«“(—–-]?\s*$/.test(avant))continue;
        const large=mot.length>6?2:1,vus=new Map();
        for(const l of o.suggest(t.sValue,10))for(const s of l)if(s!==mot&&!vus.has(s))vus.set(s,ecart(nu(mot),nu(s)));
        const choix=[...vus].filter(([,d])=>d<=large).sort((a,b)=>a[1]-b[1]).map(([s])=>s).slice(0,4);
        if(/^\p{Lu}/u.test(mot)&&!(choix.length&&vus.get(choix[0])<=1))continue;
        ici.push({debut:t.nStart,fin:t.nEnd,mot,choix,raison:'Mot absent du dictionnaire.',genre:'mot'})}
      for(const e of g.parse(vue,'FR',false,null,false)){
        if(ici.some(f=>e.nStart<f.fin&&e.nEnd>f.debut))continue;
        const mot=ligne.slice(e.nStart,e.nEnd);
        const choix=[...new Set((e.aSuggestions||[]).map(s=>s.trimEnd()===s?s:s.replace(/\s+$/,' ')))].filter(s=>s!==mot&&s!=='_').slice(0,4);
        ici.push({debut:e.nStart,fin:e.nEnd,mot,choix,raison:String(e.sMessage||'').trim(),genre:e.sType})}
      ici.sort((a,b)=>a.debut-b.debut);
      let fin=-1;ici.splice(0,ici.length,...ici.filter(f=>f.debut>=fin&&(fin=f.fin,true)))}
    for(const f of ici)fautes.push({...f,debut:f.debut+base,fin:f.fin+base});
    base+=ligne.length+1}
  return fautes};
onmessage=async({data:{id,texte}})=>{
  try{postMessage({id,fautes:relire(await pret,texte)})}
  catch(e){postMessage({id,erreur:String(e)})}};
