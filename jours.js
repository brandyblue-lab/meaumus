// La navigation par jours, commune au carnet (/carnet) et aux Xeets : la frise des jours en haut de l'écran, et le calendrier.
// Un jour s'écrit partout '2026-12-25'. À charger dans le <head>, après encre.js.
//   jours.frise({nom, liste, plein, choisir})     liste() : les jours, du plus ancien au plus récent ; plein(jour) : y a-t-il un texte ? ;
//                                                 choisir(jour) : la roue s'est arrêtée sur un autre jour.   -> {aller(jour), refaire(jour)}
//   jours.calendrier({plein, ouvert, min, max, choisir})   ouvert(jour) : peut-on le choisir ? ; min(), max() : les bornes.   -> {ouvrir(jour)}
//   jours.fenetre(dialog)                         ouvre et ferme un <dialog class="fenetre"> en fondu.   -> {ouvrir(), fermer()}
//   jours.aujourdhui(), jours.de(date), jours.long(jour), jours.court(jour), jours.heure(date)
self.jours=(()=>{
document.head.insertAdjacentHTML('beforeend',`<style>
/* La frise : une roue de jours vue par la tranche, comme celle d'Imperatores et d'Hellenes. Le doigt fait défiler #rouleau, invisible ; le script peint les jours. */
/* La flèche du menu tient dans la même bande, à gauche : la frise lui laisse sa place, et autant à droite pour rester centrée. */
.a-frise .menu.menu{position:fixed;top:calc(1px + env(safe-area-inset-top))}
#frise{position:fixed;z-index:1;inset:0 50px auto;height:calc(54px + env(safe-area-inset-top));padding-top:env(safe-area-inset-top)}
#frise::before{content:'';position:absolute;inset:0 -50px -14px;background:var(--bg);-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent);pointer-events:none}
#noms{position:relative;height:54px;overflow:hidden;pointer-events:none}
#noms::after{content:'';position:absolute;left:50%;bottom:6px;width:1px;height:9px;background:var(--ink)}
#noms>span{position:absolute;left:50%;top:11px;display:block;white-space:nowrap;font-size:16px;line-height:24px;font-style:italic;color:var(--ink);will-change:transform,opacity}
/* Sous un jour vide, un trait ; sous un jour écrit, un point. */
#noms>span::after{content:'';position:absolute;left:50%;top:29px;width:1px;height:5px;background:currentColor}
#noms>span.plein::after{top:28px;margin-left:-2px;width:5px;height:5px;border-radius:50%}
#rouleau{position:absolute;inset:env(safe-area-inset-top) 0 0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;cursor:grab;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
#rouleau::-webkit-scrollbar{display:none}
#rouleau.libre{scroll-snap-type:none}#rouleau.tenu{cursor:grabbing}
#rouleau i{flex:none;height:54px;scroll-snap-align:center}#rouleau b{flex:none;height:54px}
#rouleau:focus{outline:0}#rouleau:focus-visible{outline:1px solid var(--ink);outline-offset:-3px;border-radius:4px}
/* Une fenêtre et son ombre. */
.fenetre{width:min(22em,calc(100vw - 24px));max-height:calc(100dvh - 32px);overflow:auto;padding:18px;border:1px solid rgb(var(--trait)/.35);border-radius:4px;background:var(--panneau);color:var(--ink);font:17px/1.5 var(--police)}
.fenetre:focus{outline:0}.fenetre::backdrop{background:none}
.fenetre-ombre{position:fixed;inset:0;z-index:50;background:var(--ombre);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .3s ease-out,visibility 0s .3s}
.fenetre-ombre.la{opacity:1;visibility:visible;transition:opacity .45s ease-out}
/* Le calendrier. */
#calendrier button{position:relative;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:22px;background:none;color:inherit;font:inherit;cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#calendrier button:focus{outline:0}#calendrier button:focus-visible{outline:2px solid var(--ink);outline-offset:-1px}
#calendrier header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
#calendrier header button{height:44px;color:var(--soft)}
#calendrier header button[data-pas]{width:44px;display:grid;place-items:center}
#calendrier header button:disabled{opacity:.25;cursor:default}
#calendrier header svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
#calendrier #mois{padding:0 14px;font-size:20px;color:var(--ink)}
#mois::after{content:'';display:inline-block;width:5px;height:5px;margin:0 0 4px 9px;border:solid var(--soft);border-width:0 1px 1px 0;transform:rotate(45deg)}
#cases{display:grid;grid-template-columns:repeat(7,1fr);justify-items:center;min-height:300px;align-content:start}
#cases.annee{grid-template-columns:repeat(3,1fr);row-gap:14px;padding-top:14px}
#cases small{font-size:14px;line-height:28px;font-style:italic;color:var(--soft)}
#cases button{width:42px;height:44px;line-height:42px;font-size:18px;color:var(--soft)}
#cases.annee button{width:88px;height:52px;line-height:50px}
#cases button.plein{color:var(--ink);font-weight:500}
#cases button.plein::after{content:'';position:absolute;left:50%;bottom:6px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:currentColor}
#cases button:disabled{opacity:.34;cursor:default}
#cases button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
#cases button[aria-current]{box-shadow:inset 0 0 0 1px rgb(var(--trait)/.55)}
@media(hover:hover){#cases button:not(:disabled,[aria-pressed=true]):hover{background:rgb(var(--trait)/.14)}#calendrier header button:not(:disabled):hover{color:var(--ink)}}
</style>`);
const calme=matchMedia('(prefers-reduced-motion: reduce)');
const jouer=(e,etapes,duree,delai=0)=>calme.matches?Promise.resolve():e.animate(etapes,{duration:duree,delay:delai,easing:'cubic-bezier(.22,.8,.3,1)',fill:'backwards'}).finished.catch(()=>{});
// Les jours sont comptés en temps universel, pour que l'heure d'été n'en saute aucun ; « aujourd'hui » est celui de l'appareil.
const deux=n=>String(n).padStart(2,'0');
const de=d=>`${d.getFullYear()}-${deux(d.getMonth()+1)}-${deux(d.getDate())}`;
const aujourdhui=()=>de(new Date());
const utc=j=>new Date(j+'T00:00:00Z');
const plus=(j,n)=>{const d=utc(j);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const format=o=>{const f=new Intl.DateTimeFormat('fr-FR',{timeZone:'UTC',...o});return j=>f.format(utc(j)).replace(/(^|\s)1 /,'$11er ')};
const long=format({weekday:'long',day:'numeric',month:'long',year:'numeric'}),jourMois=format({day:'numeric',month:'long'}),abrege=format({day:'numeric',month:'short',year:'numeric'}),moisAn=format({month:'long',year:'numeric'}),moisSeul=format({month:'long'});
const court=j=>j.slice(0,4)===aujourdhui().slice(0,4)?jourMois(j):abrege(j);
const heure=d=>`${d.getHours()}\u00a0h\u00a0${deux(d.getMinutes())}`;

let ombre=null;
const fenetre=d=>{
  if(!ombre){ombre=document.createElement('div');ombre.className='fenetre-ombre';document.body.append(ombre)}
  let part=false;
  const fermer=async()=>{
    if(!d.open||part)return;part=true;ombre.classList.remove('la');
    const a=calme.matches?null:d.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(8px)'}],{duration:220,easing:'ease-out',fill:'forwards'});
    if(a)await a.finished.catch(()=>{});
    d.close();a?.cancel();part=false};
  d.addEventListener('cancel',e=>{e.preventDefault();fermer()});
  d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)fermer()});
  return{fermer,ouvrir(){if(d.open)return;d.showModal();d.focus();ombre.classList.add('la');
    jouer(d,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],450)}}};

// #rouleau défile comme n'importe quelle page (inertie et arrêt sur un jour viennent du navigateur) ; les jours, eux, sont peints
// sur un cylindre d'après sa position. Seuls ceux que l'on voit existent : la frise peut couvrir des années.
const frise=({nom,liste,plein,choisir})=>{
  const PAS=116;
  document.querySelector('main').insertAdjacentHTML('beforebegin',`<div id="frise" hidden><div id="noms" aria-hidden="true"></div><div id="rouleau" role="slider" tabindex="0" aria-label="${nom}" aria-valuemin="1"></div></div>`);
  const cadre=document.getElementById('frise'),noms=document.getElementById('noms'),rouleau=document.getElementById('rouleau');
  let l=[],courant=null,R=1,image=0,mouvement=0,repos=0,doigt=false,prise=null,redresse=-1;
  const vus=new Map();
  const borne=i=>Math.min(l.length-1,Math.max(0,i)),proche=x=>borne(Math.round(x/PAS));
  const peindre=()=>{
    image=0;const s0=rouleau.scrollLeft,portee=R*1.42,debut=Math.max(0,Math.ceil((s0-portee)/PAS)),fin=Math.min(l.length-1,Math.floor((s0+portee)/PAS));
    for(const [i,e] of vus)if(i<debut||i>fin){e.remove();vus.delete(i)}
    for(let i=debut;i<=fin;i++){
      let e=vus.get(i);
      if(!e){e=document.createElement('span');e.textContent=court(l[i]);e.ecrit=plein(l[i]);e.classList.toggle('plein',e.ecrit);noms.append(e);vus.set(i,e)}
      const s=i*PAS-s0,a=s/R,cos=Math.cos(a),n=Math.max(0,1-Math.abs(s)/46);
      e.style.transform=`translateX(${(R*Math.sin(a)).toFixed(2)}px) translateX(-50%) scaleX(${cos.toFixed(3)})`;
      e.style.opacity=((e.ecrit?.7:.42)*cos**1.7*(1-n)+(e.ecrit?1:.78)*n).toFixed(3)}};
  const repeindre=()=>{image||=requestAnimationFrame(peindre)};
  const dire=()=>{const i=proche(rouleau.scrollLeft);if(!l[i])return;
    rouleau.setAttribute('aria-valuemax',l.length);rouleau.setAttribute('aria-valuenow',i+1);rouleau.setAttribute('aria-valuetext',long(l[i]))};
  const stopper=()=>{cancelAnimationFrame(mouvement);mouvement=0;rouleau.classList.remove('libre')};
  const garnir=()=>{
    l=liste();for(const e of vus.values())e.remove();vus.clear();R=noms.clientWidth/2;
    // Les marges suivent la largeur de la frise : les crans restent au droit des centres.
    const cran=(b,w)=>{const e=document.createElement(b);e.style.width=w;return e};
    rouleau.replaceChildren(cran('b',`calc(50% - ${PAS/2}px)`),...l.map(()=>cran('i',PAS+'px')),cran('b',`calc(50% - ${PAS/2}px)`))};
  const poser=i=>{rouleau.scrollLeft=i*PAS;peindre();dire()};
  const glisser=(i,duree,fini)=>{
    stopper();clearTimeout(repos);rouleau.classList.add('libre');
    const from=rouleau.scrollLeft,but=i*PAS,t0=performance.now();
    const pas=t=>{
      const p=calme.matches?1:Math.min(1,Math.max(0,(t-t0)/duree)),q=p<.5?4*p**3:1-(2-2*p)**3/2;
      rouleau.scrollLeft=from+(but-from)*q;peindre();
      if(p<1){mouvement=requestAnimationFrame(pas);return}
      stopper();dire();fini?.()};
    mouvement=requestAnimationFrame(pas)};
  const duree=(a,b)=>Math.min(1150,380+110*Math.abs(a-b));
  // La roue est arrêtée sur un jour : la page suit.
  const arrivee=()=>{
    if(doigt||prise||mouvement||cadre.hidden||cadre.inert)return;
    const i=proche(rouleau.scrollLeft);
    // Un seul redressement par jour : si le navigateur tient à un autre arrêt, on ne se dispute pas avec lui.
    if(Math.abs(i*PAS-rouleau.scrollLeft)>3&&redresse!==i){redresse=i;glisser(i,260,arrivee);return}
    redresse=-1;dire();
    if(l[i]&&l[i]!==courant){courant=l[i];choisir(l[i])}};
  const attendre=()=>{clearTimeout(repos);repos=setTimeout(arrivee,150)};
  rouleau.addEventListener('scroll',()=>{if(mouvement)return;repeindre();attendre()},{passive:true});
  rouleau.addEventListener('touchstart',()=>{doigt=true;if(mouvement)stopper()},{passive:true});
  for(const t of ['touchend','touchcancel'])rouleau.addEventListener(t,e=>{doigt=e.touches.length>0;attendre()},{passive:true});
  // À la souris : on tire la roue, elle file un peu quand on la lâche.
  rouleau.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button)return;
    stopper();clearTimeout(repos);prise={x:e.clientX,de:rouleau.scrollLeft,v:0,t:e.timeStamp,dx:e.clientX,tire:false};rouleau.setPointerCapture(e.pointerId)});
  rouleau.addEventListener('pointermove',e=>{
    if(!prise)return;
    if(!prise.tire){if(Math.abs(e.clientX-prise.x)<4)return;prise.tire=true;rouleau.classList.add('libre','tenu')}
    const dt=Math.max(1,e.timeStamp-prise.t);prise.v=.6*prise.v+.4*(prise.dx-e.clientX)/dt;prise.dx=e.clientX;prise.t=e.timeStamp;
    rouleau.scrollLeft=prise.de+prise.x-e.clientX;repeindre()});
  let tiree=false;
  const lacher=e=>{
    if(!prise)return;const p=prise;prise=null;rouleau.classList.remove('tenu');tiree=p.tire;
    if(!p.tire){attendre();return}
    const elan=e.timeStamp-p.t<80?p.v*260:0;
    glisser(proche(rouleau.scrollLeft+elan),Math.min(1000,360+Math.abs(elan)*.6),arrivee)};
  rouleau.addEventListener('pointerup',lacher);rouleau.addEventListener('pointercancel',lacher);
  // Un appui sur un jour voisin l'amène au centre.
  rouleau.addEventListener('click',e=>{
    if(tiree){tiree=false;return}
    const x=e.clientX-noms.getBoundingClientRect().left-R,i=proche(rouleau.scrollLeft+R*Math.asin(Math.max(-.99,Math.min(.99,x/R))));
    glisser(i,duree(i,proche(rouleau.scrollLeft)),arrivee)});
  let vise=null,finVise=0;
  rouleau.addEventListener('keydown',e=>{
    const i=vise??proche(rouleau.scrollLeft),j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,PageDown:i+30,PageUp:i-30,Home:0,End:l.length-1}[e.key];
    if(j===undefined)return;e.preventDefault();
    vise=borne(j);clearTimeout(finVise);finVise=setTimeout(()=>{vise=null},700);
    glisser(vise,260,attendre)});
  const rang=j=>{const i=l.indexOf(j);return i<0?l.length-1:i};
  new ResizeObserver(()=>{if(!cadre.hidden&&l.length){R=noms.clientWidth/2;repeindre()}}).observe(noms);
  let largeur=innerWidth;addEventListener('resize',()=>{if(innerWidth!==largeur){largeur=innerWidth;if(!cadre.hidden&&courant){stopper();poser(rang(courant))}}});
  return{
    cadre,
    // La page a choisi un jour : la roue tourne jusqu'à lui.
    aller(j){
      courant=j;
      if(cadre.hidden){
        cadre.hidden=false;document.body.classList.add('a-frise');garnir();
        const i=rang(j);rouleau.scrollLeft=(i>=9?i-9:borne(i+9))*PAS;peindre();
        jouer(cadre,[{opacity:0},{opacity:1}],600,300);glisser(i,1500);return}
      if(rang(j)!==proche(rouleau.scrollLeft)||mouvement){const i=rang(j);glisser(i,duree(i,proche(rouleau.scrollLeft)))}},
    // Les jours ont changé : la frise est refaite, sans bouger.
    refaire(j){courant=j;if(cadre.hidden)return;stopper();clearTimeout(repos);garnir();poser(rang(j))}}};

const calendrier=({plein,ouvert,min,max,choisir})=>{
  document.body.insertAdjacentHTML('beforeend',`<dialog id="calendrier" class="fenetre" tabindex="-1" aria-label="Calendrier"><header>
<button type="button" data-pas="-1"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 3.5L6 10l6.5 6.5"/></svg></button>
<button type="button" id="mois" aria-live="polite"></button>
<button type="button" data-pas="1"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 3.5L14 10l-6.5 6.5"/></svg></button></header><div id="cases"></div></dialog>`);
  const d=document.getElementById('calendrier'),titre=d.querySelector('#mois'),cases=d.querySelector('#cases'),[avant,apres]=d.querySelectorAll('[data-pas]'),f=fenetre(d);
  let vu='',choisi='',annee=false; // vu : le mois montré, '2026-12'
  const bouton=(texte,nom,valeur,o)=>{const b=document.createElement('button');b.type='button';b.textContent=texte;b.value=valeur;b.setAttribute('aria-label',nom);
    b.className=o.plein?'plein':'';b.disabled=!o.ouvert;b.setAttribute('aria-pressed',!!o.choisi);if(o.present)b.setAttribute('aria-current','date');return b};
  const decaler=n=>{const t=+vu.slice(0,4)*12+ +vu.slice(5)-1+n;return`${String(Math.floor(t/12)).padStart(4,'0')}-${deux(t%12+1)}`};
  const nbJours=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate();
  const montrer=()=>{
    const a=vu.slice(0,4),bas=(min?.()??'1000').slice(0,annee?4:7),haut=max().slice(0,annee?4:7),ici=annee?a:vu,present=aujourdhui();
    titre.textContent=annee?a:moisAn(vu+'-01');titre.setAttribute('aria-label',annee?`Année ${a} ; revenir aux jours`:`${titre.textContent} ; choisir un mois`);
    avant.disabled=ici<=bas;apres.disabled=ici>=haut;
    avant.setAttribute('aria-label',annee?'Année précédente':'Mois précédent');apres.setAttribute('aria-label',annee?'Année suivante':'Mois suivant');
    cases.classList.toggle('annee',annee);
    if(annee){
      cases.replaceChildren(...Array.from({length:12},(_,k)=>{const m=`${a}-${deux(k+1)}`,nom=moisSeul(m+'-01');
        let p=false;for(let j=1;j<=nbJours(m)&&!p;j++)p=plein(`${m}-${deux(j)}`);
        return bouton(nom,`${nom} ${a}`,m,{plein:p,ouvert:m>=(min?.()??'').slice(0,7)&&m<=max().slice(0,7),choisi:m===choisi.slice(0,7)})}));
      return}
    const vide=(utc(vu+'-01').getUTCDay()+6)%7;
    cases.replaceChildren(...['lu','ma','me','je','ve','sa','di'].map(t=>Object.assign(document.createElement('small'),{textContent:t})),
      ...Array.from({length:vide},()=>document.createElement('i')),
      ...Array.from({length:nbJours(vu)},(_,k)=>{const j=`${vu}-${deux(k+1)}`,p=plein(j);
        return bouton(k+1,long(j)+(p?', avec un texte':''),j,{plein:p,ouvert:ouvert(j),choisi:j===choisi,present:j===present})}))};
  const passer=n=>{vu=decaler(annee?12*n:n);
    if(vu>max().slice(0,7))vu=max().slice(0,7);if(min?.()&&vu<min().slice(0,7))vu=min().slice(0,7);
    montrer();jouer(cases,[{opacity:0,transform:`translateX(${14*n}px)`},{opacity:1,transform:'none'}],320)};
  avant.addEventListener('click',()=>passer(-1));apres.addEventListener('click',()=>passer(1));
  titre.addEventListener('click',()=>{annee=!annee;montrer();jouer(cases,[{opacity:0},{opacity:1}],320)});
  cases.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(annee){vu=b.value;annee=false;montrer();jouer(cases,[{opacity:0},{opacity:1}],320);return}
    f.fermer();choisir(b.value)});
  return{ouvrir(j){choisi=j;vu=j.slice(0,7);annee=false;montrer();f.ouvrir()}}};
return{frise,calendrier,fenetre,aujourdhui,de,plus,long,court,heure}})();
