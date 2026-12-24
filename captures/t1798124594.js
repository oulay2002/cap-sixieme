const Q=new URLSearchParams(location.search),z=document.getElementById('z'),o=document.getElementById('o');
if(Q.get('monde2'))0;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ymd=d=>d.toISOString().slice(0,10);
function seed(cl,etat){localStorage.clear();const L=(k,v)=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
 localStorage.setItem('cap6cnt:off','1');localStorage.setItem('cap6obs:off','1');L('cap6:imgLater',Date.now());L('cap6:onb:v1',1);if(Q.get('noel')==='0')L('cap6:noelFerme',true);
 if(Q.get('nuit'))localStorage.setItem('cap6:theme',JSON.stringify(Q.get('nuit')));if(Q.get('monde'))L('cap6:config',{});if(Q.get('confort'))L('cap6:comfort',1);
 L('cap6:config',Object.assign({profil:{prenom:Q.get('nom')||'Awa',classe:cl,genre:'F',rentree:'2026-09-07'}},(Q.get('monde')||Q.get('acc'))?{avatar:{bg:Q.get('monde')||'',zezeAcc:Q.get('acc')||''}}:{}));
 const j={},mk=n=>{const d=ymd(new Date(Date.now()-n*864e5));j[d]={date:d,fini:true,score:8,total:10,xp:40,heure:16,duree:600,reponses:[],ts:Date.now()-n*864e5}};
 if(etat!=='neuf'){mk(1);mk(2);mk(3);L('cap6:feuilletonLu',4);L('cap6:feuilletonLuCE',4)}if(etat==='fait'||etat==='lu')mk(0);if(etat==='fini'){mk(0);L('cap6:cineJour:'+ymd(new Date()),1);L('cap6:marche:'+ymd(new Date()),1);L('cap6:feuilletonLu',5);L('cap6:feuilletonLuCE',5);L('cap6:entrainements',{b:{date:ymd(new Date()),lecon:'DEFI_JOUR_ZEZE',score:5,total:5,xp:5,reponses:[1,2,3,4,5].map(i=>({l:'M1',m:'maths',ok:1,q:'q'+i})),ts:Date.now()}})}if(etat==='lu'){L('cap6:feuilletonLu',5);L('cap6:feuilletonLuCE',5)}
 L('cap6:jours',j)}
async function phone(app,cl,etat,w,ht){seed(cl,etat);const f=document.createElement('iframe');f.width=w;f.height=ht;f.style.width=w+'px';f.style.height=ht+'px';z.append(f);f._e=[];
 f.src=app+'1798124594.html?t='+Date.now();await new Promise(r=>f.onload=r);f.contentWindow.addEventListener('error',e=>f._e.push(e.message));
 for(let i=0;i<220&&!f.contentDocument.querySelector('#view .hero');i++)await wait(150);const st=D(f).createElement('style');st.textContent='::-webkit-scrollbar{display:none}html{scrollbar-width:none}'+(Q.get('sd')?'.v353-decor{visibility:hidden}':'')+(Q.get('css')||'');const [li,ve]=window.__lv||[];if(ve)st.textContent+=`:root{--va:${ve.split('_')[0]}!important;--vb:${ve.split('_')[1]}px!important}`;const LX=f.contentWindow.__lieux;if(li&&LX){const i=LX.indexOf(li);f.contentWindow.localStorage.setItem('cap6:lieu',JSON.stringify(LX[(i+LX.length-1)%LX.length]))}D(f).head.append(st);await wait(400);return f}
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
/* ---- v353 : écran de question ---- */
const vis=e=>{const r=e.getBoundingClientRect(),c=e.ownerDocument.defaultView.getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none'};
const NOM={maths:/^Mathématiques/,francais:/^Français/,eveil:/^Éveil/,edhc:/^EDHC/,dictee:/^Dictée/};
/* ouvre un quiz, place en tête une question du type voulu, puis répond : q (question), joie, indice, erreur */
async function quizZ(app,cl,mat,etat,w,ht,type,choix,garde){const f=garde||await phone(app,cl,'',w,ht),W=f.contentWindow;if(garde){W.__S.quiz=null;W.__S.result=null;W.__S.v349p='';W.__render();const a=[...D(f).querySelectorAll('#view button,#tabs button')].filter(b=>/^(← Accueil|Accueil)$/.test(T(b))).pop();if(a)a.click();await wait(60)}if(mat==='jour')D(f).querySelector('.v349-grand').click();else{await clic(f,/^Quiz par matière/);await clic(f,NOM[mat])}await wait(150);
 const Q=W.__S.quiz;if(Q)Q.start=Date.now()+Math.random();if(!Q)throw new Error('pas de quiz '+cl+' '+mat);if(mat==='dictee'||mat==='jour'){const q=mat==='dictee'?Q.qs[0]:Q.qs.find(q=>q.type===type);if(!q)throw new Error('pas de '+type+' : '+Q.qs.map(q=>q.type));if(mat==='jour'){Q.qs=[q].concat(Q.qs.filter(x=>x!==q));Q.i=0;Q.res=[];W.__render();await wait(200)}
  if(etat!=='q'){const ok=etat==='joie',d=D(f);if(q.type==='dictee'){d.querySelector('#dictIn').value=ok?q.text:q.text.split(' ').slice(2).join(' ');[...d.querySelectorAll('button')].find(b=>/Corriger ma dictée/.test(T(b))).click()}
   else if(q.type==='mental'){Q.ma0=q.items.map((it,k)=>ok||k>3?String(it.a).replace('.',','):'0');Q.res=[{l:'CMT',m:'maths',ok:ok?1:.5}];Q.locked=true;W.__render()}
   else if(q.type==='probleme'){const st=q.pb.steps[0];if(st.type==='qcm'){[...d.querySelectorAll('.choice')].find(b=>(T(b)===T({textContent:st.a}))===ok).click()}else{d.querySelector('#pbIn').value=ok?String(st.a).replace('.',','):'99999';[...d.querySelectorAll('.card.soft button')].find(b=>/Valider/.test(T(b))).click()}}}
  W.scrollTo(0,etat==='q'?0:W.scrollY);await wait(200);return f}
 let L=Q.qs.filter(q=>q.type===(type||'qcm')&&(q.type!=='qcm'||q.ch.length>2));if(!L.length)L=Q.qs.filter(q=>['qcm','num'].includes(q.type));
 const len=q=>String(q.p).length+String(q.e||'').length;L.sort((a,b)=>choix==='long'?len(b)-len(a):len(a)-len(b));if(choix==='image'){const I=L.filter(q=>q.pic);if(I.length)L=I}const q=L[0];Q.qs=[q].concat(Q.qs.filter(x=>x!==q));Q.i=0;W.__render();W.scrollTo(0,0);await wait(260);f._q=q;
 if(etat==='q')return f;const juste=etat==='joie';
 const rep=ok=>{const d=D(f);if(q.type==='qcm'){const B=[...d.querySelectorAll('.choice')],ib=q.ch.findIndex(c=>W.__isRight(q,c));const b=B.find((b,k)=>!b.disabled&&(k===ib)===ok);if(!b)throw new Error('réponse introuvable '+JSON.stringify([q.p,q.ch,q.a]));b.click()}else{const i=d.querySelector('#ans');i.value=ok?String(q.a).replace('.',','):'99999';[...d.querySelectorAll('.answer button')].pop().click()}};
 rep(juste);if(etat==='erreur'){await wait(80);if(D(f).querySelector('.fb.hint'))rep(false)}await wait(60);return f}
function fige(f,t){D(f).getAnimations().forEach(a=>{try{if(/^v35[34]|^zeze/.test(a.animationName||'')){a.pause();a.currentTime=t}else a.finish()}catch(e){try{a.pause();a.currentTime=0}catch(_){}}});D(f).querySelectorAll('.xp-pop').forEach(e=>{if(Q.get('pop')!=='1')e.remove()})}
function sansMouvement(f){for(const s of D(f).styleSheets)try{for(const r of s.cssRules)if(r.media){if(/no-preference/.test(r.media.mediaText))r.media.mediaText='not all';else if(/reduce\)/.test(r.media.mediaText))r.media.mediaText='all'}}catch(e){}}
/* points opaques d'une image de Zézé, à l'échelle de l'écran */
const AL={};function opaques(im){const k=im.src;if(!AL[k]){const c=document.createElement('canvas'),n=40;c.width=c.height=n;const g=c.getContext('2d');g.drawImage(im,0,0,n,n);const d=g.getImageData(0,0,n,n).data,L=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(d[(y*n+x)*4+3]>120)L.push([x/n,y/n]);AL[k]=L}const r=im.getBoundingClientRect(),w=r.width/40,h=r.height/40;return AL[k].map(([x,y])=>{const l=r.left+x*r.width,t=r.top+y*r.height;return {left:l,right:l+w,top:t,bottom:t+h}})}
function chocs(f){const d=D(f),z=[...d.querySelectorAll('.v353')].filter(vis),V=f.contentWindow;const P=z.flatMap(e=>e.classList.contains('im')?[...e.querySelectorAll('.v354-p')].filter(p=>V.getComputedStyle(p).opacity>.5).flatMap(p=>opaques(p.querySelector('img'))):[...e.querySelectorAll('svg path,svg ellipse,svg circle,svg polygon,svg rect')].map(p=>p.getBoundingClientRect()));
 const T1=[];d.querySelectorAll('.qtext,.choice,.answer,.fb p,.fb strong,.fb button,#nextBtn,.seg,.q-notion,.v353-mot,.v350-q b,.v350-q small,.v350-q .btn,.eyebrow,.combo-pill,.hgpic').forEach(e=>{if(!vis(e))return;if(e.matches('.choice,.fb button,#nextBtn,.hgpic,.seg,.combo-pill'))T1.push([e,[e.getBoundingClientRect()]]);else{const g=d.createRange();g.selectNodeContents(e);T1.push([e,[...g.getClientRects()]])}});
 const out=new Set();for(const [e,R] of T1)for(const r of R)for(const p of P)if(p.left<r.right-1&&p.right>r.left+1&&p.top<r.bottom-1&&p.bottom>r.top+1)out.add((e.className||e.tagName)+' '+T(e).slice(0,18));return {n:z.length,l:[...out]}}
async function montreZ(){const s=+(Q.get('s')||1),y=+(Q.get('y')||0),ht=+(Q.get('h')||640),w=+(Q.get('w')||360);const F=[];
 for(const p of Q.get('z').split(',')){const [app,cl,mat,etat,t,type,choix,lieu,verre]=p.split(':');window.__lv=[lieu,verre];const f=await quizZ(app,cl,mat,etat,w,ht,type,choix);if(Q.get('calme')==='1')sansMouvement(f);await wait(500);fige(f,+(t||0));F.push(f)}
 await wait(300);z.style.transform=`translateY(${-y}px) scale(${s})`;document.title='PRET'}
/* même question, plusieurs instants : pour l'animation */
async function film(){const [app,cl,mat,etat,type,choix]=Q.get('film').split(':'),ts=Q.get('ts').split(',').map(Number),w=+(Q.get('w')||360),ht=+(Q.get('h')||640),s=+(Q.get('s')||1);
 const f=await quizZ(app,cl,mat,etat,w,ht,type,choix);await wait(700);const D0=D(f),sy=f.contentWindow.scrollY;
 z.replaceChildren(f);for(const t of ts){fige(f,t);}
 window.__f=f;window.__t=t=>{fige(f,t)};z.style.transform=`scale(${s})`;const b=document.createElement('div');b.style.cssText='position:fixed;right:0;top:0';ts.forEach(t=>{const k=document.createElement('button');k.textContent='t'+t;k.onclick=()=>fige(f,t);b.append(k)});document.body.append(b);fige(f,ts[0]);document.title='PRET'}
/* bande : même question dans plusieurs téléphones, chacun figé à un instant (image par image) */
async function bande(){const [app,cl,mat,etat,type,choix]=Q.get('bande').split(':'),ts=Q.get('ts').split(',').map(Number),w=+(Q.get('w')||384),ht=+(Q.get('h')||800),k='bq'+Q.get('bande').split(':').slice(1,3);
 for(const t of ts){const f=await quizZ(app,cl,mat,'q',w,ht,type,choix),W=f.contentWindow,QZ=W.__S.quiz;let g=JSON.parse(sessionStorage.getItem(k)||'null');if(!g){g=f._q;sessionStorage.setItem(k,JSON.stringify(g))}
  QZ.qs=[JSON.parse(JSON.stringify(g))].concat(QZ.qs.slice(1));W.__render();W.scrollTo(0,0);await wait(300);
  W.Math.random=()=>0;const rep=ok=>{const B=[...D(f).querySelectorAll('.choice')],b=B.find((b,i)=>!b.disabled&&W.__isRight(QZ.qs[0],g.ch[i])===ok);b.click()};
  if(etat==='joie')rep(true);if(etat==='erreur'||etat==='indice'){rep(false);await wait(80);if(etat==='erreur'&&D(f).querySelector('.fb.hint'))rep(false)}
  await wait(700);fige(f,t);f._t=t}
 await wait(200);document.title='PRET'}
async function verifZ(){const out=[];const say=t=>{out.push(t);o.textContent=out.join('\n')};let n=0,pb=0;const [w,ht]=(Q.get('t')||'360x640').split('x').map(Number);
 const cls=(Q.get('cl')||'CE1,CE2,CM1,CM2').split(','),F=[];for(const cl of cls)F.push([cl,await phone('apres',cl,'',w,ht)]);
 if(Q.get('sombre'))F.forEach(([,f])=>D(f).documentElement.dataset.theme='dark');
 const un=async([cl,f])=>{const lig=[];for(const mat of ['maths','francais','eveil','edhc'])for(const etat of ['q','joie','indice','erreur'])for(const type of (mat==='maths'?['qcm','num']:['qcm'])){f._e.length=0;try{await quizZ('apres',cl,mat,etat,w,ht,type,'long',f)}catch(e){lig.push(mat+'/'+etat+' ERR '+e.message);pb++;continue}
   await wait(650);const l=new Set();let nz=0;for(const t of etat==='q'?[0,2100]:[0,360,740,1100,1420,1799]){fige(f,t);const c=chocs(f);nz=c.n;c.l.forEach(x=>l.add(x))}n++;
   const d=D(f),de=d.documentElement,zz=[...d.querySelectorAll('.v353')].find(vis),r=zz&&zz.getBoundingClientRect(),nb=d.querySelector('#nextBtn'),rb=nb&&nb.getBoundingClientRect(),hd=d.querySelector('header.top'),hb=hd?hd.getBoundingClientRect().bottom:0;
   const m=[];if(nz!==1)m.push('Zézé x'+nz);if(l.size)m.push('TOUCHE '+[...l].join(' | '));if(de.scrollWidth>de.clientWidth)m.push('DEBORDE');if(f._e.length)m.push('JS '+f._e);if(r&&(r.top<hb-1||r.bottom>ht))m.push('Zézé hors écran '+Math.round(r.top)+'..'+Math.round(r.bottom)+'/'+ht);if(rb&&rb.bottom>ht+1)m.push('suite sous écran '+Math.round(rb.bottom));if(!d.body.classList.contains('v354')||!d.querySelector('.v353.im'))m.push('sans illustration');
   if(m.length){pb++;lig.push(mat+'/'+type+'/'+etat+' : '+m.join(' ; '))}}
  say(w+'x'+ht+' '+cl+' : '+(lig.length?'\n   '+lig.join('\n   '):'rien à signaler'))};
 await Promise.all(F.map(un));z.replaceChildren();localStorage.clear();say('BILAN '+n+' écrans, '+pb+' remarques');document.title='PRET'}

/* fluidité sur un téléphone simulé lent : on occupe le processeur 'charge' ms à chaque image, pendant la réaction */
async function perf(){const L=[];const say=t=>{L.push(t);o.textContent=L.join('\n')};const ch=(Q.get('perf')||'0,8,14').split(',').map(Number);
 for(const app of [Q.get('app')||'apres']){const f=await phone(app,'CE1','',360,640),W=f.contentWindow;
  for(const mat of ['maths','francais','eveil'])for(const c of ch){await quizZ(app,'CE1',mat,'q',360,640,'qcm','court',f);await wait(500);let t0=performance.now();for(let i=0;i<12;i++)W.__render();const rd=(performance.now()-t0)/12;await wait(400);
   const q=f._q,b=[...D(f).querySelectorAll('.choice')].find(b=>W.__isRight(q,b.textContent));const T0=[];let on=true,last=0;const tick=t=>{if(!on)return;if(last)T0.push(t-last);last=t;const e=performance.now()+c;while(performance.now()<e);W.requestAnimationFrame(tick)};b.click();W.requestAnimationFrame(tick);await wait(1900);on=false;
   const s=T0.slice().sort((a,b)=>a-b),fps=1000*T0.length/T0.reduce((a,b)=>a+b,0);say(`${app} ${mat} charge ${c} ms : ${fps.toFixed(0)} images/s, pire image ${s[s.length-1].toFixed(0)} ms, 95 % sous ${s[Math.floor(s.length*.95)].toFixed(0)} ms ; dessin d'une question ${rd.toFixed(1)} ms ; éléments ${D(f).querySelectorAll('#view *').length}`)}f.remove()}
 localStorage.clear();say('BILAN');document.title='PRET'}
/* écrans étroits : débordement à droite, et réponses visibles sans défiler */
function fauxTts(W){const L=W.__voix=W.__voix||[];const t0=W.performance.now();W.__S.tts={web:true,voices:()=>[{name:'Google français'},{name:'Microsoft Julie'}],getVoice:()=>'Google français',setVoice(){},stop:async()=>{L.push([Math.round(W.performance.now()),'lecture stop'])},speak:async x=>{L.push([Math.round(W.performance.now()),'lit : '+[].concat(x).join(' ').slice(0,46)])}}}
async function larges(){const out=[];const say=t=>{out.push(t);o.textContent=out.join('\n')};
 const W=(Q.get('ws')||'312,320,330,338,345,360,375,390,412').split(',').map(Number),ht=+(Q.get('h')||638);let n=0;
 for(const app of (Q.get('app')||'avant,apres').split(','))for(const cl of (Q.get('cl')||'CM2').split(',')){const f=await phone(app,cl,'',360,ht),w=f.contentWindow;fauxTts(w);
  for(const conf of (Q.get('cf')||'0,1').split(','))for(const gros of (Q.get('g')||'100,125').split(',')){const de=D(f).documentElement;if(conf==='1')de.dataset.comfort='1';else delete de.dataset.comfort;de.style.fontSize=gros==='100'?'':gros+'%';
   const R={};for(const mat of (Q.get('m')||'jour,francais,maths,eveil,edhc').split(',')){w.__S.quiz=null;w.__S.result=null;w.__S.v349p='';w.__render();await wait(60);D(f).querySelector('#tabs button').click();await wait(80);
    if(mat==='jour')D(f).querySelector('.v349-grand').click();else{await clic(f,/^Quiz par matière/);await clic(f,NOM[mat])}await wait(120);const qs=w.__S.quiz.qs;
    for(let i=0;i<qs.length;i++){const z0=w.__S.quiz;z0.i=i;z0.res=[];z0.tries=0;z0.elim=[];z0.locked=false;w.__render();await wait(90);
     for(const l of W){f.style.width=l+'px';f.width=l;await wait(45);n++;const X=[...D(f).querySelectorAll('header.top,header.top *,#view *')].filter(e=>!e.closest('svg')&&!e.closest('.v354-fond,.v353')&&e.getClientRects().length),mx=X.reduce((m,e)=>{const x=e.getBoundingClientRect().right;return x>m[0]?[x,e]:m},[0,null]),dep=Math.max(de.scrollWidth-de.clientWidth,Math.ceil(mx[0]-de.clientWidth-.5)),k=conf+'/'+gros+' '+l;const r=R[k]=R[k]||{n:0,d:0,q:'',c:0,ch:0,b:[]};r.n++;
      if(dep>0){r.d++;const b=mx[1];r.q=mat+i+' +'+dep+' '+(b?b.tagName+'.'+b.className:'')}
      const C=[...D(f).querySelectorAll('.choices .choice')].pop();if(C&&!D(f).querySelector('.qtext figure,.qtext svg,.hgpic')){r.ch++;const bas=C.getBoundingClientRect().bottom+w.scrollY;r.b.push(Math.round(bas));if(bas<=ht)r.c++}}}}
   for(const k in R){const r=R[k];say(`${app} ${cl} confort/taille/largeur ${k} : ${r.n} écrans, débordent ${r.d} ${r.q} ; dernière réponse visible ${r.c}/${r.ch} (bas max ${Math.max(0,...r.b)})`)}}
  f.remove()}
 say('BILAN '+n);document.title='PRET'}
async function duel(){const w=+(Q.get('w')||315),ht=+(Q.get('h')||600),et=(Q.get('duel')||'q').split(',');z.style.cssText+=';display:flex;gap:14px';
 for(const app of (Q.get('app')||'hier,apres').split(','))for(const e of et){window.__lv=[Q.get('lieu')||'basilique'];const f=await phone(app,Q.get('cl')||'CM2','',w,ht),W=f.contentWindow;fauxTts(W);W.eval&&0;
  const AN=W.AudioBufferSourceNode&&W.AudioBufferSourceNode.prototype;if(AN&&Q.get('son')){const s0=AN.start,p0=AN.stop;AN.start=function(...a){W.__voix.push([Math.round(W.performance.now()),'VOIX ZEZE '+a.map(x=>(+x).toFixed(2))]);return s0.apply(this,a)};AN.stop=function(...a){W.__voix.push([Math.round(W.performance.now()),'voix stop']);return p0.apply(this,a)};D(f).addEventListener('click',ev=>W.__voix.push([Math.round(W.performance.now()),'CLIC '+T(ev.target.closest('button,label')||ev.target).slice(0,30)]),true);setInterval(()=>{o.textContent=W.__voix.map(x=>x.join(' ')).join('\n')},200)}
  if(Q.get('zoom'))Object.defineProperty(W,'visualViewport',{configurable:true,value:{width:+Q.get('zoom'),scale:1.054,addEventListener(){}}});
  D(f).querySelector('.v349-grand').click();await wait(150);const q=W.__S.quiz;q.qs[0]=Object.assign({},q.qs.find(x=>x.type==='qcm'&&x.m==='fr')||q.qs[0],{type:'qcm',p:'Dans « Il a une faim de loup », l’expression veut dire :',a:'il a très faim',ch:['il a très faim','il a vu un loup','il n’a pas faim'],pic:'',e:'Sens figuré : une faim très grande.'});q.i=0;W.__render();W.scrollTo(0,0);await wait(500);
  if(e==='juste')[...D(f).querySelectorAll('.choice')].find(b=>/très faim/.test(b.textContent)).click();if(e==='faux')for(const r of [/vu un loup/,/pas faim/]){const b=[...D(f).querySelectorAll('.choice')].find(b=>r.test(b.textContent)&&!b.disabled);if(b)b.click();await wait(120)}
  await wait(900);if(Q.get('rect')){await wait(3500);const c=D(f).querySelector('.fb .v353 canvas');const r=c?c.getBoundingClientRect():{};o.textContent+=JSON.stringify([r.x,r.y,r.width,r.height])+'\n'}if(Q.get('zoom'))o.textContent+=app+' droite max '+Math.max(...[...D(f).querySelectorAll('header.top,header.top *,#view *')].filter(e=>!e.closest('svg')&&e.getClientRects().length).map(e=>e.getBoundingClientRect().right)).toFixed(1)+' / visible '+Q.get('zoom')+'\n'}
 document.title='PRET'}
async function habits(){z.style.cssText+=';display:block';const f=await phone('apres','CM2','',1400,760),W=f.contentWindow,d=D(f);d.body.replaceChildren();d.body.style.cssText='display:flex;flex-wrap:wrap;gap:10px;background:#cfe6f2;padding:10px';
 for(const k of (Q.get('habits')==='1'?'0,4,7,12,18,24,28,43':Q.get('habits')).split(',').map(Number)){const s=d.createElement('span');s.className='v353 im';s.style.cssText='height:280px;--zh:280px;margin-top:60px';const [a,b]=W.__hab(W.__ent(W.__da.tetes[k]));s.innerHTML='<span class="v354-p">'+a+'<canvas width=290 height=402></canvas>'+b+'</span>';d.body.append(s);const im=new Image();im.src='../images_quiz/zeze_danse.webp';im.onerror=()=>{im.src='/images_quiz/zeze_danse.webp'};im.onload=()=>s.querySelector('canvas').getContext('2d').drawImage(im,k%8*290,(k/8|0)*402,290,402,0,0,290,402)}
 await wait(1200);document.title='PRET'}
(Q.get('habits')?habits():Q.get('duel')?duel():Q.get('larg')?larges():Q.get('perf')?perf():Q.get('bande')?bande():Q.get('z')?montreZ():Q.get('film')?film():Q.get('vz')?verifZ():Q.get('p')?montre():verif()).catch(e=>{o.textContent+='\nERR '+e.message;document.title='ERR'});
