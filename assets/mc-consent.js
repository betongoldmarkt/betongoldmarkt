/* Beton Gold Markt · consent control.
   Default state is denied. Analytics load only after an affirmative choice.
   Technical behaviour mirrors the verified Kapital gate; no Kapital text,
   branding, identifiers, links or contact details are used here. */
(function () {
  var KEY = 'bgm_analytics_consent';           // Markt-specific storage key
  var el  = document.getElementById('mc-consent');
  var GA4 = el ? el.getAttribute('data-ga4') : null;
  var MET = el ? el.getAttribute('data-metricool') : null;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function granted() { return read() === 'granted'; }
  function decided() { var v = read(); return v === 'granted' || v === 'denied'; }

  // COMMERCIAL_R1 (Registry §279): attribution keys that the Markt collectors write only with
  // analytics consent (attribution-touch.js, markt.js / lead-capture.js, attribution.js). They live
  // in this tab's sessionStorage and are removed whenever consent is not granted, so an earlier
  // source can never come back after a later re-grant. Form fields and other data are not touched.
  var ATTR_SESSION = ['bg_first_touch_v1', 'bg_first_touch_src_v1', 'bgm_landing_url', 'bgm_first_touch', 'bgm_landing_search'];
  function purgeAttribution() {
    for (var i = 0; i < ATTR_SESSION.length; i++) { try { sessionStorage.removeItem(ATTR_SESSION[i]); } catch (e) {} }
  }
  function purgeUnlessGranted() { if (!granted()) purgeAttribution(); }

  function loadGA4() {
    if (!GA4 || window.__bgm_ga4) return;
    window.__bgm_ga4 = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = window.gtag || gtag;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4);
    s.onerror = function () { window.__bgm_ga4 = false; };   // asset unavailable: stay off
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA4);
  }

  function loadMetricool() {
    if (!MET || window.__bgm_met) return;
    window.__bgm_met = true;
    var s = document.createElement('script');
    s.type = 'text/javascript';
    s.src = 'https://tracker.metricool.com/resources/be.js';
    s.onerror = function () { window.__bgm_met = false; };   // asset unavailable: stay off
    s.onload = function () {
      try { if (window.beTracker) window.beTracker.t({ hash: MET }); } catch (e) {}
    };
    document.head.appendChild(s);
  }

  function loadAnalytics() { loadGA4(); loadMetricool(); }

  function show() { if (el) { el.hidden = false; el.setAttribute('aria-hidden', 'false'); } }
  function hide() { if (el) { el.hidden = true;  el.setAttribute('aria-hidden', 'true'); } }

  function bindWithdraw() {
    var btn = document.getElementById('mc-consent-revoke');
    var out = document.getElementById('mc-consent-status');
    if (!btn) return;
    btn.addEventListener('click', function () {
      clear();
      purgeAttribution();
      show();
      if (out) out.textContent = 'Ihre Auswahl wurde zurückgesetzt. Bitte entscheiden Sie erneut. Bis dahin werden keine Analyse-Dienste geladen.';
    });
  }

  // Buttons are bound on every page: after a withdrawal the banner is shown again on the same
  // page, and the choice made there must take effect.
  function bindChoice() {
    var ok = document.getElementById('mc-consent-accept');
    var no = document.getElementById('mc-consent-deny');
    if (ok) ok.addEventListener('click', function () { write('granted'); hide(); loadAnalytics(); });
    if (no) no.addEventListener('click', function () { write('denied'); purgeAttribution(); hide(); });
  }

  function init() {
    purgeUnlessGranted();
    bindWithdraw();
    bindChoice();
    if (granted()) { loadAnalytics(); hide(); return; }
    if (decided())  { hide(); return; }          // denied: nothing loads
    show();
  }

  // Withdrawal or refusal in another tab: this tab's keys go too, before any later re-grant.
  try {
    window.addEventListener('storage', function (e) { if (!e || e.key === KEY || e.key === null) purgeUnlessGranted(); });
    window.addEventListener('pageshow', purgeUnlessGranted);   // page restored from the back/forward cache
  } catch (e) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
