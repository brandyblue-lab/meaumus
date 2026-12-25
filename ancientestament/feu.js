// La flamme du buisson ardent crépite ; le buisson, devant elle, ne bouge pas.
// Partagé par la page Ancien Testament et l'accueil : const f=feu(svg) ; f.vivre(force) la tient allumée (0 l'apaise), f.souffler() l'attise un instant.
// Le dessin est un seul tracé en evenodd (outils/ancientestament/buisson.py) : les data-feu premiers contours sont la flamme, ses manques et ses étincelles.
const feu=svg=>{
  const trace=svg.querySelector('[data-feu]'),repos=trace.getAttribute('d'),n=+trace.dataset.feu;
  const morceaux=repos.match(/M[^z]*z/g),buisson=morceaux.slice(n).join('');
  const contours=morceaux.slice(0,n).map(m=>{
    const v=m.match(/-?\d+/g).map(Number),p=[[v[0],v[1]]];
    for(let i=2;i<v.length;i+=2){const [x,y]=p.at(-1);p.push([x+v[i],y+v[i+1]])}
    const aire=p.reduce((s,[x,y],i)=>{const [a,b]=p[(i+1)%p.length];return s+x*b-a*y},0)/2;
    return{p,aire,cx:p.reduce((s,q)=>s+q[0],0)/p.length,cy:p.reduce((s,q)=>s+q[1],0)/p.length}});
  const corps=contours.reduce((a,b)=>Math.abs(b.aire)>Math.abs(a.aire)?b:a);
  // Une étincelle est un petit contour plein, donc de même sens que la flamme.
  contours.forEach((c,i)=>{if(c!==corps&&c.aire*corps.aire>0)c.vie={t:i*.37%1,duree:.8+i*.29%.6}});
  // Sept colonnes de feu, qui montent et retombent chacune à son rythme, par à-coups.
  const colonnes=Array.from({length:7},()=>({v:0,but:0,reste:0}));
  const calme=matchMedia('(prefers-reduced-motion: reduce)');
  let force=0,but=0,souffle=0,temps=0,avant=0,image=0;
  const hauteur=x=>{const k=Math.max(0,Math.min(5.999,x/1000*6)),i=Math.floor(k),f=(1-Math.cos((k-i)*Math.PI))/2;return colonnes[i].v*(1-f)+colonnes[i+1].v*f};
  const dessiner=()=>{
    let d='';
    for(const c of contours){
      let s=1,mx=0,my=0;
      if(c.vie){const t=c.vie.t;
        s=1+force*(Math.min(1,t*6)*(1-t*t)-1);
        mx=force*Math.sin(t*7+c.cx)*14;my=-force*t*110}
      d+=c.p.map(([x,y],i)=>{
        if(c.vie){x=c.cx+(x-c.cx)*s+mx;y=c.cy+(y-c.cy)*s+my}
        else{const h=Math.max(0,Math.min(1,(620-y)/600)),a=force*h**1.4;
          x+=a*(46*Math.sin(y*.011+temps*6.3)+26*Math.sin(y*.021+x*.004+temps*10.7));
          y-=a*78*hauteur(x)}
        return(i?'L':'M')+Math.round(x)+' '+Math.round(y)}).join('')+'z'}
    trace.setAttribute('d',d+buisson)};
  const suivre=maintenant=>{
    const dt=Math.min(.05,(maintenant-avant)/1000);avant=maintenant;temps+=dt;
    souffle*=Math.exp(-dt*1.5);
    force+=(but+souffle-force)*(1-Math.exp(-dt*5));
    for(const c of colonnes){
      if((c.reste-=dt)<0){c.reste=.07+Math.random()*.2;c.but=Math.random()*2-.9}
      c.v+=(c.but-c.v)*(1-Math.exp(-dt*11))}
    for(const c of contours)if(c.vie)c.vie.t=(c.vie.t+dt/c.vie.duree)%1;
    if(but||souffle>.02||force>.01){dessiner();image=requestAnimationFrame(suivre)}
    else{force=souffle=image=0;trace.setAttribute('d',repos)}};
  const partir=()=>{if(!image&&!calme.matches){avant=performance.now();image=requestAnimationFrame(suivre)}};
  return{vivre(f){but=calme.matches?0:f;if(but)partir()},souffler(f=.8){if(calme.matches)return;souffle=f;partir()}}};
