/* Measure only fixed actions. Never read source code, output, or search fields. */
(() => {
  'use strict';
  if (!window.__repubAnalytics) return;
  const actions = new Set([
    'alpess_playground_open', 'alpess_run_click',
    'alpess_reference_open', 'alpess_lexicon_open'
  ]);
  document.addEventListener('click', event => {
    const action = event.target.closest?.('[data-alpess-event]')?.dataset.alpessEvent;
    if (actions.has(action)) window.gtag('event', action);
  }, {capture: true, passive: true});
})();
