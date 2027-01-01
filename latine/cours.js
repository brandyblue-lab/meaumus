// Latine, le cours. Tout tient ici : le programme de 180 journées, les cartes, les exercices tirés des textes et des tableaux, le dictionnaire, les progrès.
// Données : cours.json (construire.js) et lexique.json (dictionnaire entier, chargé à la première recherche). Moteur : latin.js ; répétition : srs.js.
// Une vue = une adresse après # ; vues[nom](argument) rend les éléments à montrer.
{
const $=i=>document.getElementById(i),zone=$('vue');
const el=(quoi,...reste)=>{ // el('p.classe', {attributs}, enfants…)
  const[nom,...cl]=quoi.split('.'),e=document.createElement(nom);if(cl.length)e.className=cl.join(' ');
  for(const r of reste.flat(3)){if(r==null||r===false)continue;
    if(typeof r==='object'&&!r.nodeType){for(const k in r)if(r[k]!=null&&r[k]!==false)k.startsWith('on')?e[k]=r[k]:e.setAttribute(k,r[k]===true?'':r[k])}
    else e.append(r)}
  return e};
const riche=t=>t.split('*').map((m,k)=>k%2?el('i',{lang:''},aff(m)):m); // *mot* : du latin cité
const la=(t,quoi='span')=>el(quoi,{lang:''},t);
const hasard=n=>Math.floor(Math.random()*n),melanger=l=>{l=[...l];for(let i=l.length;i>1;){const j=hasard(i--);[l[i],l[j]]=[l[j],l[i]]}return l};
const nu=t=>latin.joli(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const aff=t=>S.reg.longues?t:t.normalize('NFD').replace(/\u0304/g,'').normalize('NFC');
const pl=(n,un,des)=>n+'\u00a0'+(n>1?des??un+'s':un);
const majuscule=t=>t[0].toUpperCase()+t.slice(1);
const calme=matchMedia('(prefers-reduced-motion: reduce)');

// Le carnet de l'élève : gardé sur l'appareil, et partagé entre appareils si le lecteur a un compte (synchro).
const secondes=()=>Math.floor(Date.now()/1000),ceJour=()=>srs.jourDe(secondes());
const NEUF=()=>({v:1,raz:0,reg:{mots:10,visee:.9,longues:true,envers:false,t:0},cartes:{},j:{n:1,connus:0,t:0,mots:0,lecon:0,texte:0,fin:0},hist:{},lecons:{},textes:{},ajouts:{},file:[],record:0});
let S=NEUF();try{const g=JSON.parse(localStorage.getItem('latin-cours'));if(g?.v===1){const n=NEUF();S={...n,...g,reg:{...n.reg,...g.reg},j:{...n.j,...g.j}}}}catch{}
const garder=()=>{try{localStorage.setItem('latin-cours',JSON.stringify(S))}catch{}synchro.bientot()};
const noterJour=(champ,n=1)=>{const h=S.hist[ceJour()]??=[0,0,0,0,0,0];h[champ]+=n}; // [révisions, réussies, mots nouveaux, leçons et exercices, lectures, secondes]
let dernierGeste=Date.now(); // le temps d'étude : les gestes espacés de moins d'une minute et demie
addEventListener('pointerdown',()=>{const t=Date.now(),d=t-dernierGeste;dernierGeste=t;if(d<9e4&&S.hist[ceJour()])S.hist[ceJour()][5]+=Math.round(d/1000)},true);

// Partage entre appareils : le compte du lecteur (../compte.js) réunit et envoie « latin-cours ». Ici, on reprend ce qui est venu d'ailleurs.
const synchro=(()=>{
  let minuteur=0;const fusion=(a,b)=>({...NEUF(),...compte.fusion(a,b)});
  return{fusion,get etat(){return compte.etat},bientot(){clearTimeout(minuteur);minuteur=setTimeout(compte.peutEtre,20000)}}})();
const accueilMontre=()=>/^(#\/)?$/.test(location.hash);
addEventListener('compte-latin',()=>{
  let g;try{g=JSON.parse(localStorage.getItem('latin-cours'))}catch{}if(g?.v!==1)return;
  S=synchro.fusion(S,g);if(C&&accueilMontre())aller()});
addEventListener('visibilitychange',()=>{if(!document.hidden&&C&&accueilMontre())aller()});

// Les données.
let C=null,entier=null,etymons=null;const parCle=new Map;
const version=document.currentScript.dataset.version;
const lire=f=>fetch(f+'?v='+version).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
const preparer=async()=>{C=await lire('cours.json');latin.charger({M:C.M,irr:C.irr,mots:C.mots});C.mots.forEach((m,i)=>{parCle.set(m[0],m);m.i=i});C.rang=new Map;C.vocab.flat().forEach((i,k)=>C.rang.set(i,k));C.ordre=C.vocab.flat()};
const dictionnaire=()=>entier??=lire('lexique.json').then(l=>{const tous=[...C.mots,...l.filter(m=>!parCle.has(m[0]))];tous.forEach(m=>parCle.set(m[0],m));latin.charger({M:C.M,irr:C.irr,mots:tous});C.tous=tous}).catch(e=>{entier=null;throw e});
const origines=()=>etymons??=fetch('phrases.json').then(r=>r.json()).then(p=>{const o=new Map;for(const m of p.mots)o.set(latin.net(m[0].split(/[, ]/)[0])+'|'+m[1].slice(0,3),m[3]),o.has(latin.net(m[0].split(/[, ]/)[0]))||o.set(latin.net(m[0].split(/[, ]/)[0]),m[3]);return o}).catch(()=>new Map);
const mot=k=>parCle.get(k)||S.ajouts[k];
const vedette=m=>aff(latin.vedette(m)),suite=m=>aff(latin.joli(m[5]||'').replace(/ [,]/g,',')),sens=m=>m[7];
// « rosa, ae, f. » mais « cur adv. »
const entree=(m,gras='b',petit)=>{const s=suite(m);return[la(vedette(m),gras),s&&[/^(adv|prép|conj|interj|part|pron|inv|indécl|\()/.test(s)?' ':', ',petit?el('small',{lang:''},s):la(s)]]};
// Les pronoms personnels n'ont pas de genre.
const nomDe=(m,n)=>/^(ego|tu|nos|uos|se)$/.test(m[2])?latin.nom(n).replace(/ (masculin|féminin|neutre)/,''):latin.nom(n);
const motsDe=(w,debut)=>(debut&&C.formes['^'+w]||C.formes[w]||C.formes['^'+w]||[]).map(([i,n,e])=>({mot:C.mots[i],numeros:n,enclitique:e}));
const MOT=/\p{L}+/gu,debutPhrase=(s,i)=>i===0||/[.?!:»«]\s*$/.test(s.slice(0,i));

// Dire une forme en peu de mots : « nominatif, vocatif pluriel ; ablatif singulier ».
const resume=ns=>{
  const g=new Map,l=[];
  for(const n of ns){
    if(n===416)continue;
    let k=null;const d=[[1,'',0],[13,'',1],[49,'comparatif',1],[85,'superlatif',1],[189,'participe présent',1],[225,'participe futur',1],[303,'participe parfait',1],[339,'adjectif verbal',1],[375,'participe parfait',1]].findLast(x=>n>=x[0]);
    if(n<13)k=['',' '+(n<7?'singulier':'pluriel'),(n-1)%6];
    else if(n<121||d[0]>=189&&n<d[0]+36){const x=n-d[0];k=[d[1],' '+latin.genres[x/12|0]+' '+(x%12<6?'singulier':'pluriel'),x%6]}
    if(k){const c=k[0]+'|'+k[1];if(!g.has(c)){g.set(c,[]);l.push([c])}g.get(c).push(k[2])}else l.push(latin.nom(n))}
  // Genres réunis quand les cas sont les mêmes.
  const r=[],vus=new Map;
  for(const x of l){if(typeof x==='string'){r.push(x);continue}
    const[t,f]=x[0].split('|'),cas=g.get(x[0]).map(i=>latin.cas[i]).join(', '),m=f.match(/^ (?:(masculin|féminin|neutre) )?(.*)$/),c=t+cas+m[2];
    if(m[1]&&vus.has(c)){vus.get(c).genres.push(m[1]);continue}
    const o={t,cas,genres:m[1]?[m[1]]:[],nb:m[2]};vus.set(c,o);r.push(o)}
  return r.map(o=>typeof o==='string'?o:[o.t&&o.t+',',o.cas,o.genres.length===3?'(trois genres)':o.genres.join(' et '),o.nb].filter(Boolean).join(' ')).join(' ; ')};

// Les tableaux d'un mot, pour les numéros demandés.
const formes=(m,n)=>latin.formes(m,n),forme1=(m,n)=>aff(formes(m,n)[0]??'');
const TOUT=m=>{const p=latin.pos(m);return m[2]==='inv'?[]:Array.from({length:416},(_,i)=>i+1).filter(n=>formes(m,n).length)};
const tableaux=(m,ns)=>{
  const E=new Set(ns),r=[],case_=n=>{const f=formes(m,n).slice(0,2);return el('td',{lang:''},f.length?aff(f.join(', ')):'–')};
  const lignes=(titre,entetes,rangs)=>r.push(el('div.tableau',titre&&el('h4',titre),el('table',entetes.length?el('tr',el('th'),entetes.map(x=>el('th',x))):null,rangs.map(([t,...c])=>el('tr',el('th',t),c)))));
  const CAS=['nom.','voc.','acc.','gén.','dat.','abl.'],PERS=['1','2','3','1','2','3'],G=/^(ego|tu|nos|uos|se)$/.test(m[2])?[0]:[0,12,24];
  const cols=[0,6].filter(k=>CAS.some((_,i)=>E.has(1+k+i)));
  if(cols.length)lignes('',cols.map(k=>k?'pluriel':'singulier'),CAS.map((c,i)=>[c,...cols.map(k=>case_(1+k+i))]).filter((_,i)=>E.has(1+i)||E.has(7+i)));
  for(const[d,t]of latin.TEMPS)if(PERS.some((_,i)=>E.has(d+i)))lignes(t,[],PERS.map((p,i)=>[p+(p==='1'?'re':'e')+(i<3?' sing.':' plur.'),case_(d+i)]).filter((_,i)=>E.has(d+i)));
  const seuls=ns.filter(n=>n>=181&&n<=188||n>=261&&n<=266||n>=297&&n<=302||n>=410&&n<=413);
  const finir=()=>seuls.length&&lignes(seuls.length>1&&ns.length>seuls.length?'autres formes':'',[],seuls.map(n=>[latin.nom(n),case_(n)]));
  if(E.has(121)||E.has(187))finir();
  for(const[d,t]of[[13,''],[49,'comparatif'],[85,'superlatif'],[189,'participe présent'],[225,'participe futur'],[303,'participe parfait'],[339,'adjectif verbal'],[375,'participe parfait']])
    for(const k of[0,6])if(CAS.some((_,i)=>[0,12,24].some(g=>E.has(d+g+k+i))))lignes([t,k?'pluriel':'singulier'].filter(Boolean).join(', '),G.length>1?['masc.','fém.','neutre']:[],CAS.map((c,i)=>[c,...G.map(g=>case_(d+g+k+i))]).filter((_,i)=>[0,12,24].some(g=>E.has(d+g+k+i))));
  if(!(E.has(121)||E.has(187)))finir();
  return el('div.tableaux',r)};
// Les tableaux d'une leçon ; singulier et pluriel d'un même nom n'en font qu'un.
const modeles=l=>{const r=[];for(const[m,leg,ns]of l.T){const d=r.at(-1);if(d&&d.m===m&&ns[0]<13&&d.ns[0]<13)d.ns=[...d.ns,...ns],d.leg='';else r.push({m,leg,ns})}
  return r.map(({m,leg,ns})=>el('section.modele',el('h3',la(vedette(C.mots[m]),'i'),leg?[', ',riche(leg)]:[' ('+sens(C.mots[m])+')']),cachable(tableaux(C.mots[m],ns))))};
const cachable=t=>{ // s'interroger soi-même : les formes se cachent, un toucher les découvre
  const b=el('button.lien',{type:'button',onclick(){const c=t.classList.toggle('cache');t.querySelectorAll('td').forEach(x=>x.classList.remove('vu'));b.textContent=c?'Montrer les formes':'Cacher les formes pour s’interroger'}},'Cacher les formes pour s’interroger');
  t.addEventListener('click',e=>{const d=e.target.closest('td');if(d&&t.classList.contains('cache'))d.classList.toggle('vu')});return[t,el('p',b)]};

// La voix : aucune voix latine sur les appareils ; l'italienne, avec une écriture adaptée, donne la prononciation d'Église.
const voix=()=>{const l=self.speechSynthesis?.getVoices()||[];return l.find(v=>/^la\b/i.test(v.lang))||l.find(v=>/^it/i.test(v.lang)&&v.localService)||l.find(v=>/^it/i.test(v.lang))};
const dire=t=>{const v=voix();if(!v)return;speechSynthesis.cancel();
  const x=nu(t).toLowerCase().replace(/ae|oe/g,'e').replace(/([^stx])ti(?=[aeiou])/g,'$1zi').replace(/ph/g,'f').replace(/y/g,'i').replace(/x/g,'cs').replace(/\bh|h(?=[aeiou])/g,(h,i,s)=>/[c]/.test(s[i-1]||'')?h:'').replace(/k/g,'c');
  const u=new SpeechSynthesisUtterance(x);u.voice=v;u.lang=v.lang;u.rate=.82;speechSynthesis.speak(u)};
self.speechSynthesis?.addEventListener?.('voiceschanged',()=>document.body.classList.toggle('parle',!!voix()));
const oreille=t=>el('button.oreille',{type:'button','aria-label':'Écouter',title:'Écouter',onclick(e){e.stopPropagation();dire(t)}},svg('M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5zM15.4 9q1.5 3 0 6M18 6.6q3.2 5.4 0 10.8'));
const svg=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.append(p);return s};

// Le calendrier romain.
const romain=n=>{let r='';for(const[v,s]of[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){r+=s;n-=v}return r};
const dateRomaine=d=>{
  const A=['Ianuarias','Februarias','Martias','Apriles','Maias','Iunias','Iulias','Augustas','Septembres','Octobres','Novembres','Decembres'],B=A.map(x=>x.endsWith('as')?x.slice(0,-2)+'is':x.slice(0,-2)+'ibus');
  const j=d.getDate(),m=d.getMonth(),a=d.getFullYear(),long=[2,4,6,9].includes(m),N=long?7:5,I=long?15:13,fin=new Date(a,m+1,0).getDate(),bis=m===1&&fin===29;
  const R=['','','','tertium','quartum','quintum','sextum','septimum','octavum','nonum','decimum','undecimum','duodecimum','tertium decimum','quartum decimum','quintum decimum','sextum decimum','septimum decimum','duodevicesimum','undevicesimum'];
  const avant=(n,q)=>n===2?'pridie '+q:'ante diem '+R[n]+' '+q;let t;
  if(j===1)t='Kalendis '+B[m];else if(j<N)t=avant(N-j+1,'Nonas '+A[m]);else if(j===N)t='Nonis '+B[m];else if(j<I)t=avant(I-j+1,'Idus '+A[m]);else if(j===I)t='Idibus '+B[m];
  else{const f=bis&&j<25?28:fin,n=f-j+2;t=bis&&j===25?'ante diem bis sextum Kalendas Martias':avant(n,'Kalendas '+A[(m+1)%12])}
  return['die Solis','die Lunae','die Martis','die Mercurii','die Iovis','die Veneris','die Saturni'][d.getDay()]+', '+t+', anno '+romain(a)};

// Le programme.
const ETAPES=[[1,'Premiers pas','De petits textes écrits pour vous : la maison, l’école, Rome et ses légendes.'],[31,'L’Histoire sainte','L’*Epitome* de Lhomond, sur lequel ont débuté des générations d’élèves.'],[66,'La Vulgate','Genèse, Samuel, Psaumes, Prophètes, dans le latin simple de saint Jérôme.'],[108,'Les auteurs','Le *De viris*, Phèdre et César, puis Cicéron, Sénèque, Tacite, Virgile et les poètes.'],[181,'En liberté','Les mots suivants par ordre de fréquence, et les textes relus sans aide.']];
const etape=n=>ETAPES.findLast(e=>n>=e[0]),FIN=180;
const leconDu=n=>C.lecons.findIndex(l=>l.jour===n);
const carteDe=m=>S.cartes['v'+m[0]],estConnu=m=>!!carteDe(m)||C.rang.get(m.i)<S.j.connus*10;
const dues=()=>{const j=ceJour(),l=[];for(const k in S.cartes){const c=S.cartes[k];if(c[6]<2&&c[2]<=j&&(k[0]==='g'||mot(k.slice(1))))l.push(k)}return l};
const quota=()=>Math.max(0,Math.max(120,S.reg.mots*12)-(S.hist[ceJour()]?.[0]||0)); // après une absence, le retard se rattrape en plusieurs jours
const nouveaux=n=>{ // les mots demandés par l'élève d'abord, puis ceux du programme
  const l=[];for(const k of S.file)if(!S.cartes['v'+k]&&mot(k)&&l.length<n)l.push(mot(k));
  for(const i of C.ordre){if(l.length>=n)break;const m=C.mots[i];if(!estConnu(m)&&!l.includes(m))l.push(m)}
  if(l.length<n&&C.tous){C.frequents??=C.tous.filter(m=>!/^\p{Lu}/u.test(m[0])&&m[6]>9&&sens(m)&&!/^\(|^= |^v\. /.test(sens(m))&&!/^(ecfero|servos|salvos|multi|sanguen|attulo|imum|uti|malum3|coepio)$/.test(nu(m[0]))).sort((a,b)=>b[6]-a[6]);
    for(const m of C.frequents){if(l.length>=n)break;if(!estConnu(m)&&!l.includes(m))l.push(m)}}
  return l};
const resteMots=()=>Math.max(0,S.reg.mots-S.j.mots);
const texteDu=n=>n<=FIN?n-1:107+(n-FIN-1)%73;
const pas=()=>{const n=S.j.n,du=dues().length,r=Math.min(du,quota()),m=resteMots(),l=leconDu(n);return[
  {id:'cartes',nom:'Réviser',detail:r?pl(r,'carte')+' à revoir'+(du>r?', et '+(du-r)+' en retard pour les jours suivants':''):du?pl(du,'carte')+' en retard, pour demain':S.cartes&&Object.keys(S.cartes).length?'Rien à revoir pour le moment':'Vos cartes viendront ici dès demain',fait:!r,lien:'#/cartes',sec:r*10},
  {id:'mots',nom:'Mots nouveaux',detail:m?pl(m,'mot')+(S.j.mots?' encore':'')+' à apprendre':pl(S.j.mots,'mot appris','mots appris'),fait:!m,lien:'#/nouveaux',sec:m*28},
  l>=0?{id:'lecon',nom:'Leçon',detail:C.lecons[l].titre,fait:!!S.j.lecon,lien:'#/lecon/'+l,sec:300}:{id:'lecon',nom:'Exercices',detail:'Dix questions sur les leçons déjà vues',fait:!!S.j.lecon,lien:'#/exercices',sec:150},
  {id:'texte',nom:n>FIN?'Relecture':'Lecture',detail:C.lectures[texteDu(n)].titre,fait:!!S.j.texte,lien:'#/lecture/'+texteDu(n),sec:270}]};
const accompli=()=>S.j.mots>=S.reg.mots&&S.j.lecon&&S.j.texte;
const avancer=()=>{S.j={n:S.j.n+1,connus:S.j.connus,t:Date.now(),mots:0,lecon:0,texte:0,fin:0}};
const verifierJour=()=>{if(accompli()){if(!S.j.fin){S.j.fin=ceJour();S.j.t=Date.now()}else if(S.j.fin<ceJour())avancer()}};
const faire=quoi=>{if(quoi==='mots')S.j.mots++;else S.j[quoi]=1;S.j.t=Date.now();verifierJour()};
// La couronne du jour : un quart de ses feuilles par étape accomplie ; celles qu'on vient de gagner poussent après les autres.
const gagne=()=>accompli()?1:pas().filter(x=>x.fait).length/4;let vueAvant=[0,0];
const couronneDuJour=()=>{const p=gagne(),avant=vueAvant[0]===S.j.n?vueAvant[1]:p;vueAvant=[S.j.n,p];return ornements.couronne(S.j.n,p,Math.min(avant,p))};
const rang=i=>el('span.rang',{'aria-hidden':'true',lang:''},ornements.romain(i+1));
const filet=()=>el('div.filet',{'aria-hidden':'true'},ornements.lierre());
const bouger=(e,etapes,duree=420,delai=0)=>calme.matches||e.animate(etapes,{duration:duree,delay:delai,easing:'cubic-bezier(.22,.8,.3,1)',fill:'backwards'});
const secouer=e=>bouger(e,[0,-7,6,-4,2,0].map(x=>({transform:`translateX(${x}px)`})),380);
const LAUDES=['Recte','Optime','Bene','Euge'],laus=()=>LAUDES[hasard(4)];
const serie=()=>{let j=ceJour(),n=0;if(!S.hist[j])j--;while(S.hist[j]){n++;j--}return n};
const suivant=()=>{const p=pas().find(x=>!x.fait);return p?el('a.b.p',{href:p.lien},p.nom,p.id==='cartes'||p.id==='mots'?'':['\u00a0: ',riche(p.detail)]):el('a.b.p',{href:'#/'},'Journée accomplie')};
const fin=(titre,...corps)=>document.body.classList.remove('seance')??[el('section.bilan',el('div.medaille',(()=>{const avant=vueAvant[0]===S.j.n?vueAvant[1]:0,c=couronneDuJour();if(accompli()&&avant<1)setTimeout(()=>ornements.envol(abeille.querySelector('svg')),700);return c})()),el('h2',titre),corps,el('p.suite',suivant(),' ',el('a.lien',{href:'#/'},'Retour au programme')))];

// Un mot latin que l'on peut toucher : sa fiche paraît en bas de l'écran.
let fiche=null;
const fermerFiche=()=>{fiche?.remove();fiche=null;document.querySelector('.mot.choisi')?.classList.remove('choisi')};
const ouvrirFiche=(w,a,traduction,cible)=>{
  const deja=cible.classList.contains('choisi');fermerFiche();if(deja)return;cible.classList.add('choisi');
  const corps=a.length?a.map(x=>{const m=x.mot,r=resume(x.numeros);
    return el('div.analyse',el('p.tete',entree(m,'b',true),'\u00a0: '+(sens(m)||'sens inconnu')),
      el('p.detail',[r,x.enclitique&&(x.enclitique[0]==='-'?x.enclitique+' : '+({'-que':'et','-ne':'est-ce que','-ve':'ou'})[x.enclitique]:'+ '+x.enclitique)].filter(Boolean).join(' · ')||'invariable'),
      el('p.outils',carteDe(m)?el('span.doux','Dans vos cartes'):S.file.includes(m[0])?el('span.doux','Au programme de vos prochains mots'):ajouter(m),el('a.lien',{href:'#/mot/'+encodeURIComponent(m[0])},m[2]==='inv'?'Fiche':'Tableau')))}):[el('p.tete',la(w,'b')),el('p.detail',/^\p{Lu}/u.test(w)?'Nom propre, sans fiche.':'Forme absente du dictionnaire.')];
  fiche=el('aside.fiche',{role:'dialog','aria-label':'Analyse du mot'},el('div.dedans',el('button.fermer',{type:'button','aria-label':'Fermer',onclick:fermerFiche},'×'),oreille(w),corps,traduction&&el('p.outils',el('button.lien',{type:'button',onclick(){traduction();fermerFiche()}},'Traduire cette phrase'))));
  document.body.append(fiche);
  const r=cible.getBoundingClientRect(),h=innerHeight-fiche.offsetHeight-16;if(r.bottom>h)scrollBy({top:r.bottom-h+20,behavior:calme.matches?'auto':'smooth'})};
const ajouter=m=>{const b=el('button.lien',{type:'button',onclick(){if(!parCle.has(m[0])||m.i==null)S.ajouts[m[0]]=[...m];S.file.unshift(m[0]);garder();b.replaceWith(el('span.doux','Ajouté à vos prochains mots'))}},'Apprendre ce mot');return b};
const phraseTouchable=(s,marques,traduction)=>{
  const r=[];let i=0;for(const x of s.matchAll(MOT)){r.push(s.slice(i,x.index));i=x.index+x[0].length;const a=motsDe(x[0],debutPhrase(s,x.index));
    r.push(el('span.mot'+(a[0]&&marques?.has(a[0].mot)?'.neuf':''),{role:'button',tabindex:0,onclick(e){ouvrirFiche(x[0],a,traduction,e.currentTarget)}},x[0]))}
  r.push(s.slice(i));return r};
document.addEventListener('click',e=>{if(fiche&&!e.target.closest('.fiche,.mot'))fermerFiche()});

// Les questions. Une question = {enonce, choix, bonne, apres} ou {enonce, morceaux, attendu, apres}.
const choisirDans=(bonne,autres,n=4)=>{const l=[bonne];for(const x of melanger(autres))if(l.length<n&&!l.includes(x))l.push(x);return melanger(l)};
const qChoix=(enonce,bonne,autres,apres,latinLui)=>{const choix=choisirDans(bonne,autres);return choix.length<2?null:{enonce,choix,bonne:choix.indexOf(bonne),apres,latinLui}};
const etendue=n=>n<13?[1,12]:n<121?[13+36*((n-13)/36|0),48+36*((n-13)/36|0)]:n<181?[121,180]:n<267?[181,188]:n<297?[267,296]:n<303?[297,302]:[n,n];
const qForme=(m,n,ns)=>{const f=formes(m,n);if(!f.length)return null;const non=new Set(f.map(nu)),autres=x=>{const r=[];for(const k of x)for(const g of formes(m,k).slice(0,1))if(!non.has(nu(g))&&!r.some(y=>nu(y)===nu(g)))r.push(aff(g));return r};
  let a=autres(ns);if(a.length<3){const[d,e]=etendue(n);a=[...a,...autres(Array.from({length:e-d+1},(_,i)=>d+i)).filter(x=>!a.includes(x)).slice(0,6)]}
  return qChoix([la(vedette(m),'b'),' ('+sens(m)+')',el('br'),majuscule(nomDe(m,n)||'forme')+'\u00a0?'],aff(f[0]),a,null,true)};
const qCas=(m,n,ns)=>{const f=forme1(m,n);if(!f)return null;const x=nu(f),memes=new Set,[d,e]=etendue(n);const large=[...new Set([...ns,...Array.from({length:e-d+1},(_,i)=>d+i)])];
  for(const k of large)if(formes(m,k).some(g=>nu(g)===x))memes.add(k);
  const autres=ns.filter(k=>!memes.has(k)),b=large.filter(k=>!memes.has(k));return qChoix(['Que peut être ',la(nu(f),'b'),', de ',la(vedette(m),'i'),' ('+sens(m)+')\u00a0?'],nomDe(m,n),(autres.length>2?autres:b).map(k=>nomDe(m,k)).filter(x=>![...memes].some(k=>nomDe(m,k)===x)),['Toutes ses analyses\u00a0: '+resume([...memes].sort((a,b)=>a-b))+'.'])};
const qQuiz=q=>{const latinLui=q.slice(1).every(x=>/^\*[^*]+\*$/.test(x));const choix=melanger(q.slice(1));return{enonce:riche(q[0]),choix,bonne:choix.indexOf(q[1]),riche:true,latinLui}};
const qSens=(m,parmi)=>{const p=latin.pos(m),autres=melanger(parmi).filter(x=>x!==m&&latin.pos(x)===p&&sens(x)!==sens(m)).slice(0,3).map(sens);return qChoix([la(vedette(m),'b'),'\u00a0?'],sens(m),autres.length<3?[...autres,...melanger(parmi).filter(x=>x!==m).slice(0,3).map(sens)]:autres,[entree(m,'b',true),'\u00a0: '+sens(m)])};
const qTraduction=(t,i)=>{const L=t.fr[i].length,autres=[...t.fr.keys()].filter(k=>k!==i&&t.fr[k]!==t.fr[i]).sort((a,b)=>Math.abs(t.fr[a].length-L)-Math.abs(t.fr[b].length-L)).slice(0,2).map(k=>t.fr[k]);return qChoix(['Quelle est la bonne traduction\u00a0?',el('span.cite',{lang:''},t.la[i])],t.fr[i],autres)};
const qTrou=(s,fr)=>{ // une forme manque ; les autres réponses sont d'autres formes du même mot
  const c=[];for(const x of s.matchAll(MOT)){const a=motsDe(x[0],debutPhrase(s,x.index));if(a.length===1&&!a[0].enclitique&&!/^\p{Lu}/u.test(x[0])&&a[0].mot[2]!=='inv')c.push([x,a[0]])}
  for(const[x,a]of melanger(c)){const n=a.numeros[0],[d,e]=etendue(n),v=nu(x[0]),r=[];
    for(let k=d;k<=e;k++){const g=formes(a.mot,k)[0];if(g&&nu(g)!==v&&!r.includes(nu(g)))r.push(nu(g))}
    if(r.length<2)continue;
    return qChoix(['Complétez avec ',la(vedette(a.mot),'i'),' ('+sens(a.mot)+').',el('span.cite',{lang:''},s.slice(0,x.index),el('span.trou','…'),s.slice(x.index+x[0].length)),el('span.traduit',fr)],x[0],melanger(r).slice(0,3),[la(x[0],'b'),'\u00a0: '+resume(a.numeros)+'.'],true)}
  return null};
const qComposer=(s,fr)=>{ // remettre en latin, avec deux formes de trop ; l'ordre est libre, comme en latin
  const w=[...s.matchAll(MOT)].map(x=>[x[0],motsDe(x[0],debutPhrase(s,x.index))[0]]);if(w.length<3||w.length>9)return null;const trop=[];
  for(const[x,a]of melanger(w)){if(!a||a.mot[2]==='inv'||a.enclitique||trop.length>1)continue;const[d,e]=etendue(a.numeros[0]);
    const k=melanger(Array.from({length:e-d+1},(_,i)=>d+i)).map(n=>formes(a.mot,n)[0]).filter(Boolean).map(nu).find(g=>g!==nu(x).toLowerCase()&&g!==nu(x)&&!w.some(y=>y[0].toLowerCase()===g.toLowerCase()));if(k)trop.push(/^\p{Lu}/u.test(x)&&/^\p{Lu}/u.test(a.mot[0])?majuscule(k):k)}
  const bas=([x,a])=>a&&/^\p{Lu}/u.test(a.mot[0])||!a?x:x.toLowerCase(),attendu=w.map(bas);
  return{enonce:['Dites en latin, dans l’ordre que vous voulez.',el('span.traduit.grand',fr)],morceaux:melanger([...attendu,...trop]),attendu,apres:[la(s,'b')]}};
const interroger=(questions,titre,fini)=>{
  const total=questions.length,file=[...questions],boite=el('section.question'),branche=ornements.rameau();let ok=0,numero=0,faites=0,touches=null;
  const montrer=()=>{
    if(!file.length)return fini(ok,total);
    const q=file.shift(),reprise=q.reprise;if(!reprise)numero++;
    const suite=juste=>{if(juste&&!reprise)ok++;if(!juste&&!reprise)file.push({...q,reprise:true})};
    const apres=el('div.apres',{'aria-live':'polite'}),mene=el('p.compte',riche(titre),' · '+(reprise?'à reprendre':numero+' sur '+total));
    const conclure=(juste,texte)=>{suite(juste);if(juste){faites++;branche.monter(faites/total)}else secouer(corps);const b=el('button.b.p',{type:'button',onclick:montrer},file.length?'Continuer':'Terminer');
      apres.append(...[el('p.verdict'+(juste?'.juste':'.faux'),juste?[laus()+'\u00a0!',ornements.feuilles(3)]:'Non.',texte&&[' ',texte])],...q.apres?[el('p',q.apres)]:[],el('p',b));
      touches=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();b.click()}};b.focus({preventScroll:true});const r=b.getBoundingClientRect();if(r.bottom>innerHeight-20)scrollBy({top:r.bottom-innerHeight+40,behavior:calme.matches?'auto':'smooth'})};
    let corps;
    if(q.morceaux){
      const pris=[],ligne=el('p.composee',{lang:''}),reserve=el('p.reserve',{lang:''});
      const pose=rendue=>{const tous=[...corps.querySelectorAll('.piece')],avant=tous.map(b=>b.getBoundingClientRect());if(rendue)reserve.append(rendue);ligne.replaceChildren(...pris);
        tous.forEach((b,i)=>{const d=b.getBoundingClientRect(),x=avant[i].left-d.left,y=avant[i].top-d.top;if(x||y)bouger(b,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}],340)});valider.disabled=pris.length!==q.attendu.length};
      for(const t of q.morceaux){const b=el('button.piece',{type:'button',onclick(){if(corps.fini)return;const i=pris.indexOf(b);if(i>=0)pris.splice(i,1);else pris.push(b);pose(i>=0&&b)}},t);reserve.append(b)}
      const valider=el('button.b',{type:'button',disabled:true,onclick(){corps.fini=true;valider.remove();const juste=[...pris.map(b=>b.textContent)].sort().join()===[...q.attendu].sort().join();ligne.classList.add(juste?'juste':'faux');conclure(juste)}},'Vérifier');
      corps=el('div',ligne,reserve,el('p',valider));touches=e=>{if(e.key==='Enter'&&!valider.disabled&&valider.isConnected)valider.click()}}
    else{
      const l=q.choix.map((c,i)=>el('button.choix',{type:'button',lang:q.latinLui?'':null,onclick(){if(corps.fini)return;corps.fini=true;const juste=i===q.bonne;l.forEach((b,k)=>{b.disabled=true;if(k===q.bonne)b.classList.add('juste')});if(!juste)l[i].classList.add('faux');conclure(juste)}},rang(i),el('span',q.riche?riche(c):c)));
      corps=el('div.liste-choix',l);touches=e=>{const n=+e.key;if(n>0&&n<=l.length)l[n-1].click()}}
    boite.replaceChildren(branche,mene,el('p.enonce',q.enonce),corps,apres);bouger(boite.querySelector('.enonce'),[{opacity:0,transform:'translateX(18px)'},{opacity:1,transform:'none'}]);corps.querySelectorAll('.choix,.piece').forEach((b,i)=>bouger(b,[{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],380,60+i*55));if(numero>1||reprise){const h=boite.getBoundingClientRect().top;if(h<0)scrollBy(0,h-16)}};
  clavier=e=>touches?.(e);montrer();document.body.classList.add('seance');return boite};
let clavier=null;
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if(e.key==='Escape')return fermerFiche();
  if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('mot')){e.preventDefault();return e.target.click()}
  if((e.key==='Enter'||e.key===' ')&&/^(BUTTON|A)$/.test(e.target.tagName))return;clavier?.(e)});
const leconsVues=()=>C.lecons.map((l,i)=>i).filter(i=>C.lecons[i].jour<=S.j.n);
const engendrer=(i,n)=>{const X=C.lecons[i].X;if(!X.length)return[];const r=[];for(let k=0;k<n*4&&r.length<n;k++){const[g,ms,ns]=X[hasard(X.length)],m=C.mots[ms[hasard(ms.length)]],q=(g==='cas'?qCas:qForme)(m,ns[hasard(ns.length)],ns);if(q&&!r.some(x=>x.cle===m[0]+q.choix[q.bonne]))r.push(Object.assign(q,{cle:m[0]+q.choix[q.bonne]}))}return r};
const melange=n=>{ // un entraînement : les leçons récentes et les moins sues d'abord, des phrases déjà lues
  const vues=leconsVues(),r=[],poids=i=>(1.2-(S.lecons[i]??.6))*(1+4/(1+(vues.length-vues.indexOf(i))/3));
  const tirer=()=>{let t=vues.reduce((a,i)=>a+poids(i),0)*Math.random();for(const i of vues)if((t-=poids(i))<=0)return i;return vues.at(-1)};
  const lus=C.lectures.slice(Math.max(0,Math.min(S.j.n,FIN)-13),Math.min(S.j.n,FIN)),phrase=()=>{const t=lus[hasard(lus.length)],court=[...t.la.keys()].filter(i=>t.la[i].length<150),i=court[hasard(court.length)]??0;return[t.la[i],t.fr[i]]};
  for(let k=0;k<80&&r.length<n;k++){const x=r.length%5;let q;
    if(x<3){const i=tirer();q=x===2?C.lecons[i].Q.length&&qQuiz(C.lecons[i].Q[hasard(C.lecons[i].Q.length)]):engendrer(i,1)[0]}
    else if(x===3)q=qTrou(...phrase());else{const e=C.lecons.filter((_,i)=>vues.includes(i)).flatMap(l=>l.E);q=qComposer(...e[hasard(e.length)])}
    if(q&&!r.some(y=>y.enonce.map(z=>z.textContent??z).join()===q.enonce.map(z=>z.textContent??z).join()))r.push(q)}
  return r};

// Les vues.
const vues={};
const titreVue=(t,sous)=>[el('h2.titre',riche(t)),sous&&el('p.sous',sous)];
vues['']=()=>{
  verifierJour();const n=S.j.n,p=pas(),reste=p.filter(x=>!x.fait),e=etape(n),min=Math.max(1,Math.round(reste.reduce((a,x)=>a+x.sec,0)/60)),l=C.locutions[ceJour()%C.locutions.length],s=serie(),neuf=!Object.keys(S.cartes).length&&n===1&&!S.j.connus;
  const fini=accompli();
  return[
    neuf&&el('p.accueillir','Du premier mot aux auteurs, en cent quatre-vingts journées d’une vingtaine de minutes : des cartes qui reviennent au bon moment, une leçon, une lecture. Rien à préparer, il suffit de suivre.'),
    el('section.journee',el('div.medaille',couronneDuJour()),el('h2','Journée '+n,el('small',' · '+e[1])),
      el('p.sous',fini?(reste.length?'Journée accomplie. De nouvelles cartes vous attendent.':'Journée accomplie. La suivante s’ouvrira demain matin.'):[pl(min,'minute')+' environ',s>1?' · '+pl(s,'jour')+' d’affilée':'']),
      el('ol.pas',p.map((x,i)=>el('li'+(x.fait?'.fait':''),{style:'--i:'+i},el('a',{href:x.lien},el('b',x.nom),el('span',riche(x.detail))),x.fait&&el('span.coche',{'aria-label':'fait'},svg('M4.5 12.8Q8 15 9.6 18.4Q13 10 19.6 5.4'))))),
      el('p.suite',reste.length?el('a.b.p',{href:reste[0].lien},neuf?'Commencer':'Continuer'):el('button.b',{type:'button',onclick(){avancer();garder();aller()}},'Prendre un jour d’avance'),neuf&&[' ',el('a.lien',{href:'#/test'},'J’ai déjà fait du latin')])),
    el('section.a-cote',
      el('p',el('a.lien',{href:'#/defi'},'Défi d’une minute'),S.record?' · record '+S.record:''),
      el('p',el('a.lien',{href:'#/exercices'},'Dix exercices de plus'))),
    filet(),el('section.locution',el('p',la(l[0],'b')),el('p',l[1]+(l[2]?' ('+l[2]+')':''))),
    el('p.date',{lang:''},majuscule(dateRomaine(new Date())))]};

// Cartes.
const face=k=>{const m=mot(k.slice(1));
  if(k[0]==='g'){const[l,i]=k.slice(1).split('-').map(Number),c=C.lecons.find(x=>x.jour===l)?.C[i];return c?{type:'grammaire',recto:riche(c[0]),verso:[el('p.sens',riche(c[1]))]}:null}
  return{m,type:k[0]==='r'?'du français au latin':'',recto:k[0]==='r'?[sens(m)]:[la(vedette(m))],verso:dosCarte(m,k[0]==='r')}};
const exemple=m=>{const x=m.i!=null&&C.exemples[m.i];if(!x)return null;const s=[];let i=0;for(const y of x[0].matchAll(MOT)){if(!motsDe(y[0],debutPhrase(x[0],y.index)).some(a=>a.mot===m))continue;s.push(x[0].slice(i,y.index),el('b',y[0]));i=y.index+y[0].length}s.push(x[0].slice(i));return el('div.exemple',el('p',{lang:''},s),el('p.traduit',x[1]))};
const dosCarte=(m,envers)=>{const o=el('p.origine',{hidden:true});origines().then(e=>{const t=e.get(latin.net(latin.vedette(m)));if(t){o.append(...t.split('*').map((x,k)=>k%2?el('i',{lang:''},x):x));o.hidden=false}});
  return[envers?el('p.sens',la(vedette(m))):el('p.sens',sens(m)),el('p.suite-mot',{lang:''},entree(m)),exemple(m),o,m[2]!=='inv'&&el('p.outils',el('a.lien',{href:'#/mot/'+encodeURIComponent(m[0])},'Tableau'))]};
const seance=(cles,neufs,fini)=>{ // cles : cartes dues ; neufs : mots à présenter
  const file=[...neufs.map(m=>({k:'v'+m[0],neuf:true})),...cles.map(k=>({k}))],boite=el('section.cartes'),branche=ornements.rameau(),passe=[];let faites=0,bonnes=0;const total=file.length;
  const remettre=(x,d)=>file.splice(Math.min(d,file.length),0,x);
  const montrer=()=>{
    fermerFiche();if(!file.length)return fini(faites,bonnes);
    const x=file.shift(),f=face(x.k);if(!f)return montrer();const carte=S.cartes[x.k]||null,jour=ceJour();
    branche.monter((total-file.length-1)/total);
    const entrer=c=>bouger(c,[{opacity:0,transform:'translateX(34px) rotate(1.2deg)'},{opacity:1,transform:'none'}],460),coins=()=>el('i.coins',{'aria-hidden':'true'});
    const annuler=passe.length?el('button.lien',{type:'button',onclick(){const p=passe.pop();if(p.avant)S.cartes[p.x.k]=p.avant;else delete S.cartes[p.x.k];S.hist=p.hist;S.j=p.j;S.file=p.fileMots;file.splice(0,file.length,...p.file);faites=p.faites;bonnes=p.bonnes;garder();montrer()}},'Annuler la dernière réponse'):null;
    const compte=el('p.compte',pl(file.length+1,'carte')+(file.length?' à passer':' : la dernière'),x.neuf?' · mot nouveau':f.type?' · '+f.type:'');
    const son=f.m&&!(x.k[0]==='r')?oreille(vedette(f.m)):null;
    if(x.neuf){const b=el('button.b.p',{type:'button',onclick(){remettre({k:x.k,appris:true},3+hasard(2));montrer()}},'Retenu, suivant'),su=el('button.b',{type:'button',onclick(){noter(4)}},'Je le savais déjà');
      clavier=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();b.click()}};
      const c=el('div.carte',coins(),el('p.recto',f.recto,son),el('div.verso',f.verso));boite.replaceChildren(branche,compte,c,el('p.boutons',b,su),el('p.pied',annuler));entrer(c)}
    else{
      const ecrit=!!f.m,envers=x.k[0]==='r',verso=el('div.verso',{hidden:true},f.verso),bas=el('p.boutons'),avis=el('div.avis',{'aria-live':'polite'});
      const notes=de=>{const n=[1,2,3,4].map(g=>srs.jours(carte,g,jour,S.reg.visee));
        bas.className='boutons notes n-'+(5-de);bas.replaceChildren(...['Oublié','Difficile','Su','Facile'].map((t,i)=>i+1>=de&&el('button.b.n'+(i+1),{type:'button',onclick(){noter(i+1)}},i?ornements.feuilles(i):null,el('span',t),el('small',i?delai(n[i]):'tout de suite'))).filter(Boolean));
        clavier=e=>{if(e.repeat)return;const g=e.key===' '||e.key==='Enter'?3:+e.key;if(g>=de&&g<=4){e.preventDefault();noter(g)}}};
      const ouvrir=()=>{const h=c.offsetHeight;verso.hidden=false;c.classList.remove('fermee');if(envers&&f.m)verso.firstChild.append(oreille(vedette(f.m)));
        [...verso.children].forEach((e,i)=>bouger(e,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],440,90+i*70));requestAnimationFrame(()=>c.isConnected&&bouger(c,[{height:h+'px',overflow:'hidden'},{height:c.offsetHeight+'px',overflow:'hidden'}],380))};
      // Les boutons se voient sans que la réponse quitte l'écran.
      const montrerBas=()=>{const d=Math.min(bas.getBoundingClientRect().bottom+96-innerHeight,c.getBoundingClientRect().top-8);if(d>0)scrollBy({top:d,behavior:calme.matches?'auto':'smooth'})};
      const c=el('div.carte.fermee'+(ecrit?'.ecrite':''),{onclick(e){if(!ecrit&&verso.hidden&&!e.target.closest('button,a'))decouvrir()}},coins(),el('p.recto',f.recto,son),avis,verso);
      function decouvrir(){ouvrir();notes(1)}
      if(!ecrit){ // un point de grammaire : on se répond à soi-même
        bas.append(el('button.b.p',{type:'button',onclick:decouvrir},'Voir la réponse'));clavier=e=>{if(!e.repeat&&(e.key===' '||e.key==='Enter')){e.preventDefault();decouvrir()}}}
      else{ // un mot : la réponse se tape ; un seul de ses sens suffit, les autres sont alors montrés
        const attendu=envers?vedette(f.m):sens(f.m),champ=el('input',{type:'text','aria-label':envers?'Le mot latin':'Le sens en français',placeholder:envers?'en latin':'en français',autocomplete:'off',autocapitalize:'none',autocorrect:'off',spellcheck:'false',enterkeyhint:'done'});
        const juste=(r,force)=>{ouvrir();champ.blur();const l=envers?[attendu]:reponse.separer(attendu),autres=l.filter((_,i)=>!r.trouves.includes(i));
          avis.replaceChildren(el('p.verdict.juste',force?'Compté juste.':r.presque?['Recte, à une lettre près\u00a0: ',envers?la(attendu):l[r.trouves[0]],'.']:[laus()+'\u00a0! ',!envers&&r.trouves.map(i=>l[i]).join(', '),ornements.feuilles(3)]),...!envers&&autres.length?[el('p.autres',force?'Ses sens\u00a0: ':autres.length>1?'Autres sens\u00a0: ':'Autre sens\u00a0: ',el('b',autres.join(', ')),'.')]:[]);
          if(!envers&&!force)verso.querySelector('.sens').hidden=true;notes(2);montrerBas()};
        const faux=t=>{ouvrir();champ.blur();if(t)secouer(c);avis.replaceChildren(el('p.verdict.faux',t?['Non, pas «\u00a0'+t+'\u00a0».']:'À revoir.'));
          const b=el('button.b.p',{type:'button',onclick(){noter(1)}},'Continuer');bas.replaceChildren(b,t?el('button.lien',{type:'button',onclick(){juste({trouves:[]},true)}},'Ma réponse était bonne'):'');
          montrerBas();clavier=e=>{if(!e.repeat&&(e.key===' '||e.key==='Enter')){e.preventDefault();b.click()}}};
        const verifier=()=>{const t=champ.value.trim();if(!t)return champ.focus();
          const r=envers?reponse.jugerLatin(t,latin.vedette(f.m),latin.net):reponse.juger(t,attendu);if(r.trouves.length)return juste(r);
          // Deux mots latins s'écrivent parfois de même : le sens de l'autre n'est pas une faute, on redemande.
          const autre=!envers&&C.mots.find(m=>m!==f.m&&latin.net(latin.vedette(m))===latin.net(latin.vedette(f.m))&&sens(m)&&reponse.juger(t,sens(m)).trouves.length);
          if(autre){avis.replaceChildren(el('p',['C’est le sens d’un autre ',la(nu(autre[0].replace(/\d$/,'')),'i'),'. Celui-ci\u00a0: ',entree(f.m),'.']));champ.select();return}
          faux(t)};
        const form=el('form.saisie',{onsubmit(e){e.preventDefault();verifier()}},champ,el('button.b.p',{type:'submit'},'Vérifier'));
        bas.append(form,el('button.lien',{type:'button',onclick(){faux('')}},'Je ne sais pas'));clavier=null;c.champ=champ}
      boite.replaceChildren(branche,compte,c,bas,el('p.pied',annuler,carte&&[' ',el('button.lien',{type:'button',onclick(){S.cartes[x.k][6]=2;S.cartes[x.k][3]=secondes();garder();montrer()}},'Ne plus montrer')]));
      entrer(c);
      if(c.champ){if(boite.isConnected)c.champ.focus({preventScroll:true});else setTimeout(()=>c.champ.isConnected&&c.champ.focus({preventScroll:true}),30)}}
    function noter(g){
      passe.push({x,avant:carte,hist:structuredClone(S.hist),j:{...S.j},fileMots:[...S.file],file:[x,...file],faites,bonnes});if(passe.length>20)passe.shift();
      const premiere=!carte;S.cartes[x.k]=srs.noter(carte,g,jour,secondes(),S.reg.visee);
      noterJour(0);if(g>1){noterJour(1);bonnes++}faites++;
      if(premiere&&x.k[0]==='v'){if(f.m.i==null)S.ajouts[f.m[0]]=[...f.m];noterJour(2);faire('mots');S.file=S.file.filter(k=>k!==x.k.slice(1))}
      if(g===1)remettre({k:x.k},4+hasard(3));
      else if(S.reg.envers&&x.k[0]==='v'&&carte&&S.cartes[x.k][0]>7&&!S.cartes['r'+x.k.slice(1)])S.cartes['r'+x.k.slice(1)]=[2,5.3,jour+1,secondes(),0,0,1];
      garder();montrer()}
    scrollTo(0,0)};
  montrer();return boite};
const delai=n=>n<1?'aujourd’hui':n<30?pl(n,'jour'):n<365?pl(Math.round(n/30.4),'mois','mois'):(n/365).toFixed(1).replace('.0','').replace('.',',')+' an'+(n>=730?'s':'');
vues.cartes=()=>{const d=melanger(dues()).sort((a,b)=>S.cartes[a][2]-S.cartes[b][2]);if(!d.length)return[...titreVue('Rien à revoir'),el('p','Vos cartes reviendront d’elles-mêmes, chacune à son heure.'),el('p.suite',suivant())];
  return seance(d.slice(0,quota()||120),[],(n,ok)=>poser(fin('Révision terminée',el('p',pl(n,'réponse')+', dont '+Math.round(100*ok/Math.max(1,n))+'\u00a0% de bonnes.'+(dues().length?' Il reste '+pl(dues().length,'carte')+' en attente.':'')))))};
vues.nouveaux=async()=>{const n=resteMots()||5;let m=nouveaux(n);if(m.length<n){await dictionnaire().catch(()=>{});m=nouveaux(n)} // le programme épuisé, le dictionnaire prend la suite
  if(!m.length)return[...titreVue('Pas de mots nouveaux'),el('p','Le dictionnaire n’a pas pu être chargé. Réessayez dans un instant.')];
  return seance([],m,()=>poser(fin('Mots appris',el('p.moisson',m.map((x,i)=>[i?', ':'',la(vedette(x),'b'),' ('+sens(x)+')']),'.'))))};

// Leçons et exercices.
vues.lecon=i=>{const l=C.lecons[i=+i];if(!l)return vues.grammaire();
  const commencer=el('button.b.p',{type:'button',onclick(){
    const compo=l.E.map(e=>qComposer(...e)).filter(Boolean),q=[...l.Q.map(qQuiz),...engendrer(i,l.X.length?6:0),...melanger(compo).slice(0,l.X.length?1:3)];
    poser(interroger(q,l.titre,(ok,n)=>{S.lecons[i]=Math.max(S.lecons[i]||0,+(ok/n).toFixed(2));noterJour(3);
      l.C.forEach((_,k)=>{S.cartes['g'+l.jour+'-'+k]??=[3,5.3,ceJour()+1,secondes(),0,0,1]});if(l.jour===S.j.n)faire('lecon');garder();
      poser(fin(ok===n?'Leçon sue':'Leçon terminée',el('p',pl(ok,'bonne réponse','bonnes réponses')+' du premier coup sur '+n+'.'+(l.C.length?' '+(l.C.length>1?'Ses '+l.C.length+' points essentiels reviendront':'Son point essentiel reviendra')+' dans vos cartes.':'')),el('p',el('a.lien',{href:'#/lecon/'+i,onclick(e){e.preventDefault();aller()}},'Relire la leçon'))))}))}},'S’exercer');
  return[...titreVue(l.titre,'Leçon '+(i+1)+' · journée '+l.jour),el('div.texte',l.t.map(t=>el('p',riche(t)))),
    modeles(l),
    l.E.length&&el('div.exemples',l.E.map(e=>el('div.exemple',el('p',{lang:''},phraseTouchable(e[0]),oreille(e[0])),el('p.traduit',e[1])))),
    el('p.suite',commencer)]};
vues.exercices=()=>{const q=melange(10);return interroger(q,'Exercices',(ok,n)=>{noterJour(3);if(leconDu(S.j.n)<0)faire('lecon');garder();poser(fin('Exercices terminés',el('p',pl(ok,'bonne réponse','bonnes réponses')+' du premier coup sur '+n+'.'),el('p',el('button.lien',{type:'button',onclick:aller},'Encore dix'))))})};
vues.grammaire=()=>{const vue=new Set(leconsVues());return[...titreVue('Grammaire','Soixante-douze leçons, dans l’ordre du programme.'),
  el('p.suite',el('a.b',{href:'#/exercices'},'S’entraîner'),' ',el('a.lien',{href:'#/tableaux'},'Tous les tableaux')),
  ETAPES.slice(0,4).map((e,k)=>{const f=ETAPES[k+1][0];return el('section.groupe',el('h3',e[1]),el('ul.index',C.lecons.map((l,i)=>l.jour>=e[0]&&l.jour<f&&el('li'+(vue.has(i)?'':'.loin'),el('a',{href:'#/lecon/'+i},riche(l.titre)),el('span',S.lecons[i]!=null?Math.round(S.lecons[i]*100)+'\u00a0%':'jour '+l.jour)))))})]};
vues.tableaux=()=>[...titreVue('Tous les tableaux','Touchez un titre pour l’ouvrir.'),C.lecons.map(l=>l.T.length&&el('details',{ontoggle(e){const d=e.currentTarget;if(d.open&&d.children.length<2)d.append(...modeles(l))}},el('summary',el('span',riche(l.titre)))))];

// Lectures.
const auxDernieres=n=>new Set((C.vocab[n]||[]).map(i=>C.mots[i]));
vues.lecture=i=>{const t=C.lectures[i=+i];if(!t)return vues.programme();const neufs=auxDernieres(i);
  let n=0,su=0;for(const s of t.la)for(const x of s.matchAll(MOT)){const a=motsDe(x[0],debutPhrase(s,x.index));if(a[0]&&!/^\p{Lu}/u.test(a[0].mot[0])){n++;if(a.some(y=>estConnu(y.mot)||neufs.has(y.mot)))su++}}
  const lignes=t.la.map((s,k)=>{const f=el('span.traduit',{hidden:true},t.fr[k]),p=el('p.segment',el('span',{lang:''},phraseTouchable(s,neufs,()=>{f.hidden=!f.hidden})),f);p.f=f;return p});
  const tout=el('button.lien',{type:'button',onclick(){const o=lignes.some(p=>p.f.hidden);lignes.forEach(p=>p.f.hidden=!o);tout.textContent=o?'Cacher la traduction':'Montrer la traduction'}},'Montrer la traduction');
  const questions=()=>{const q=t.q.map(qQuiz),l=melanger([...t.la.keys()].filter(k=>t.la[k].length>18&&t.la[k].length<200));
    if(t.la.length>2)q.push(...l.slice(0,2).map(k=>qTraduction(t,k)));for(const k of melanger([...t.la.keys()])){if(q.filter(Boolean).length>=t.q.length+4)break;if(t.la[k].length<170)q.push(qTrou(t.la[k],t.fr[k]))}return q.filter(Boolean)};
  const b=el('button.b.p',{type:'button',onclick(){poser(interroger(questions(),t.titre,(ok,m)=>{S.textes[i]=Math.max(S.textes[i]||0,+(ok/m).toFixed(2),.01);noterJour(4);if(texteDu(S.j.n)===i)faire('texte');garder();
    poser(fin('Texte lu',el('p',pl(ok,'bonne réponse','bonnes réponses')+' du premier coup sur '+m+'.'),el('p',el('button.lien',{type:'button',onclick:aller},'Relire le texte'))))}))}},'Répondre aux questions');
  return[...titreVue(t.titre,[t.source+' · journée '+(i+1),n?' · vous connaissez '+Math.round(100*su/n)+'\u00a0% des mots':'']),
    el('div.lecture'+(t.vers?'.vers':''),{id:'livre'},lignes),
    el('p.aide','Touchez un mot pour son sens et son analyse. Les mots du jour sont soulignés.'),el('p.suite',b,' ',tout,' ',voix()&&el('button.lien',{type:'button',onclick(){speechSynthesis.speaking?speechSynthesis.cancel():dire(t.la.join(' '))}},'Écouter'))]};
vues.programme=()=>[...titreVue('Programme','Cent quatre-vingts journées, de l’alphabet aux poètes. Tout est ouvert : on peut lire en avance ou revenir en arrière.'),
  ETAPES.slice(0,4).map((e,k)=>{const f=Math.min(ETAPES[k+1][0],FIN+1),ici=S.j.n>=e[0]&&S.j.n<f;return el('details.etape',{open:ici},el('summary',el('b',e[1]),el('span','journées '+e[0]+' à '+(f-1))),el('p.sous',riche(e[2])),
    el('ol.index',Array.from({length:f-e[0]},(_,x)=>{const n=e[0]+x,l=leconDu(n),t=C.lectures[n-1];return el('li'+(n===S.j.n?'.ici':n<S.j.n?'.fait':''),el('span.num',n),el('span.quoi',el('a',{href:'#/lecture/'+(n-1)},t.titre),l>=0&&el('a.sec',{href:'#/lecon/'+l},riche(C.lecons[l].titre))),S.textes[n-1]&&el('span','lu'))})))}),
  el('p.suite',el('a.lien',{href:'#/test'},'Trouver mon niveau'))];

// Dictionnaire et analyse.
const sansAccent=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/’/g,"'");
const ligneMot=(m,plus)=>el('li',el('a',{href:'#/mot/'+encodeURIComponent(m[0])},entree(m,'b',true)),el('span',sens(m)),plus&&el('em',plus));
let derniere='';
vues.dictionnaire=(q='')=>{
  const champ=el('input',{type:'search',placeholder:'rosarum, amavisset, courage…','aria-label':'Mot latin, forme fléchie ou mot français',autocapitalize:'none',autocorrect:'off',spellcheck:'false',value:q||derniere}),liste=el('div.trouve');let tour=0;
  const chercher=async()=>{const v=champ.value.trim();derniere=v;const moi=++tour;if(v.length<2){liste.replaceChildren();return}
    if(!C.tous)liste.replaceChildren(el('p.sous','Le dictionnaire s’ouvre…'));try{await dictionnaire()}catch{liste.replaceChildren(el('p.sous','Le dictionnaire n’a pas pu être chargé. Réessayez dans un instant.'));return}if(moi!==tour)return;
    const n=latin.net(v),f=sansAccent(v),blocs=[],vus=new Set,groupe=(t,l)=>{if(l.length)blocs.push(el('h3',t),el('ul.index.mots',l))};
    if(/^\p{L}+$/u.test(v))groupe('Analyse de la forme',latin.analyser(v).slice(0,6).map(a=>{vus.add(a.mot);return ligneMot(a.mot,[resume(a.numeros),a.enclitique].filter(Boolean).join(' · ')||'invariable')}));
    groupe('Mots latins',C.tous.filter(m=>!vus.has(m)&&latin.net(latin.vedette(m)).startsWith(n)).sort((a,b)=>b[6]-a[6]).slice(0,12).map(m=>{vus.add(m);return ligneMot(m)}));
    const re=new RegExp('(^|[^a-z])'+f.replace(/[^a-z' -]/g,'')+(f.length<4?'(?![a-z])':''));
    if(f.length>2)groupe('Du français au latin',C.tous.filter(m=>re.test(sansAccent(sens(m)))).sort((a,b)=>b[6]-a[6]).slice(0,20).map(m=>ligneMot(m)));
    liste.replaceChildren(...blocs.length?blocs:[el('p.sous','Rien à ce mot.')])};
  let att=0;champ.oninput=()=>{clearTimeout(att);att=setTimeout(chercher,180)};if(champ.value)chercher();setTimeout(()=>matchMedia('(hover:hover)').matches&&champ.focus(),50);
  return[...titreVue('Dictionnaire','Vingt-quatre mille mots. Une forme fléchie est analysée ; un mot français donne ses équivalents latins.'),champ,liste]};
vues.mot=async k=>{k=decodeURIComponent(k);if(!mot(k))await dictionnaire().catch(()=>{});const m=mot(k)||C.mots.find(x=>nu(x[0])===k);if(!m)return vues.dictionnaire(k);
  const c=carteDe(m),ns=TOUT(m),dans=m.i==null?[]:C.lectures.map((t,i)=>t.la.some(s=>[...s.matchAll(MOT)].some(x=>motsDe(x[0],debutPhrase(s,x.index))[0]?.mot===m))?i:-1).filter(i=>i>=0),o=el('p.origine',{hidden:true});
  origines().then(e=>{const t=e.get(latin.net(latin.vedette(m)));if(t){o.append(...t.split('*').map((x,i)=>i%2?el('i',{lang:''},x):x));o.hidden=false}});
  return[el('h2.titre',{lang:''},vedette(m),oreille(vedette(m))),el('p.sous',{lang:''},suite(m)),el('p.sens',sens(m)),o,exemple(m),
    el('p.outils',c?el('span.doux',c[6]===2?'Carte écartée':'Dans vos cartes, prochaine révision '+(c[2]<=ceJour()?'aujourd’hui':'dans '+delai(c[2]-ceJour()))):S.file.includes(m[0])?el('span.doux','Au programme de vos prochains mots'):ajouter(m),c?.[6]===2&&el('button.lien',{type:'button',onclick(){c[6]=1;c[3]=secondes();garder();aller()}},'La remettre')),
    dans.length>0&&el('p.sous','À lire dans ',dans.slice(0,5).map((i,x)=>[x?', ':'',el('a',{href:'#/lecture/'+i},C.lectures[i].titre)]),dans.length>5?' et '+(dans.length-5)+' autres textes.':'.'),
    ns.length>0&&cachable(tableaux(m,ns))]};

// Défi, niveau.
vues.defi=()=>{const su=C.mots.filter(m=>estConnu(m)&&m.i<9999),parmi=su.length>=20?su:C.ordre.slice(0,40).map(i=>C.mots[i]);let score=0,temps=60,fini=false;const horloge=el('p.compte'),corps=el('div'),maj=()=>horloge.textContent=temps+' s · '+pl(score,'mot');
  const suite=()=>{const m=parmi[hasard(parmi.length)],q=qSens(m,parmi);if(!q)return;const l=q.choix.map((c,i)=>el('button.choix',{type:'button',onclick(){if(fini)return;l.forEach((b,k)=>{b.disabled=true;if(k===q.bonne)b.classList.add('juste')});const ok=i===q.bonne;if(ok)score++;else l[i].classList.add('faux');maj();setTimeout(()=>!fini&&suite(),ok?320:1100)}},rang(i),el('span',c)));clavier=e=>{const n=+e.key;if(n>0&&n<=l.length)l[n-1].click()};corps.replaceChildren(el('p.enonce',q.enonce),el('div.liste-choix',l))};
  const t=setInterval(()=>{if(!horloge.isConnected&&temps<59)return clearInterval(t);temps--;maj();if(temps<=0){fini=true;clearInterval(t);clavier=null;const r=score>S.record;S.record=Math.max(S.record,score);noterJour(3);garder();poser([el('section.bilan',filet(),el('h2',pl(score,'mot')+' en une minute'),el('p',r?'C’est votre meilleur score.':'Votre record est de '+S.record+'.'),el('p.suite',el('button.b.p',{type:'button',onclick:aller},'Recommencer'),' ',el('a.lien',{href:'#/'},'Retour au programme')))])}},1000);
  maj();suite();return[...titreVue('Défi d’une minute','Le plus de mots possible, parmi ceux que vous connaissez.'),horloge,corps]};
vues.test=()=>{ // deux mots et une forme par palier de quinze journées ; on s'arrête après deux paliers manqués
  const boite=el('section.question');let p=0,rates=0,niveau=0;const PAS=15;
  const conclure=()=>{const n=Math.min(FIN,niveau*PAS+1),e=etape(n);const poserA=x=>{S.j={n:x,connus:x-1,t:Date.now(),mots:0,lecon:0,texte:0,fin:0};garder();location.hash='#/'};
    poser([el('section.bilan',filet(),el('h2',n===1?'Commencez au début':'Commencez à la journée '+n),el('p',n===1?'C’est le chemin le plus sûr, et il va vite.':'Étape : '+e[1]+'. Les '+(n-1)*10+' mots qui précèdent seront tenus pour sus ; chacun reste à portée de main dans les lectures.'),el('p.suite',el('button.b.p',{type:'button',onclick:()=>poserA(n)},'Partir de là'),' ',n>1&&el('button.lien',{type:'button',onclick:()=>poserA(1)},'Partir du début'),' ',el('a.lien',{href:'#/'},'Ne rien changer')))])};
  const palier=()=>{if(p*PAS>=FIN||rates>1)return conclure();
    const mots=C.vocab.slice(p*PAS,(p+1)*PAS).flat().map(i=>C.mots[i]),vus=C.lecons.map((l,i)=>i).filter(i=>C.lecons[i].jour<=(p+1)*PAS&&C.lecons[i].jour>p*PAS&&C.lecons[i].X.length),q=[...melanger(mots).slice(0,3).map(m=>qSens(m,mots)),vus.length?engendrer(vus[hasard(vus.length)],1)[0]:null].filter(Boolean);let ok=0,i=0;
    const une=()=>{if(i>=q.length){if(ok>=q.length-1){niveau=p+1;rates=0}else rates++;p++;return palier()}
      const x=q[i++],rep=j=>{if(j===x.bonne)ok++;une()};clavier=e=>{const n=+e.key;if(n>0&&n<=x.choix.length)rep(n-1)};
      boite.replaceChildren(el('p.compte','Palier '+(p+1)+' sur '+FIN/PAS),el('p.enonce',x.enonce),el('div.liste-choix',x.choix.map((c,j)=>el('button.choix',{type:'button',lang:x.latinLui?'':null,onclick:()=>rep(j)},rang(j),el('span',c))),el('button.choix.doux',{type:'button',onclick:()=>rep(-1)},'Je ne sais pas')))};une()};
  palier();return[...titreVue('Trouver votre niveau','Des mots et des formes de plus en plus rares. Le test s’arrête de lui-même.'),boite]};

// Progrès.
vues.progres=()=>{
  const j=ceJour(),cv=Object.entries(S.cartes).filter(([k,c])=>k[0]==='v'&&c[6]<2),murs=cv.filter(([,c])=>c[0]>=21).length,trente=Object.entries(S.hist).filter(([k])=>k>j-30).map(x=>x[1]),rev=trente.reduce((a,h)=>a+h[0],0),ok=trente.reduce((a,h)=>a+h[1],0),min=Math.round(Object.values(S.hist).reduce((a,h)=>a+h[5],0)/60);
  const chiffre=(n,t)=>{const b=el('b',n),m=String(n).match(/^(\d+)(.*)$/);if(m&&+m[1]>1&&!calme.matches){const d=performance.now();const pas=x=>{const k=Math.min(1,Math.max(0,x-d)/900);b.textContent=Math.round(m[1]*(1-(1-k)**3))+m[2];if(k<1)requestAnimationFrame(pas)};requestAnimationFrame(pas)}return el('div',b,el('span',t))};
  const debut=j-((new Date().getDay()+6)%7)-7*25,max=Math.max(20,...Object.values(S.hist).map(h=>h[0]+10*h[3]+10*h[4]));
  const cal=el('div.calendrier',{role:'img','aria-label':'Jours étudiés depuis six mois'},Array.from({length:j-debut+1},(_,i)=>{const h=S.hist[debut+i],v=h?Math.ceil(4*Math.sqrt((h[0]+10*h[3]+10*h[4]+1)/max)):0;const d=new Date((debut+i)*864e5);return el('i.v'+Math.min(4,v),{title:d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'})+(h?' : '+pl(h[0],'réponse'):'')})}));
  const prev=Array.from({length:14},(_,i)=>Object.values(S.cartes).filter(c=>c[6]<2&&(i?c[2]===j+i:c[2]<=j)).length),haut=Math.max(1,...prev);
  const reb=cv.filter(([,c])=>c[5]>=3).sort((a,b)=>b[1][5]-a[1][5]).slice(0,12).map(([k])=>mot(k.slice(1))).filter(Boolean),t=S.j.connus*10+cv.length;
  return[...titreVue('Progrès'),el('div.chiffres',chiffre(t,'mots vus'),chiffre(murs+S.j.connus*10,'bien ancrés'),chiffre(rev?Math.round(100*ok/rev)+'\u00a0%':'–','de mémoire sur 30 jours'),chiffre(serie(),serie()>1?'jours d’affilée':'jour d’affilée'),chiffre(Object.keys(S.textes).length,'textes lus'),chiffre(min<90?min+' min':Math.round(min/60)+' h','d’étude')),
    el('h3','Le chemin'),el('div.grecque',{role:'img','aria-label':'Journée '+Math.min(S.j.n,180)+' sur 180'},el('i',{style:'width:'+Math.min(100,(S.j.n-1)/FIN*100)+'%'})),el('p.sous',S.j.n>FIN?'Les '+FIN+' journées sont derrière vous.':'Journée '+S.j.n+' sur '+FIN+', étape « '+etape(S.j.n)[1]+' ».'),
    el('h3','Six mois'),cal,el('h3','Révisions à venir'),el('div.prevision',prev.map((n,i)=>el('div',{title:pl(n,'carte')},el('small',n||''),el('i',{style:'height:'+Math.round(n/haut*72)+'px'}),el('span',i?new Date((j+i)*864e5).toLocaleDateString('fr-FR',{weekday:'narrow',timeZone:'UTC'}):'auj.')))),
    reb.length>0&&[el('h3','Mots rebelles'),el('ul.index.mots',reb.map(m=>ligneMot(m))),el('p',el('button.b',{type:'button',onclick(){poser(seance(reb.map(m=>'v'+m[0]),[],n=>poser(fin('Mots rebelles revus',el('p',pl(n,'réponse')+'.')))))}},'Les revoir maintenant'))]]};

// Réglages.
vues.reglages=()=>{
  const reg=(k,v)=>{S.reg[k]=v;S.reg.t=Date.now();garder()},rang=(titre,k,vals,note)=>{const b=vals.map(([v,t])=>el('button.val',{type:'button','aria-pressed':String(S.reg[k]===v),onclick(){reg(k,v);b.forEach((x,i)=>x.setAttribute('aria-pressed',String(vals[i][0]===v)))}},t));return el('section.reglage',el('h3',titre),el('div.vals',b),note&&el('p.sous',note))};
  const fichier=(nom,type,t)=>{const a=el('a',{href:URL.createObjectURL(new Blob([t],{type})),download:nom});document.body.append(a);a.click();a.remove()};
  const entree=el('input',{type:'file',accept:'.json,application/json',hidden:true,async onchange(){try{const d=JSON.parse(await entree.files[0].text());if(d.v!==1||!d.cartes)throw 0;S={...NEUF(),...synchro.fusion(S,d)};garder();location.hash='#/'}catch{info.textContent='Ce fichier n’est pas une sauvegarde de Latine.'}}}),info=el('p.sous');
  const etat=el('div'),peindre=()=>{const e=compte.etat;etat.replaceChildren(el('p.sous',!e?'Avec un nom et un mot de passe personnels, votre parcours vous suit d’un appareil à l’autre. Sans eux, il reste sur celui-ci, et Safari peut l’effacer après une semaine sans visite.':e==='hors ligne'?'La base ne répond pas pour le moment. Rien n’est perdu : tout est gardé ici et partira plus tard.':`Votre parcours est gardé au nom de ${compte.lecteur().nom} et partagé entre vos appareils.`),el('button'+(e?'.lien':'.b'),{type:'button',onclick(){compte.ouvrir()}},e?'Votre compte':'Entrer'))};
  peindre();addEventListener('compte',()=>etat.isConnected&&peindre());
  let sur=false;const raz=el('button.lien',{type:'button',onclick(){if(!sur){sur=true;raz.textContent='Tout effacer et recommencer\u00a0? Touchez encore pour confirmer';return}const reg=S.reg;S={...NEUF(),raz:Date.now(),reg};garder();location.hash='#/'}},'Recommencer le cours à zéro');
  const heure=el('input',{type:'time',value:'08:00','aria-label':'Heure du rappel'});
  return[...titreVue('Réglages du cours'),
    rang('Mots nouveaux par jour','mots',[[5,'5'],[10,'10'],[15,'15'],[20,'20']],'À dix, le vocabulaire marche du même pas que les lectures.'),
    rang('Mémoire visée','visee',[[.85,'85 %'],[.9,'90 %'],[.95,'95 %']],'Plus elle est haute, plus les cartes reviennent souvent.'),
    rang('Voyelles longues','longues',[[true,'rosārum'],[false,'rosarum']]),
    rang('Cartes du français au latin','envers',[[false,'non'],[true,'oui']],'Elles s’ajoutent quand le mot latin est déjà bien su.'),
    el('section.reglage',el('h3','Sur tous vos appareils'),etat),
    el('section.reglage',el('h3','Niveau'),el('p',el('a.lien',{href:'#/test'},'Trouver mon niveau'))),
    el('section.reglage',el('h3','Rappel quotidien'),el('p',heure,' ',el('button.lien',{type:'button',onclick(){const h=(heure.value||'08:00').replace(':','')+'00',d=new Date().toLocaleDateString('sv').replace(/-/g,'');fichier('latine.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Latine//FR','BEGIN:VEVENT','UID:latine-cours','DTSTAMP:'+d+'T000000Z','DTSTART:'+d+'T'+h,'DURATION:PT20M','RRULE:FREQ=DAILY','SUMMARY:Latin','URL:https://meaumus.fr/latine/','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Latin','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'))}},'L’ajouter à mon calendrier'))),
    el('section.reglage',el('h3','Sauvegarde'),el('p.outils',el('button.lien',{type:'button',onclick(){fichier('latine-'+new Date().toLocaleDateString('sv')+'.json','application/json',JSON.stringify(S))}},'Enregistrer mon parcours'),' ',el('button.lien',{type:'button',onclick(){entree.click()}},'Reprendre une sauvegarde'),entree),info,el('p',raz)),
    el('section.credits',el('h3','Sources'),el('p','Lexique et flexions tirés de ',el('a',{href:'https://github.com/biblissima/collatinus'},'Collatinus'),', d’Yves Ouvrard et Philippe Verkerk (licence GPL). Textes de Lhomond, de la Vulgate clémentine et des auteurs d’après ',el('a',{href:'https://www.thelatinlibrary.com/'},'The Latin Library'),' ; traduction de la Bible par Lemaistre de Sacy. Les trente premiers textes, les leçons et les autres traductions sont de Claude. Espacement des révisions selon ',el('a',{href:'https://github.com/open-spaced-repetition'},'FSRS'),'.'))]};

// D'une vue à l'autre.
const poser=x=>{fermerFiche();zone.replaceChildren(...[x].flat(4).filter(Boolean));scrollTo(0,0);if(!calme.matches)zone.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,.8,.3,1)'})};
let tourVue=0;
const aller=async()=>{
  const moi=++tourVue,[nom='',arg]=location.hash.replace(/^#\/?/,'').split('/'),vue=vues[nom]?nom:'';clavier=null;self.speechSynthesis?.cancel();
  document.body.classList.toggle('dedans',!!vue);document.body.classList.toggle('seance',/^(cartes|nouveaux|exercices|defi|test)$/.test(vue));$('retour').href=vue?'#/':'../';$('retour').setAttribute('aria-label',vue?'Retour au programme du jour':'Retour au menu principal');
  for(const a of document.querySelectorAll('.onglets a'))a.toggleAttribute('aria-current',a.getAttribute('href')==='#/'+({lecon:'grammaire',tableaux:'grammaire',exercices:'grammaire',lecture:'programme',test:'programme',mot:'dictionnaire'}[vue]??vue));
  const r=await vues[vue](arg);if(moi===tourVue)poser(r)};
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;const deja=e.defaultPrevented;e.preventDefault();if(deja)return;if(location.hash===a.getAttribute('href')||!location.hash&&a.getAttribute('href')==='#/')aller();else location.hash=a.getAttribute('href')});
addEventListener('hashchange',aller);
// L'abeille bat des ailes et mène à la phrase au hasard.
const abeille=$('abeille');const battre=()=>{if(calme.matches)return;abeille.querySelectorAll('.aile').forEach((a,i)=>{const s=i?1:-1;a.animate(Array.from({length:9},(_,k)=>({transform:k===8?'none':`rotate(${(k%2?7:-14)*s}deg)`})),{duration:620,easing:'ease-in-out'})})};abeille.addEventListener('pointerenter',battre);setTimeout(battre,1500);setInterval(()=>!document.hidden&&battre(),14000);
document.body.classList.toggle('parle',!!voix());
preparer().then(()=>{aller()}).catch(()=>{zone.replaceChildren(el('p.sous','Le cours n’a pas pu être chargé.'),el('p',el('button.b',{type:'button',onclick(){location.reload()}},'Réessayer')))});
if(self.essai)self.essai({get S(){return S},set S(x){S=x},get C(){return C},qForme,qCas,qTrou,qComposer,qTraduction,qSens,melange,engendrer,resume,dateRomaine,synchro,nouveaux,dues,aller,tableaux,TOUT}); // pour les essais
}
