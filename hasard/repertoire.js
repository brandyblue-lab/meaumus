// Ce que le dé de la chambre du graveur (accueil) ajoute au tirage : tout le reste du répertoire, c'est-à-dire l'étude, les dictionnaires et les Xeets.
// Le dé de la bibliothèque, lui, ne tire que dans les codex (modules.js). hasard/index.html appelle repertoire() si l'on ne vient pas de la bibliothèque.
// Seul le Carnet de notes, privé, reste en dehors. Une entrée a la même forme que dans modules.js ; « page » : le lien « Ouvrir … » mène droit à l'adresse, qui n'est pas un codex.
const repertoire=()=>{
  const hasard=n=>Math.floor(Math.random()*n),memoire={};
  const lire=u=>memoire[u]??=fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete memoire[u];throw e});
  const vus={},piocher=(cle,n)=>{const v=vus[cle]??=new Set();if(v.size>=n)v.clear();let k;do k=hasard(n);while(v.has(k));v.add(k);return k};
  const net=t=>t.replace(/[<>]/g,''),italique=t=>net(t).replace(/\*([^*]+)\*/g,'<i>$1</i>');
  // Une vie : elle commence par son commencement, et « Lire la suite » la poursuit.
  const vie=(nom,adresse,fichier,cle)=>({nom,adresse,page:true,async tirer(){
    const l=await lire(fichier),v=l[piocher(cle,l.length)],paras=v.findLast(Array.isArray);
    return{source:[nom,v[0],v[1],v[2]].filter(Boolean).map(net).join(' · '),blocs:paras.map(t=>({t:italique(t)}))}}});
  // Une phrase et sa traduction ; la suite est l'analyse de la traduction.
  const phrase=(nom,adresse,lang,donnees=adresse)=>({nom,adresse,page:true,async tirer(){
    const {phrases}=await lire(donnees+'phrases.json'),[auteur,oeuvre,date,mots,traduction,analyse]=phrases[piocher(lang,phrases.length)],dire=l=>net(l.map(m=>typeof m==='string'?m:m[0]).join(''));
    return{source:[auteur,oeuvre,date].filter(Boolean).map(net).join(' · '),tete:2,blocs:[{t:dire(mots),forme:'phrase',lang},{t:dire(traduction),forme:'traduction'},...analyse.map(t=>({t:italique(t)}))]}}});
  // Une entrée de dictionnaire : ses sens l'un après l'autre. Les données et leur lecture sont celles de ../littre.js.
  const dictionnaire=(cle,nom,source)=>({nom,adresse:'../littre/',page:true,async tirer(){
    const o=dictionnaires.OUVRAGES[cle],[combien,texte]=await o.lire('mots'),mots=texte.split('\n');
    let i;do i=hasard(mots.length);while(mots[i].endsWith('~')); // « ~ » : une entrée trop brève pour être tirée
    let n=0;while(i>=combien[n])i-=combien[n++];
    const [vedette,nature,son,html,numero]=await o.entree(n+'.'+i),corps=new DOMParser().parseFromString(html,'text/html').body,blocs=[];
    const plat=e=>[...e.childNodes].map(x=>x.nodeType===3?net(x.data):x.nodeType!==1?'':/^(I|CITE|EM)$/.test(x.tagName)?`<i>${net(x.textContent)}</i>`:x.tagName==='SUP'?`<sup>${net(x.textContent)}</sup>`:plat(x)).join('');
    const paras=e=>{ // le texte d'un sens, puis chacune de ses citations
      const l=[];let ligne='';const finir=()=>{if(ligne.trim())l.push(ligne.trim());ligne=''};
      for(const x of e.childNodes){
        if(x.nodeType===1&&/^(DIV|BLOCKQUOTE|P|SECTION)$/.test(x.tagName)){finir();l.push(...paras(x))}
        else{const b=document.createElement('b');b.append(x.cloneNode(true));ligne+=plat(b)}}
      finir();return l};
    for(const e of corps.children){
      const h=e.tagName==='SECTION'&&e.querySelector('h3'),titre=h?net(h.textContent):undefined;if(h)h.remove();
      const t=paras(e);if(t.length)blocs.push({titre,t})}
    if(!blocs.length)throw Error('entrée vide');
    blocs[0].titre=[net(vedette),son&&`(${net(son)})`,net(nature||'')].filter(Boolean).join(' ');
    let tete=1,long=blocs[0].t.join('').length;while(tete<blocs.length&&long<260&&!blocs[tete].titre)long+=blocs[tete++].t.join('').length;
    return{source,tete,blocs}}});
  return[
    vie('Hellenes','../hellenes/','../hellenes/vies.json','hellenes'),
    vie('Imperatores','../empereurs/','../empereurs/empereurs.json','empereurs'),
    phrase('Auf Deutsch','../aufdeutsch/','de'),phrase('Latine','../latine/phrase/','la','../latine/'),phrase('Logos','../logos/','grc'),
    dictionnaire('littre','le Littré','Littré, <i>Dictionnaire de la langue française</i> · texte de XMLittré, CC BY-SA'),
    dictionnaire('academie','le dictionnaire de l’Académie','<i>Dictionnaire de l’Académie française</i>, huitième édition, 1932-1935'),
    // Un post assez long pour se lire seul, sans photo.
    {nom:'Xeets',adresse:'../xeets/',page:true,async tirer(){
      const l=(await lire('../xeets/posts.json')).filter(p=>p.texte?.length>=40&&!p.images?.length&&!p.cite&&!/https?:/.test(p.texte)),p=l[piocher('xeets',l.length)];
      return{source:'Meaume, Xeets · '+new Date(p.date).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'}),blocs:[{t:net(p.texte).split(/\n+/).filter(Boolean),lang:p.langue}]}}}]};
