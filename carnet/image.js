// Un texte du carnet en image : noir sur blanc, en Garamond, justifié, avec des marges ; ni date ni heure.
//   image.typo(texte)       met les espaces insécables et les apostrophes françaises (sert aussi à la page)
//   image.dessiner(texte)   -> <canvas> ; image.exporter(texte) la partage (téléphone) ou la télécharge.
self.image=(()=>{
const LARGE=1600,MARGE=190,CORPS=58,LIGNE=84,BLANC=46,SURFACE=16e6; // en pixels ; au-delà de SURFACE, l'iPhone ne rend plus rien : l'image est réduite
const FONTE='"Garamond Pléiade",Garamond,Georgia,serif',NB='\u00a0';
const typo=t=>t.replace(/\r\n?/g,'\n').replace(/[ \u202f\u00a0]+([:;!?»])/g,NB+'$1').replace(/«[ \u202f\u00a0]+/g,'«'+NB).replace(/^([—–]) /gm,'$1'+NB).replace(/(\p{L})'(?=\p{L})/gu,'$1’');
// Une ligne = un paragraphe ; une ligne vide = un blanc avant le suivant.
const paragraphes=t=>{const r=[];let blanc=false;
  for(const l of typo(t).split('\n')){if(!l.trim()){blanc=r.length>0;continue}r.push({texte:l.trim(),blanc});blanc=false}
  return r};
// Coupures de mots à la française, prudentes : trois lettres au moins de chaque côté, jamais une fin muette seule, jamais un nom propre.
const VOYELLE=/[aeiouyàâäéèêëîïôöùûüœæ]/,INSEPARABLE=/^(?:[bcdfgkptv][rl]|ch|ph|th|gn|qu)$/;
const couper=mot=>{
  const m=mot.match(/^((?:.*[’(«"“\u00a0])?)([a-zà-öø-ÿœæ]{6,})(.*)$/u);if(!m||/\p{L}/u.test(m[3]))return[mot];
  const w=m[2],points=[];
  for(let i=0;i<w.length;){
    if(!VOYELLE.test(w[i])){i++;continue}
    let j=i+1;while(j<w.length&&!VOYELLE.test(w[j]))j++;
    if(j>=w.length)break;
    const n=j-i-1;
    if(n){const p=n>1&&INSEPARABLE.test(w.slice(j-2,j))?j-2:j-1;
      const reste=w.slice(p);
      if(p>=3&&reste.length>=3&&VOYELLE.test(reste.replace(/(?:es?|ent)$/,''))&&!(n===1&&w[p]==='x'))points.push(p)}
    i=j}
  const bouts=[0,...points,w.length].map((p,k,a)=>w.slice(p,a[k+1])).slice(0,-1);
  bouts[0]=m[1]+bouts[0];bouts[bouts.length-1]+=m[3];return bouts};
// Coupe un paragraphe en lignes, en cherchant pour l'ensemble les espaces les plus réguliers (à la manière de Knuth et Plass).
const composer=(texte,large,mesure)=>{
  const espace=mesure(' '),morceaux=[]; // fin : ' ' (espace), '-' (coupure), '' (coupure sans trait)
  for(const mot of texte.split(/[ \t]+/)){
    const parts=mot.split(/(?<=\p{L}-)(?=\p{L})/u);
    parts.forEach((p,k)=>{
      const b=mesure(p)>large?[...p]:couper(p),sans=b.length>1&&mesure(p)>large;
      b.forEach((t,i)=>morceaux.push({t,fin:i<b.length-1?(sans?'':'-'):k<parts.length-1?'':' '}))})}
  const n=morceaux.length,cout=Array(n+1).fill(Infinity),vient=Array(n+1);cout[0]=0;
  for(let i=0;i<n;i++){
    if(cout[i]===Infinity)continue;
    let faits=0,blancs=0,mot='';
    for(let j=i;j<n;j++){
      const {t,fin}=morceaux[j];mot+=t;
      const w=faits+mesure(mot+(fin==='-'?'-':'')),dernier=j===n-1,naturel=w+blancs*espace;
      if(faits+mesure(mot)+blancs*espace*.8>large&&j>i)break;
      const r=blancs?(large-naturel)/blancs/espace:0;
      let c;
      if(dernier&&naturel<=large)c=0;
      else if(r<-.2&&j>i)c=Infinity;
      else c=(blancs?100*Math.abs(r<0?r*2.5:r)**3:4e4*((large-w)/large)**2)+(fin==='-'?60:0)+10;
      if(cout[i]+c<cout[j+1]){cout[j+1]=cout[i]+c;vient[j+1]=i}
      if(fin===' '){faits+=mesure(mot);mot='';blancs++}}}
  const lignes=[];
  for(let j=n;j>0;j=vient[j]){
    const mots=[''];
    for(let k=vient[j];k<j;k++){mots[mots.length-1]+=morceaux[k].t;if(k<j-1&&morceaux[k].fin===' ')mots.push('')}
    if(morceaux[j-1].fin==='-')mots[mots.length-1]+='-';
    const w=mots.reduce((s,m)=>s+mesure(m),0),plein=j<n||w+(mots.length-1)*espace>large;
    lignes.unshift({mots,espace:plein&&mots.length>1?(large-w)/(mots.length-1):espace,large:plein?large:w+(mots.length-1)*espace})}
  return lignes};
const dessiner=async texte=>{
  const fonte=`${CORPS}px ${FONTE}`,paras=paragraphes(texte);
  await document.fonts.load(fonte,typo(texte)).catch(()=>{});
  const toile=document.createElement('canvas');let g=toile.getContext('2d');g.font=fonte;
  const connues=new Map(),mesure=t=>{let w=connues.get(t);if(w===undefined)connues.set(t,w=g.measureText(t).width);return w};
  const large=LARGE-2*MARGE,lignes=[];let y=0;
  for(const p of paras){if(p.blanc)y+=BLANC;for(const l of composer(p.texte,large,mesure)){lignes.push({...l,y});y+=LIGNE}}
  // Des vers ou une phrase brève, qui ne remplissent aucune ligne, sont centrés en un seul bloc.
  const gauche=MARGE+(large-Math.max(...lignes.map(l=>l.large)))/2,haut=y+2*MARGE-(LIGNE-CORPS)/2,k=Math.min(1,Math.sqrt(SURFACE/(LARGE*haut)));
  toile.width=Math.round(LARGE*k);toile.height=Math.round(haut*k);
  g=toile.getContext('2d',{alpha:false});g.fillStyle='#fff';g.fillRect(0,0,toile.width,toile.height);
  g.scale(k,k);g.font=fonte;g.fillStyle='#000';g.textBaseline='alphabetic';
  for(const l of lignes){let x=gauche;for(const m of l.mots){g.fillText(m,x,MARGE+l.y+CORPS*.82);x+=mesure(m)+l.espace}}
  return toile};
// Le nom du fichier vient des premiers mots, jamais de la date.
const nommer=t=>(t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').match(/[a-z0-9]+/g)||[]).slice(0,6).join('-').slice(0,48)||'ecrit';
const exporter=async texte=>{
  const toile=await dessiner(texte),blob=await new Promise((f,non)=>toile.toBlob(b=>b?f(b):non(Error('image')),'image/png'));
  const fichier=new File([blob],nommer(texte)+'.png',{type:'image/png'});
  // Au téléphone, la feuille de partage permet d'enregistrer l'image dans les photos ; ailleurs, elle se télécharge.
  if(matchMedia('(pointer: coarse)').matches&&navigator.canShare?.({files:[fichier]})){
    try{await navigator.share({files:[fichier]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=fichier.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
return{typo,paragraphes,couper,dessiner,exporter}})();
