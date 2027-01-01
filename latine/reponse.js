// La réponse tapée au clavier. Un mot a souvent plusieurs sens, séparés par des virgules : un seul suffit.
//   reponse.separer('dans, sur (abl.) ; vers')   ['dans', 'sur (abl.)', 'vers']
//   reponse.juger(saisie, sens)                    {trouves: [rangs des sens donnés], presque: une faute de frappe a été pardonnée}
// Accents, majuscules, articles, « se » et précisions entre parenthèses ne comptent pas ; une lettre de travers est pardonnée à partir de cinq.
(function(racine){
const separer=t=>{const r=[];let p=0,s='';for(const c of t){if(c==='(')p++;if(c===')')p=Math.max(0,p-1);if(!p&&(c===','||c===';')){r.push(s);s=''}else s+=c}r.push(s);return r.map(x=>x.replace(/[\s\u00a0]+/g,' ').trim()).filter(Boolean)};
const net=t=>t.toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\([^)]*\)?/g,' ').replace(/[^a-z]+/g,' ').trim();
const nu=t=>{let x=net(t),y;do{y=x;x=x.replace(/^(le|la|les|l|un|une|des|du|de|d|se|s|etre) (?=.)/,(m,a)=>a==='etre'?m:'')}while(x!==y);return x};
// Les écritures admises d'un sens : entier, sans sa préposition finale, « ce » pour « ce... -ci », chaque côté de « ou ».
const ecritures=s=>{const r=new Set,met=x=>{const n=nu(x);if(n){r.add(n);const c=n.replace(/ (de|d|a|en|que|par|sur|pour|qqch|qqn)$/,'');if(c)r.add(c)}};
  met(s);met(s.replace(/\.\.\. ?-(ci|là)/,''));if(/^(?!ou ).+ ou /.test(s))s.split(' ou ').forEach(met);return r};
const feminins=x=>[[/eux$/,'euse'],[/if$/,'ive'],[/er$/,'ere'],[/([nlt])$/,'$1$1e'],[/eur$/,'euse'],[/teur$/,'trice'],[/al$/,'aux']].filter(([a])=>a.test(x)).map(([a,b])=>x.replace(a,b));
const proche=(a,b)=>{ // une lettre en trop, en moins, changée, ou deux interverties
  if(a[0]!==b[0]||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
  const x=a.slice(i),y=b.slice(i);return x.slice(1)===y||x===y.slice(1)||x.slice(1)===y.slice(1)||x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2)};
const juger=(saisie,sens)=>{
  const S=separer(sens).map(ecritures),dits=[saisie,...separer(saisie)].map(nu).filter(Boolean),exacts=new Set,presque=new Set;
  for(const d of dits)S.forEach((e,i)=>{if(e.has(d))exacts.add(i)});
  if(!exacts.size)for(const d of dits)S.forEach((e,i)=>{for(const x of e)if(x.length>3&&[x+'s',x+'e',x+'es',...feminins(x)].includes(d))exacts.add(i);else if(x.length>4&&proche(d,x))presque.add(i)});
  const t=exacts.size?exacts:presque;return{trouves:[...t].sort((a,b)=>a-b),presque:!exacts.size&&presque.size>0}};
const jugerLatin=(saisie,vedette,plat)=>{const a=plat(saisie.trim()).replace(/[^a-z]/g,''),b=plat(vedette);return{trouves:a===b||b.length>4&&proche(a,b)?[0]:[],presque:a!==b}};
const api={separer,juger,jugerLatin};
if(typeof module!=='undefined')module.exports=api;else racine.reponse=api;
})(typeof window==='undefined'?globalThis:window);
