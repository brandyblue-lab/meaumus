// Une brise passe dans la couronne de laurier (l'aura, il lauro, Laura) : les feuilles tremblent autour de leur pied, puis se reposent.
// Partagé par la page Pétrarque et l'accueil : const l=laurier(svg) ; l.vivre(force) entretient la brise (0 l'apaise), l.souffler(force) la fait passer un instant.
// Chaque feuille est un tracé dont data-pied donne l'attache (outils/petrarque/laurier.py).
const laurier=svg=>{
  const feuilles=[...svg.querySelectorAll('[data-pied]')].map((e,i)=>{const [x,y]=e.dataset.pied.split(' ').map(Number);return{e,x,y,a:.75+i*.37%.5,p:i*1.7%6.28}});
  const calme=matchMedia('(prefers-reduced-motion: reduce)');
  let force=0,but=0,souffle=0,temps=0,avant=0,image=0;
  const pas=t=>{
    const dt=Math.min(.05,(t-avant)/1000||0);avant=t;temps+=dt;
    souffle=Math.max(0,souffle-dt*.55);
    const vise=Math.max(but,souffle);force+=(vise-force)*Math.min(1,dt*(vise>force?5:2.2));
    if(vise===0&&force<.004){force=0;image=0;for(const f of feuilles)f.e.removeAttribute('transform');return}
    // La brise vient de la gauche : elle atteint les feuilles l'une après l'autre.
    for(const f of feuilles){const o=temps*5.2-f.x*.006;
      f.e.setAttribute('transform',`rotate(${(force*f.a*(6*Math.sin(o)+3.5*Math.sin(o*2.3+f.p))).toFixed(2)} ${f.x} ${f.y})`)}
    image=requestAnimationFrame(pas)};
  const lancer=()=>{if(!image&&!calme.matches){avant=performance.now();image=requestAnimationFrame(pas)}};
  return{vivre(f){but=f;lancer()},souffler(f=1){souffle=Math.max(souffle,f);lancer()}}};
