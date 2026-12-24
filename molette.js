// Molette de la taille du texte, commune à Which DR ? et Petits traités.
// La page pose <div class="molette"></div> et multiplie la taille de son texte par var(--taille,1).
// Elle reste en bas à droite de l'écran, où que l'on soit dans le texte.
// Le choix est gardé dans le navigateur : il vaut pour les deux pages et pour les visites suivantes.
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
.molette.molette{position:fixed;z-index:1;right:calc(18px + env(safe-area-inset-right));bottom:calc(28px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;gap:6px;height:52px;padding:0 4px 0 18px;color:var(--soft);cursor:ew-resize;outline:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;line-height:1;animation:molette .6s ease .5s backwards}
/* Un voile de papier : les lignes qui passent dessous ne se mêlent pas à la roue. */
.molette::before{content:'';position:absolute;z-index:-1;inset:-9px -18px -9px -18px;border-radius:35px;background:var(--bg);filter:blur(11px)}
/* L'accroche, invisible, déborde du dessin surtout à gauche et en haut : on saisit la roue loin des bords,
   où l'iPhone garde ses propres gestes (page suivante, barre d'accueil). */
.molette::after{content:'';position:absolute;inset:-44px -18px -22px -72px;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
/* Pâle au repos, nette pendant le réglage. */
.molette>*{opacity:.5;transition:opacity .35s ease}
.molette.active>*,.molette.au-clavier>*{opacity:1}
@media(hover:hover){.molette:hover>*{opacity:1}}
.molette.au-clavier{outline:2px solid var(--ink);outline-offset:0;border-radius:4px}
.molette svg{display:block;width:64px;height:19px;overflow:visible}
.molette span{width:14px;text-align:center}
.molette span:first-child{font-size:13px}.molette span:last-child{font-size:19px}
.accueil .molette{display:none}
@media(max-width:350px){.molette svg{width:44px}.molette.molette{gap:4px;padding-left:6px}}
@keyframes molette{from{opacity:0}}
@media(prefers-reduced-motion:reduce){.molette.molette{animation:none}}
</style>`);
const monter=m=>{
  m.innerHTML='<span aria-hidden="true">a</span><svg aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1"/><path fill="#0d0c0a"/></svg><span aria-hidden="true">A</span>';
  Object.entries({role:'slider',tabindex:0,'aria-label':'Taille du texte','aria-valuemin':MIN*100,'aria-valuemax':MAX*100}).forEach(([a,v])=>m.setAttribute(a,v));
  const svg=m.querySelector('svg'),[bord,crans]=svg.children,PAR_PX=.0042; // variation relative par pixel parcouru
  // Une roue crantée vue par la tranche : les crans se resserrent et s'amincissent vers les bords.
  const dessiner=()=>{
    const L=svg.clientWidth||64,H=19,R=L/2,pas=Math.PI/15;
    const angle=Math.log(taille)/PAR_PX/R;let d='';
    for(let k=Math.ceil((-1.45-angle)/pas);k*pas+angle<1.45;k++){
      const t=k*pas+angle,x=R+R*Math.sin(t),e=.3+1*Math.cos(t),h=2.2+2*(1-Math.cos(t));
      d+=`M${(x-e/2).toFixed(2)} ${h.toFixed(2)}h${e.toFixed(2)}V${(H-h).toFixed(2)}h${(-e).toFixed(2)}z`}
    svg.setAttribute('viewBox',`0 0 ${L} ${H}`);
    bord.setAttribute('d',`M0 3.2Q${R} -2.4 ${L} 3.2V${H-3.2}Q${R} ${H+2.4} 0 ${H-3.2}Z`);crans.setAttribute('d',d);
    m.setAttribute('aria-valuenow',Math.round(taille*100));m.setAttribute('aria-valuetext',Math.round(taille*100)+' %')};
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
    if(prise||e.button)return;
    m.classList.remove('au-clavier');m.classList.add('active');m.setPointerCapture(e.pointerId);prise={id:e.pointerId,x:e.clientX,depart:e.clientX,roule:false}});
  m.addEventListener('pointermove',e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule){if(Math.abs(e.clientX-prise.depart)<4)return;prise.roule=true;prise.x=e.clientX;return}
    regler(taille*Math.exp((e.clientX-prise.x)*PAR_PX));prise.x=e.clientX});
  const lacher=e=>{
    if(prise?.id!==e.pointerId)return;
    if(!prise.roule&&e.type==='pointerup'){
      const r=m.getBoundingClientRect(),p=(e.clientX-r.left)/r.width,dedans=p>=0&&p<=1.15&&e.clientY>=r.top&&e.clientY<=r.bottom;
      if(dedans){if(p<.3)regler(taille/1.06);else if(p>.7)regler(taille*1.06)}
      // Un simple appui dans l'accroche, hors du dessin, revient au bouton ou au lien qui se trouve dessous.
      else document.elementsFromPoint(e.clientX,e.clientY).find(x=>!m.contains(x))?.closest('button,a')?.click()}
    prise=null;garder();setTimeout(()=>{if(!prise)m.classList.remove('active')},700)};
  m.addEventListener('pointerup',lacher);m.addEventListener('pointercancel',lacher);
  // Ni défilement, ni sélection, ni loupe quand le doigt se pose sur l'accroche.
  for(const t of ['touchstart','touchmove'])m.addEventListener(t,e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  m.addEventListener('contextmenu',e=>e.preventDefault());
  m.addEventListener('wheel',e=>{e.preventDefault();regler(taille*Math.exp(-(e.deltaY||e.deltaX)*.0012));garder()},{passive:false});
  m.addEventListener('keydown',e=>{
    const f={ArrowRight:1.06,ArrowUp:1.06,ArrowLeft:1/1.06,ArrowDown:1/1.06,PageUp:1.2,PageDown:1/1.2}[e.key];
    if(f)regler(taille*f);else if(e.key==='Home')regler(MIN);else if(e.key==='End')regler(MAX);else return;
    e.preventDefault();garder()});
  m.addEventListener('keyup',e=>{if(e.key==='Tab')m.classList.add('au-clavier')});
  m.addEventListener('blur',()=>m.classList.remove('au-clavier'));
  new ResizeObserver(dessiner).observe(svg);dessiner();
  // Retour sur une page gardée en mémoire, ou réglage fait dans un autre onglet.
  const relire=()=>{taille=lire();poser();dessiner()};
  addEventListener('pageshow',e=>{if(e.persisted)relire()});addEventListener('storage',e=>{if(e.key==='taille')relire()})};
addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.molette').forEach(monter));
}
