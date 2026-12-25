// Passage de l'accueil aux pages et retour. À charger dans le <head>, avant le premier affichage.
// Sur une page : le <h1> porte view-transition-name:titre et le dessin view-transition-name:logo.
// Sur l'accueil : chaque lien de <nav> a un <svg>, ou désigne un dessin partagé (data-dessin) ; seul celui du lien suivi reçoit le nom « logo ».
// Au retour, l'accueil est remis à l'endroit où est l'icône de la page quittée (accueil.retrouver) avant le premier affichage.
// passage.debut : promesse, vraie si la page arrive en glissant ; passage.fin : quand le mouvement est fini.
self.passage=(()=>{
  const racine=document.documentElement,moderne='onpagereveal' in self,calme=matchMedia('(prefers-reduced-motion: reduce)');
  const cle='passage',lire=()=>{try{return sessionStorage.getItem(cle)}catch{return null}},ecrire=u=>{try{sessionStorage.setItem(cle,u)}catch{}};
  const liens=()=>[...document.querySelectorAll('nav a')];
  const nommer=adresse=>{
    const l=liens(),dessin=a=>a.querySelector('svg')||document.getElementById(a.dataset.dessin);
    for(const a of l)dessin(a).style.viewTransitionName='';
    const suivi=l.find(a=>a.href===adresse);if(suivi)dessin(suivi).style.viewTransitionName='logo'};
  const sansAncre=u=>u&&u.split(/[?#]/)[0];
  let debut,fin;const p={quitte:lire,debut:new Promise(f=>debut=f),fin:new Promise(f=>fin=f)};
  addEventListener('pageswap',e=>{const u=sansAncre(e.activation?.entry?.url);if(e.viewTransition&&u&&liens().length)nommer(u)});
  addEventListener('pagereveal',e=>{
    const t=e.viewTransition;
    if(t&&liens().length){const venue=sansAncre(self.navigation?.activation?.from?.url)||lire(),poser=accueil.retrouver(venue);t.finished.finally(poser);nommer(venue);racine.classList.add('retour')}
    else if(liens().length)nommer(null); // retour par le geste du téléphone : il n'y a pas de glissement
    debut(!!t);
    if(t)t.finished.finally(()=>{racine.classList.remove('retour');if(liens().length)nommer(null);fin()});else fin()});
  if(!moderne){racine.classList.add('fondu');debut(false);fin()}
  setTimeout(()=>{debut(false);fin()},2500); // au cas où l'événement ne viendrait pas
  addEventListener('pageshow',e=>{if(e.persisted)racine.classList.remove('part','retour')});
  addEventListener('click',e=>{
    const a=e.target.closest?.('a');
    if(!a||a.origin!==location.origin||a.target||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(liens().includes(a)){ecrire(a.href);if(moderne)nommer(a.href)}
    // Le titre et la flèche ramènent à l'accueil d'où l'on vient, sans empiler une page de plus dans l'historique.
    if(a.matches('h1 a,.menu')&&history.length>1&&document.referrer&&sansAncre(document.referrer)===a.href){e.preventDefault();
      if(!moderne&&!calme.matches){racine.classList.add('part');setTimeout(()=>history.back(),200)}else history.back();return}
    if(!moderne&&!calme.matches){e.preventDefault();racine.classList.add('part');setTimeout(()=>{location.href=a.href},200)}});
  // La page suivante est déjà là au moment du clic.
  addEventListener('load',()=>setTimeout(()=>{
    for(const a of document.querySelectorAll('nav a,h1 a'))fetch(a.href,{priority:'low'}).catch(()=>{})},600));
  return p})();
