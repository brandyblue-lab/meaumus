// Le lecteur : un nom et un mot de passe personnels, pour que les places de lecture, les ebooks et le cours de latin suivent d'un appareil à l'autre.
// Sans rapport avec le mot de passe du site (« whichdr »), qui reste seul à ouvrir Quignard. Le carnet de notes s'ouvre avec ce compte.
// Tout continue de s'écrire dans localStorage et IndexedDB comme avant ; ce fichier compare, envoie ce qui a changé et range ce qui vient d'ailleurs. Sans compte, il ne fait rien.
// Base et fonctions : outils/compte/base.sql et livres.ts. À charger sur l'accueil, la bibliothèque et Latine ; codex.js le charge ailleurs.
//   compte.ouvrir()      la fenêtre : entrer, se faire connaître, ou sortir
//   compte.lecteur()     {nom} ou null ;  compte.pret : promesse, le premier échange est fini (ou tarde trop)
//   compte.demander(fonction, {…})   pour le carnet : appelle la base avec le jeton du lecteur
//   compte.livres        les ebooks du lecteur : fiches(), prendre(id), oublier(id), ranger()
//   événements de la fenêtre : « compte » (quelque chose a changé), « compte-latin » (le parcours de latin vient d'ailleurs)
self.compte=(()=>{
  const BASE='https://sfkcekqevkpkoedvatfq.supabase.co',CLE='sb_publishable_QbqChB8t1I_NqO2lZx-aQA_PdeM9QOZ',ICI=document.currentScript.src;
  const lireCle=k=>{try{return localStorage.getItem(k)}catch{return null}},ecrireCle=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
  const lireJson=k=>{try{return JSON.parse(lireCle(k))}catch{return null}};
  // L'état, dans localStorage « compte » : {id, nom, jeton, version, neuf, vu: {place: valeur connue de la base}, sale: {place: {v, t}} à envoyer,
  //   latin: {v: version, h: empreinte}, livres: {id: fiche} de la base, connus: [ids qui ont été à la fois ici et là-bas], retires: [ids à effacer là-bas], refus: {id: raison}}
  const etat=()=>lireJson('compte'),poser=e=>ecrireCle('compte',JSON.stringify(e));
  const lecteur=()=>{const e=etat();return e?.jeton?{nom:e.nom}:null};
  const dire=(nom='compte')=>dispatchEvent(new Event(nom));

  const appel=async(chemin,corps)=>{
    const body=JSON.stringify(corps),r=await fetch(BASE+chemin,{method:'POST',headers:{apikey:CLE,'Content-Type':'application/json'},body,cache:'no-store',keepalive:body.length<15000});
    const j=await r.json().catch(()=>null);
    if(!r.ok)throw Object.assign(Error(j?.message||r.status),{code:j?.code});
    return j};
  const base=(f,c)=>appel('/rest/v1/rpc/'+f,c),bord=(geste,id,taille)=>appel('/functions/v1/livres',{jeton:etat()?.jeton,id,geste,taille});

  // --- Les places de lecture ---
  // « lecture-<codex> » = {d, o: {œuvre: place}} est envoyé par morceaux, un par œuvre : deux appareils peuvent lire deux œuvres du même codex. « ebook-<id> » tient en un morceau.
  const cles=()=>{try{return Object.keys(localStorage)}catch{return[]}};
  const places=()=>{
    const p={},mettre=(k,v)=>{if(k.length<=300&&v.length<=4000)p[k]=v};
    for(const k of cles()){
      if(k.startsWith('ebook-'))mettre(k,lireCle(k));
      else if(k.startsWith('lecture-')){const r=lireJson(k);if(!r?.o)continue;
        if(r.d!==undefined)mettre(k,JSON.stringify(r.d));for(const o in r.o)mettre(k+'/'+o,JSON.stringify(r.o[o]))}}
    return p};
  const noter=e=>{ // ce qui diffère de la base est marqué, avec l'heure du changement
    const p=places(),t=Date.now();
    for(const k in e.vu)if(!(k in p)&&e.vu[k]!==null)p[k]=null;
    for(const k in p){if(p[k]===(e.vu[k]??null))delete e.sale[k];else if(e.sale[k]?.v!==p[k])e.sale[k]={v:p[k],t}}
    for(const k in e.sale)if(!(k in p))delete e.sale[k];
    return e};
  const ranger=(e,recu)=>{
    const codex={};
    for(const k in recu){
      if(e.sale[k])continue; // changé ici pendant l'échange : ce sera pour le suivant
      const v=recu[k];e.vu[k]=v;
      if(k.startsWith('ebook-')){ecrireCle(k,v);continue}
      const i=k.indexOf('/'),c=i<0?k:k.slice(0,i),r=codex[c]??=lireJson(c)?.o?lireJson(c):{o:{}};
      try{const x=v===null?undefined:JSON.parse(v);
        if(i<0){if(x===undefined)delete r.d;else r.d=x}else if(x===undefined)delete r.o[k.slice(i+1)];else r.o[k.slice(i+1)]=x}catch{}}
    for(const c in codex)ecrireCle(c,JSON.stringify(codex[c]))};

  // --- Le latin ---
  // Deux carnets n'en font qu'un : chaque carte garde sa dernière révision, d'où qu'elle vienne.
  const fusion=(a,b)=>{
    if(!b||b.v!==1)return a;if(!a||a.v!==1)return b;if((a.raz||0)!==(b.raz||0))return a.raz>(b.raz||0)?a:b;
    const r={...a},plus=(x,y,mieux)=>{const o={...x};for(const k in y)if(!(k in o)||mieux(y[k],o[k]))o[k]=y[k];return o};
    r.cartes=plus(a.cartes,b.cartes,(y,x)=>y[3]>x[3]||y[3]===x[3]&&y[4]>x[4]);
    r.hist={...a.hist};for(const k in b.hist)r.hist[k]=r.hist[k]?r.hist[k].map((x,i)=>Math.max(x,b.hist[k][i]||0)):b.hist[k];
    r.lecons=plus(a.lecons,b.lecons,(y,x)=>y>x);r.textes=plus(a.textes,b.textes,(y,x)=>y>x);
    r.ajouts={...b.ajouts,...a.ajouts};r.file=[...new Set([...a.file??[],...b.file??[]])].filter(k=>!r.cartes['v'+k]);
    r.reg=b.reg.t>a.reg.t?b.reg:a.reg;r.j=b.j.t>a.j.t?b.j:a.j;r.record=Math.max(a.record||0,b.record||0);return r};
  const LATIN='latin-cours';
  const empreinte=t=>{if(!t)return'';let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,0x01000193);b=Math.imul(b^c,0x85ebca6b)+a|0}return t.length+'.'+(a>>>0).toString(36)+(b>>>0).toString(36)};
  const trie=x=>Array.isArray(x)?x.map(trie):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,trie(x[k])])):x;
  const pareil=(a,b)=>JSON.stringify(trie(a))===JSON.stringify(trie(b));
  const latinChange=e=>{const t=lireCle(LATIN);return!!t&&empreinte(t)!==e.latin.h&&lireJson(LATIN)?.v===1};

  // --- L'échange ---
  let humeur='',enCours=null; // humeur : '', 'partagé', 'hors ligne'
  const reste=e=>Object.keys(e.sale).length>0||latinChange(e);
  const echange=async()=>{
    for(let tour=0;tour<5;tour++){
      let e=etat();if(!e?.jeton)return;
      if(!e.neuf){noter(e);poser(e)}
      const envoi=e.neuf?{}:e.sale,texte=!e.neuf&&latinChange(e)?lireCle(LATIN):null,id=e.id;
      const r=await base('lecteur_echanger',{jeton:e.jeton,depuis:e.version,places:Object.fromEntries(Object.entries(envoi).map(([k,x])=>[k,[x.v,x.t]])),latin:{vu:e.latin.v,donnees:texte}});
      e=etat();if(e?.id!==id||!e.jeton)return; // sorti entre-temps
      if(!e.neuf)noter(e);
      for(const k in envoi)if(!e.sale[k]||e.sale[k].v===envoi[k].v){e.vu[k]=envoi[k].v;delete e.sale[k]}
      ranger(e,r.places);e.version=r.version;e.livres=r.livres;
      let latin=false;
      if(r.latin){
        if(r.latin.donnees){
          const autre=JSON.parse(r.latin.donnees),ici=lireJson(LATIN),deux=fusion(ici,autre);
          latin=!ici||!pareil(ici,deux);
          ecrireCle(LATIN,pareil(deux,autre)?r.latin.donnees:JSON.stringify(deux));
          e.latin={v:r.latin.version,h:empreinte(r.latin.donnees)}}
        else if(r.latin.garde)e.latin={v:r.latin.version,h:empreinte(texte)}}
      const premier=e.neuf;delete e.neuf;poser(e);
      if(latin)dire('compte-latin');
      if(!premier&&!reste(noter(e)))break}
    humeur='partagé'};
  let encore=false;
  const lancer=()=>{
    if(enCours){encore=true;return enCours}
    if(!lecteur())return Promise.resolve();
    return enCours=(async()=>{
      try{do{encore=false;await echange()}while(encore)}
      catch(x){
        if(x.code==='28P01'){const e=etat();if(e){e.jeton=null;poser(e)}humeur=''}
        else humeur='hors ligne'}
      finally{enCours=null;dire()}})()};
  const peutEtre=()=>{const e=etat();if(e?.jeton&&!e.neuf&&reste(noter(e)))lancer()};
  // Dans cet ordre : codex.js écrit d'abord sa place (événement du document), puis la fenêtre l'envoie.
  addEventListener('visibilitychange',()=>{if(document.hidden)peutEtre();else lancer()});
  addEventListener('pagehide',peutEtre);
  addEventListener('online',()=>lancer());addEventListener('pageshow',e=>{if(e.persisted)lancer()});
  setInterval(()=>{if(!document.hidden)peutEtre()},30000);
  const pret=Promise.race([lancer(),new Promise(f=>setTimeout(f,2500))]);

  // --- Les ebooks : leur texte et leurs images, tels que epub.js les a préparés, dans un rangement privé de la base ---
  let outil=null;
  const epub=()=>typeof ebooks!=='undefined'?Promise.resolve(ebooks):outil??=new Promise((oui,non)=>{const s=document.createElement('script');s.src=new URL('ebook/epub.js?v=3',ICI);s.onload=()=>oui(ebooks);s.onerror=()=>{outil=null;s.remove();non(Error('outil'))};document.head.append(s)});
  let rangement=null;
  const livres={
    fiches(){const e=etat();return e?.jeton?Object.entries(e.livres).filter(([id])=>!e.retires.includes(id)).map(([id,f])=>({...f,id})):[]},
    refus(){return etat()?.refus??{}},
    async prendre(id){
      const o=await epub(),{adresse,erreur}=await bord('prendre',id);if(!adresse)throw Error(erreur);
      const r=await fetch(BASE+adresse);if(!r.ok)throw Error(r.status);
      const l=await o.deballer(await r.arrayBuffer());if(l.id!==id)throw Error('livre');
      await o.garder(l);
      const e=etat();if(e&&!e.connus.includes(id)){e.connus.push(id);poser(e)}},
    oublier(id){ // supprimé ici : il le sera aussi dans la base, tout de suite ou à la prochaine connexion
      const e=etat();if(!e?.jeton)return;
      e.connus=e.connus.filter(x=>x!==id);delete e.refus[id];
      if(e.livres[id]&&!e.retires.includes(id))e.retires.push(id);
      poser(e);livres.ranger()},
    repris(id){const e=etat();if(!e)return;e.retires=e.retires.filter(x=>x!==id);delete e.refus[id];poser(e)}, // chargé de nouveau
    // Met l'appareil et la base d'accord. Rend {partis: [ids supprimés ailleurs], attente: vrai s'il reste des livres à envoyer}.
    ranger:()=>rangement??=(async()=>{
      const partis=[];let attente=false;
      try{
        await lancer();if(!lecteur())return{partis,attente};
        for(const id of etat().retires){
          try{await base('lecteur_livre',{jeton:etat().jeton,id,fiche:null});await bord('retirer',id);
            const e=etat();e.retires=e.retires.filter(x=>x!==id);delete e.livres[id];poser(e)}catch{attente=true}}
        const o=await epub(),ici=await o.fiches().catch(()=>[]);
        for(const f of ici){
          let e=etat();if(!e?.jeton)break;
          if(e.livres[f.id]){if(!e.connus.includes(f.id)){e.connus.push(f.id);poser(e)}continue}
          if(humeur==='hors ligne'){attente=true;continue}
          if(e.connus.includes(f.id)){await o.retirer(f.id);ecrireCle('ebook-'+f.id,null);e=etat();e.connus=e.connus.filter(x=>x!==f.id);poser(e);partis.push(f.id);continue}
          if(e.refus[f.id])continue;
          try{
            const b=await o.emballer(f.id);if(!b)continue;
            const {adresse,erreur}=await bord('deposer',f.id,b.size);
            if(erreur){e=etat();e.refus[f.id]=erreur;poser(e);continue}
            const r=await fetch(BASE+adresse,{method:'PUT',headers:{'Content-Type':'application/octet-stream','x-upsert':'true'},body:b});if(!r.ok)throw Error(r.status);
            const {id,...fiche}=f;if(!await base('lecteur_livre',{jeton:etat().jeton,id,fiche}))throw Error('livre');
            e=etat();if(!e)break;e.livres[id]=fiche;e.connus.push(id);poser(e)}
          catch{attente=true}}}
      catch{attente=true}
      return{partis,attente}})().finally(()=>{rangement=null;dire()})};

  // --- Entrer et sortir ---
  const vider=async()=>{ // l'appareil oublie ce qui appartient au lecteur
    for(const k of cles())if(/^(lecture|ebook|ecrits-brouillon)-/.test(k)||k==='ecrits-brouillon'||k==='ecrits-refus'||k===LATIN)ecrireCle(k,null);
    const o=await epub().catch(()=>null);
    if(o)for(const f of await o.fiches().catch(()=>[]))await o.retirer(f.id).catch(()=>{});
    ecrireCle('compte',null)};
  const accueillir=async r=>{
    const e=etat();
    if(e&&e.id===r.id)poser({...e,nom:r.nom,jeton:r.jeton});
    else{if(e)await vider();
      poser({id:r.id,nom:r.nom,jeton:r.jeton,version:0,neuf:true,vu:{},sale:{},latin:{v:0,h:''},livres:{},connus:[],retires:[],refus:{}})}
    await lancer();livres.ranger()};
  const sortir=async(quandMeme=false)=>{ // rend ce qui serait perdu, ou null si c'est fait
    if(!quandMeme){
      const {attente}=await livres.ranger();await lancer();
      const e=etat();if(e?.jeton){
        if(humeur==='hors ligne'||attente||reste(noter(e)))return'Tout n’a pas encore pu être enregistré. Vérifiez la connexion et réessayez : sinon, le plus récent sera perdu.';
        if(cles().some(k=>k.startsWith('ecrits-brouillon')))return'Un brouillon du carnet n’est pas encore gardé : il serait perdu.';
        if(Object.keys(e.refus).length)return'Certains ebooks, trop lourds, ne sont gardés que sur cet appareil : ils en seront effacés.'}}
    const j=etat()?.jeton;if(j)await base('lecteur_sortir',{jeton:j}).catch(()=>{});
    await vider();ecrireCle('compte-vu','1');return null};

  // --- La fenêtre ---
  const STYLE=`#compte{box-sizing:border-box;width:min(100vw - 40px,23em);max-height:calc(100dvh - 32px);overflow:auto;padding:32px 30px 24px;border:1px solid rgb(var(--trait)/.6);border-radius:3px;outline:1px solid rgb(var(--trait)/.3);outline-offset:-8px;background:var(--bg);color:var(--ink);font:18px/1.4 var(--police);text-align:center;box-shadow:0 14px 44px -10px var(--ombre);-webkit-user-select:text;user-select:text}
#compte::backdrop{background:rgb(0 0 0/.42)}#compte[open]{animation:compte .45s cubic-bezier(.22,.8,.3,1)}@keyframes compte{from{opacity:0;transform:translateY(12px)}}
#compte h2{margin:0;font-weight:400;font-size:26px;line-height:1.2;overflow-wrap:break-word}#compte p{margin:10px 0 0;font-size:16.5px;line-height:1.4;font-style:italic;color:var(--soft);text-wrap:pretty}
#compte form{display:grid;gap:14px;margin:20px 0 0;text-align:left}#compte label{display:block;font-size:16px;color:var(--soft)}#compte label[hidden]{display:none}
#compte input{box-sizing:border-box;display:block;width:100%;height:46px;margin-top:3px;padding:0 10px;border:1px solid rgb(var(--trait)/.55);border-radius:2px;background:none;color:var(--ink);font:19px/1.2 var(--police);-webkit-appearance:none;appearance:none}
#compte input:focus{outline:1px solid var(--ink);border-color:var(--ink)}#compte .dit{min-height:1.4em;margin:0;font-style:normal;text-align:center;color:var(--alerte)}#compte .dit:empty{min-height:0;margin-top:-14px}
#compte .deux{display:grid;grid-template-columns:1fr 1fr;gap:12px}#compte button{min-height:48px;padding:6px 4px;border:1px solid rgb(var(--trait)/.55);border-radius:2px;background:none;color:var(--ink);font:18px/1.2 var(--police);cursor:pointer;-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#compte button.plein{border-color:var(--ink);background:var(--ink);color:var(--bg)}#compte button:disabled{opacity:.5}#compte button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
@media(prefers-reduced-motion:reduce){#compte[open]{animation:none}}`;
  const PAGE=`<h2 id="compte-titre"></h2><p class="mot"></p><form method="dialog" novalidate><label>Votre nom<input name="nom" autocomplete="username" autocapitalize="words" spellcheck="false" maxlength="40"></label><label>Votre mot de passe<input name="mot" type="password" autocomplete="current-password" maxlength="72"></label><label hidden>Le même, une seconde fois<input name="bis" type="password" autocomplete="new-password" maxlength="72"></label><p class="dit" role="alert"></p><div class="deux"><button type="button"></button><button type="submit" class="plein"></button></div></form>`;
  let d=null,vue='';
  const PANNE='La base ne répond pas. Réessayez dans un instant.';
  const ERREURS={mot:'Ce n’est pas le mot de passe de ce nom.',attendre:'Trop d’essais. Attendez un quart d’heure.',nom:'Écrivez un nom.',court:'Il faut au moins six caractères.',long:'Ce mot de passe est trop long.',pris:'Ce nom vient d’être pris.'};
  const batir=()=>{
    const s=document.createElement('style');s.textContent=STYLE;document.head.append(s);
    d=document.createElement('dialog');d.id='compte';d.tabIndex=-1;d.setAttribute('aria-labelledby','compte-titre');d.innerHTML=PAGE;document.body.append(d);
    const f=d.querySelector('form'),{nom,mot,bis}=f.elements,[gauche,droite]=f.querySelectorAll('button'),dit=t=>{f.querySelector('.dit').textContent=t},texte=(h,p)=>{d.querySelector('h2').textContent=h;d.querySelector('.mot').textContent=p};
    d.montrer=v=>{
      vue=v;dit('');droite.disabled=gauche.disabled=false;
      const dedans=v==='dedans'||v==='sortir',e=etat();
      nom.parentNode.hidden=mot.parentNode.hidden=dedans||v==='neuf';bis.parentNode.hidden=v!=='neuf';bis.value='';
      mot.autocomplete=v==='neuf'?'new-password':'current-password';
      if(v==='entrer'){texte('Bienvenue','Avec un nom et un mot de passe personnels, vos lectures, vos notes, vos ebooks et votre latin sont gardés et vous suivent d’un appareil à l’autre. Choisissez-les à la première visite, redonnez-les ensuite.');gauche.textContent='Plus tard';droite.textContent='Entrer';if(e&&!nom.value)nom.value=e.nom}
      if(v==='neuf'){texte('Première visite ?',`Personne ne porte encore le nom « ${nom.value.trim()} ». Pour le prendre, écrivez votre mot de passe une seconde fois. Notez-le bien.`);gauche.textContent='Revenir';droite.textContent='Me faire connaître';bis.focus()}
      if(dedans){texte(e.nom,humeur==='hors ligne'?'La base ne répond pas pour le moment. Rien n’est perdu : tout est gardé ici et partira plus tard.':'Vos lectures, vos notes, vos ebooks et votre latin sont gardés, et vous suivent sur les appareils où vous entrez avec ce nom.');gauche.textContent=v==='sortir'?'Sortir quand même':'Sortir';droite.textContent='Fermer'}};
    const fini=()=>{ecrireCle('compte-vu','1');d.close();mot.value=bis.value=''};
    gauche.addEventListener('click',async()=>{
      if(vue==='entrer')return fini();
      if(vue==='neuf')return d.montrer('entrer');
      gauche.disabled=droite.disabled=true;gauche.textContent='Un instant…';
      const perte=await sortir(vue==='sortir').catch(()=>PANNE);
      if(perte){d.montrer('sortir');dit(perte)}else location.reload()});
    f.addEventListener('submit',async v=>{
      v.preventDefault();if(droite.disabled)return;
      if(vue==='dedans'||vue==='sortir')return d.close();
      if(!nom.value.trim())return dit(ERREURS.nom),nom.focus();
      if(!mot.value)return dit('Écrivez un mot de passe.'),mot.focus();
      if(vue==='neuf'&&bis.value!==mot.value)return dit('Les deux mots de passe diffèrent.'),bis.focus();
      dit('');droite.disabled=true;
      try{
        const r=await base(vue==='neuf'?'lecteur_creer':'lecteur_entrer',{nom:nom.value,mot:mot.value});
        if(r.erreur==='inconnu'){if([...mot.value].length<6)dit('Ce nom est nouveau. Choisissez un mot de passe d’au moins six caractères.');else d.montrer('neuf')}
        else if(r.erreur){if(r.erreur!=='mot'&&vue==='neuf')d.montrer('entrer');dit(ERREURS[r.erreur]??PANNE)}
        else{await accueillir(r);fini();dire()}}
      catch{dit(PANNE)}
      droite.disabled=false});
    d.addEventListener('keydown',e=>e.stopPropagation()); // Échap ne doit pas aussi faire reculer la page
    d.addEventListener('click',e=>e.stopPropagation());
    d.addEventListener('cancel',()=>ecrireCle('compte-vu','1'))};
  const ouvrir=()=>{if(!d)batir();if(d.open)return;d.montrer(lecteur()?'dedans':'entrer');d.showModal();d.focus()};
  // Pour une page qui garde autre chose dans la base (le carnet) : f(jeton, …). x.refus : le jeton ne vaut plus, il faut entrer de nouveau.
  const demander=async(f,c={})=>{
    const j=etat()?.jeton;if(!j)throw Object.assign(Error('jeton'),{refus:true});
    try{return await base(f,{jeton:j,...c})}
    catch(x){if(x.code==='28P01'){const e=etat();if(e?.jeton===j){e.jeton=null;poser(e);dire()}x.refus=true}throw x}};
  return{ouvrir,lecteur,lancer,demander,pret,livres,fusion,peutEtre,
    get etat(){return lecteur()?humeur||'partagé':''},
    nouveau:()=>!etat()&&!lireCle('compte-vu')}})();
