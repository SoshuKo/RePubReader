"""Render public, edited articles. Original working texts are not build inputs."""
import json
import re
from html import escape
from urllib.parse import quote

GROUPS = (
    ('valaria', 'ヴァラリア諸語', '北・南・東・西の四つを見比べる。', ('valaria', 'south-valaria', 'lotraz', 'lefal')),
    ('udulug', 'ウドゥルグ・ラプログ語族', '同じ語族のうち、異なる系統に属する二つの言語。', ('nigra', 'nyaugatil')),
    ('tinebris', 'トラヴ＝テルモー語派', '同じ語派の三つの言語。文の組み立て方にも違いがある。', ('germania', 'metia', 'trini')),
    ('more', '地域差・方言', '一つの言語の中で、地域によってどう形が変わるかをたどる。', ('aldia',)),
)
BASE = 'https://soshuko.github.io/RePubReader/'
D_PATH = 'languages/dictionary/index.html'
G_PATH = 'languages/grammar/index.html'
H_PATH = 'languages/index.html'
ICON = 'assets/images/言語アイコン.png'
SKIP = '<a class="atlas-skip" href="#main">本文へ</a>'
SEARCH_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></svg>'
BOOK_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M12 5a7 7 0 0 0-7-1H3v15h2a8 8 0 0 1 7 1 8 8 0 0 1 7-1h2V4h-2a7 7 0 0 0-7 1Zm0 0v15M6 8h3m-3 4h3m6-4h3m-3 4h3"/></svg>'
ART = '''<figure class="atlas-hero-figure" aria-label="文字と意味を結ぶ図案">
<svg viewBox="0 0 440 310" role="img" aria-label="さまざまな文字を結ぶネットワーク">
<defs><pattern id="paper-grid" width="19" height="19" patternUnits="userSpaceOnUse"><path d="M19 0H0v19" fill="none" stroke="#99dacc" stroke-opacity=".22"/></pattern></defs>
<rect x="7" y="11" width="426" height="288" rx="20" fill="url(#paper-grid)" stroke="#639993"/>
<g fill="none" stroke="#91bdb4"><circle cx="218" cy="152" r="110" stroke-dasharray="2 6"/><circle cx="218" cy="152" r="80"/><path d="M218 30v244M48 152h340" opacity=".4"/><path d="M218 152 111 87m107 65 116-70m-116 70 105 71m-105-71-106 80" stroke-dasharray="6 5"/></g>
<g fill="#1c4850" stroke="#a5cfbd"><circle cx="111" cy="87" r="27"/><circle cx="334" cy="82" r="27"/><circle cx="323" cy="223" r="27"/><circle cx="112" cy="232" r="27"/></g>
<g text-anchor="middle" fill="#fcf8e7" font-size="21" font-family="Georgia,serif"><text x="111" y="94">ï</text><text x="334" y="89">я</text><text x="323" y="230">ن</text><text x="112" y="239">ə</text></g>
<circle cx="218" cy="152" r="45" fill="#e6c877"/><circle cx="218" cy="152" r="38" fill="none" stroke="#405b52"/>
<text x="218" y="160" fill="#143337" font-size="22" font-family="serif" font-weight="bold" text-anchor="middle">言 語</text>
<path d="M26 39h15m-7-7v14M399 270h15m-7-7v14" stroke="#e6c877" stroke-width="1.6"/></svg>
<figcaption>文字から、ことばの世界へ</figcaption></figure>'''


def e(value):
    return escape(str(value), quote=True)


def href(prefix, path):
    return prefix + quote(path, safe='/#?=&')


def grammar_path(id_):
    return f'languages/grammar/{id_}.html'


def dictionary_path(id_):
    return f'{D_PATH}?lang={id_}'


def header(prefix, active):
    links = [('言語案内', H_PATH, 'home'), ('横断辞書', D_PATH, 'dictionary'), ('文法', G_PATH, 'grammar')]
    return '<header class="atlas-bar"><div class="atlas-container atlas-bar-inner">' + \
        f'<a class="atlas-brand" href="{prefix}index.html">RePubS</a><nav aria-label="言語案内">' + ''.join(
            f'<a href="{href(prefix, url)}"{" aria-current=\"page\"" if p == active else ""}>{name}</a>' for name, url, p in links
        ) + '</nav></div></header>'


def crumbs(prefix, items):
    return '<nav class="atlas-crumb" aria-label="パンくずリスト">' + '<span aria-hidden="true">›</span>'.join(
        f'<a href="{href(prefix, url)}">{e(name)}</a>' if i < len(items)-1 else f'<span aria-current="page">{e(name)}</span>'
        for i, (name,url) in enumerate(items)) + '</nav>'


def shell(path, title, desc, body, nav, active):
    prefix = '../'*path.count('/')
    full = f'{title} | RePubS'
    canonical = BASE+quote(path)
    info = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i,"name":name,"item":BASE+quote(url)} for i,(name,url) in enumerate(nav,1)]}
    ld = json.dumps(info, ensure_ascii=False).replace('<','\\u003c')
    return f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(full)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{canonical}">
<meta property="og:type" content="website"><meta property="og:title" content="{e(full)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{BASE+quote(ICON)}">
<link rel="icon" href="{href(prefix,ICON)}"><link rel="stylesheet" href="{prefix}languages/atlas.css">
<script type="application/ld+json">{ld}</script></head>
<body>{SKIP}{header(prefix,active)}<main class="atlas-container" id="main" tabindex="-1">{crumbs(prefix,nav)}{body}</main>
<footer class="atlas-footer"><div class="atlas-container"><span>RePubS · 亜空世界の言語</span><a href="{prefix}index.html">RePubSのトップへ</a></div></footer></body></html>
'''


def routes(prefix):
    items = [(D_PATH, SEARCH_ICON, 'ことばを引く', '日本語や見出し語で、言語をまたいで検索。'), (G_PATH, BOOK_ICON, '文法を読む', '発音・表記・語順を、実際の語や例文で読む。')]
    return '<div class="atlas-paths">' + ''.join(
        f'<a class="atlas-path" href="{href(prefix,path)}"><span class="atlas-path-icon">{icon}</span><span><strong>{label} <span aria-hidden="true">↗</span></strong><small>{sub}</small></span></a>'
        for path, icon, label, sub in items) + '</div>'


def cards(groups, prefix, grammar=False):
    parts=[]
    for id_, name, desc, languages in groups:
        grid=[]
        for data in languages:
            slug=data['id']
            native=f'<span class="atlas-native" dir="auto">{e(data["native"])}</span>' if data.get('native') else ''
            note=data.get('teaser') or '・'.join(f[1] for f in data['facts'][:1])
            if grammar:
                note=f'{len(data["sections"])}章' + (' ／ '+note if note else '')
            grid.append(f'<article class="atlas-card"><h4><a href="{href(prefix,grammar_path(slug))}">{e(data["name"])}</a></h4>{native}<p>{e(note)}</p><div class="atlas-card-links"><a href="{href(prefix,grammar_path(slug))}" aria-label="{e(data["name"])}の文法を読む">文法を読む</a><a href="{href(prefix,dictionary_path(slug))}" aria-label="{e(data["name"])}の辞書を引く">辞書を引く</a></div></article>')
        parts.append(f'<section class="atlas-group" data-group="{id_}" aria-labelledby="{id_}-title"><div><h3 id="{id_}-title"><span class="atlas-group-mark" aria-hidden="true"></span>{name}</h3><p class="atlas-group-note">{desc}</p></div><div class="atlas-cards">{"".join(grid)}</div></section>')
    return ''.join(parts)


def chapter(data,i):
    title=e(data['title'])
    lead=f'<p class="chapter-lead">{e(data["intro"])}</p>' if data.get('intro') else ''
    paragraphs=''.join(f'<p>{e(p)}</p>' for p in data.get('paragraphs',[]))
    tables=[]
    for j,t in enumerate(data.get('tables',[])):
        th=''.join(f'<th scope="col">{e(cell)}</th>' for cell in t['headers'])
        rows=''.join('<tr>'+''.join(f'<td dir="auto">{e(cell)}</td>' for cell in row)+'</tr>' for row in t['rows'])
        cid=f'{data["id"]}-table-{j}'
        tables.append(f'<div class="atlas-table-wrap" role="region" aria-labelledby="{cid}" tabindex="0"><table class="atlas-table"><caption id="{cid}">{e(t["caption"])}</caption><thead><tr>{th}</tr></thead><tbody>{rows}</tbody></table></div>')
    examples=[]
    for ex in data.get('examples',[]):
        note=f'<small>{e(ex["note"])}</small>' if ex.get('note') else ''
        examples.append(f'<figure><blockquote dir="auto">{e(ex["form"])}</blockquote><figcaption>{e(ex["meaning"])}{note}</figcaption></figure>')
    ex='<div class="atlas-examples">' + ''.join(examples) + '</div>' if examples else ''
    ci=e(data['id'])
    return f'<section id="{ci}" aria-labelledby="{ci}-title"><span class="atlas-section-no">第{i}章</span><h2 id="{ci}-title">{title}</h2>{lead}{paragraphs}{"".join(tables)}{ex}</section>'


def grammar_article(data):
    id_=data['id']
    name=e(data['name'])
    prefix='../../'
    native=f'<span class="atlas-native" dir="auto">{e(data["native"])}</span>' if data.get('native') else ''
    facts=''.join(f'<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>' for k,v in data['facts'])
    toc=''.join(f'<li><a href="#{e(s["id"])}">{e(s["title"])}</a></li>' for s in data['sections'])
    chapters=''.join(chapter(s,i) for i,s in enumerate(data['sections'],1))
    return f'''<header class="atlas-intro"><span class="atlas-eyebrow">言語別の文法</span><h1>{name}の文法</h1>{native}<p>{e(data['intro'])}</p><dl class="atlas-facts">{facts}</dl><div class="atlas-buttons"><a class="atlas-action primary" href="#{e(data['sections'][0]['id'])}">第1章から読む</a><a class="atlas-action" href="{href(prefix,dictionary_path(id_))}">{name}の辞書を引く</a></div></header>
<div class="atlas-book"><nav class="atlas-toc" aria-label="章の一覧"><strong>目次</strong><ol>{toc}</ol></nav><article class="atlas-prose">{chapters}<nav class="atlas-between" aria-label="続けて読む"><a href="index.html">全言語の文法一覧へ</a><a href="{href(prefix,dictionary_path(id_))}">{name}の辞書へ</a></nav></article></div>'''


def redirect(title,target):
    return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)} | RePubS</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="{e(BASE+target)}"><meta http-equiv="refresh" content="0; url=../{e(target)}"></head><body><main><p>このページは移転しました。自動で切り替わらない場合は、<a href="../{e(target)}">{e(title)}を開く</a>。</p></main></body></html>\n'''


def build_language_atlas(root, write):
    docs={}
    groups=[]
    for group, name, desc, slugs in GROUPS:
        group_docs=[]
        for slug in slugs:
            data=json.loads((root/'_language_content'/f'{slug}.json').read_text(encoding='utf-8'))
            if slug!=data['id'] or not data['sections']:
                raise ValueError(f'Invalid language article {slug}')
            anchors=[s['id'] for s in data['sections']]
            if len(set(anchors))!=len(anchors) or any(not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',a) for a in anchors):
                raise ValueError(f'Invalid chapter anchors in {slug}')
            if any(len(r)!=len(t['headers']) for s in data['sections'] for t in s.get('tables',[]) for r in t['rows']):
                raise ValueError(f'Invalid table in {slug}')
            docs[slug]=data
            group_docs.append(data)
        groups.append((group,name,desc,group_docs))
    nav=[('RePubS','index.html'),('亜空世界の言語',H_PATH)]
    intro=f'''<header class="atlas-hero"><div><img class="atlas-original-icon" src="{href('../',ICON)}" width="58" height="58" alt=""><span class="atlas-eyebrow">SUBSPACE WORLD · LANGUAGE ATLAS</span><h1>亜空世界の言語</h1><p>小説や世界設定に出てくる、見慣れないことば。{len(docs)}言語を、日本語から引いたり、文字と文のしくみから読み解いたりできます。</p><div class="atlas-buttons"><a class="atlas-action primary" href="dictionary/index.html">横断辞書を開く</a><a class="atlas-action secondary" href="grammar/index.html">文法を読む</a></div></div>{ART}</header>
<section class="atlas-section" aria-labelledby="entry-title"><h2 id="entry-title">どこから調べますか</h2>{routes('../')}<p class="atlas-try">たとえば、<a href="dictionary/index.html?q=%E6%B0%B4&amp;compare=1">「水」を言語ごとに見比べる</a>。</p></section>
<section class="atlas-section" aria-labelledby="language-title"><h2 id="language-title">言語から探す</h2><p class="atlas-section-lead">資料で系統や地域を確認できるものは、まとめて見比べられます。</p>{cards(groups,'../')}</section>'''
    write(H_PATH,shell(H_PATH,'亜空世界の言語案内・創作言語', '架空世界「亜空世界」の創作言語を紹介。アルディア語、ヴァラリア諸語などの読者向け文法と、言語横断辞書。',intro,nav,'home'))
    nav=nav+[('文法ガイド',G_PATH)]
    grammar_index=f'''<header class="atlas-intro"><span class="atlas-eyebrow">音・文字・文のしくみ</span><h1>文法ガイド</h1><p>文の組み立てから表記の違いまで、例文と表で読めます。言語を選ぶと、章ごとの目次が開きます。</p><a class="atlas-action" href="../dictionary/index.html">単語を引く</a></header>
<section class="atlas-section" aria-labelledby="select-language"><h2 id="select-language">読む言語を選ぶ</h2>{cards(groups,'../../',True)}</section>'''
    write(G_PATH,shell(G_PATH,'創作言語の文法ガイド','亜空世界の創作言語を例文と表で学ぶ。10言語の発音・表記・語順・活用などを、章立てで紹介します。',grammar_index,nav,'grammar'))
    for key,data in docs.items():
        path=grammar_path(key)
        title=data['name']+'の文法'
        desc=data['name']+'の発音・表記と文のしくみを、例文と表で紹介。'+data['intro']
        write(path,shell(path,title,desc,grammar_article(data),nav+[(title,path)],'grammar'))
    for name,title,target in [('karabar-overview.html','亜空世界の言語案内',H_PATH),('fullgrammar.html','文法ガイド',G_PATH),('langdictionary.html','言語横断辞書',D_PATH)]:
        write('言語/'+name,redirect(title,target))
    return [H_PATH,D_PATH,G_PATH]+[grammar_path(k) for k in docs]
