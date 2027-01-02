/* Cap Sixième — Service Worker (mode 100 % hors-ligne) */
const CACHE_NAME = 'cap6-offline-v491';
/* Caches STABLES séparés : images (quasi permanentes) et audio (versionné indépendamment)
   pour éviter de retélécharger ~250 images lors d'une mise à jour vocale. */
const STATIC_IMG_CACHE = 'cap6-img-v1';
const STATIC_AUDIO_CACHE = 'cap6-audio-v16';
const VOICE_CACHE = 'cap6-voix-v1';
const isAudioUrl = (u) => /\/audio\/|\.mp3$/i.test(String(u || ''));
const isObsoleteCineFallback = (u) => /\/audio\/cine\//i.test(String(u || ''));
/* v350 · même nom que CINE_VIDEO_CACHE dans la page ; jamais supprimé à l’activation (les films gardés survivent aux mises à jour) */
const VIDEO_CACHE = 'cap6-video-v1';
let _vidKey = '', _vidBuf = null; /* v348 : dernière vidéo lue gardée en mémoire (pas de relecture à chaque saut) */
/* réponse partielle (206) découpée dans un son ou une vidéo gardés */
async function rangeFrom(hit, range, type, buf) {
  buf = buf || await hit.arrayBuffer();
  const total = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range || '') || [];
  let start = m[1] ? +m[1] : 0, end = m[2] ? +m[2] : total - 1;
  if (!m[1] && m[2]) { start = Math.max(0, total - +m[2]); end = total - 1; }
  end = Math.min(end, total - 1);
  if (start > end || start >= total) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
  return new Response(buf.slice(start, end + 1), { status: 206, headers: { 'Content-Type': type, 'Content-Range': 'bytes ' + start + '-' + end + '/' + total, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
async function serveSavedVideo(req, url) {
  const c = await caches.open(VIDEO_CACHE);
  const hit = await c.match(url.origin + url.pathname);
  if (!hit) return null;
  const range = req.headers.get('range');
  if (!range) return hit;
  const key = url.origin + url.pathname;
  const buf = (_vidKey === key && _vidBuf) ? _vidBuf : await hit.arrayBuffer();
  _vidKey = key; _vidBuf = buf;
  const total = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? +m[1] : 0, end = m[2] ? +m[2] : total - 1;
  if (!m[1] && m[2]) { start = Math.max(0, total - +m[2]); end = total - 1; }
  end = Math.min(end, total - 1);
  if (start > end) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + total } });
  return new Response(buf.slice(start, end + 1), { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes ' + start + '-' + end + '/' + total, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}

const CORE_ASSETS = [
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./thumb.png"
];
/* critique 53 C7 · pages annexes lisibles hors ligne (gardées à l’installation et à chaque visite) ; les autres pages .html affichent SIDE_OFFLINE */
const SIDE_HTML = ["./privacy.html", "./a-propos.html"];
const SIDE_PAGES = /\/(?:privacy|a-propos|programme-c[em][12])\.html$/;
/* v470 · adresses courtes de vercel.json : sans « .html », elles ouvraient l'accueil gardé au lieu du formulaire d'avis ou de l'administration */
const SIDE_COURT = /\/(?:avis|admin)\/?$/;
const SIDE_OFFLINE = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Hors ligne · Cap Sixième</title><div style="font:17px/1.5 sans-serif;padding:28px;text-align:center;max-width:440px;margin:0 auto"><h2>Hors ligne</h2><p>Cette page a besoin d’Internet. Reconnecte-toi, puis réessaie.</p><p>Cap Sixième, lui, marche sans Internet : tes progrès sont bien gardés.</p><p><a href="./" style="display:inline-block;padding:12px 18px;border-radius:12px;background:#0B5D3B;color:#fff;text-decoration:none">Revenir à Cap Sixième</a></p></div></html>';
const OPTIONAL_HTML = ["./", "./index.html", "./app.js?v=491", "./boot.js?v=491"];
const IMAGE_ASSETS = [
  "./audio/dict/F10_0.mp3",
  "./audio/dict/F10_1.mp3",
  "./audio/dict/F11_0.mp3",
  "./audio/dict/F11_1.mp3",
  "./audio/dict/F12_0.mp3",
  "./audio/dict/F12_1.mp3",
  "./audio/dict/F13_0.mp3",
  "./audio/dict/F13_1.mp3",
  "./audio/dict/F14_0.mp3",
  "./audio/dict/F14_1.mp3",
  "./audio/dict/F15_0.mp3",
  "./audio/dict/F15_1.mp3",
  "./audio/dict/F16_0.mp3",
  "./audio/dict/F16_1.mp3",
  "./audio/dict/F17_0.mp3",
  "./audio/dict/F17_1.mp3",
  "./audio/dict/F18_0.mp3",
  "./audio/dict/F18_1.mp3",
  "./audio/dict/F1_0.mp3",
  "./audio/dict/F1_1.mp3",
  "./audio/dict/F2_0.mp3",
  "./audio/dict/F2_1.mp3",
  "./audio/dict/F3_0.mp3",
  "./audio/dict/F3_1.mp3",
  "./audio/dict/F4_0.mp3",
  "./audio/dict/F4_1.mp3",
  "./audio/dict/F5_0.mp3",
  "./audio/dict/F5_1.mp3",
  "./audio/dict/F6_0.mp3",
  "./audio/dict/F6_1.mp3",
  "./audio/dict/F7_0.mp3",
  "./audio/dict/F7_1.mp3",
  "./audio/dict/F8_0.mp3",
  "./audio/dict/F8_1.mp3",
  "./audio/dict/F9_0.mp3",
  "./audio/dict/F9_1.mp3",
  "./fonts/atkinson-400-latin-ext.woff2",
  "./fonts/atkinson-400-latin.woff2",
  "./fonts/atkinson-700-latin-ext.woff2",
  "./fonts/atkinson-700-latin.woff2",
  "./fonts/baloo2-var-latin-ext.woff2",
  "./fonts/baloo2-var-latin.woff2",
  "./croquis/agouti.jpg",
  "./croquis/algues.jpg",
  "./croquis/atlantique.jpg",
  "./croquis/carte_ci.jpg",
  "./croquis/chaine_lagune.jpg",
  "./croquis/chaine_savane.jpg",
  "./croquis/chenille.jpg",
  "./croquis/corps_circulation.jpg",
  "./croquis/corps_dent.jpg",
  "./croquis/corps_oeil.jpg",
  "./croquis/cycle_eau.jpg",
  "./croquis/digestif.jpg",
  "./croquis/fcfa/bill_1000.jpg",
  "./croquis/fcfa/bill_2000.jpg",
  "./croquis/fcfa/bill_500.jpg",
  "./croquis/fcfa/bill_5000.jpg",
  "./croquis/fcfa/coin_500.svg",
  "./croquis/fcfa/coin_100.jpg",
  "./croquis/fcfa/coin_200.jpg",
  "./croquis/fcfa/coin_25.jpg",
  "./croquis/fcfa/coin_50.jpg",
  "./croquis/feuilles.jpg",
  "./croquis/fleur_coupe.jpg",
  "./croquis/grospoisson.jpg",
  "./croquis/herbe.jpg",
  "./croquis/jeux/marche_adjame.jpg",
  "./croquis/jeux/mot_mystere.jpg",
  "./croquis/jeux/zeze_dash.jpg",
  "./croquis/mais.jpg",
  "./croquis/oiseau.jpg",
  "./croquis/panthere.jpg",
  "./croquis/petitpoisson.jpg",
  "./croquis/plante_structure.jpg",
  "./croquis/pyramide_alim.jpg",
  "./croquis/rat.jpg",
  "./croquis/respiratoire.jpg",
  "./croquis/serpent.jpg",
  "./images_ap/ap_damier.jpg",
  "./images_conj/c_chanter.jpg",
  "./images_conj/c_danser.jpg",
  "./images_conv/cv_horloge.jpg",
  "./images_conv/cv_metre.jpg",
  "./images_edhc/e_casque.jpg",
  "./images_edhc/e_communaute.jpg",
  "./images_edhc/e_croix_logo.jpg",
  "./images_edhc/e_croix_vol.jpg",
  "./images_edhc/e_feu.jpg",
  "./images_edhc/e_forgeron.jpg",
  "./images_edhc/e_hopital.jpg",
  "./images_edhc/e_menuisier.jpg",
  "./images_edhc/e_ordures.jpg",
  "./images_edhc/e_passage.jpg",
  "./images_edhc/e_pesticide.jpg",
  "./images_edhc/e_tailleur.jpg",
  "./images_edhc/e_toxique.jpg",
  "./images_edhc/e_urne.jpg",
  "./images_fd/fd_orange.jpg",
  "./images_fr/f_biblio.jpg",
  "./images_fr/f_classe.jpg",
  "./images_fr/f_foot.jpg",
  "./images_fr/f_man.jpg",
  "./images_fr/f_phone.jpg",
  "./images_fr/f_puits.jpg",
  "./images_geo/g_cylindre.jpg",
  "./images_geo/g_instruments.jpg",
  "./images_geo/g_pyramide.jpg",
  "./images_hg/g_abidjan.jpg",
  "./images_hg/g_anacarde.jpg",
  "./images_hg/g_barrage.jpg",
  "./images_hg/g_betail.jpg",
  "./images_hg/g_bois.jpg",
  "./images_hg/g_cacao.jpg",
  "./images_hg/g_coton.jpg",
  "./images_hg/g_foret.jpg",
  "./images_hg/g_hevea.jpg",
  "./images_hg/g_igname.jpg",
  "./images_hg/g_industrie.jpg",
  "./images_hg/g_marche.jpg",
  "./images_hg/g_peche.jpg",
  "./images_hg/g_population.jpg",
  "./images_hg/g_port.jpg",
  "./images_hg/g_savane.jpg",
  "./images_hg/g_yamoussoukro.jpg",
  "./images_hg/h_assemblee.jpg",
  "./images_hg/h_assinie.jpg",
  "./images_hg/h_bassam.jpg",
  "./images_hg/h_binger.jpg",
  "./images_hg/h_bingerville.jpg",
  "./images_hg/h_chemin_fer.jpg",
  "./images_hg/h_houphouet.jpg",
  "./images_hg/h_marche_femmes.jpg",
  "./images_hg/h_samory.jpg",
  "./images_hg/h_traite.jpg",
  "./images_hg/h_vridi.jpg",
  "./images_maths/m_bissap.jpg",
  "./images_maths/m_gateaux.jpg",
  "./images_maths/m_macon.jpg",
  "./images_maths/m_miel.jpg",
  "./images_maths/m_pieces.jpg",
  "./images_maths/m_riz.jpg",
  "./images_maths/m_volailles.jpg",
  "./images_sci/s_ampoule.jpg",
  "./images_sci/s_attieke.jpg",
  "./images_sci/s_balance.jpg",
  "./images_sci/s_cerveau.jpg",
  "./images_sci/s_champignons.jpg",
  "./images_sci/s_coeur.jpg",
  "./images_sci/s_compteur.jpg",
  "./images_sci/s_dents.jpg",
  "./images_sci/s_don_sang.jpg",
  "./images_sci/s_elephant.jpg",
  "./images_sci/s_globules.jpg",
  "./images_sci/s_interrupteur.jpg",
  "./images_sci/s_moustiquaire.jpg",
  "./images_sci/s_moustique.jpg",
  "./images_sci/s_oeil.jpg",
  "./images_sci/s_papaye.jpg",
  "./images_sci/s_pile.jpg",
  "./images_sci/s_pylone.jpg",
  "./images_sci/s_roberval.jpg",
  "./images_sci/s_vaccin.jpg",
  "./images_voc/v_girafe.jpg",
  "./images_voc/v_ver.jpg",
  "./images_voc/v_verre.jpg",
  "./worlds/plage.jpg",
  "./worlds/savane.jpg",
  "./worlds/foret.jpg",
  "./worlds/drapeau.jpg",
  "./worlds/etoiles.jpg",
  "./worlds/galaxie.jpg",
  "./worlds/maison_zeze.jpg",
  "./audio/zeze/hug_0.mp3",
  "./audio/zeze/hug_1.mp3",
  "./audio/zeze/hug_2.mp3",
  "./audio/zeze/hug_3.mp3",
  "./audio/zeze/hug_4.mp3",
  "./audio/zeze/hug_3_f.mp3",
  "./audio/zeze/hug_4_f.mp3",
  "./audio/zeze/hug_done.mp3",
  "./audio/recit/baobab.mp3",
  "./audio/lect_ce/0.mp3",
  "./audio/lect_ce/1.mp3",
  "./audio/lect_ce/2.mp3",
  "./audio/lect_ce/3.mp3",
  "./audio/lect_ce/4.mp3",
  "./audio/lect_ce/5.mp3",
  "./audio/lect_ce/6.mp3",
  "./audio/lect_ce/7.mp3",
  "./audio/lect_cm2/0.mp3",
  "./audio/lect_cm2/1.mp3",
  "./audio/lect_cm2/2.mp3",
  "./audio/lect_cm2/3.mp3",
  "./audio/lect_cm2/4.mp3",
  "./audio/lect_cm2/5.mp3",
  "./audio/lect_cm2/6.mp3",
  "./audio/lect_cm2/7.mp3",
  "./audio/lect_cm2/8.mp3",
  "./audio/lect_cm2/9.mp3",
  "./audio/lect_cm2/10.mp3",
  "./audio/lect_cm2/11.mp3",
  "./audio/lect_cm2/12.mp3",
  "./audio/lect_cm2/13.mp3",
  "./audio/lect_cm2/14.mp3",
  "./audio/lect_cm2/15.mp3",
  "./audio/lect_cm2/16.mp3",
  "./audio/lect_cm2/17.mp3",
  "./audio/recit/coq.mp3",
  "./audio/recit/manguiers.mp3",
  "./audio/recit/saisons.mp3",
  "./audio/recit/rentree.mp3",
  "./audio/recit/lagune.mp3",
  "./audio/recit/corbeau.mp3",
  "./audio/recit/cigale.mp3",
  "./audio/dictee_jeu/CE1_0.mp3",
  "./audio/dictee_jeu/CE1_1.mp3",
  "./audio/dictee_jeu/CE1_2.mp3",
  "./audio/dictee_jeu/CE1_3.mp3",
  "./audio/dictee_jeu/CE1_4.mp3",
  "./audio/dictee_jeu/CE1_5.mp3",
  "./audio/dictee_jeu/CE1_6.mp3",
  "./audio/dictee_jeu/CE1_7.mp3",
  "./audio/dictee_jeu/CE1_8.mp3",
  "./audio/dictee_jeu/CE2_0.mp3",
  "./audio/dictee_jeu/CE2_1.mp3",
  "./audio/dictee_jeu/CE2_2.mp3",
  "./audio/dictee_jeu/CE2_3.mp3",
  "./audio/dictee_jeu/CE2_4.mp3",
  "./audio/dictee_jeu/CE2_5.mp3",
  "./audio/dictee_jeu/CE2_6.mp3",
  "./audio/dictee_jeu/CE2_7.mp3",
  "./audio/dictee_jeu/CM1_0.mp3",
  "./audio/dictee_jeu/CM1_1.mp3",
  "./audio/dictee_jeu/CM1_2.mp3",
  "./audio/dictee_jeu/CM1_3.mp3",
  "./audio/dictee_jeu/CM1_4.mp3",
  "./audio/dictee_jeu/CM1_5.mp3",
  "./audio/dictee_jeu/CM1_6.mp3",
  "./audio/dictee_jeu/CM1_7.mp3",
  "./audio/dictee_jeu/CM2_0.mp3",
  "./audio/dictee_jeu/CM2_1.mp3",
  "./audio/dictee_jeu/CM2_2.mp3",
  "./audio/dictee_jeu/CM2_3.mp3",
  "./audio/dictee_jeu/CM2_4.mp3",
  "./audio/dictee_jeu/CM2_5.mp3",
  "./audio/dictee_jeu/CM2_6.mp3",
  "./audio/dictee_jeu/CM2_7.mp3",
  "./audio/zeze/coach_start.mp3",
  "./audio/zeze/coach_streak.mp3",
  "./audio/zeze/coach_ok.mp3",
  "./audio/zeze/coach_retry.mp3",
  "./images_accueil/autres.webp",
  "./images_accueil/matin1.webp",
  "./images_accueil/quiz.webp",
  "./images_marche/banane.webp",
  "./images_marche/bonbon.webp",
  "./images_marche/comptoir.webp",
  "./images_marche/portique.webp",
  "./images_marche/panier.webp",
  "./images_marche/panier_vide.webp",
  "./images_marche/papaye.webp",
  "./images_marche/canari.webp",
  "./images_marche/jus.webp",
  "./images_marche/livre.webp",
  "./images_marche/mangue.webp",
  "./images_marche/manioc.webp",
  "./images_marche/gbofloto.webp",
  "./images_marche/plantain.webp",
  "./images_marche/poisson.webp",
  "./images_quiz/zeze_repos.webp",
  "./images_quiz/zeze_bras.webp",
  "./images_cine/ep01_maths.jpg",
  "./images_cine/ep02_eveil.jpg",
  "./images_cine/ep03_francais.jpg",
  "./images_cine/ep04_edhc.jpg",
  "./images_cine/ep05_maths_ops.jpg",
  "./images_cine/ep06_eveil_ci.jpg",
  "./images_cine/ep07_fr_temps.jpg",
  "./images_cine/ep09_eveil_digestion.jpg",
  "./images_cine/ep10_eveil_respiration.jpg",
  "./images_cine/ep08_edhc_droits.jpg",
  "./images_cine/ep11_eveil_circulation.jpg",
  "./images_cine/ep12_fr_accords.jpg",
  "./images_cine/ep13_maths_perim_aires.jpg",
  "./images_cine/ep14_maths_conversions.jpg",
  "./images_cine/ep15_fr_conjugaison.jpg",
  "./images_cine/ep16_hist_independance.jpg",
  "./images_cine/ep17_geo_economie_ci.jpg",
  "./images_cine/ep18_edhc_impots_instit.jpg"
];

/* v351 · C6 : images de l'accueil gardées dès l'installation (tuiles + scène du matin, environ 430 Ko), pour que
   « Quiz par matière » et « Autres activités » s'affichent hors ligne dès le premier jour. Liste à part : le pack
   IMAGE_ASSETS (« Garder les images », plafonné à 19 Mo par npm test #21) ne change pas. Les scènes matin2-4, recre
   et soir se gardent à la première visite (sinon la page reprend matin1). */
const HOME_IMG = [
  "./images_cadeau/cadeau_couvercle.webp",
  "./images_cadeau/cadeau_ouvert.webp",
  "./images_marche/jus_un.webp",
  "./images_marche/livre_un.webp",
  "./images_marche/manioc_un.webp",
  "./images_marche/banane_un.webp",
  "./images_marche/mangue_un.webp",
  "./images_marche/bonbon_un.webp",
  "./images_marche/gbofloto_un.webp",
  "./images_accueil/ateliers.webp",
  "./images_accueil/autres.webp",
  "./images_accueil/aventure.webp",
  "./images_accueil/cepe.webp",
  "./images_accueil/cine.webp",
  "./images_accueil/dictee.webp",
  "./images_accueil/ecrire.webp",
  "./images_accueil/edhc.webp",
  "./images_accueil/eveil.webp",
  "./images_accueil/francais.webp",
  "./images_accueil/maths.webp",
  "./images_accueil/matin1.webp",
  "./images_accueil/melange.webp",
  "./images_accueil/quiz.webp",
  "./images_accueil/jeux.webp",
  /* critique 51 C1 · le Grand voyage (carte, masque, nuages, monuments) et le Marché de Zézé (clients, décor) : gardés dès
     l'installation (environ 0,6 Mo) et comptés dans « Marche sans Internet ». Hors du pack IMAGE_ASSETS, déjà à 19 Mo. */
  "./images_voyage/carte.webp",
  "./images_voyage/masque.webp",
  "./images_voyage/nuage1.webp",
  "./images_voyage/nuage2.webp",
  "./images_voyage/basilique.webp",
  "./images_voyage/kong.webp",
  "./images_voyage/port.webp",
  "./images_voyage/couverture2.webp",
  "./images_ananas/horizon.webp",
  "./images_ananas/terre.webp",
  "./images_ananas/vert.webp",
  "./images_ananas/mur.webp",
  "./images_ananas/feuilles.webp",
  "./images_ananas/ananas.webp",
  "./images_ananas/couverture.webp",
  "./images_ananas/brume.webp",
  "./images_ananas/volutes.webp",
  "./images_awale/plateau.webp",
  "./images_awale/graine.webp",
  "./images_awale/couverture.webp",
  "./images_enquete/cour.webp",
  "./images_enquete/couverture.webp",
  "./images_enquete/chevre.webp",
  "./images_enquete/chien.webp",
  "./images_enquete/chat.webp",
  "./images_enquete/singe.webp",
  "./images_enquete/coq.webp",
  "./images_enquete/canard.webp",
  "./images_enquete/tortue.webp",
  "./images_enquete/margouillat.webp",
  "./images_enquete/livre.webp",
  "./images_pont/decor.webp",
  "./images_pont/planche.webp",
  "./images_pont/zeze.webp",
  "./images_pont/couverture.webp",
  "./images_gbaka/rue.webp",
  "./images_gbaka/caisse.webp",
  "./images_gbaka/porte.webp",
  "./images_gbaka/roue.webp",
  "./images_gbaka/couverture.webp",
  "./images_gbaka/cuisiniere.webp",
  "./images_gbaka/cuisiniere2.webp",
  "./images_gbaka/ecolier.webp",
  "./images_gbaka/ecolier2.webp",
  "./images_gbaka/papi.webp",
  "./images_gbaka/papi2.webp",
  "./images_gbaka/maman.webp",
  "./images_gbaka/maman2.webp",
  "./images_train/locomotive.webp",
  "./images_train/wagon.webp",
  "./images_train/plateau.webp",
  "./images_train/savane.webp",
  "./images_train/herbes.webp",
  "./images_train/couverture.webp",
  "./images_paires/pagne.webp",
  "./images_paires/album.webp",
  "./images_croises/couverture.webp",
  "./images_oie/couverture.webp",
  "./images_oie/oie.webp",
  "./images_oie/village_entree.webp",
  "./images_conj/cour.webp",
  "./images_conj/ballon.webp",
  "./images_conj/but.webp",
  "./images_dictee/tableau.webp",
  "./images_dictee/mur.webp",
  "./images_dictee/mur_large.webp",
  "./images_dictee/bons_points.webp",
  "./images_marche/fond.webp",
  "./images_marche/bananier_plantain.webp",
  "./images_marche/jarres.webp",
  "./images_marche/poules.webp",
  "./images_marche/client_cuisiniere.webp",
  "./images_marche/client_ecolier.webp",
  "./images_marche/client_maman.webp",
  "./images_marche/client_papi.webp",
  "./images_marche/client_cuisiniere_1000.webp",
  "./images_marche/client_cuisiniere_2000.webp",
  "./images_marche/client_cuisiniere_5000.webp",
  "./images_marche/client_cuisiniere_tient.webp",
  "./images_marche/client_ecolier_1000.webp",
  "./images_marche/client_ecolier_2000.webp",
  "./images_marche/client_ecolier_5000.webp",
  "./images_marche/client_ecolier_tient.webp",
  "./images_marche/client_maman_1000.webp",
  "./images_marche/client_maman_2000.webp",
  "./images_marche/client_maman_5000.webp",
  "./images_marche/client_maman_tient.webp",
  "./images_marche/client_papi_1000.webp",
  "./images_marche/client_papi_2000.webp",
  "./images_marche/client_papi_5000.webp",
  "./images_marche/client_papi_tient.webp",
  "./images_quiz/marche.webp",
  /* critique 52 C1 · décors de Zézé Dash (la course), du panier du bonus et du Jeu des paires : gardés dès l'installation (environ 0,8 Mo). Les obstacles et les vues de Zézé en course (0,8 Mo) se gardent à la première partie. */
  "./images_dash/couverture.webp", "./images_dash/banco_loin.webp", "./images_dash/sol_banco.webp", "./images_dash/sol_tai.webp", "./images_dash/ligne_arrivee.webp", "./images_dash/ligne_depart.webp", "./images_quiz/ecole.webp",
  "./images_quiz/cathedrale.webp",
  "./images_quiz/basilique.webp",
  "./images_quiz/kong.webp",
  "./images_quiz/nimba.webp",
  "./images_quiz/pont.webp",
  "./images_quiz/lianes.webp"
];
/* critique 57 C2 · images de deux jeux que toutes les classes n'ont pas (environ 1,2 et 0,5 Mo) : ni dans l'installation, ni dans le pack.
   La page les demande après l'activation, selon les classes des enfants du téléphone (message CACHE_JEUX). Ouvrir le jeu en ligne les garde aussi. */
const GESTES_IMG = [
  "./images_gestes/pecheur_avant.webp",
  "./images_gestes/pecheur_apres.webp",
  "./images_gestes/pecheur_bord.webp",
  "./images_gestes/igname_avant.webp",
  "./images_gestes/igname_apres.webp",
  "./images_gestes/barrage_avant.webp",
  "./images_gestes/barrage_apres.webp",
  "./images_gestes/volant.webp",
  "./images_gestes/coton_avant.webp",
  "./images_gestes/coton_apres.webp",
  "./images_gestes/cacao_avant.webp",
  "./images_gestes/cacao_apres.webp",
  "./images_gestes/couverture.webp",
  "./images_gestes/cafe_avant.webp",
  "./images_gestes/cafe_apres.webp"
];
const COFFRE_IMG = [
  "./images_coffre/coffre_ferme.webp",
  "./images_coffre/coffre_ouvert.webp",
  "./images_coffre/couverture.webp",
  "./images_coffre/voilier.webp",
  "./images_coffre/chapeau_plume.webp",
  "./images_coffre/fort.webp",
  "./images_coffre/parchemin.webp",
  "./images_coffre/chaine.webp",
  "./images_coffre/boussole.webp",
  "./images_coffre/casque.webp",
  "./images_coffre/tampon.webp",
  "./images_coffre/tambour.webp",
  "./images_coffre/locomotive.webp",
  "./images_coffre/chapeau_paille.webp",
  "./images_coffre/foulard.webp",
  "./images_coffre/cargo.webp",
  "./images_coffre/lanterne.webp",
  "./images_coffre/drapeau.webp",
  "./images_coffre/urne.webp",
  "./images_coffre/livre.webp",
  "./images_coffre/echarpe.webp"
];
/* les photos de leçon que le coffre montre dans sa vitrine : sans elles, 10 objets restaient vides hors ligne */
const COFFRE_PHOTOS = IMAGE_ASSETS.filter((u) => /\/images_hg\/(h_(assinie|bassam|binger|samory|bingerville|houphouet|assemblee)|g_(abidjan|yamoussoukro|population))\.jpg$/.test(u));
const JEUX_IMG = { gestes: GESTES_IMG, coffre: COFFRE_IMG.concat(COFFRE_PHOTOS) };
const jeuxUrls = (j) => (Array.isArray(j) ? j : []).flatMap((k) => (Object.prototype.hasOwnProperty.call(JEUX_IMG, k) ? JEUX_IMG[k] : []));
const JEUX_TOUT = new Set(GESTES_IMG.concat(COFFRE_IMG));
let _jeuxOk = new Set(); /* jeux demandés par la page : seules leurs images sont mises à jour (un téléphone de CE1 ne les retélécharge pas) */
/* v351 · C7 : une image corrigée garde son adresse ; son numéro ici change, et les téléphones remplacent leur ancienne copie.
   Quand on modifie une image déjà publiée : ajouter (ou augmenter) son numéro dans IMG_REV. */
const IMG_REV = {
  "./croquis/fcfa/coin_500.svg": 360,
  "./images_cine/ep01_maths.jpg": 350,
  "./images_cine/ep02_eveil.jpg": 350,
  "./images_cine/ep03_francais.jpg": 350,
  "./images_cine/ep04_edhc.jpg": 350,
  "./images_cine/ep05_maths_ops.jpg": 350,
  "./images_cine/ep06_eveil_ci.jpg": 350,
  "./images_cine/ep07_fr_temps.jpg": 350,
  "./images_cine/ep08_edhc_droits.jpg": 350,
  "./images_cine/ep09_eveil_digestion.jpg": 350,
  "./images_cine/ep10_eveil_respiration.jpg": 350,
  "./images_cine/ep11_eveil_circulation.jpg": 350,
  "./images_cine/ep12_fr_accords.jpg": 350,
  "./images_cine/ep13_maths_perim_aires.jpg": 350,
  "./images_cine/ep14_maths_conversions.jpg": 350,
  "./images_cine/ep15_fr_conjugaison.jpg": 350,
  "./images_cine/ep16_hist_independance.jpg": 350,
  "./images_cine/ep17_geo_economie_ci.jpg": 350,
  "./images_cine/ep18_edhc_impots_instit.jpg": 350,
  "./images_accueil/ateliers.webp": 357,
  "./images_accueil/ecrire.webp": 357,
  "./images_accueil/jeux.webp": 357,
  /* v424 · Zézé affiché en grand dans les jeux : bout d’écharpe et bout de queue figés derrière lui retirés, bords repris */
  "./images_quiz/zeze_bras.webp": 424,
  "./images_quiz/zeze_repos.webp": 424,
  "./images_quiz/zeze_danse.webp": 424,
  "./images_quiz/zeze_encourage.webp": 424,
  /* v432 · l’apprenti à la portière, plus au volant */
  "./images_gbaka/couverture.webp": 432,
  /* v445 · objets du coffre redécoupés : plus de liseré clair ni de blanc oublié */
  "./images_coffre/boussole.webp": 445,
  "./images_coffre/cargo.webp": 445,
  "./images_coffre/casque.webp": 445,
  "./images_coffre/chaine.webp": 445,
  "./images_coffre/chapeau_paille.webp": 445,
  "./images_coffre/chapeau_plume.webp": 445,
  "./images_coffre/couverture.webp": 445,
  "./images_coffre/drapeau.webp": 445,
  "./images_coffre/echarpe.webp": 445,
  "./images_coffre/fort.webp": 445,
  "./images_coffre/foulard.webp": 445,
  "./images_coffre/lanterne.webp": 445,
  "./images_coffre/livre.webp": 445,
  "./images_coffre/locomotive.webp": 445,
  "./images_coffre/parchemin.webp": 445,
  "./images_coffre/tambour.webp": 445,
  "./images_coffre/tampon.webp": 445,
  "./images_coffre/urne.webp": 445,
  "./images_coffre/voilier.webp": 445,
  /* critique 57 C2 · images des gestes allégées (720 px de large) */
  "./images_gestes/pecheur_avant.webp": 446,
  "./images_gestes/pecheur_apres.webp": 446,
  "./images_gestes/igname_avant.webp": 446,
  "./images_gestes/igname_apres.webp": 446,
  "./images_gestes/barrage_avant.webp": 446,
  "./images_gestes/barrage_apres.webp": 446,
  "./images_gestes/coton_avant.webp": 446,
  "./images_gestes/coton_apres.webp": 446,
  "./images_gestes/cacao_avant.webp": 446,
  "./images_gestes/cacao_apres.webp": 446,
  "./images_gestes/cafe_avant.webp": 446,
  "./images_gestes/cafe_apres.webp": 446
};
const IMG_REV_KEY = './__cap6_img_rev';
const revPath = (u) => { try { return new URL(u, self.location.href).pathname; } catch (e) { return ''; } };
const IMG_REV_PATHS = new Set(Object.keys(IMG_REV).map(revPath));
let _revP = null, _revAt = 0;
function refreshImgRevs(force) {
  if (_revP) return _revP;
  if (!force && Date.now() - _revAt < 10 * 60 * 1000) return Promise.resolve();
  _revAt = Date.now();
  _revP = (async () => {
    const c = await caches.open(STATIC_IMG_CACHE);
    let done = {};
    try { const m = await c.match(IMG_REV_KEY); if (m) done = await m.json(); } catch (e) { done = {}; }
    let changed = false;
    for (const u of Object.keys(IMG_REV)) {
      if (done[u] === IMG_REV[u]) continue;
      if (JEUX_TOUT.has(u) && !_jeuxOk.has(u)) continue;
      if (await c.match(u, { ignoreSearch: true })) {
        /* l'ancienne copie reste tant que la nouvelle n'est pas arrivée (hors ligne : rien ne casse, on réessaie plus tard) */
        let net = null;
        try { net = await fetch(new Request(u, { cache: 'reload' })); } catch (e) { net = null; }
        if (!net || !net.ok) continue;
        await c.delete(u, { ignoreSearch: true }).catch(() => {});
        await c.put(u, net).catch(() => {});
      }
      done[u] = IMG_REV[u]; changed = true;
    }
    if (changed) await c.put(IMG_REV_KEY, new Response(JSON.stringify(done), { headers: { 'Content-Type': 'application/json' } }));
  })().catch(() => {}).then(() => { _revP = null; });
  return _revP;
}

async function cacheBatch(cache, urls, reload, conc) {
  const CONCURRENCY = conc || 8;
  let idx = 0;
  let okCount = 0;
  async function worker() {
    while (idx < urls.length) {
      const url = urls[idx++];
      try {
        const req = new Request(url, { cache: (reload || IMG_REV_PATHS.has(revPath(url))) ? 'reload' : 'default' });
        const res = await fetch(req);
        if (res && res.ok) {
          await cache.put(url, res);
          okCount++;
        }
      } catch (e) { }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));
  return okCount;
}

/* Récupère dans les anciens caches versionnés les médias déjà téléchargés (migration sans data). */
async function reuseOld(targetCache, urls) {
  const missing = [];
  const olds = (await caches.keys()).filter((k) => (k.startsWith('cap6-offline-') && k !== CACHE_NAME) || k === 'cap6-static-v15');
  for (const url of urls) {
    if (await targetCache.match(url, { ignoreSearch: true })) continue;
    let found = null;
    for (const k of olds) {
      const c = await caches.open(k);
      found = await c.match(url, { ignoreSearch: true });
      if (found) break;
    }
    if (found) await targetCache.put(url, found.clone()).catch(() => {});
    else missing.push(url);
  }
  return missing;
}

async function cacheStatic(urls) {
  const imgUrls = urls.filter((u) => !isAudioUrl(u));
  const audUrls = urls.filter((u) => isAudioUrl(u));
  if (imgUrls.length) {
    const imgCache = await caches.open(STATIC_IMG_CACHE);
    const missingImg = await reuseOld(imgCache, imgUrls);
    if (missingImg.length) await cacheBatch(imgCache, missingImg, false);
  }
  if (audUrls.length) {
    const audCache = await caches.open(STATIC_AUDIO_CACHE);
    const missingAud = await reuseOld(audCache, audUrls);
    if (missingAud.length) await cacheBatch(audCache, missingAud, false);
  }
}

/* v450 · pendant une mise en ligne, le réseau peut encore donner l'ancien fichier à la nouvelle adresse (vu le 27/12 avec app.js?v=491).
   La page dit quel app.js et quel boot.js elle charge ; app.js et boot.js portent leur version en tête, écrite par scripts/build.js. */
const VERSION = /\d+$/.exec(CACHE_NAME)[0];
async function debutTexte(res, n) {
  const copie = res.clone();
  if (!copie.body || !copie.body.getReader) return (await copie.text()).slice(0, n);
  const rd = copie.body.getReader(), dec = new TextDecoder();
  let t = '';
  while (t.length < n) { const { done, value } = await rd.read(); if (done) break; t += dec.decode(value, { stream: true }); }
  rd.cancel().catch(() => {});
  return t.slice(0, n);
}
async function bonCode(res, v) {
  try { const m = /^\/\*cap6 v(\d+)\*\//.exec(await debutTexte(res, 40)); return !!m && m[1] === String(v); } catch (e) { return false; }
}
async function bonnePage(res, v) {
  try { const t = await res.clone().text(); return t.includes('app.js?v=' + v + '"') && t.includes('boot.js?v=' + v + '"'); } catch (e) { return false; }
}
/* v452 · critique 58 C1 · réseau faible le jour d'une mise à jour : la page neuve arrivait seule, son app.js coupait, et l'enfant restait sur « Chargement… »
   alors que l'ancienne version complète était dans le téléphone. Une page n'est montrée que si son code est déjà là en entier. */
async function versionGardee(cache) {
  const [page, app, boot] = await Promise.all([cache.match('./index.html'), cache.match('./app.js?v=' + VERSION), cache.match('./boot.js?v=' + VERSION)]);
  return page && app && boot ? page : null;
}
/* le code de la version v est-il entier dans le téléphone (caches de l'application, ou copie du navigateur) ? Aucune demande au réseau. */
async function codeDansTelephone(v) {
  for (const f of ['./app.js?v=' + v, './boot.js?v=' + v]) {
    try {
      if (await caches.match(new Request(f))) continue;
      const res = await fetch(new Request(f, { cache: 'only-if-cached', mode: 'same-origin' }));
      if (!res || !res.ok || !(await bonCode(res, v))) return false;
      await res.arrayBuffer(); /* un fichier coupé échoue ici */
    } catch (e) { return false; }
  }
  return true;
}
/* la page du réseau, reçue en entier, si elle peut s'ouvrir tout de suite ; sinon null */
async function pagePrete(netP) {
  const net = await netP;
  if (!net || !net.ok) return null;
  const m = /app\.js\?v=(\d+)"/.exec(await net.clone().text());
  return m && (m[1] === VERSION || await codeDansTelephone(m[1])) ? net : null;
}
/* deux essais, le second sans la copie gardée par le navigateur (qu'il remplace) ; ensuite l'installation échoue :
   l'ancienne version reste complète, et le navigateur recommence à la prochaine ouverture */
async function prendreVersion(u, cacheMode, bon) {
  for (let essai = 1; essai <= 2; essai++) {
    if (essai > 1) await new Promise((r) => setTimeout(r, 1500));
    let res = null;
    try { res = await fetch(new Request(u, { cache: essai > 1 ? 'reload' : cacheMode })); } catch (e) {}
    if (res && res.ok && (await bon(res, VERSION))) return res;
  }
  throw new Error('mise à jour incomplète : ' + u);
}

/* v466 · critique 58 C5 · téléphone presque plein : app.js (4,3 Mo) était gardé deux fois, dans le cache de l'ancienne version puis dans le nouveau,
   et l'installation échouait à chaque version faute de place. Le cache d'une version ne garde que son propre code. */
const sansPage = async (c) => !(await c.match('./index.html')) && !(await c.match('./')) && !(await c.match('./cap-sixieme.html'));
/* retire des autres versions le code qui n'est pas à elles et les restes sans page d'une installation ratée ; rend le code de cette version s'il s'y trouve (pas retéléchargé) */
async function faireDeLaPlace() {
  const repris = new Map();
  for (const k of await caches.keys()) {
    const v = (/^cap6-offline-v(\d+)$/.exec(k) || [])[1];
    if (!v || k === CACHE_NAME) continue;
    try {
      const c = await caches.open(k);
      for (const r of await c.keys()) {
        const u = new URL(r.url), n = u.searchParams.get('v'), f = (/\/(app|boot)\.js$/.exec(u.pathname) || [])[1];
        if (!f || !n || n === v) continue;
        const res = n === VERSION && !repris.has(f) ? await c.match(r) : null;
        if (res && await bonCode(res, VERSION)) repris.set(f, new Response(await res.arrayBuffer(), { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } }));
        await c.delete(r);
      }
      if (await sansPage(c)) await caches.delete(k);
    } catch (e) {}
  }
  return repris;
}
/* l'ancienne version peut finir d'écrire sa copie pendant l'installation : si la place manque, on la retire et on recommence une fois */
async function garderCode(cache, u, res) {
  const copie = res.clone();
  try { await cache.put(u, res); } catch (e) {
    await new Promise((r) => setTimeout(r, 1500));
    await faireDeLaPlace();
    await cache.put(u, copie);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const repris = await faireDeLaPlace();
    const cache = await caches.open(CACHE_NAME);
    try {
    await cache.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: 'reload' })));
    /* v213 · la page et son code s’installent ENSEMBLE : si l’un manque (réseau coupé), l’installation échoue
       et l’ancienne version reste en place, complète et utilisable hors ligne. */
    const appUrl = OPTIONAL_HTML.find((u) => u.includes('app.js'));
    const bootUrl = OPTIONAL_HTML.find((u) => u.includes('boot.js'));
    /* v450 · les trois doivent être de cette version, sinon rien n’est installé */
    const [pageRes, appRes, bootRes] = await Promise.all([
      prendreVersion('./index.html', 'reload', bonnePage),
      /* v205 · app.js?v=N vient d’être chargé par la page : on reprend la copie du cache HTTP */
      repris.get('app') || prendreVersion(appUrl, 'default', bonCode),
      repris.get('boot') || prendreVersion(bootUrl, 'default', bonCode)
    ]);
    await garderCode(cache, appUrl, appRes);
    await garderCode(cache, bootUrl, bootRes);
    await cache.put('./index.html', pageRes.clone());
    await cache.put('./', pageRes);
    } catch (e) {
      /* rien à moitié : ce qui a été écrit est retiré, l'ancienne version reste complète */
      if (await sansPage(cache).catch(() => false)) await caches.delete(CACHE_NAME).catch(() => {});
      throw e;
    }
    /* critique 53 C7 : pages annexes, sans bloquer l’installation si l’une manque */
    for (const u of SIDE_HTML) { try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) await cache.put(new Request(new URL(u, self.location.href).href), r); } catch (e) {} }
    /* v215 : polices + voix Zézé (légers, ~440 Ko) dès l'installation ; le reste des médias est mis en cache à la demande ou via CACHE_IMAGES */
    await cacheStatic(IMAGE_ASSETS.filter((u) => u.includes('/fonts/') || u.includes('/audio/zeze/')).concat(HOME_IMG));
    await self.skipWaiting();
  })());
});

async function migrateLegacyStaticCache(oldName) {
  const oldC = await caches.open(oldName);
  const reqs = await oldC.keys();
  const imgC = await caches.open(STATIC_IMG_CACHE);
  const audC = await caches.open(STATIC_AUDIO_CACHE);
  for (const r of reqs) {
    try {
      if (isObsoleteCineFallback(r.url)) continue;
      const target = isAudioUrl(r.url) ? audC : imgC;
      if (await target.match(r)) continue;
      const res = await oldC.match(r);
      if (res && res.ok) await target.put(r, res).catch(() => {});
    } catch (e) {}
  }
}

async function keepVoix(oldName) {
  const oldC = await caches.open(oldName);
  const audC = await caches.open(STATIC_AUDIO_CACHE);
  for (const r of await oldC.keys()) {
    try {
      if (!/\/audio\/voix\/[0-9a-f-]{8,24}\.mp3$/.test(new URL(r.url).pathname) || (await audC.match(r))) continue;
      const res = await oldC.match(r);
      if (res && res.ok) await audC.put(r, res).catch(() => {});
    } catch (e) {}
  }
}

async function pruneObsoleteStaticMedia() {
  for (const name of [STATIC_IMG_CACHE, STATIC_AUDIO_CACHE]) {
    const c = await caches.open(name);
    const reqs = await c.keys();
    for (const r of reqs) {
      if (isObsoleteCineFallback(r.url)) await c.delete(r).catch(() => {});
    }
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    /* v213 · on ne jette l’ancienne version que si la nouvelle est complète */
    const appUrl = OPTIONAL_HTML.find((u) => u.includes('app.js'));
    const mine = await caches.open(CACHE_NAME);
    if (appUrl && !(await mine.match(appUrl))) { await self.clients.claim(); return; }
    if (keys.includes('cap6-static-v15')) await migrateLegacyStaticCache('cap6-static-v15').catch(() => {});
    await pruneObsoleteStaticMedia().catch(() => {});
    /* critique 47 C2 · les sons des dictées (audio/voix) d’un ancien cache des sons passent dans le nouveau avant qu’il soit supprimé */
    for (const k of keys) if (/^cap6-audio-/.test(k) && k !== STATIC_AUDIO_CACHE) await keepVoix(k).catch(() => {});
    await Promise.all(
      keys.filter((k) => k !== CACHE_NAME && k !== STATIC_IMG_CACHE && k !== STATIC_AUDIO_CACHE && k !== VIDEO_CACHE && k !== VOICE_CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data && event.data.type === 'GET_VERSION') {
    const port = event.ports && event.ports[0];
    /* critique 47 C2 · la page lie le paquet des voix au nom du cache des sons */
    if (port) port.postMessage({ v: CACHE_NAME, a: STATIC_AUDIO_CACHE });
    return;
  }
  if (event.data && event.data.type === 'CACHE_IMAGES') {
    event.waitUntil(refreshImgRevs(true).then(() => cacheStatic([...new Set(IMAGE_ASSETS.concat(HOME_IMG))])).catch(() => null));
    return;
  }
  /* critique 57 C2 · images des jeux de la classe, gardées en arrière-plan ; ce qui est déjà là n'est pas repris */
  if (event.data && event.data.type === 'CACHE_JEUX') {
    const urls = jeuxUrls(event.data.jeux), port = event.ports && event.ports[0];
    event.waitUntil((async () => {
      _jeuxOk = new Set(urls);
      if (_revP) await _revP;
      await refreshImgRevs(true);
      const c = await caches.open(STATIC_IMG_CACHE);
      const missing = await reuseOld(c, urls);
      const got = missing.length ? await cacheBatch(c, missing, false, 3) : 0;
      if (port) port.postMessage({ cached: urls.length - missing.length + got, total: urls.length });
    })().catch(() => { if (port) port.postMessage({ cached: 0, total: urls.length }); }));
    return;
  }
  /* critique 46 C4 · sons des dictées de Zézé (audio/voix, 287 fichiers, environ 4,4 Mo) : la page envoie la liste (VOIX_PACK)
     quand le téléphone est en ligne ; ils sont gardés en arrière-plan (3 à la fois), jamais pendant l'installation. */
  if (event.data && event.data.type === 'CACHE_VOIX') {
    const urls = [...new Set((Array.isArray(event.data.urls) ? event.data.urls : []).filter((u) => typeof u === 'string' && /^\.\/audio\/voix\/[0-9a-f-]{8,24}\.mp3$/.test(u)))].slice(0, 1000);
    const port = event.ports && event.ports[0];
    event.waitUntil((async () => {
      const c = await caches.open(STATIC_AUDIO_CACHE);
      const missing = [];
      for (const u of urls) if (!(await c.match(u, { ignoreSearch: true }))) missing.push(u);
      const got = missing.length ? await cacheBatch(c, missing, false, 3) : 0;
      if (port) port.postMessage({ cached: urls.length - missing.length + got, total: urls.length });
    })().catch(() => { if (port) port.postMessage({ cached: 0, total: urls.length }); }));
    return;
  }
  if (event.data && event.data.type === 'CACHE_STATUS') {
    event.waitUntil((async () => {
      /* v350 · on compte seulement les fichiers de la liste réellement présents (et non le nombre d’entrées des caches) */
      const have = new Set();
      for (const name of [CACHE_NAME, STATIC_IMG_CACHE, STATIC_AUDIO_CACHE]) {
        for (const r of await (await caches.open(name)).keys()) { try { const u = new URL(r.url); have.add(u.pathname); if (u.search) have.add(u.pathname + u.search); } catch (e) {} }
      }
      const isIn = (u) => { try { const x = new URL(u, self.registration.scope); return have.has(x.search ? x.pathname + x.search : x.pathname); } catch (e) { return false; } };
      /* critique 47 C3 · la page peut joindre les sons des dictées (audio/voix) : « Marche sans Internet » seulement s’ils sont là */
      const voix = (Array.isArray(event.data.voix) ? event.data.voix : []).filter((u) => typeof u === 'string' && /^\.\/audio\/voix\/[0-9a-f-]{8,24}\.mp3$/.test(u)).slice(0, 1000);
      const list = [...new Set(CORE_ASSETS.concat(IMAGE_ASSETS, HOME_IMG, OPTIONAL_HTML, voix))]; /* critique 51 C1 : les images de l'accueil et des jeux comptent aussi */
      for (const u of jeuxUrls(event.data.jeux)) if (!list.includes(u)) list.push(u); /* critique 57 C2 : les images des jeux de la classe aussi */
      const port = event.ports && event.ports[0];
      if (port) port.postMessage({ cached: list.filter(isIn).length, total: list.length });
    })());
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/api/voix') {
    event.respondWith((async () => {
      const c = await caches.open(VOICE_CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const net = await fetch(req);
        if (net && net.status === 200) {
          c.put(req, net.clone()).then(async () => { const ks = await c.keys(); if (ks.length > 1500) for (const k of ks.slice(0, 300)) await c.delete(k); }).catch(() => {});
        }
        return net;
      } catch (e) {
        /* critique 46 C5 · coupure réseau : marquée, pour que la page ne la prenne pas pour une panne du service */
        return new Response('', { status: 503, headers: { 'x-cap6-sw': 'reseau', 'Cache-Control': 'no-store' } });
      }
    })());
    return;
  }
  if (url.pathname.startsWith('/api/')) return;

  // Pages HTML / navigation : réseau d'abord avec repli immédiat sur le cache hors-ligne
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      // v161 · réseau faible : au-delà de 2,5 s, on ouvre la copie gardée et on met à jour en arrière-plan
      /* v213 · la page n’est jamais mise en cache ici (sauf le fichier complet cap-sixieme.html) : sinon une page neuve
         pourrait être gardée sans son app.js. Page et code sont mis à jour ensemble par l’installation. */
      const single = url.pathname.endsWith('cap-sixieme.html');
      const netP = fetch(req, { cache: 'no-cache' }).then((net) => { if (single && net && net.ok) cache.put(new Request(url.origin + url.pathname), net.clone()).catch(() => {}); return net; }).catch(() => null);
      if (single) {
        event.waitUntil(netP.then(() => null));
        const own = await cache.match(new Request(url.origin + url.pathname));
        if (own) { const net = await Promise.race([netP, new Promise((r) => setTimeout(() => r(null), 2500))]); return (net && net.ok) ? net : own; }
        const net = await netP; if (net && net.ok) return net;
        return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div style="font:17px sans-serif;padding:28px;text-align:center"><h2>Hors ligne</h2><p>Reconnecte-toi à Internet, puis rouvre Cap Sixième. Tes progrès sont bien gardés.</p></div>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
      event.waitUntil(netP.then(() => null));
      /* critique 53 C7 · une autre page (confidentialité, avis, programmes…) n’est jamais remplacée par l’appli :
         sa propre copie si elle est gardée (réseau d’abord), sinon un message « Hors ligne » simple. */
      if (SIDE_COURT.test(url.pathname) || (url.pathname.endsWith('.html') && !/\/index\.html$/.test(url.pathname))) {
        const keep = SIDE_PAGES.test(url.pathname);
        const own = await cache.match(new Request(url.origin + url.pathname));
        const net = own ? await Promise.race([netP, new Promise((r) => setTimeout(() => r(null), 2500))]) : await netP;
        if (net) { if (net.ok && keep) cache.put(new Request(url.origin + url.pathname), net.clone()).catch(() => {}); return net; }
        if (own) return own;
        return new Response(SIDE_OFFLINE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
      /* v452 · une version complète est gardée : elle s'ouvre, et la nouvelle s'installe en arrière-plan */
      const gardee = await versionGardee(cache);
      if (gardee) return (await Promise.race([pagePrete(netP).catch(() => null), new Promise((r) => setTimeout(() => r(null), 2500))])) || gardee;
      const cachedNow = (await cache.match(req, { ignoreSearch: true })) || (await cache.match('./index.html')) || (await cache.match('./cap-sixieme.html'));
      if (cachedNow) {
        const net = await Promise.race([netP, new Promise((r) => setTimeout(() => r(null), 2500))]);
        if (net && net.ok) return net;
        return cachedNow;
      }
      { const net = await netP; if (net && net.ok) return net; }
      return (
        (await cache.match(req, { ignoreSearch: true })) ||
        (await cache.match('./index.html')) ||
        (await cache.match('./cap-sixieme.html')) ||
        new Response('Hors-ligne : ouvre Cap Sixième une première fois avec Internet.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        })
      );
    })());
    return;
  }

  // v192 · app.js & boot.js (code de index.html) : la version exacte demandée, gardée avec sa page dans le cache de la version
  if (url.pathname.endsWith('/app.js') || url.pathname.endsWith('/boot.js')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        let net = await fetch(req);
        /* v450 · un fichier d’une autre version que celle demandée est redemandé une fois, et n’est jamais gardé */
        const v = url.searchParams.get('v');
        let bon = !!(net && net.ok) && await bonCode(net, v);
        if (net && net.ok && !bon && v) { try { const net2 = await fetch(new Request(req.url, { cache: 'reload' })); if (net2 && net2.ok) { net = net2; bon = await bonCode(net2, v); } } catch (e) {} }
        /* v466 · C5 : le code d’une autre version s’ouvre, mais c’est son installation qui le garde */
        if (bon && v === VERSION) cache.put(req, net.clone()).catch(() => {});
        return net;
      } catch (e) {
        return new Response('', { status: 404 });
      }
    })());
    return;
  }

  // Vidéos (.mp4, /videos/) et requêtes partielles (Range) : laisser le navigateur streamer directement
  if (/\/videos\/|\.mp4$/i.test(url.pathname)) {
    /* v345 · un dessin animé gardé sur le téléphone se lit depuis le cache (sans data, même hors ligne) ; sinon le navigateur le lit en direct */
    event.respondWith((async () => {
      try { const saved = await serveSavedVideo(req, url); if (saved) return saved; } catch (e) {}
      return fetch(req);
    })());
    return;
  }
  /* critique 45 C8 · un son lu par <audio> envoie « Range: bytes=0- » : on le sert depuis le cache (réponse 206), sinon le réseau. Hors ligne, les sons gardés marchent. */
  if (req.headers.has('range')) {
    if (!isAudioUrl(url.pathname)) return;
    event.respondWith((async () => {
      try {
        const hit = (await (await caches.open(STATIC_AUDIO_CACHE)).match(url.origin + url.pathname, { ignoreSearch: true })) || (await (await caches.open(CACHE_NAME)).match(url.origin + url.pathname, { ignoreSearch: true }));
        if (hit && hit.ok) return await rangeFrom(hit, req.headers.get('range'), hit.headers.get('Content-Type') || 'audio/mpeg');
      } catch (e) {}
      try { return await fetch(req); } catch (e) { return new Response('', { status: 404 }); }
    })());
    return;
  }

  // Images et ressources statiques locales : cache d'abord pour zéro consommation de data
  event.respondWith((async () => {
    const targetCache = await caches.open(isAudioUrl(url.pathname) ? STATIC_AUDIO_CACHE : STATIC_IMG_CACHE);
    const cached = (await targetCache.match(req, { ignoreSearch: true })) || (await (await caches.open(CACHE_NAME)).match(req, { ignoreSearch: true }));
    if (!_revP && Date.now() - _revAt >= 10 * 60 * 1000) { try { event.waitUntil(refreshImgRevs()); } catch (e) {} }
    if (cached) return cached;
    try {
      const net = await fetch(IMG_REV_PATHS.has(url.pathname) ? new Request(req.url, { cache: 'reload' }) : req);
      if (net && net.status === 200) targetCache.put(req, net.clone()).catch(() => {});
      return net;
    } catch (e) {
      return new Response('', { status: 404 });
    }
  })());
});

/* Rappel doux : toucher la notification ouvre (ou ramène au premier plan) l’application */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if ('focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./');
  })());
});
