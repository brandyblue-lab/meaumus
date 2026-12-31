// Les ebooks chargés par le lecteur : lus dans le navigateur, gardés sur l'appareil (IndexedDB), jamais envoyés.
// Servent la bibliothèque (le codex « + » et l'étalage), leur lecteur (ebook/) et le tirage au hasard (hasard/modules.js).
// EPUB est lu ici ; MOBI, AZW3 et KFX par kindle.js, chargé seulement s'il en faut. Les deux rendent une même « source », dont monter() fait le livre.
//   ebooks.lire(fichier)      → livre : {id, titre, auteur, nom, langue, date, table, parties, cibles, images}, sans rien garder
//     nom      le nom de famille, pour la couverture
//     table    le sommaire : [{nom, niveau, k}], k = rang de la partie où mène l'entrée
//     parties  [{nom, sous, blocs}] ; un bloc est un paragraphe ou un titre, en HTML sûr (voir convertir)
//     cibles   où mènent les liens <a data-l="n"> du texte : [partie, bloc], ou null
//     images   [{type, octets, l, h}], désignées dans le texte par <img data-i="n">
//   ebooks.garder(livre)      le garde ; rejetée si l'appareil refuse, mais le livre reste lisible le temps de la visite
//   ebooks.fiches()           ce qu'il faut pour l'étalage, sans le texte : [{id, titre, auteur, nom, date}]
//   ebooks.ouvrir(id), ebooks.images(id, rangs), ebooks.retirer(id)
// Une erreur à montrer au lecteur porte sa phrase dans « pourLire ».
const ebooks=(()=>{
  const ICI=document.currentScript?.src;
  const refus=phrase=>Object.assign(Error(phrase),{pourLire:phrase});
  const net=t=>(t??'').replace(/[\s\u00a0\u202f]+/g,' ').trim();
  const sur=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const tous=(d,nom)=>[...d.getElementsByTagNameNS('*',nom)];
  const nu=h=>h.replace(/<br>/g,' ').replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|quot);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"'})[e]);

  // --- Le zip ---
  const dezipper=async o=>{
    const v=new DataView(o.buffer),lettres=new TextDecoder(),pas=refus('Ce fichier n’est pas un livre lisible.');
    let f=o.length-22;const limite=Math.max(0,f-65600);
    while(f>=limite&&v.getUint32(f,true)!==0x06054b50)f--;
    if(f<limite)throw pas;
    const entrees=new Map();let p=v.getUint32(f+16,true);
    try{for(let n=v.getUint16(f+10,true);n--;){
      if(v.getUint32(p,true)!==0x02014b50)throw pas;
      const nom=v.getUint16(p+28,true);
      entrees.set(lettres.decode(o.subarray(p+46,p+46+nom)),{mode:v.getUint16(p+10,true),long:v.getUint32(p+20,true),place:v.getUint32(p+42,true)});
      p+=46+nom+v.getUint16(p+30,true)+v.getUint16(p+32,true)}}catch{throw pas}
    const octets=async nom=>{
      const e=entrees.get(nom);if(!e)throw pas;
      const d=e.place+30+v.getUint16(e.place+26,true)+v.getUint16(e.place+28,true),brut=o.subarray(d,d+e.long);
      if(!e.mode)return brut.slice();
      if(e.mode!==8)throw pas;
      return new Uint8Array(await new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
    // Le jeu de caractères : la marque d'ordre des octets, puis la déclaration du fichier, sinon UTF-8.
    const texte=async nom=>{
      const b=await octets(nom),debut=lettres.decode(b.subarray(0,200));
      const jeu=b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':/encoding=["']([\w-]+)/.exec(debut)?.[1]||'utf-8';
      try{return new TextDecoder(jeu).decode(b)}catch{return lettres.decode(b)}};
    return{noms:[...entrees.keys()],a:nom=>entrees.has(nom),octets,texte}};

  const VIDES=/^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  // Un XML mal formé est relu comme du HTML, qui ne connaît pas les balises fermées sur elles-mêmes : on les ferme pour lui.
  const lireXml=(t,type='application/xml')=>{
    const d=new DOMParser().parseFromString(t,type);
    return tous(d,'parsererror').length?new DOMParser().parseFromString(t.replace(/<([\w:]+)((?:\s[^<>]*)?)\/>/g,(m,b,a)=>VIDES.test(b)?m:`<${b}${a}></${b}>`),'text/html'):d};
  const decoder=t=>{try{return decodeURIComponent(t)}catch{return t}};
  // [fichier, ancre] d'une adresse écrite dans le fichier « base » ; null si elle sort du livre.
  const chemin=(base,href)=>{
    try{const u=new URL(href,'http://livre/'+base.split('/').map(encodeURIComponent).join('/'));
      return u.host==='livre'?[decoder(u.pathname).slice(1),decoder(u.hash.slice(1))]:null}catch{return null}};

  // --- Les styles qui portent un sens : italique, gras, petites capitales, exposants, alignement, blancs ---
  const enEm=v=>{const m=/^(-?[\d.]+)(em|rem|px|pt|%)$/.exec(v||'');return m?m[1]/{em:1,rem:1,px:16,pt:12,'%':4.5}[m[2]]:0};
  const LUES=['fontStyle','fontWeight','fontVariant','textAlign','verticalAlign','display','marginTop','marginBottom','marginLeft'];
  const prendre=(s,dans={})=>{for(const c of LUES)if(s[c])dans[c]=s[c];return dans};
  const poids=s=>(s.match(/#/g)||[]).length*100+(s.match(/[.[:]/g)||[]).length*10+(s.match(/(^|[\s>+~])[a-z]/gi)||[]).length;
  const regles=css=>{
    try{const f=new CSSStyleSheet();f.replaceSync(css);
      return[...f.cssRules].flatMap(r=>{
        const props=r.selectorText&&prendre(r.style);
        return props&&Object.keys(props).length?r.selectorText.split(',').map(s=>({s,poids:poids(s),props})):[]})}
    catch{return[]}};
  const styler=(doc,liste)=>{
    const m=new Map();
    for(const {s,props} of [...liste].sort((a,b)=>a.poids-b.poids))
      try{for(const e of doc.querySelectorAll(s))m.set(e,{...m.get(e),...props})}catch{}
    return e=>e.hasAttribute('style')&&e.style?prendre(e.style,{...m.get(e)}):m.get(e)??{}};

  // --- D'une page du livre à des blocs ---
  // Rien du livre n'est recopié tel quel : seuls passent le texte, échappé, et les balises écrites ici. Le livre s'affiche à l'adresse du site ; il ne doit pouvoir y exécuter rien.
  const BLOCS=new Set('address article aside blockquote body center dd details div dl dt figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tbody thead tfoot caption tr td th ul'.split(' '));
  const RIEN=new Set('script style template head title noscript iframe object embed audio video canvas input select textarea button rt rp map link meta'.split(' '));
  const FERMER={i:'</i>',b:'</b>',sup:'</sup>',sub:'</sub>',pc:'</span>',droit:'</span>',a:'</a>'};
  // etat : {blocs, ids: Map « fichier#ancre » → rang du bloc, liens: [« fichier#ancre »], image(chemin) → rang ou null}
  const convertir=(corps,fichier,style,etat)=>{
    let html='',plein=false,fixe=false,blanc=true,lignes=0,espace='',puce='',marques=[];
    const ouvrante=m=>m[1],vider=()=>{html=marques.map(ouvrante).join('');plein=fixe=false;blanc=true;lignes=0};
    const clore=ici=>{
      if(!plein){if(fixe)espace='espace';vider();return}
      let h=html+marques.map(m=>FERMER[m[0]]).reverse().join('');
      for(let avant='';avant!==h;){avant=h;h=h.replace(/<(i|b|sup|sub)><\/\1>|<(a|span) [^>]*><\/\2>/g,'').replace(/^((?:<(?!img)[^>]*>)*?)(?:<br>|\s)+/,'$1').replace(/(?:<br>|\s)+((?:<\/[^>]*>)*)$/,'$1')}
      const t=nu(h).trim(),titre=ici.titre&&t.length<300&&t,classes=[];
      if(!titre){
        if(!t)classes.push('image');
        else if(/^[\s*⁂•·⁎✻✽❦☙~#–—-]+$/.test(t))classes.push('etoile');
        else{if(lignes>1)classes.push('vers');if(ici.liste)classes.push('puce');if(ici.cite)classes.push('citation');if(ici.aligne)classes.push(ici.aligne)}}
      if(espace)classes.push(espace);else if(ici.avant)classes.push('marge');
      espace=ici.apres?'marge':'';
      h=puce+h;puce='';
      const b=titre?(ici.titre<3?'h2':'h3'):'p';
      etat.blocs.push(`<${b}${classes.length?` class="${classes.join(' ')}"`:''}>${h}</${b}>`);vider()};
    const ecrire=(t,garde)=>{
      if(garde){for(const [k,l] of t.replace(/\r\n?/g,'\n').split('\n').entries()){if(k){html+='<br>';lignes++}if(l.trim())plein=true;html+=sur(l)}return}
      t=t.replace(/[ \t\r\n\f]+/g,' ');if(blanc)t=t.replace(/^ /,'');
      if(!t)return;
      if(/[^\s\u00a0]/.test(t))plein=true;else if(/\u00a0/.test(t))fixe=true;
      blanc=t.endsWith(' ');html+=sur(t)};
    const visiter=(n,c)=>{
      if(n.nodeType===3||n.nodeType===4){ecrire(n.data,c.pre);return}
      if(n.nodeType!==1)return;
      const nom=n.localName.toLowerCase(),s=nom==='body'?{}:style(n);
      for(const id of [n.getAttribute('id'),nom==='a'&&n.getAttribute('name')])if(id&&!etat.ids.has(fichier+'#'+id))etat.ids.set(fichier+'#'+id,etat.blocs.length);
      if(RIEN.has(nom)||s.display==='none'||n.hasAttribute('hidden')||/pagebreak/.test((n.getAttribute('epub:type')??'')+(n.getAttribute('role')??'')))return;
      if(nom==='br'){if(!c.cellule){html+='<br>';lignes++;blanc=true}else ecrire(' ');return}
      if(nom==='hr'){clore(c.bloc);etat.blocs.push('<p class="etoile">*</p>');return}
      if(nom==='img'||nom==='image'){
        const l=chemin(fichier,n.getAttribute('src')??n.getAttribute('href')??n.getAttribute('xlink:href')??n.getAttributeNS('http://www.w3.org/1999/xlink','href')??''),i=l&&etat.image(l[0]);
        if(i!=null){html+=`<img data-i="${i}" alt="${sur(net(n.getAttribute('alt')))}">`;plein=true;blanc=false}
        return}
      if(nom==='svg'){for(const x of tous(n,'image'))visiter(x,c);return}
      const enfants=c=>{for(const x of n.childNodes)visiter(x,c)};
      // Un tableau : une ligne par rang, ses cases séparées d'un point ; celui qui n'a qu'une colonne n'est qu'une mise en page.
      if(nom==='table')c={...c,colonnes:Math.max(0,...tous(n,'tr').map(r=>[...r.children].filter(x=>net(x.textContent)).length))};
      if((nom==='td'||nom==='th')&&c.colonnes>1){if(plein&&net(n.textContent))ecrire(' · ');enfants({...c,cellule:true});return}
      const gras=s.fontWeight?/bold|[6-9]00/.test(s.fontWeight):/^(b|strong)$/.test(nom)||undefined;
      const penche=s.fontStyle?/italic|oblique/.test(s.fontStyle):/^(i|em|cite|dfn|var)$/.test(nom)||undefined;
      const dans={...c},poses=[];
      const enBloc=!c.cellule&&(BLOCS.has(nom)||/^(block|table|list-item|flex)$/.test(s.display??'')&&n.textContent.trim().length>3);
      if(enBloc){
        clore(c.bloc);
        const b={...c.bloc,avant:false,apres:false};
        if(/^h[1-6]$/.test(nom))b.titre=+nom[1];
        if(nom==='blockquote'||enEm(s.marginLeft)>=1.8&&nom==='p')b.cite=true;
        const a=s.textAlign||(nom==='center'?'center':'');if(a)b.aligne=/center/.test(a)?'centre':/right|end/.test(a)?'droite':'';
        if(nom==='p'||nom==='div'){b.avant=enEm(s.marginTop)>=1;b.apres=enEm(s.marginBottom)>=1}
        if(nom==='li')b.liste=true;
        dans.bloc=b;
        if(nom==='pre')dans.pre=true}
      else if(c.cellule&&BLOCS.has(nom)&&plein)ecrire(' ');
      const marquer=(m,ouvre)=>{poses.push(m);marques.push([m,ouvre]);html+=ouvre};
      if(penche&&!c.i){marquer('i','<i>');dans.i=true}
      else if(penche===false&&c.i||penche&&c.i&&!enBloc&&/^(i|em|cite)$/.test(nom)){marquer('droit','<span class="droit">');dans.i=false}
      if(gras&&!c.b&&!dans.bloc.titre){marquer('b','<b>');dans.b=true}
      if(/small-caps/.test(s.fontVariant??'')&&!c.pc){marquer('pc','<span class="pc">');dans.pc=true}
      const haut=nom==='sup'||s.verticalAlign==='super',bas=nom==='sub'||s.verticalAlign==='sub';
      if((haut||bas)&&!enBloc&&!c.haut){marquer(haut?'sup':'sub',haut?'<sup>':'<sub>');dans.haut=true}
      if(nom==='a'&&n.hasAttribute('href')&&!c.lien){
        const h=n.getAttribute('href').trim(),court=net(n.textContent).length<8;
        if(/^https?:\/\//i.test(h)){marquer('a',`<a href="${sur(h)}" target="_blank" rel="noopener noreferrer">`);dans.lien=true}
        else if(!/^[a-z][\w+.-]*:/i.test(h)&&(!dans.bloc.titre||court)){ // le titre d'un chapitre renvoie souvent au sommaire : ce n'est pas un lien utile
          const l=chemin(fichier,h);if(l){marquer('a',`<a href="#" data-l="${etat.liens.push(l[0]+(l[1]?'#'+l[1]:''))-1}">`);dans.lien=true}}}
      if(nom==='li'&&enBloc){const ol=n.parentElement;
        puce=ol?.localName==='ol'?(+ol.getAttribute('start')||1)+[...ol.children].filter(x=>x.localName==='li').indexOf(n)+'. ':'– '}
      enfants(dans);
      if(enBloc)clore(dans.bloc);
      for(const m of poses.reverse()){marques.pop();html+=FERMER[m]}
      if(enBloc)vider()};
    visiter(corps,{bloc:{}});clore({})};

  // Les dimensions d'une image, lues dans son en-tête : sa place est réservée avant qu'elle paraisse.
  const mesurer=o=>{
    const v=new DataView(o.buffer,o.byteOffset,o.byteLength);
    try{
      if(v.getUint32(0)===0x89504e47)return[v.getUint32(16),v.getUint32(20)];
      if(v.getUint32(0)===0x47494638)return[v.getUint16(6,true),v.getUint16(8,true)];
      if(v.getUint16(0)===0xffd8)for(let p=2;p<o.length;){
        const m=v.getUint16(p);if(m>=0xffc0&&m<=0xffcf&&![0xffc4,0xffc8,0xffcc].includes(m))return[v.getUint16(p+7),v.getUint16(p+5)];
        p+=2+v.getUint16(p+2)}}catch{}
    return[0,0]};

  // --- Du livre à ses parties, d'après sa table des matières ---
  const longueur=(blocs,de,a)=>{let n=0;for(let i=de;i<a;i++)n+=nu(blocs[i]).length;return n};
  const LONG=200000,COUPE=70000; // une partie trop longue pour être montrée d'un coup est coupée, à un titre ou à un changement de fichier
  const decouper=({blocs,ids,liens},departs,table)=>{
    const placer=l=>{const[f,a]=l.split('#');return ids.get(l)??(a!==undefined||departs.has(l)?departs.get(f):undefined)};
    let entrees=table.map(e=>({nom:e.nom||'Sans titre',niveau:e.niveau,b:placer(e.lieu)})).filter(e=>e.b<blocs.length);
    if(!entrees.length)
      for(const [f,b] of [...departs].sort((x,y)=>x[1]-y[1])){
        const fin=Math.min(blocs.length,...[...departs.values()].filter(x=>x>b)),t=blocs.slice(b,Math.min(fin,b+6)).find(x=>/^<h/.test(x));
        if(t)entrees.push({nom:net(nu(t)),niveau:0,b})}
    const premier=Math.min(blocs.length,...entrees.map(e=>e.b));
    if(premier>0)entrees.unshift({nom:entrees.length?'Premières pages':'Le texte',niveau:0,b:0});
    const bornes=[...new Set(entrees.map(e=>e.b))].sort((a,b)=>a-b);
    // « Première partie », seule sur sa page, est réunie au chapitre qui suit.
    for(let i=0;i<bornes.length-1;){
      const e=entrees.findLastIndex(x=>x.b===bornes[i]),s=entrees[e+1];
      if(s&&s.b===bornes[i+1]&&s.niveau>entrees[e].niveau&&longueur(blocs,bornes[i],bornes[i+1])<300)bornes.splice(i+1,1);else i++}
    const parties=[],rangs=new Map(),debuts=[],fichiers=new Set(departs.values());
    bornes.forEach((b,i)=>{
      const fin=bornes[i+1]??blocs.length,la=entrees.filter(e=>e.b>=b&&e.b<fin),e=la.at(-1),j=entrees.indexOf(e);
      const parent=entrees.slice(0,j).findLast(x=>x.niveau<e.niveau);
      const coupes=[b];let n=0,reste=longueur(blocs,b,fin);
      if(reste>LONG)for(let x=b;x<fin;x++){
        if(n>COUPE&&reste>COUPE/3&&(fichiers.has(x)||/^<h/.test(blocs[x]))||n>LONG){coupes.push(x);n=0}
        const l=nu(blocs[x]).length;n+=l;reste-=l}
      coupes.forEach((x,m)=>{debuts.push(x);
        parties.push({nom:e.nom+(m?`, suite${coupes.length>2?' '+m:''}`:''),sous:parent?.nom??'',blocs:blocs.slice(x,coupes[m+1]??fin)})})});
    const situer=b=>{let k=debuts.length-1;while(k&&debuts[k]>b)k--;return[k,b-debuts[k]]};
    return{parties,table:entrees.map(e=>({nom:e.nom,niveau:e.niveau,k:situer(e.b)[0]})),
      cibles:liens.map(l=>{const b=placer(l);return b<blocs.length?situer(b):null})}};

  // --- Le livre entier ---
  const PARTICULES=/(?:^|\s)((?:(?:la|le|les|du|des|van|von|der|den|di|da|del|della|el|al|ibn|ben|saint|mac)\s+)*\S+)$/i;
  // Bien des livres écrivent « Quignard Pascal » : un prénom courant en dernier fait prendre le premier mot.
  const PRENOMS=/^(Adrien|Alain|Albert|Alexandre|Alfred|André|Andrée|Anne|Annie|Antoine|Arthur|Benjamin|Bernard|Blaise|Catherine|Charles|Christian|Claire|Claude|Colette|Daniel|Denis|Édouard|Elena|Émile|Emmanuel|Éric|Ernest|Eugène|Fernand|Fiodor|Francis|Franck|François|Françoise|Franz|Frédéric|Friedrich|Gabriel|George|Georges|Gérard|Gilles|Guillaume|Gustave|Guy|Henri|Henry|Hélène|Honoré|Hubert|Jack|Jacques|James|Jane|Jean|Jean-\p{L}+|Jeanne|John|Jorge|Joseph|Jules|Julien|Karl|Laurent|Léon|Louis|Louis-\p{L}+|Louise|Lucien|Marc|Marcel|Marguerite|Maria|Marie|Martin|Maurice|Max|Michel|Milan|Nathalie|Nicolas|Olivier|Oscar|Pascal|Patrick|Paul|Philippe|Pierre|Pierre-\p{L}+|Raymond|René|Richard|Robert|Roger|Roland|Romain|Samuel|Sigmund|Simone|Stefan|Stéphane|Stephen|Sylvain|Sylvie|Théophile|Thomas|Umberto|Victor|Virginia|Virginie|Walter|William|Yves)$/iu;
  const famille=(t,range)=>net(/,/.test(range)?range.split(',')[0]:/,/.test(t)?t.split(',')[0]:t.split(' ').length===2&&PRENOMS.test(t.split(' ')[1])&&!PRENOMS.test(t.split(' ')[0])?t.split(' ')[0]:PARTICULES.exec(t)?.[1]??t);
  const empreinte=t=>{let a=0x811c9dc5,b=0x9e3779b9;for(const c of t){a=Math.imul(a^c.codePointAt(0),0x01000193);b=Math.imul(b^c.codePointAt(0),0x85ebca6b)+a|0}return(a>>>0).toString(36)+(b>>>0).toString(36)};
  const lireEpub=async(z,fichier)=>{
    if(!z.a('META-INF/container.xml'))throw refus('Ce fichier n’est pas un livre lisible.');
    // Seules les polices peuvent être brouillées sans que le livre soit verrouillé.
    if(z.a('META-INF/encryption.xml')&&tous(lireXml(await z.texte('META-INF/encryption.xml')),'EncryptedData').some(e=>!/idpf\.org\/2008\/embedding|adobe\.com\/pdf\/enc/.test(tous(e,'EncryptionMethod')[0]?.getAttribute('Algorithm')??'')))
      throw refus('Ce livre est protégé par un verrou numérique : seule l’application du libraire peut l’ouvrir.');
    const opf=decoder(tous(lireXml(await z.texte('META-INF/container.xml')),'rootfile')[0]?.getAttribute('full-path')??''),paquet=lireXml(await z.texte(opf));
    const attribut=(e,nom)=>[...e.attributes].find(a=>a.name.split(':').pop()===nom)?.value??'';
    const metas=tous(paquet,'meta'),precise=(e,p)=>attribut(e,p)||net(metas.find(m=>m.getAttribute('refines')==='#'+e.id&&e.id&&m.getAttribute('property')===p)?.textContent);
    const titre=net(tous(paquet,'title')[0]?.textContent);
    const createurs=tous(paquet,'creator').filter(e=>net(e.textContent)),auteurs=createurs.filter(e=>/^(aut)?$/.test(precise(e,'role')));
    const langue=/^[a-z]{2,3}(-\w+)*$/i.exec(net(tous(paquet,'language')[0]?.textContent))?.[0]??'';
    const pieces=new Map(tous(paquet,'item').map(e=>[e.getAttribute('id'),{place:chemin(opf,e.getAttribute('href')??'')?.[0],type:e.getAttribute('media-type')??'',plus:e.getAttribute('properties')??''}]));
    const types=new Map([...pieces.values()].map(p=>[p.place,p.type]));
    const nav=[...pieces.values()].find(p=>/\bnav\b/.test(p.plus)),ncx=[...pieces.values()].find(p=>p.type==='application/x-dtbncx+xml');
    const dos=tous(paquet,'itemref').map(e=>pieces.get(e.getAttribute('idref'))).filter(p=>p&&p!==nav&&z.a(p.place)&&!/^image\//.test(p.type)).map(p=>p.place);
    // La table : celle de l'EPUB 3 ou toc.ncx, la plus complète des deux.
    const profondeur=(e,noms)=>{let n=0;for(let p=e.parentElement;p;p=p.parentElement)if(noms.test(p.localName))n++;return n},tables=[[]];
    const adresse=(base,h)=>{const l=chemin(base,h??'');return l?l[0]+(l[1]?'#'+l[1]:''):''};
    if(ncx&&z.a(ncx.place))try{tables.push(tous(lireXml(await z.texte(ncx.place)),'navPoint').map(e=>({nom:net(tous(e,'text')[0]?.textContent),niveau:profondeur(e,/^navpoint$/i),lieu:adresse(ncx.place,tous(e,'content')[0]?.getAttribute('src'))})))}catch{}
    if(nav&&z.a(nav.place))try{const d=lireXml(await z.texte(nav.place)),zone=tous(d,'nav').find(e=>/\btoc\b/.test(e.getAttribute('epub:type')??''))??tous(d,'nav')[0]??d;
      tables.push(tous(zone,'a').filter(a=>a.getAttribute('href')).map(a=>({nom:net(a.textContent),niveau:Math.max(0,profondeur(a,/^ol$/i)-1),lieu:adresse(nav.place,a.getAttribute('href'))})))}catch{}
    const table=tables.sort((a,b)=>b.length-a.length)[0];

    const feuilles=new Map(),pages=[...new Set(dos)].map(f=>({nom:f,async ouvrir(){
      const doc=lireXml(await z.texte(f),'application/xhtml+xml'),css=[];
      for(const e of [...tous(doc,'link'),...tous(doc,'style')]){
        if(e.localName==='style'){css.push(...regles(e.textContent));continue}
        const l=/stylesheet/i.test(e.getAttribute('rel')??'')&&chemin(f,e.getAttribute('href')??'')?.[0];
        if(l&&z.a(l)){if(!feuilles.has(l))feuilles.set(l,regles(await z.texte(l)));css.push(...feuilles.get(l))}}
      return{doc,css}}}));
    return{titre,auteurs:(auteurs.length?auteurs:createurs).map(e=>[net(e.textContent),precise(e,'file-as')]),langue,cle:net(tous(paquet,'identifier')[0]?.textContent),pages,table,
      image:async l=>z.a(l)?{type:types.get(l)??'',octets:await z.octets(l).catch(()=>new Uint8Array())}:null}};

  // D'une source à un livre. Les images sont notées au passage, et prises ensuite, une par une.
  const monter=async(s,fichier)=>{
    const titre=s.titre||fichier.name.replace(/\.\w+$/,''),auteur=[...new Set(s.auteurs.map(a=>a[0]))].join(', '),nom=s.auteurs.length?famille(...s.auteurs[0]):'';
    const langue=/^[a-z]{2,3}(-\w+)*$/i.exec(s.langue)?.[0]??'';
    const images=[],rangs=new Map(),IMAGES=/^image\/(jpe?g|png|gif|webp|avif)$/;
    const etat={blocs:[],ids:new Map(),liens:[],image(l){if(!rangs.has(l))rangs.set(l,images.push(l)-1);return rangs.get(l)}};
    const departs=new Map();
    for(const p of s.pages){
      departs.set(p.nom,etat.blocs.length);
      const {doc,css}=await p.ouvrir(),corps=tous(doc,'body')[0];
      if(corps)convertir(corps,p.nom,styler(doc,css),etat)}
    // Une image absente, ou d'une forme que les navigateurs ne montrent pas, est ôtée du texte.
    for(const [i,l] of images.entries()){const x=await s.image(l);images[i]=null;
      if(x&&IMAGES.test(x.type)&&x.octets.length){const [L,H]=mesurer(x.octets);images[i]={type:x.type,octets:x.octets.buffer,l:L,h:H}}}
    const sansImage=/<img data-i="(\d+)"[^>]*>/g;
    etat.blocs=etat.blocs.map(b=>b.replace(sansImage,(m,i)=>images[i]?images[i].l?m.replace(/^<img data-i="\d+"/,`$& width="${images[i].l}" height="${images[i].h}"`):m:''));
    if(!etat.blocs.some(b=>b.includes('<img')||net(nu(b))))throw refus('Je n’ai trouvé aucun texte dans ce livre.');
    // Un blanc avant un paragraphe ne compte que s'il est rare : beaucoup de livres en mettent partout.
    const marge=/^<p class="([^"]* )?marge"/,rare=etat.blocs.filter(b=>marge.test(b)).length<etat.blocs.length/5;
    // De même pour les lignes vides : entre tous les paragraphes, elles ne séparent rien.
    if(etat.blocs.filter(b=>/^<p class="[^"]*espace"/.test(b)).length>etat.blocs.length*.45)etat.blocs=etat.blocs.map(b=>b.replace(/^(<p class="[^"]*?) ?espace"/,'$1"').replace(/^<p class=""/,'<p'));
    etat.blocs=etat.blocs.map(b=>marge.test(b)?b.replace(/ ?marge"/,m=>rare?m.replace('marge','espace'):'"').replace(' class=""',''):b);
    return{id:empreinte(titre+'|'+auteur+'|'+s.cle),titre,auteur,nom,langue,date:Date.now(),...decouper(etat,departs,s.table),images}};

  let outilsKindle=null;
  const chargerKindle=()=>outilsKindle??=new Promise((oui,non)=>{
    const e=document.createElement('script');e.src=new URL('kindle.js?v=1',ICI);
    e.onload=()=>oui(kindle);e.onerror=()=>{outilsKindle=null;e.remove();non(refus('La lecture des livres Kindle n’a pas pu être chargée. Vérifiez la connexion.'))};document.head.append(e)});
  const lire=async fichier=>{
    if(!('DecompressionStream' in self))throw refus('Ce navigateur est trop ancien pour lire un ebook.');
    const o=new Uint8Array(await fichier.arrayBuffer()),signe=String.fromCharCode(...o.subarray(0,80));
    if(signe.startsWith('%PDF'))throw refus('C’est un PDF : la bibliothèque lit les EPUB, MOBI, AZW3 et KFX.');
    if(signe.startsWith('TPZ'))throw refus('Ce livre Kindle est d’un format ancien (Topaz), que la bibliothèque ne lit pas.');
    const z=signe.startsWith('PK')?await dezipper(o):null;
    if(z&&(z.a('META-INF/container.xml')||!z.noms.length))return monter(await lireEpub(z,fichier),fichier);
    const s=await (await chargerKindle())(o,{refus,net,sur,tous,lireXml,regles,dezipper});
    if(!s)throw refus('Ce fichier n’est pas un livre lisible : la bibliothèque lit les EPUB, MOBI, AZW3 et KFX.');
    return monter(s,fichier)};

  // --- L'appareil ---
  // Trois rangements : les fiches de l'étalage, le texte des livres, et les images une à une, pour ne sortir que ce que l'on montre.
  const base=()=>new Promise((oui,non)=>{const d=indexedDB.open('ebooks',1);
    d.onupgradeneeded=()=>{for(const m of ['fiches','livres','images'])d.result.createObjectStore(m)};
    d.onsuccess=()=>oui(d.result);d.onerror=()=>non(d.error)});
  const agir=async(mode,faire)=>{const b=await base();
    try{return await new Promise((oui,non)=>{const t=b.transaction(['fiches','livres','images'],mode),d=faire(m=>t.objectStore(m));
      t.oncomplete=()=>oui(Array.isArray(d)?d.map(x=>x.result):d?.result);t.onerror=t.onabort=()=>non(t.error)})}finally{b.close()}};
  const siennes=id=>IDBKeyRange.bound([id],[id,[]]);
  // Les livres lus pendant cette visite ; dans la bibliothèque, le lecteur est dans un cadre et partage ceux de la page qui le contient.
  const visite=(()=>{try{return parent!==self&&parent.ebooksDeLaVisite||null}catch{return null}})()??(self.ebooksDeLaVisite=new Map());
  const fiche=({id,titre,auteur,nom,date})=>({id,titre,auteur,nom,date});
  // Un livre en un seul fichier, pour l'espace privé du lecteur (../compte.js) : la longueur du texte sur quatre octets, le texte en JSON, puis les images bout à bout ; le tout compressé.
  const emballer=async id=>{
    const [l,images]=await Promise.all([agir('readonly',m=>m('livres').get(id)),agir('readonly',m=>m('images').getAll(siennes(id)))]);if(!l)return null;
    const tete=new TextEncoder().encode(JSON.stringify({...l,images:images.map(x=>x&&{...x,octets:x.octets.byteLength})}));
    return new Response(new Blob([new Uint32Array([tete.length]),tete,...images.filter(Boolean).map(x=>x.octets)]).stream().pipeThrough(new CompressionStream('gzip'))).blob()};
  const deballer=async b=>{
    const o=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new Uint32Array(o,0,1)[0],l=JSON.parse(new TextDecoder().decode(new Uint8Array(o,4,n)));let i=4+n;
    l.images=l.images.map(x=>x&&{...x,octets:o.slice(i,i+=x.octets)});return l};
  return{lire,nu,emballer,deballer,
    garder(l){
      visite.set(l.id,l);navigator.storage?.persist?.().catch(()=>{});
      const {images,...texte}=l;
      return agir('readwrite',m=>{
        m('images').delete(siennes(l.id));images.forEach((x,i)=>m('images').put(x,[l.id,i]));
        m('livres').put(texte,l.id);m('fiches').put(fiche(l),l.id)}).then(()=>{visite.delete(l.id)})},
    fiches:()=>agir('readonly',m=>m('fiches').getAll()),
    ouvrir:async id=>visite.get(id)??await agir('readonly',m=>m('livres').get(id))??null,
    images:async(id,rangs)=>visite.has(id)?rangs.map(i=>visite.get(id).images[i]):agir('readonly',m=>rangs.map(i=>m('images').get([id,i]))),
    retirer(id){visite.delete(id);return agir('readwrite',m=>{m('fiches').delete(id);m('livres').delete(id);m('images').delete(siennes(id))})}}})();
