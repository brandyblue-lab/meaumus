// Les auteurs classiques (de Sophocle à Bergson, liste dans bibliotheque/assembler.py) : code commun à leurs pages, à la bibliothèque et au tirage commun.
// Source : outils/classiques/classiques.js. S'il change, augmenter ?v= dans page.modele.html, bibliotheque/assembler.py et hasard/index.html.
// Le texte : <auteur>/<œuvre>-<chapitre>.json, une liste de [genre, html]. Genres :
// p prose, v vers (un par ligne, « \t » par retrait), w vers qui suivent les précédents sans blanc, h titre, n personnage, d didascalie, c ligne centrée.
// Un appel de note est <sup data-n="3">3</sup> ; la note elle-même est à la fin du chapitre, sous le titre « Notes », et commence par le même.
// Une œuvre : [titre, page de Wikisource ou '', [[chapitre, passages à tirer], …], groupe (facultatif)].
const classiques={
  html:([g,t])=>g==='h'?`<h2>${t}</h2>`:g==='v'||g==='w'?`<p class="vers${g==='w'?' suite':''}">${t.split('\n').map(l=>{const r=l.match(/^\t*/)[0].length;return`<span${r?` style="--r:${r}"`:''}>${l.slice(r)}</span>`}).join('')}</p>`
    :`<p${{n:' class="nom"',d:' class="jeu"',c:' class="centre"'}[g]||''}>${t}</p>`,
  sansNotes:t=>t.replace(/<sup data-n[^>]*>[^<]*<\/sup>/g,''),
  nu:t=>classiques.sansNotes(t).replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&amp;/g,'&'),
  // Où un passage peut commencer : une réplique, avec son personnage ; ailleurs, une strophe ou un paragraphe assez long. Jamais dans la liste des personnages.
  departs(l){
    const r=[];let liste=false;
    l.forEach(([g,t],i)=>{const n=this.nu(t).trim();
      if(/^(personnages|acteurs)\b/i.test(n)||g==='h'&&n==='Notes')liste=true;else if(g==='h')liste=false;
      if(liste)return;
      const avant=l[i-1]?.[0],apres=l[i+1]?.[0];
      if(g==='n'?'pvd'.includes(apres||'-'):'pvw'.includes(g)&&!'nd'.includes(avant||'-')&&n.length>=90&&/^(\d+\. ?)?[«“—–\s(]*[A-ZÀ-ÝŒÆ]/.test(n))r.push(i)});
    return r},
  // La fin d'un passage commencé en i : assez de texte, sans s'arrêter sur un nom de personnage ni passer un titre.
  fin(l,i,assez=300){
    let n=0,j=i;
    while(j<l.length&&(j===i||l[j][0]!=='h')&&(n<assez||'nd'.includes(l[j-1][0]))){if('pvw'.includes(l[j][0]))n+=this.nu(l[j][1]).length;j++}
    while(j-1>i&&'nd'.includes(l[j-1][0]))j--;
    return j},
  // Un chapitre au hasard, d'autant plus souvent qu'il a de passages.
  chapitre(OEUVRES){
    let x=Math.random()*OEUVRES.reduce((s,o)=>s+o[2].reduce((s,c)=>s+c[1],0),0);
    for(let o=0;o<OEUVRES.length;o++)for(let c=0;c<OEUVRES[o][2].length;c++)if((x-=OEUVRES[o][2][c][1])<0)return[o,c];
    return[0,0]},
  // Pour le tirage commun (hasard/modules.js).
  module:(cle,nom)=>({nom,adresse:`../${cle}/`,async tirer(){
    const lire=u=>fetch(`../${cle}/${u}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
    const O=await lire('oeuvres'),[o,c]=classiques.chapitre(O),l=await lire(`${o}-${c}`),d=classiques.departs(l),i=d[Math.floor(Math.random()*d.length)]??0;
    const blocs=[];let j=i;
    while(j<l.length&&blocs.length<30&&(j===i||l[j][0]!=='h')){
      const f=classiques.fin(l,j,blocs.length?420:300);let qui=[];
      for(const [g,t] of l.slice(j,f)){
        const net=classiques.sansNotes(t).replace(/<\/?small>/g,'').replace(/<br>/g,' ');
        if(g==='n'||g==='d')qui.push(`<i>${net.replace(/<\/?i>/g,'')}</i>`);
        else if(g==='v'||g==='w'){blocs.push({t:[...qui,...net.split('\n').map(x=>x.trim())],forme:'vers'});qui=[]}
        else{blocs.push({t:[...qui,net]});qui=[]}}
      if(j===i)blocs.tete=blocs.length;
      if(f<=j)break;j=f}
    const chap=O[o][2][c][0];
    return{source:[nom,`<i>${O[o][0]}</i>`,chap].filter(Boolean).join(' · '),blocs:[...blocs],tete:blocs.tete}}}),
  // L'icône oscille comme une estampe qu'on soulève.
  remuer:svg=>{const calme=matchMedia('(prefers-reduced-motion: reduce)');let va=null;
    return()=>{if(calme.matches||va)return;
      va=svg.animate([{transform:'none'},{transform:'rotate(-7deg) scale(1.04)',offset:.25},{transform:'rotate(5deg) scale(1.03)',offset:.55},{transform:'rotate(-2deg)',offset:.8},{transform:'none'}],{duration:950,easing:'ease-in-out'});
      va.finished.catch(()=>{}).finally(()=>{va=null})}}};
const pageClassique=({cle,nom,note,version,OEUVRES})=>{
const $=i=>document.getElementById(i),{html,departs,fin}={html:classiques.html,departs:l=>classiques.departs(l),fin:(...a)=>classiques.fin(...a)};
const calme=matchMedia('(prefers-reduced-motion: reduce)');
const jouer=(e,etapes,duree,delai=0)=>calme.matches?Promise.resolve():e.animate(etapes,{duration:duree,delay:delai,easing:'cubic-bezier(.22,.8,.3,1)',fill:'backwards'}).finished.catch(()=>{});
const entrer=(e,delai=0)=>{e.style.opacity='';return jouer(e,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],600,delai)};
const textes={};
const charger=(o,c)=>textes[o+'-'+c]??=fetch(`${o}-${c}.json?v=${version}`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete textes[o+'-'+c];throw e});
let actuel=null,occupe=false; // actuel : [œuvre, chapitre, premier bloc, fin]
const vus=new Set();
// Un passage au hasard ; aucun ne revient pendant la visite.
const piocher=async()=>{
  for(let essai=0;;essai++){
    const [o,c]=classiques.chapitre(OEUVRES),l=await charger(o,c),d=departs(l).filter(i=>essai>20||!vus.has(`${o}-${c}-${i}`));
    if(!d.length&&essai<30)continue;
    const i=d[Math.floor(Math.random()*d.length)]??0;vus.add(`${o}-${c}-${i}`);
    return[o,c,i,fin(l,i)]}};
// Le prochain passage est tiré et chargé d'avance : le clic répond aussitôt.
let prochain=piocher();prochain.catch(()=>{});
const nommer=([o,c])=>[OEUVRES[o][0],OEUVRES[o][2][c][0]].filter(Boolean).join(', ');
const poser=(l,notes)=>{const d=document.createElement('div');d.innerHTML=l.map(html).join('');for(const s of d.querySelectorAll('sup[data-n]'))notes?(s.tabIndex=0,s.setAttribute('role','button'),s.setAttribute('aria-label','Note '+s.dataset.n)):s.remove();return[...d.children]};
const quitterAccueil=()=>{
  const m=[document.querySelector('h1'),$('tirer')],a=$('aide'),ra=a.getBoundingClientRect(),avant=m.map(e=>e.getBoundingClientRect());
  Object.assign(a.style,{position:'fixed',margin:0,left:ra.left+'px',top:ra.top+'px',width:ra.width+'px',opacity:0});
  jouer(a,[{opacity:1},{opacity:0}],250).then(()=>{a.hidden=true});
  document.body.classList.remove('accueil');scrollTo(0,0);
  m.forEach((e,i)=>{const r=e.getBoundingClientRect(),k=avant[i].width/r.width;
    e.style.transformOrigin='0 0';
    jouer(e,[{transform:`translate(${avant[i].left-r.left}px,${avant[i].top-r.top}px) scale(${i?k:1})`},{transform:'none'}],1100).then(()=>{e.style.transformOrigin=''})})};
const remuer=classiques.remuer($('tirer').firstElementChild);
let ou=0; // où s'arrête ce qu'on lit
const reste=l=>ou<l.length&&l[ou][0]!=='h';
const tirer=async()=>{
  if(occupe)return;occupe=true;
  let p,l;
  const lent=setTimeout(()=>{$('etat').textContent='Un instant…';$('etat').hidden=false},500);
  try{p=await prochain;l=await charger(p[0],p[1]);$('etat').hidden=true}
  catch{$('etat').textContent='Le passage n’a pas pu être chargé. Cliquez de nouveau.';$('etat').hidden=false;occupe=false;prochain=piocher();prochain.catch(()=>{});return}
  finally{clearTimeout(lent)}
  const premier=document.body.classList.contains('accueil'),zone=$('tirage');
  remuer();
  if(premier)quitterAccueil();else await encre.effacer(zone);
  actuel=p;$('source').textContent=nommer(p);
  $('texte').replaceChildren(...poser(l.slice(p[2],p[3])));ou=p[3];
  $('suite').hidden=!reste(l);
  zone.hidden=false;zone.style.opacity='';
  encre.paraitre([$('source'),...$('texte').children,$('suite')],{delai:premier?550:0,pas:150});
  prochain=piocher();prochain.catch(()=>{});
  occupe=false};
$('tirer').addEventListener('click',tirer);
$('suite').addEventListener('click',async()=>{
  if(occupe||!actuel)return;
  const l=await charger(actuel[0],actuel[1]),f=fin(l,ou,420),neufs=poser(l.slice(ou,f));ou=f;
  $('texte').append(...neufs);$('suite').hidden=!reste(l);
  encre.paraitre(neufs);
  if($('suite').hidden){neufs[0].tabIndex=-1;neufs[0].focus({preventScroll:true})}
  encre.suivre(neufs[0],neufs.at(-1),$('suite'))});
// --- Le codex : choisir une œuvre, un chapitre, puis lire librement ---
const lecteur=$('lecteur'),page=$('page'),choix=$('choix'),pleine=pleinePage(); // ../codex.js
let lieu={},remonter=null,demande=0; // lieu : {o, c}
const el=(e,x)=>{const n=document.createElement(e);n.textContent=x;return n};
const bouton=(texte,faire,ici)=>{const b=el('button',texte);b.type='button';
  if(ici){b.className='ici';b.setAttribute('aria-current','true')}
  b.addEventListener('click',faire);return b};
const grille=(classe,boutons)=>{const g=document.createElement('div');g.className=classe;g.append(...boutons);return g};
const montrer=(titre,sous,retour,contenu)=>{
  const lit=!contenu;
  $('lecteur-titre').replaceChildren(el('b',titre),sous);
  remonter=retour?.[1];$('remonter').hidden=!retour;if(retour)$('remonter').setAttribute('aria-label',retour[0]);
  lecteur.classList.toggle('lit',lit);
  choix.hidden=lit;$('chapitre').hidden=$('voisins').hidden=!lit;
  if(contenu)choix.replaceChildren(...contenu);
  const vise=page.querySelector(lit?'mark':'.ici');
  page.scrollTop=0;
  if(vise){const r=vise.getBoundingClientRect(),z=page.getBoundingClientRect();
    if(lit||r.bottom>z.bottom-40)page.scrollTop=r.top-z.top-z.height*(lit?.22:.4)}
  if(lecteur.open){page.focus({preventScroll:true});
    jouer(lit?$('chapitre'):choix,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],380)}};
const lesOeuvres=()=>{demande++;
  const contenu=[];let groupe=null; // les œuvres complètes sont rangées par groupes, chacun sous son titre
  OEUVRES.forEach(([t,,,g],o)=>{
    if(!contenu.length||g!==groupe){if(g)contenu.push(el('h2',g));contenu.push(grille('livres',[]));groupe=g}
    contenu.at(-1).append(bouton(t,()=>pleine.reprendre(o)||lesChapitres(o),o===lieu.o))});
  const n=el('p',note);n.className='note';contenu.push(n);
  if(actuel)contenu.unshift(el('h2','Le passage tiré, dans son œuvre'),grille('livres seul',[bouton(nommer(actuel),()=>lire(actuel[0],actuel[1],actuel))]),...OEUVRES[0][3]?[]:[el('h2','Les œuvres')]);
  montrer(nom,'Choisissez une œuvre',null,contenu)};
const lesChapitres=o=>{demande++;
  const [t,,l]=OEUVRES[o];
  if(l.length===1)return lire(o,0);
  montrer(t,nom,['Toutes les œuvres',lesOeuvres],[grille('parties',l.map(([c],k)=>bouton(c,()=>lire(o,k),o===lieu.o&&k===lieu.c)))])};
// Un chapitre entier, ouvert à son début, ou à la hauteur du passage tiré, surligné.
const lire=async(o,c,tire)=>{
  const moi=++demande,[t,source,chapitres]=OEUVRES[o];let l;
  try{l=await charger(o,c)}
  catch{if(moi===demande){const p=el('p','Le texte n’a pas pu être chargé. Choisissez de nouveau.');p.setAttribute('role','status');montrer(nom,'',['Toutes les œuvres',lesOeuvres],[p])}return}
  if(moi!==demande)return;
  lieu={o,c};
  const blocs=poser(l,true);
  if(tire)for(const b of blocs.slice(tire[2],tire[3]))for(const x of b.classList.contains('vers')?b.children:[b]){const m=document.createElement('mark');m.append(...x.childNodes);x.append(m)}
  const s=el('p','Texte : ');s.className='source';const a=el('a','Wikisource');a.href='https://fr.wikisource.org/wiki/'+encodeURIComponent(source.replace(/ /g,'_')).replace(/%2F/g,'/');a.target='_blank';a.rel='noopener';s.append(a,', CC BY-SA');
  $('chapitre').replaceChildren(...blocs,...source?[s]:[]);
  const v=[];
  if(c)v.push(bouton('← '+chapitres[c-1][0],()=>lire(o,c-1)));else if(o)v.push(bouton('← '+OEUVRES[o-1][0],()=>lire(o-1,OEUVRES[o-1][2].length-1)));
  if(c<chapitres.length-1)v.push(bouton(chapitres[c+1][0]+' →',()=>lire(o,c+1)));else if(o<OEUVRES.length-1)v.push(bouton(OEUVRES[o+1][0]+' →',()=>lire(o+1,0)));
  $('voisins').replaceChildren(...v);
  montrer(t,chapitres[c][0]||nom,chapitres.length>1?['Les chapitres',()=>lesChapitres(o)]:['Toutes les œuvres',lesOeuvres])};
// Un appel de note mène à sa note, et le numéro de la note ramène à l'appel.
const suivreNote=e=>{const s=e.target.closest?.('sup[data-n]');if(!s||e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;
  e.preventDefault();e.stopPropagation();
  const deux=$('chapitre').querySelectorAll(`sup[data-n="${s.dataset.n}"]`),autre=deux[0]===s?deux[1]:deux[0];if(!autre)return;
  autre.scrollIntoView({block:'center'});
  autre.closest('p')?.animate([{backgroundColor:'rgb(var(--trait)/.2)'},{backgroundColor:'transparent'}],{duration:1600,easing:'ease-out'})};
for(const t of['click','keydown'])$('chapitre').addEventListener(t,suivreNote);
$('remonter').addEventListener('click',()=>remonter?.());
// {debut: rang} : le dé de la bibliothèque a tiré cette œuvre, qui s'ouvre à sa première page.
pleine.brancher({codex:cle,ou:()=>lieu.c>=0?[lieu.o,lieu.c]:null,aller:lire,
  oeuvre:o=>o.debut>=0?lire(o.debut,0):pleine.reprendre(o)||lesChapitres(o),
  async tirer(){const p=await piocher();return lire(p[0],p[1],p)}});
let dernier=null;
$('codex').addEventListener('click',()=>{
  if(lecteur.open)return;
  const neuf=actuel!==dernier,reprise=!neuf&&pleine.rouvrir();
  dernier=actuel;if(reprise)return;
  lesOeuvres();
  pleine.ouvrir(()=>{if(neuf)page.scrollTop=0;else page.querySelector('.ici')?.scrollIntoView({block:'center'})})});
$('tirer').addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')remuer()});
passage.debut.then(glisse=>{if(glisse||!document.body.classList.contains('accueil'))return;
  entrer($('aide'),120);jouer($('tirer'),[{opacity:0,transform:'scale(1.25)'},{opacity:1,transform:'scale(.95)',offset:.7},{opacity:1,transform:'none'}],700,200)});
};
