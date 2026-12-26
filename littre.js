// Le Littré et le dictionnaire de l'Académie (8e édition, 1932-1935), sur tout le site : un double-clic, ou un double appui du doigt,
// sur un mot ouvre son entrée complète ; deux onglets, en haut, font passer de l'un à l'autre.
// À charger dans chaque page, après molette.js ; rien d'autre à écrire. Les données sont dans littre/ et academie/, faites par outils/littre/construire.py et outils/academie/construire.py.
// « verrait » mène à VOIR, « chevaux » à CHEVAL. Quand une forme répond à plusieurs vedettes (porte, porter), elles sont proposées en haut.
// La page de lecture littre/ se sert des mêmes fonctions, par self.dictionnaires.
// Les mots d'une autre langue (attribut lang), les boutons, les liens et les champs de saisie sont laissés tranquilles.
{
const RACINE=new URL('.',document.currentScript.src).href,CASES=512;
const calme=matchMedia('(prefers-reduced-motion: reduce)');
// ---- Trouver l'entrée d'une forme ----
const nu=t=>t.normalize('NFD').replace(/\p{M}/gu,'');
const cle=t=>t.normalize('NFC').toLowerCase().replace(/\u00ad/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[’ʼ]/g,"'").replace(/‑/g,'-');
const accent=t=>/ée?s?$/.test(t);
const caseDe=f=>{let h=0;for(const c of nu(f).replace(/[^a-z]/g,'').slice(0,4))h=(h*31+c.charCodeAt(0))%65521;return h%CASES};
// La forme telle quelle, puis sans ses accents, puis d'anciennes graphies (étoit, enfans), un pluriel ou un féminin que le lexique ignore.
const variantes=f=>[f,f.replace(/oi(s|t|ent)$/,'ai$1'),f.replace(/([ae]n)s$/,'$1ts'),f.replace(/aux$/,'al'),f.replace(/[sx]$/,''),f.replace(/es?$/,'')].filter((v,i,l)=>v&&l.indexOf(v)===i&&(i===0||v.length>2));
const chercherForme=async(lire,f)=>{
  for(const v of variantes(f)){
    const c=await lire('f/'+caseDe(v));
    if(Object.hasOwn(c,v))return c[v].split(' ');
    const n=nu(v),m=v.length>2&&Object.keys(c).find(k=>nu(k)===n&&accent(k)===accent(v));
    if(m)return c[m].split(' ')}
  return null};
const ouvrage=(cle,v,infos)=>{
  const base=RACINE+cle+'/',memoire=new Map();
  const lire=f=>{if(!memoire.has(f))memoire.set(f,fetch(base+f+'.json?v='+v).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{memoire.delete(f);throw e}));return memoire.get(f)};
  return{cle,...infos,lire,adresses:f=>chercherForme(lire,f),entree:async a=>{const[l,i]=a.split('.');return(await lire('e/'+l))[i]},
    composer:x=>{const num=x[4]==='s'?'Supplément':x[4];
      return`<h2>${x[0]}${num?`<sup>${num}</sup>`:''}</h2><p class="littre-gram">${[x[2]&&`(${x[2]})`,x[1]&&`<i>${x[1]}</i>`].filter(Boolean).join(' ')}</p>${x[3]}<p class="littre-source">${infos.source}</p>`}}};
const lienVers=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const OUVRAGES={
  littre:ouvrage('littre',1,{nom:'Littré',dans:'le Littré',titre:'Dictionnaire de la langue française',
    source:`Émile Littré, Dictionnaire de la langue française, 1872-1877. Texte de ${lienVers('https://www.littre.org','XMLittré')}, par François Gannaz, sous licence ${lienVers('https://creativecommons.org/licenses/by-sa/3.0/deed.fr','CC BY-SA')}.`}),
  academie:ouvrage('academie',1,{nom:'Académie',dans:'le dictionnaire de l’Académie',titre:'Huitième édition, 1932-1935',
    source:`Dictionnaire de l’Académie française, huitième édition, 1932-1935. Texte numérisé par ${lienVers('http://www.ebooksgratuits.com','Ebooks libres et gratuits')}.`})};
// Le dernier onglet choisi, dans la fenêtre ou dans la page de lecture, s'ouvre le premier la fois suivante.
const prefere=()=>{try{const c=localStorage.getItem('dictionnaire');if(Object.hasOwn(OUVRAGES,c))return c}catch{}return'littre'};
const preferer=c=>{try{localStorage.setItem('dictionnaire',c)}catch{}};
// Le mot à chercher dans l'autre dictionnaire pour une vedette : « BEAU ou BEL, BELLE » → beau ; « ÉBATTRE (S’) » → ébattre.
const premierMot=v=>cle(v.replace(/\s*\([^)]*\)/g,'').split(/,| ou | et /)[0].trim());
// ---- Le mot sous le doigt ----
const LETTRE=/[\p{L}\p{M}\u00ad'’ʼ\-‑]/u,HORS='a,button,input,textarea,select,option,label,summary,svg,canvas,[contenteditable],.molette,.molette-vitre';
const point=(x,y)=>{
  if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);return p&&[p.offsetNode,p.offset]}
  const r=document.caretRangeFromPoint?.(x,y);return r&&[r.startContainer,r.startOffset]};
// Renvoie les écritures à essayer, de la plus longue à la plus courte : « qu'aujourd'hui », « aujourd'hui », « hui ».
const motA=(x,y)=>{
  const cible=document.elementFromPoint(x,y);if(!cible||cible.closest(HORS))return null;
  const p=point(x,y);if(!p||p[0].nodeType!==3||!cible.contains(p[0]))return null;
  const langue=p[0].parentElement.closest('[lang]')?.lang??'';
  if(langue?!/^fr/i.test(langue):/\/latine\//.test(location.pathname))return null; // sur la page Latine, lang="" marque le latin
  // Le texte du paragraphe, d'un seul tenant : un mot peut être partagé entre plusieurs éléments (lettrine, italique).
  let bloc=p[0].parentElement;while(bloc.parentElement&&/^(inline|contents)/.test(getComputedStyle(bloc).display))bloc=bloc.parentElement;
  const parcours=document.createTreeWalker(bloc,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT),morceaux=[];let texte='',ici=-1;
  for(let n;n=parcours.nextNode();){
    if(n.nodeType===1){if(n.tagName==='BR'||!/^(inline|contents)/.test(getComputedStyle(n).display))texte+='\n';continue}
    if(n===p[0])ici=texte.length+p[1];
    morceaux.push([texte.length,n]);texte+=n.data}
  if(ici<0)return null;
  if(!LETTRE.test(texte[ici]||' ')&&LETTRE.test(texte[ici-1]||' '))ici--; // le point est tombé juste après la dernière lettre
  if(!LETTRE.test(texte[ici]||' '))return null;
  let a=ici,b=ici+1;while(a&&LETTRE.test(texte[a-1]))a--;while(b<texte.length&&LETTRE.test(texte[b]))b++;
  // Le doigt est-il bien sur le mot, et non dans le blanc au bout de la ligne ?
  const ou=i=>{const m=morceaux.findLast(m=>m[0]<=i);return[m[1],Math.min(i-m[0],m[1].length)]};
  const zone=document.createRange();zone.setStart(...ou(a));const fin=ou(b-1);zone.setEnd(fin[0],Math.min(fin[1]+1,fin[0].length));
  if(![...zone.getClientRects()].some(r=>x>r.left-6&&x<r.right+6&&y>r.top-6&&y<r.bottom+6))return null;
  const brut=texte.slice(a,b),i=ici-a,essais=[];
  const ajouter=(d,f)=>{const m=brut.slice(d,f).replace(/^['’ʼ\-‑]+|['’ʼ\-‑]+$/g,'');if(/\p{L}/u.test(m)&&!essais.includes(m))essais.push(m)};
  const avant=(re,j)=>{for(let k=j;k>0;k--)if(re.test(brut[k-1]))return k;return 0},apres=(re,j)=>{for(let k=j;k<brut.length;k++)if(re.test(brut[k]))return k;return brut.length};
  const APO=/['’ʼ]/,TOUT=/['’ʼ\-‑]/;
  ajouter(0,brut.length);
  for(let k=0;k<i;k++)if(APO.test(brut[k]))ajouter(k+1,brut.length);
  const d=avant(TOUT,i),f=apres(TOUT,i);
  // « l' », « d' », « j' » : le petit mot élidé, si c'est lui que l'on vise.
  if(APO.test(brut[f]||'')&&f-d===1)essais.push(brut[d]+'e');
  ajouter(avant(APO,i),apres(APO,i));
  ajouter(d,f);
  return essais.length?essais:null};
// ---- La fenêtre ----
document.head.insertAdjacentHTML('beforeend',`<style>
html{touch-action:manipulation}
#littre{position:fixed;inset:0;box-sizing:border-box;width:min(660px,calc(100vw - 28px));max-width:none;height:fit-content;max-height:min(760px,calc(100vh - 96px - env(safe-area-inset-top) - env(safe-area-inset-bottom)));max-height:min(760px,calc(100dvh - 96px - env(safe-area-inset-top) - env(safe-area-inset-bottom)));margin:auto;padding:0;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:var(--panneau);color:var(--ink);box-shadow:0 18px 50px var(--ombre);overflow:hidden;font-family:var(--police);font-style:normal;font-weight:400;text-align:left;text-indent:0;letter-spacing:normal;opacity:1;filter:none;transform:none}
#littre[open]{display:flex;flex-direction:column;animation:littre .28s cubic-bezier(.22,.8,.3,1)}
#littre::backdrop{background:var(--voile);animation:littre-voile .28s ease}
#littre.part{animation:littre .18s ease-in reverse both}#littre.part::backdrop{animation:littre-voile .18s ease reverse both}
@keyframes littre{from{opacity:0;transform:translateY(10px)}}@keyframes littre-voile{from{opacity:0}}
#littre:focus,#littre .littre-page:focus{outline:0}
#littre .littre-tete{flex:none;display:flex;align-items:center;min-height:50px;padding:3px 3px 3px 12px;border-bottom:1px solid rgb(var(--trait)/.22)}
#littre .littre-vedettes{flex:none;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;margin:0;padding:3px 12px;border-bottom:1px solid rgb(var(--trait)/.22)}
#littre .littre-vedettes::-webkit-scrollbar{display:none}
#littre button{flex:none;box-sizing:border-box;width:auto;min-width:0;min-height:0;height:44px;margin:0;padding:0 9px;border:0;border-radius:7px;background:none;box-shadow:none;color:var(--soft);font:italic 17px/44px var(--police);letter-spacing:normal;white-space:nowrap;cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#littre [hidden]{display:none}
#littre button[aria-pressed=true]{color:var(--ink);background:rgb(var(--trait)/.14)}
#littre .littre-icone{display:grid;place-items:center;width:44px;padding:0}
#littre .littre-icone svg{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
#littre button:focus{outline:0}#littre button:focus-visible{outline:2px solid var(--ink);outline-offset:-3px}
@media(hover:hover){#littre button:hover{color:var(--ink)}}
#littre .littre-page{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:18px 24px 26px;font-size:calc(18px*var(--taille,1));line-height:1.5;overflow-wrap:break-word;-webkit-user-select:text;user-select:text}
#littre .littre-onglets{flex:1;min-width:0;display:flex;gap:2px}
#littre .littre-onglets button{font-size:18px}
#littre .littre-onglets .sans{opacity:.5}
/* Le texte d’une entrée, dans la fenêtre et dans la page de lecture (littre/). */
:is(#littre,#lecteur) .littre-texte *{font-family:inherit;text-indent:0;letter-spacing:normal}
:is(#littre,#lecteur) .littre-texte h2{margin:0;padding:0;border:0;font-size:1.5em;line-height:1.2;font-weight:400;font-style:normal;color:var(--ink);text-align:left}
:is(#littre,#lecteur) .littre-texte h2 sup{font-size:.5em;margin-left:.3em;color:var(--soft)}
:is(#littre,#lecteur) .littre-texte .littre-gram{margin:.15em 0 1em;padding:0;color:var(--soft);font-size:.94em;text-align:left}
:is(#littre,#lecteur) .littre-texte div{margin:.5em 0 0}
:is(#littre,#lecteur) .littre-texte .sens{margin-top:1em}:is(#littre,#lecteur) .littre-texte .sens>b:first-child{font-weight:700}
:is(#littre,#lecteur) .littre-texte section{display:block;margin:1.6em 0 0;padding:0;border:0}
:is(#littre,#lecteur) .littre-texte h3{margin:0 0 .4em;padding:0;border:0;font-size:1.06em;line-height:1.3;font-weight:400;font-style:italic;color:var(--soft);text-align:left}
:is(#littre,#lecteur) .littre-texte .resume div{margin-top:.3em}
:is(#littre,#lecteur) .littre-texte blockquote{margin:.35em 0 0;padding:0 0 0 .8em;border:0;border-left:1px solid rgb(var(--trait)/.35);font-size:.92em;line-height:1.45;font-style:normal;color:inherit;text-align:left}
:is(#littre,#lecteur) .littre-texte cite{font-style:italic;color:var(--soft)}:is(#littre,#lecteur) .littre-texte cite b{font-style:normal;font-weight:400;font-size:.88em;letter-spacing:.03em}
:is(#littre,#lecteur) .littre-texte i{all:unset;font-style:italic}
:is(#littre,#lecteur) .littre-texte a{color:inherit;text-decoration:underline;text-decoration-color:rgb(var(--trait)/.5);text-decoration-thickness:1px;text-underline-offset:.18em;cursor:pointer;-webkit-tap-highlight-color:transparent}
:is(#littre,#lecteur) .littre-texte .littre-source{margin:2em 0 0;padding:.7em 0 0;border-top:1px solid rgb(var(--trait)/.22);font-size:14px;line-height:1.4;font-style:italic;color:var(--soft);text-align:left}
@media(prefers-reduced-motion:reduce){#littre[open],#littre.part,#littre::backdrop,#littre.part::backdrop{animation:none}}
</style>`);
let boite=null,onglets,tete,page,retour,etat=null,passe=[],tour=0;
const creer=()=>{
  if(boite)return;
  boite=document.createElement('dialog');boite.id='littre';boite.lang='fr';boite.tabIndex=-1;boite.setAttribute('aria-label','Dictionnaire');
  boite.innerHTML='<div class="littre-tete"><button type="button" class="littre-icone" aria-label="Entrée précédente" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 12H3M9.5 5.2Q7 10 2.6 12Q7 14 9.5 18.8"/></svg></button><div class="littre-onglets" role="group" aria-label="Dictionnaire"></div><button type="button" class="littre-icone" aria-label="Fermer"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 3.5l13 13M16.5 3.5l-13 13"/></svg></button></div><div class="littre-vedettes" role="group" aria-label="Entrées qui répondent à ce mot" hidden></div><div class="littre-page littre-texte"></div>';
  const[t,v,p]=boite.children;[retour,onglets]=t.children;tete=v;page=p;
  onglets.append(...Object.values(OUVRAGES).map(o=>{const b=document.createElement('button');b.type='button';b.textContent=o.nom;b.dataset.ouvrage=o.cle;b.addEventListener('click',()=>changer(o.cle));return b}));
  t.lastElementChild.addEventListener('click',fermer);
  retour.addEventListener('click',()=>{const e=passe.pop();if(e)poser(e)});
  boite.addEventListener('cancel',e=>{e.preventDefault();fermer()});
  boite.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fermer()}});
  // Rien de ce qui se passe dans la fenêtre ne doit atteindre la page dessous.
  boite.addEventListener('click',e=>{
    e.stopPropagation();
    if(e.target===boite){const r=boite.getBoundingClientRect();if((e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)&&performance.now()-ouverte>350)fermer();return}
    const a=e.target.closest('a[data-e]');if(a){e.preventDefault();suivre(a.dataset.e)}});
  boite.addEventListener('touchmove',e=>{if(e.cancelable&&(!page.contains(e.target)||page.scrollHeight<=page.clientHeight)&&!tete.contains(e.target))e.preventDefault()},{passive:false})};
let ouverte=0;
const montrer=()=>{boite.classList.remove('part');if(boite.open)return;(document.body||document.documentElement).append(boite);boite.showModal();boite.focus({preventScroll:true});ouverte=performance.now()};
const fermer=()=>{
  if(!boite?.open||boite.classList.contains('part'))return;
  tour++;boite.classList.add('part');
  setTimeout(()=>{if(boite.classList.contains('part')){boite.classList.remove('part');boite.close();etat=null;passe=[]}},calme.matches?0:170)};
const echapper=t=>t.replace(/[&<]/g,c=>c==='&'?'&amp;':'&lt;');
const libelle=e=>{let n=e[1].split(/[.,](?=\s|$)/).slice(0,2).join('.').trim();if(n.length>24)n=n.split(/[\s.]/)[0];n=n.slice(0,1).toLowerCase()+n.slice(1);
  return e[0].toLowerCase().split(/,| ou /)[0]+(e[4]==='s'?', suppl.':n?', '+n+(/\.$/.test(n)?'':'.'):'')};
self.dictionnaires={OUVRAGES,prefere,preferer,premierMot,libelle,cle,nu};
// etat : {ouvrage, essais, vues} ; vues[ouvrage] : {entrees, choix, haut} ou {absent}, ce que chaque dictionnaire répond à ce mot.
const poser=(e,v=e.vues[e.ouvrage])=>{
  etat=e;retour.hidden=!passe.length;
  for(const b of onglets.children){const c=b.dataset.ouvrage;b.setAttribute('aria-pressed',c===e.ouvrage);b.classList.toggle('sans',!!e.vues[c]?.absent)}
  tete.hidden=!(v.entrees?.length>1);
  if(!v.entrees)page.innerHTML=`<p class="littre-gram" style="margin:0">${v.absent}</p>`;
  else{
    tete.replaceChildren(...v.entrees.map((x,i)=>{const b=document.createElement('button');b.type='button';b.textContent=libelle(x);b.setAttribute('aria-pressed',i===v.choix);
      b.addEventListener('click',()=>{v.choix=i;v.haut=0;poser(e)});return b}));
    page.innerHTML=(e.repli?`<p class="littre-gram">${e.repli}</p>`:'')+OUVRAGES[e.ouvrage].composer(v.entrees[v.choix]);
    const b=tete.children[v.choix];if(b&&!tete.hidden)tete.scrollLeft=b.offsetLeft-tete.offsetLeft-30}
  page.scrollTop=v.haut||0};
const PANNE='Le dictionnaire n’a pas pu être chargé. Réessayez.';
const aller=async(faire,essais)=>{
  creer();const moi=++tour,deja=boite.open;
  const lent=setTimeout(()=>{if(moi===tour&&!deja){const o=prefere();poser({ouvrage:o,vues:{[o]:{absent:'Un instant…'}}});montrer()}},350);
  let e;try{e=await faire()}catch{const o=prefere();e={ouvrage:o,essais,vues:{[o]:{absent:PANNE}}}}
  clearTimeout(lent);if(moi!==tour)return;
  const v=etat?.vues[etat.ouvrage];if(deja&&v?.entrees){v.haut=page.scrollTop;passe.push(etat)}
  poser(e);montrer();if(e.essais)completer(e)};
// Ce qu'un dictionnaire répond : la première écriture qu'il connaît, « qu'aujourd'hui », puis « aujourd'hui »…
const mot=essais=>`« ${echapper(essais.at(-1).replace(/\u00ad/g,''))} »`;
const repondre=async(o,essais)=>{
  for(const m of essais){const l=await o.adresses(cle(m));if(l)return{entrees:await Promise.all(l.map(o.entree)),choix:0}}
  return{absent:`${mot(essais)} n’a pas d’entrée dans ${o.dans}.`}};
// L'autre dictionnaire est lu d'avance : son onglet pâlit si le mot n'y est pas, et s'ouvre sans attendre.
const completer=async e=>{
  for(const o of Object.values(OUVRAGES))if(!e.vues[o.cle])try{
    const v=await repondre(o,e.essais);e.vues[o.cle]??=v;
    if(etat===e)for(const b of onglets.children)b.classList.toggle('sans',!!e.vues[b.dataset.ouvrage]?.absent)}catch{}};
const changer=async c=>{
  const e=etat;if(!e||c===e.ouvrage)return;
  preferer(c);const moi=++tour,d=e.vues[e.ouvrage];if(!e.essais)return;if(d.entrees)d.haut=page.scrollTop;
  let v=e.vues[c];if(!v)try{v=e.vues[c]=await repondre(OUVRAGES[c],e.essais)}catch{v={absent:PANNE}}
  if(moi!==tour||etat!==e)return;
  // Le même mot, si l'on avait choisi une autre vedette que la première : porter, et non porte.
  if(d.entrees&&v.entrees){const m=premierMot(d.entrees[d.choix][0]);
    if(premierMot(v.entrees[v.choix][0])!==m){const i=v.entrees.findIndex(x=>premierMot(x[0])===m);if(i>=0){v.choix=i;v.haut=0}}}
  e.ouvrage=c;e.repli='';poser(e,v)};
const suivre=a=>aller(async()=>{const c=etat.ouvrage,x=await OUVRAGES[c].entree(a);return{ouvrage:c,essais:[premierMot(x[0])],vues:{[c]:{entrees:[x],choix:0}}}});
// Le mot s'ouvre dans le dernier dictionnaire choisi ; s'il n'y est pas et que l'autre le connaît, dans l'autre.
const chercher=essais=>aller(async()=>{
  const c=prefere(),vues={[c]:await repondre(OUVRAGES[c],essais)};
  if(vues[c].absent)for(const o of Object.values(OUVRAGES))if(o.cle!==c){
    try{vues[o.cle]=await repondre(o,essais)}catch{continue}
    if(vues[o.cle].entrees)return{ouvrage:o.cle,essais,vues,repli:`Ce mot n’est pas dans ${OUVRAGES[c].dans}.`}}
  if(Object.keys(vues).length===Object.keys(OUVRAGES).length)for(const v of Object.values(vues))v.absent=`${mot(essais)} n’a d’entrée ni dans le Littré, ni dans le dictionnaire de l’Académie.`;
  return{ouvrage:c,essais,vues}},essais);
// ---- Le geste ----
addEventListener('dblclick',e=>{
  if(e.button)return;const m=motA(e.clientX,e.clientY);if(!m)return;
  getSelection()?.removeAllRanges();chercher(m)});
// Au doigt, le second appui est retenu dès qu'il se pose : ni zoom, ni sélection, ni clic.
let premier=null,second=null,depart=null;
const loin=(a,b,d)=>Math.hypot(a.x-b.x,a.y-b.y)>d;
document.addEventListener('touchstart',e=>{
  const t=e.touches[0],ici={x:t.clientX,y:t.clientY,t:e.timeStamp};second=null;depart=e.touches.length===1?ici:null;
  if(!depart){premier=null;return}
  if(premier&&ici.t-premier.t<380&&!loin(ici,premier,28)){
    const m=motA(ici.x,ici.y);premier=null;
    if(m&&e.cancelable){e.preventDefault();second=m;depart=ici}}
  else premier=null},{passive:false,capture:true});
document.addEventListener('touchmove',e=>{const t=e.touches[0];if(depart&&loin({x:t.clientX,y:t.clientY},depart,12))depart=second=premier=null},{passive:true,capture:true});
document.addEventListener('touchcancel',()=>{depart=second=premier=null},{passive:true,capture:true});
document.addEventListener('touchend',e=>{
  if(second){const m=second;second=depart=null;if(e.cancelable)e.preventDefault();getSelection()?.removeAllRanges();chercher(m);return}
  premier=depart&&!e.touches.length&&e.timeStamp-depart.t<300?{...depart,t:e.timeStamp}:null;depart=null},{passive:false,capture:true});
}
