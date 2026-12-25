// L'amphore s'incline, laisse tomber trois gouttes de vin et se redresse. Commun à la page Horace et à l'accueil.
const amphore=svg=>{
  const corps=svg.querySelector('.amphore'),gouttes=[...svg.querySelectorAll('.goutte')],calme=matchMedia('(prefers-reduced-motion: reduce)');
  let verse=null;
  return()=>{
    if(calme.matches||verse)return;
    verse=corps.animate([{transform:'none',easing:'cubic-bezier(.45,.05,.3,1)'},{transform:'rotate(52deg)',offset:.32},{transform:'rotate(52deg)',offset:.58,easing:'cubic-bezier(.45,.05,.35,1)'},{transform:'rotate(-5deg)',offset:.84,easing:'ease-in-out'},{transform:'rotate(2deg)',offset:.93,easing:'ease-in-out'},{transform:'none'}],{duration:1900});
    gouttes.forEach((g,i)=>g.animate([{opacity:0,transform:'translateY(-30px) scale(.4)'},{opacity:1,transform:'none',offset:.25,easing:'cubic-bezier(.5,0,.9,.6)'},{opacity:1,transform:'translateY(430px)',offset:.88},{opacity:0,transform:'translateY(500px)'}],{duration:620,delay:560+i*190}));
    verse.finished.catch(()=>{}).finally(()=>{verse=null})}};
