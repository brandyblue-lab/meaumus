// Le mode (clair, sombre, auto), la couleur du fond, la police et l'alignement du texte (justifié ou non), pour tout le site. À charger tout en haut du <head>, avant les styles : la page paraît d'emblée comme il faut.
// Les choix se font dans le bouton de réglages, un engrenage (molette.js) et sont gardés dans le navigateur, pour toutes les pages et les visites suivantes.
// <html data-nuit> : les couleurs de nuit de couleurs.css ; <html data-police> et <html data-aligne> : la police et l'alignement de polices/choix.css.
// La couleur du fond a deux réglages, un de jour et un de nuit, de 0 à 1 ; .5 est la couleur de couleurs.css. reglages.fond() dit celui du moment, reglages.teinter(t) le change.
// L'événement « reglages » est envoyé à la fenêtre quand l'un d'eux change : une page qui mesure son texte doit alors recommencer.
self.reglages=(()=>{
  const racine=document.documentElement,sombre=matchMedia('(prefers-color-scheme: dark)');
  const CHOIX={mode:['auto','clair','sombre'],police:['garamond','didot','baskerville','cardo','fell'],aligne:['justifie','gauche']}; // le premier est celui du départ
  // Le fond : le jour, du beige profond au blanc papier ; la nuit, du marron au noir. Au milieu, --bg de couleurs.css.
  const FONDS={jour:[[217,199,162],[238,228,210],[254,253,250]],nuit:[[52,39,27],[26,22,18],[0,0,0]]},MILIEU=.5;
  const moment=()=>racine.hasAttribute('data-nuit')?'nuit':'jour';
  const lireFond=m=>{let v=NaN;try{v=parseFloat(localStorage.getItem('fond-'+m))}catch{}return v>=0&&v<=1?v:MILIEU};
  const fonds={jour:lireFond('jour'),nuit:lireFond('nuit')};
  const couleur=(m,t)=>{const [a,b]=t<MILIEU?FONDS[m]:FONDS[m].slice(1),x=t<MILIEU?t*2:t*2-1;return a.map((v,i)=>Math.round(v+(b[i]-v)*x))};
  const peindre=()=>{
    const m=moment(),t=fonds[m],c=couleur(m,t),rgb=l=>`rgb(${l.map(v=>Math.round(v)).join(' ')})`,nuit=m==='nuit';
    const teintes={'--bg':rgb(c),'--panneau':rgb(nuit?[c[0]+9,c[1]+8,c[2]+6]:c),'--survol':rgb(nuit?[c[0]+18,c[1]+16,c[2]+13]:c.map(v=>v*.955)),'--voile':`rgb(${c.join(' ')}/${nuit?.66:.62})`};
    for(const n in teintes)t===MILIEU?racine.style.removeProperty(n):racine.style.setProperty(n,teintes[n])};
  const lire=cle=>{let v;try{v=localStorage.getItem(cle)}catch{}return CHOIX[cle].includes(v)?v:CHOIX[cle][0]};
  const etat={mode:lire('mode'),police:lire('police'),aligne:lire('aligne')};
  const barre=()=>{for(const m of document.querySelectorAll('meta[name=theme-color]'))m.content='#'+couleur(moment(),fonds[moment()]).map(v=>v.toString(16).padStart(2,'0')).join('')};
  const teinter=(t,garder=true)=>{
    const m=moment();fonds[m]=Math.min(1,Math.max(0,t));peindre();
    if(garder){barre();try{localStorage.setItem('fond-'+m,fonds[m].toFixed(3))}catch{}}};
  const poser=()=>{
    racine.toggleAttribute('data-nuit',etat.mode==='sombre'||etat.mode==='auto'&&sombre.matches);
    racine.dataset.police=etat.police;racine.dataset.aligne=etat.aligne;peindre();barre()};
  const appliquer=()=>{poser();dispatchEvent(new Event('reglages'))};
  poser();addEventListener('DOMContentLoaded',barre);
  // L'appareil change de mode, le réglage est fait dans un autre onglet, ou la page revient de la mémoire du navigateur.
  const relire=()=>{for(const cle in CHOIX)etat[cle]=lire(cle);for(const m in fonds)fonds[m]=lireFond(m);appliquer()};
  sombre.addEventListener('change',()=>{if(etat.mode==='auto')appliquer()});
  addEventListener('storage',e=>{if(e.key in CHOIX||e.key?.startsWith('fond-')||e.key===null)relire()});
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
  return{CHOIX,etat,choisir,teinter,fond:()=>{const m=moment();return{moment:m,t:fonds[m],bouts:[0,1].map(t=>`rgb(${couleur(m,t).join(' ')})`)}}}})();
