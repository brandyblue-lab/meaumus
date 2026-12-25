// Les réglages de lecture, communs à tous les modules : un petit bouton carré « Aa » qui s'étend, et se referme dès que l'on touche ailleurs.
// Ouvert, il montre de haut en bas le mode (clair, sombre, auto), la police, le texte justifié ou non, et la molette de taille. Les trois premiers sont appliqués par reglages.js, à charger avant.
// La page pose <div class="molette"></div> et multiplie la taille de son texte par var(--taille,1).
// Il reste en bas à droite de l'écran, où que l'on soit dans le texte.
// À sa gauche, un bouton de même taille ramène en haut ; il ne paraît qu'une fois la page défilée. Il est dans la molette : il en suit la place, le fond et l'affichage.
// Une page peut avoir une seconde molette, au réglage indépendant : data-cle (nom du réglage et de la variable, --taille par défaut),
// data-texte (les paragraphes) et data-defile (l'élément qui défile). Voir le lecteur de Which DR.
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
.molette.ouverte{z-index:56;width:246px;height:226px;cursor:default;touch-action:none;border-color:rgb(var(--trait)/.6)}
/* Fermé, le bouton porte « Aa ». Ouvert, ce sigle s'efface et la roue paraît, du petit a au grand A : le sens dans lequel elle agrandit. */
.molette .sigle{position:absolute;right:0;bottom:0;width:42px;height:42px;font-size:22px;line-height:42px;pointer-events:none;transition:opacity .3s ease .15s}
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
.molette .volet>div{position:absolute;right:0;bottom:0;width:244px;height:182px;padding:7px 9px 0;box-sizing:border-box}
.molette .rang{position:relative;display:flex}
.molette .rang::before{content:'';position:absolute;top:0;bottom:0;left:0;width:calc(100%/var(--n));border-radius:7px;background:rgb(var(--trait)/.17);transform:translateX(calc(100%*var(--c)));transition:transform .38s cubic-bezier(.3,.9,.3,1)}
.molette.molette .rang button{position:relative;flex:1 1 0;min-width:0;min-height:0;height:36px;box-sizing:border-box;box-shadow:none;transform:none;letter-spacing:normal;margin:0;padding:0;border:0;border-radius:7px;background:none;color:var(--soft);font:italic 17px/34px var(--garamond);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;transition:color .3s}
.molette.molette .rang button[aria-pressed=true]{color:var(--ink)}
.molette :is(.polices,.alignement){margin-top:15px}
.molette :is(.polices,.alignement)::after{content:'';position:absolute;left:2px;right:2px;top:-8px;height:1px;background:rgb(var(--trait)/.2)}
.molette.molette .rang.polices button{height:42px;font-style:normal;font-size:23px;line-height:42px}
.molette .nom{margin:0;height:24px;font:italic 16px/24px var(--garamond);color:var(--soft)}
.molette .volet>div::after{content:'';position:absolute;left:11px;right:11px;bottom:0;height:1px;background:rgb(var(--trait)/.2)}
.molette button:focus{outline:0}.molette button:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}
/* Le bouton qui ramène en haut, à gauche du « Aa ». */
.molette.molette .remonter{position:absolute;right:calc(100% + 11px);bottom:-1px;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;min-width:0;min-height:0;margin:0;padding:0;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:inherit;box-shadow:none;color:var(--soft);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;opacity:0;visibility:hidden;transform:translateY(6px);transition:opacity .25s ease,transform .25s ease,visibility 0s .25s,color .3s,border-color .3s}
.molette.defilee:not(.ouverte) .remonter{opacity:1;visibility:visible;transform:none;transition:opacity .4s ease,transform .4s ease,color .3s,border-color .3s}
.molette .remonter svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
/* Ouverte, une vitre invisible couvre la page : la toucher referme le cadre, sans rien déclencher dessous. */
.molette-vitre{position:fixed;inset:0;z-index:55;cursor:default;-webkit-tap-highlight-color:transparent}
@media(hover:hover){.molette:hover:not(:has(.remonter:hover)),.molette.molette .remonter:hover{color:var(--ink);border-color:rgb(var(--trait)/.7)}.molette.molette .rang button:hover{background:none;color:var(--ink)}}
.molette.au-clavier .roue{outline:2px solid var(--ink);outline-offset:2px}
/* Changement de mode, de police ou d'alignement : toute la page passe d'un état à l'autre en un seul fondu. */
.reglage *{view-transition-name:none!important}
.reglage::view-transition-old(root){animation:none}
.reglage::view-transition-new(root){animation:molette .34s ease both}
.accueil .molette{display:none}
@keyframes molette{from{opacity:0}}
@media(prefers-reduced-motion:reduce){.molette.molette,.molette i,.molette.ouverte i,.molette span,.molette .volet,.molette .rang::before,.molette.molette .remonter{animation:none;transition:none}}
</style>`);
const monter=m=>{
  const cle=m.dataset.cle||'taille',defile=m.dataset.defile&&document.querySelector(m.dataset.defile);
  let taille=lire(cle);poser(cle,taille);
  const NOMS={clair:'clair',sombre:'sombre',auto:'auto',garamond:'Garamond Pléiade',didot:'Didot',baskerville:'Baskerville',cardo:'Cardo',fell:'Fell',justifie:'justifié',gauche:'non justifié'};
  const rang=(cle,classe,titre,liste,dedans)=>`<div class="rang ${classe}" role="group" aria-label="${titre}" style="--n:${liste.length}">${liste.map(v=>`<button type="button" data-cle="${cle}" value="${v}" ${dedans(v)}</button>`).join('')}</div>`;
  m.innerHTML='<div class="volet"><div>'+rang('mode','modes','Mode',['clair','sombre','auto'],v=>'>'+NOMS[v])+
    rang('police','polices','Police',reglages.CHOIX.police,v=>`aria-label="${NOMS[v]}" ><span style="font-family:var(--${v});line-height:0">Aa</span>`)+'<p class="nom" aria-hidden="true"></p>'+
    rang('aligne','alignement','Texte',reglages.CHOIX.aligne,v=>'>'+NOMS[v])+'</div></div>'+
    '<span class="sigle" aria-hidden="true">Aa</span><div class="roue"><span aria-hidden="true">a</span><i aria-hidden="true"><svg><path fill="none" stroke="currentColor" stroke-width="1"/><path fill="#0d0c0a"/></svg></i><span aria-hidden="true">A</span></div>'+
    '<button type="button" class="remonter" aria-label="Revenir en haut de la page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.5V3M5.2 9.5Q10 7 12 2.6Q14 7 18.8 9.5"/></svg></button>';
  const roue=m.querySelector('.roue');
  const vitre=document.createElement('div');vitre.className='molette-vitre';vitre.hidden=true;m.before(vitre);
  const ouverte=()=>m.classList.contains('ouverte');
  // Fermée, c'est un bouton ; ouverte, un curseur.
  const decrire=()=>{
    const o=ouverte(),mettre=(a,v)=>v===null?roue.removeAttribute(a):roue.setAttribute(a,v);
    mettre('tabindex',0);mettre('role',o?'slider':'button');mettre('aria-label',o?'Taille du texte':'Mode, police, alignement et taille du texte');mettre('aria-expanded',o?null:'false');
    mettre('aria-valuemin',o?MIN*100:null);mettre('aria-valuemax',o?MAX*100:null);
    mettre('aria-valuenow',o?Math.round(taille*100):null);mettre('aria-valuetext',o?Math.round(taille*100)+' %':null)};
  const basculer=o=>{m.classList.toggle('ouverte',o);vitre.hidden=!o;prise=null;decrire()};
  // Le mode, la police et l'alignement : un appui choisit, le fond glisse sous le choix.
  const cocher=()=>{
    for(const g of m.querySelectorAll('.rang'))[...g.children].forEach((b,i)=>{
      const oui=reglages.etat[b.dataset.cle]===b.value;b.setAttribute('aria-pressed',oui);if(oui)g.style.setProperty('--c',i)});
    m.querySelector('.nom').textContent=NOMS[reglages.etat.police]};
  m.querySelector('.volet').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||!ouverte())return;
    reglages.choisir(b.dataset.cle,b.value,tenirLigne);cocher()});
  addEventListener('reglages',cocher);cocher();
  // En haut : le bouton paraît après un quart d'écran, et ramène en douceur au début de ce qui défile.
  const zone=defile||window,suivre=()=>m.classList.toggle('defilee',(defile?defile.scrollTop:scrollY)>innerHeight/4);
  zone.addEventListener('scroll',suivre,{passive:true});suivre();
  m.querySelector('.remonter').addEventListener('click',e=>{
    e.stopPropagation();zone.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
  const svg=m.querySelector('svg'),[bord,crans]=svg.children,PAR_PX=.0042; // variation relative par pixel parcouru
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
