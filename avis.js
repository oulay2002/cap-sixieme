/* Cap Sixième · formulaire d'avis des testeurs. Aucun nom ni téléphone. Envoi direct dans la table cap6_avis (insertion seule). */
(function(){
 var f=document.getElementById('avis'),go=document.getElementById('go'),msg=document.getElementById('msg');
 function show(t,ok){msg.textContent=t;msg.className='msg '+(ok?'ok':'ko')}
 function val(n){var x=f.querySelector('input[name="'+n+'"]:checked');return x?x.value:''}
 f.addEventListener('submit',function(e){e.preventDefault();
  if(f.site&&f.site.value){show('Merci pour votre avis !',true);return}
  var d={ecole:val('ecole'),classe:val('classe'),envie:val('envie'),bloque:f.bloque.value.trim().slice(0,600)||null,commentaire:f.commentaire.value.trim().slice(0,600)||null,app_version:'avis-v1'};
  if(!d.ecole||!d.classe||!d.envie){show('Merci de répondre aux questions 1, 2 et 3.',false);return}
  go.disabled=true;go.textContent='Envoi…';
  fetch('./api/cloud-config',{cache:'no-store'}).then(function(r){return r.json()}).then(function(c){
   if(!c||!c.enabled)throw new Error('cfg');
   return fetch(c.url+'/rest/v1/cap6_avis',{method:'POST',headers:{'apikey':c.anonKey,'Authorization':'Bearer '+c.anonKey,'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify(d)});
  }).then(function(r){if(!r.ok)throw new Error('http '+r.status);
   f.reset();go.disabled=false;go.textContent='Envoyer mon avis';show('Merci ! Votre avis a bien été envoyé. Si vous avez un autre enfant testeur, vous pouvez remplir le formulaire une seconde fois.',true);msg.scrollIntoView({block:'center'});
  }).catch(function(){go.disabled=false;go.textContent='Envoyer mon avis';show('L’envoi n’a pas marché. Vérifiez votre connexion Internet, puis réessayez.',false)});
 });
})();
