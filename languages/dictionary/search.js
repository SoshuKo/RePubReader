(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RepubDictionary = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const translit = Object.freeze({ 'ß':'ss', 'ø':'o', 'æ':'ae', 'œ':'oe', 'ð':'d', 'þ':'th', 'ł':'l', 'ı':'i' });
  function normalize(text) {
    return String(text ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
      .replace(/[’‘ʼ]/g, "'");
  }
  function fold(text) {
    return normalize(text).replace(/[ßøæœðþłı]/g, c => translit[c])
      .normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
      .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-0x60));
  }
  function meaningTokens(gloss) {
    const fields=[];
    let depth=0, chunk='';
    for(const ch of String(gloss)){
      if ('（(【〔「『［['.includes(ch)) depth++;
      if (!depth && /[、，,；;・／/]/u.test(ch)) {
        if(chunk.trim())fields.push(chunk.trim());
        chunk='';
        continue;
      }
      if ('）)】〕」』］]'.includes(ch) && depth) depth--;
      chunk+=ch;
    }
    if(chunk.trim())fields.push(chunk.trim());
    return fields;
  }
  function bareMeaning(value) {
    return normalize(value).replace(/\s*\([^()]*\)$/u, '').trim();
  }
  function buildRecord(lang, fields) {
    const [head, gloss, ipa='', kana='', native='', tag='', section='', note='', root='', formed=''] = fields;
    const meanings=meaningTokens(gloss);
    return {lang, head, gloss, ipa, kana, native, tag, section, note, root, formed, meanings,
      exactForms:[head,native,kana,ipa].flatMap(value => value ? [value,...value.split(/[／/]/u)] : [])
        .map(fold).filter(Boolean),
      bareMeanings:meanings.map(bareMeaning),
      comparable:new Set([...meanings.map(normalize),...meanings.map(bareMeaning),normalize(gloss)]),
      searchable:[head,native,kana,ipa,gloss,root,formed,note].filter(Boolean).map(fold)
    };
  }
  function score(entry, query, compare) {
    const q=normalize(query);
    if(!q)return 0;
    if(compare) return entry.comparable.has(q)?0:-1;
    const f=fold(q);
    if(normalize(entry.head)===q || (entry.native && normalize(entry.native)===q))return 0;
    if(entry.comparable.has(q))return 1;
    if(entry.exactForms.includes(f))return 2;
    if(entry.exactForms.some(s=>s.startsWith(f)))return 3;
    if(entry.bareMeanings.some(s=>s.startsWith(q)))return 4;
    if(entry.searchable.some(s=>s.includes(f)))return 5;
    return -1;
  }
  function readUrl(url) {
    const q=(url.searchParams.get('q') || '').slice(0,128);
    const candidate=url.searchParams.get('lang') || '';
    const lang=/^[a-z][a-z-]{0,30}$/.test(candidate)?candidate:'';
    return {q,lang,compare:url.searchParams.get('compare')==='1'};
  }
  function writeUrl(url, state) {
    const next=new URL(url);
    for(const [key,value] of Object.entries({q:state.q.trim(),lang:state.lang,compare:state.compare?'1':''})){
      if(value)next.searchParams.set(key,value);else next.searchParams.delete(key);
    }
    return next;
  }
  function coinageUrl(config, meaning, language) {
    const next=new URL(config.formUrl);
    next.searchParams.set('usp','pp_url');
    if(meaning.trim())next.searchParams.set(config.meaningEntry,meaning.trim().slice(0,128));
    if(language)next.searchParams.set(config.languageEntry,language);
    return next;
  }
  return Object.freeze({normalize,fold,meaningTokens,buildRecord,score,readUrl,writeUrl,coinageUrl});
});
