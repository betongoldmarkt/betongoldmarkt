/*!
 * P260 R3 — attribution-touch.js (BetonGold Kapital + Beton Gold Markt, byte-identical)
 *
 * ROLES (data-role on the script tag)
 *   capture  pilot material page: records the first touch of this tab, already reduced
 *   rules    form page: only exposes the brand rules (classify / cleanLanding / granted)
 *   (Markt loads it as capture on the form page too: a direct entry to the form is reduced before
 *    the form's own collector could store the raw address.)
 *
 * FIRST TOUCH (capture)
 *   - written only with analytics consent, only if no first touch exists yet, and only when
 *     this page really is the entry page: its referrer is not this same site.
 *   - arriving from an internal page with no first touch in this tab (e.g. a link opened in a new
 *     tab, which starts with empty sessionStorage) means the true first page is unknown: an empty
 *     record (landing_page '') is written so that no collector can later declare this page first.
 *   - the address is reduced BEFORE anything is stored:
 *       Kapital: the existing attribution guard (BGKAttributionGuard.cleanUrl, loaded before
 *                this file in data-mode="capture", which never rewrites the address);
 *       Markt:   the Markt contract keys below, token values only, plus `objekt` only with one of
 *                the project labels the site's own request buttons use; utm_term, click ids,
 *                unknown keys and fragments are dropped.
 *   - the referrer is kept as an origin only and classified:
 *       external  approved external host (same list as the Kapital contract REF_HOSTS)
 *       brand     a neighbouring own brand site (cross-brand transition, reported separately);
 *                 the receiving site and its www variant are internal, never a brand transition
 *       none      anything else
 *   - runs synchronously before the existing collectors (markt.js / track.js), which never
 *     overwrite an existing first touch; again on link click and pagehide for consent that is
 *     granted after load.
 *   Keys written: bg_first_touch_v1, bgm_landing_url, bg_first_touch_src_v1 (existing keys,
 *   existing shapes). No new keys, no cookies, no network requests, no PII.
 */
(function (w, d) {
  'use strict';
  if (w.BGAttributionTouch) { return; }
  var CS = d.currentScript;
  var ROLE = (CS && CS.getAttribute('data-role')) || 'capture';

  var OWN = {}, EXT = {};
  ('betongoldkapital.de www.betongoldkapital.de betongoldmarkt.de www.betongoldmarkt.de bgrealassets.com www.bgrealassets.com')
    .split(' ').forEach(function (h) { OWN[h] = 1; });
  ('www.linkedin.com linkedin.com lnkd.in www.facebook.com facebook.com m.facebook.com l.facebook.com lm.facebook.com ' +
   'www.instagram.com instagram.com l.instagram.com www.pinterest.com pinterest.com www.pinterest.de pinterest.de pin.it ' +
   'www.youtube.com youtube.com m.youtube.com www.tiktok.com tiktok.com t.me web.telegram.org www.google.com google.com ' +
   'www.google.de google.de www.google.at www.google.ch').split(' ').forEach(function (h) { EXT[h] = 1; });

  // Markt contract keys (15-field attribution contract minus utm_term), token values only.
  var TOK = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
  var SRC = { linkedin: 1, facebook: 1, gbp: 1, pinterest: 1, instagram: 1, tiktok: 1, youtube: 1, telegram: 1 };
  var MK = {
    cid: /^CT-[A-Z]{3}-[0-9]{3}$/, content_id: /^CT-[A-Z]{3}-[0-9]{3}$/,
    cluster: /^CL-[A-Z]{3}-[A-Z0-9-]{2,24}$/, cluster_id: /^CL-[A-Z]{3}-[A-Z0-9-]{2,24}$/,
    campaign: TOK, utm_campaign: TOK, utm_medium: TOK, utm_content: TOK,
    utm_source: { test: function (v) { return SRC.hasOwnProperty(v); } },
    source: /^[0-9]{7}$/, lang: /^(de|en|bg|ru)$/,
    objekt: { test: function (v) { return OBJEKT.hasOwnProperty(v); } }
  };
  // Project labels of the Markt request buttons (/investor-check/?objekt=…), exact, 31 values.
  var OBJEKT = {};
  ['Apartment B4.8 Robinson Beach', 'Apartment C2.3 Robinson Beach', 'Apartment Sonnenstrand 42000',
   'Apartment Varna 68000', 'Bankimmobilie Burgas 27000', 'Gardenia Hills 2-Zimmer',
   'Gardenia Hills 3-Zimmer', 'Gardenia Hills Einheitenpaket', 'Gardenia Hills Projekt',
   'Gardenia Hills Studios', 'Grundstueck Sonnenstrand 28000', 'Haus Burgas 120000',
   'Haus Einbeck 75000', 'Haus Rhodopen 45000', 'Investorenpaket 10 Units',
   'Investorenpaket 20 Units', 'Investorenpaket 3 Studios', 'Investorenpaket 5 Units',
   'Robinson Beach 2-Zimmer', 'Robinson Beach 3-Zimmer', 'Robinson Beach Projekt',
   'Studio A.202 Gardenia Hills', 'Studio A.203 Gardenia Hills', 'Studio B.401 Gardenia Hills',
   'Studio Burgas 35000', 'Studio C.202 Gardenia Hills', 'Studio H.202 Gardenia Hills',
   'Studio Varna 29000', 'Wohnung A.201 Gardenia Hills', 'Wohnung A.204 Gardenia Hills',
   'Wohnung Nessebar 55000'].forEach(function (o) { OBJEKT[o] = 1; });

  function granted() {
    try {
      var c = w.localStorage;
      return c.getItem('bgk_analytics_consent') === 'granted' || c.getItem('bgm_analytics_consent') === 'granted';
    } catch (e) { return false; }
  }

  function marktLanding(u) {
    var x = new URL(u);
    if (x.origin !== w.location.origin || x.username || x.password) { return ''; }
    var out = new URLSearchParams(), seen = {}, all = {};
    x.searchParams.forEach(function (v, k) { (all[k] = all[k] || []).push(v); });
    x.searchParams.forEach(function (v, k) {
      if (seen[k] || !MK.hasOwnProperty(k)) { return; }
      seen[k] = 1;
      var vs = all[k];
      for (var i = 1; i < vs.length; i++) { if (vs[i] !== vs[0]) { return; } }   // conflicting repeats: dropped
      if (MK[k].test(vs[0])) { out.append(k, vs[0]); }      // same serialisation as the site's own URL handling
    });
    var qs = out.toString();
    return x.origin + x.pathname + (qs ? '?' + qs : '');
  }

  /** Same-site URL reduced to path + approved query; '' if unusable. */
  function cleanLanding(u) {
    try {
      if (typeof u !== 'string' || !/^https?:\/\//i.test(u)) { return ''; }
      var G = w.BGKAttributionGuard;
      if (G && G.cleanUrl) { return G.cleanUrl(u, 'landing') || ''; }
      return marktLanding(u);
    } catch (e) { return ''; }
  }

  /** { kind: 'internal' | 'brand' | 'external' | 'none', value } — value is an origin with '/'. */
  function classify(u) {
    try {
      if (!u) { return { kind: 'none', value: '' }; }
      var x = new URL(String(u));
      var site = String(w.location.hostname).replace(/^www\./, ''), host = String(x.hostname).replace(/^www\./, '');
      if (x.origin === w.location.origin || host === site) { return { kind: 'internal', value: x.origin + '/' }; }
      if (x.protocol !== 'https:' || x.port || x.username || x.password) { return { kind: 'none', value: '' }; }
      if (OWN.hasOwnProperty(x.hostname)) { return { kind: 'brand', value: 'https://' + x.hostname + '/' }; }
      if (EXT.hasOwnProperty(x.hostname)) { return { kind: 'external', value: 'https://' + x.hostname + '/' }; }
      return { kind: 'none', value: '' };
    } catch (e) { return { kind: 'none', value: '' }; }
  }

  // Read inside the handler only, never published. In capture mode the guard leaves document.referrer as is.
  function currentReferrer() { try { return d.referrer || ''; } catch (e) { return ''; } }

  function ssHas(k) { try { return !!w.sessionStorage.getItem(k); } catch (e) { return true; } }
  function ssSet(k, v) { try { w.sessionStorage.setItem(k, v); } catch (e) {} }

  function capture() {
    if (ROLE !== 'capture' || !granted()) { return; }
    if (ssHas('bg_first_touch_v1')) { return; }            // an existing first touch is never replaced
    var ref = classify(currentReferrer());
    if (ref.kind === 'internal') {                         // not the entry page and nothing recorded: unknown
      ssSet('bg_first_touch_v1', JSON.stringify({ landing_page: '', referrer: '', created_at: new Date().toISOString(),
        cid: '', campaign: '', cluster: '', utm_source: '', utm_medium: '', utm_campaign: '', utm_content: '', utm_term: '' }));
      return;
    }
    var lp = cleanLanding(String(w.location.href));
    if (!lp) { return; }
    var q; try { q = new URL(lp).searchParams; } catch (e) { return; }
    function g(k) { return q.get(k) || ''; }
    if (!ssHas('bg_first_touch_v1')) {
      ssSet('bg_first_touch_v1', JSON.stringify({
        landing_page: lp,
        referrer: (ref.kind === 'external' || ref.kind === 'brand') ? ref.value : '',
        created_at: new Date().toISOString(),
        cid: g('cid') || g('content_id'),
        campaign: g('campaign') || g('utm_campaign'),
        cluster: g('cluster') || g('cluster_id'),
        utm_source: g('utm_source'), utm_medium: g('utm_medium'), utm_campaign: g('utm_campaign'),
        utm_content: g('utm_content'), utm_term: ''
      }));
    }
    if (!ssHas('bgm_landing_url')) { ssSet('bgm_landing_url', lp); }
    if (!ssHas('bg_first_touch_src_v1')) { ssSet('bg_first_touch_src_v1', JSON.stringify({ source_cid: g('source'), lang: g('lang') })); }
  }

  if (ROLE === 'capture') {
    capture();
    d.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (a) { capture(); }
    }, true);
    w.addEventListener('pagehide', capture);
  }

  w.BGAttributionTouch = { version: 'p260-r3', role: ROLE, granted: granted, classify: classify,
                           cleanLanding: cleanLanding, capture: capture,
                           validParam: function (k, v) { return MK.hasOwnProperty(k) && MK[k].test(String(v)); } };
})(window, document);
