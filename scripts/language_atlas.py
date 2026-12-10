"""Render public, edited articles. Original working texts are not build inputs."""
import hashlib
import json
import re
from html import escape
from urllib.parse import quote

GROUPS = (
    ('valaria', 'ヴァラリア諸語', ('valaria', 'south-valaria', 'lotraz', 'lefal')),
    ('udulug', 'ウドゥルグ・ラプログ語族', ('nigra', 'nyaugatil')),
    ('tinebris', 'トラヴ＝テルモー語派', ('germania', 'metia', 'trini')),
    ('more', '地域差・方言', ('aldia',)),
)
BASE = 'https://soshuko.github.io/RePubReader/'
D_PATH = 'languages/dictionary/index.html'
G_PATH = 'languages/grammar/index.html'
H_PATH = 'languages/index.html'
ICON = 'assets/images/言語アイコン.png'
SKIP = '<a class="skip-link" href="#main">本文へ移動</a>'
THEME = "<script>try{const t=JSON.parse(localStorage.getItem('repub-reader-settings-v2')||'{}').theme;if(['light','paper','gray','dark'].includes(t))document.documentElement.dataset.theme=t}catch{}</script>"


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
    return '<header class="site-header atlas-header">' + \
        f'<a class="wordmark" href="{prefix}index.html">RePubS</a><nav aria-label="言語案内">' + ''.join(
            f'<a href="{href(prefix, url)}"{" aria-current=\"page\"" if p == active else ""}>{name}</a>' for name, url, p in links
        ) + '</nav></header>'


def crumbs(prefix, items):
    return '<nav class="atlas-crumb" aria-label="パンくずリスト">' + '<span aria-hidden="true">›</span>'.join(
        f'<a href="{href(prefix, url)}">{e(name)}</a>' if i < len(items)-1 else f'<span aria-current="page">{e(name)}</span>'
        for i, (name,url) in enumerate(items)) + '</nav>'


def shell(path, title, desc, body, nav, active, versions):
    prefix = '../'*path.count('/')
    full = f'{title} | RePubS'
    more = (f'<link rel="stylesheet" href="dictionary.css?v={versions["dictionary"]}">'
            '<script src="search.js" defer></script><script src="dictionary.js" defer></script>' if active=="dictionary" else '')
    canonical = BASE+quote(path)
    info = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i,"name":name,"item":BASE+quote(url)} for i,(name,url) in enumerate(nav,1)]}
    ld = json.dumps(info, ensure_ascii=False).replace('<','\\u003c')
    return f'''<!doctype html>
<html lang="ja" class="atlas-document"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(full)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{canonical}">
<meta property="og:type" content="website"><meta property="og:title" content="{e(full)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{BASE+quote(ICON)}">
<meta name="theme-color" content="#f7f7f5"><link rel="icon" href="{href(prefix,ICON)}">
<link rel="stylesheet" href="{prefix}assets/reader/reader.css?v={versions['reader']}">
<link rel="stylesheet" href="{prefix}languages/atlas.css?v={versions['atlas']}">{more}{THEME}
<script type="application/ld+json">{ld}</script></head>
<body class="atlas-page">{SKIP}{header(prefix,active)}<main class="work-page atlas-content" id="main" tabindex="-1">{crumbs(prefix,nav)}{body}</main>
<footer class="site-footer atlas-footer"><a href="{prefix}index.html">RePubS</a><a href="{prefix}site-status.html">サイトの更新情報</a></footer></body></html>
'''


def language_list(groups, prefix, grammar=False):
    parts=[]
    for name, languages in groups:
        rows=[]
        for data in languages:
            slug=data['id']
            name_escaped=e(data['name'])
            native=f' <span class="muted small" dir="auto">{e(data["native"])}</span>' if data.get('native') else ''
            count=f' <span class="muted small">{len(data["sections"])}章</span>' if grammar else ''
            link=f'<a href="{href(prefix,grammar_path(slug))}" aria-label="{name_escaped}の文法を読む">{name_escaped}</a>'
            dictionary=f'<a href="{href(prefix,dictionary_path(slug))}" aria-label="{name_escaped}の辞書を引く">辞書</a>'
            rows.append(f'<li><span>{link}{native}{count}</span>{dictionary}</li>')
        parts.append(f'<li><h3>{name}</h3><ul class="atlas-language-list">{"".join(rows)}</ul></li>')
    return '<ul class="atlas-language-groups">' + ''.join(parts) + '</ul>'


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
    return f'<section id="{ci}" aria-labelledby="{ci}-title"><h2 id="{ci}-title">第{i}章　{title}</h2>{lead}{paragraphs}{"".join(tables)}{ex}</section>'


def grammar_article(data):
    id_=data['id']
    name=e(data['name'])
    prefix='../../'
    native=f'<span class="muted small" dir="auto">{e(data["native"])}</span>' if data.get('native') else ''
    facts=''.join(f'<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>' for k,v in data['facts'])
    toc=''.join(f'<li><a href="#{e(s["id"])}">{e(s["title"])}</a></li>' for s in data['sections'])
    chapters=''.join(chapter(s,i) for i,s in enumerate(data['sections'],1))
    return f'''<header class="atlas-intro"><h1>{name}の文法</h1>{native}<p>{e(data['intro'])}</p><dl class="atlas-facts">{facts}</dl><div class="atlas-buttons"><a class="primary-link" href="{href(prefix,dictionary_path(id_))}">{name}の辞書を引く</a></div></header>
<div class="atlas-book"><nav class="atlas-toc" aria-label="章の一覧"><h2 class="toc-heading">目次</h2><ol>{toc}</ol></nav><article class="atlas-prose">{chapters}<nav class="atlas-between" aria-label="続けて読む"><a href="index.html">全言語の文法一覧へ</a><a href="{href(prefix,dictionary_path(id_))}">{name}の辞書へ</a></nav></article></div>'''


def redirect(title,target):
    return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)} | RePubS</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="{e(BASE+target)}"><meta http-equiv="refresh" content="0; url=../{e(target)}"></head><body><main><p>このページは移転しました。自動で切り替わらない場合は、<a href="../{e(target)}">{e(title)}を開く</a>。</p></main></body></html>\n'''


def build_language_atlas(root, write):
    docs={}
    groups=[]
    for _, name, slugs in GROUPS:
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
        groups.append((name,group_docs))
    versions={
        'reader':hashlib.sha256(b''.join((root/'assets'/'reader'/name).read_bytes()
                        for name in ('reader.css','reader.js','routing.js','catalog.js'))).hexdigest()[:12],
        'atlas':hashlib.sha256((root/'languages'/'atlas.css').read_bytes()).hexdigest()[:12],
        'dictionary':hashlib.sha256((root/'languages'/'dictionary'/'dictionary.css').read_bytes()).hexdigest()[:12],
    }
    nav=[('RePubS','index.html'),('亜空世界の言語',H_PATH)]
    intro=f'''<header class="atlas-intro"><h1 class="atlas-icon-heading"><img src="{href('../',ICON)}" width="40" height="40" alt="">亜空世界の言語</h1>
<p class="reader-intro">{len(docs)}言語の辞書と文法を掲載しています。</p>
<div class="atlas-buttons"><a class="primary-link" href="dictionary/index.html">横断辞書</a><a class="primary-link" href="grammar/index.html">文法ガイド</a></div></header>
<section aria-labelledby="language-title"><h2 class="toc-heading" id="language-title">言語一覧</h2>{language_list(groups,'../')}</section>'''
    write(H_PATH,shell(H_PATH,'亜空世界の言語案内・創作言語', '架空世界「亜空世界」の創作言語を紹介。アルディア語、ヴァラリア諸語などの読者向け文法と、言語横断辞書。',intro,nav,'home',versions))
    dict_source=(root/'_language_content'/'dictionary.html').read_text(encoding='utf-8')
    write(D_PATH,shell(D_PATH,'言語横断辞書','亜空世界の創作言語を語形、発音、日本語の意味で横断検索。アルディア語やヴァラリア語など10言語を掲載。',dict_source,nav+[('横断辞書',D_PATH)],'dictionary',versions))
    nav=nav+[('文法ガイド',G_PATH)]
    grammar_index=f'''<header class="atlas-intro"><h1>文法ガイド</h1><p class="reader-intro">言語を選ぶと、発音・表記・文の組み立てを章ごとに読めます。</p></header>
<section aria-labelledby="select-language"><h2 class="toc-heading" id="select-language">言語一覧</h2>{language_list(groups,'../../',True)}</section>'''
    write(G_PATH,shell(G_PATH,'創作言語の文法ガイド','亜空世界の創作言語を例文と表で学ぶ。10言語の発音・表記・語順・活用などを、章立てで紹介します。',grammar_index,nav,'grammar',versions))
    for key,data in docs.items():
        path=grammar_path(key)
        title=data['name']+'の文法'
        desc=data['name']+'の発音・表記と文のしくみを、例文と表で紹介。'+data['intro']
        write(path,shell(path,title,desc,grammar_article(data),nav+[(title,path)],'grammar',versions))
    for name,title,target in [('karabar-overview.html','亜空世界の言語案内',H_PATH),('fullgrammar.html','文法ガイド',G_PATH),('langdictionary.html','言語横断辞書',D_PATH)]:
        write('言語/'+name,redirect(title,target))
    return [H_PATH,D_PATH,G_PATH]+[grammar_path(k) for k in docs]
