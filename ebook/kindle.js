// Les livres Kindle sans verrou : MOBI, AZW3 (et AZW) et KFX. Chargé par epub.js seulement quand le lecteur en choisit un.
//   kindle(octets, o)   → une source, telle que l'attend « monter » dans epub.js : {titre, auteurs: [[nom, nom rangé]], langue, cle, pages, table, image}
//     pages  [{nom, doc, css}], document déjà analysé et styles à lui appliquer ; table [{nom, niveau, lieu: « page#ancre »}] ; image(nom) → {type, octets} ou null
//   o : ce qu'epub.js prête, {refus, net, sur, tous, lireXml, regles, dezipper}
// Les textes de ces formats désignent leurs passages par un rang d'octet : ils sont manipulés en « chaînes d'octets », un caractère par octet, et décodés à la fin.
// Un lien qui ne mène nulle part reçoit l'adresse « x: », qu'epub.js laisse de côté.
const kindle=(()=>{
  const VERROU='Ce livre est protégé par un verrou numérique : seul Kindle peut l’ouvrir.';
  const enChaine=o=>{let s='';for(let i=0;i<o.length;i+=32768)s+=String.fromCharCode.apply(null,o.subarray(i,i+32768));return s};
  const enOctets=s=>{const o=new Uint8Array(s.length);for(let i=0;i<s.length;i++)o[i]=s.charCodeAt(i);return o};
  const base32=t=>parseInt(t,32);
  const genre=o=>{const h=enChaine(o.subarray(0,16));
    return h.startsWith('\xff\xd8\xff')?'image/jpeg':h.startsWith('\x89PNG')?'image/png':h.startsWith('GIF8')?'image/gif':h.startsWith('RIFF')&&h.slice(8,12)==='WEBP'?'image/webp':''};
  // Pose des repères <a id="r…"> aux rangs demandés ; un rang tombé dans une balise recule jusqu'à elle.
  const reperer=(s,rangs,saut)=>{
    let r='',fin=0;
    for(const n of [...new Set(rangs)].filter(n=>n>=0&&n<=s.length).sort((a,b)=>a-b)){
      let p=n;const o=s.lastIndexOf('<',p-1),f=s.lastIndexOf('>',p-1);if(o>f&&p-o<4000)p=o;
      if(saut){saut.lastIndex=p;p+=saut.exec(s)?.[0].length??0}
      p=Math.max(p,fin);r+=s.slice(fin,p)+`<a id="r${n}"></a>`;fin=p}
    return r+s.slice(fin)};

  // --- MOBI et AZW3 : un même tiroir (PalmDB), deux façons d'y ranger le texte ---
  // Le texte, compressé par blocs : rien (1), PalmDOC (2) ou Huffman (17480).
  const palmdoc=o=>{
    const r=[];
    for(let i=0;i<o.length;){
      const c=o[i++];
      if(c>=1&&c<=8){for(let n=c;n--&&i<o.length;)r.push(o[i++])}
      else if(c<128)r.push(c);
      else if(c>=192)r.push(32,c^128);
      else{const m=c<<8|o[i++],d=m>>3&0x7ff;if(d&&d<=r.length)for(let n=(m&7)+3;n--;)r.push(r[r.length-d])}}
    return Uint8Array.from(r)};
  const huffman=(huff,cdics)=>{
    const h=new DataView(huff.buffer,huff.byteOffset,huff.byteLength),d1=h.getUint32(8),d2=h.getUint32(12),haut=(v,l)=>(v+1)*2**(32-l)-1;
    const court=Array.from({length:256},(_,i)=>{const v=h.getUint32(d1+4*i),l=v&31;return[l,v&128,haut(v>>>8,l)]});
    const mini=[0],maxi=[0];for(let l=1;l<=32;l++){mini.push(h.getUint32(d2+8*l-8)*2**(32-l));maxi.push(haut(h.getUint32(d2+8*l-4),l))}
    const mots=[];
    for(const c of cdics){const v=new DataView(c.buffer,c.byteOffset,c.byteLength),n=Math.min(1<<v.getUint32(12),v.getUint32(8)-mots.length);
      for(let i=0;i<n;i++){const p=16+v.getUint16(16+2*i),l=v.getUint16(p);mots.push([c.subarray(p+2,p+2+(l&0x7fff)),l>>15])}}
    const ouvrir=(o,fond=0)=>{
      const r=[],bits=o.length*8;let p=0;
      while(p<bits){
        const b=p>>3,code=Math.floor(((o[b]*2**32+((o[b+1]??0)*2**24+((o[b+2]??0)<<16|(o[b+3]??0)<<8|(o[b+4]??0))))/2**(8-(p&7)))%2**32);
        let [l,direct,m]=court[code>>>24];
        if(!direct){while(l<32&&code<mini[l])l++;m=maxi[l]}
        if(!l||(p+=l)>bits)break;
        const mot=mots[Math.floor((m-code)/2**(32-l))];if(!mot)break;
        if(!mot[1]){if(fond>40)break;mot[0]=ouvrir(mot[0],fond+1);mot[1]=1}
        for(const x of mot[0])r.push(x)}
      return Uint8Array.from(r)};
    return ouvrir};
  // Un index (INDX) : [{nom, t: Map étiquette → valeurs}], et les libellés rangés à côté.
  const indexer=(fiche,n)=>{
    const vues=o=>new DataView(o.buffer,o.byteOffset,o.byteLength),tete=fiche(n);
    if(!tete||enChaine(tete.subarray(0,4))!=='INDX')return null;
    const v=vues(tete),nombre=v.getUint32(24),nlibelles=v.getUint32(52),x=v.getUint32(4);
    if(enChaine(tete.subarray(x,x+4))!=='TAGX')return null;
    const controles=v.getUint32(x+8),etiquettes=[];for(let p=x+12;p<x+v.getUint32(x+4);p+=4)etiquettes.push([...tete.subarray(p,p+4)]);
    const entrees=[];
    for(let k=1;k<=nombre;k++){
      const o=fiche(n+k);if(!o||enChaine(o.subarray(0,4))!=='INDX')continue;
      const w=vues(o),idxt=w.getUint32(20),combien=w.getUint32(24);
      for(let i=0;i<combien;i++){
        let p=w.getUint16(idxt+4+2*i);const long=o[p++],nom=enChaine(o.subarray(p,p+long));p+=long;
        let q=p+controles;const entier=()=>{let r=0,c;do{c=o[q++];r=r*128+(c&127)}while(!(c&128)&&q<o.length);return r};
        const voulus=[];let c=0;
        for(const [tag,par,masque,fin] of etiquettes){
          if(fin===1){c++;continue}
          const m=o[p+c]&masque;if(!m)continue;
          const nbits=masque.toString(2).replace(/0/g,'').length;let z=0;while(!(masque>>z&1))z++;
          voulus.push(m===masque&&nbits>1?[tag,par,0,entier()]:[tag,par,m>>z,0])}
        const t=new Map();
        for(const [tag,par,fois,octets] of voulus){const l=[];
          if(fois)for(let j=fois*par;j--;)l.push(entier());else for(const f=q+octets;q<f;)l.push(entier());
          t.set(tag,l)}
        entrees.push({nom,t})}}
    return{entrees,libelle(p){const o=fiche(n+nombre+1+(p>>16));if(!o||(p>>16)>=nlibelles)return new Uint8Array();
      let i=p&0xffff,l=0,c;do{c=o[i++];l=l*128+(c&127)}while(!(c&128)&&i<o.length);return o.subarray(i,i+l)}}};

  const mobi=(o,{refus,net,sur,tous,lireXml,regles})=>{
    const pas=refus('Ce livre Kindle n’est pas lisible.'),v=new DataView(o.buffer,o.byteOffset,o.byteLength),n=v.getUint16(76);
    const debuts=Array.from({length:n},(_,i)=>v.getUint32(78+8*i));debuts.push(o.length);
    const brute=i=>i>=0&&i<n?o.subarray(debuts[i],debuts[i+1]):null;
    const lireTete=base=>{
      const r=brute(base);if(!r||enChaine(r.subarray(16,20))!=='MOBI')return null;
      const w=new DataView(r.buffer,r.byteOffset,r.byteLength),long=w.getUint32(20),u=(p,sinon=0xffffffff)=>p+4<=16+long&&p+4<=r.length?w.getUint32(p):sinon;
      const exth=new Map(),e=16+long;
      if(u(128,0)&64&&enChaine(r.subarray(e,e+4))==='EXTH')for(let p=e+12,k=w.getUint32(e+8);k--&&p+8<=r.length;){
        const t=w.getUint32(p),l=w.getUint32(p+4);if(l<8)break;
        if(!exth.has(t))exth.set(t,[]);exth.get(t).push(r.subarray(p+8,p+l));p+=l}
      return{base,r,u,exth,mode:w.getUint16(0),blocs:w.getUint16(8),verrou:w.getUint16(12),version:u(36,6),jeu:u(28,65001)===1252?'windows-1252':'utf-8',queue:long>=228&&r.length>=244?w.getUint16(242):0}};
    let t=lireTete(0);if(!t)throw pas;
    if(t.verrou)throw refus(VERROU);
    // Beaucoup de MOBI portent le livre deux fois, l'ancienne façon puis la nouvelle : on prend la nouvelle.
    const ancien=t,borne=t.exth.get(121)?.[0],k8=borne?.length===4?new DataView(borne.buffer,borne.byteOffset).getUint32(0):0xffffffff;
    if(t.version<8&&k8<n){const x=lireTete(k8);if(x?.version===8&&!x.verrou)t=x}
    const fiche=i=>brute(t.base+i),decoder=new TextDecoder(t.jeu),clair=s=>decoder.decode(typeof s==='string'?enOctets(s):s);
    // Chaque bloc de texte finit par des octets de service, qu'il faut ôter.
    const rogner=b=>{
      let fin=b.length;
      for(let q=t.queue>>1;q;q>>=1)if(q&1){let l=0;for(let i=Math.max(0,fin-4);i<fin;i++){if(b[i]&128)l=0;l=l<<7|b[i]&127}fin-=l}
      if(t.queue&1&&fin>0)fin-=(b[fin-1]&3)+1;
      return b.subarray(0,Math.max(0,fin))};
    const defaire=t.mode===1?x=>x:t.mode===2?palmdoc:t.mode===17480?huffman(fiche(t.u(112)),Array.from({length:t.u(116)-1},(_,i)=>fiche(t.u(112)+1+i))):null;
    if(!defaire)throw pas;
    let texte='';for(let i=1;i<=t.blocs;i++){const b=fiche(i);if(b)texte+=enChaine(defaire(rogner(b)))}
    const dit=c=>(t.exth.get(c)??ancien.exth.get(c)??[]).map(x=>net(clair(x)));
    const LANGUES={7:'de',9:'en',10:'es',12:'fr',16:'it',22:'pt'},p=t.u(84,0),l=t.u(88,0);
    const source={titre:dit(503)[0]||net(clair(t.r.subarray(p,p+l))),auteurs:dit(100).flatMap(a=>a.split(/\s*[;&]\s*/)).filter(Boolean).map(a=>[a,'']),
      langue:dit(524)[0]||LANGUES[t.u(92,0)&255]||'',cle:dit(113)[0]||'mobi'+t.u(32,0),table:[]};
    // Les images sont numérotées depuis la première, dans tout le fichier.
    const premiere=(ancien===t?t:ancien).u(108,0);
    source.image=nom=>{const i=+/^i(\d+)$/.exec(nom)?.[1],x=i?brute(premiere+i-1):null,type=x&&genre(x);return type?{type,octets:x.slice()}:null};
    const table=t.u(244)<n?indexer(fiche,t.u(244)):null;
    const entrees=place=>(table?.entrees??[]).map(e=>({nom:net(clair(table.libelle(e.t.get(3)?.[0]??0))),niveau:e.t.get(4)?.[0]??0,place:place(e.t),parent:e.t.get(21)?.[0]}));
    // La table range les entrées niveau par niveau ; on rend à chacune la suite de ses filles.
    const deplier=l=>{const r=[],suivre=(e,i)=>{r.push(e);l.forEach((x,j)=>{if(j>i&&x.parent===i)suivre(x,j)})};
      l.forEach((e,i)=>{if(!(e.parent>=0&&e.parent<i))suivre(e,i)});return r};
    if(t.version>=8){
      const w=x=>new DataView(x.buffer,x.byteOffset,x.byteLength),fdst=t.u(192)<n?fiche(t.u(192)):null,flots=[];
      if(fdst&&enChaine(fdst.subarray(0,4))==='FDST')for(let i=0,d=w(fdst),k=d.getUint32(8);i<k;i++)flots.push(texte.slice(d.getUint32(12+8*i),d.getUint32(16+8*i)));
      const corps=flots[0]??texte,os=indexer(fiche,t.u(252)),chair=indexer(fiche,t.u(248));
      const pieces=[],places=(chair?.entrees??[]).map(e=>+e.nom);let k=0;
      for(const {t:e} of os?.entrees??[]){
        const [debut,long]=e.get(6)??[0,corps.length];let page=corps.slice(debut,debut+long),suite=debut+long;
        for(let i=e.get(1)?.[0]??0;i--;k++){const f=chair?.entrees[k];if(!f)break;
          const m=+f.nom-debut,c=f.t.get(6)[1];page=page.slice(0,m)+corps.slice(suite,suite+c)+page.slice(m);suite+=c}
        pieces.push({debut,fin:suite,page})}
      if(!pieces.length)pieces.push({debut:0,fin:corps.length,page:corps});
      // Un lien donne un morceau et un décalage : la page où il tombe, et le rang dans cette page.
      const LIEN=/kindle:pos:fid:([0-9A-V]+):off:([0-9A-V]+)/gi,visees=pieces.map(()=>[]);
      const situer=(f,off)=>{const p=(places[f]??0)+off,i=pieces.findIndex(x=>p>=x.debut&&p<x.fin);if(i<0)return'x:';visees[i].push(p-pieces[i].debut);return`p${i}.html#r${p-pieces[i].debut}`};
      for(const x of pieces)for(const m of x.page.matchAll(LIEN))situer(base32(m[1]),base32(m[2]));
      source.table=deplier(entrees(e=>e.get(6)?situer(...e.get(6)):'')).map(e=>({nom:e.nom,niveau:e.niveau,lieu:e.place}));
      const feuilles=new Map(),feuille=i=>{if(!feuilles.has(i))feuilles.set(i,regles(clair(flots[i]??'')));return feuilles.get(i)};
      source.pages=pieces.map((x,i)=>({nom:`p${i}.html`,ouvrir(){
        const s=clair(reperer(x.page,visees[i])).replace(LIEN,(m,f,off)=>situer(base32(f),base32(off))).replace(/kindle:embed:([0-9A-V]+)[^"'\s)]*/gi,(m,k)=>'i'+base32(k));
        const doc=lireXml(s,'application/xhtml+xml'),css=[];
        for(const e of [...tous(doc,'link'),...tous(doc,'style')]){
          if(e.localName==='style')css.push(...regles(e.textContent));
          const f=/kindle:flow:([0-9A-V]+)/i.exec(e.getAttribute('href')??'');if(f)css.push(...feuille(base32(f[1])))}
        return{doc,css}}}));
      return source}
    // L'ancienne façon : un seul flot de HTML, dont les liens sont des rangs d'octet (filepos).
    const nues=deplier(entrees(e=>e.get(1)?.[0]??-1)),vises=[...texte.matchAll(/filepos=["']?(\d+)/gi)].map(m=>+m[1]),SAUT=/(?:\s|<\/?mbp:pagebreak[^>]*>)*/giy;
    let s=reperer(texte,[...vises,...nues.map(e=>e.place)],SAUT);
    const pages=s.split(/<\/?mbp:pagebreak[^>]*>/i).filter(x=>x.trim()),ou=new Map();
    pages.forEach((x,i)=>{for(const m of x.matchAll(/<a id="r(\d+)">/g))ou.set(+m[1],`p${i}.html#r${m[1]}`)});
    source.table=nues.map(e=>({nom:e.nom,niveau:e.niveau,lieu:ou.get(e.place)??''}));
    source.pages=pages.map((x,i)=>({nom:`p${i}.html`,ouvrir(){
      const doc=lireXml(clair(x).replace(/filepos=["']?(\d+)["']?/gi,(m,p)=>`href="${ou.get(+p)??'x:'}"`).replace(/recindex=["']?(\d+)["']?/gi,(m,k)=>`src="i${+k}"`),'text/html');
      for(const e of doc.querySelectorAll('[align]'))if(e.localName!=='img')e.style.textAlign=e.getAttribute('align');
      for(const e of doc.querySelectorAll('p[height],div[height]'))e.style.marginTop=e.getAttribute('height').replace(/^(\d+)$/,'$1px');
      return{doc,css:[]}}}));
    // Sans table, la page que le livre désigne comme son sommaire.
    if(!source.table.length){
      const d=+/<reference[^>]*type="?toc"?[^>]*filepos="?(\d+)|<reference[^>]*filepos="?(\d+)"?[^>]*type="?toc/i.exec(texte)?.slice(1).find(Boolean),i=pages.findIndex(x=>x.includes(`<a id="r${d}">`));
      if(i>=0)source.table=[...source.pages[i].ouvrir().doc.querySelectorAll('a[href]')].map(a=>({nom:net(a.textContent),niveau:0,lieu:a.getAttribute('href')})).filter(e=>e.nom)}
    return source};

  // --- KFX : des morceaux de données (Ion, d'Amazon) dans une ou plusieurs boîtes « CONT » ---
  // Ce que les numéros du format veulent dire, pour ceux qui servent ici.
  const S={type:'$159',texte:'$269',image:'$271',boite:'$270',liste:'$276',article:'$277',tableau:'$278',rang:'$279',tetes:'$151',corps:'$454',pied:'$455',trait:'$596',cache:'$439',
    contenu:'$145',dedans:'$146',recit:'$176',style:'$157',ressource:'$175',autre:'$584',evenements:'$142',de:'$143',long:'$144',lien:'$179',eid:'$155',eidBis:'$598',titre:'$790'};
  const enIon=o=>{
    // Les valeurs Ion deviennent des valeurs ordinaires ; un symbole devient son nom, ou « $n » s'il appartient au vocabulaire d'Amazon.
    let noms=[],premier=0;
    const symbole=n=>noms[n-premier]??'$'+n;
    const lire=(o,p,fin)=>{
      const entier=(a,b)=>{let r=0;for(;a<b;a++)r=r*256+o[a];return r},signe=(a,b)=>{if(a>=b)return 0;let r=o[a]&127;for(let i=a+1;i<b;i++)r=r*256+o[i];return o[a]&128?-r:r};
      let q=p;const vu=()=>{let r=0,c;do{c=o[q++];r=r*128+(c&127)}while(!(c&128)&&q<fin);return r};
      const valeur=()=>{
        const t=o[q++],T=t>>4;let l=t&15;
        if(T===0&&l!==15){if(l===14)l=vu();q+=l;return undefined} // remplissage
        if(l===15)return null;
        if(T===1)return l===1;
        if(T===13&&l===1||l===14)l=vu();
        const a=q,b=q+l;if(b>fin)throw Error('ion');q=b;
        switch(T){
          case 2:return entier(a,b);case 3:return-entier(a,b);
          case 4:{const d=new DataView(o.buffer,o.byteOffset+a,l);return l===8?d.getFloat64(0):l===4?d.getFloat32(0):0}
          case 5:{if(!l)return 0;q=a;let c=o[q++],x=c&63;const neg=c&64;while(!(c&128)&&q<b){c=o[q++];x=x*128+(c&127)}const r=signe(q,b)*10**(neg?-x:x);q=b;return r}
          case 7:return symbole(entier(a,b));
          case 8:return new TextDecoder().decode(o.subarray(a,b));
          case 9:case 10:return o.subarray(a,b);
          case 11:case 12:{q=a;const r=[];while(q<b){const x=valeur();if(x!==undefined)r.push(x)}q=b;return r}
          case 13:{q=a;const r={};while(q<b){const k=symbole(vu()),x=valeur();if(x!==undefined)r[k]=x}q=b;return r}
          case 14:{q=a;const n=vu();q+=n;const x=valeur();q=b;return x} // une annotation : on ne garde que la valeur
          default:return null}};
      const tout=[];while(q<fin){if(o[q]===0xe0&&o[q+3]===0xea){q+=4;continue}const x=valeur();if(x!==undefined)tout.push(x)}
      return tout};
    return{lire:x=>lire(x,0,x.length)[0],symbole,
      // Les noms propres au livre viennent après le vocabulaire commun. Les neuf premiers numéros sont ceux d'Ion.
      nommer(t){noms=[];premier=(t.imports??[]).reduce((s,i)=>Math.max(s,i.max_id??0),9)+1;noms=t.symbols??[]}}};
  const ION=['','$ion','$ion_1_0','$ion_symbol_table','name','version','imports','symbols','max_id','$ion_shared_symbol_table'];

  const kfx=(boites,{refus,net,sur,lireXml})=>{
    const pas=refus('Ce livre KFX n’est pas lisible.'),morceaux=new Map(); // type → Map nom → valeur
    for(const o of boites){
      const v=new DataView(o.buffer,o.byteOffset,o.byteLength);if(enChaine(o.subarray(0,4))!=='CONT')throw pas;
      const ion=enIon(),entete=v.getUint32(6,true),i=v.getUint32(10,true),info=ion.lire(o.subarray(i,i+v.getUint32(14,true)));
      if(info.$411)throw refus(VERROU);
      if(info.$416){const t=ion.lire(o.subarray(info.$415,info.$415+info.$416));
        // Dans cette table seule, les clés sont celles d'Ion même.
        const x={};for(const k in t)x[ION[+k.slice(1)]??k]=t[k];
        ion.nommer({symbols:x.symbols,imports:(x.imports??[]).map(m=>({max_id:m.$8}))})}
      for(let p=info.$413;p<info.$413+info.$414;p+=24){
        const nom=ion.symbole(v.getUint32(p,true)),type='$'+v.getUint32(p+4,true),d=entete+v.getUint32(p+8,true)+v.getUint32(p+12,true)*2**32,e=o.subarray(d,d+v.getUint32(p+16,true));
        if(enChaine(e.subarray(0,4))!=='ENTY')continue;
        const h=new DataView(e.buffer,e.byteOffset).getUint32(6,true),ei=ion.lire(e.subarray(10,h));if(ei?.$411)throw refus(VERROU);
        if(!morceaux.has(type))morceaux.set(type,new Map());
        morceaux.get(type).set(nom,type==='$417'||type==='$418'?e.subarray(h):ion.lire(e.subarray(h)))}}
    const prendre=(type,nom)=>morceaux.get(type)?.get(nom),seul=type=>morceaux.get(type)?.values().next().value;
    // La fiche du livre.
    const dits={};for(const c of seul('$490')?.$491??[])for(const m of c.$258??[])(dits[m.$492]??=[]).push(m.$307);
    const vieux=seul('$258')??{};
    const source={titre:net(String(dits.title?.[0]??vieux.$153??'')),auteurs:[dits.author??vieux.$222??[]].flat().filter(a=>typeof a==='string'&&net(a)).map(a=>[net(a),'']),
      langue:String(dits.language?.[0]??vieux.$10??''),cle:String(dits.content_id?.[0]??dits.ASIN?.[0]??dits.book_id?.[0]??'kfx'),table:[]};
    source.image=nom=>{const r=prendre('$164',nom),o=r&&prendre('$417',r.$165),type=o&&genre(o);return type?{type,octets:o.slice()}:null};

    const ALIGNE={$320:'center',$61:'right',$59:'left',$321:'justify'},UNITES={$308:'em',$505:'rem',$318:'pt',$319:'px',$314:'%'};
    const mesure=x=>x&&typeof x==='object'&&UNITES[x.$306]?+x.$307.toFixed(3)+UNITES[x.$306]:'';
    const style=(e,bloc)=>{
      const s={...prendre('$157',e[S.style]),...e},r=[];
      if(s.$12)r.push('font-style:'+(s.$12==='$350'?'normal':'italic'));
      if(s.$13)r.push('font-weight:'+(/^\$(36[0-3])$/.test(s.$13)?'bold':'normal'));
      if(s.$583==='$369')r.push('font-variant:small-caps');
      if(s.$44==='$370'||s.$44==='$371')r.push('vertical-align:'+(s.$44==='$370'?'super':'sub'));
      if(!bloc&&s.$31&&!s.$44){const n=s.$31.$307;if(n)r.push('vertical-align:'+(n>0?'super':'sub'))}
      if(bloc){if(ALIGNE[s.$34])r.push('text-align:'+ALIGNE[s.$34]);
        for(const [c,n] of [['$47','margin-top'],['$49','margin-bottom'],['$48','margin-left']]){const m=mesure(s[c]);if(m)r.push(n+':'+m)}}
      return r.length?` style="${r.join(';')}"`:''};
    const eid=e=>e?.[S.eid]??e?.[S.eidBis],titreDe=e=>e[S.titre]??prendre('$157',e[S.style])?.[S.titre];
    // Les passages visés par un lien ou par la table : eid → décalages.
    const visees=new Map(),viser=p=>{const i=eid(p);if(i==null)return'';const n=p[S.de]??0;if(!visees.has(i))visees.set(i,new Set());visees.get(i).add(n);return`e${i}.${n}`};
    for(const a of morceaux.get('$266')?.values()??[])if(a.$183)a.vise=viser(a.$183);
    const nommes=l=>(l??[]).map(x=>typeof x==='string'?prendre('$393',x):x).filter(Boolean),entrees=[];
    const suivre=(u,niveau)=>{const nom=net(u.$241?.$244),lieu=u.$246?viser(u.$246):'',vrai=nom&&lieu;
      if(vrai)entrees.push({nom,niveau,lieu});for(const x of nommes(u.$247))suivre(x,niveau+(vrai?1:0))};
    for(const n of [seul('$389')].flat().filter(Boolean))for(let c of n.$392??[]){if(typeof c==='string')c=prendre('$391',c);if(c?.$235==='$212')for(const u of nommes(c.$247))suivre(u,0)}

    const ancres=(i,de,a)=>[...visees.get(i)??[]].filter(n=>n>=de&&n<a).map(n=>`<a id="e${i}.${n}"></a>`).join('');
    const texteDe=e=>{const c=e[S.contenu];if(typeof c==='string')return c;if(c&&typeof c==='object')return prendre('$145',c.name??c.$4)?.[S.dedans]?.[c.$403]??'';return null};
    // Un texte et ce qui s'y applique : chaque tranche entre deux bornes porte les styles et le lien qui la couvrent. Les rangs comptent des caractères, non des unités UTF-16.
    const ecrire=(e,t)=>{
      const c=[...t],ev=(e[S.evenements]??[]).map(x=>({de:x[S.de],a:x[S.de]+x[S.long],x})),i=eid(e),bornes=new Set([0,c.length]);
      for(const {de,a} of ev){bornes.add(Math.min(de,c.length));bornes.add(Math.min(a,c.length))}
      for(const n of visees.get(i)??[])if(n<=c.length)bornes.add(n);
      const l=[...bornes].sort((a,b)=>a-b);let r='';
      l.forEach((p,k)=>{
        r+=ancres(i,p,k===l.length-1?1/0:p+1);if(k===l.length-1)return;
        let h=sur(c.slice(p,l[k+1]).join('')).replace(/\r\n?|[\n\u2028]/g,'<br>');
        for(const {x,de,a} of ev)if(de<=p&&a>p)h=`<span${style(x)}>${h}</span>`;
        const lien=ev.find(({x,de,a})=>x[S.lien]!=null&&de<=p&&a>p)?.x[S.lien];
        if(lien!=null){const f=prendre('$266',lien);h=f?.$186?`<a href="${sur(f.$186)}">${h}</a>`:f?.vise?`<a href="\x01${f.vise}\x02">${h}</a>`:h}
        r+=h});
      return r};
    const enfants=e=>{
      const t=texteDe(e);if(t!==null)return ecrire(e,t);
      const l=e[S.recit]!=null?prendre('$259',e[S.recit])?.[S.dedans]:e[S.dedans];
      return ancres(eid(e),0,1/0)+(l??[]).map(x=>montrer(x,e)).join('')};
    const BALISES={[S.liste]:'ul',[S.article]:'li',[S.tableau]:'table',[S.tetes]:'thead',[S.corps]:'tbody',[S.pied]:'tfoot',[S.rang]:'tr'},CHIFFREES=/^\$34[3-7]$/;
    // Dans la ligne : ce qui le dit, ou ce qui voisine avec du texte nu.
    const enLigne=(e,parent)=>e.$601==='$283'||Array.isArray(parent?.[S.dedans])&&parent[S.dedans].some(x=>typeof x==='string'&&!prendre('$608',x));
    const montrer=(e,parent)=>{
      if(typeof e==='string'){const x=prendre('$608',e);return x?montrer(x,parent):sur(e)}
      if(!e||typeof e!=='object')return'';
      const t=e[S.type];
      if(t===S.cache)return'';
      if(t===S.trait)return ancres(eid(e),0,1/0)+'<hr/>';
      if(t===S.image){const nom=e[S.ressource],i=ancres(eid(e),0,1/0)+`<img src="${sur(encodeURIComponent(nom))}" alt="${sur(String(e[S.autre]??''))}"/>`;return enLigne(e,parent)?i:`<div>${i}</div>`}
      const n=titreDe(e),dansTexte=enLigne(e,parent),b=dansTexte?'span':n>=1&&n<=6?'h'+n:parent?.[S.type]===S.rang?'td':t===S.liste&&CHIFFREES.test(e.$100??prendre('$157',e[S.style])?.$100)?'ol':BALISES[t]??(t===S.texte&&!(Array.isArray(e[S.dedans])&&e[S.dedans].some(x=>x?.[S.type]&&!enLigne(x,e)))?'p':'div');
      return`<${b}${style(e,!dansTexte)}>${enfants(e)}</${b}>`};
    const ordre=(seul('$538')??seul('$258'))?.$169?.flatMap(x=>x.$170??[])??[...morceaux.get('$260')?.keys()??[]],ou=new Map();
    const pages=[...new Set(ordre)].map((s,i)=>{const x=(prendre('$260',s)?.$141??[]).at(-1),h=x?montrer(x,{}):'';
      for(const m of h.matchAll(/<a id="([^"]+)">/g))if(!ou.has(m[1]))ou.set(m[1],`p${i}.html#${m[1]}`);return h});
    if(!pages.some(net))throw pas;
    source.table=entrees.map(e=>({...e,lieu:ou.get(e.lieu)??''}));
    source.pages=pages.map((h,i)=>({nom:`p${i}.html`,ouvrir:()=>({doc:lireXml('<html><body>'+h.replace(/\x01([^\x02]*)\x02/g,(m,l)=>ou.get(l)??'x:')+'</body></html>','text/html'),css:[]})}));
    return source};

  // --- Reconnaître le format ---
  return async(o,outils)=>{
    const h=enChaine(o.subarray(0,80));
    if(h.startsWith('CONT'))return kfx([o],outils);
    if(h.startsWith('\xeaDRMION\xee'))throw outils.refus(VERROU);
    if(h.startsWith('PK')){ // un KFX-ZIP : les boîtes du livre, réunies dans un zip
      const z=await outils.dezipper(o),boites=[];
      for(const nom of z.noms){const x=await z.octets(nom).catch(()=>new Uint8Array()),s=enChaine(x.subarray(0,8));
        if(s==='\xeaDRMION\xee')throw outils.refus(VERROU);if(s.startsWith('CONT'))boites.push(x)}
      if(!boites.length)return null;
      return kfx(boites,outils)}
    if(h.slice(60,68)==='BOOKMOBI')return mobi(o,outils);
    return null}})();
