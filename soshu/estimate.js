(function () {
  'use strict';
  const prices = Object.freeze({ vocabulary: 300, full: 1000, compilation: 500, word: 3, dialect: 300, sister: 500, proto: 500, glyph: 10, fontBase: 500, fontGlyph: 30, webDictionary: 500, webGrammar: 500, webSet: 800, minimum: 500 });
  function count(value, max = 1000000) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.floor(n))) : 0;
  }
  function estimate(v) {
    const plan = ['vocabulary', 'full', 'compilation'].includes(v.plan) ? v.plan : 'full';
    const qty = Math.max(1, count(v.languages));
    const fontCount = count(v.fonts);
    const rows = [
      ['基本制作料', prices[plan] * qty],
      ['語彙・祖形制作', prices.word * count(v.words)],
      ['方言', prices.dialect * count(v.dialects)],
      ['姉妹言語', prices.sister * count(v.sisters)],
      ['祖語の再構・設計', prices.proto * count(v.protos)],
      ['独自文字の設計', prices.glyph * count(v.glyphs)],
      ['フォント制作', fontCount ? prices.fontBase * fontCount + prices.fontGlyph * count(v.fontGlyphs) : 0],
      ['Web辞書', prices.webDictionary * count(v.dictionaries)],
      ['Web文法書', prices.webGrammar * count(v.grammars)],
      ['Web辞書・文法書セット', prices.webSet * count(v.webSets)]
    ];
    const subtotal = rows.reduce((sum, row) => sum + row[1], 0);
    const discount = v.free ? 100 : count(v.discount, 99);
    const discounted = Math.round(subtotal * (100 - discount) / 100);
    const total = v.free ? 0 : Math.max(prices.minimum, discounted);
    if (discount) rows.push(['割引（' + discount + '%）', discounted - subtotal]);
    if (total > discounted) rows.push(['有償取引の最低金額への調整', total - discounted]);
    return { rows, subtotal, total, discount, consultation: !!v.consultation || plan === 'compilation' || !!(count(v.dialects) || count(v.sisters) || count(v.protos)) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { estimate };
  if (typeof document === 'undefined') return;
  const form = document.getElementById('estimate-form');
  if (!form) return;
  const result = document.getElementById('estimate-result');
  const tbody = document.getElementById('estimate-breakdown');
  const total = document.getElementById('estimate-total');
  const note = document.getElementById('estimate-note');
  const copyStatus = document.getElementById('estimate-copy-status');
  const fontGlyphs = form.elements.namedItem('fontGlyphs');
  const discount = form.elements.namedItem('discount');
  const yen = n => n.toLocaleString('ja-JP') + '円';
  let summary = '';
  function render() {
    fontGlyphs.disabled = count(form.elements.namedItem('fonts').value) === 0;
    discount.disabled = form.elements.namedItem('free').checked;
    const data = Object.fromEntries(new FormData(form));
    document.getElementById('estimate-copy-fallback').hidden = true;
    copyStatus.textContent = '';
    if (!form.checkValidity()) {
      total.textContent = '—';
      tbody.replaceChildren();
      note.textContent = '数量は0以上の整数（基本言語数は1以上）で入力してください。';
      summary = '';
      return;
    }
    const e = estimate(data);
    const fragment = document.createDocumentFragment();
    for (const [label, amount] of e.rows) {
      if (!amount && label !== '基本制作料') continue;
      const row = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = label;
      const td = document.createElement('td');
      td.textContent = yen(amount);
      row.append(th, td);
      fragment.append(row);
    }
    tbody.replaceChildren(fragment);
    total.textContent = yen(e.total);
    note.textContent = (e.consultation ? '要相談・最低料金の項目を含みます。表示額は確定見積もりではありません。' : '表示額は概算です。正式な料金は相談後に決定します。') + (data.free || e.discount ? ' 無料・割引は制作者との合意が必要です。' : '');
    const planLabel = { vocabulary: 'プラン1：語彙・命名', full: 'プラン2：音韻・文法・語彙', compilation: '既存言語の編纂・改訂' }[data.plan];
    summary = ['人工言語制作・概算見積もり', planLabel + ' × ' + data.languages,
      '新規語彙・祖形：' + count(data.words) + '語',
      '方言：' + count(data.dialects) + '／姉妹言語：' + count(data.sisters) + '／祖語：' + count(data.protos),
      '独自文字：' + count(data.glyphs) + '字形／フォント：' + count(data.fonts) + '書体（合計' + (count(data.fonts) ? count(data.fontGlyphs) : 0) + '字形）',
      'Web辞書：' + count(data.dictionaries) + '／Web文法書：' + count(data.grammars) + '／セット：' + count(data.webSets),
      ...e.rows.filter(row => row[1]).map(row => row[0] + '：' + yen(row[1])),
      '合計：' + yen(e.total), note.textContent].join('\n');
    copyStatus.textContent = '';
  }
  form.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', () => setTimeout(render, 0));
  document.getElementById('estimate-copy').addEventListener('click', async () => {
    if (!summary) { copyStatus.textContent = '入力内容をご確認ください。'; return; }
    try {
      await navigator.clipboard.writeText(summary);
      copyStatus.textContent = '見積もりをコピーしました。';
    } catch {
      const area = document.getElementById('estimate-copy-fallback');
      area.hidden = false;
      area.value = summary;
      area.focus();
      area.select();
      copyStatus.textContent = '選択した見積もりをコピーしてください。';
    }
  });
  render();
  form.hidden = false;
  result.hidden = false;
})();
