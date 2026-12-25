// L'Iliade d'un EPUB choisi par le lecteur : lue dans le navigateur, gardée sur l'appareil (IndexedDB), jamais envoyée.
//   livres.lire(fichier)    → {titre, chants : 24 listes de paragraphes} ; en vers, un paragraphe est une suite de lignes
//   livres.garder(livre), livres.garde(), livres.retirer()     le livre gardé sur l'appareil
//   livres.choisir(oui), livres.choisi()                       lit-on ce livre, ou la traduction du site ?
// Une erreur à montrer au lecteur porte sa phrase dans « pourLire ».
const livres=(()=>{
  const refus=phrase=>Object.assign(Error(phrase),{pourLire:phrase});
  // --- Le zip ---
  const ouvrir=async fichier=>{
    const o=new Uint8Array(await fichier.arrayBuffer()),v=new DataView(o.buffer),pas=refus('Ce fichier n’est pas un EPUB lisible.');
    let f=o.length-22;while(f>=0&&v.getUint32(f,true)!==0x06054b50)f--;
    if(f<0)throw pas;
    const entrees=new Map(),lettres=new TextDecoder();
    let p=v.getUint32(f+16,true);
    for(let n=v.getUint16(f+10,true);n--;){
      if(v.getUint32(p,true)!==0x02014b50)throw pas;
      const nom=v.getUint16(p+28,true);
      entrees.set(lettres.decode(o.subarray(p+46,p+46+nom)),{mode:v.getUint16(p+10,true),long:v.getUint32(p+20,true),place:v.getUint32(p+42,true)});
      p+=46+nom+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
    return{a:nom=>entrees.has(nom),async texte(nom){
      const e=entrees.get(nom);if(!e)throw pas;
      const d=e.place+30+v.getUint16(e.place+26,true)+v.getUint16(e.place+28,true),brut=o.subarray(d,d+e.long);
      if(!e.mode)return lettres.decode(brut);
      if(e.mode!==8)throw pas;
      return new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}}};
  const lireXml=(t,type='application/xml')=>{
    const d=new DOMParser().parseFromString(t,type);
    return d.querySelector('parsererror')?new DOMParser().parseFromString(t,'text/html'):d};
  const chemin=(base,href)=>{const [f,ancre]=href.split('#');return[decodeURIComponent(new URL(f||base.split('/').pop(),'http://x/'+base).pathname).slice(1),ancre&&decodeURIComponent(ancre)]};
  const net=t=>t.replace(/[\s\u00a0\u202f]+/g,' ').trim();
  const tous=(d,nom)=>[...d.getElementsByTagNameNS('*',nom)];
  // --- Les chants, d'après la table des matières ---
  const ROMAINS=Array.from({length:24},(_,i)=>['','X','XX'][Math.floor((i+1)/10)]+['','I','II','III','IV','V','VI','VII','VIII','IX'][(i+1)%10]);
  const rang=t=>{const m=/^(?:(?:chant|rhapsodie|livre)\s+)?([ivx]+|\d+|premier)(?![\p{L}\d])/iu.exec(t);if(!m)return 0;
    return/^p/i.test(m[1])?1:+m[1]||ROMAINS.indexOf(m[1].toUpperCase())+1};
  const chercher=(table,titre)=>{
    const departs=table.flatMap((e,i)=>/\biliade\b/i.test(e.nom)?[i]:[]);
    if(/iliade/i.test(titre))departs.push(-1);
    for(const i of departs){
      const trouves=[];
      for(let j=i+1;j<table.length&&trouves.length<24;j++){
        if(/odyss[ée]e/i.test(table[j].nom))break;
        const r=rang(table[j].nom);
        if(r===trouves.length+1)trouves.push(j);else if(r===1){trouves.length=0;trouves.push(j)}}
      if(trouves.length===24)return trouves}
    throw refus('Je n’ai pas trouvé les vingt-quatre chants de l’Iliade dans la table des matières de ce livre.')};
  // --- Le texte d'un chant ---
  const ECART='aside,sup,hr,h1,h2,h3,h4,h5,h6,header,script,style,[role=doc-noteref],[role=doc-pagebreak],[role=doc-backlink]';
  const notes=/(^|[\s_-])(foot|end|def)?notes?($|[\s_\d-])|footnote|endnote|appel/i;
  const purger=corps=>{
    for(const e of [...corps.querySelectorAll('*')]){
      const type=e.getAttribute('epub:type')??'',texte=e.textContent.trim();
      if(e.matches(ECART)||/note|pagebreak/.test(type)||notes.test(e.getAttribute('class')??'')
        ||e.localName==='a'&&e.hasAttribute('href')&&/^[[(]?(\d+|[a-z*†])[\])]?$/i.test(texte) // appel de note
        ||e.localName==='span'&&/num|vers/i.test(e.getAttribute('class')??'')&&/^\d+$/.test(texte)) // numéro de vers
        e.setAttribute('data-hors','')}};
  const hors=n=>!!n.parentElement?.closest('[data-hors]');
  // Les lignes d'un morceau de page, entre deux repères ; '' marque un blanc.
  const lignes=(corps,debut,fin)=>{
    const blocs=[...corps.querySelectorAll('p,li,div,blockquote,dd')].filter(e=>!e.querySelector('p,li,div,blockquote,dd'));
    const apres=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)||a.contains(b)||b.contains(a);
    const r=[];
    for(const b of blocs){
      if(debut&&!apres(debut,b)||fin&&(b.contains(fin)||!apres(b,fin)))continue;
      if(b.closest('[data-hors]'))continue;
      let t='';
      const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
      for(let n;n=w.nextNode();){if(n.nodeType===3){if(!hors(n))t+=n.data.replace(/\s+/g,' ')}else if(n.localName==='br')t+='\n'}
      for(const l of t.split('\n')){
        const s=net(l);
        if((s.match(/[\u0370-\u03ff\u1f00-\u1fff]/g)??[]).length>s.length/3)continue; // exergue grec
        r.push(s)}}
    return r};
  // En vers, les lignes se réunissent jusqu'au blanc suivant ; un bloc trop long se coupe à la fin d'une phrase.
  const composer=r=>{
    const pleines=r.filter(Boolean),milieu=pleines.map(l=>l.length).sort((a,b)=>a-b)[pleines.length>>1];
    if(!(pleines.length>150&&milieu<95))return pleines;
    const sortie=[];let bloc=[];
    const clore=()=>{if(bloc.length)sortie.push(bloc.join('\n'));bloc=[]};
    for(const l of r){if(!l){clore();continue}bloc.push(l);if(bloc.length>=14&&/[.!?…][ »”]*$/.test(l))clore()}
    clore();return sortie};
  const lire=async fichier=>{
    if(!('DecompressionStream' in window))throw refus('Ce navigateur est trop ancien pour lire un EPUB.');
    const z=await ouvrir(fichier);
    if(z.a('META-INF/encryption.xml')&&/\.x?html?["#]/i.test(await z.texte('META-INF/encryption.xml')))throw refus('Ce livre est protégé par un verrou numérique : la page ne peut pas le lire.');
    const opf=tous(lireXml(await z.texte('META-INF/container.xml')),'rootfile')[0].getAttribute('full-path'),paquet=lireXml(await z.texte(opf));
    const titre=net(tous(paquet,'title')[0]?.textContent??'')||fichier.name.replace(/\.epub$/i,'');
    const pieces=new Map(tous(paquet,'item').map(e=>[e.getAttribute('id'),{place:chemin(opf,e.getAttribute('href'))[0],type:e.getAttribute('media-type'),plus:e.getAttribute('properties')??''}]));
    const dos=tous(paquet,'itemref').map(e=>pieces.get(e.getAttribute('idref'))?.place).filter(Boolean);
    // La table : toc.ncx, ou le sommaire de l'EPUB 3.
    const ncx=[...pieces.values()].find(p=>p.type==='application/x-dtbncx+xml'),nav=[...pieces.values()].find(p=>/\bnav\b/.test(p.plus));
    let table=[];
    if(ncx)table=tous(lireXml(await z.texte(ncx.place)),'navPoint').map(e=>({nom:net(tous(e,'text')[0].textContent),lieu:chemin(ncx.place,tous(e,'content')[0].getAttribute('src'))}));
    if(!table.length&&nav){const d=lireXml(await z.texte(nav.place)),zone=tous(d,'nav').find(e=>/toc/.test(e.getAttribute('epub:type')??''))??d;
      table=tous(zone,'a').filter(a=>a.getAttribute('href')).map(a=>({nom:net(a.textContent),lieu:chemin(nav.place,a.getAttribute('href'))}))}
    const pages=new Map(),corps=async nom=>{
      if(!pages.has(nom)){const d=lireXml(await z.texte(nom),'application/xhtml+xml'),b=tous(d,'body')[0];purger(b);pages.set(nom,b)}
      return pages.get(nom)};
    const repere=(b,id)=>id?b.querySelector(`[id="${CSS.escape(id)}"]`):null;
    const chants=[];
    for(const j of chercher(table,titre)){
      const [f,a]=table[j].lieu,suivant=table.slice(j+1).find(e=>e.lieu[0]!==f||e.lieu[1]!==a)?.lieu;
      const i=dos.indexOf(f),k=suivant?dos.indexOf(suivant[0]):dos.length,r=[];
      for(let n=i;n<=k&&n<dos.length;n++){
        if(n===k&&n!==i&&!suivant?.[1])break;
        const b=await corps(dos[n]),fin=n===k?repere(b,suivant[1]):null;
        if(n===k&&!fin)break;
        r.push(...lignes(b,n===i?repere(b,a):null,fin))}
      const ps=composer(r);
      if(ps.join('').length<3000)throw refus('Le texte des chants n’a pas pu être lu dans ce livre.');
      chants.push(ps);
      for(const nom of pages.keys())if(dos.indexOf(nom)<k)pages.delete(nom)}
    return{titre,chants}};
  // --- L'appareil ---
  const base=()=>new Promise((oui,non)=>{const d=indexedDB.open('homere',1);
    d.onupgradeneeded=()=>d.result.createObjectStore('livres');d.onsuccess=()=>oui(d.result);d.onerror=()=>non(d.error)});
  const agir=async(mode,faire)=>{const b=await base();
    try{return await new Promise((oui,non)=>{const t=b.transaction('livres',mode),d=faire(t.objectStore('livres'));
      t.oncomplete=()=>oui(d.result);t.onerror=t.onabort=()=>non(t.error)})}finally{b.close()}};
  return{lire,
    garder(l){navigator.storage?.persist?.().catch(()=>{});return agir('readwrite',m=>m.put(l,'iliade'))},
    garde:()=>agir('readonly',m=>m.get('iliade')).then(l=>l??null),
    retirer:()=>agir('readwrite',m=>m.delete('iliade')),
    choisir(oui){try{oui?localStorage.setItem('iliade','livre'):localStorage.removeItem('iliade')}catch{}},
    choisi(){try{return localStorage.getItem('iliade')==='livre'}catch{return false}}}})();
