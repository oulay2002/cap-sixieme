const Q=new URLSearchParams(location.search),z=document.getElementById('z'),o=document.getElementById('o');
if(Q.get('monde2'))0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ymd=d=>d.toISOString().slice(0,10);
function seed(cl,etat){localStorage.clear();const L=(k,v)=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
 localStorage.setItem('cap6cnt:off','1');localStorage.setItem('cap6obs:off','1');L('cap6:imgLater',Date.now());L('cap6:onb:v1',1);if(Q.get('noel')==='0')L('cap6:noelFerme',true);
 if(Q.get('nuit'))localStorage.setItem('cap6:theme',JSON.stringify(Q.get('nuit')));if(Q.get('monde'))L('cap6:config',{});if(Q.get('confort'))L('cap6:comfort',1);
 L('cap6:config',Object.assign({profil:{prenom:Q.get('nom')||'Awa',classe:cl,genre:'F',rentree:'2026-09-07'}},Q.get('monde')?{avatar:{bg:Q.get('monde')}}:{}));
 const j={},mk=n=>{const d=ymd(new Date(Date.now()-n*864e5));j[d]={date:d,fini:true,score:8,total:10,xp:40,heure:16,duree:600,reponses:[],ts:Date.now()-n*864e5}};
 if(etat!=='neuf'){mk(1);mk(2);mk(3);L('cap6:feuilletonLu',4);L('cap6:feuilletonLuCE',4)}if(etat==='fait'||etat==='lu')mk(0);if(etat==='fini'){mk(0);L('cap6:cineJour:'+ymd(new Date()),1);L('cap6:marche:'+ymd(new Date()),1);L('cap6:feuilletonLu',5);L('cap6:feuilletonLuCE',5);L('cap6:entrainements',{b:{date:ymd(new Date()),lecon:'DEFI_JOUR_ZEZE',score:5,total:5,xp:5,reponses:[1,2,3,4,5].map(i=>({l:'M1',m:'maths',ok:1,q:'q'+i})),ts:Date.now()}})}if(etat==='lu'){L('cap6:feuilletonLu',5);L('cap6:feuilletonLuCE',5)}
 L('cap6:jours',j)}
async function phone(app,cl,etat,w,ht){seed(cl,etat);const f=document.createElement('iframe');f.width=w;f.height=ht;f.style.width=w+'px';f.style.height=ht+'px';z.append(f);f._e=[];
 f.src=app+'.html?t='+Date.now();await new Promise(r=>f.onload=r);f.contentWindow.addEventListener('error',e=>f._e.push(e.message));
 for(let i=0;i<60&&!f.contentDocument.querySelector('#view .hero');i++)await wait(150);const st=D(f).createElement('style');st.textContent='::-webkit-scrollbar{display:none}html{scrollbar-width:none}';D(f).head.append(st);await wait(400);return f}
const D=f=>f.contentDocument;
const T=e=>(e.textContent||'').replace(/\s+/g,' ').trim();
async function clic(f,re){const b=[...D(f).querySelectorAll('#view button,#tabs button,#view summary')].find(b=>re.test(T(b)));if(!b)throw new Error('introuvable '+re+' ['+[...D(f).querySelectorAll('#view h1')].map(T)+']');b.click();await wait(120)}
const VUES={maths:[/^Quiz par matière/,/^Mathématiques/],francais:[/^Quiz par matière/,/^Français/],eveil:[/^Quiz par matière/,/^Éveil/],edhc:[/^Quiz par matière/,/^EDHC/],dictee:[/^Quiz par matière/,/^Dictée/],lecon:[/^Quiz par matière/,/^Choisir une leçon/],jeux:[/^Autres activités/,/^Jeux/],ateliers:[/^Autres activités/,/^Ateliers/],ecrire:[/^Autres activités/,/^Écrire/],aventure:[/^Autres activités/,/^Aventure/],cine:[/^Autres activités/,/^(Mon petit ciné|Ciné Zézé)/],histoire:[/^Lire l’épisode/],cepe:[/^Quiz par matière/,/^Examens CEPE/],accueil:[],quiz:[/^Quiz par matière/],activites:[/^Autres activités/],etapes:[/Séance.*[+]50/],plus:[/Plus d’activités/],bas:[]};
async function montre(){const s=+(Q.get('s')||1),y=+(Q.get('y')||0),ht=+(Q.get('h')||844),w=+(Q.get('w')||390);
 for(const p of (Q.get('p')||'').split(',')){const [app,cl,vue,etat]=p.split(':');const f=await phone(app,cl,etat||'',w,ht);for(const re of VUES[vue]||[])await clic(f,re);if(vue==='calin'){D(f).querySelector('.v349-calin').click()}if(vue==='bas'){f.contentWindow.scrollTo(0,99999)}}
 await wait(800);z.style.transform=`translateY(${-y}px) scale(${s})`;document.title='PRET'}
function rubriques(f){const S=new Set();D(f).querySelectorAll('#view .card h2,#view .card h3,#view .card h4,#view summary,#view .card button,#view .v349-tuile b,#view .kid-tile b').forEach(e=>{const t=T(e).replace(/\d+/g,'#');if(t)S.add(t)});return S}
async function verif(){const out=[];const say=t=>{out.push(t);o.textContent=out.join('\n')};
 for(const cl of (Q.get('cl')||'CE1,CE2,CM1,CM2,6e').split(',')){z.replaceChildren();const w=+(Q.get('w')||360);
  const A=await phone('avant',cl,'',w,700);const av=new Map();const add=(S,ou)=>S.forEach(t=>{if(!av.has(t))av.set(t,ou)});
  add(rubriques(A),'jour');const tabs=[...D(A).querySelectorAll('.subtabs[aria-label="Rubriques du jour"] .subtab')].map(T);
  for(const t of tabs.slice(1)){const k=t.replace(/✓|Fait/g,'').trim();await clic(A,new RegExp(k.replace(/[&]/g,'.')));if(/entraîner/.test(k)){for(const s of [/^Choisir une leçon/,/^Ateliers/,/^Écrire/]){await clic(A,s);add(rubriques(A),k+' > '+s.source);await clic(A,/^← Retour/)}}else add(rubriques(A),k)}
  const B=await phone('apres',cl,'',w,700);const ap=new Set();const pages=[];
  const note=n=>{rubriques(B).forEach(t=>ap.add(t));const d=D(B),de=d.documentElement;const large=de.scrollWidth-de.clientWidth;const coupe=[...d.querySelectorAll('#view .v349-tuile,#view .v349-grand,#view .v349-suite,#view .v349-bar')].filter(e=>e.scrollWidth>e.clientWidth+1).length;pages.push(n+':'+[...d.querySelectorAll('#view h1')].map(T).join('/')+(large>0?' DEBORDE '+large:'')+(coupe?' COUPE '+coupe:''))};
  try{note('accueil');const acc=()=>clic(B,/^Accueil$/);
  await clic(B,/^Quiz par matière/);note('quiz');
  if(/CM2|6e/.test(cl)){await clic(B,/^(Examens CEPE|Revoir le CM2)/);note('cepe');await clic(B,/^← Quiz par matière/)}
  await clic(B,/^Choisir une leçon/);note('lecon');await clic(B,/^← Quiz par matière/);await clic(B,/^← Accueil/);
  await clic(B,/^Autres activités/);note('activites');
  for(const r of [/^(Mon petit ciné|Ciné Zézé)/,/^Jeux & Mots/,/^Ateliers/,/^Aventure/,/^Écrire/]){await clic(B,r);note(r.source);await clic(B,/^← Autres activités/)}
  await clic(B,/^Jeux & Mots/);await acc();pages.push('bouton Accueil depuis Jeux → '+(D(B).querySelector('.v349-grand')?'accueil OK':'RATE'));
  /* chaque matière lance bien un quiz */
  for(const m of ['Mathématiques','Français','Éveil au milieu','Dictée','EDHC'].concat(/CM2|6e/.test(cl)?[]:['Un peu de tout'])){const C=await phone('apres',cl,'',w,700);await clic(C,/^Quiz par matière/);await clic(C,new RegExp('^'+m));pages.push('quiz '+m+' : '+(D(C).querySelector('#view .qtext,.gameOv,body.in-quiz #view')?'OK ':'RATE ')+T(D(C).querySelector('.gameOv h2,.gameOv h3,#view .qtext,#view .card')||D(C).body).slice(0,40)+(C._e.length?' '+C._e:''));C.remove()}
  /* états de l'histoire et du grand bouton */
  for(const e of ['neuf','','fait','lu','fini']){const C=await phone('apres',cl,e,w,700);const g=()=>{const x=D(C);return T(x.querySelector('.v349-grand'))+' | '+T(x.querySelector('.v349-suite'))+' | '+T(x.querySelector('.v349-jour summary'))+' | '+(x.querySelector('.v349-cadre img')||{src:''}).src.split('/').pop()};pages.push('état '+(e||'normal')+' : '+g());
   const avant=JSON.stringify(Object.keys(localStorage).filter(k=>/^cap6:/.test(k)).sort().map(k=>[k,localStorage[k]]));
   if(e==='fait'){D(C).querySelector('.v349-grand').click();await wait(150);pages.push('  → '+T(D(C).querySelector('#view h2')||D(C).body).slice(0,60)+' ; lu='+localStorage['cap6:feuilletonLu'+(/CE/.test(cl)?'CE':'')]);await clic(C,/^← Accueil/);pages.push('  puis '+g())}
   else if(e===''){D(C).querySelector('.v349-grand').click();await wait(200);pages.push('  → séance : '+(D(C).querySelector('#view .qtext')?'OK':'RATE'))}C.remove()}
  }catch(e){pages.push('ERREUR '+e.message)}
  const perdu=[...av].filter(([t])=>!ap.has(t));
  say('=== '+cl+' avant '+av.size+' éléments, après '+ap.size+' ; erreurs JS avant '+A._e.length+' après '+B._e.length+' '+B._e.join(';'));pages.forEach(p=>say('  '+p));say('  ABSENTS ('+perdu.length+') : '+perdu.map(([t,ou])=>t.slice(0,60)+' ['+ou+']').join(' || '))}
 z.replaceChildren();localStorage.clear();say('FINI');document.title='PRET'}
(Q.get('p')?montre():verif()).catch(e=>{o.textContent+='\nERR '+e.message;document.title='ERR'});
