// La coquille roule comme sous une vague, puis se repose. Commun à la page Valéry et à l'accueil.
const coquille=svg=>{
  const calme=matchMedia('(prefers-reduced-motion: reduce)');
  let roule=null;
  svg.style.transformOrigin='52% 60%';
  return()=>{
    if(calme.matches||roule)return;
    roule=svg.animate([{transform:'none',easing:'cubic-bezier(.4,.05,.4,1)'},{transform:'translateX(-7%) rotate(-38deg)',offset:.3,easing:'ease-in-out'},{transform:'translateX(4%) rotate(20deg)',offset:.62,easing:'ease-in-out'},{transform:'translateX(-1%) rotate(-7deg)',offset:.84,easing:'ease-in-out'},{transform:'none'}],{duration:1900});
    roule.finished.catch(()=>{}).finally(()=>{roule=null})}};
