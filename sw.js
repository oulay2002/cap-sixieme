/* Cap Sixième — Service Worker (mode 100 % hors-ligne) */
const CACHE_NAME = 'cap6-offline-v270';
/* Caches STABLES séparés : images (quasi permanentes) et audio (versionné indépendamment)
   pour éviter de retélécharger ~250 images lors d'une mise à jour vocale. */
const STATIC_IMG_CACHE = 'cap6-img-v1';
const STATIC_AUDIO_CACHE = 'cap6-audio-v15';
const isAudioUrl = (u) => /\/audio\/|\.mp3$/i.test(String(u || ''));

const CORE_ASSETS = [
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./thumb.png"
];
const OPTIONAL_HTML = ["./", "./index.html", "./app.js?v=270"];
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
  "./croquis/chenille.jpg",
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
  "./croquis/grospoisson.jpg",
  "./croquis/herbe.jpg",
  "./croquis/jeux/boss_arena.jpg",
  "./croquis/jeux/defi_jour.jpg",
  "./croquis/jeux/detective_zeze.jpg",
  "./croquis/jeux/marche_adjame.jpg",
  "./croquis/jeux/mot_mystere.jpg",
  "./croquis/jeux/zeze_dash.jpg",
  "./croquis/mais.jpg",
  "./croquis/oiseau.jpg",
  "./croquis/panthere.jpg",
  "./croquis/petitpoisson.jpg",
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
  "./images_cine/ep01_maths.jpg",
  "./images_cine/ep01_maths_s1.jpg",
  "./images_cine/ep01_maths_s3.jpg",
  "./images_cine/ep01_maths_s4.jpg",
  "./images_cine/ep01_maths_s5.jpg",
  "./images_cine/ep01_maths_s6.jpg",
  "./images_cine/ep02_eveil.jpg",
  "./images_cine/ep02_eveil_s1.jpg",
  "./images_cine/ep02_eveil_s2.jpg",
  "./images_cine/ep03_francais.jpg",
  "./images_cine/ep03_francais_s1.jpg",
  "./images_cine/ep04_edhc.jpg",
  "./audio/cine/ep01_maths_s1.mp3",
  "./audio/cine/ep01_maths_s2.mp3",
  "./audio/cine/ep01_maths_s3.mp3",
  "./audio/cine/ep01_maths_s4.mp3",
  "./audio/cine/ep01_maths_s5.mp3",
  "./audio/cine/ep01_maths_s6.mp3",
  "./audio/cine/ep02_eveil_s1.mp3",
  "./audio/cine/ep02_eveil_s2.mp3",
  "./audio/cine/ep02_eveil_s3.mp3",
  "./audio/cine/ep02_eveil_s4.mp3",
  "./audio/cine/ep02_eveil_s5.mp3",
  "./audio/cine/ep02_eveil_s6.mp3",
  "./audio/cine/ep03_francais_s1.mp3",
  "./audio/cine/ep03_francais_s2.mp3",
  "./audio/cine/ep03_francais_s3.mp3",
  "./audio/cine/ep03_francais_s4.mp3",
  "./audio/cine/ep03_francais_s5.mp3",
  "./audio/cine/ep03_francais_s6.mp3",
  "./audio/cine/ep04_edhc_s1.mp3",
  "./audio/cine/ep04_edhc_s2.mp3",
  "./audio/cine/ep04_edhc_s3.mp3",
  "./audio/cine/ep04_edhc_s4.mp3",
  "./audio/cine/ep04_edhc_s5.mp3",
  "./audio/cine/ep04_edhc_s6.mp3",
  "./audio/cine/ep05_maths_ops_s1.mp3",
  "./audio/cine/ep05_maths_ops_s2.mp3",
  "./audio/cine/ep05_maths_ops_s3.mp3",
  "./audio/cine/ep05_maths_ops_s4.mp3",
  "./audio/cine/ep05_maths_ops_s5.mp3",
  "./audio/cine/ep05_maths_ops_s6.mp3",
  "./images_cine/ep09_eveil_digestion.jpg",
  "./images_cine/ep09_eveil_digestion_s1.jpg",
  "./images_cine/ep09_eveil_digestion_s2.jpg",
  "./images_cine/ep09_eveil_digestion_s3.jpg",
  "./images_cine/ep09_eveil_digestion_s4.jpg",
  "./images_cine/ep09_eveil_digestion_s5.jpg",
  "./images_cine/ep09_eveil_digestion_s6.jpg",
  "./audio/cine/ep09_eveil_digestion_s1.mp3",
  "./audio/cine/ep09_eveil_digestion_s2.mp3",
  "./audio/cine/ep09_eveil_digestion_s3.mp3",
  "./audio/cine/ep09_eveil_digestion_s4.mp3",
  "./audio/cine/ep09_eveil_digestion_s5.mp3",
  "./audio/cine/ep09_eveil_digestion_s6.mp3",
  "./images_cine/ep10_eveil_respiration.jpg",
  "./images_cine/ep10_eveil_respiration_s1.jpg",
  "./images_cine/ep10_eveil_respiration_s2.jpg",
  "./images_cine/ep10_eveil_respiration_s3.jpg",
  "./images_cine/ep10_eveil_respiration_s4.jpg",
  "./images_cine/ep10_eveil_respiration_s5.jpg",
  "./images_cine/ep10_eveil_respiration_s6.jpg",
  "./audio/cine/ep10_eveil_respiration_s1.mp3",
  "./audio/cine/ep10_eveil_respiration_s2.mp3",
  "./audio/cine/ep10_eveil_respiration_s3.mp3",
  "./audio/cine/ep10_eveil_respiration_s4.mp3",
  "./audio/cine/ep10_eveil_respiration_s5.mp3",
  "./audio/cine/ep10_eveil_respiration_s6.mp3",
  "./audio/cine/ep11_eveil_circulation_s1.mp3",
  "./audio/cine/ep11_eveil_circulation_s2.mp3",
  "./audio/cine/ep11_eveil_circulation_s3.mp3",
  "./audio/cine/ep11_eveil_circulation_s4.mp3",
  "./audio/cine/ep11_eveil_circulation_s5.mp3",
  "./audio/cine/ep11_eveil_circulation_s6.mp3",
  "./audio/cine/ep12_fr_accords_s1.mp3",
  "./audio/cine/ep12_fr_accords_s2.mp3",
  "./audio/cine/ep12_fr_accords_s3.mp3",
  "./audio/cine/ep12_fr_accords_s4.mp3",
  "./audio/cine/ep12_fr_accords_s5.mp3",
  "./audio/cine/ep12_fr_accords_s6.mp3",
  "./audio/cine/ep13_maths_perim_aires_s1.mp3",
  "./audio/cine/ep13_maths_perim_aires_s2.mp3",
  "./audio/cine/ep13_maths_perim_aires_s3.mp3",
  "./audio/cine/ep13_maths_perim_aires_s4.mp3",
  "./audio/cine/ep13_maths_perim_aires_s5.mp3",
  "./audio/cine/ep13_maths_perim_aires_s6.mp3",
  "./audio/cine/ep14_maths_conversions_s1.mp3",
  "./audio/cine/ep14_maths_conversions_s2.mp3",
  "./audio/cine/ep14_maths_conversions_s3.mp3",
  "./audio/cine/ep14_maths_conversions_s4.mp3",
  "./audio/cine/ep14_maths_conversions_s5.mp3",
  "./audio/cine/ep14_maths_conversions_s6.mp3",
  "./audio/cine/ep15_fr_conjugaison_s1.mp3",
  "./audio/cine/ep15_fr_conjugaison_s2.mp3",
  "./audio/cine/ep15_fr_conjugaison_s3.mp3",
  "./audio/cine/ep15_fr_conjugaison_s4.mp3",
  "./audio/cine/ep15_fr_conjugaison_s5.mp3",
  "./audio/cine/ep15_fr_conjugaison_s6.mp3",
  "./audio/cine/ep16_hist_independance_s1.mp3",
  "./audio/cine/ep16_hist_independance_s2.mp3",
  "./audio/cine/ep16_hist_independance_s3.mp3",
  "./audio/cine/ep16_hist_independance_s4.mp3",
  "./audio/cine/ep16_hist_independance_s5.mp3",
  "./audio/cine/ep16_hist_independance_s6.mp3",
  "./audio/cine/ep17_geo_economie_ci_s1.mp3",
  "./audio/cine/ep17_geo_economie_ci_s2.mp3",
  "./audio/cine/ep17_geo_economie_ci_s3.mp3",
  "./audio/cine/ep17_geo_economie_ci_s4.mp3",
  "./audio/cine/ep17_geo_economie_ci_s5.mp3",
  "./audio/cine/ep17_geo_economie_ci_s6.mp3",
  "./audio/cine/ep18_edhc_impots_instit_s1.mp3",
  "./audio/cine/ep18_edhc_impots_instit_s2.mp3",
  "./audio/cine/ep18_edhc_impots_instit_s3.mp3",
  "./audio/cine/ep18_edhc_impots_instit_s4.mp3",
  "./audio/cine/ep18_edhc_impots_instit_s5.mp3",
  "./audio/cine/ep18_edhc_impots_instit_s6.mp3"
];

async function cacheBatch(cache, urls, reload) {
  const CONCURRENCY = 8;
  let idx = 0;
  let okCount = 0;
  async function worker() {
    while (idx < urls.length) {
      const url = urls[idx++];
      try {
        const req = new Request(url, { cache: reload ? 'reload' : 'default' });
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

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: 'reload' })));
    /* v213 · la page et son code s’installent ENSEMBLE : si l’un manque (réseau coupé), l’installation échoue
       et l’ancienne version reste en place, complète et utilisable hors ligne. */
    const appUrl = OPTIONAL_HTML.find((u) => u.includes('app.js'));
    const [pageRes, appRes] = await Promise.all([
      fetch(new Request('./index.html', { cache: 'reload' })),
      /* v205 · app.js?v=N vient d’être chargé par la page : on reprend la copie du cache HTTP */
      appUrl ? fetch(new Request(appUrl, { cache: 'default' })) : Promise.resolve(null)
    ]);
    if (!pageRes || !pageRes.ok || (appUrl && (!appRes || !appRes.ok))) throw new Error('mise à jour incomplète');
    if (appUrl) await cache.put(appUrl, appRes);
    await cache.put('./index.html', pageRes.clone());
    await cache.put('./', pageRes);
    /* v215 : polices + voix Zézé (légers, ~440 Ko) dès l'installation ; le reste des médias est mis en cache à la demande ou via CACHE_IMAGES */
    await cacheStatic(IMAGE_ASSETS.filter((u) => u.includes('/fonts/') || u.includes('/audio/zeze/')));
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
      const target = isAudioUrl(r.url) ? audC : imgC;
      if (await target.match(r)) continue;
      const res = await oldC.match(r);
      if (res && res.ok) await target.put(r, res).catch(() => {});
    } catch (e) {}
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
    await Promise.all(
      keys.filter((k) => k !== CACHE_NAME && k !== STATIC_IMG_CACHE && k !== STATIC_AUDIO_CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (event.data && event.data.type === 'CACHE_IMAGES') {
    event.waitUntil(cacheStatic(IMAGE_ASSETS).catch(() => null));
    return;
  }
  if (event.data && event.data.type === 'CACHE_STATUS') {
    event.waitUntil((async () => {
      const core = await (await caches.open(CACHE_NAME)).keys();
      const imgs = await (await caches.open(STATIC_IMG_CACHE)).keys();
      const auds = await (await caches.open(STATIC_AUDIO_CACHE)).keys();
      const port = event.ports && event.ports[0];
      if (port) port.postMessage({ cached: core.length + imgs.length + auds.length, total: CORE_ASSETS.length + IMAGE_ASSETS.length + OPTIONAL_HTML.length });
    })());
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (url.origin !== self.location.origin) return;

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

  // v192 · app.js (code de index.html) : la version exacte demandée, gardée avec sa page dans le cache de la version
  if (url.pathname.endsWith('/app.js')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const net = await fetch(req);
        if (net && net.ok) cache.put(req, net.clone()).catch(() => {});
        return net;
      } catch (e) {
        return new Response('', { status: 404 });
      }
    })());
    return;
  }

  // Vidéos (.mp4, /videos/) et requêtes partielles (Range) : laisser le navigateur streamer directement
  if (req.headers.has('range') || /\/videos\/|\.mp4$/i.test(url.pathname)) {
    return;
  }

  // Images et ressources statiques locales : cache d'abord pour zéro consommation de data
  event.respondWith((async () => {
    const targetCache = await caches.open(isAudioUrl(url.pathname) ? STATIC_AUDIO_CACHE : STATIC_IMG_CACHE);
    const cached = (await targetCache.match(req, { ignoreSearch: true })) || (await (await caches.open(CACHE_NAME)).match(req, { ignoreSearch: true }));
    if (cached) return cached;
    try {
      const net = await fetch(req);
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
