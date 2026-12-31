// Le latin mécanique : fléchir un mot, analyser une forme. Partagé par la page et par construire.js. Données : lexique de Collatinus (GPL), voir lexique.js.
//   latin.charger(lexique)            lexique = {M, mots, irr} ; un mot = [clé, variantes, modèle, radical 1, radical 2, suite, fréquence, sens]
//   latin.forme(mot, numéro)          « rosārum » ; plusieurs formes possibles séparées dans un tableau
//   latin.analyser('rosarum')         [{mot, numeros, enclitique}], le mot le plus fréquent d'abord
//   latin.nom(numéro)                 « génitif pluriel »
// Numéros : 1-12 noms (6 cas du singulier, 6 du pluriel : nom. voc. acc. gén. dat. abl.), 13-120 adjectifs et pronoms (3 genres, 3 degrés), 121-374 verbes, 413 locatif, 416 invariable.
(function(racine){
const net=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ụ/g,'u').toLowerCase().replace(/j/g,'i').replace(/v/g,'u').replace(/æ/g,'ae').replace(/œ/g,'oe');
// Écriture des manuels : j → i, les brèves disparaissent, une longue ne se marque ni sur une diphtongue ni devant deux consonnes (sauf ns, nf).
const joli=t=>{
  let s=t.normalize('NFD').replace(/[\u0306\u0323]/g,'').normalize('NFC').replace(/j/g,'i').replace(/J/g,'I');
  s=s.replace(/([āēōū])(?=i[aeiouāēīōūăĕĭŏŭ])/gi,(v,_,i)=>/j/i.test(t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')[i+1]||'')?v.normalize('NFD')[0]:v);
  s=s.replace(/([āēō])([eu])(?![\u0304\u0308])/gi,(m,a,b)=>/ā/i.test(a)?(a==='ā'?'a':'A')+b:/ō/i.test(a)&&b==='e'?(a==='ō'?'o':'O')+b:/ē/i.test(a)&&b==='u'?(a==='ē'?'e':'E')+b:m);
  s=s.replace(/[āēīōūȳ](?=[bcdfghklmnpqrstvxz]{2}|[xz])/gi,(v,i)=>{const d=s.slice(i+1,i+3).toLowerCase();return /^n[sf]$/.test(d)||/^[bcdgpt][rl]$/.test(d)||/^(qu|ch|ph|th)$/.test(d)?v:v.normalize('NFD')[0]});
  // Préfixes assimilés, comme dans les manuels : affero, colligo, impono.
  return s.replace(/^([ao])[db](?=gn)/,'$1').replace(/^adqu/,'acqu').replace(/^ad([fgclptr])/,'a$1$1').replace(/^con([lmr])/,'co$1$1').replace(/^in([lmr])/,'i$1$1').replace(/^([ci][no]?)n(?=[pb])/,'$1m')};
const cle=k=>k.replace(/\d$/,'');
const cas=['nominatif','vocatif','accusatif','génitif','datif','ablatif'],genres=['masculin','féminin','neutre'],pers=['1re pers. sing.','2e pers. sing.','3e pers. sing.','1re pers. plur.','2e pers. plur.','3e pers. plur.'];
const nombre=k=>k<6?'singulier':'pluriel';
const TEMPS=[[121,'indicatif présent'],[127,'imparfait'],[133,'futur'],[139,'parfait'],[145,'plus-que-parfait'],[151,'futur antérieur'],[157,'subjonctif présent'],[163,'subjonctif imparfait'],[169,'subjonctif parfait'],[175,'subjonctif plus-que-parfait'],
  [267,'indicatif présent passif'],[273,'imparfait passif'],[279,'futur passif'],[285,'subjonctif présent passif'],[291,'subjonctif imparfait passif']];
const PARTICIPES=[[189,'participe présent'],[225,'participe futur'],[303,'participe parfait'],[339,'adjectif verbal'],[375,'participe parfait']];
const nom=n=>{n=+n;
  if(n<13)return cas[(n-1)%6]+' '+nombre(n-1);
  if(n<121){const k=(n-13)%36;return cas[k%6]+' '+genres[k/12|0]+' '+nombre(k%12)+['',' (comparatif)',' (superlatif)'][(n-13)/36|0]}
  for(const[d,t]of TEMPS)if(n>=d&&n<d+6)return t+', '+pers[n-d];
  for(const[d,t]of PARTICIPES)if(n>=d&&n<d+36){const k=n-d;return t+', '+cas[k%6]+' '+genres[k/12|0]+' '+nombre(k%12)}
  if(n>180&&n<187)return['impératif présent, 2e pers. sing.','impératif présent, 2e pers. plur.','impératif futur, 2e pers. sing.','impératif futur, 3e pers. sing.','impératif futur, 2e pers. plur.','impératif futur, 3e pers. plur.'][n-181];
  return{187:'infinitif présent',188:'infinitif parfait',261:'gérondif, accusatif',262:'gérondif, génitif',263:'gérondif, datif',264:'gérondif, ablatif',265:'supin en -um',266:'supin en -ū',297:'impératif passif, 2e pers. sing.',298:'impératif passif, 2e pers. plur.',299:'impératif futur passif',300:'impératif futur passif',301:'impératif futur passif',302:'infinitif présent passif',411:'comparatif',412:'superlatif',413:'locatif',416:'',410:'positif'}[n]??''};
let L=null,finales=null,souches=null,parCle=null;
const variantes=m=>(m[1]||cle(m[0])).split(',');
const couper=(s,n)=>{const l=s.normalize('NFC').match(/\P{M}\p{M}*/gu)||[];return l.slice(0,l.length-n).join('')};
const radicaux=(m,r)=>{
  const donne=r==='1'?m[3]:r==='2'?m[4]:'';
  if(donne)return donne.split(',');
  const regle=L.M[m[2]].R[r];if(regle===undefined||regle==='-')return[];
  if(regle==='K')return variantes(m);
  const[n,ch='0']=regle.split(',');
  return variantes(m).map(v=>couper(v,+n)+(ch==='0'?'':ch))};
const irreguliers=m=>{const k=cle(m[0]);return m.irr??=(L.irrPar[net(k)]||[])};
const formes=(m,n,brut)=>{
  const M=L.M[m[2]];if(!M)return[];
  const irr=irreguliers(m).filter(i=>i[2].includes(n)),seul=irr.some(i=>i[3]);
  let r=irr.map(i=>i[0]);
  if(!seul){
    if(m[2]==='inv')r=[cle(m[0])];
    else for(const[rad,fin]of M.des[n]||[])for(const s of radicaux(m,String(rad)))for(const d of M.sufd||[''])r.push(s+fin+d)}
  // Le nominatif est la vedette même, dont les longues sont mieux connues.
  return brut?r:[...new Set(r.map(joli))]};
const charger=l=>{
  L=l;L.irrPar={};for(const i of L.irr)(L.irrPar[net(i[1])]??=[]).push(i);
  finales=new Map;souches=new Map;parCle=new Map;L.entieres=new Map;
  for(const k in L.M){const M=L.M[k];if(k==='inv')continue;
    for(const n in M.des)for(const[r,f]of M.des[n])for(const d of M.sufd||['']){
      const pose=(x)=>{const e=net(x);let o=finales.get(e);if(!o)finales.set(e,o={});const c=k+'/'+r;(o[c]??=[]).push(+n)};
      pose(f+d);for(const[ns,s]of M.suf)if(ns.includes(+n))pose(f+d+s)}}
  const ajoute=(M,k,v)=>{const a=M.get(k);if(a){if(!a.includes(v))a.push(v)}else M.set(k,[v])};
  for(const m of L.mots){
    parCle.has(m[0])||parCle.set(m[0],m);
    if(m[2]==='inv'){for(const v of variantes(m))ajoute(L.entieres,net(v),m);continue}
    const R=new Set;const M=L.M[m[2]];for(const r of['0',...Object.keys(M.R),'1','2'])R.add(r);
    for(const r of R)for(const s of radicaux(m,r)){const c=net(s);const a=souches.get(c)||[];if(!a.some(x=>x[0]===m&&x[1]===r))a.push([m,r]);souches.set(c,a)}}
  L.irrFormes=new Map;for(const i of L.irr)ajoute(L.irrFormes,net(i[0]),i);
  return api};
const analyserNet=f=>{
  const r=new Map,met=(m,ns)=>{const a=r.get(m)||[];for(const n of ns)if(!a.includes(n))a.push(n);r.set(m,a)};
  for(const m of L.entieres.get(f)||[])met(m,[416]);
  for(const i of L.irrFormes.get(f)||[])for(const m of L.mots)if(net(cle(m[0]))===net(i[1])&&m[2]!=='inv'){met(m,i[2]);break}
  for(let i=0;i<=f.length;i++){const o=finales.get(f.slice(i));if(!o)continue;
    for(const[m,rad]of souches.get(f.slice(0,i))||[]){const ns=o[m[2]+'/'+rad];if(ns)met(m,ns)}}
  return[...r].map(([mot,numeros])=>({mot,numeros:numeros.sort((a,b)=>a-b)})).sort((a,b)=>b.mot[6]-a.mot[6])};
const essais=[[/^adf/,'aff'],[/^adg/,'agg'],[/^adc/,'acc'],[/^adp/,'app'],[/^adt/,'att'],[/^adr/,'arr'],[/^adl/,'all'],[/^ads/,'ass'],[/^conl/,'coll'],[/^conp/,'comp'],[/^conm/,'comm'],[/^conr/,'corr'],[/^inp/,'imp'],[/^inm/,'imm'],[/^inl/,'ill'],[/^inr/,'irr'],[/^inb/,'imb'],[/^obp/,'opp'],[/^obc/,'occ'],[/^subp/,'supp'],[/^subc/,'succ'],[/^exs/,'ex'],[/^adsp/,'asp'],[/^att/,'adt'],[/^agg/,'adg'],[/^all/,'adl'],[/^arr/,'adr'],[/^acc/,'adc'],[/^aqu/,'adqu'],[/^adqu/,'acqu'],[/^conb/,'comb'],[/^exp/,'exsp'],[/^ext/,'exst'],[/^exu/,'exsu'],[/^exe/,'exse'],[/^ass/,'ads'],[/^aff/,'adf'],[/^imp/,'inp'],[/^asp/,'adsp']];
// Formes contractées du parfait : amasti, amarunt, nosse, audiit.
const contractes=f=>{const r=[];let m;
  if(m=f.match(/^(.*[aeo])(sti|stis|sse|ssem|sses|sset|ssemus|ssetis|ssent)$/))r.push(m[1]+'ui'+m[2]);
  if(m=f.match(/^(.*[aeo])r(unt|am|as|at|amus|atis|ant|im|is|it|imus|itis|int|o)$/))r.push(m[1]+'uer'+m[2]);
  if(m=f.match(/^(.*i)(sti|stis|sse|ssem|sses|sset|ssemus|ssent)$/))r.push(m[1]+'i'+m[2],m[1]+'ui'+m[2]);return r};
const analyser=mot=>{
  const f=net(mot);let r=analyserNet(f);if(r.length)return r;
  for(const[a,b]of essais)if(a.test(f)){r=analyserNet(f.replace(a,b));if(r.length)return r}
  for(const e of['que','ne','ue'])if(f.endsWith(e)&&f.length>e.length+1){r=analyserNet(f.slice(0,-e.length));if(r.length)return r.map(x=>({...x,enclitique:'-'+(e==='ue'?'ve':e)}))}
  if(f.endsWith('cum')&&f.length>4){r=analyserNet(f.slice(0,-3)).filter(x=>x.mot[2].match(/^(ego|tu|nos|uos|se|qui|quis)$/));if(r.length)return r.map(x=>({...x,enclitique:'cum (avec)'}))}
  for(const c of contractes(f)){r=analyserNet(c).filter(x=>x.numeros.some(n=>n>138&&n<189));if(r.length)return r}
  return[]};
// Vedette de dictionnaire : « rosa, ae, f. »
const vedette=m=>joli(cle(m[0]));
const pos=m=>m[2]==='inv'?'i':L.M[m[2]].pos||'d';
const api={net,joli,nom,charger,formes,analyser,vedette,pos,mot:k=>parCle.get(k),cas,genres,pers,TEMPS,get L(){return L}};
if(typeof module!=='undefined')module.exports=api;else racine.latin=api;
})(typeof window==='undefined'?globalThis:window);
