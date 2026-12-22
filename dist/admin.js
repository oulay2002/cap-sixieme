/* Cap Sixième · page administrateur (lecture seule). Les chiffres viennent de la fonction cap6_stats_admin,
   qui vérifie côté serveur que le compte connecté est inscrit comme administrateur. La session reste dans
   cet onglet seulement (sessionStorage). */
(function(){
 var $=function(id){return document.getElementById(id)};
 var cfg=null,KEY='cap6admin:sess';
 function show(t,cls){var m=$('msg');m.textContent=t||'';m.className='msg'+(t?' '+(cls||'ko'):'')}
 function getCfg(){if(cfg)return Promise.resolve(cfg);return fetch('./api/cloud-config',{cache:'no-store'}).then(function(r){return r.json()}).then(function(c){if(!c||!c.enabled)throw new Error('cfg');cfg=c;return c})}
 function req(path,body,token){return getCfg().then(function(c){var h={'apikey':c.anonKey,'Content-Type':'application/json'};if(token)h['Authorization']='Bearer '+token;
  return fetch(c.url+path,{method:'POST',headers:h,body:JSON.stringify(body||{})}).then(function(r){return r.text().then(function(t){var d=null;try{d=t?JSON.parse(t):null}catch(e){}if(!r.ok){var err=new Error((d&&(d.error_description||d.msg||d.message))||('HTTP '+r.status));err.status=r.status;err.code=d&&d.code;throw err}return d})})})}
 function sess(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){return null}}
 function setSess(s){try{if(s)sessionStorage.setItem(KEY,JSON.stringify(s));else sessionStorage.removeItem(KEY)}catch(e){}}
 function nf(n){return Number(n||0).toLocaleString('fr-FR')}
 function frDate(d){if(!d)return '';var p=String(d).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:d}
 function render(s){$('kTotal').textContent=nf(s.total);$('k7').textContent=nf(s.actifs_7j);$('kJour').textContent=nf(s.aujourdhui);
  var tb=$('lignes');tb.textContent='';(s.par_classe||[]).forEach(function(c){var tr=document.createElement('tr');[c.classe,nf(c.total),nf(c.actifs_7j)].forEach(function(v){var td=document.createElement('td');td.textContent=v;tr.appendChild(td)});tb.appendChild(tr)});
  $('depuis').textContent=s.depuis?('Comptage depuis le '+frDate(s.depuis)+'. Chiffres du '+frDate(s.jour)+'.'):'Aucun élève compté pour l’instant : le comptage commence quand la nouvelle version de l’appli est ouverte.';
  $('connexion').hidden=true;$('stats').hidden=false}
 function charger(){var s=sess();if(!s){$('connexion').hidden=false;$('stats').hidden=true;return}
  show('Chargement…','info');
  return req('/rest/v1/rpc/cap6_stats_admin',{},s.access_token).then(function(d){show('');render(d||{})}).catch(function(e){
   if(e.status===401||e.code==='PGRST301'||e.code==='PGRST303'){setSess(null);$('connexion').hidden=false;$('stats').hidden=true;show('Session terminée. Reconnectez-vous.');return}
   if(e.code==='42501'||e.status===403){setSess(null);$('connexion').hidden=false;$('stats').hidden=true;show('Ce compte n’est pas administrateur de Cap Sixième.');return}
   show('Les chiffres n’ont pas pu être chargés. Vérifiez la connexion Internet, puis réessayez.')})}
 $('f').addEventListener('submit',function(e){e.preventDefault();var go=$('go');go.disabled=true;show('');
  req('/auth/v1/token?grant_type=password',{email:$('email').value.trim(),password:$('mdp').value}).then(function(d){if(!d||!d.access_token)throw new Error('session');setSess({access_token:d.access_token});$('mdp').value='';go.disabled=false;return charger()})
  .catch(function(){go.disabled=false;show('Connexion refusée. Vérifiez l’e-mail et le mot de passe.')})});
 $('maj').addEventListener('click',function(){charger()});
 $('sortir').addEventListener('click',function(){var s=sess();setSess(null);$('stats').hidden=true;$('connexion').hidden=false;show('');if(s)req('/auth/v1/logout',{},s.access_token).catch(function(){})});
 charger();
})();
