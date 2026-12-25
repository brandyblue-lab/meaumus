// Taille du texte, commune à tous les modules : un petit bouton carré « aA » qui s'ouvre en molette, et se referme dès que l'on touche ailleurs.
// La page pose <div class="molette"></div> et multiplie la taille de son texte par var(--taille,1).
// Il reste en bas à droite de l'écran, où que l'on soit dans le texte.
// Le choix est gardé dans le navigateur : il vaut pour toutes les pages et pour les visites suivantes.
{
const MIN=.75,MAX=1.7,racine=document.documentElement;
const borner=v=>Math.min(MAX,Math.max(MIN,v));
const lire=()=>{try{return borner(parseFloat(localStorage.getItem('taille'))||1)}catch{return 1}};
let taille=lire();
const poser=()=>racine.style.setProperty('--taille',taille.toFixed(3));
poser();
document.head.insertAdjacentHTML('beforeend',`<style>
html{scroll-padding-bottom:96px;overflow-anchor:none}
main{padding-bottom:112px!important}.accueil main{padding-bottom:64px!important}
.molette.molette{position:fixed;z-index:1;right:calc(18px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid rgb(var(--trait)/.4);border-radius:10px;background:var(--bg);color:var(--soft);cursor:pointer;outline:0;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;animation:molette .6s ease .5s backwards;transition:width .45s cubic-bezier(.3,.9,.3,1),border-color .3s,color .3s}
.molette.ouverte{z-index:56;width:162px;cursor:ew-resize;touch-action:none;color:var(--ink);border-color:rgb(var(--trait)/.6)}
/* Fermé : les deux lettres côte à côte. Ouvert : elles s'écartent, et la roue paraît entre elles. */
.molette span{flex:none;line-height:42px;text-align:center}
.molette span:first-child{position:relative;top:1.6px;font-size:17px}.molette span:last-child{font-size:22px}
.molette i{flex:none;display:flex;justify-content:center;width:0;height:23px;align-items:center;overflow:hidden;opacity:0;transition:width .45s cubic-bezier(.3,.9,.3,1),opacity .2s ease}
.molette.ouverte i{width:94px;opacity:1;transition:width .45s cubic-bezier(.3,.9,.3,1),opacity .4s ease .12s}
.molette svg{flex:none;display:block;width:72px;height:19px;overflow:visible}
/* Ouverte, une accroche invisible déborde du cadre, surtout à gauche et en haut : on fait rouler la roue loin des bords,
   où l'iPhone garde ses propres gestes (page suivante, barre d'accueil). */
.molette.ouverte::after{content:'';position:absolute;inset:-34px -18px -22px -56px;touch-action:none}
/* Ouverte, une vitre invisible couvre la page : la toucher referme la molette, sans rien déclencher dessous. */
.molette-vitre{position:fixed;inset:0;z-index:55;cursor:default;-webkit-tap-highlight-color:transparent}
@media(hover:hover){.molette:hover{color:var(--ink);border-color:rgb(var(--trait)/.7)}}
.molette.au-clavier{outline:2px solid var(--ink);outline-offset:2px}
.accueil .molette{display:none}
@keyframes molette{from{opacity:0}}
@media(prefers-reduced-motion:reduce){.molette.molette,.molette i,.molette.ouverte i{animation:none;transition:none}}
</style>`);
const monter=m=>{
  m.innerHTML='<span aria-hidden="true">a</span><i aria-hidden="true"><svg><path fill="none" stroke="currentColor" stroke-width="1"/><path fill="#0d0c0a"/></svg></i><span aria-hidden="true">A</span>';
  const vitre=document.createElement('div');vitre.className='molette-vitre';vitre.hidden=true;m.before(vitre);
  const ouverte=()=>m.classList.contains('ouverte');
  // Fermée, c'est un bouton ; ouverte, un curseur.
  const decrire=()=>{
    const o=ouverte(),mettre=(a,v)=>v===null?m.removeAttribute(a):m.setAttribute(a,v);
    mettre('tabindex',0);mettre('role',o?'slider':'button');mettre('aria-label',o?'Taille du texte':'Changer la taille du texte');mettre('aria-expanded',o?null:'false');
    mettre('aria-valuemin',o?MIN*100:null);mettre('aria-valuemax',o?MAX*100:null);
    mettre('aria-valuenow',o?Math.round(taille*100):null);mettre('aria-valuetext',o?Math.round(taille*100)+' %':null)};
  const basculer=o=>{m.classList.toggle('ouverte',o);vitre.hidden=!o;prise=null;decrire()};
  const svg=m.querySelector('svg'),[bord,crans]=svg.children,PAR_PX=.0042; // variation relative par pixel parcouru
  // Une roue crantée vue par la tranche : les crans se resserrent et s'amincissent vers les bords.
  const dessiner=()=>{
    const L=svg.clientWidth||72,H=19,R=L/2,pas=Math.PI/15;
    const angle=Math.log(taille)/PAR_PX/R;let d='';
    for(let k=Math.ceil((-1.45-angle)/pas);k*pas+angle<1.45;k++){
      const t=k*pas+angle,x=R+R*Math.sin(t),e=.3+1*Math.cos(t),h=2.2+2*(1-Math.cos(t));
      d+=`M${(x-e/2).toFixed(2)} ${h.toFixed(2)}h${e.toFixed(2)}V${(H-h).toFixed(2)}h${(-e).toFixed(2)}z`}
    svg.setAttribute('viewBox',`0 0 ${L} ${H}`);
    bord.setAttribute('d',`M0 3.2Q${R} -2.4 ${L} 3.2V${H-3.2}Q${R} ${H+2.4} 0 ${H-3.2}Z`);crans.setAttribute('d',d);decrire()};
  // Au milieu d'un long texte, la ligne que l'on lit reste à sa hauteur pendant que la taille change.
  const regler=v=>{
    const y=innerHeight*.4,p=scrollY>0&&[...document.querySelectorAll('#texte p')].find(e=>{const r=e.getBoundingClientRect();return r.top<=y&&r.bottom>y});
    const r=p&&p.getBoundingClientRect(),part=p&&(y-r.top)/r.height;
    taille=borner(v);poser();dessiner();
    if(p){const n=p.getBoundingClientRect();scrollBy({top:n.top+part*n.height-y,behavior:'instant'})}};
  const garder=()=>{try{localStorage.setItem('taille',taille.toFixed(3))}catch{}};
  // Au doigt ou à la souris : on fait rouler ; un simple appui sur a ou A avance d'un cran.
  let prise=null;
  m.addEventListener('pointerdown',e=>{
    m.classList.remove('au-clavier');
    if(!ouverte()||prise||e.button)return;
    m.setPointerCapture(e.pointerId);prise={id:e.pointerId,x:e.clientX,depart:e.clientX,roule:false}});
  m.addEventListener('pointermove',e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule){if(Math.abs(e.clientX-prise.depart)<4)return;prise.roule=true;prise.x=e.clientX;return}
    regler(taille*Math.exp((e.clientX-prise.x)*PAR_PX));prise.x=e.clientX});
  const lacher=e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule&&e.type==='pointerup'){
      const r=m.getBoundingClientRect(),p=(e.clientX-r.left)/r.width;
      if(p<0||p>1||e.clientY<r.top||e.clientY>r.bottom){ouvre=performance.now();basculer(false);garder();return} // appui dans l'accroche, à côté du cadre
      if(p<.26)regler(taille/1.06);else if(p>.74)regler(taille*1.06)}
    prise=null;garder()};
  let ouvre=0; // l'appui qui ouvre ne règle rien
  m.addEventListener('click',()=>{if(!ouverte()&&performance.now()-ouvre>300){ouvre=performance.now();basculer(true)}});
  vitre.addEventListener('click',()=>{ouvre=performance.now();basculer(false)});
  m.addEventListener('pointerup',lacher);m.addEventListener('pointercancel',lacher);
  // Ni défilement, ni sélection, ni loupe quand le doigt se pose sur l'accroche.
  for(const t of ['touchstart','touchmove'])m.addEventListener(t,e=>{if(ouverte()&&e.cancelable)e.preventDefault()},{passive:false});
  m.addEventListener('contextmenu',e=>e.preventDefault());
  m.addEventListener('wheel',e=>{if(!ouverte())return;e.preventDefault();regler(taille*Math.exp(-(e.deltaY||e.deltaX)*.0012));garder()},{passive:false});
  m.addEventListener('keydown',e=>{
    if(!ouverte()){if(e.key==='Enter'||e.key===' '){e.preventDefault();basculer(true)}return}
    if(e.key==='Escape'||e.key==='Enter'){e.preventDefault();e.stopPropagation();basculer(false);return}
    const f={ArrowRight:1.06,ArrowUp:1.06,ArrowLeft:1/1.06,ArrowDown:1/1.06,PageUp:1.2,PageDown:1/1.2}[e.key];
    if(f)regler(taille*f);else if(e.key==='Home')regler(MIN);else if(e.key==='End')regler(MAX);else return;
    e.preventDefault();garder()});
  m.addEventListener('keyup',e=>{if(e.key==='Tab')m.classList.add('au-clavier')});
  m.addEventListener('blur',e=>{m.classList.remove('au-clavier');if(e.relatedTarget&&ouverte())basculer(false)}); // sortie au clavier
  new ResizeObserver(dessiner).observe(svg);dessiner();
  // Retour sur une page gardée en mémoire, ou réglage fait dans un autre onglet.
  const relire=()=>{taille=lire();poser();dessiner()};
  addEventListener('pageshow',e=>{if(e.persisted){relire();basculer(false)}});addEventListener('storage',e=>{if(e.key==='taille')relire()})};
addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.molette').forEach(monter));
}
