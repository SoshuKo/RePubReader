/* RePubS: use the existing GA4 stream; do not track draft pages or free-text inputs. */
(() => {
  'use strict';
  const id = 'G-NNPH1HB9GD';
  const root = '/RePubReader/';
  if (location.origin !== 'https://soshuko.github.io' || !location.pathname.startsWith(root)
      || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'
      || window.__repubAnalytics) return;
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const here = new URL(canonical || location.href);
  if (here.origin !== location.origin || !here.pathname.startsWith(root)) return;
  here.hash = ''; here.search = '';
  // Query strings are not sent. Preserve established discovery channels explicitly.
  const search = new URL(location.href).searchParams;
  const sources = new Set(['x','twitter','note','youtube','discord','wiki','pixiv']);
  const mediums = new Set(['social','referral','video','community','organic']);
  const source = search.get('utm_source')?.toLowerCase();
  const medium = search.get('utm_medium')?.toLowerCase();
  if (sources.has(source)) here.searchParams.set('utm_source', source);
  if (mediums.has(medium)) here.searchParams.set('utm_medium', medium);
  let referrer = '';
  try {
    const ref = new URL(document.referrer);
    if (ref.protocol === 'https:' || ref.protocol === 'http:') referrer = ref.origin + '/';
  } catch {}
  window.__repubAnalytics = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  const page = {page_location: here.href, page_referrer: referrer};
  window.gtag('js', new Date());
  window.gtag('set', page);
  window.gtag('config', id, {
    ...page,
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  document.addEventListener('click', event => {
    if (event.target.closest?.('#finish-next')) {
      window.gtag('event', 'episode_finish', page);
      return;
    }
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    const name = link.matches('.community-discord') && url.hostname === 'discord.gg' ? 'discord_invite_click'
      : link.matches('.community-wiki') && url.hostname === 'subspaceworld.miraheze.org' ? 'official_wiki_click'
      : url.origin === location.origin && url.pathname === root+'languages/dictionary/index.html' ? 'dictionary_open'
      : link.matches('[data-start]') && url.origin === location.origin ? 'reading_start'
      : link.matches('[data-episode-next]') && url.origin === location.origin ? 'reading_next' : '';
    if (name) window.gtag('event', name, page);
  }, {capture: true, passive: true});
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.append(tag);
})();
