// Les pages qui entrent dans le tirage au hasard (hasard/index.html). Chacune a la même chance d'être tirée, quelle que soit sa longueur.
// Ici, les codex de la bibliothèque. Le reste du site (l'étude, les dictionnaires, les Xeets) est dans repertoire.js : seul le dé de la chambre du graveur, à l'accueil, y puise.
//
// POUR INSCRIRE UNE PAGE : une entrée de plus dans MODULES, et rien d'autre à toucher.
//   nom      ce que dit le lien, « Ouvrir … »
//   adresse  son dossier
//   tirer    fonction asynchrone qui rend un fragment pris au hasard : {source, blocs}
//     source   d'où il vient : auteur, œuvre, lieu
//     blocs    le fragment, puis ce que « Lire la suite » ajoutera, un bloc à la fois. Un bloc = {t: texte, titre?, forme?, lang?}
//              t : du texte, où seules les balises <i> et <sup> comptent ; un tableau de vers si forme est 'vers', ou de paragraphes
//              forme : 'vers', 'phrase' (grande), 'traduction' ; rien pour la prose
//     tete     combien de blocs paraissent d'emblée (1 si on ne dit rien)
//     m        {nom, adresse}, si le lien « Ouvrir … » dépend du fragment (les ebooks)
//   secret   true si le texte est chiffré : la page n'entre dans le tirage que sur un appareil où le mot de passe est déjà connu
// Lire les données que la page publie déjà, sans en faire de copie : lire('../page/fichier.json') les garde pour la visite.
const MODULES=(()=>{
  const hasard=n=>Math.floor(Math.random()*n),gardes={};
  // no-cache : le navigateur demande si le fichier a changé, et ne le recharge que dans ce cas.
  const garder=(cle,faire)=>gardes[cle]??=faire().catch(e=>{delete gardes[cle];throw e});
  const chercher=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r});
  const lire=u=>garder(u,()=>chercher(u).then(r=>r.json()));
  // Les livres chiffrés, ouverts avec le mot de passe que Which DR ? et Petits traités ont gardé ; le texte clair ne quitte pas la page.
  const motDePasse=()=>{try{return localStorage.getItem('whichdr')}catch{return null}};
  const dechiffrer=u=>garder(u,async()=>{
    const b=await chercher(u).then(r=>r.arrayBuffer());
    const brut=await crypto.subtle.importKey('raw',new TextEncoder().encode(motDePasse()),'PBKDF2',false,['deriveKey']);
    const cle=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:b.slice(0,16),iterations:600000},brut,{name:'AES-GCM',length:256},false,['decrypt']);
    const clair=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(16,28)},cle,b.slice(28));
    await passage.fin; // la lecture du livre ne doit pas saccader l'arrivée de la page
    return new Response(new Blob([clair]).stream().pipeThrough(new DecompressionStream('gzip'))).json()});
  // Un rang au hasard parmi n ; aucun ne revient avant que tous soient sortis.
  const vus={};
  const piocher=(cle,n)=>{
    const v=vus[cle]??=new Set();if(v.size>=n)v.clear();
    let k;do k=hasard(n);while(v.has(k));
    v.add(k);return k};
  const romain=n=>[[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,c])=>{while(n>=v){s+=c;n-=v}return s},'');
  const prose=l=>l.map(t=>({t}));

  return[
  {nom:'Dernier Royaume',adresse:'../whichdr/',secret:true,async tirer(){
    // L'ordre est celui des livres chiffrés ; Vie secrète est le tome VIII. Le tome d'abord, à chances égales, puis le fragment, comme dans le jeu.
    const TOMES=['Les Ombres errantes','Sur le jadis','Abîmes','Les Paradisiaques','Sordidissimes','La Barque silencieuse','Les Désarçonnés','Mourir de penser','L’Enfant d’Ingolstadt','L’Homme aux trois lettres','Les Heures heureuses','Vie secrète'];
    const livres=await dechiffrer('../whichdr/livres.bin'),n=hasard(TOMES.length),[chapitre,titre,blocs]=livres[n][piocher('dr'+n,livres[n].length)];
    return{source:['Pascal Quignard',`<i>${TOMES[n]}</i>`,chapitre,titre].filter(Boolean).join(' · '),blocs:prose(blocs)}}},

  {nom:'Petits traités',adresse:'../petitstraites/',secret:true,async tirer(){
    const {tomes,traites,fragments}=await dechiffrer('../petitstraites/livre.bin'),[n,section,paras]=fragments[piocher('pt',fragments.length)],[tome,num,titre]=traites[n];
    return{source:['Pascal Quignard',`<i>Petits traités</i>, tome ${tomes[tome]}`,`${num==='I'?'Premier traité':num+'<sup>e</sup> traité'}, <i>${titre}</i>`,section].filter(Boolean).join(' · '),blocs:prose(paras)}}},

  {nom:'Ancien Testament',adresse:'../ancientestament/',async tirer(){
    // [livre, versets à tirer, …], recopié de sa page : tous les versets ont la même chance, et seul le livre tiré est chargé.
    const LIVRES=[["Genèse",1049],["Exode",848],["Lévitique",403],["Nombres",570],["Deutéronome",463],["Josué",352],["Juges",432],["Ruth",60],["Premier livre de Samuel",663],["Second livre de Samuel",554],["Premier livre des Rois",562],["Second livre des Rois",564],["Premier livre des Paralipomènes",664],["Second livre des Paralipomènes",617],["Esdras",115],["Néhémias",209],["Tobie",215],["Judith",235],["Esther",177],["Job",830],["Psaumes",1904],["Proverbes",743],["Ecclésiaste",176],["Cantique des cantiques",101],["Sagesse",288],["Ecclésiastique",1241],["Isaïe",1071],["Jérémie",1014],["Lamentations de Jérémie",147],["Baruch",129],["Ézéchiel",949],["Daniel",383],["Osée",183],["Joël",66],["Amos",129],["Abdias",21],["Jonas",37],["Michée",94],["Nahum",46],["Habacuc",54],["Sophonie",44],["Aggée",28],["Zacharie",178],["Malachie",47],["Premier livre des Machabées",581],["Second livre des Machabées",334]];
    const entier=t=>/^[(A-ZÀ-ÝŒÆ]/.test(t)&&/[.?!]\)?$/.test(t)&&t.split('(').length===t.split(')').length;
    let k=hasard(LIVRES.reduce((s,l)=>s+l[1],0)),n=0;while(k>=LIVRES[n][1])k-=LIVRES[n++][1];
    const permis=(await lire(`../ancientestament/${n}.json`)).flatMap(([chapitre,versets])=>versets.flatMap(([v,t],i)=>entier(t)?[{chapitre,versets,v,i}]:[]));
    const {chapitre,versets,v,i}=permis[hasard(permis.length)],nom=LIVRES[n][0];
    return{source:`${nom==='Psaumes'?'Psaume':nom+', chapitre'} ${romain(chapitre)}, verset ${v} · traduction de Sacy`,blocs:prose(versets.slice(i).map(x=>x[1]))}}},

  {nom:'Géorgiques',adresse:'../georgiques/',async tirer(){
    const poeme=await lire('../georgiques/poeme.json'),passages=poeme.flatMap((livre,n)=>livre.map((p,i)=>({n,i})));
    const {n,i}=passages[piocher('georgiques',passages.length)],de=1+poeme[n].slice(0,i).reduce((s,p)=>s+p[1].length,0);
    return{source:`Virgile, <i>Géorgiques</i>, ${['livre premier','livre deuxième','livre troisième','livre quatrième'][n]}, à partir du vers ${de} · traduction de Delille`,
      blocs:poeme[n].slice(i).map(([titre,vers])=>({titre,t:vers,forme:'vers'}))}}},

  {nom:'Canzoniere',adresse:'../petrarque/',async tirer(){
    const l=await lire('../petrarque/poemes.json'),[numero,genre,argument,strophes]=l[piocher('petrarque',l.length)];
    return{source:`Pétrarque, <i>Canzoniere</i>, ${numero} · ${genre} · traduction de Francisque Reynard`,tete:4,
      blocs:strophes.map((t,k)=>k?{t}:{titre:argument,t})}}},

  {nom:'Homère',adresse:'../homere/',async tirer(){
    // Les deux œuvres ont la même chance, puis les vingt-quatre chants. Seulement les textes du site, jamais l'EPUB gardé sur l'appareil.
    const [oeuvre,dossier,traducteur]=[['Iliade','iliade','Leconte de Lisle'],['Odyssée','odyssee','Victor Bérard']][hasard(2)],c=1+hasard(24),blocs=[];
    let passage=[];
    for(const p of await lire(`../homere/${dossier}/${c}.json`)){ // quelques paragraphes par passage, sans séparer un discours de son annonce
      passage.push(p);if(passage.join('').length>=600&&!/:$/.test(p)){blocs.push({t:passage});passage=[]}}
    if(passage.length)blocs.push({t:passage});
    return{source:`Homère, <i>${oeuvre}</i>, chant ${romain(c)} · traduction de ${traducteur}`,blocs:blocs.slice(hasard(blocs.length))}}},

  {nom:'Horace',adresse:'../horace/',async tirer(){
    // [ce qui précède le numéro du poème, nombre de poèmes], dans l'ordre des fichiers : les 160 poèmes ont la même chance.
    const LIVRES=[['Odes, livre premier, ode',38],['Odes, livre deuxième, ode',20],['Odes, livre troisième, ode',30],['Odes, livre quatrième, ode',15],['Épode',15],['Chant séculaire',1],['Satires, livre premier, satire',10],['Satires, livre deuxième, satire',8],['Épîtres, livre premier, épître',20],['Épîtres, livre deuxième, épître',2],['Art poétique',1]];
    let k=piocher('horace',LIVRES.reduce((s,l)=>s+l[1],0)),n=0;while(k>=LIVRES[n][1])k-=LIVRES[n++][1];
    const [numero,titre,,morceaux,debuts]=(await lire(`../horace/${n}.json`))[k];
    // Un morceau : [genre, texte] ; 0, la suite du même alinéa ; 2, le nom de celui qui parle.
    const passages=debuts.map((d,i)=>({t:morceaux.slice(d,debuts[i+1]).reduce((l,[genre,x])=>{
      if(genre===0&&l.length)l.push(l.pop()+' '+x);else l.push(genre===2?`<i>${x}</i>`:x);return l},[])})).slice(hasard(debuts.length));
    if(titre)passages[0].titre=titre;
    return{source:`Horace, ${LIVRES[n][0]}${LIVRES[n][1]>1?' '+romain(numero):''} · traduction de Leconte de Lisle`,blocs:passages}}},
  {nom:'Joubert',adresse:'../joubert/',async tirer(){
    // lettres.json : [[période, titre, à qui, [alinéas]], …]. Les lettres ont toutes la même chance.
    const l=await lire('../joubert/lettres.json'),[,titre,qui,alineas]=l[piocher('joubert',l.length)],blocs=alineas.map(t=>({t:t.replace(/\{/g,'<i>').replace(/\}/g,'</i>')}));
    let tete=1,n=alineas[0].length;while(tete<blocs.length&&n<300)n+=alineas[tete++].length;
    return{source:`Général Joubert, <i>Lettres</i> · ${titre}${qui?' · '+qui[0].toLowerCase()+qui.slice(1):''}`,tete,blocs}}},
  {nom:'Valéry',adresse:'../valery/',async tirer(){
    // Même tirage que sur sa page : l'œuvre d'abord, puis un de ses passages. Les signes en tête de bloc sont expliqués dans outils/valery/lire.py.
    const {oeuvres}=await lire('../valery/oeuvres.json'),parties=oeuvres.map(o=>o[3].flatMap(([groupe,l])=>l.map(p=>({groupe,p})))),nombres=parties.map(l=>l.reduce((s,x)=>s+x.p[1],0));
    const poids=nombres.map((n,o)=>Math.sqrt(n)*(oeuvres[o][0]==='Poésie'?2:1));
    let x=Math.random()*poids.reduce((s,p)=>s+p,0),o=0;while(o<poids.length-1&&(x-=poids[o])>=0)o++;
    let k=piocher('valery'+o,nombres[o]),i=0;while(k>=parties[o][i].p[1])k-=parties[o][i++].p[1];
    const {groupe,p:[titre,,fichier,rang]}=parties[o][i],oeuvre=oeuvres[o][1],[blocs,coupes]=(await lire(`../valery/${fichier}.json`))[rang],[debut,fin]=coupes[k];
    const italique=t=>t.replace(/\{/g,'<i>').replace(/\}/g,'</i>');
    const rendre=l=>{const r=[];let titre,qui='';
      for(const b of l){const s=b[0],t='*#@>|&+'.includes(s)?b.slice(1):b;
        if(s==='*')continue;
        if(s==='#'){titre=t.replace(/[{}]/g,'');continue}
        if(s==='@'){qui=`<i>${t.replace(/[{}]/g,'')}</i>`;continue}
        if(s==='+'&&r.length){r.at(-1).t[r.at(-1).t.length-1]+=' '+italique(t);continue}
        if(s==='&'&&r.at(-1)?.forme==='vers'){r.at(-1).t.push(...vers(t));continue}
        const corps=s==='|'||s==='&'?vers(t):[italique(t.replace(/\n/g,' '))];
        r.push({titre,t:qui?[qui,...corps]:corps,...(s==='|'||s==='&')&&{forme:'vers'}});titre=undefined;qui=''}
      return r};
    // Une italique qui court sur plusieurs vers se referme à la fin de chacun.
    const vers=t=>{let dans=false;return t.split('\n').map(l=>{const v=(dans?'{':'')+l.trim();dans=v.lastIndexOf('{')>v.lastIndexOf('}');return italique(v+(dans?'}':''))})};
    const passage=rendre(blocs.slice(debut,fin));
    return{source:['Paul Valéry',`<i>${oeuvre}</i>`,oeuvre==='Variété'?'':groupe,titre===oeuvre?'':titre].filter((x,n,l)=>x&&x!==l[n-1]).join(' · '),tete:passage.length,blocs:[...passage,...rendre(blocs.slice(fin))]}}},
  {nom:'Platon',adresse:'../platon/',async tirer(){
    // passages.json : l'œuvre et le livre de chaque fichier, puis les passages choisis, [fichier, premier alinéa, début, dernier alinéa, fin, qui parle, page d'Estienne].
    // Dans le texte, ⟦327a⟧ marque la page d'Estienne ; « / » ouvre un vers cité ; « § » à la place de qui parle, le titre d'une lettre.
    const {oeuvres,passages}=await lire('../platon/passages.json'),[n,i,a,j,b,contexte,page]=passages[piocher('platon',passages.length)],[oeuvre,livre]=oeuvres[n];
    const l=(await lire(`../platon/${n}.json`)).slice(i),net=t=>t.replace(/⟦[^⟧]*⟧ ?/g,'').trim(),k=j-i;
    let qui=new Set(l.slice(0,k+1).map(x=>x[0])).size>1?null:l[0][0]; // les noms ne s'écrivent que si plusieurs parlent
    const dire=([q,t])=>net(t).split('\n').map(v=>{
      if(v[0]==='/')return`<i>${v.replace(/^\/ ?/,'')}</i>`;
      const nom=q&&q!==qui?`<i>${q}.</i> `:'';if(q)qui=q;return nom+v});
    const debut=l.slice(0,k+1).flatMap(([q,t],x)=>dire([q,t.slice(x?0:a,x===k?b:undefined)])),blocs=[{t:debut}];
    let suite=[];
    const fin=l.findIndex(x=>x[0]==='§'),reste=net(l[k][1].slice(b))?[[l[k][0],l[k][1].slice(b)]]:[];
    for(const p of [...reste,...l.slice(k+1,fin<0?undefined:fin)]){
      suite.push(...dire(p));if(suite.join('').length>420&&!/[:,]$/.test(p[1])){blocs.push({t:suite});suite=[]}}
    if(suite.length)blocs.push({t:suite});
    return{source:['Platon',`<i>${oeuvre}</i>${livre?', '+livre:''}${page?', '+page:''}`,contexte,'traduction de Victor Cousin'].join(' · '),blocs}}},

  // Les auteurs classiques : tout est dans ../classiques.js, qui lit <auteur>/oeuvres.json et le chapitre tiré.
  ...[['moliere','Molière'],['sevigne','Madame de Sévigné'],['bossuet','Bossuet'],['boileau','Boileau'],['voltaire','Voltaire'],['rousseau','Rousseau'],['chateaubriand','Chateaubriand'],['lamartine','Lamartine'],['sophocle','Sophocle'],['lafontaine','La Fontaine'],['spinoza','Spinoza'],['balzac','Balzac'],['flaubert','Flaubert'],['nietzsche','Nietzsche'],['bergson','Bergson'],['corneille','Corneille'],['racine','Racine'],['montaigne','Montaigne'],['amyot','Amyot'],['froissart','Froissart'],['pare','Ambroise Paré'],['aubigne','Agrippa d’Aubigné'],['pascal','Pascal'],['labruyere','La Bruyère'],['fenelon','Fénelon'],['massillon','Massillon'],['saintsimon','Saint-Simon'],['buffon','Buffon']].map(([c,n])=>classiques.module(c,n)),

  // Les ebooks chargés par le codex « + » de la bibliothèque, gardés sur l'appareil : ensemble, ils comptent pour une page.
  {nom:'vos livres',adresse:'../e-/',async tirer(){
    const fiches=await ebooks.fiches();if(!fiches.length)throw Error('aucun livre');
    const f=fiches[hasard(fiches.length)],l=await ebooks.ouvrir(f.id);
    const prose=b=>b?.startsWith('<p')&&!/^<p class="[^"]*(etoile|image)/.test(b),long=b=>ebooks.nu(b).length;
    // Un paragraphe parmi tous ceux du livre qui ont assez de texte.
    const choix=l.parties.flatMap((p,k)=>p.blocs.flatMap((b,i)=>prose(b)&&long(b)>=90?[[k,i]]:[]));
    const [k,i]=choix[hasard(choix.length)],p=l.parties[k],blocs=[];
    const clair=b=>{const v=b.replace(/<sup>(?:(?!<\/sup>).)*<a (?:(?!<\/sup>).)*<\/sup>/g,'').replace(/<br>/g,'\n').replace(/<(?!\/?(?:i|sup)>)[^>]*>/g,'').replace(/&(lt|gt|quot|amp);/g,(_,e)=>({lt:'<',gt:'>',quot:'"',amp:'&'})[e]);
      return/class="[^"]*vers/.test(b)?{t:v.split('\n'),forme:'vers'}:{t:v.replace(/\n/g,' ')}};
    for(let j=i;blocs.length<40&&prose(p.blocs[j]);j++)blocs.push(clair(p.blocs[j]));
    let tete=1,n=long(p.blocs[i]);while(tete<blocs.length&&n<300)n+=long(p.blocs[i+tete++]);
    return{source:[f.auteur,`<i>${f.titre}</i>`,p.nom].filter(Boolean).join(' · '),blocs,tete,m:{nom:f.titre,adresse:`../e-${f.id}/`}}}},
  ].filter(m=>!m.secret||motDePasse()&&self.crypto?.subtle)})();
