(function(root) {
  'use strict';
  const routes = {
    main: ['karabatan','haropinon','haropinon-2','sknyune','sknyune-2','sknyune-3','senshuraku'],
    all: ['karabatan','haropinon','haropinon-2','robin-footer','alrata','sknyune','tadaima-shoukaichu','villains','sknyune-2','aduin','sknyune-3','maid-of-sun','concealer','sheriff','ura-haropinon','sakura-tsukiyo','automata','senshuraku']
  };
  function complete(book, progress) {
    return !!book?.episodes.length && book.episodes.every(e => progress[e.id]?.done === true);
  }
  function start(book, catalog, progress) {
    if (!book) return null;
    let id = book.start;
    if (book.id === 'haropinon' && complete(catalog.find(b => b.id === 'karabatan'), progress) && !progress['haropinon/ep0']?.done) id = 'haropinon/ep0';
    return book.episodes.find(e => e.id === id) || book.episodes[0];
  }
  function ordered(book) {
    return book.recommended.map(id => book.episodes.find(e => e.id === id)).filter(Boolean);
  }
  function works(book, catalog, route) {
    const selected = routes[route] || routes.main;
    const order = book.hidden ? catalog.filter(b => b.hidden).map(b => b.id) : selected.includes(book.id) ? selected : routes.all;
    const at = order.indexOf(book.id);
    const get = i => i >= 0 && i < order.length ? catalog.find(b => b.id === order[i]) || null : null;
    return {prev: get(at - 1), next: get(at + 1)};
  }
  function episodes(book, episode, catalog, progress, route) {
    const order = ordered(book), at = order.findIndex(e => e.id === episode.id);
    const adjacent = works(book, catalog, route);
    let next = order[at + 1] || null;
    if (episode.id === 'karabatan/ep2' && progress['karabatan/ep0']?.done) next = book.episodes.find(e => e.id === 'karabatan/ep3');
    return {prev: order[at - 1] || null, next: next || start(adjacent.next, catalog, progress), nextWork: next ? book : adjacent.next};
  }
  const api = {routes, complete, start, ordered, works, episodes};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ReaderRouting = api;
})(typeof window === 'undefined' ? globalThis : window);
