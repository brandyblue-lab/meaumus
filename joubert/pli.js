// Le cachet se lève et vient frapper le pli, qui fléchit sous le coup. Commun à la page Joubert et à la bibliothèque.
const pli=svg=>{
  const cachet=svg.querySelector('.cachet'),calme=matchMedia('(prefers-reduced-motion: reduce)');
  cachet.style.transformOrigin='500px 540px';
  let va=null;
  return()=>{
    if(calme.matches||va)return;
    va=cachet.animate([{transform:'none',easing:'cubic-bezier(.3,0,.3,1)'},{transform:'translateY(-90px) rotate(-24deg) scale(1.35)',offset:.5,easing:'cubic-bezier(.7,0,.9,.5)'},{transform:'scale(.93)',offset:.72,easing:'ease-out'},{transform:'none'}],{duration:1100});
    svg.animate([{transform:'none'},{transform:'none',offset:.72,easing:'ease-out'},{transform:'rotate(1.6deg) scale(.975)',offset:.79,easing:'ease-in-out'},{transform:'none'}],{duration:1100});
    va.finished.catch(()=>{}).finally(()=>{va=null})}};
