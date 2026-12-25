// Le soleil s'élève un peu en faisant tourner ses rayons, et l'homme de la caverne monte d'un pas vers lui. Commun à la page Platon et à l'accueil.
const caverne=svg=>{
  const soleil=svg.querySelector('.soleil'),homme=svg.querySelector('.homme-libre'),calme=matchMedia('(prefers-reduced-motion: reduce)');
  soleil.style.transformOrigin='575px 440px';homme.style.transformOrigin='450px 880px';
  let va=null;
  return()=>{
    if(calme.matches||va)return;
    va=soleil.animate([{transform:'none',easing:'cubic-bezier(.4,0,.3,1)'},{transform:'translateY(-22px) rotate(60deg) scale(1.09)',offset:.55,easing:'cubic-bezier(.45,0,.3,1)'},{transform:'rotate(120deg)'}],{duration:2400});
    homme.animate([{transform:'none',easing:'cubic-bezier(.4,0,.4,1)'},{transform:'translate(14px,-26px) rotate(3deg)',offset:.2,easing:'cubic-bezier(.4,0,.6,1)'},{transform:'translate(30px,-16px) rotate(-1deg)',offset:.36},{transform:'translate(30px,-16px)',offset:.68,easing:'cubic-bezier(.45,0,.3,1)'},{transform:'none'}],{duration:2400});
    va.finished.catch(()=>{}).finally(()=>{va=null})}};
