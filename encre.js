// L'apparition des fragments, commune aux pages : l'encre monte lentement et devient nette, paragraphe après paragraphe.
//   encre.paraitre([éléments], {delai, pas})   les fait venir l'un après l'autre (ils doivent déjà être dans la page)
//   encre.suivre(premier, dernier, bouton)    après « Lire la suite » : fait monter la page jusqu'à ce que le bouton soit à la hauteur de « Aa » et de la flèche
//   encre.effacer(élément)                     efface l'ancien texte ; à attendre avant de le remplacer
const encre=(()=>{
  const calme=matchMedia('(prefers-reduced-motion: reduce)');
  const animer=(e,etapes,options)=>e.animate(etapes,options).finished.catch(()=>{});
  // Un flou sur une très grande surface saccade sur un téléphone : au-delà d'un écran et demi, le fondu seul.
  const paraitre=(elements,{delai=0,pas=110}={})=>{
    elements.forEach(e=>{e.style.opacity=''});
    if(calme.matches)return Promise.resolve();
    let surface=0,rang=0;
    const places=elements.map(e=>e.getBoundingClientRect()); // toutes les mesures d'abord, puis les animations
    return Promise.all(elements.map((e,i)=>{
      const r=places[i];
      if(!r.height||r.top>innerHeight*2)return; // hors de vue : déjà là quand on y arrive
      surface+=r.height;
      const flou=surface<innerHeight*1.5;
      return animer(e,[{opacity:0,transform:'translateY(5px)',...flou&&{filter:'blur(3.5px)'}},{opacity:1,transform:'none',...flou&&{filter:'blur(0px)'}}],
        {duration:1000,delay:delai+Math.min(rang++,6)*pas,easing:'cubic-bezier(.33,.1,.3,1)',fill:'backwards'})}))};
  const effacer=async e=>{
    if(!calme.matches){
      const flou=e.getBoundingClientRect().height<innerHeight*1.5;
      await animer(e,[{opacity:1,...flou&&{filter:'blur(0px)'}},{opacity:0,...flou&&{filter:'blur(2px)'}}],{duration:320,easing:'ease-in-out'})}
    e.style.opacity=0};
  // premier, dernier : ce qui vient d'être ajouté. S'il n'y a plus de suite (bouton caché), la fin du texte se pose juste au-dessus de « Aa ».
  // Le début du nouveau passage reste toujours visible, même s'il est plus long que l'écran.
  const suivre=(premier,dernier,bouton)=>{
    const milieu=r=>r.top+r.height/2,aa=document.querySelector('.molette').getBoundingClientRect();
    const reste=bouton.hidden?dernier.getBoundingClientRect().bottom+12-aa.top:milieu(bouton.getBoundingClientRect())-milieu(aa);
    const monter=Math.min(reste,premier.getBoundingClientRect().top-24);
    if(monter>0)scrollBy({top:monter,behavior:calme.matches?'auto':'smooth'})};
  return{paraitre,suivre,effacer}})();
