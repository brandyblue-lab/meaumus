// Le mode (clair, sombre, auto), la police et l'alignement du texte (justifié ou non), pour tout le site. À charger tout en haut du <head>, avant les styles : la page paraît d'emblée comme il faut.
// Les choix se font dans le bouton de réglages, un engrenage (molette.js) et sont gardés dans le navigateur, pour toutes les pages et les visites suivantes.
// <html data-nuit> : les couleurs de nuit de couleurs.css ; <html data-police> et <html data-aligne> : la police et l'alignement de polices/choix.css.
// L'événement « reglages » est envoyé à la fenêtre quand l'un d'eux change : une page qui mesure son texte doit alors recommencer.
self.reglages=(()=>{
  const racine=document.documentElement,sombre=matchMedia('(prefers-color-scheme: dark)');
  const CHOIX={mode:['auto','clair','sombre'],police:['garamond','didot','baskerville','cardo','fell'],aligne:['justifie','gauche']}; // le premier est celui du départ
  const FOND={jour:'#eee4d2',nuit:'#1a1612'}; // --bg de couleurs.css, pour la barre de l'appareil
  const lire=cle=>{let v;try{v=localStorage.getItem(cle)}catch{}return CHOIX[cle].includes(v)?v:CHOIX[cle][0]};
  const etat={mode:lire('mode'),police:lire('police'),aligne:lire('aligne')};
  const barre=()=>{for(const m of document.querySelectorAll('meta[name=theme-color]'))m.content=racine.hasAttribute('data-nuit')?FOND.nuit:FOND.jour};
  const poser=()=>{
    racine.toggleAttribute('data-nuit',etat.mode==='sombre'||etat.mode==='auto'&&sombre.matches);
    racine.dataset.police=etat.police;racine.dataset.aligne=etat.aligne;barre()};
  const appliquer=()=>{poser();dispatchEvent(new Event('reglages'))};
  poser();addEventListener('DOMContentLoaded',barre);
  // L'appareil change de mode, le réglage est fait dans un autre onglet, ou la page revient de la mémoire du navigateur.
  const relire=()=>{for(const cle in CHOIX)etat[cle]=lire(cle);appliquer()};
  sombre.addEventListener('change',()=>{if(etat.mode==='auto')appliquer()});
  addEventListener('storage',e=>{if(e.key in CHOIX||e.key===null)relire()});
  addEventListener('pageshow',e=>{if(e.persisted)relire()});
  // Pendant le fondu, la page ne reçoit pas les appuis : un nouvel appui l'abrège, puis est rendu au bouton qu'il visait.
  let tour=0,fondu=null,rendre=false;
  addEventListener('pointerdown',()=>{rendre=!!fondu;fondu?.skipTransition()},true);
  addEventListener('click',e=>{
    if(!rendre||e.target!==racine)return;rendre=false;
    setTimeout(()=>document.elementFromPoint(e.clientX,e.clientY)?.closest('button,a,.molette,.molette-vitre')?.click(),40)},true);
  // choisir('police','didot') : attend la police, puis change en un fondu. autour(f) peut encadrer le changement.
  const choisir=async(cle,valeur,autour=f=>f())=>{
    if(!CHOIX[cle]?.includes(valeur)||etat[cle]===valeur)return;
    etat[cle]=valeur;try{localStorage.setItem(cle,valeur)}catch{}
    const moi=++tour;
    if(cle==='police'){
      const f=getComputedStyle(racine).getPropertyValue('--'+valeur);
      await Promise.race([Promise.all(['','italic ','500 '].map(s=>document.fonts.load(s+'17px '+f,'aé'))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
      if(moi!==tour)return}
    if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){autour(appliquer);return}
    racine.classList.add('reglage');
    const t=fondu=document.startViewTransition(()=>autour(appliquer));
    t.ready.catch(()=>{});t.finished.finally(()=>{if(fondu===t)fondu=null;if(moi===tour)racine.classList.remove('reglage')})};
  return{CHOIX,etat,choisir}})();
