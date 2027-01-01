// Les ornements de Latine, dessinés par le code et teintés par les couleurs du site. Tous viennent des Romains :
//   couronne(n, part)   la couronne de laurier autour du chiffre du jour ; ses feuilles noircissent à mesure (part de 0 à 1)
//   rameau()            une branche dont les feuilles poussent pendant une séance : .monter(part)
//   lierre()            la feuille de lierre (hedera) qui séparait les mots des inscriptions
//   feuilles(n)         une, deux ou trois feuilles, pour les boutons de mémoire
//   envol(dessin)       une abeille traverse l'écran
const ornements=(()=>{
  const NS='http://www.w3.org/2000/svg',calme=matchMedia('(prefers-reduced-motion: reduce)');
  const n=(nom,at={},...enfants)=>{const e=document.createElementNS(NS,nom);for(const k in at)e.setAttribute(k,at[k]);e.append(...enfants);return e};
  const dessin=(boite,classe,...x)=>n('svg',{viewBox:boite,class:classe,'aria-hidden':'true'},...x);
  const FEUILLE='M0 0C2.6-4.4 9.5-5.6 16.5-.6C10.5 4.2 3.6 3.9 0 0Z',NERVURE='M2.6-.3Q8-1.3 13.4-.6';
  // Une feuille a deux groupes : le premier la place, le second la fait pousser.
  const feuille=(x,y,angle,ech=1,miroir=1)=>{const f=n('g',{class:'feuille'},n('path',{d:FEUILLE}),n('path',{d:NERVURE,class:'nervure'}));const g=n('g',{transform:`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(1)}) scale(${ech} ${ech*miroir})`},f);g.f=f;return g};
  const pousser=(f,delai=0)=>calme.matches||f.animate([{transform:'scale(0) rotate(-38deg)'},{transform:'scale(1.16) rotate(5deg)',offset:.65},{transform:'none'}],{duration:620,delay:delai,easing:'cubic-bezier(.25,.8,.35,1)',fill:'backwards'});
  const romain=v=>{let r='';for(const[a,s]of[[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(v>=a){r+=s;v-=a}return r};
  const couronne=(jour,part,avant=part)=>{
    const P=13,R=47,rad=Math.PI/180,l=[],tiges=[];
    for(const cote of[-1,1]){
      const pt=(a,r=R)=>[60+cote*r*Math.sin(a*rad),60+r*Math.cos(a*rad)],b=pt(-7,R+2),e=pt(158);
      tiges.push(n('path',{d:`M${b.map(x=>x.toFixed(1)).join(' ')}A${R} ${R} 0 0 ${cote<0?1:0} ${e.map(x=>x.toFixed(1)).join(' ')}`,class:'tige'}));
      for(let k=0;k<P;k++){const a=13+k*11.8,[x,y]=pt(a);
        const t=Math.atan2(pt(a+1)[1]-y,pt(a+1)[0]-x)/rad,ech=1.02-.022*k; // t : direction de la tige, vers le haut
        for(const s of[1,-1])l.push([k/P,feuille(x,y,t+s*(k===P-1?15:31),ech,s)])}}
    const s=dessin('0 0 120 120','couronne',...tiges,...l.map(x=>x[1]),n('path',{d:'M60 107.5Q52 101 46.5 110.5Q53 113.5 60 107.5Q68 101 73.5 110.5Q67 113.5 60 107.5M58.5 109Q55 114 50.5 117M61.5 109Q65 114 69.5 117',class:'ruban'}));
    const c=romain(jour),t=n('text',{x:60,y:60,'text-anchor':'middle','dominant-baseline':'central','font-size':c.length>6?15:c.length>4?19:c.length>2?25:31});t.textContent=c;s.append(t);
    l.forEach(([k,g])=>{if(k<part-.001)g.f.classList.add('pleine');pousser(g.f,k>=avant-.001&&k<part-.001?900+(k-avant)*1000:60+k*620)});
    if(!calme.matches){tiges.forEach(x=>{const L=150;x.style.strokeDasharray=L;x.animate([{strokeDashoffset:L},{strokeDashoffset:0}],{duration:800,easing:'ease-out'})});t.animate([{opacity:0},{opacity:1}],{duration:700,delay:300,fill:'backwards'})}
    return s};
  const rameau=()=>{
    const N=18,l=[],s=dessin('0 0 304 30','rameau',n('path',{d:'M2 17Q76 9 152 15T302 14',class:'tige'}));
    for(let i=0;i<N;i++){const x=6+i*15.9,y=17-4.2*Math.sin(x/304*Math.PI*1.05)+(x>152?1.4:0),h=i%2?1:-1,g=feuille(x,y,h*27,.98,-h);l.push(g.f);s.append(g)}
    let pleines=0;s.monter=part=>{const but=Math.round(Math.min(1,Math.max(0,part))*N);for(;pleines<but;pleines++){l[pleines].classList.add('pleine');pousser(l[pleines],80*(pleines%3))}for(;pleines>but;)l[--pleines].classList.remove('pleine')};
    return s};
  const lierre=()=>dessin('0 0 44 26','lierre',n('path',{d:'M39 13C32 12.4 29 4.5 21.5 3.6C14.5 2.9 12.5 9 17.5 13C12.5 17 14.5 23.1 21.5 22.4C29 21.5 32 13.6 39 13Z',class:'corps'}),n('path',{d:'M34 13H18',class:'nervure'}),n('path',{d:'M17.5 13C12 13.2 11 8.2 6.5 8.6C2.8 9 2.6 13.8 5.8 14.2C8 14.4 8.3 11.8 6.6 11.6',class:'tige'}));
  const feuilles=k=>{const a=k===1?[0]:k===2?[-34,34]:[-52,0,52];return dessin('0 0 40 22','brins',...a.map(d=>{const g=feuille(20,21,d-90,.98+(d?0:.12));g.f.classList.add('pleine');return g}))};
  const envol=src=>{if(calme.matches||!src||!document.body.animate)return;
    const e=document.createElement('div');e.className='envol';e.append(src.cloneNode(true));document.body.append(e);e.firstChild.style.viewTransitionName='none';
    e.querySelectorAll('.aile').forEach((a,i)=>{const s=i?-1:1;a.animate([{transform:`rotate(${-15*s}deg) scaleX(.86)`},{transform:`rotate(${9*s}deg)`}],{duration:70,direction:'alternate',iterations:Infinity})});
    const L=innerWidth,H=innerHeight,p=[];for(let k=0;k<=24;k++){const t=k/24,x=-70+t*(L+140),y=H*(.66-.5*t)+Math.sin(t*9)*46,d=Math.cos(t*9);p.push({transform:`translate(${x}px,${y}px) rotate(${62+d*26}deg)`})}
    e.animate(p,{duration:3600,easing:'cubic-bezier(.4,.2,.5,.9)'}).finished.finally(()=>e.remove())};
  return{couronne,rameau,lierre,feuilles,envol,pousser,romain}})();
