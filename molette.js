// Les réglages de lecture, communs à tous les modules : un petit bouton carré, un engrenage, qui s'étend, et se referme dès que l'on touche ailleurs.
// Ouvert, il montre de haut en bas le mode (clair, sombre, auto), la couleur du fond, la police, le texte justifié ou non, dans un lecteur le défilement automatique et sa vitesse, et la molette de taille.
// Les trois premiers sont appliqués par reglages.js, à charger avant.
// La page pose <div class="molette"></div> et multiplie la taille de son texte par var(--taille,1).
// Il reste en bas à droite de l'écran, où que l'on soit dans le texte.
// À sa gauche, un bouton de même taille ramène en haut ; il ne paraît qu'une fois la page défilée. Il est dans la molette : il en suit la place, le fond et l'affichage.
// Une page peut avoir une seconde molette, au réglage indépendant : data-cle (nom du réglage et de la variable, --taille par défaut),
// data-texte (les paragraphes) et data-defile (l'élément qui défile). Voir le lecteur de Which DR.
// Le défilement automatique paraît dans toute molette qui porte data-defile, ou data-lecteur si c'est la fenêtre qui défile. Enclenché, il ajoute un bouton pause à gauche de l'engrenage ;
// un clic sur le texte (à la souris) ou un double toucher le suspend, le doigt qui fait défiler le reprend où l'on s'arrête, la fin du texte ou la fermeture du lecteur l'arrête.
// Une telle molette porte aussi l'espacement des lignes et des lettres, l'alinéa (posés sur #chapitre ou #livre, voir ESPACES) et le mode focus (focaliser).
// Un lecteur se lit en continu ou par page (paginer) ; par page, pas de défilement automatique.
// Dans un lecteur, un toucher bref retire tous les boutons et l'en-tête, un autre les ramène (epurer).
// Le choix est gardé dans le navigateur : il vaut pour toutes les pages et pour les visites suivantes.
{
const MIN=.75,MAX=1.7,racine=document.documentElement;
const borner=v=>Math.min(MAX,Math.max(MIN,v));
// Un réglage encore jamais touché part de la taille générale.
const lire=cle=>{try{return borner(parseFloat(localStorage.getItem(cle)||localStorage.getItem('taille'))||1)}catch{return 1}};
const poser=(cle,taille)=>racine.style.setProperty('--'+cle,taille.toFixed(3));
poser('taille',lire('taille'));
document.head.insertAdjacentHTML('beforeend',`<style>
/* L'espacement choisi, dans les lecteurs. L'alinéa ne vaut que pour la prose, ni pour les vers ni pour les dictionnaires. */
dialog :is(#chapitre,#livre){line-height:calc(1.55*var(--interligne,1));letter-spacing:var(--lettres,normal)}
dialog #chapitre.littre-texte *{letter-spacing:inherit}
dialog #chapitre:not(.littre-texte) p:not(.vers,.etoile,.qui,.argument){text-indent:var(--alinea,0)}
html{scroll-padding-bottom:96px;overflow-anchor:none}
main{padding-bottom:112px!important}.accueil main{padding-bottom:64px!important}
.molette.molette{position:fixed;z-index:1;right:calc(18px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));box-sizing:border-box;width:44px;height:44px;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:var(--bg);color:var(--soft);font-family:var(--garamond);text-align:center;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;animation:molette .6s ease .5s backwards;transition:width .45s cubic-bezier(.3,.9,.3,1),height .45s cubic-bezier(.3,.9,.3,1),border-color .3s,color .3s}
.molette.ouverte{z-index:56;width:246px;height:min(44px + var(--volet,222px),100vh - 44px);height:min(44px + var(--volet,222px),100dvh - 44px);cursor:default;touch-action:none;border-color:rgb(var(--trait)/.6)}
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
.molette .volet{position:absolute;inset:0 0 42px;display:flex;flex-direction:column-reverse;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y;visibility:hidden;opacity:0;transition:opacity .16s ease,visibility 0s .16s}
.molette.ouverte .volet{visibility:visible;opacity:1;transition:opacity .4s ease .12s}
.molette .volet>div{position:relative;flex:none;align-self:flex-end;width:244px;height:var(--volet,222px);padding:7px 9px 0;box-sizing:border-box}
.molette .rang{position:relative;display:flex}
.molette .rang::before{content:'';position:absolute;top:0;bottom:0;left:0;width:calc(100%/var(--n));border-radius:7px;background:rgb(var(--trait)/.17);transform:translateX(calc(100%*var(--c)));transition:transform .38s cubic-bezier(.3,.9,.3,1)}
.molette.molette .rang button{position:relative;flex:1 1 0;min-width:0;min-height:0;height:36px;box-sizing:border-box;box-shadow:none;transform:none;letter-spacing:normal;margin:0;padding:0;border:0;border-radius:7px;background:none;color:var(--soft);font:italic 17px/34px var(--garamond);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .3s}
.molette.molette .rang button[aria-pressed=true]{color:var(--ink)}
.molette :is(.polices,.alignement,.facon,.defilement,.ecarts,.foyer){margin-top:15px}
.molette :is(.polices,.alignement,.facon,.defilement,.ecarts,.foyer)::after{content:'';position:absolute;left:2px;right:2px;top:-8px;height:1px;background:rgb(var(--trait)/.2)}
.molette.molette .rang.polices button{height:42px;font-style:normal;font-size:23px;line-height:42px}
.molette .nom{margin:0;height:24px;font:italic 16px/24px var(--garamond);color:var(--soft)}
.molette .volet>div::after{content:'';position:absolute;left:11px;right:11px;bottom:0;height:1px;background:rgb(var(--trait)/.2)}
.molette button:focus{outline:0}.molette button:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
/* La couleur du fond : une petite roue entre ses deux teintes extrêmes. */
.molette .teintes{height:36px;margin-top:4px;align-items:center;justify-content:center;gap:9px;border-radius:7px;color:var(--ink);cursor:ew-resize;touch-action:none;outline:0}
.molette .teintes::before{display:none}
.molette .teintes b{flex:none;box-sizing:border-box;width:20px;height:20px;border:1px solid rgb(var(--trait)/.55);border-radius:50%}
.molette .teintes:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
/* Le défilement automatique : ce qui l'enclenche, puis sa vitesse. */
.molette:is([data-defile],[data-lecteur]){--volet:441px}
dialog .molette[data-defile]{--volet:492px}
/* Par page : le doigt ne fait plus défiler, il tourne. Le blanc du bas laisse la dernière page commencer où il faut. */
.par-page.lit,.par-page.lit :is(.feuille,#page){touch-action:pinch-zoom}
.par-page.lit #page{overflow:hidden}
.par-page.lit #page::after{content:'';display:block;height:100vh;height:100dvh}
.par-page .molette .defilement{opacity:.35;pointer-events:none}
/* L'espacement des lignes, des lettres, et l'alinéa. */
.molette .ecarts{position:relative}.molette .ecarts .rang{height:34px}.molette .ecarts .rang::before{display:none}
.molette .ecarts span{margin:0 auto 0 12px;font:italic 17px/33px var(--garamond)}
.molette :is(.ecarts,.defilement) output{width:34px;line-height:35px;font-size:18px;color:var(--ink)}
.molette.molette .ecarts button{flex:none;width:32px;height:34px;font-style:normal;font-size:21px;line-height:33px}
.molette.molette .foyer button{font-size:16px}
.molette .ecarts .sans-objet{opacity:.35}
.molette .defilement::before{width:120px;transform:none;opacity:0;transition:opacity .3s}
.molette.enclenchee .defilement::before{opacity:1}
.molette.molette .defilement button{flex:none;width:32px;font-style:normal;font-size:21px}
.molette.molette .defilement .auto{display:flex;align-items:center;justify-content:center;gap:8px;width:120px;margin-right:auto;font-style:italic;font-size:17px}
.molette :is(.ecarts,.defilement) button:disabled{opacity:.3;cursor:default}
.molette .auto svg,.molette .marche svg{width:15px;height:15px;fill:currentColor}
.molette .sigle svg,.molette .remonter svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.molette .sigle svg{width:25px;height:25px;stroke-width:1.25}
/* À gauche de l'engrenage : la pause, quand le défilement est enclenché, puis le bouton qui ramène en haut. */
.molette.molette.enclenchee .remonter{right:calc(100% + 65px)}
.molette.molette :is(.remonter,.marche){position:absolute;right:calc(100% + 11px);bottom:-1px;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;min-width:0;min-height:0;margin:0;padding:0;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:inherit;box-shadow:none;color:var(--soft);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .25s ease,transform .25s ease,visibility 0s .25s,color .3s,border-color .3s}
:is(.molette.defilee:not(.ouverte) .remonter,.molette.enclenchee:not(.ouverte) .marche){opacity:1;visibility:visible;transform:none;transition:opacity .4s ease,transform .4s ease,color .3s,border-color .3s}
/* Le mode focus : deux voiles, au-dessus et au-dessous des lignes que l'on lit. */
.voile{position:fixed;z-index:1;left:0;right:0;top:0;height:100%;pointer-events:none;opacity:0;transition:opacity .4s ease;--voile:rgb(38 30 20/.45);background:linear-gradient(to top,transparent,var(--voile) 12px)}
.voile+.voile{background:linear-gradient(to bottom,transparent,var(--voile) 12px)}
[data-nuit] .voile{--voile:rgb(8 6 4/.68)}
.voile.la{opacity:1;will-change:transform}
.anime .voile{opacity:0;transition:none}
/* Le flou progressif du haut et du bas, en mode focus ou sans boutons. Le texte s'arrête au bas de l'en-tête, même retiré.
   L'opacité est donnée à chaque couche, jamais à leur cadre : sinon elles ne floutent plus ce qu'il y a dessous. */
.brume{position:absolute;z-index:1;left:0;right:0;pointer-events:none;--sens:to top}
.brume.haut-de-page{top:0}.brume.bas-de-page{bottom:0;--sens:to bottom}
.brume>*{position:absolute;inset:0;opacity:0;transition:opacity .4s ease}
.brume.haut-de-page>*{top:auto;height:var(--f)}
.brume.haut-de-page>u{top:0;bottom:var(--f);height:auto;background:var(--bg);transition:none} /* derrière l'en-tête, dès qu'il part : le texte ne transparaît jamais sous lui */
.lit:not(.anime) .brume>u{opacity:1}
.brume>b{background:linear-gradient(var(--sens),transparent,var(--bg) 92%)}
.brume.haut-de-page>b{top:0;height:auto;background:linear-gradient(var(--sens),transparent,var(--bg) var(--f))}
.brume>i{-webkit-backdrop-filter:blur(var(--flou));backdrop-filter:blur(var(--flou));-webkit-mask-image:linear-gradient(var(--sens),transparent var(--a),#000 var(--b));mask-image:linear-gradient(var(--sens),transparent var(--a),#000 var(--b))}
.brume>i:nth-child(1){--flou:1px;--a:0%;--b:22%}.brume>i:nth-child(2){--flou:2.5px;--a:18%;--b:50%}.brume>i:nth-child(3){--flou:6px;--a:45%;--b:85%}
.lit:is(.nu,.a-foyer):not(.anime) .brume>:not(u){opacity:var(--o,0)}
.anime .brume>*{transition:none}
/* La progression dans le chapitre : le trait de l'en-tête s'épaissit de gauche à droite. Il est dans l'en-tête, et s'en va avec lui ; si l'en-tête reste (lignes claires), il s'efface seul. */
.avancee{position:absolute;left:0;right:0;bottom:-2px;height:2.5px;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .4s ease}
.avancee>i{display:block;height:100%;border-radius:0 2px 2px 0;background:rgb(var(--trait)/.7);transform:translateX(calc((var(--part,0) - 1)*100%))}
.par-page .avancee>i{transition:transform .35s ease}
.lit:not(.a-foyer) .avancee.utile{opacity:1}
/* La lecture sans boutons : l'en-tête glisse vers le haut, les boutons vers le bas. Le texte occupe alors tout l'écran, sans bouger d'une ligne (voir epurer). */
.epurable header{position:relative;z-index:1;background:var(--bg);transition:transform .5s cubic-bezier(.3,.8,.3,1),opacity .4s ease,visibility 0s}
.epurable.nu header{transform:translateY(-100%);opacity:0;visibility:hidden;transition:transform .5s cubic-bezier(.5,0,.6,1),opacity .4s ease .05s,visibility 0s .5s}
.epurable .de-lecture{transition:translate .5s cubic-bezier(.3,.8,.3,1),opacity .4s ease,visibility 0s,border-color .3s}
.epurable .molette.molette{transition:width .45s cubic-bezier(.3,.9,.3,1),height .45s cubic-bezier(.3,.9,.3,1),border-color .3s,color .3s,translate .5s cubic-bezier(.3,.8,.3,1),opacity .4s ease,visibility 0s}
.epurable.nu :is(.molette.molette,.de-lecture){translate:0 22px;opacity:0;visibility:hidden;pointer-events:none;transition:translate .5s cubic-bezier(.5,0,.6,1),opacity .35s ease,visibility 0s .5s}
.epurable.nu .molette :is(.remonter,.marche){visibility:hidden;transition:visibility 0s .5s}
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
@media(prefers-reduced-motion:reduce){.molette.molette,.molette i,.molette.ouverte i,.molette span,.molette .volet,.molette .rang::before,.molette.molette :is(.remonter,.marche),.epurable header,.epurable .de-lecture,.epurable .molette.molette,.epurable.nu :is(header,.molette.molette,.de-lecture){animation:none;transition:none}}
</style>`);
const ENGRENAGE='<svg viewBox="0 0 24 24"><path d="M10.16 5.35L9.99 2.10L14.01 2.10L13.84 5.35A6.9 6.9 0 0 1 15.40 6.00L17.58 3.58L20.42 6.42L18.00 8.60A6.9 6.9 0 0 1 18.65 10.16L21.90 9.99L21.90 14.01L18.65 13.84A6.9 6.9 0 0 1 18.00 15.40L20.42 17.58L17.58 20.42L15.40 18.00A6.9 6.9 0 0 1 13.84 18.65L14.01 21.90L9.99 21.90L10.16 18.65A6.9 6.9 0 0 1 8.60 18.00L6.42 20.42L3.58 17.58L6.00 15.40A6.9 6.9 0 0 1 5.35 13.84L2.10 14.01L2.10 9.99L5.35 10.16A6.9 6.9 0 0 1 6.00 8.60L3.58 6.42L6.42 3.58L8.60 6.00A6.9 6.9 0 0 1 10.16 5.35zM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0z"/></svg>',LIRE='M4 2.2L14 8L4 13.8z',PAUSE='M3.6 2.4h3v11.2h-3zM9.4 2.4h3v11.2h-3z',ARRET='M3.4 3.4h9.2v9.2H3.4z';
const signe=d=>`<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
// Une roue crantée vue par la tranche, tournée de tant de pixels : les crans se resserrent et s'amincissent vers les bords.
const ROUE='<svg aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1"/><path fill="#0d0c0a"/></svg>';
const cranter=(svg,tour)=>{
  const [bord,crans]=svg.children,L=svg.clientWidth||150,H=19,R=L/2,pas=Math.PI/15,angle=tour/R;let d='';
  for(let k=Math.ceil((-1.45-angle)/pas);k*pas+angle<1.45;k++){
    const t=k*pas+angle,x=R+R*Math.sin(t),e=.3+1*Math.cos(t),h=2.2+2*(1-Math.cos(t));
    d+=`M${(x-e/2).toFixed(2)} ${h.toFixed(2)}h${e.toFixed(2)}V${(H-h).toFixed(2)}h${(-e).toFixed(2)}z`}
  svg.setAttribute('viewBox',`0 0 ${L} ${H}`);
  bord.setAttribute('d',`M0 3.2Q${R} -2.4 ${L} 3.2V${H-3.2}Q${R} ${H+2.4} 0 ${H-3.2}Z`);crans.setAttribute('d',d)};
// La couleur du fond : la roue va d'un bout à l'autre en COURSE pixels ; un appui sur une teinte avance vers elle. Le jour et la nuit ont chacun leur réglage.
const COURSE=230;
const colorer=m=>{
  const rang=m.querySelector('.teintes'),svg=rang.querySelector('svg');let prise=null;
  if(!reglages.fond){rang.hidden=true;return} // reglages.js d'avant, encore en cache
  const montrer=()=>{
    const {moment,t,bouts}=reglages.fond();rang.querySelectorAll('b').forEach((b,i)=>{b.style.background=bouts[i]});
    rang.setAttribute('aria-valuenow',Math.round(t*100));
    rang.setAttribute('aria-valuetext',Math.round(t*100)+' %, '+(moment==='nuit'?'du marron au noir':'du beige profond au blanc papier'));cranter(svg,(t-.5)*COURSE)};
  const regler=(t,garder)=>{reglages.teinter(t,garder);montrer()},t=()=>reglages.fond().t;
  const poserLa=()=>regler(Math.abs(t()-.5)<.025?.5:t(),true); // la couleur du site se retrouve sans viser
  rang.addEventListener('pointerdown',e=>{if(prise||e.button)return;rang.setPointerCapture(e.pointerId);prise={id:e.pointerId,x:e.clientX,depart:e.clientX,roule:false}});
  rang.addEventListener('pointermove',e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule){if(Math.abs(e.clientX-prise.depart)<4)return;prise.roule=true;prise.x=e.clientX;return}
    regler(t()+(e.clientX-prise.x)/COURSE,false);prise.x=e.clientX});
  for(const n of ['pointerup','pointercancel'])rang.addEventListener(n,e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule&&n==='pointerup'){const r=rang.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;if(p<.2)regler(t()-.1,true);else if(p>.8)regler(t()+.1,true)}
    else poserLa();
    prise=null});
  rang.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();regler(t()+(e.deltaY||e.deltaX)*-.0008,true)},{passive:false});
  rang.addEventListener('keydown',e=>{
    const d={ArrowRight:.05,ArrowUp:.05,ArrowLeft:-.05,ArrowDown:-.05}[e.key],v=d?t()+d:e.key==='Home'?0:e.key==='End'?1:null;
    if(v===null)return;e.preventDefault();regler(v,true)});
  addEventListener('reglages',montrer);montrer()};
// La lecture sans boutons. Un toucher bref, n'importe où sauf sur un bouton ou un lien, retire l'en-tête et les boutons ; un autre les ramène.
// Un second toucher aussitôt après est un double-clic, celui du dictionnaire (littre.js) : rien ne change alors. À la souris, tout reste en place.
let toucher=-1e4; // heure du dernier contact du doigt
addEventListener('touchstart',()=>{toucher=performance.now()},{passive:true,capture:true});
const epurer=(m,zone,suspendre,suivre)=>{
  const cadre=m.closest('dialog');if(!cadre||!zone)return()=>{};
  const tete=cadre.querySelector('header');cadre.classList.add('epurable');
  let nu=false,contact=null,appui=-1e4,change=false,attente=0,retour=0,glisse=-1e4;
  // Sous l'en-tête retiré, la page monte jusqu'en haut de l'écran, et sa marge grandit d'autant : le texte ne bouge pas.
  const etendre=()=>{
    const h=tete.offsetHeight;zone.style.marginTop=-h+'px';zone.style.paddingTop=parseFloat(getComputedStyle(zone).paddingTop)+h+'px'};
  const rendre=()=>{clearTimeout(retour);retour=0;zone.style.marginTop=zone.style.paddingTop='';suivre()};
  const mettre=(v,net)=>{
    if(v===nu)return;nu=v;
    if(nu){if(retour)clearTimeout(retour),retour=0;else if(tete)etendre()}
    else if(tete){if(net)rendre();else retour=setTimeout(rendre,520)} // l'en-tête recouvre d'abord sa place
    cadre.classList.toggle('nu',nu);suivre()};
  const basculer=()=>{change=true;mettre(!nu)};
  zone.addEventListener('scroll',()=>{if(!m.classList.contains('enclenchee'))glisse=performance.now()},{passive:true});
  cadre.addEventListener('touchstart',e=>{
    const t=performance.now(),d=e.touches[0];contact=null;clearTimeout(attente);
    if(t-appui<380){appui=-1e4;if(change)mettre(!nu);suspendre();return}
    if(e.touches.length>1||t-glisse<130||!m.getClientRects().length||m.classList.contains('ouverte')||!getSelection().isCollapsed)return;
    if(e.target.closest('a,button,input,textarea,select,label,[role=slider],.molette,.molette-vitre'))return;
    contact={x:d.clientX,y:d.clientY,t}},{passive:true,capture:true});
  cadre.addEventListener('touchmove',e=>{const d=e.touches[0];if(contact&&Math.hypot(d.clientX-contact.x,d.clientY-contact.y)>10)contact=null},{passive:true,capture:true});
  cadre.addEventListener('touchcancel',()=>{contact=null},{passive:true,capture:true});
  cadre.addEventListener('touchend',()=>{
    if(!contact)return;const t=performance.now(),bref=t-contact.t<300;contact=null;
    if(bref){appui=t;change=false;attente=setTimeout(basculer,230)}},{passive:true,capture:true});
  cadre.addEventListener('close',()=>{clearTimeout(attente);mettre(false,true)});
  new ResizeObserver(()=>{if(nu&&!m.getClientRects().length)mettre(false,true)}).observe(m); // retour à la table
  return()=>mettre(false)};
// Le défilement automatique d'un lecteur. La vitesse, de 1 à 10, est un nombre de signes lus par seconde : le pas suit la taille du texte et la longueur des lignes.
const defiler=(m,zone,bouge,fini)=>{
  const page=zone||document.scrollingElement,$=c=>m.querySelector(c),auto=$('.auto'),marche=$('.marche'),dpr=devicePixelRatio||1;
  let vitesse=4;try{vitesse=Math.min(10,Math.max(1,parseInt(localStorage.getItem('defilement'))||4))}catch{}
  let etat='arret',image=0,avant=0,place=0,lue=0,reste=0,attente=0,doigt=false,pas=0,mesure=0,veille=null,enfants=[];
  const mesurer=()=>{
    const p=[...document.querySelectorAll(m.dataset.texte||'#texte p')].find(e=>e.clientWidth)||page,c=getComputedStyle(p),corps=parseFloat(c.fontSize)||19;
    pas=23*1.25**(vitesse-4)*(parseFloat(c.lineHeight)||corps*1.5)/Math.max(12,p.clientWidth/(corps*.42+(parseFloat(c.letterSpacing)||0)))};
  // Sans toucher l'écran, le téléphone se mettrait en veille au milieu de la lecture.
  const veiller=async oui=>{
    if(!oui){veille?.release().catch(()=>{});veille=null;return}
    try{const v=await navigator.wakeLock?.request('screen');if(etat==='marche')veille=v;else v?.release()}catch{}};
  // Safari ne défile que par pixels entiers, ce qui saccade à cette lenteur : le reste est donné au texte par une translation.
  const decaler=y=>{for(const e of enfants)e.style.transform=y?`translateY(${-y}px)`:''};
  const poserEn=y=>{
    const voulu=Math.round(y*dpr)/dpr;if(Math.abs(voulu-lue-reste)<.01)return;
    page.scrollTop=voulu;lue=page.scrollTop;reste=enfants.length?voulu-lue:0;decaler(reste);bouge()};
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
    if(place>=fin-.5){poserEn(fin);changer('arret');fini();return}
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
    vitesse=Math.min(10,Math.max(1,v));mesure=0;$('.defilement output').textContent=vitesse;$('.moins').disabled=vitesse===1;$('.plus').disabled=vitesse===10;
    try{localStorage.setItem('defilement',vitesse)}catch{}};
  regler(vitesse);changer('arret');
  auto.addEventListener('click',()=>changer(etat==='arret'?'marche':'arret'));
  $('.moins').addEventListener('click',()=>regler(vitesse-1));$('.plus').addEventListener('click',()=>regler(vitesse+1));
  marche.addEventListener('click',e=>{e.stopPropagation();changer(etat==='marche'?'pause':'marche')});
  const surface=zone||document;
  surface.addEventListener('click',e=>{if(etat==='marche'&&performance.now()-toucher>700&&!e.target.closest('a,button,.molette,.molette-vitre'))changer('pause')});
  surface.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.target.closest('.molette,.molette-vitre'))doigt=true});
  surface.addEventListener('touchstart',e=>{if(!e.target.closest('.molette,.molette-vitre'))doigt=true},{passive:true});
  for(const t of ['pointerup','touchend','touchcancel'])addEventListener(t,()=>{doigt=false;if(etat==='marche'&&!getSelection().isCollapsed)changer('pause')});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&etat==='marche')veiller(true)});
  m.closest('dialog')?.addEventListener('close',()=>changer('arret'));
  addEventListener('pagehide',()=>changer('arret'));
  return()=>{if(etat==='marche')changer('pause')}};
// L'espacement des lignes (multiplié par l'interligne de base, 1,55), des lettres (en em) et l'alinéa (en em) : communs à tous les lecteurs.
const ESPACES={
  interligne:{nom:'lignes',de:'Espacement des lignes',crans:[1.25,1.4,1.55,1.7,1.85,2,2.2,2.4],depart:2,dire:v=>v.toFixed(2).replace('.',',').replace(/0$/,''),valeur:v=>(v/1.55).toFixed(3)},
  lettres:{nom:'lettres',de:'Espacement des lettres',crans:[-1,0,1,2,3,4,5,6],depart:1,dire:v=>v<0?'−'+-v:v,valeur:v=>v?v*.015+'em':'normal'},
  alinea:{nom:'alinéa',de:'Alinéa en début de paragraphe',crans:[0,1,2,3,4],depart:0,dire:v=>v,valeur:v=>v+'em'}};
const espaces={};
const lireEspaces=()=>{for(const cle in ESPACES){
  const {crans,depart,valeur}=ESPACES[cle];let v;try{v=localStorage.getItem(cle)}catch{}
  espaces[cle]=v!==null&&crans[v]!==undefined?+v:depart;racine.style.setProperty('--'+cle,valeur(crans[espaces[cle]]))}};
lireEspaces();
// La hauteur de l'en-tête que #page recouvre, quand il est retiré (epurer) : le texte n'y monte pas.
const sousTete=(cadre,zone)=>{const t=cadre?.querySelector('header');return t?Math.max(0,t.offsetTop+t.offsetHeight-zone.offsetTop):0};
// La brume : en mode focus, ou sans boutons, le haut et le bas du lecteur se perdent dans un flou progressif. En continu seulement : par page, rien n'est flou.
const embrumer=(zone,pages)=>{
  const cadre=zone.closest('dialog'),tete=cadre?.querySelector('header');if(!tete)return()=>{};
  const [haut,bas]=['haut-de-page','bas-de-page'].map(c=>{const d=document.createElement('div');d.className='brume '+c;d.ariaHidden='true';d.innerHTML='<i></i><i></i><i></i><b></b>'+(c==='haut-de-page'?'<u></u>':'');return d});
  const trait=document.createElement('div'),texte=zone.querySelector('#chapitre,#livre');trait.className='avancee';trait.ariaHidden='true';trait.innerHTML='<i></i>';tete.append(trait);
  // La part du chapitre déjà passée, sans compter les liens du bas ; par page, celle qu'on aura lue au bas de la page.
  const avancer=()=>{
    const s=zone.scrollTop,debut=texte.offsetTop-(texte.offsetParent===zone?0:zone.offsetTop),fin=debut+texte.offsetHeight,p=pages()?.actif(),sous=sousTete(cadre,zone);
    const part=p?(s+pages().bas()-debut)/(fin-debut-2):s/Math.max(1,fin+90-zone.clientHeight);
    trait.classList.toggle('utile',fin-debut>zone.clientHeight-sous-110);
    trait.style.setProperty('--part',Math.min(1,Math.max(0,part)).toFixed(4))};
  tete.before(haut,bas); // avant l'en-tête, qui passe donc devant
  const mettre=(e,h,f,o)=>{const v=h.toFixed(1)+'|'+f+'|'+o.toFixed(2);if(e.dernier===v)return;e.dernier=v;e.style.height=h+'px';e.style.setProperty('--f',f+'px');e.style.setProperty('--o',o)};
  const maj=()=>{
    if(!zone.clientHeight)return;
    avancer();if(pages()?.actif()){mettre(haut,0,58,0);mettre(bas,96,0,0);return}
    const s=zone.scrollTop,y=zone.offsetTop+sousTete(cadre,zone);
    // Au tout début et à la toute fin, rien n'est flou.
    mettre(haut,y+58,58,Math.min(1,s/40));mettre(bas,96,0,Math.min(1,Math.max(0,zone.scrollHeight-zone.clientHeight-s)/40))};
  zone.addEventListener('scroll',maj,{passive:true});const taille=new ResizeObserver(maj);taille.observe(zone,{box:'border-box'});taille.observe(texte);
  new MutationObserver(maj).observe(cadre,{attributes:true,attributeFilter:['class']});
  return maj};
// Le mode focus : une ou deux lignes restent claires, un peu plus haut que le milieu, et le reste s'assombrit.
// La clarté est attachée à la ligne elle-même, et passe à la suivante quand celle-ci devient la plus proche. Près du début et de la fin, elle monte ou descend, pour que chaque ligne y passe.
const focaliser=(m,zone,pages)=>{
  const page=zone||document.scrollingElement,texte=m.dataset.texte||'#texte p',cadre=texte.match(/#[\w-]+/)[0];
  const voiles=[0,1].map(()=>{const v=document.createElement('div');v.className='voile';v.ariaHidden='true';return v});
  m.before(...voiles);
  let lignes=0,blocs=null,image=0,avant=0,ici=null,ecart=[0,0];
  const hauteur=b=>b.haut??=parseFloat(getComputedStyle(b.de||b.e).lineHeight)||30;
  // Un article de dictionnaire mêle, dans un même bloc, du texte et des citations plus petites : chacun compte alors à part.
  const partager=e=>{
    if(e.tagName==='P'||![...e.children].some(c=>getComputedStyle(c).display==='block'))return[{e}];
    const l=[];let suite=null;
    for(const n of e.childNodes){
      if(n.nodeType===1&&getComputedStyle(n).display==='block'){suite=null;l.push(...partager(n))}
      else if(suite)suite.setEndAfter(n);
      else if(n.textContent.trim()){suite=document.createRange();suite.setStartBefore(n);suite.setEndAfter(n);l.push({e:suite,de:e})}}
    return l};
  // Les lignes d'un bloc se déduisent de sa hauteur : elles sont toutes égales.
  const mesurer=b=>{const r=b.e.getBoundingClientRect(),n=Math.max(1,Math.round(r.height/hauteur(b)));return{y:r.top,n,h:r.height/n}};
  const viser=()=>{
    if(!lignes||!m.getClientRects().length)return null;
    if(pages()?.actif())return pages().rayon(); // par page, la clarté descend dans la page, qui ne bouge pas
    blocs??=[...document.querySelectorAll(texte+','+cadre+' h2')].filter(e=>e.getClientRects().length).flatMap(partager);
    const max=page.scrollHeight-page.clientHeight;if(!blocs.length||max<40)return null;
    const sous=zone?sousTete(zone.closest('dialog'),zone):0,haut=zone?zone.getBoundingClientRect().top+sous:0,H=page.clientHeight-sous,s=page.scrollTop,debut=30,milieu=.4*H,bas=H-130;
    const a=(milieu-debut)/.25,b=(bas-milieu)/.3;
    const y=haut+(max<a+b?debut+(bas-debut)*s/max:s<a?debut+.25*s:max-s<b?bas-.3*(max-s):milieu);
    let i=0,j=blocs.length-1;while(i<j){const k=i+j+1>>1;blocs[k].e.getBoundingClientRect().top<=y?i=k:j=k-1}
    let d=mesurer(blocs[i]),l=Math.min(d.n-1,Math.max(0,Math.floor((y-d.y)/d.h)));
    if(y>d.y+d.n*d.h&&blocs[i+1]){const e=mesurer(blocs[i+1]);if(e.y-y<y-d.y-d.n*d.h){d=e;l=0;i++}}
    const de=d.y+l*d.h;let a1=de+d.h;
    if(lignes===2){if(l+1<d.n)a1+=d.h;else if(blocs[i+1]){const e=mesurer(blocs[i+1]);a1=e.y+e.h}}
    return{cle:i+'.'+l,de:de-2,a:a1+2}};
  const peindre=t=>{
    image=0;const v=viser();
    for(const x of voiles)x.classList.toggle('la',!!v);
    if(!v){ici=null;return}
    // D'une ligne à l'autre, la clarté glisse au lieu de sauter.
    if(ici&&ici.cle!==v.cle&&Math.abs(ici.de-v.de)<v.a-v.de+60)ecart=[ici.de-v.de,ici.a-v.a];else if(ici?.cle!==v.cle)ecart=[0,0];
    const f=Math.exp(-Math.min(60,t-avant)/90);avant=t;ecart=ecart.map(x=>Math.abs(x)<.3?0:x*f);
    ici={cle:v.cle,de:v.de+ecart[0],a:v.a+ecart[1]};
    voiles[0].style.transform=`translateY(${ici.de-innerHeight}px)`;voiles[1].style.transform=`translateY(${ici.a}px)`;
    if(ecart[0]||ecart[1])maj()};
  const maj=()=>{if(lignes||ici)image||=requestAnimationFrame(peindre)};
  const refaire=()=>{blocs=null;maj()};
  (zone||window).addEventListener('scroll',maj,{passive:true});addEventListener('resize',refaire);addEventListener('reglages',refaire);
  new ResizeObserver(refaire).observe(m); // le lecteur s'ouvre, ou revient à sa table
  new MutationObserver(refaire).observe(document.querySelector(cadre),{childList:true,subtree:true});
  const rang=m.querySelector('.foyer');
  const regler=n=>{
    lignes=n;m.closest('dialog')?.classList.toggle('a-foyer',n>0);rang.style.setProperty('--c',n);[...rang.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
    ici=null;image||=requestAnimationFrame(peindre)};
  const lire=()=>{let n=0;try{n=+localStorage.getItem('focus')}catch{}regler([0,1,2].includes(n)?n:0)};
  rang.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;try{localStorage.setItem('focus',b.value)}catch{}regler(+b.value)});
  addEventListener('storage',e=>{if(e.key==='focus')lire()});addEventListener('pageshow',e=>{if(e.persisted)lire()});lire();
  return{maj,refaire,combien:()=>lignes}};
// La lecture par page, au choix dans les réglages (localStorage « tourne » = « page » ; sans cela, le texte défile). Un glissement du doigt, une flèche du clavier ou la roulette tourne la page.
// Le texte n'est pas recomposé : #page garde son défilement, qui saute d'un écran à l'autre et s'arrête toujours sur le haut d'une ligne ; clip-path cache la ligne qui dépasserait en bas.
// Signet, recherche, dé et renvois continuent donc de régler scrollTop : la page s'aligne aussitôt sur la ligne la plus proche (accorder).
// Une hauteur « du texte » se compte ici en pixels depuis le haut du contenu de #page, sans égard au défilement ni au livre qui s'ouvre.
const MARGE=26,GLISSER=300;
const paginer=(m,zone,combien,suivre)=>{
  const cadre=m.closest('dialog');if(!cadre||!zone)return null;
  const texte=zone.querySelector('#chapitre,#livre'),tete=cadre.querySelector('header'),calme=matchMedia('(prefers-reduced-motion: reduce)');
  let voulu=false,pose=-1,ancre=null,tour=null;
  const actif=()=>voulu&&cadre.open&&cadre.classList.contains('lit')&&zone.clientHeight>0;
  // La place du texte sur l'écran : sous l'en-tête, même retiré, et au-dessus des boutons, s'ils le gênent. Retirés, leur place reste vide : la page garde les mêmes lignes.
  const cadrer=()=>{
    const sous=sousTete(cadre,zone),bas=parseFloat(getComputedStyle(m).bottom)||26;
    const libre=zone.clientWidth>texte.offsetWidth+380;
    return{sous,haut:sous+MARGE,H:Math.max(60,zone.clientHeight-sous-MARGE-(libre?bas-4:bas+54))}};
  const mesure=c=>{const r=c.getBoundingClientRect(),k=r.height/c.offsetHeight||1,base=c.offsetTop-(c.offsetParent===zone?0:zone.offsetTop);return y=>(y-r.top)/k+base};
  // Les lignes du texte entre deux hauteurs, de haut en bas : {haut, bas, n: le nœud de texte, c: l'enfant de #page, titre}.
  const lignes=(a,b)=>{
    const boites=[],interlignes=new Map(),portee=document.createRange();
    for(const c of zone.children){
      if(!c.getClientRects().length)continue;
      const loc=mesure(c),titre=e=>!!e.closest('h1,h2,h3,h4,h5,h6');
      const prendre=(r,h,n,e)=>{const t=loc(r.top),d=loc(r.bottom),y=(t+d)/2;h=Math.max(h,d-t);if(d>t&&y+h/2>a&&y-h/2<b)boites.push({haut:y-h/2,bas:y+h/2,y,h,n,c,e,d,titre:titre(e)})};
      const visiter=e=>{
        for(const n of e.childNodes){
          if(n.nodeType===3){
            if(!n.data.trim())continue;
            let i=interlignes.get(e);if(i===undefined)interlignes.set(e,i=parseFloat(getComputedStyle(e).lineHeight)||0);
            portee.selectNodeContents(n);for(const r of portee.getClientRects())if(r.width)prendre(r,i,n,e)}
          else if(n.nodeType===1){
            const r=n.getBoundingClientRect();if(!r.height&&!n.firstChild||r.height&&(loc(r.bottom)<a-20||loc(r.top)>b+20))continue;
            if(/^(img|svg|hr|button|table)$/i.test(n.tagName)&&!(n.tagName==='TABLE'&&r.height>200))prendre(r,0,null,n);else visiter(n)}}};
      if(/^(img|svg)$/i.test(c.tagName))continue;visiter(c)}
    // Les plus hautes d'abord : un appel de note ou un petit mot rejoint la ligne où tombe son milieu.
    const l=[];for(const x of boites.sort((u,v)=>v.h-u.h))if(!l.some(g=>x.y>g.haut&&x.y<g.bas))l.push(x);
    return l.sort((u,v)=>u.haut-v.haut)};
  // Où finit l'encre d'une ligne, jambages compris : quand l'interligne est serré, ils descendent dans la ligne suivante, et le bas de la ligne ne suffit pas à couper.
  const encres=new Map(),pinceau=document.createElement('canvas').getContext('2d');
  const encre=x=>{
    if(!x.n)return x.bas;
    const c=getComputedStyle(x.e),f=`${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;let v=encres.get(f);
    if(v===undefined){pinceau.font=f;const t=pinceau.measureText('gjpqyçQ§(,;ſ');v=t.fontBoundingBoxDescent-t.actualBoundingBoxDescent;if(!Number.isFinite(v))v=0;if(document.fonts?.status==='loaded')encres.set(f,v)}
    return x.d-v};
  // La page qui commence au défilement s : où elle finit, et où commence la suivante (null à la fin du texte).
  const finDe=s=>{
    const {haut,H}=cadrer(),y0=s+haut,limite=y0+H;
    const toutes=lignes(y0-5,limite+1500),l=toutes.filter(x=>x.haut>y0-6||s<=1),entamee=toutes.find(x=>x.haut<=y0-6&&x.bas>limite+1);
    if(entamee&&s>1)return{fin:limite,suite:s+H}; // une image plus haute que l'écran
    let i=l.findIndex(x=>x.bas>limite+.5);
    if(i<0)return{fin:null,suite:null};
    if(!i)return l[0].haut>y0+H/2?{fin:limite,suite:l[0].haut-haut}:{fin:limite,suite:s+H};
    let j=i;while(j>1&&l[j-1].titre)j--; // un titre ne reste pas seul au bas d'une page
    if(j>1)i=j;
    return{fin:encre(l[i-1]),suite:l[i].haut-haut}};
  const passees=new Map(); // où commençait la page d'avant, pour la retrouver telle quelle en revenant
  const avantDe=s=>{
    if(s<=1)return null;
    const p=passees.get(Math.round(s));if(p!==undefined&&p<s&&Math.abs(finDe(p).suite-s)<1.5)return p;
    const {haut,H}=cadrer(),y0=s+haut,l=lignes(y0-H-40,y0-1).filter(x=>x.bas<=y0+3&&y0-x.haut<=H+1);
    if(!l.length)return Math.max(0,s-H);
    const v=l[0].haut-haut;
    return v<=1||v<H&&!lignes(0,l[0].haut-1).some(x=>x.bas<=l[0].haut+3)?0:v};
  let bas=0,vues=[],rang=0; // les lignes de la page, et la ligne claire du mode focus
  const peindre=()=>{
    if(!actif()){zone.style.clipPath='';return}
    const s=zone.scrollTop,{sous,haut}=cadrer(),{fin}=finDe(s);
    bas=fin===null?1e7:fin-s;
    const reste=fin===null?0:Math.max(0,zone.clientHeight-(fin+1-s));
    vues=combien()?lignes(s+haut-5,fin??s+zone.clientHeight).filter(x=>(x.haut>s+haut-6||s<=1)&&(fin===null||x.y<fin)):[];
    const avant=s>1&&lignes(s+haut-50,s+haut-1).filter(x=>x.haut<s+haut-6).pop(),dessus=s<=1?sous:Math.max(haut-2,avant?encre(avant)+1-s:0);
    zone.style.clipPath=`inset(${dessus.toFixed(1)}px 0 ${reste.toFixed(1)}px)`;suivre()};
  const rayon=()=>{
    const n=combien();if(!vues.length||!n)return null;
    rang=Math.min(Math.max(0,vues.length-n),Math.max(0,rang));
    const y=zone.getBoundingClientRect().top-zone.scrollTop;
    return{cle:zone.scrollTop+'.'+rang,de:vues[rang].haut+y-2,a:vues[Math.min(vues.length,rang+n)-1].bas+y+2}};
  const eclairer=r=>{const avant=rang;rang=r;rayon();if(rang!==avant)suivre();return rang===r};
  // L'ancre : le premier signe de la page. Si la taille du texte, la police ou l'écran changent, la page recommence à sa ligne.
  const hauteurDe=({n,i,c})=>{
    const r=document.createRange(),loc=mesure(c);
    for(let k=i;k<n.length;k++){r.setStart(n,k);r.setEnd(n,k+1);const q=[...r.getClientRects()].filter(x=>x.width).pop();if(q)return loc((q.top+q.bottom)/2)}
    return Infinity};
  const ancrer=()=>{
    const s=zone.scrollTop;if(s<=1){ancre='debut';return}
    const y0=s+cadrer().haut,x=lignes(y0-2,y0+30).find(x=>x.haut>y0-6&&x.n);ancre=null;
    if(!x||x.haut>y0+6)return;
    let a=0,b=x.n.length-1;while(a<b){const i=a+b>>1;hauteurDe({n:x.n,i,c:x.c})>=x.haut?b=i:a=i+1}
    ancre={n:x.n,i:a,c:x.c}};
  const poser=(s,garder)=>{zone.scrollTop=s;pose=zone.scrollTop;if(!garder)ancrer();peindre()}; // garder : l'ancre ne change pas, pour revenir au même signe si l'on revient à la même taille
  const accorder=()=>{
    if(tour)return;
    if(!actif()||cadre.classList.contains('anime')){if(!actif()){peindre();pose=-1;ancre=null}return}
    const s=zone.scrollTop,{haut,H}=cadrer();
    const tenu=Math.abs(s-pose)<1&&ancre;
    if(tenu==='debut'||s<=1&&!tenu)return poser(0);
    const y=tenu?.n?.isConnected?hauteurDe(tenu):null;
    if(y!==null&&y<Infinity){const x=lignes(y-1,y+1).find(x=>x.haut<=y&&x.bas>=y);if(x){poser(Math.max(0,x.haut-haut),true);cadre.dispatchEvent(new CustomEvent('recalee',{detail:s}));return}}
    const vise=s+haut,x=lignes(vise-H*.25,vise+H*.25).sort((u,v)=>Math.abs(u.haut-vise)-Math.abs(v.haut-vise))[0];
    poser(x?Math.max(0,x.haut-haut):s)};
  // Ce que l'on voit de la page, recopié pour glisser avec le doigt pendant que la vraie page vient à côté. Les blocs hors de l'écran n'y sont pas.
  const copier=()=>{
    const z=zone.getBoundingClientRect(),visible=e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>z.top&&r.top<z.bottom};
    let repere=null;
    const recopier=(de,vers)=>{
      const enfants=[...de.children],vus=enfants.map(visible),premier=vus.indexOf(true);
      enfants.forEach((e,i)=>{
        if(!vus[i]){if(i===premier-1)vers.append(e.cloneNode(false));return} // le voisin d'avant, vide : les marges entre alinéas en dépendent
        const simple=e.children.length<12||[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()),x=e.cloneNode(simple&&!e.matches('#chapitre,#livre'));
        vers.append(x);
        if(simple&&!e.matches('#chapitre,#livre'))repere??=[e,x];else recopier(e,x)})};
    const f=zone.cloneNode(false);recopier(zone,f);
    f.inert=true;f.ariaHidden='true';f.removeAttribute('tabindex');
    Object.assign(f.style,{position:'absolute',left:0,top:zone.offsetTop+'px',width:zone.offsetWidth+'px',height:zone.offsetHeight+'px',margin:0,boxSizing:'border-box'});
    zone.after(f); // après la vraie page : c'est elle que trouvent les recherches par nom
    if(repere){
      const d=repere[1].getBoundingClientRect().top-repere[0].getBoundingClientRect().top;
      if(d<0)f.style.paddingTop=parseFloat(getComputedStyle(f).paddingTop)-d+'px';else f.scrollTop=d}
    return f};
  const placer=x=>{
    tour.x=x;
    if(tour.feuille){tour.feuille.style.transform=`translateX(${x}px)`;zone.style.transform=`translateX(${x+tour.sens*tour.L}px)`}
    else zone.style.transform=`translateX(${x*.25}px)`};
  const commencer=sens=>{
    const de=zone.scrollTop,vers=sens>0?finDe(de).suite:avantDe(de);
    tour={sens,de,rang,L:zone.offsetWidth,x:0,feuille:null};
    if(vers!==null){tour.feuille=copier();rang=sens>0?0:1e4;poser(vers);if(sens>0)passees.set(Math.round(zone.scrollTop),de)}
    placer(0)};
  const finir=()=>{
    const t=tour;if(!t)return;
    for(const a of t.animations||[])a.cancel();
    if(t.feuille&&!t.oui){rang=t.rang;poser(t.de)}
    t.feuille?.remove();zone.style.transform='';tour=null;
    if(!t.feuille&&t.oui&&t.sens)voisin(t.sens);else accorder()};
  const conclure=oui=>{
    const t=tour,x=t.feuille&&oui?-t.sens*t.L:0;t.oui=oui;
    if(calme.matches||x===t.x)return finir();
    const aller=(e,a,b)=>e.animate([{transform:`translateX(${a}px)`},{transform:`translateX(${b}px)`}],{duration:GLISSER,easing:'cubic-bezier(.2,.75,.3,1)',fill:'forwards'});
    t.animations=t.feuille?[aller(t.feuille,t.x,x),aller(zone,t.x+t.sens*t.L,x+t.sens*t.L)]:[aller(zone,t.x*.25,0)];
    t.animations[0].onfinish=()=>{if(tour===t)finir()}};
  // Au bout d'une partie, tourner encore mène à la partie voisine ; en arrière, à sa dernière page.
  const voisine=sens=>[...zone.querySelectorAll('#voisins button')].find(b=>b.getClientRects().length&&b.textContent.includes(sens>0?'→':'←'));
  const voisin=sens=>{
    const b=voisine(sens);if(!b)return;
    if(sens<0){
      const o=new MutationObserver(()=>{o.disconnect();clearTimeout(fin);requestAnimationFrame(()=>{if(actif())allerAuBout()})}),fin=setTimeout(()=>o.disconnect(),6000);
      o.observe(texte,{childList:true})}
    b.click()};
  const allerAuBout=()=>{
    const fond=Math.max(...[...zone.children].filter(c=>c.getClientRects().length).map(c=>mesure(c)(c.getBoundingClientRect().bottom))),{haut}=cadrer(),l=avantDe(fond-haut+2);poser(l??0)};
  const tourner=sens=>{
    if(tour)finir();if(!actif()||cadre.classList.contains('anime'))return;
    commencer(sens);if(tour.feuille)conclure(true);else{tour.oui=true;finir()}};
  // Le doigt.
  const HORS='.molette,.molette-vitre,.de-lecture,header,input,textarea,select';
  let prise=null;
  cadre.addEventListener('touchstart',e=>{
    if(prise?.pris){prise=null;if(tour)conclure(false);return}
    prise=null;if(!actif()||cadre.classList.contains('anime')||e.touches.length>1||e.target.closest(HORS)||!getSelection().isCollapsed)return;
    if(tour)finir();if(!actif())return;
    const d=e.touches[0];prise={x:d.clientX,y:d.clientY,t:performance.now(),pris:false,trace:[]}},{passive:true});
  cadre.addEventListener('touchmove',e=>{
    if(!prise)return;
    const d=e.touches[0],x=d.clientX-prise.x,y=d.clientY-prise.y,t=performance.now();
    if(prise.ligne!==undefined){ // mode focus : la clarté suit le doigt, de haut en bas
      if(e.cancelable)e.preventDefault();
      const h=(vues.at(-1).bas-vues[0].haut)/vues.length;eclairer(prise.ligne+Math.round(y/h));return}
    if(!prise.pris){
      if(combien()&&vues.length&&e.touches.length===1&&getSelection().isCollapsed&&Math.abs(y)>10&&Math.abs(y)>Math.abs(x)*1.2){rayon();prise.ligne=rang;prise.y=d.clientY;if(e.cancelable)e.preventDefault();return}
      if(e.touches.length>1||!getSelection().isCollapsed||Math.abs(y)>14&&Math.abs(y)>Math.abs(x)){prise=null;return}
      if(Math.abs(x)<10||Math.abs(x)<Math.abs(y)*1.2)return;
      prise.pris=true;prise.x=d.clientX;commencer(x<0?1:-1);if(e.cancelable)e.preventDefault();return}
    if(e.cancelable)e.preventDefault();
    if(!tour)return;
    placer(tour.sens>0?Math.min(0,x):Math.max(0,x));
    prise.trace.push([t,x]);while(t-prise.trace[0][0]>90)prise.trace.shift()},{passive:false});
  const lacher=e=>{
    const p=prise;prise=null;if(!p?.pris||!tour)return;
    const a=p.trace[0],b=p.trace.at(-1),v=a&&b[0]>a[0]&&performance.now()-b[0]<80?(b[1]-a[1])/(b[0]-a[0]):0,loin=-tour.sens*tour.x,vite=-tour.sens*v;
    conclure(e.type==='touchend'&&vite>-.2&&(loin>Math.min(tour.L*.3,200)||vite>.3&&loin>12))};
  cadre.addEventListener('touchend',lacher);cadre.addEventListener('touchcancel',lacher);
  // Le clavier et la roulette. L'élan d'un pavé tactile ne tourne qu'une page.
  cadre.addEventListener('keydown',e=>{
    if(!actif()||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('.molette,input,textarea'))return;
    if(e.key===' '&&e.target.closest('button,a'))return;
    const s={ArrowRight:1,ArrowDown:1,PageDown:1,ArrowLeft:-1,ArrowUp:-1,PageUp:-1,' ':e.shiftKey?-1:1}[e.key];
    if(s){e.preventDefault();if(combien()&&/Up|Down/.test(e.key)&&!/Page/.test(e.key))descendre(s);else tourner(s)}else if(e.key==='Home'){e.preventDefault();if(tour)finir();poser(0)}});
  // D'une ligne à la suivante, en mode focus ; au bout de la page, elle tourne.
  const descendre=s=>{if(tour)finir();if(!eclairer(rang+s))tourner(s)};
  let roule=-1e4,tourne=-1e4;
  cadre.addEventListener('wheel',e=>{
    if(!actif()||e.ctrlKey||e.target.closest('.molette,.molette-vitre'))return;
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,t=performance.now(),neuf=t-roule>120||e.deltaMode||Math.abs(d)>=90;roule=t;
    if(combien()&&Math.abs(e.deltaY)>=Math.abs(e.deltaX)){if(Math.abs(d)>=3&&t-tourne>90){tourne=t;descendre(d>0?1:-1)}return}
    if(neuf&&Math.abs(d)>=3&&t-tourne>380){tourne=t;tourner(d>0?1:-1)}},{passive:true});
  // Tout ce qui déplace ou recompose le texte.
  zone.addEventListener('scroll',()=>{if(!tour&&Math.abs(zone.scrollTop-pose)>=1)accorder()},{passive:true});
  cadre.addEventListener('placee',accorder); // codex.js : le livre va s'ouvrir, le texte est à sa place
  new MutationObserver(()=>{
    if(!voulu)return;if(tour){tour.oui=true;tour.feuille||(tour.sens=0);finir()}
    ancre=null;rang=0;if(cadre.classList.contains('anime'))zone.style.clipPath='';else accorder()}).observe(texte,{childList:true});
  new MutationObserver(()=>{if(voulu)accorder()}).observe(cadre,{attributes:true,attributeFilter:['class']});
  const taille=new ResizeObserver(()=>{if(voulu)accorder()});taille.observe(texte);taille.observe(zone,{box:'border-box'}); // l'en-tête qui revient ne change que la marge et le blanc du haut
  addEventListener('reglages',()=>{if(voulu)accorder()});
  cadre.addEventListener('close',()=>{if(tour){tour.oui=true;tour.sens=0;finir()}prise=null});
  return{actif,accorder,rayon,bas:()=>bas,regler(v){
    if(v===voulu)return;if(tour)finir();voulu=v;pose=-1;ancre=null;cadre.classList.toggle('par-page',v);accorder()}}};
const monter=m=>{
  const cle=m.dataset.cle||'taille',defile=m.dataset.defile&&document.querySelector(m.dataset.defile);
  const lecteur=!!defile||'lecteur' in m.dataset;let pages=null;
  let taille=lire(cle);poser(cle,taille);
  const NOMS={clair:'clair',sombre:'sombre',auto:'auto',garamond:'Garamond Pléiade',didot:'Didot',baskerville:'Baskerville',cardo:'Cardo',fell:'Fell',justifie:'justifié',gauche:'non justifié'};
  const rang=(cle,classe,titre,liste,dedans)=>`<div class="rang ${classe}" role="group" aria-label="${titre}" style="--n:${liste.length}">${liste.map(v=>`<button type="button" data-cle="${cle}" value="${v}" ${dedans(v)}</button>`).join('')}</div>`;
  m.innerHTML='<div class="volet"><div>'+rang('mode','modes','Mode',['clair','sombre','auto'],v=>'>'+NOMS[v])+'<div class="rang teintes" role="slider" tabindex="0" aria-label="Couleur du fond" aria-valuemin="0" aria-valuemax="100"><b></b>'+ROUE+'<b></b></div>'+
    rang('police','polices','Police',reglages.CHOIX.police,v=>`aria-label="${NOMS[v]}" ><span style="font-family:var(--${v});line-height:0">Aa</span>`)+'<p class="nom" aria-hidden="true"></p>'+
    rang('aligne','alignement','Texte',reglages.CHOIX.aligne,v=>'>'+NOMS[v])+
    (defile&&m.closest('dialog')?'<div class="rang facon" role="group" aria-label="Façon de lire" style="--n:2"><button type="button" value="defile">en continu</button><button type="button" value="page">par page</button></div>':'')+
    (lecteur?'<div class="ecarts">'+Object.entries(ESPACES).map(([c,{nom,de}])=>`<div class="rang" role="group" aria-label="${de}" data-espace="${c}"><span>${nom}</span><button type="button" data-pas="-1" aria-label="Moins">−</button><output></output><button type="button" data-pas="1" aria-label="Plus">+</button></div>`).join('')+'</div>'+
      '<div class="rang foyer" role="group" aria-label="Mode focus" style="--n:3"><button type="button" value="0">sans focus</button><button type="button" value="1">1 ligne</button><button type="button" value="2">2 lignes</button></div>'+
      '<div class="rang defilement" role="group" aria-label="Défilement automatique"><button type="button" class="auto" aria-label="Défilement automatique">'+signe(LIRE)+'défilement</button><button type="button" class="moins" aria-label="Moins vite">−</button><output aria-label="Vitesse"></output><button type="button" class="plus" aria-label="Plus vite">+</button></div>':'')+'</div></div>'+
    '<span class="sigle" aria-hidden="true">'+ENGRENAGE+'</span><div class="roue"><span aria-hidden="true">a</span><i aria-hidden="true">'+ROUE+'</i><span aria-hidden="true">A</span></div>'+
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
    for(const g of m.querySelectorAll('.rang:has([data-cle])'))[...g.children].forEach((b,i)=>{
      const oui=reglages.etat[b.dataset.cle]===b.value;b.setAttribute('aria-pressed',oui);if(oui)g.style.setProperty('--c',i)});
    m.querySelector('.nom').textContent=NOMS[reglages.etat.police]};
  m.querySelector('.volet').addEventListener('click',e=>{
    const b=e.target.closest('button[data-cle]');if(!b||!ouverte())return;
    reglages.choisir(b.dataset.cle,b.value,tenirLigne);cocher()});
  addEventListener('reglages',cocher);cocher();colorer(m);
  // En haut : le bouton paraît après un quart d'écran, et ramène en douceur au début de ce qui défile.
  const zone=defile||window,suivre=()=>m.classList.toggle('defilee',(defile?defile.scrollTop:scrollY)>innerHeight/4);
  zone.addEventListener('scroll',suivre,{passive:true});suivre();
  m.querySelector('.remonter').addEventListener('click',e=>{
    e.stopPropagation();zone.scrollTo({top:0,behavior:pages?.actif()||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
  const svg=m.querySelector('i svg'),PAR_PX=.0042; // variation relative par pixel parcouru
  const dessiner=()=>{cranter(svg,Math.log(taille)/PAR_PX);decrire()};
  // Au milieu d'un long texte, la ligne que l'on lit reste à sa hauteur pendant que la taille, la police ou l'alignement change.
  const tenirLigne=changer=>{
    if(pages?.actif()){changer();pages.accorder();return} // par page, c'est la première ligne qui reste
    const y=innerHeight*.4,p=(defile?defile.scrollTop:scrollY)>0&&[...document.querySelectorAll(m.dataset.texte||'#texte p')].find(e=>e.getBoundingClientRect().bottom>y);
    const r=p&&p.getBoundingClientRect(),part=p&&(y-r.top)/r.height;
    changer();
    if(p){const n=p.getBoundingClientRect();(defile||window).scrollBy({top:n.top+part*n.height-y,behavior:'instant'})}};
  const regler=v=>{tenirLigne(()=>{taille=borner(v);poser(cle,taille);dessiner()});m.refaire?.()};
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
  if(lecteur){
    let ramener;const foyer=focaliser(m,defile,()=>pages),suspendre=defiler(m,defile,foyer.maj,()=>ramener());ramener=epurer(m,defile,suspendre,foyer.refaire);
    const montrer=()=>{
      for(const g of m.querySelectorAll('[data-espace]')){
        const {crans,dire}=ESPACES[g.dataset.espace],i=espaces[g.dataset.espace],[moins,plus]=g.querySelectorAll('button');
        g.querySelector('output').textContent=dire(crans[i]);moins.disabled=!i;plus.disabled=i===crans.length-1}
      foyer.refaire()};
    m.querySelector('.ecarts').addEventListener('click',e=>{
      const b=e.target.closest('button'),c=b?.closest('[data-espace]').dataset.espace;if(!b||!ouverte())return;
      try{localStorage.setItem(c,espaces[c]+ +b.dataset.pas)}catch{}
      tenirLigne(lireEspaces);montrer()});
    addEventListener('storage',e=>{if(e.key in ESPACES){lireEspaces();montrer()}});
    addEventListener('pageshow',e=>{if(e.persisted){lireEspaces();montrer()}});
    // En vers, l'alinéa n'a pas d'objet : son rang pâlit.
    m.addEventListener('click',()=>m.querySelector('[data-espace=alinea]').classList.toggle('sans-objet',!document.querySelector('dialog #chapitre:not(.littre-texte) p:not(.vers,.etoile,.qui,.argument)')));
    m.refaire=foyer.refaire;montrer();
    // En continu ou par page.
    let brumer=()=>{};pages=paginer(m,defile,foyer.combien,()=>{brumer();foyer.maj()});
    if(pages){
      brumer=embrumer(defile,()=>pages);
      const rang=m.querySelector('.facon'),choisir=v=>{
        [...rang.children].forEach((b,i)=>{b.setAttribute('aria-pressed',b.value===v);if(b.value===v)rang.style.setProperty('--c',i)});
        if(v==='page'&&m.classList.contains('enclenchee'))m.querySelector('.auto').click();
        m.querySelector('.defilement').inert=v==='page';
        pages.regler(v==='page');brumer();foyer.refaire()};
      const relire=()=>{let v;try{v=localStorage.getItem('tourne')}catch{}choisir(v==='page'?v:'defile')};
      rang.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!ouverte())return;try{localStorage.setItem('tourne',b.value)}catch{}choisir(b.value)});
      addEventListener('storage',e=>{if(e.key==='tourne')relire()});addEventListener('pageshow',e=>{if(e.persisted)relire()});relire()}}
  let ouvre=0; // l'appui qui ouvre ne règle rien
  m.addEventListener('click',()=>{if(!ouverte()&&performance.now()-ouvre>300){ouvre=performance.now();basculer(true)}});
  vitre.addEventListener('click',()=>{ouvre=performance.now();basculer(false)});
  roue.addEventListener('pointerup',lacher);roue.addEventListener('pointercancel',lacher);
  // Ni défilement, ni sélection, ni loupe quand le doigt se pose sur l'accroche.
  for(const t of ['touchstart','touchmove'])roue.addEventListener(t,e=>{if(ouverte()&&e.cancelable)e.preventDefault()},{passive:false});
  m.addEventListener('touchmove',e=>{const v=m.querySelector('.volet');if(ouverte()&&e.cancelable&&!(v.scrollHeight>v.clientHeight+1&&v.contains(e.target)))e.preventDefault()},{passive:false});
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
