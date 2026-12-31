// Fabrique un EPUB 3 à partir des textes que le site publie déjà : rien n'est gardé d'avance sur le serveur, et le fichier suit les corrections.
// Chargé par la bibliothèque (« en EPUB ») au premier livre demandé. S'il change, augmenter ?v= dans bibliotheque/page.modele.html.
// Quels codex sont libres de droits, et sous quel traducteur : LIBRES, dans outils/bibliotheque/assembler.py. Rien d'autre n'est proposé.
// Un codex qui a ses propres données a son lecteur dans TEXTES ; les auteurs de classiques.js partagent le même.
const faireEpub=(()=>{
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const it=t=>{let dans=false;return esc(t).replace(/[{}]/g,c=>c==='{'?(dans?'':(dans=true,'<i>')):dans?(dans=false,'</i>'):'')+(dans?'</i>':'')};
const net=t=>t.replace(/<br>/g,' ').replace(/<sup data-n[^>]*>[^<]*<\/sup>/g,'').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,'\u00a0').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const romain=n=>[[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,c])=>{while(n>=v){s+=c;n-=v}return s},'');
const lire=async u=>{for(let essai=0;;essai++)try{const r=await fetch('../'+u+'.json',{cache:'no-cache'});if(!r.ok)throw Error(r.status);return await r.json()}
  catch(e){if(essai>1)throw e;await new Promise(f=>setTimeout(f,700*(essai+1)))}};
const p=(t,classe)=>`<p${classe?` class="${classe}"`:''}>${t}</p>`,h=t=>`<h2>${t}</h2>`;
const vers=(l,classe='vers')=>p(l.map(v=>{const r=v.match(/^\t*/)[0].length;return`<span${r?` class="r${Math.min(r,8)}"`:''}>${v.slice(r)}</span>`}).join(''),classe);

// Les notes d'un chapitre des classiques : l'appel et la note portent le même numéro et se renvoient l'un à l'autre.
const classique=l=>{const vus={};return l.filter(([,t])=>!/cette édition numérique/.test(t)).map(([g,t])=>{
  t=t.replace(/<(\/?)small>/g,(_,f)=>f?'</span>':'<span class="petites">').replace(/<sup data-n="([^"]*)"[^>]*>([^<]*)<\/sup>/g,(_,n,x)=>{const k=vus[n]=(vus[n]??0)+1,i=n.replace(/[^\w-]/g,'_');
    return k>2?`<sup>${x}</sup>`:`<sup><a id="${k>1?'n':'a'}${i}" href="#${k>1?'a':'n'}${i}">${x}</a></sup>`});
  return g==='h'?h(t):g==='v'?vers(t.split('\n')):g==='w'?vers(t.split('\n'),'vers suite'):p(t,{n:'nom',d:'jeu',c:'centre'}[g])}).join('\n')};

// Chaque lecteur rend les chapitres d'une œuvre : [{dans: [titres au-dessus], nom, lire()}], lire() donnant le html du chapitre.
const HORACE=[['Odes',0,4,'Ode'],['Épodes',4,5,'Épode'],['Chant séculaire',5,6],['Satires',6,8,'Satire'],['Épîtres',8,10,'Épître'],['Art poétique',10,11]],LIVRE=['Livre premier','Livre deuxième','Livre troisième','Livre quatrième'];
const TEXTES={
  homere:async(o,l)=>l.libre.chants[o].map((nom,c)=>({dans:[],nom:`Chant ${romain(c+1)}. ${nom}`,async lire(){
    return(await lire(`homere/${o?'odyssee':'iliade'}/${c+1}`)).map(t=>t.includes('\n')?vers(esc(t).split('\n')):p(esc(t))).join('\n')}})),
  ancientestament:async(n,l)=>{const psaumes=l.oeuvres[n][0]==='Psaumes';
    return(await lire('ancientestament/'+n)).map(([c,versets])=>({dans:[],nom:`${psaumes?'Psaume':'Chapitre'} ${romain(c)}`,lire:()=>versets.map(([v,t])=>p(`<small>${v}</small> ${esc(t)}`,'verset')).join('\n')}))},
  async platon(o,l){const {oeuvres}=await lire('platon/passages'),nom=l.oeuvres[o][0];
    return oeuvres.flatMap(([x,livre],n)=>x===nom?[{dans:[],nom:livre?livre[0].toUpperCase()+livre.slice(1):'',async lire(){let avant;
      const pages=t=>esc(t).replace(/⟦([^⟧]+)⟧ ?/g,'<small>[$1]</small> ');
      return(await lire('platon/'+n)).map(([qui,t])=>{
        if(qui==='§')return avant=null,h(esc(t));
        const nomme=qui&&qui!==avant?`<b>${esc(qui)}.</b> `:'';if(qui)avant=qui;
        return /^(⟦[^⟧]+⟧ ?)?\//.test(t)?(nomme?p(nomme.trim(),'nom'):'')+vers(pages(t).split('\n').map(v=>v.replace(/^((?:<small>[^<]*<\/small> )?)\/ ?/,'$1'))):p(nomme+pages(t))}).join('\n')}}]:[])},
  georgiques:async()=>(await lire('georgiques/poeme')).map((l,n)=>({dans:[],nom:LIVRE[n],lire:()=>l.map(([titre,v])=>h(esc(titre))+vers(v.map(esc))).join('\n')})),
  async horace(o){const [titre,a,b,un]=HORACE.find(x=>x[1]===o),r=[];
    for(let n=a;n<b;n++)for(const [num,t,,morceaux] of await lire('horace/'+n))r.push({dans:b-a>1?[LIVRE[n-a]]:[],nom:un?`${un} ${romain(num)}${t?'. '+t:''}`:'',
      lire:()=>{const l=[];for(const [g,x] of morceaux)if(g===0&&l.length)l[l.length-1][0]+=' '+esc(x);else l.push([esc(x),g===2?'nom':'']);return l.map(x=>p(...x)).join('\n')}});
    return r},
  async petrarque(o){
    if(o)return(await lire('petrarque/triomphes')).map(([t,c,arg,s])=>({dans:c?[t]:[],nom:c?'Chapitre '+c:t,lire:()=>(arg?p(esc(arg),'argument'):'')+s.map(x=>p(esc(x))).join('\n')}));
    return(await lire('petrarque/poemes')).map(([n,genre,arg,s])=>({dans:[n<264?'Première partie':'Seconde partie'],nom:`${n}. ${genre}`,lire:()=>(arg?p(esc(arg),'argument'):'')+s.map(x=>p(esc(x))).join('\n')}))},
  async joubert(){const intro=await lire('joubert/introduction');
    return[{dans:[],nom:'Introduction moderne (2026)',lire:()=>intro.map((t,i)=>t.startsWith('# ')?h(it(t.slice(2))):p(it(t),i?'':'argument')).join('\n')},
      ...(await lire('joubert/lettres')).map(([periode,nom,qui,l])=>({dans:[periode],nom,lire:()=>(qui?p(it(qui),'argument'):'')+l.map(t=>p(it(t))).join('\n')}))]},
  async valery(o){const {oeuvres}=await lire('valery/oeuvres'),[,oeuvre,,groupes]=oeuvres[o],seul=groupes.flatMap(g=>g[1]).length===1;
    return groupes.flatMap(([groupe,l])=>l.map(([titre,,f,rang])=>({dans:groupe?[groupe]:[],nom:seul?'':titre,async lire(){
      const r=[];
      for(const b of (await lire('valery/'+f))[rang][0]){const s=b[0],t='*#@>|&+'.includes(s)?b.slice(1):b;
        if(s==='+'&&r.length)r[r.length-1]=r[r.length-1].replace(/<\/(p|h2)>$/,(m)=>` ${it(t)}${m}`);
        else if(s==='*')r.push(p('*','centre'));else if(s==='#')r.push(h(it(t)));
        else if(s==='|'||s==='&'){let dans=false; // une italique peut courir sur plusieurs vers
          r.push(vers(t.split('\n').map(v=>{const crans=v.match(/^\t*/)[0],x=(dans?'{':'')+v.slice(crans.length);dans=x.lastIndexOf('{')>x.lastIndexOf('}');return crans+it(x)}),s==='&'?'vers suite':'vers'))}
        else r.push(p(it(s==='>'||s==='@'?t:t.replace(/\n/g,' ')).replace(/\n/g,'<br>'),{'>':'droite','@':'nom'}[s]))}
      return r.join('\n')}})))}};
const parDefaut=async(o,l)=>{const [nom,,chapitres]=(await lire(l.cle+'/oeuvres'))[o],saute=l.libre.saute?.[o]??[];
  return chapitres.flatMap(([titre],c)=>saute.includes(c)?[]:[{dans:[],nom:titre===nom?'':titre,async lire(){return classique(await lire(`${l.cle}/${o}-${c}`))}}])};

// --- Le zip ---
const CRC=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n});
const crc=b=>{let c=-1;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^c>>>8;return(c^-1)>>>0};
const tasser=async b=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
let sait=true;try{new CompressionStream('deflate-raw')}catch{sait=false} // sinon le livre est rangé sans être comprimé
const zipper=()=>{const morceaux=[],table=[];let ou=0;const d=new Date,date=(d.getFullYear()-1980<<9|d.getMonth()+1<<5|d.getDate())&0xffff;
  return{async mettre(nom,contenu,brut){
      const n=new TextEncoder().encode(nom),b=typeof contenu==='string'?new TextEncoder().encode(contenu):contenu,z=brut||!sait?b:await tasser(b);
      const t=new DataView(new ArrayBuffer(26));t.setUint16(0,20,true);t.setUint16(2,0x800,true);t.setUint16(4,z===b?0:8,true);t.setUint16(8,date,true);
      t.setUint32(10,crc(b),true);t.setUint32(14,z.length,true);t.setUint32(18,b.length,true);t.setUint16(22,n.length,true);
      morceaux.push(new Uint8Array([80,75,3,4]),t.buffer,n,new Blob([z]));
      table.push([80,75,1,2,20,0],t.buffer,new Uint8Array(10),new Uint32Array([ou]).buffer,n);ou+=30+n.length+z.length},
    finir(nombre){const milieu=new Blob(table.map(x=>Array.isArray(x)?new Uint8Array(x):x)),f=new DataView(new ArrayBuffer(22));
      f.setUint32(0,0x06054b50,true);f.setUint16(8,nombre,true);f.setUint16(10,nombre,true);f.setUint32(12,milieu.size,true);f.setUint32(16,ou,true);
      return new Blob([...morceaux,milieu,f],{type:'application/epub+zip'})}}};

// --- La couverture : celle de l'étalage, en image. Un fichier qu'on emporte garde ses couleurs : celles du jour, écrites ici. ---
const PAPIER='#eee4d2',ENCRE='#0d0c0a';
const image=(svg,l,hauteur)=>new Promise((oui,non)=>{const s=svg.cloneNode(true),i=new Image,style=document.createElementNS('http://www.w3.org/2000/svg','style');
  s.removeAttribute('class');s.removeAttribute('style');s.setAttribute('width',l);s.setAttribute('height',hauteur);s.style.color=ENCRE;if(!s.hasAttribute('fill'))s.setAttribute('fill',ENCRE);
  style.textContent=`.nuit,.goutte{display:none}.champ{fill:${ENCRE}}`;s.prepend(style);
  i.onload=()=>oui(i);i.onerror=()=>non(Error('image'));i.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(s))});
const lignes=(c,t,large)=>{const r=[];for(const m of t.split(' ')){const x=r.length?r[r.length-1]+' '+m:m;if(r.length&&c.measureText(x).width<=large)r[r.length-1]=x;else r.push(m)}return r};
const couvrir=async(l,titre,auteur)=>{
  const t=document.createElement('canvas');t.width=1000;t.height=1470;const c=t.getContext('2d'),couv=l.bouton.querySelector('.couv'),police=getComputedStyle(document.body).fontFamily;
  c.fillStyle=PAPIER;c.fillRect(0,0,1000,1470);
  c.drawImage(await image(couv.querySelector('.cuir'),1000,1470),0,0,1000,1470);
  const k=(+couv.querySelector('.piece').style.getPropertyValue('--k')||1)*480;
  c.drawImage(await image(couv.querySelector('.piece svg'),k,k),565-k/2,555-k/2,k,k);
  await Promise.all([document.fonts.load(`100px ${police}`),document.fonts.load(`italic 60px ${police}`)]).catch(()=>{});
  c.fillStyle=ENCRE;c.textAlign='center';
  let n=124;do c.font=`${n-=4}px ${police}`;while(n>40&&c.measureText(auteur).width>620);
  c.fillText(auteur,565,935);
  let m=66,s;do{c.font=`italic ${m-=4}px ${police}`;s=lignes(c,titre,600)}while(m>30&&(s.length>3||s.some(x=>c.measureText(x).width>600)));
  s.slice(0,4).forEach((x,i)=>c.fillText(x,565,1030+i*m*1.15));
  return new Promise((oui,non)=>t.toBlob(b=>b?oui(b):non(Error('couverture')),'image/jpeg',.9))};

const STYLE=`body{margin:0 4%;line-height:1.45}h1{font-weight:normal;font-size:1.6em;text-align:center;margin:2em 0 1.4em;line-height:1.2}h2{font-weight:normal;font-size:1.2em;text-align:center;margin:1.8em 0 1em;line-height:1.25}
p{margin:0;text-indent:1.3em}h1+p,h2+p{text-indent:0}.titre{text-align:center;margin-top:28%}.titre p{text-indent:0;margin-top:1em}
.vers{text-indent:0;text-align:left;margin:1em 0 0}.suite{margin-top:0}.vers>span{display:block;padding-left:1.6em;text-indent:-1.6em}
${[1,2,3,4,5,6,7,8].map(n=>`.vers>.r${n}{padding-left:${1.6+n*1.4}em}`).join('')}
.nom{text-align:center;text-indent:0;margin-top:1em;font-variant:small-caps}.jeu,.argument{font-style:italic;text-indent:0;margin:.6em 0}.centre{text-align:center;text-indent:0;margin:.8em 0}.droite{text-align:right;text-indent:0;margin:.6em 0}
.verset{text-indent:0;margin-top:.35em}.petites{font-variant:small-caps}small{font-size:.72em}sup{font-size:.7em;line-height:0}a{color:inherit}.couverture{margin:0;text-align:center}.couverture img{max-width:100%;max-height:100vh}.credits p{text-indent:0;margin-top:1em}`;
const purger=t=>t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'');
// Le html passe par le navigateur, qui le remet en ordre et l'écrit en XHTML.
const xhtml=corps=>{const d=document.implementation.createHTMLDocument('');d.body.innerHTML=purger(corps);const s=new XMLSerializer;return[...d.body.childNodes].map(n=>s.serializeToString(n).replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g,'')).join('')};
const page=(titre,corps,genre)=>`<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="fr" xml:lang="fr"><head><meta charset="utf-8"/><title>${esc(titre)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body${genre?` class="${genre}"`:''}>${corps}</body></html>`;

// Ce qu'on sait d'une œuvre, ou du codex entier (rang null) : ce que montre la fiche, et ce qu'écrit le livre.
const decrire=(l,rang)=>{
  const f=l.libre,o=rang===null?null:nomDe(l,rang),sur=o&&f.sur?.includes(rang),qui=sur&&o.match(/, par (.+)$|^Discours de (.+)$|\((anonyme)\)$/);
  return{titre:o??f.tout??l.titre,auteur:sur?qui?(qui[1]??qui[2]??(qui[3]&&'Anonyme')):'Auteurs divers':f.auteur,nom:sur?l.auteur:f.nom??l.auteur,trad:sur?'':o&&f.trads?.[rang]||f.trad||'',source:f.source}};
const nomDe=(l,rang)=>l.oeuvres.find(x=>x[1]===rang)?.[0]??l.titre;
const lireOeuvre=(l,rang)=>(TEXTES[l.cle]??parDefaut)(rang,l);
// l : le codex de l'étalage ; rang : l'œuvre, ou null pour tout le codex ; avance(part) ; continuer() rend false pour abandonner.
const faire=async(l,rang,{avance=()=>{},continuer=()=>true}={})=>{
  const {titre,auteur,nom,trad,source}=decrire(l,rang),parties=[];
  if(rang===null&&l.libre.rangs.length>1){const groupes=l.libre.groupes??{};
    for(const r of l.libre.rangs){const o=nomDe(l,r),ch=await lireOeuvre(l,r),g=groupes[r]?[groupes[r]]:[];
      if(!continuer())return null;
      const seul=ch.length===1&&!ch[0].dans.length&&(!ch[0].nom||ch[0].nom===o);
      for(const c of ch)parties.push({...c,...seul?{dans:g,nom:o,grand:o}:{dans:[...g,o,...c.dans],grand:c===ch[0]?o:null}})}}
  else parties.push(...await lireOeuvre(l,rang??l.libre.rangs[0]));
  const zip=zipper(),tout=[],poser=async(n,c,brut)=>{await zip.mettre(n,c,brut);tout.push(n)};
  await poser('mimetype','application/epub+zip',true);
  await poser('META-INF/container.xml','<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="livre/livre.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  await poser('livre/style.css',STYLE);
  await poser('livre/couverture.jpg',new Uint8Array(await(await couvrir(l,titre,nom)).arrayBuffer()),true);
  await poser('livre/couverture.xhtml',page(titre,`<div class="couverture"><img src="couverture.jpg" alt="${esc(titre+', '+auteur)}"/></div>`));
  await poser('livre/titre.xhtml',page(titre,`<div class="titre"><p>${esc(auteur)}</p><h1>${esc(titre)}</h1>${trad?`<p><i>${esc(trad)}</i></p>`:''}</div>`));
  // Quelques chapitres à la fois ; ils sont rangés dans l'ordre.
  const htmls=[],LOT=6;let faits=0;
  for(let i=0;i<parties.length;i++){
    for(let j=i;j<Math.min(parties.length,i+LOT);j++)(htmls[j]??=Promise.resolve(parties[j].lire())).catch(()=>{});
    const {nom:n,grand}=parties[i];let corps=await htmls[i];htmls[i]=0;
    if(!continuer())return null;
    // Le titre du chapitre, sauf si le texte commence par le sien.
    const premier=corps.match(/^<h2>(.*?)<\/h2>/)?.[1];
    if(n&&n!==grand&&!(premier&&(!TEXTES[l.cle]||net(premier)===n)))corps=h(esc(n))+corps;
    if(grand)corps=`<h1>${esc(grand)}</h1>`+corps;
    await poser(`livre/c${i+1}.xhtml`,page(n||grand||titre,xhtml(corps)));
    avance(++faits/parties.length)}
  await poser('livre/credits.xhtml',page('À propos de ce livre',`<div class="credits"><h2>À propos de ce livre</h2><p>${esc([auteur,titre].join(', '))}.${trad?' '+esc(trad)+'.':''}</p><p>${esc(source)}</p><p>Texte libre de droits. Fichier fait le ${new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})} par la bibliothèque de meaumus.fr.</p></div>`));
  // La table, à autant de degrés qu'il en faut : un titre au-dessus mène à son premier chapitre.
  const arbre=[];parties.forEach((c,i)=>{let ou=arbre;const f=`c${i+1}.xhtml`;
    for(const d of c.dans){let x=ou[ou.length-1];if(x?.nom!==d||!x.sous)ou.push(x={nom:d,f,sous:[]});ou=x.sous}
    ou.push({nom:c.nom||c.grand||titre,f})});
  arbre.push({nom:'À propos de ce livre',f:'credits.xhtml'});
  const table=l=>`<ol>${l.map(x=>`<li><a href="${x.f}">${esc(x.nom)}</a>${x.sous?table(x.sous):''}</li>`).join('')}</ol>`;
  await poser('livre/table.xhtml',page('Table',`<nav epub:type="toc" id="toc"><h2>Table</h2>${table(arbre)}</nav>`));
  let k=0;const points=l=>l.map(x=>`<navPoint id="p${++k}" playOrder="${x.f==='credits.xhtml'?parties.length+1:+x.f.slice(1,-6)}"><navLabel><text>${esc(x.nom)}</text></navLabel><content src="${x.f}"/>${x.sous?points(x.sous):''}</navPoint>`).join('');
  const id=`meaumus.fr:${l.cle}${rang===null?'':':'+rang}`,profond=l=>1+Math.max(0,...l.map(x=>x.sous?profond(x.sous):0));
  await poser('livre/table.ncx',`<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="fr"><head><meta name="dtb:uid" content="${id}"/><meta name="dtb:depth" content="${profond(arbre)}"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head><docTitle><text>${esc(titre)}</text></docTitle><navMap>${points(arbre)}</navMap></ncx>`);
  const pages=['couverture','titre','table',...parties.map((_,i)=>`c${i+1}`),'credits'];
  await poser('livre/livre.opf',`<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="fr"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">${id}</dc:identifier><dc:title>${esc(titre)}</dc:title><dc:creator>${esc(auteur)}</dc:creator>${trad?`<dc:contributor>${esc(trad)}</dc:contributor>`:''}<dc:language>fr</dc:language><dc:publisher>meaumus.fr</dc:publisher><dc:rights>Texte libre de droits. ${esc(source)}</dc:rights><meta property="dcterms:modified">${new Date().toISOString().slice(0,19)}Z</meta><meta name="cover" content="couverture-image"/></metadata><manifest><item id="style" href="style.css" media-type="text/css"/><item id="couverture-image" href="couverture.jpg" media-type="image/jpeg" properties="cover-image"/><item id="ncx" href="table.ncx" media-type="application/x-dtbncx+xml"/>${pages.map(x=>`<item id="${x}" href="${x}.xhtml" media-type="application/xhtml+xml"${x==='table'?' properties="nav"':''}/>`).join('')}</manifest><spine toc="ncx">${pages.map(x=>`<itemref idref="${x}"/>`).join('')}</spine></package>`);
  const fichier=`${auteur} - ${titre}`.replace(/[\\/:*?"<>|\x00-\x1f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,120)+'.epub';
  return new File([zip.finir(tout.length)],fichier,{type:'application/epub+zip'})};
return{faire,couvrir,decrire,nomDe}})();
