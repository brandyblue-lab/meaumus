// La lecture en pleine page, commune à toutes les pages qui ont un codex : Which DR, Ancien Testament, Géorgiques, Homère, Pétrarque, Horace, Valéry, Platon.
// Le codex du bouton grandit, sa couverture et quelques feuillets tournent, et l'on entre dans la page de droite, qui est déjà le vrai texte.
// Au retour, le même mouvement à l'envers : le livre se referme et reprend sa place dans le bouton. Styles : codex.css.
// Fichier fait par outils/codex/assembler.py depuis codex.modele.js : ne pas le modifier à la main.
// La page contient <button id="codex"> et <dialog id="lecteur"> (header avec #lecteur-titre et #refermer, #page, .molette), puis écrit :
//   const pleine=pleinePage();
//   pleine.ouvrir(placer)   ouvre ; placer() règle le défilement de #page, avant que rien ne bouge
//   pleine.fermer()         referme (bouton #refermer, dessiné en maison dans la bibliothèque et les dictionnaires, et touche Échap s'en chargent) ; #page.dataset.y garde le défilement
//   pleine.brancher({tirer, oeuvre, ferme})   tirer() montre dans le codex un fragment pris au hasard : le dé paraît alors en bas à gauche
//                                             oeuvre(rang) montre l'œuvre de ce rang, pour la recherche de la bibliothèque (bibliotheque/)
//                                             depart() est appelé quand le livre commence à se refermer, ferme() quand il l'est
//   pleine.brancher({codex, ou, aller})       garde la place du lecteur dans chaque œuvre : codex, le nom du signet (ou une fonction qui le donne) ;
//                                             ou() dit ce qu'on lit, [œuvre, lieu] (nombres, textes ou listes ; null si rien) ; aller(œuvre, lieu) le montre
//   pleine.reprendre(œuvre) montre l'œuvre là où on l'avait laissée (sans œuvre, la dernière lue) ; false s'il n'y a pas de signet
//   pleine.rouvrir()        de même, en ouvrant le livre
//   pleine.ouverte          promesse, tenue quand le livre s'est ouvert une première fois
// Au départ et au retour, le plat du grand livre recouvre exactement celui de l'icône, et ce qui en dépasse (fermoirs, tranche) reste au grand livre.
// data-plat sur le bouton : la place du plat dans le dessin de l'icône, « gauche haut droite bas », si ce n'est pas l'icône commune ;
// data-tranche : ce qui dépasse à droite est la tranche des pages ; elle ne tourne pas avec le plat, et rentre un peu quand le livre grandit.
// Dans la bibliothèque, la page est chargée dans un <iframe class="loge"> transparent, qui ne montre que le lecteur : self.livre.ouvrir(dos, rang, couverture)
// fait partir le mouvement du dos touché, sur l'étagère de la page du dessous : le livre en sort, tourne sur lui-même jusqu'à montrer sa couverture, et s'ouvre dans le même élan.
const loge=(()=>{try{return self!==top&&!!self.frameElement?.classList.contains('loge')}catch{return false}})();
// Le compte du lecteur suit la place de lecture (compte.js) ; dans une loge, la bibliothèque s'en charge.
if(!loge&&!self.compte){const s=document.createElement('script');s.src=new URL('compte.js?v=1',document.currentScript.src);document.head.append(s)}
if(loge)document.documentElement.classList.add('dans-loge');
const pleinePage=()=>{
  const $=i=>document.getElementById(i);
  let bouton=$('codex'),prises={};
  const lecteur=$('lecteur'),page=$('page'),racine=document.documentElement;
  const calme=matchMedia('(prefers-reduced-motion: reduce)');
  const boite=(classe,...dedans)=>{const e=document.createElement('div');e.className=classe;e.append(...dedans);return e};
  const RATIO=.68,FEUILLETS=3,OUVRIR=1700,FERMER=1350,SORTIR=2150,RENTRER=1750,PAS=48; // proportions de la page, durées en ms, nombre d'étapes calculées
  // Le dé, en bas à gauche, en face de « Aa » : un fragment au hasard dans l'œuvre. Il ne paraît que si la page sait tirer (brancher).
  const de=document.createElement('button');
  Object.assign(de,{type:'button',className:'de-lecture',hidden:true,title:'Un fragment au hasard',ariaLabel:'Tirer un fragment au hasard dans ce codex',innerHTML:'<svg viewBox="0 0 1000 1000" aria-hidden="true"><path fill="#0d0c0a" fill-rule="evenodd" d="M521 840l-6 1-16-5-13-2-12-7-15-6-20-2-20-6-23-10-12 1-19-8-13-7-12-2-14-6-21-5-9-1-7-4-11-4-12-2-28-8-9-6-15-6-9-7-15-19-6-6-2-12-10-33-1-9 2-14-6-21-4-9 0-4 3-6 0-10-2-7-4-8-6-22 0-20-3-12 0-17-5-11 1-10-3-10 1-9-6-21 0-17-5-15-1-10-3-8 2-10 6-14 7-8 13-3 10-1 27 7 10 6 14 2 10 4 7 4 6 1 9 3 7 1 27 8 9 1 8 2 22 11 6 2 8 1 4 2 7 4-1 4 2 3 2-1 3-4 31 8 10 0 4-1 0-1-3-3-36-17-19-1-6-4-25-9-7 1-19-7-17-3-13-7-25-6-8-5-8-2-6-3-22-3-12-7-12-4-6-3-8-12-1-4 1-5 4-8 4-4 19-14 6-6 11-8 9-1 7-3 4-6 4-4 22-13 12-9 5-6 4-1 0-3 8-8 15-10 22-9 6-7 15-11 6-7 16-11 7-6 12-4 6-7 14-8 6-5 2 3 2 1 2-2-3-4 9-2 6-6 14-7 14 0 8-3 13 0 11-3 10 1 15 7 11 3 14 5 11 1 17 5 4 2 8 6 11 4 23 4 17 4 8 5 9 1 8 4 20 7 13 2 13 6 9 2 8 4 10 0 23 9 9 1 10 4 8 1 15 10 8 5 3 5-1 5-5 10-3 14 0 2 5 2 13 0 9 4 16 11 4 9 2 36-1 7-4 1-1 2 3 4 7 1 2 5 2 14-1 10 3 10 1 18 3 9 3 27 7 23-1 17 2 8 1 11 2 10 5 10-2 11 2 9 3 19-4 4 0 4 4 9 7 3 3 6-3 32-8 22-4 6-1 6-3 4-7 3-16 15-8 3-4 1-2 3-9 5-10 12-10 3-5 3-10 6-7 8-29 17-9 11-8 5-12 11-7 3-7 5-8 4-6 5-9 5-6 6-9 5-4-2-1 2 0 4-7 5-8 4-15 15-18 10-9 1-8 4-5 0-8-5-8-9-8-15-6-9 0-12-1-9 4-7 1-3-5-8-2-10-1-7-4-10 2-10-2-13 1-7-4-6-1-4 0-9-2-7 1-14-2-4-5-5-2-4-2-21-3-12 1-12-1-6-3-12 0-9-4-10 0-11-3-9 2-8 1-10-4-7-4-5-1-4 1-11 3-15 7-18 7-13 15-11 12-15 10-4 28-19 6-3 11-16 0-1-4-1-3 1-7 4-6 7-8 4-19 14-14 7-9 6-6 5-10 6-24 6-15 6-7 1-25-5-17-7-10-2-3 0-3 3 3 4 5 3 11 4 11 7 10 3 9 4 11 11 5 11 12 13 6 15 0 6-2 11 3 9 1 14 6 20 1 5-2 8 2 13 4 17 3 6 1 8 4 16 1 6-3 7 1 13 3 17 4 7 4 20 0 12 2 11-1 9 6 11 2 15-1 12 5 9 1 21-1 8-8 12zM429 810l2-2-1-4-5-3-4 1-4 3 1 4 4 2zM601 779l13-7 4-4 7-4 10-10 11-6 13-3 7-4 6-2 7-10 10-6 2 1 3-1 4-5 8-5 4 3 5 0 2-2 0-4-4-2 11-8 7-10 20-15 10-5 28-21 8-4 11-15 7-6 17-8 3 2 1-4 6-5 2-4-2-3-2 1-9 7-9 5-11 8-5 5-14 4-11 9-23 14-8 8-19 13-6 3-17 15-22 12-10 10-27 18-14 15-20 10-18 17-1 3zM575 756l10-7 10-3 15-14 14-8 7-6 9-5 8-7 38-21 8-7 14-10 8-9 8-3 10-8 7-9 14-7 13-10 6-4 4 1 2-1 1-3 1-4 12-7 14-13 1 3-2 5 0 3-4 7 0 6 2 3 4 0 8-7 1-2 0-3-7-4 0-4 0-6 8-9 19-11 2-2 0-5 3-4-1-2-2-1-12 3-19 11-13-1-2-2 1-10 4-9-1 0-7 1-5-1-4 2-1 6-12 7-8 9-11 4-10 6-4 5-7 1-17 15-30 20-13 7-8 8-12 10-17 11-12 12-7-14-2-2-2 1-2 2-2 9-4 6 1 3 7 3-6 5-2 4 1 1 8-1 12-10 22-10 17-12 11 8 6 1 1-1-2-2-7-6-3-7 21-13 7-3 10-8 7-3 9-11 10-4 14-14 5-2 6 2 4-1 2-3-3-5 1-1 21-16 1 3 1 8 5 8-8 9-8 2-4 7 0 3-7 5-12 5-8 8-12 6-11 7-8 10-19 11-7 6-3 1 0 2-3 2-7 3-6 6-11 6-11 11-11 5-26 22-22 13-14 12 1 5 1 1zM570 716l16-8 10-12 0-1-1-1-3 1-10 2-7 5-7 10 0 3zM271 716l18-2 2-1 3-3 3-10-4-26-7-18-5-6-9-8-8-6-16-5-6-1-6 0-12 9-4 9-2 7 1 11 10 18 13 17 13 9 6 2 7 4zM565 675l6-3 9-6 9-5 1 5 2 0 3 0 2-2 0-4-2-2-2 0 6-6 7-2 6-8 4-3 13-4 13-8 7-2 5-6-2-4-4-3-3-1-10 7-6 7-8 5-9 9-10 5-4 6-8 2-9 5-7 6-5 6-6 5 0 1zM361 647l10-11 4-12 0-4-5-15 0-9-1-4-8-9-5-9-5-4-13-7-9-3-10-1-8 1-6 2-4 6-5 13 0 10 2 4 8 5 15 22 8 9 12 8 14 7 4 1zM558 644l10-10 7-4 9-3 5-3 3-3 3-7 4-3 19-9 13-10 2-2 0-4-2-3-2-1-5 2-10 9-9 6-6 6-8 2-3 3-8 3-5 5-7 8-13 10-1 8 1 1zM552 605l4-2 8-8 12-8 6-7 9-2 10-7 8-7 16-6 3-4 4 1 4-1 3-5-3-7 1-7 0-3-2 0-3 1-12 10-12 8-6 5-13 10-8 10-9 3-11 10-10 5-2 4 0 3 1 4zM825 603l4-3 2-4 0-4-2-2-4 1-2 4-1 6 1 1zM681 603l23-13 3-5 4-12 14-13 2-6 0-13 3-15-5-15-2-11-13-10-6-1-24 5-12 10-6 10-2-5-2-2-6-1-2 2 0 3 2 3 9 4-12 23-5 21 3 12 4 7 7 17 7 4 13 2zM432 574l14-4 7-6 1-4 2-14-1-7-8-18-2-7-8-9-21-16-8-4-7 0-13 4-4 3-5 9-1 18 5 9 4 14 9 10 15 13 7 2 8 5zM544 565l11-5 7-5 16-14 8-6 6-2 23-14 8-5 11-13 8-4 9-6 13-5 3-4 4-6 7-5 4-2 5-4 7-3 20-11 16-16 10-4 15-9 5-6 19-17 11-5 17-14 2-2 0-3-1-3-2 0-18 12-9 10-8 2-10 5-12 12-14 4-13 10-10 5-6 6-7 4-5 6-8 6-7 8-8 5-5 5-8 3-6 3-8 9-9 7-19 11-7 7-8 3-9 5-10 14-12 6-10 8-11 4-8 8 0 4zM736 561l33-25 3-1 17 2 5-2 1-1-1-3-3-4-3 0-9 3-1-1 3-6 3-1 8-2 28-21 6-5 2-3-2-4-4 1-29 21-7 4-5 7-7 1-12 4-3 4 2 3-1 2-18 11-6 11-1 4zM812 545l6-3 13-10 2-2 0-4-2-1-3 1-7 7-9 2-2 3-3 6 2 1zM544 524l10-3 8-12 9-4 10-9 15-7 8-8 8-8 17-7 11-8 11-4 20-15 8-6 12-7 5-7 12-11 10-4 4-8 12-7 3-5-6-1-3 2-9 7-14 10-23 10-15 12-14 14-29 17-7 10-6 6-13 3-4 2-14 13-9 4-3 6-9 9-12 6-8 7-1 1 1 3zM748 505l6-3 6-5 10-4 11-10 8-4 4-5-1-2-2 1-6 2-24 15-6 5-9 4-2 2 0 3 2 2zM735 493l5-3 1-5-3-6-3-1-3 1-5 3-1 4 3 5zM732 474l9-8 11-5 7-5 3-6-2-1-6 1-6 4-6 9-2 2-8 3-3-1-3 1-1 2 1 3zM555 471l7-4 9-3 9-5 5-5 10-6 19-15 14-7 30-23 13-9 10-4 7-7 10-8 20-11 19-20 1-3-3 0-9 0-11 5-7 9-20 16-10 4-14 8-8 8-7 2-11 15-13 6-6 5-11 7-10 10-27 18-9 11-6 1-3 3-1 2zM804 466l14-10 2-2-1-2-3 0-4 1-8 6-4 7zM772 445l12-5 11-9 10-4 11-6 2-2 0-4-2-6-2 0-6 3-14 13-22 10-2 4-2 5 1 2zM471 423l8-2 10-6 17-2 9-3 15-7 7-7 7-5 7-8 14-6 13-10 33-23 8-8 17-10 8-10 34-14 11-10 5-7 11-9 17-12 13-6 6-7 3-12-1-4-2-3-13-7-7-1-7-1-10-4-16-6-19-5-15-2-9-5-21-6-19-3-13-9-12 0-21-9-20-5-14-6-20-4-9-5-12-2-18-6-6-1-9 0-11 2-8 0-18 9-18 13-11 11-20 9-13 13-7 10-14 6-18 11-7 6-15 9-17 12-6 4-16 13-14 8-6 7-8 7-9 3-5 3-13 10-7 9-1 4 3 6 8 8 11 3 13 7 14 5 10 5 8 3 29 4 10 5 11 4 24 6 9 3 21 5 10 4 16 3 22 9 8 5 6 1 17 6 11 1 10 5zM470 390l-4 1-4 0-27-12-5-7 0-7 11-10 11-12 24-11 6 0 9 2 4 1 5 4 11 2 13 5 7 12-1 7-4 6-11 8-27 8-10-1zM618 375l4-1 19-10 5-5 13-11 16-8 16-14 9-5 7-10 7-2 8-4 14-13 10-5 5-6 8-4 8-8 2-4 0-1-4 0-15 6-6 8-12 8-7 4-9 8-7 4-4 6-8 3-8 2-10 6-5 6-6 3-14 12-10 6-6 6-16 10-9 12 1 2zM758 373l6-3 17-16 22-12 2-2 0-5-1-2-3 1-11 8-12 11-10 5-11 7-4 6 1 2zM303 339l-8-1-9-4-11 0-10-3-8-7-2-4-1-5 1-6 2-4 12-10 11-4 8-5 14-1 6-2 7-1 31 3 4 2 2 3 3 5 1 4-2 13-2 4-6 3-7 7-10 3-11 7zM749 338l5-3 8-9 10-4 10-7 4-6-1-2-3-1-13 6-19 16-4 3-1 4 1 2zM467 314l-5 0-22-6-9-1-11-7-3-5-1-5 5-13 14-12 10-3 9 0 6-4 9-1 15 1 31 8 5 5 1 7-2 6-4 4-15 5-9 8zM625 285l-26-3-10-3-3-1-5-7-3-9 2-11 2-4 4-3 8-3 10-1 15-7 10 0 17-1 19 6 9 6 2 2 1 4 0 8-1 4-2 4-14 11-10 1-14 5zM454 231l-13 1-13-5-18-7-5-4-2-8 1-4 2-5 10-11 10-4 10 0 13-5 7-1 8-1 10 2 8-1 10 2 11 11 2 13-1 5-10 9-10 4-12 2-6 5z"/></svg>'});
  let jete=false;
  de.addEventListener('click',async()=>{
    if(jete||mouvement)return;jete=true;
    if(!calme.matches)de.firstElementChild.animate([{transform:'none',easing:'cubic-bezier(.2,.7,.5,1)'},{transform:'translateY(-9px) rotate(190deg)',offset:.45,easing:'cubic-bezier(.5,0,.8,.4)'},{transform:'translateY(0) rotate(360deg)'}],{duration:760});
    try{await auHasard(()=>prises.tirer())}catch{}
    jete=false});
  lecteur.append(de);
  const feuille=boite('feuille',...lecteur.childNodes);
  // Chaque feuillet a deux faces, l'une à droite de la reliure, l'autre à gauche, qui se relaient quand il passe à la verticale.
  // Rien n'est donc à trier en profondeur (les navigateurs s'y trompent) : l'ordre des éléments suffit.
  const plat=boite('plat'),garde=boite('garde verso'),feuillets=Array.from({length:FEUILLETS},()=>[boite('feuillet'),boite('feuillet verso')]);
  plat.innerHTML='<svg viewBox="0 0 1360 2000" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd" d="M1322 2000l-38 1-15-4-14 4-52-5-50 0-13 4-41 1-54-3-18 0-11 3-39 0-18-5-30 1-41 4-27 0-17-3-21 3-23-3-21 3-96 0-11-1-12-3-24 3-253 1-10 0-12-4-24 0-9 4-12 0-8 0-12-5-16 1-3-2 1-18-3-28 1-70-3-32 3-23 0-33-2-15 2-29-3-15 5-69-1-28 1-12-3-27 2-25-2-16 2-31-5-59 3-28 3-2-3-4-1-16 2-40-2-12 1-31-1-13 3-31-1-20 2-28-2-25 2-31-4-72 2-29-2-42 3-28-2-45 2-31-1-70-2-14 3-16 1-30-3-30 0-21 1-13-1-8 5-2-1-2-4 0-3-15 6-48-1-88-4-28 4-39-3-18 1-19 4-36-4-23 3-33-4-27 2-14-1-15 1-37-2-43 2-51-2-40 3-34-4-47 4-39 0-32 10-3 5 3 16-3 9 2 26 2 14-1 23-4 37-1 38 5 17-1 47 1 22-1 11-3 29 4 15-3 8 2 16 2 13-5 6 0 16 3 18 0 7 3 27-6 30 7 24-7 23 6 17-6 28 0 19 0 12 4 15-4 10 5 12 1 18-3 45 1 13-2 6 2 9-4 7 0 13 5 17-3 18 3 33-6 43 1 18 3 14 1 1 2 3-2 14-4 70 0 21 6 28-6 23 2 16 0 13 8 7 8 10 26 1 24 3 12-3 38 2 18 1 27 0 80-3 32 2 35-3 16 3 14 1 16-4 15-2 17 0 15 6 11 0 8 0 160-5 52 5 65-4 25 0 20 3 12-2 12 3 22 0 41 0 9-3 10 0 29 3 16-5 20 2 15-1 20 1 10 2 2 1 2-3 47 3 29 0 34 0 8-3 8 2 16-4 17 3 12-2 16 1 27-1 13 1 13 3 12 0 40-1 20-4 20 1 12 4 8 0 14 0 33-5 43 5 46 0 88-3 14 3 22 0 55-1 11-5 17 1 11 0 16 3 12-1 10 2 4 1 28 0 44-4 26 2 16 2 50-6 42 2 13 4 8 0 19-1 9-8 7 0 5zM248 2000l-109 1-30-4-12 1-16-1-12 4-21-1-17-4-15-9-15-17 0-7 3-10 0-16-4-22 0-43 5-13 0-26-4-37 3-20 3-2 5-1 27 1 10-2 30-1 16 1 40-4-1-1-38-4-19 1-14-2-18 2-12-2-26 0-5-6-1-7 3-10 7-3 57 4 17-2 20 1 12-3 12-1 38 4 26-4 20 1 34 4 3 1 2 20-1 4-4 3 6 4 1 4-3 25 2 138-2 56zM856 1951l0-8-4-3-3 1 0 6zM1168 1940l2-3-1-2-5-5-4 0-2 3 2 4 4 4zM1055 1881l26-2 27 1 36-3 41 4 24-2 12-2 24-1 8-4 2-9-1-50 3-68-2-28 2-12-4-33 2-16-2-35 2-10-1-34 0-18 5-27-4-51 3-56-3-20 0-18-2-15 6-41-4-20 1-26 2-21-3-49 2-99-4-28 4-25 0-18 3-14-4-38 2-17 0-32-5-55 4-41-3-29 2-40-2-30 1-16-2-38 4-80-2-23 1-60-2-16 2-43-4-26 3-19-2-40 4-31-1-54 2-56-4-66-3-18 5-34-4-6-8-4-29 2-14-1-12 2-12 1-26-2-15 2-31 0-48-2-34 5-47-5-11 0-14 4-35-3-35 2-30-4-27 1-21-2-16 4-43-2-53 3-18-3-54-1-48 4-40-2-38 3-12-3-16 1-22-2-15 2-17-5-27 3-16 0-4 3 3 89-4 78 2 32-2 34 4 18-3 57 5 53-6 46 3 49 0 65-3 27 4 32-4 29 0 18 3 60-3 20 3 42-3 31 2 35-2 29 2 25-2 71 3 23-5 33 4 32 1 25-2 15 3 93-4 23 2 65 3 35-5 109 2 26-1 16-3 13 0 15 5 33-3 43 3 17-5 57 1 47 5 40-2 15 1 34 3 4 4 2 14-1 18 2 16-2 18 3 44-2 16 2 24-2 29 3 21-2 23 1 20-2 15 1 41-2 15 2 50-2 26 3 57-2 24-3 69 4 15-2 17 0 14-3 14 4 32 0 20 3zM1235 1865l-14 1-25-6-15 4-18-3-18 2-22-2-40 3-64-4-15 2-28-1-19 3-25-4-31 5-41-3-27 1-28-1-13 0-39-2-18 3-48-3-38 2-50-1-28 2-62-2-17 1-25-3-82 5-5-3-1-9 2-16-2-13 5-26-2-20 2-30-1-22-3-14 1-31 2-13-1-32 2-42-1-14 0-15-3-23 3-33 1-32-4-83 4-37-2-60-3-21 3-82-2-24 4-21-1-13 2-14-2-18 2-50-2-21-5-16 5-36-2-24 2-53-2-35 2-15-2-48 3-21-1-53-2-26 2-44-2-13 2-12-1-37 2-18-4-34 5-31-6-33 3-27 0-43 1-12-2-36 0-45 2-31-3-73 4-36-2-37 3-3 15-1 17-2 34 2 24-3 22 3 15-2 32 2 24-1 56 2 32-2 23 4 17-3 40 3 19-3 56 0 56 2 29-6 28 4 27-2 29 2 23-3 53 5 29-2 22 3 13-3 33 1 14-2 22 4 19-2 25 1 5 2 2 26-3 20 1 23-2 56 2 16-2 15 3 56-2 56 4 44-5 33 2 33-2 43 2 33-1 22 2 13 0 13 2 20-3 20 1 15 3 15-3 21 2 15-3 17 3 23-4 54 2 14-3 21 5 19-3 20-1 22 2 80-2 31 4 44-2 39-2 14 3 59-4 21 1 39 2 16-2 13 2 11-2 12-1 20 4 25 1 27-4 27 0 25 2 19-3 42 3 51 3 15-4 21 0 17 2 26-1 13 0 19-2 21 0 36-3 20 4 57 3 18-3 12 1 30zM853 1837l40-4 20 0 31 2 23-2 24-1 33 4 17-2 46 1 16-1 30 3 19-3 17 1 15-2 20 1 6-2 3-7-2-36 2-29-5-39 0-16 3-12 0-34 2-16-3-20 3-32-2-16 1-26-1-20-3-8-5 11 0 17-2 15 4 57-3 24 2 14-1 26 3 18-3 29 0 16-2 15 3 24-2 37-18 3-15-2-16 1-30-3-48 1-38 2-12-1-34 4-42-5-21-1-13 3-27 1-28-3-12-4-4 2-55 5-64-3-37 3-20-3-52 0-48 2-13-1-34 4-12-3-17 0-31-3-16 2-13-2-12 2-3-4-2-29 1-27 3-16-1-18-2-24-4-7-2 7-1 22-2 20 2 35-1 44 2 4 3 3 52 2 39-2 16-4 36 3 68 0 19 2 45-3 52 3 37-1 14-3 13 3 12-1 28 4zM1224 1813l5-6-4-4-3 2-3 4 2 4zM211 1775l18-2 14-5-11-7-9-1-35 5-13-4-10-1-20 5-4 3 6 3 20 5 21-3zM1119 1772l16-17 9-14-13-17-11-12-4-1-4 2-18 16-10 12 5 7 14 8 12 15zM504 1771l17-16 11-15-19-27-8-8-4-1-7 5-22 34 3 4 13 10 11 12zM1164 1767l9-6 1-2-4-4-3-1-3 2-4 8zM218 1731l-7 1-30-1-21-4-27 4-36-5-29 0-35 5-26-2-4-2-2-14-1-78 3-18 1-17-1-11-2-6-1-15 1-21 2-8 2-24-4-16 1-54 6-29 0-13 20-5 15 0 54 2 18-2 37 1 33-3 27 4 23-4 14 2 3 2 1 7-2 2 2 3-2 16-1 48 1 39-1 37 3 29-5 27 4 65-2 24 2 28-3 3zM413 1690l3-9 2-14-1-16 1-28-1-24-4-23 0-12-1-1-7 80 4 40 3 7zM1127 1631l1-3-1-3-7 0-4 4zM729 1631l3-3-1-3-3-2-3 1-1 3 1 4zM413 1531l4-22 1-28-2-30 2-14-1-64 3-29-1-21-4-23 4-31 0-20-4-18 3-32-2-12 3-54-1-54 3-52-4-16-1-26 1-14-1-22 3-17-2-32 3-17-5-54 4-76-2-16-2-7-2-1-1 1-6 27 0 18 4 26-2 84 1 15-2 31 3 72-3 25 0 79-3 17 5 48-1 37 3 22-3 21 2 41-4 50 1 32-1 16 3 36 0 37-2 15 2 34zM812 1527l2-2-1-2-4-2-3 0-2 4zM1208 1502l3-10-3-12-3 12zM980 1484l1-4-4-2-2 0-3 2 1 3 3 2zM848 1479l2-2 0-2-5-3-2 1-1 2 3 3zM1208 1464l3-5 1-8-2-30-2-8-1 1-5 21 2 21zM217 1448l3-3-1-2-4-3-4 0-3 3 0 4 4 2zM639 1442l3-3 1-3-2-4-4-1-5 2-1 4 3 4zM961 1417l2-6 0-4-6-6-2 1-3 11 4 4zM1033 1412l4-4-4-3-4 3 0 3 2 2zM940 1408l1-6-4-1-2 2-1 4 3 2zM1208 1407l2-8-1-12 5-28-2-56-3-14 3-13-2-21 4-40-4-28 2-14 0-14 5-2-5-4-1-5 1-40-4-16 3-15-1-8-2-3-3 5-1 9 2 12-5 16 3 15-3 50 3 16-2 36 0 43 3 23-2 16-1 50 4 42zM771 1402l-2-6-2-1-4 1-1 3 2 2 4 2zM888 1400l2-1-1-10 2-9-2-2-2 1-5 4 0 13 2 3zM615 1400l-1-9-2-1-2 1-1 5 3 4zM871 1398l1-3-3-4-6 0-3 2 1 3zM929 1393l6-6 0-2-4 1-7 3 1 3zM236 1391l-23-3-28 3-28-3-37 0-12-1-48 1-53-1-3-4 3-18 24-1 49 1 13-2 35 4 15 0 13-4 17 2 16-2 38 0 21-4 4 2 2 4 0 19-5 5zM1116 1382l2-3-1-5-12-2-2 9zM249 1357l-44-4-17 1-13-3-18 3-46-2-94 4-16-3 0-20 6-30-1-27-5-27 4-24 0-24-3-12 0-12 3-20 0-34 4-18-4-45-5-12 1-24 0-2 3-1 20 2 13-1 23 3 32 0 43-5 24 3 64-3 22 0 6 3 4 50-3 23 1 17-3 35 0 51 2 18-2 70 3 17-2 19 2 26-1 6zM976 1354l2-3-1-4-2-2-6 1-2 2 0 3 5 3zM1105 1349l5-17-5-2-6 2-6 1 0 4zM1171 1333l1-12-1 0-1 2-4 8 2 3zM880 1334l3-2 0-3-3-2-3 0-4 2 0 3zM1152 1326l3-18-2-3-4-1-3 3 0 10 3 8zM1195 1323l2-3-1-4-3-4-2 1-2 7 3 3zM829 1319l4-4-3-7-3-3-7 0-4 3-1 3zM1128 1312l3-4-1-9-3-2-4 0-5 7 1 5 2 2zM968 1298l3-2 2-5-1-3-4 0-4 4zM1137 1295l3-12-5-6-3 1-1 3 3 7 0 7zM928 1287l1-3-1-2-9-7-6-1-1 2 1 3 11 7zM1077 1280l4-5-2-4-4 0-3 1 0 3 3 4zM960 1255l7-8 0-3-4 0-6 4-3 4 2 3zM923 1243l3-3 0-4-3-2-4 1-4 2 0 3 3 3zM1025 1238l4-3 0-4-2-3-4-1-4 2-1 6 2 2zM903 1235l1-4-3-6-2-2-3 1-2 4 1 4 4 3zM681 1228l10-4 9-7 17-8 26-17 17-10 11-9 26-15 12-5 19 8 19 14 12 5 1 3 5 1 8 7-5 5 1 2 11-3 11 7 16 5 18 12 11 4 0-6-4-8-24-37-6-15-13-22-54-86-13-25-11-15-3 0-21 28-5 12-10 16-9 18-9 10-5 14-24 38-6 14-18 23-21 39-1 7zM1013 1227l3-9 8-1 3-4-2-3-6-1-3-4 0-9 4-7 1-6-1-3-3 2-3 10-10 15 5 10-2 7 3 3zM995 1195l4-4-3-8-3-2-5 2-4 4-1 4 5 3zM968 1142l2-2 0-3-7-2-2 1 1 5zM579 1139l24-18 54-30 15-13 39-18 12-9 44-24 29-18 9-8-5-5-31-19-35-14-33-26-14-5-23-16-17-8-20-15-34-19-14-6 7 16 12 15 25 41 5 15 19 24 12 12 3 8-3 8-3-2-2 2 0 2 2 2-20 25-4 12-9 11-27 45-20 31-1 4zM1035 1131l1-2-9-20-29-42-5-15-2-13-5-2-23-37 6-15 22-30 5-15 12-17 5-15 24-31 3-10-5 1-14 7-2-10-2-1-2 0 0 6 6 6-16 15-35 17-14 9-4-5-8 4-5-1-6-1-4 2-3 13 2 0 5-5 9 0-18 13-11 6-33 13-16 15-13 5-18 13-13 7-4 5 9 8 2 5 5-1 15 10 24 11 30 21 68 38 23 15 3 5 6-1 8 3zM1076 1120l2-3-1-4-2-3-4-1-2 3 0 4 3 3zM1052 1119l3-3 2-5-2-5-4-1-3 2 0 12zM657 1103l4-3 2-4-7-1-4 0-2 5 3 3zM1109 1080l2-3 0-2-4-3-3 1-1 6zM1208 1052l4-16 0-17-1-18 2-17-1-32-2-13 0-20 4-19 1-17-5-46 2-17-3-19 2-21-1-17 3-31-3-23 3-28-3-41 1-36 3-16-4-56 4-41-5-26 3-10 0-30-2-33 2-16-2-33 3-22-4-53 4-20 1-33-3-15 0-29-6-4-38-1-42 2-21-4-16 3-35-2-36 3-30-2-47 1-17 3-27-3-52 2-40-2-27 2-6 3 14 3 23 1 12-2 16-1 51 4 36-3 18 3 30-2 64-1 24 3 24-2 26 1 24-2 38 3 25-2 6 2 1 15-2 31 5 46-3 20-1 31 3 41-3 18 3 13-4 32 4 15-1 17 2 11-5 22 3 40-4 56 3 16 0 14 2 22-3 55 3 16-3 23 2 14-1 36 3 18-2 22 1 15-2 15 1 17-4 23 5 36-3 25 2 16-2 23 1 44 2 12zM215 1042l2-3-2-3-14-1-2 2 3 3 6 2zM859 1040l2-1 0-3-4-2-3 1-3 5zM244 1015l-33-3-31 2-16-3-35 2-32-3-46 2-10-1-1-5-3-1-3 2-1 3-28 5-4-1 0-2 3-15 1-5 6-3 36 2 69-3 29 2 51-4 28 1 11-1 12 3 3 3 1 19-3 2zM1171 1010l3-3-6-4-2 1 0 4 2 2zM809 998l6-6 8-17 11-12 29-56 65-106 8-16 3 2 2-2-4-2 2-6-1-1-9 3-32 20-20 8-19 14-44 27-3 2-4-1-91-57-29-15-6-1-1 1 9 20 15 18 8 20 13 21 17 31 15 21 5 15 43 71zM993 994l3-3-2-3-6-1-3 4 0 2zM1087 988l1-4-2-4-6-3-4 0 0 3 5 6zM236 981l-24-1-4-1-11 2-65 0-73-4-50 0-4-2-1-14 2-10-1-16-4-16-1-20 5-3 1-3-1-4-5-4 1-61 5-35-5-50 0-25 5-26-3-13 1-12-1-12 4-3 18 0 41-5-30-5-31 0-4-3 0-35 4-21-2-22 3-17 0-20-5-19-1-9 1-23 4-20-1-92 2-8-3-13 4-27-3-25-3-8 0-37 6-3 52 3 10-1 46 1 40-3 18 0 19 4 21-3 22 2 12-1 2 1 2 2-2 16-2 4-16 3-27-2-45 6-23-6-48 3-29-2-27 1-15 4 10 3 69 2 45 0 18-5 45 5 21-3 22 6 2 3 3 24-3 44 2 17-2 19 4 41-5 33 4 24 0 18-3 24 6 28-4 53-23 5-25-6-12 1-46-2-20 2-18 0-32 0-16-2-44 7 66 6 10-1 101 0 17 0 19-4 19 3 4 2 0 18-3 4-33 0-18 2-22-1-28 1-54-2-18 6 6 4 12 1 54-4 86 5 15-1 4 3-1 34 1 38-2 22 2 15-3 49 5 42 2 30-4 19-2 75-3 3zM1021 970l2-10-2-2-3 1-2 5 3 4zM1041 962l3-6-1-3-3-1-3 3-1 4 2 2zM19 926l8-11 6-4-1-4-5 1-15 13 1 4zM187 882l3-3-1-3-5-3-7-1-3 1 1 4 8 4zM144 815l3-3-1-3-2-1-7 1-4 2 2 3 4 2zM984 812l-7-19-4-1-6 2-4 3 4 10 12 3 4 3zM1056 773l7-4 4-9 8-9-6-10-2-2-11-3-2 3 0 4 10 2 2 3-1 4-4 3-6 0-6-5-3 5 7 7 0 10zM951 761l1-5-1-6-3-3-5 1-3 3 0 4 7 6zM983 754l6-14-1-4-4 1-7 6-1 4 3 7zM1028 740l3-3 2-13-6-3-4 0-6 8 0 3 6 7zM1064 723l9-2 2-2-1-3-3-1-11 1-12 1-2 2zM413 723l2-10-3-9-1 11zM412 701l4-9 2-23-2-37 4-20-6-28 4-32-2-60 2-12-3-21-2-3-2 3-3 17 1 16-2 27 1 21-1 23 4 21-4 16 3 32-2 40zM945 691l7-3 2-3-7-5-10-4-4 0-2 1 1 8 7 5zM1019 672l13-1 0-4-3-2-6 0-6 2-2 5zM1120 663l5-4-6-6-3 2-1 4 2 4zM1071 627l4-3 0-3-8-5-4 1 0 3 4 5zM975 613l8-5-4-3-7 0-2 2 2 5zM768 596l9-4 4-9 1-7-1 0-5 11-11 5zM1305 595l2-4-1-4-5-4-3 1-2 5zM1029 546l2-2-4-5-4-1-2 5zM1183 530l3-2 0-3-2-2-3 0-4 5zM924 519l8-9 5-2 0-3-4 1-2 2-6 0-3 3-2 5zM1328 513l1-2-2-6-5-1-1 1 1 4zM880 480l2-11-3-1-4 8 2 3zM413 412l3-15-1-40 4-29-3-17-4-7-2 5-3 20 3 28 0 48 2 7zM845 389l3-1 1-4-9-8-3 0 0 4 4 8zM803 384l6-4-2-4-4-1-6 6 2 3zM759 371l3-3 0-5-2-3-5 2-4 3-1 4 3 3zM1001 354l2-7-3-2-3 0-1 6 3 3zM19 318l1-3-1-3-4-1-2 6 3 1zM1119 292l26-31-14-18-11-11-4-2-4 3-29 28 4 5 15 10 11 16 3 1zM504 292l32-31-4-6-13-12-14-18-2 0-3 2-26 34 19 20 7 10zM413 258l3-11 0-18 3-10 1-22-2-18 2-3 9-1 7-3-11-5-10-2-6 1-3 14 3 32 0 33zM172 231l-33 0-28-5-42 3-46-1-16 2-6-3 0-15 3-21 0-23 2-24 5 2 4-3-9-6-1-46 15 3 5-2-1-3-6-4-3-8-9-1-2-28 3-16 7-13 10-11 19-7 12 0 28-1 17 3 44-3 24 5 45 3 18-1 13-4 6 2 0 28 5 52-5 56 2 86-5 3-36 0-18-2zM53 212l13-5 6-11-7 1-19 4-1 4 2 4 2 3zM876 193l3-8-6-1-2 3-1 2zM32 189l4-2 0-8-1-3-8-6-4-7 6-10-1-5-3 0-2 4-1 9-4 10 4 9 2 8zM733 177l26-2 10-3-16-6-28-2-17 3-28-1-24 1-12 4-1 1 16 4 12 1 29-2 24 3zM525 177l62-3 25 2 12-1 7-3-11-5-32 2-13-2-46-2-21 1-13 4-17 1-8 2 7 3 18-2 20 4zM452 175l6-3-1-1-10-2-6 3 6 3zM181 167l3-2 0-2-5-8-6-4-2 2 4 12 2 2zM25 143l0-7-1-1-3 1-2 5zM1157 103l6-7-4-5-2-3 0 1-1 14zM153 99l3-4-3-2-3 0-3 3 0 3 2 1zM176 92l12-11-3-5-12 12zM797 80l12-5 4-10 0-2-4-2-5 0-4 3-2 7-5 6 2 3zM60 71l3-2 0-5-3-4-3 0-4 3 0 2 3 4zM16 68l4-4 12-1-3-6-12-1zM93 56l3-3-1-2-4-5-4 0-4 2 1 3 5 4zM1204 44l4-4-1-5-3-1-5 2-5 3 0 2 5 3zM997 43l3-2-1-4-3-3-4 0-3 3 0 4 3 2zM679 32l3-1 0-3-5-3-3 4 1 3zM120 32l2-1-1-6-1-2-3 0-3 4 0 2 2 3z"/></svg>';
  const dessous=boite('dessous'),tranche=boite('tranche'),papier=boite('papier'),teinte=boite('teinte'),pli=boite('pli');
  // Deux moitiés de livre, l'une derrière le texte, l'autre devant.
  const arriere=boite('reliure',dessous,tranche,papier,teinte),avant=boite('reliure',pli,...feuillets.map(f=>f[0]),plat,garde,...feuillets.map(f=>f[1]).reverse());
  const volume=boite('volume',arriere,feuille,avant),fond=boite('fond');
  arriere.ariaHidden=avant.ariaHidden='true';
  // Le dos, à gauche du plat : il fait face tant que le livre est sur l'étagère. Ses deux faces ne se recouvrent jamais, et chacune se cache quand elle se détourne.
  const dos=boite('face-dos'),penombre=boite('penombre');dos.ariaHidden='true';
  lecteur.append(fond,volume,...loge?[dos]:[]);
  // Adoucit la part [a, b] du mouvement : départ et arrivée sans à-coup.
  const part=(t,a,b)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*x*(x*(6*x-15)+10)};
  let mouvement=null;
  // Ce que le grand livre prend à l'icône : son plat, d'où l'on passe en fondu à la grande couverture, et ce qui dépasse à droite.
  const PLAT=(bouton?.dataset.plat||'170 50 790 950').split(' ').map(Number);
  let calque=null,depasse=null;
  const reprendre=()=>{
    const icone=!loge&&!calque&&bouton.querySelector('svg');if(!icone)return;
    const [g,h,d,b]=PLAT,morceau=(classe,x,l)=>{const s=icone.cloneNode(true);s.setAttribute('class',classe);s.setAttribute('viewBox',`${x} ${h} ${l} ${b-h}`);s.setAttribute('preserveAspectRatio','none');s.removeAttribute('style');for(const p of s.querySelectorAll('[fill]'))p.removeAttribute('fill');return s};
    const tranche='tranche' in bouton.dataset,x=tranche?d-60:d; // la tranche passe un peu sous le plat, d'où elle sort
    calque=morceau('calque',g,d-g);depasse=morceau('depasse',x,1000-x);
    Object.assign(depasse.style,{left:(x-g)/(d-g)*100+'%',width:(1000-x)/(d-g)*100+'%'});
    plat.append(calque);
    if(tranche)arriere.prepend(boite('sous-plat',depasse));else plat.append(depasse)};
  // Depuis l'étagère : le livre vient vers nous, pivote d'un quart de tour autour de son dos, s'ouvre, et l'on y entre. Les temps se chevauchent, pour un seul élan.
  const jouerDos=async(retour,{vw,vh,r,L,H,s0,l,h,cote})=>{
    const HC=H*1.028,sA=r.height/HC,E=r.width/sA,P=2.4*Math.max(vw,vh),x1=r.left+r.width-vw/2,y1=r.top+r.height/2-vh/2;
    for(const [n,v] of [['--l',l+'px'],['--h',h+'px'],['--z',1/s0]])volume.style.setProperty(n,v);
    Object.assign(dos.firstElementChild.style,{left:`calc(50% - ${E}px)`,top:`calc(50% - ${HC/2}px)`,width:E+'px',height:HC+'px'});
    const animations=[],N=72;
    const animer=(e,etape)=>{const a=e.animate(Array.from({length:N+1},(_,i)=>etape(i/N)),{duration:retour?RENTRER:SORTIR,fill:'both',direction:retour?'reverse':'normal'});a.pause();animations.push(a)};
    const leve=t=>part(t,.06,.54),ouvre=t=>part(t,.42,.88),entre=t=>part(t,.56,1),angle=t=>90*(1-part(t,.1,.56)),tire=t=>Math.sin(Math.PI*Math.min(1,t/.42))**2;
    const corps=t=>{const a=leve(t),e=entre(t),s=(Math.sqrt(sA)*(1-a)+Math.sqrt(s0)*a)**2*s0**-e*(1+.1*tire(t)*(1-a)),g=angle(t);
      return`translate3d(${x1*(1-a)+cote*ouvre(t)*(1-e)}px,${y1*(1-a)}px,0px) perspective(${P}px) translateZ(${-L/2*s*Math.sin(g*Math.PI/180)}px) rotateX(${-5*tire(t)}deg) rotateY(${g}deg) scale3d(${s},${s},${s})`};
    animer(volume,t=>({transform:corps(t)}));
    animer(dos,t=>({transform:corps(t)+` translateX(${-L/2}px) rotateY(-90deg)`}));
    animer(penombre,t=>({opacity:Math.sin(angle(t)*Math.PI/180)*.8}));
    const tourner=([recto,verso],avance)=>[[recto,0],[verso,180]].forEach(([e,d])=>animer(e,t=>({transform:`translateX(${l/2}px) perspective(${5*l}px) translateX(${-l/2}px) rotateY(${d-180*avance(t)}deg)`})));
    tourner([plat,garde],ouvre);
    feuillets.forEach((f,i)=>{const r=FEUILLETS-1-i;tourner(f,t=>part(t,.48+.045*r,.91+.03*r))});
    for(const e of [pli,teinte])animer(e,t=>({opacity:1-entre(t)}));
    animer(fond,t=>({opacity:part(t,.1,.5)}));
    animer(lecteur,t=>({opacity:Math.min(1,t/.02)}));
    animer(bouton,t=>({opacity:t<.02?1:0}));
    for(const e of [feuille.querySelector('header'),feuille.querySelector('.molette'),de])if(e)animer(e,t=>({opacity:part(t,.8,1)}));
    lecteur.classList.add('anime');
    await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
    for(const a of animations)a.play();
    await Promise.all(animations.map(a=>a.finished.catch(()=>{})));
    return()=>{lecteur.classList.remove('anime');for(const a of animations)a.cancel()}};
  const jouer=async retour=>{
    if(calme.matches){
      const a=lecteur.animate([{opacity:0},{opacity:1}],{duration:200,direction:retour?'reverse':'normal',fill:'both'});
      await a.finished.catch(()=>{});return()=>a.cancel()}
    reprendre();
    const vw=lecteur.clientWidth,vh=lecteur.clientHeight,r=(!loge&&bouton.querySelector('svg')||bouton).getBoundingClientRect();
    // La place du plat de l'icône sur l'écran.
    const [g,ht,d,bs]=loge?[0,0,1000,1000]:PLAT,b={left:r.left+r.width*g/1000,top:r.top+r.height*ht/1000,width:r.width*(d-g)/1000,height:r.height*(bs-ht)/1000};
    // La page de droite couvre et dépasse un peu l'écran quand le livre est grand ouvert ; fermé, le livre tient à l'aise au milieu.
    const L=1.08*Math.max(vw,vh*RATIO),H=L/RATIO,s0=Math.min(.74*vh/H,.8*vw/L),l=L*s0,h=H*s0,sx=b.width/L/1.026,sy=b.height/H/1.028; // le plat déborde un peu de la page
    if(loge)return jouerDos(retour,{vw,vh,r,L,H,s0,l,h,cote:Math.max(0,Math.min(l/2,(vw-l)/2-14))});
    const x1=b.left+b.width/2-vw/2-.013*L*sx,y1=b.top+b.height/2-vh/2,cote=Math.max(0,Math.min(l/2,(vw-l)/2-14));
    for(const [n,v] of [['--l',l+'px'],['--h',h+'px'],['--z',1/s0]])volume.style.setProperty(n,v);
    const animations=[],duree=retour?FERMER:OUVRIR;
    const animer=(e,etape)=>{const a=e.animate(Array.from({length:PAS+1},(_,i)=>etape(i/PAS)),{duration:duree,fill:'both',direction:retour?'reverse':'normal'});a.pause();animations.push(a)};
    // Les trois temps se chevauchent : le livre vient (leve), s'ouvre (ouvre), et l'on y entre (entre).
    const leve=t=>part(t,.05,.43),ouvre=t=>part(t,.24,.8),entre=t=>part(t,.46,1);
    animer(volume,t=>{const a=leve(t),e=entre(t),s=s1=>(Math.sqrt(s1)*(1-a)+Math.sqrt(s0)*a)**2*s0**-e;
      return{transform:`translate3d(${x1*(1-a)+cote*ouvre(t)*(1-e)}px,${y1*(1-a)}px,0) scale(${s(sx)},${s(sy)})`}});
    if(calque)animer(calque,t=>({opacity:1-part(t,.06,.24)}));
    if(depasse&&'tranche' in bouton.dataset)animer(depasse,t=>({transform:`translateX(${-27*leve(t)}%)`}));
    const tourner=([recto,verso],avance)=>[[recto,0],[verso,180]].forEach(([e,d])=>animer(e,t=>({transform:`translateX(${l/2}px) perspective(${5*l}px) translateX(${-l/2}px) rotateY(${d-180*avance(t)}deg)`})));
    tourner([plat,garde],ouvre);
    feuillets.forEach((f,i)=>{const r=FEUILLETS-1-i;tourner(f,t=>part(t,.32+.055*r,.86+.04*r))});
    for(const e of [pli,teinte])animer(e,t=>({opacity:1-entre(t)}));
    animer(fond,t=>({opacity:part(t,.02,.34)}));
    animer(lecteur,t=>({opacity:Math.min(1,t/.06)}));
    animer(bouton,t=>({opacity:t<.06?1:Math.max(0,1-(t-.06)/.03)}));
    for(const e of [feuille.querySelector('header'),feuille.querySelector('.molette'),de])if(e)animer(e,t=>({opacity:part(t,.74,1)}));
    lecteur.classList.add('anime');
    // Deux images pour tout peindre avant de partir : sinon l'iPhone saute le début.
    await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
    for(const a of animations)a.play();
    await Promise.all(animations.map(a=>a.finished.catch(()=>{})));
    return()=>{lecteur.classList.remove('anime');for(const a of animations)a.cancel()}};
  // --- Le signet : la place du lecteur dans chaque œuvre, gardée sur l'appareil (localStorage « lecture-<codex> ») ---
  // {d: l'œuvre lue en dernier, o: {œuvre: {o: œuvre, l: lieu, p: [chemin du bloc en haut de l'écran, part déjà passée, écart], h: 1 si c'est le dé qui y a mené}}}.
  // Un bloc et une part, non des pixels : la place reste juste si la taille du texte ou l'écran change.
  // Un fragment tiré, ou une œuvre ouverte par le dé, ne déplace pas le signet, sauf si l'on y lit plus de deux écrans, ou s'il n'y en avait pas encore.
  const texte=$('chapitre')||$('livre'),retenus={};
  let tirages=0,provisoire=false,depart=null,attente=null,pose=null,minuterie=0;
  const registre=()=>typeof prises.codex==='function'?prises.codex():prises.codex;
  const lireSignets=()=>{const c=registre();if(!c)return null;
    try{const r=JSON.parse(localStorage.getItem('lecture-'+c));if(r?.o)return r}catch{}
    return retenus[c]??={o:{}}};
  const ecrireSignets=r=>{const c=registre();retenus[c]=r;try{localStorage.setItem('lecture-'+c,JSON.stringify(r))}catch{}};
  const lit=()=>!!prises.ou&&lecteur.classList.contains('lit')&&!!texte.firstChild;
  // Pendant que le livre bouge, la page est réduite : les mesures sont ramenées à sa vraie taille.
  const echelle=()=>page.getBoundingClientRect().height/page.offsetHeight||1;
  // Par page, le texte garde sa place sous l'en-tête, même retiré (molette.js, epurer) : c'est de là que l'on compte.
  const haut0=()=>(texte.offsetParent===page?texte.offsetTop:texte.offsetTop-page.offsetTop)+(lecteur.classList.contains('par-page')?parseFloat(page.style.marginTop)||0:0);
  const reperer=()=>{
    const k=echelle(),base=texte.getBoundingClientRect().top,y=page.scrollTop-haut0(),chemin=[];
    if(y<=0)return[[],0,0];
    let e=texte;
    for(;;){
      const i=[...e.children].findIndex(x=>{const r=x.getBoundingClientRect();return r.height&&(r.bottom-base)/k>y});
      if(i<0)break;
      e=e.children[i];chemin.push(i);
      if((e.getBoundingClientRect().top-base)/k>=y||![...e.children].some(x=>!/^(inline|none|contents|ruby)/.test(getComputedStyle(x).display)))break}
    if(!chemin.length)return[[],0,y];
    const r=e.getBoundingClientRect(),d=y-(r.top-base)/k,h=r.height/k;
    return d>0&&d<=h?[chemin,+(d/h).toFixed(4),0]:[chemin,0,Math.round(d)]};
  // Lecture par page : molette.js s'aligne sur une ligne, et prévient (« recalee ») quand le texte change de taille sans que le lecteur ait bougé.
  const aligner=()=>lecteur.dispatchEvent(new Event('placee'));
  lecteur.addEventListener('recalee',e=>{if(pose&&Math.abs(pose.y-e.detail)<2)pose.y=page.scrollTop});
  const placer=s=>{
    const [chemin,part,ecart]=s.p,k=echelle(),base=texte.getBoundingClientRect().top;let e=texte;
    for(const i of chemin){if(!e.children[i])break;e=e.children[i]}
    const r=e.getBoundingClientRect();
    page.scrollTop=chemin.length||ecart?haut0()+(r.top-base+part*r.height)/k+ecart:0;
    aligner();pose={s,y:page.scrollTop}};
  // Quand les polices arrivent ou que le livre a fini de s'ouvrir, la page se remet à sa place si l'on n'a pas bougé.
  const replacer=()=>{if(pose&&lecteur.open&&lit()&&Math.abs(page.scrollTop-pose.y)<2)placer(pose.s)};
  const enregistrer=()=>{
    clearTimeout(minuterie);minuterie=0;
    if(!lecteur.open||mouvement||!lit())return;
    const ici=prises.ou();if(!ici)return;
    const y=page.scrollTop,r=lireSignets(),[o,l]=ici,d=r.o[r.d];
    depart??=y;
    if(provisoire&&y-depart>2*page.clientHeight)provisoire=false;
    if(provisoire){
      if(d&&!d.h||r.o[o]&&!r.o[o].h)return;
      if(d)delete r.o[r.d]}
    r.d=o;r.o[o]={o,l,p:reperer(),...provisoire&&{h:1}};
    ecrireSignets(r)};
  const memeLieu=(s,ici)=>!!s&&!!ici&&JSON.stringify([s.o,s.l])===JSON.stringify(ici);
  // Un nouveau texte vient d'être mis dans la page : si c'est celui du signet, on y reprend sa place.
  if(texte)new MutationObserver(()=>{
    if(!prises.ou)return;
    provisoire=tirages>0;depart=attente=pose=null;
    const ici=lit()&&prises.ou(),s=ici&&lireSignets()?.o[ici[0]];
    if(!provisoire&&memeLieu(s,ici)&&!texte.querySelector('mark,.vise')){if(lecteur.open)placer(s);else attente=s}
    enregistrer()}).observe(texte,{childList:true});
  page.addEventListener('scroll',()=>{minuterie||=setTimeout(enregistrer,350)},{passive:true});
  lecteur.addEventListener('click',()=>{if(minuterie)enregistrer()},true); // avant qu'un bouton ne change de page
  addEventListener('pagehide',enregistrer);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)enregistrer()});
  // Montre l'œuvre (par défaut la dernière lue) là où on l'avait laissée : une promesse, ou false s'il n'y a pas de signet.
  const revenir=o=>{
    const r=prises.aller&&lireSignets(),s=r&&r.o[o??r.d];
    return s?Promise.resolve(prises.aller(s.o,s.l)):false};
  // La même chose, en ouvrant le livre ; si le texte tarde, il paraîtra dans la page.
  const rouvrir=()=>{
    const p=revenir();
    if(p)Promise.race([p.catch(()=>{}),new Promise(f=>setTimeout(f,700))]).then(()=>ouvrir());
    return!!p};
  // Ce que montre faire() vient du dé.
  const auHasard=async faire=>{tirages++;try{await faire()}finally{tirages--}};
  let haut=0,clavier=false;
  // Le bouton reprend le focus à la fermeture ; son cadre n'est montré qu'à qui se sert du clavier, jamais après un appui.
  addEventListener('keydown',()=>{clavier=true;bouton?.closest('button').classList.remove('sans-cadre')},true);
  addEventListener('pointerdown',()=>{clavier=false},true);
  let premiere;const ouverte=new Promise(f=>{premiere=f});
  const ouvrir=async regler=>{
    if(lecteur.open||mouvement)return;
    haut=scrollY;
    // Sans la barre de défilement du module, là où elle prend de la place ; sa place reste réservée.
    if(innerWidth>racine.clientWidth)Object.assign(racine.style,{overflow:'hidden',scrollbarGutter:'stable'});
    mouvement=true;
    lecteur.showModal();lecteur.focus({preventScroll:true});regler?.();if(attente){placer(attente);attente=null}
    aligner();
    document.fonts?.ready.then(replacer);
    (await jouer(false))();mouvement=null;replacer();enregistrer();premiere()};
  const fermer=async()=>{
    if(!lecteur.open||mouvement)return;
    enregistrer();mouvement=true;page.dataset.y=page.scrollTop;prises.depart?.();
    if(scrollY!==haut)scrollTo({top:haut,behavior:'instant'}); // le module, tel qu'on l'avait laissé
    const finir=await jouer(true);
    const vise=bouton.closest('button'); // dans la bibliothèque, « bouton » est le dos du livre, à l'intérieur du vrai bouton
    vise.classList.toggle('sans-cadre',!clavier);
    if(lecteur.open)lecteur.close();finir();mouvement=null;vise.focus({preventScroll:true});vise.classList.toggle('sans-cadre',!clavier);
    vise.addEventListener('blur',e=>e.currentTarget.classList.remove('sans-cadre'),{once:true});
    prises.ferme?.()};
  $('refermer').addEventListener('click',fermer);
  // La maison ramène à la bibliothèque, ou à la chambre du graveur pour les dictionnaires. Là où refermer le livre y mène déjà, elle prend la place de la croix.
  // Ailleurs (Which DR ?, page d'un module ouverte par son adresse), la croix rend la page du dessous, et la maison est à côté.
  const MAISON='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path d="M2.8 11.8Q8.2 8.3 12 3.6Q15.8 8.3 21.2 11.8M5.5 10.2Q5.8 15 5.5 20.3H18.5Q18.2 15 18.5 10.2M9.9 20.2V15.2Q10 13.2 12 13.1Q14 13.2 14.1 15.2V20.2"/></svg>';
  const etude=!!page.querySelector('.littre-texte'),menu=document.querySelector('a.menu'),seule=!loge&&!etude,maison=seule?document.createElement('button'):$('refermer'),ou=etude?'Revenir à la chambre':'Revenir à la bibliothèque';
  Object.assign(maison,{innerHTML:MAISON,title:ou,ariaLabel:ou});
  if(seule&&menu){ // l'aperçu de Which DR n'a pas de menu où aller
    Object.assign(maison,{type:'button',id:'maison'});$('refermer').before(maison);
    maison.addEventListener('click',()=>{if(!mouvement){enregistrer();menu.click()}})}
  lecteur.addEventListener('cancel',e=>{if(e.target===lecteur){e.preventDefault();fermer()}});
  lecteur.addEventListener('close',()=>{racine.style.overflow=racine.style.scrollbarGutter=''});
  const brancher=p=>{Object.assign(prises,p);de.hidden=!prises.tirer};
  if(loge)self.livre={brancher,fermer,async ouvrir(tranche,rang,couverture){
    if(lecteur.open||mouvement)return;
    bouton=tranche;
    plat.replaceChildren(document.importNode(couverture,true),penombre);dos.replaceChildren(document.importNode(tranche,true));
    lecteur.style.setProperty('--cuir',couverture.style.getPropertyValue('--cuir'));
    if(rang==null||!prises.oeuvre){$('codex').click();return}
    // L'œuvre cherchée est déjà là quand le livre s'ouvre ; si elle tarde, elle paraîtra dans la page.
    await Promise.race([rang.debut>=0?auHasard(()=>prises.oeuvre(rang)):prises.oeuvre(rang),new Promise(f=>setTimeout(f,700))]);
    ouvrir(()=>{page.scrollTop=0})}};
  return{ouvrir,fermer,brancher,reprendre:revenir,rouvrir,ouverte}};
