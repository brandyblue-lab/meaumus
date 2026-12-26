// Les réglages de lecture, communs à tous les modules : un petit bouton carré, un engrenage, qui s'étend, et se referme dès que l'on touche ailleurs.
// Ouvert, il montre de haut en bas le mode (clair, sombre, auto), la police, le texte justifié ou non, dans un lecteur le défilement automatique et sa vitesse, et la molette de taille.
// Les trois premiers sont appliqués par reglages.js, à charger avant.
// La page pose <div class="molette"></div> et multiplie la taille de son texte par var(--taille,1).
// Il reste en bas à droite de l'écran, où que l'on soit dans le texte.
// À sa gauche, un bouton de même taille ramène en haut ; il ne paraît qu'une fois la page défilée. Il est dans la molette : il en suit la place, le fond et l'affichage.
// Une page peut avoir une seconde molette, au réglage indépendant : data-cle (nom du réglage et de la variable, --taille par défaut),
// data-texte (les paragraphes) et data-defile (l'élément qui défile). Voir le lecteur de Which DR.
// Le défilement automatique paraît dans toute molette qui porte data-defile, ou data-lecteur si c'est la fenêtre qui défile. Enclenché, il ajoute un bouton pause à gauche de l'engrenage ;
// un appui sur le texte le suspend, le doigt qui fait défiler le reprend où l'on s'arrête, la fin du texte ou la fermeture du lecteur l'arrête.
// Le choix est gardé dans le navigateur : il vaut pour toutes les pages et pour les visites suivantes.
{
const MIN=.75,MAX=1.7,racine=document.documentElement;
const borner=v=>Math.min(MAX,Math.max(MIN,v));
// Un réglage encore jamais touché part de la taille générale.
const lire=cle=>{try{return borner(parseFloat(localStorage.getItem(cle)||localStorage.getItem('taille'))||1)}catch{return 1}};
const poser=(cle,taille)=>racine.style.setProperty('--'+cle,taille.toFixed(3));
poser('taille',lire('taille'));
document.head.insertAdjacentHTML('beforeend',`<style>
html{scroll-padding-bottom:96px;overflow-anchor:none}
main{padding-bottom:112px!important}.accueil main{padding-bottom:64px!important}
.molette.molette{position:fixed;z-index:1;right:calc(18px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));box-sizing:border-box;width:44px;height:44px;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:var(--bg);color:var(--soft);font-family:var(--garamond);text-align:center;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;animation:molette .6s ease .5s backwards;transition:width .45s cubic-bezier(.3,.9,.3,1),height .45s cubic-bezier(.3,.9,.3,1),border-color .3s,color .3s}
.molette.ouverte{z-index:56;width:246px;height:calc(44px + var(--volet,182px));cursor:default;touch-action:none;border-color:rgb(var(--trait)/.6)}
/* Fermé, le bouton porte un engrenage. Ouvert, ce sigle s'efface et la roue paraît, du petit a au grand A : le sens dans lequel elle agrandit. */
.molette .sigle{position:absolute;right:0;bottom:0;display:grid;place-items:center;width:42px;height:42px;pointer-events:none;transition:opacity .3s ease .15s}
.molette.ouverte .sigle{opacity:0;transition:opacity .12s ease}
.molette .roue{position:absolute;left:0;right:0;bottom:0;height:42px;display:flex;align-items:center;justify-content:center;border-radius:9px;outline:0;touch-action:manipulation}
.molette.ouverte .roue{cursor:ew-resize;touch-action:none;color:var(--ink)}
.molette .roue span{flex:none;line-height:42px;opacity:0;transition:opacity .12s ease}.molette.ouverte .roue span{opacity:1;transition:opacity .4s ease .12s}
.molette .roue span:first-child{position:relative;top:1.6px;font-size:17px}.molette .roue span:last-child{font-size:22px}
.molette i{flex:none;display:flex;justify-content:center;width:0;height:23px;align-items:center;overflow:hidden;opacity:0;transition:width .45s cubic-bezier(.3,.9,.3,1),opacity .2s ease}
.molette.ouverte i{width:176px;opacity:1;transition:width .45s cubic-bezier(.3,.9,.3,1),opacity .4s ease .12s}
.molette svg{flex:none;display:block;width:150px;height:19px;overflow:visible}
/* Ouverte, une accroche invisible déborde du cadre, sur les côtés et en bas : on peut rouler sans viser. */
.molette.ouverte .roue::after{content:'';position:absolute;inset:0 -18px -22px -40px;touch-action:none}
/* Le mode, la police et l'alignement, au-dessus de la roue : découverts par le cadre qui grandit. */
.molette .volet{position:absolute;inset:0 0 42px;overflow:hidden;visibility:hidden;opacity:0;transition:opacity .16s ease,visibility 0s .16s}
.molette.ouverte .volet{visibility:visible;opacity:1;transition:opacity .4s ease .12s}
.molette .volet>div{position:absolute;right:0;bottom:0;width:244px;height:var(--volet,182px);padding:7px 9px 0;box-sizing:border-box}
.molette .rang{position:relative;display:flex}
.molette .rang::before{content:'';position:absolute;top:0;bottom:0;left:0;width:calc(100%/var(--n));border-radius:7px;background:rgb(var(--trait)/.17);transform:translateX(calc(100%*var(--c)));transition:transform .38s cubic-bezier(.3,.9,.3,1)}
.molette.molette .rang button{position:relative;flex:1 1 0;min-width:0;min-height:0;height:36px;box-sizing:border-box;box-shadow:none;transform:none;letter-spacing:normal;margin:0;padding:0;border:0;border-radius:7px;background:none;color:var(--soft);font:italic 17px/34px var(--garamond);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .3s}
.molette.molette .rang button[aria-pressed=true]{color:var(--ink)}
.molette :is(.polices,.alignement,.defilement){margin-top:15px}
.molette :is(.polices,.alignement,.defilement)::after{content:'';position:absolute;left:2px;right:2px;top:-8px;height:1px;background:rgb(var(--trait)/.2)}
.molette.molette .rang.polices button{height:42px;font-style:normal;font-size:23px;line-height:42px}
.molette .nom{margin:0;height:24px;font:italic 16px/24px var(--garamond);color:var(--soft)}
.molette .volet>div::after{content:'';position:absolute;left:11px;right:11px;bottom:0;height:1px;background:rgb(var(--trait)/.2)}
.molette button:focus{outline:0}.molette button:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
/* Le défilement automatique : ce qui l'enclenche, puis sa vitesse. */
.molette:is([data-defile],[data-lecteur]){--volet:233px}
.molette .defilement::before{width:128px;transform:none;opacity:0;transition:opacity .3s}
.molette.enclenchee .defilement::before{opacity:1}
.molette.molette .defilement button{flex:none;width:32px;font-style:normal;font-size:21px}
.molette.molette .defilement .auto{display:flex;align-items:center;justify-content:center;gap:8px;width:128px;margin-right:auto;font-style:italic;font-size:17px}
.molette .defilement output{width:26px;line-height:35px;font-size:18px;color:var(--ink)}
.molette .defilement button:disabled{opacity:.3;cursor:default}
.molette .auto svg,.molette .marche svg{width:15px;height:15px;fill:currentColor}
.molette .sigle svg,.molette .remonter svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.molette .sigle svg{width:25px;height:25px;stroke-width:1.25}
/* À gauche de l'engrenage : la pause, quand le défilement est enclenché, puis le bouton qui ramène en haut. */
.molette.molette.enclenchee .remonter{right:calc(100% + 65px)}
.molette.molette :is(.remonter,.marche){position:absolute;right:calc(100% + 11px);bottom:-1px;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;min-width:0;min-height:0;margin:0;padding:0;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:inherit;box-shadow:none;color:var(--soft);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .25s ease,transform .25s ease,visibility 0s .25s,color .3s,border-color .3s}
:is(.molette.defilee:not(.ouverte) .remonter,.molette.enclenchee:not(.ouverte) .marche){opacity:1;visibility:visible;transform:none;transition:opacity .4s ease,transform .4s ease,color .3s,border-color .3s}
/* Ouverte, une vitre invisible couvre la page : la toucher referme le cadre, sans rien déclencher dessous. */
.molette-vitre{position:fixed;inset:0;z-index:55;cursor:default;-webkit-tap-highlight-color:transparent}
@media(hover:hover){.molette:hover:not(:has(.remonter:hover,.marche:hover)),.molette.molette :is(.remonter,.marche):hover{color:var(--ink);border-color:rgb(var(--trait)/.7)}.molette.molette .rang button:hover{background:none;color:var(--ink)}}
.molette.au-clavier .roue{outline:2px solid var(--ink);outline-offset:2px}
/* Changement de mode, de police ou d'alignement : toute la page passe d'un état à l'autre en un seul fondu. */
.reglage *{view-transition-name:none!important}
.reglage::view-transition-old(root){animation:none}
.reglage::view-transition-new(root){animation:molette .34s ease both}
.accueil .molette{display:none}
@keyframes molette{from{opacity:0}}
@media(prefers-reduced-motion:reduce){.molette.molette,.molette i,.molette.ouverte i,.molette span,.molette .volet,.molette .rang::before,.molette.molette :is(.remonter,.marche){animation:none;transition:none}}
</style>`);
const ENGRENAGE='<svg viewBox="0 0 24 24"><path d="M10.16 5.35L9.99 2.10L14.01 2.10L13.84 5.35A6.9 6.9 0 0 1 15.40 6.00L17.58 3.58L20.42 6.42L18.00 8.60A6.9 6.9 0 0 1 18.65 10.16L21.90 9.99L21.90 14.01L18.65 13.84A6.9 6.9 0 0 1 18.00 15.40L20.42 17.58L17.58 20.42L15.40 18.00A6.9 6.9 0 0 1 13.84 18.65L14.01 21.90L9.99 21.90L10.16 18.65A6.9 6.9 0 0 1 8.60 18.00L6.42 20.42L3.58 17.58L6.00 15.40A6.9 6.9 0 0 1 5.35 13.84L2.10 14.01L2.10 9.99L5.35 10.16A6.9 6.9 0 0 1 6.00 8.60L3.58 6.42L6.42 3.58L8.60 6.00A6.9 6.9 0 0 1 10.16 5.35zM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0z"/></svg>',LIRE='M4 2.2L14 8L4 13.8z',PAUSE='M3.6 2.4h3v11.2h-3zM9.4 2.4h3v11.2h-3z',ARRET='M3.4 3.4h9.2v9.2H3.4z';
const signe=d=>`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
// Le défilement automatique d'un lecteur. La vitesse, de 1 à 10, est un nombre de signes lus par seconde : le pas suit la taille du texte et la longueur des lignes.
const defiler=(m,zone)=>{
  const page=zone||document.scrollingElement,$=c=>m.querySelector(c),auto=$('.auto'),marche=$('.marche'),dpr=devicePixelRatio||1;
  let vitesse=4;try{vitesse=Math.min(10,Math.max(1,parseInt(localStorage.getItem('defilement'))||4))}catch{}
  let etat='arret',image=0,avant=0,place=0,lue=0,reste=0,attente=0,doigt=false,pas=0,mesure=0,veille=null,enfants=[];
  const mesurer=()=>{
    const p=[...document.querySelectorAll(m.dataset.texte||'#texte p')].find(e=>e.clientWidth)||page,c=getComputedStyle(p),corps=parseFloat(c.fontSize)||19;
    pas=23*1.25**(vitesse-4)*(parseFloat(c.lineHeight)||corps*1.5)/Math.max(12,p.clientWidth/(corps*.42))};
  // Sans toucher l'écran, le téléphone se mettrait en veille au milieu de la lecture.
  const veiller=async oui=>{
    if(!oui){veille?.release().catch(()=>{});veille=null;return}
    try{const v=await navigator.wakeLock?.request('screen');if(etat==='marche')veille=v;else v?.release()}catch{}};
  // Safari ne défile que par pixels entiers, ce qui saccade à cette lenteur : le reste est donné au texte par une translation.
  const decaler=y=>{for(const e of enfants)e.style.transform=y?`translateY(${-y}px)`:''};
  const poserEn=y=>{
    const voulu=Math.round(y*dpr)/dpr;if(Math.abs(voulu-lue-reste)<.01)return;
    page.scrollTop=voulu;lue=page.scrollTop;reste=enfants.length?voulu-lue:0;decaler(reste)};
  const pasSuivant=t=>{
    if(etat!=='marche')return;
    image=requestAnimationFrame(pasSuivant);
    const dt=Math.min(100,t-avant);avant=t;
    if(!m.getClientRects().length){changer('arret');return} // lecteur fermé, ou retour à sa table
    if(m.closest('.anime')||doigt){place=lue=page.scrollTop;attente=t+700;return}
    if(Math.abs(page.scrollTop-lue)>1.5){place=lue=page.scrollTop;reste=0;decaler(0);attente=t+700;return} // on a fait défiler, ou changé de texte : reprise de là
    if(t<attente)return;
    if(t-mesure>500){mesure=t;mesurer()}
    place+=pas*dt/1000;
    const fin=page.scrollHeight-page.clientHeight;
    if(place>=fin-.5){poserEn(fin);changer('arret');return}
    poserEn(place)};
  const changer=e=>{
    const marchait=etat==='marche';etat=e;
    m.classList.toggle('enclenchee',e!=='arret');auto.setAttribute('aria-pressed',e!=='arret');
    auto.querySelector('path').setAttribute('d',e==='arret'?LIRE:ARRET);
    if(e!=='arret'){marche.innerHTML=signe(e==='marche'?PAUSE:LIRE);marche.ariaLabel=e==='marche'?'Suspendre le défilement':'Reprendre le défilement'}
    if(e==='marche'&&!marchait){
      place=lue=page.scrollTop;reste=0;mesure=attente=0;avant=performance.now();doigt=false;
      // Une position d'un demi-pixel est-elle gardée ?
      const y=place>=1?place-.5:.5;page.scrollTop=y;const entier=Math.abs(page.scrollTop-y)>.2;page.scrollTop=place;lue=page.scrollTop;
      enfants=zone&&entier?[...zone.children]:[];for(const x of enfants)x.style.willChange='transform';
      image=requestAnimationFrame(pasSuivant);veiller(true)}
    if(marchait&&e!=='marche'){
      cancelAnimationFrame(image);for(const x of enfants)x.style.transform=x.style.willChange='';enfants=[];reste=0;veiller(false)}};
  const regler=v=>{
    vitesse=Math.min(10,Math.max(1,v));mesure=0;$('output').textContent=vitesse;$('.moins').disabled=vitesse===1;$('.plus').disabled=vitesse===10;
    try{localStorage.setItem('defilement',vitesse)}catch{}};
  regler(vitesse);changer('arret');
  auto.addEventListener('click',()=>changer(etat==='arret'?'marche':'arret'));
  $('.moins').addEventListener('click',()=>regler(vitesse-1));$('.plus').addEventListener('click',()=>regler(vitesse+1));
  marche.addEventListener('click',e=>{e.stopPropagation();changer(etat==='marche'?'pause':'marche')});
  const surface=zone||document;
  surface.addEventListener('click',e=>{if(etat==='marche'&&!e.target.closest('a,button,.molette,.molette-vitre'))changer('pause')});
  surface.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.target.closest('.molette,.molette-vitre'))doigt=true});
  surface.addEventListener('touchstart',e=>{if(!e.target.closest('.molette,.molette-vitre'))doigt=true},{passive:true});
  for(const t of ['pointerup','touchend','touchcancel'])addEventListener(t,()=>{doigt=false;if(etat==='marche'&&!getSelection().isCollapsed)changer('pause')});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&etat==='marche')veiller(true)});
  m.closest('dialog')?.addEventListener('close',()=>changer('arret'));
  addEventListener('pagehide',()=>changer('arret'))};
const monter=m=>{
  const cle=m.dataset.cle||'taille',defile=m.dataset.defile&&document.querySelector(m.dataset.defile);
  const lecteur=!!defile||'lecteur' in m.dataset;
  let taille=lire(cle);poser(cle,taille);
  const NOMS={clair:'clair',sombre:'sombre',auto:'auto',garamond:'Garamond Pléiade',didot:'Didot',baskerville:'Baskerville',cardo:'Cardo',fell:'Fell',justifie:'justifié',gauche:'non justifié'};
  const rang=(cle,classe,titre,liste,dedans)=>`<div class="rang ${classe}" role="group" aria-label="${titre}" style="--n:${liste.length}">${liste.map(v=>`<button type="button" data-cle="${cle}" value="${v}" ${dedans(v)}</button>`).join('')}</div>`;
  m.innerHTML='<div class="volet"><div>'+rang('mode','modes','Mode',['clair','sombre','auto'],v=>'>'+NOMS[v])+
    rang('police','polices','Police',reglages.CHOIX.police,v=>`aria-label="${NOMS[v]}" ><span style="font-family:var(--${v});line-height:0">Aa</span>`)+'<p class="nom" aria-hidden="true"></p>'+
    rang('aligne','alignement','Texte',reglages.CHOIX.aligne,v=>'>'+NOMS[v])+
    (lecteur?'<div class="rang defilement" role="group" aria-label="Défilement automatique"><button type="button" class="auto" aria-label="Défilement automatique">'+signe(LIRE)+'défilement</button><button type="button" class="moins" aria-label="Moins vite">−</button><output aria-label="Vitesse"></output><button type="button" class="plus" aria-label="Plus vite">+</button></div>':'')+'</div></div>'+
    '<span class="sigle" aria-hidden="true">'+ENGRENAGE+'</span><div class="roue"><span aria-hidden="true">a</span><i aria-hidden="true"><svg><path fill="none" stroke="currentColor" stroke-width="1"/><path fill="#0d0c0a"/></svg></i><span aria-hidden="true">A</span></div>'+
    '<button type="button" class="remonter" aria-label="Revenir en haut de la page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5V3M5.2 9.5Q10 7 12 2.6Q14 7 18.8 9.5"/></svg></button>'+(lecteur?'<button type="button" class="marche"></button>':'');
  const roue=m.querySelector('.roue');
  const vitre=document.createElement('div');vitre.className='molette-vitre';vitre.hidden=true;m.before(vitre);
  const ouverte=()=>m.classList.contains('ouverte');
  // Fermée, c'est un bouton ; ouverte, un curseur.
  const decrire=()=>{
    const o=ouverte(),mettre=(a,v)=>v===null?roue.removeAttribute(a):roue.setAttribute(a,v);
    mettre('tabindex',0);mettre('role',o?'slider':'button');mettre('aria-label',o?'Taille du texte':'Réglages de lecture');mettre('aria-expanded',o?null:'false');
    mettre('aria-valuemin',o?MIN*100:null);mettre('aria-valuemax',o?MAX*100:null);
    mettre('aria-valuenow',o?Math.round(taille*100):null);mettre('aria-valuetext',o?Math.round(taille*100)+' %':null)};
  const basculer=o=>{m.classList.toggle('ouverte',o);vitre.hidden=!o;prise=null;decrire()};
  // Le mode, la police et l'alignement : un appui choisit, le fond glisse sous le choix.
  const cocher=()=>{
    for(const g of m.querySelectorAll('.rang:not(.defilement)'))[...g.children].forEach((b,i)=>{
      const oui=reglages.etat[b.dataset.cle]===b.value;b.setAttribute('aria-pressed',oui);if(oui)g.style.setProperty('--c',i)});
    m.querySelector('.nom').textContent=NOMS[reglages.etat.police]};
  m.querySelector('.volet').addEventListener('click',e=>{
    const b=e.target.closest('button[data-cle]');if(!b||!ouverte())return;
    reglages.choisir(b.dataset.cle,b.value,tenirLigne);cocher()});
  addEventListener('reglages',cocher);cocher();
  // En haut : le bouton paraît après un quart d'écran, et ramène en douceur au début de ce qui défile.
  const zone=defile||window,suivre=()=>m.classList.toggle('defilee',(defile?defile.scrollTop:scrollY)>innerHeight/4);
  zone.addEventListener('scroll',suivre,{passive:true});suivre();
  m.querySelector('.remonter').addEventListener('click',e=>{
    e.stopPropagation();zone.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
  const svg=m.querySelector('i svg'),[bord,crans]=svg.children,PAR_PX=.0042; // variation relative par pixel parcouru
  // Une roue crantée vue par la tranche : les crans se resserrent et s'amincissent vers les bords.
  const dessiner=()=>{
    const L=svg.clientWidth||150,H=19,R=L/2,pas=Math.PI/15;
    const angle=Math.log(taille)/PAR_PX/R;let d='';
    for(let k=Math.ceil((-1.45-angle)/pas);k*pas+angle<1.45;k++){
      const t=k*pas+angle,x=R+R*Math.sin(t),e=.3+1*Math.cos(t),h=2.2+2*(1-Math.cos(t));
      d+=`M${(x-e/2).toFixed(2)} ${h.toFixed(2)}h${e.toFixed(2)}V${(H-h).toFixed(2)}h${(-e).toFixed(2)}z`}
    svg.setAttribute('viewBox',`0 0 ${L} ${H}`);
    bord.setAttribute('d',`M0 3.2Q${R} -2.4 ${L} 3.2V${H-3.2}Q${R} ${H+2.4} 0 ${H-3.2}Z`);crans.setAttribute('d',d);decrire()};
  // Au milieu d'un long texte, la ligne que l'on lit reste à sa hauteur pendant que la taille, la police ou l'alignement change.
  const tenirLigne=changer=>{
    const y=innerHeight*.4,p=(defile?defile.scrollTop:scrollY)>0&&[...document.querySelectorAll(m.dataset.texte||'#texte p')].find(e=>e.getBoundingClientRect().bottom>y);
    const r=p&&p.getBoundingClientRect(),part=p&&(y-r.top)/r.height;
    changer();
    if(p){const n=p.getBoundingClientRect();(defile||window).scrollBy({top:n.top+part*n.height-y,behavior:'instant'})}};
  const regler=v=>tenirLigne(()=>{taille=borner(v);poser(cle,taille);dessiner()});
  const garder=()=>{try{localStorage.setItem(cle,taille.toFixed(3))}catch{}};
  // Au doigt ou à la souris : on fait rouler ; un simple appui sur a ou A avance d'un cran.
  let prise=null;
  roue.addEventListener('pointerdown',e=>{
    m.classList.remove('au-clavier');
    if(!ouverte()||prise||e.button)return;
    roue.setPointerCapture(e.pointerId);prise={id:e.pointerId,x:e.clientX,depart:e.clientX,roule:false}});
  roue.addEventListener('pointermove',e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule){if(Math.abs(e.clientX-prise.depart)<4)return;prise.roule=true;prise.x=e.clientX;return}
    regler(taille*Math.exp((e.clientX-prise.x)*PAR_PX));prise.x=e.clientX});
  const lacher=e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule&&e.type==='pointerup'){
      const r=roue.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;
      if(p<0||p>1||e.clientY<r.top||e.clientY>r.bottom){ouvre=performance.now();basculer(false);garder();return} // appui dans l'accroche, à côté du cadre
      if(p<.2)regler(taille/1.06);else if(p>.8)regler(taille*1.06)}
    prise=null;garder()};
  if(lecteur)defiler(m,defile);
  let ouvre=0; // l'appui qui ouvre ne règle rien
  m.addEventListener('click',()=>{if(!ouverte()&&performance.now()-ouvre>300){ouvre=performance.now();basculer(true)}});
  vitre.addEventListener('click',()=>{ouvre=performance.now();basculer(false)});
  roue.addEventListener('pointerup',lacher);roue.addEventListener('pointercancel',lacher);
  // Ni défilement, ni sélection, ni loupe quand le doigt se pose sur l'accroche.
  for(const t of ['touchstart','touchmove'])roue.addEventListener(t,e=>{if(ouverte()&&e.cancelable)e.preventDefault()},{passive:false});
  m.addEventListener('touchmove',e=>{if(ouverte()&&e.cancelable)e.preventDefault()},{passive:false});
  roue.addEventListener('contextmenu',e=>e.preventDefault());
  roue.addEventListener('wheel',e=>{if(!ouverte())return;e.preventDefault();regler(taille*Math.exp(-(e.deltaY||e.deltaX)*.0012));garder()},{passive:false});
  m.addEventListener('keydown',e=>{if(e.key==='Escape'&&ouverte()){e.preventDefault();e.stopPropagation();basculer(false);roue.focus()}});
  roue.addEventListener('keydown',e=>{
    if(!ouverte()){if(e.key==='Enter'||e.key===' '){e.preventDefault();basculer(true)}return}
    if(e.key==='Enter'){e.preventDefault();basculer(false);return}
    const f={ArrowRight:1.06,ArrowUp:1.06,ArrowLeft:1/1.06,ArrowDown:1/1.06,PageUp:1.2,PageDown:1/1.2}[e.key];
    if(f)regler(taille*f);else if(e.key==='Home')regler(MIN);else if(e.key==='End')regler(MAX);else return;
    e.preventDefault();garder()});
  roue.addEventListener('keyup',e=>{if(e.key==='Tab')m.classList.add('au-clavier')});
  roue.addEventListener('blur',()=>m.classList.remove('au-clavier'));
  m.addEventListener('focusout',e=>{if(e.relatedTarget&&!m.contains(e.relatedTarget)&&ouverte())basculer(false)}); // sortie au clavier
  new ResizeObserver(dessiner).observe(svg);dessiner();
  // Retour sur une page gardée en mémoire, ou réglage fait dans un autre onglet.
  const relire=()=>{taille=lire(cle);poser(cle,taille);dessiner()};
  addEventListener('pageshow',e=>{if(e.persisted){relire();basculer(false)}});addEventListener('storage',e=>{if(e.key===cle)relire()});
  m.closest('dialog')?.addEventListener('close',()=>basculer(false))};
addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.molette').forEach(monter));
}
