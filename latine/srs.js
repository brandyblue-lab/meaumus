// Répétition espacée : FSRS-5 avec ses réglages par défaut (https://github.com/open-spaced-repetition). Partagé par la page et par essais.js.
//   Une carte = [stabilité, difficulté, échéance (jour), dernière révision (secondes), révisions, oublis, phase]   phase : 0 en cours d'apprentissage, 1 en révision, 2 écartée
//   srs.noter(carte ou null, note 1-4, jour, secondes) rend la carte suivante ; srs.jours(…) l'intervalle annoncé sur le bouton.
(function(racine){
const W=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621];
const F=19/81,borne=(x,a,b)=>Math.min(b,Math.max(a,x)),D0=g=>borne(W[4]-Math.exp(W[5]*(g-1))+1,1,10);
const memoire=(t,s)=>1/Math.sqrt(1+F*t/s); // probabilité de se souvenir après t jours
const intervalle=(s,visee)=>borne(Math.round(s/F*(visee**-2-1)),1,1500);
const jourDe=sec=>{const d=new Date(sec*1000-4*36e5);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}; // le jour change à quatre heures du matin
const calcul=(c,g,jour)=>{
  if(!c||!c[4])return[W[g-1],D0(g)];
  let[s,d]=c;const t=Math.max(0,jour-jourDe(c[3])),R=memoire(t,s);
  if(t===0)s=s*Math.exp(W[17]*(g-3+W[18]));
  else if(g===1)s=Math.min(s,W[11]*d**-W[12]*((s+1)**W[13]-1)*Math.exp(W[14]*(1-R)));
  else s=s*(1+Math.exp(W[8])*(11-d)*s**-W[9]*(Math.exp(W[10]*(1-R))-1)*(g===2?W[15]:g===4?W[16]:1));
  d=borne(W[7]*D0(4)+(1-W[7])*(d-W[6]*(g-3)*(10-d)/9),1,10);
  return[borne(s,.1,36500),d]};
// Le hasard décale un peu les longues échéances, pour que les mots appris ensemble se séparent ; il dépend de la carte, pas du moment, pour tenir ce que le bouton annonce.
const jours=(c,g,jour,visee=.9)=>{
  if(g===1)return 0;
  const s=calcul(c,g,jour)[0];let n=intervalle(s,visee);
  if(n>6){const x=Math.sin((c?c[1]*1000+c[3]:s*100)+g)*1e4;n=Math.round(n*(1+(x-Math.floor(x)-.5)*.1))}
  if(g===3)n=Math.max(n,jours(c,2,jour,visee)+(c&&c[4]?1:0));
  if(g===4)n=Math.max(n,jours(c,3,jour,visee)+1);
  return n};
const noter=(c,g,jour,sec,visee=.9)=>{
  const[s,d]=calcul(c,g,jour),n=jours(c,g,jour,visee);
  return[+s.toFixed(2),+d.toFixed(2),jour+n,sec,(c?c[4]:0)+1,(c?c[5]:0)+(g===1&&c&&c[6]===1?1:0),g===1?0:1]};
const api={noter,jours,memoire,jourDe,intervalle};
if(typeof module!=='undefined')module.exports=api;else racine.srs=api;
})(typeof window==='undefined'?globalThis:window);
