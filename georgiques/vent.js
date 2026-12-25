// Le vent dans la gerbe : les cinq épis ondoient l'un après l'autre autour du lien, puis reviennent au repos.
// Chargé par la page des Géorgiques et par l'accueil ; vent(svg) rend la fonction qui lance un coup de vent.
const vent=svg=>{
  const epis=[...svg.querySelectorAll('.epi')],calme=matchMedia('(prefers-reduced-motion: reduce)');let cours=[];
  for(const e of epis)e.style.transformOrigin='500px 660px';
  return(force=1)=>{
    if(calme.matches||cours.some(a=>a.playState==='running'))return;
    cours=epis.map((e,i)=>e.animate([0,5.5,-3.2,2,-.9,0].map(d=>({transform:`rotate(${d*force}deg)`,easing:'ease-in-out'})),{duration:2300,delay:i*95}))}};
