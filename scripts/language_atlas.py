"""Render public, edited articles. Original working texts are not build inputs."""
import hashlib
import json
import re
from html import escape
from urllib.parse import quote, urlsplit
from discovery import analytics_tag

GROUPS = (
    ('valaria', 'ヴァラリア語派', ('valaria', 'south-valaria', 'lotraz', 'lefal')),
    ('udulug', 'ウドゥルグ・ラプログ語派', ('nigra', 'nyaugatil')),
    ('tinebris', 'トラヴ＝テルモー語派', ('germania', 'metia', 'trini')),
    ('more', 'アルディア語派', ('aldia',)),
    ('alt-dur', 'アルト・ドゥール語族', ('soran', 'torska', 'durgu', 'tamak')),
    ('nurketo', 'ヌルケト語派', ('nurketo',)),
    ('kelhig', 'ケルヒグ・スマリャフ語派', ('deltai',)),
    ('north-duram', '北ドゥラム語派', ('knyuun',)),
    ('south-duram', '南ドゥラム語派', ('karabar',)),
    ('ishweyen', 'イシュウェイエン語族', ('fokoi', 'riten')),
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
            f'<script src="search.js?v={versions["dict_search"]}" defer></script><script src="dictionary.js?v={versions["dict_js"]}" data-catalog-revision="{versions["dict_catalog"]}" defer></script>' if active=="dictionary" else '')
    analytics = "" if path==D_PATH else versions["analytics"].replace("ASSETROOT/", prefix)
    canonical = BASE+quote(path)
    info = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i,"name":name,"item":BASE+quote(url)} for i,(name,url) in enumerate(nav,1)]}
    ld = json.dumps(info, ensure_ascii=False).replace('<','\\u003c')
    return f'''<!doctype html>
<html lang="ja" class="atlas-document"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(full)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{canonical}">
<meta property="og:type" content="website"><meta property="og:title" content="{e(full)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{canonical}"><meta property="og:image" content="{BASE+quote(ICON)}">
<meta name="theme-color" content="#f7f7f5"><link rel="icon" href="{href(prefix,ICON)}">
<link rel="stylesheet" href="{prefix}assets/reader/reader.css?v={versions['reader']}">
<link rel="stylesheet" href="{prefix}languages/atlas.css?v={versions['atlas']}">{more}{THEME}{analytics}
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
            count=f' <span class="muted small">{sum(len(part["sections"]) for part in data["parts"])}章</span>' if grammar else ''
            link=f'<a href="{href(prefix,grammar_path(slug))}" aria-label="{name_escaped}の文法を読む">{name_escaped}</a>'
            dictionary=f'<a href="{href(prefix,dictionary_path(slug))}" aria-label="{name_escaped}の辞書を引く">辞書</a>'
            rows.append(f'<li><span>{link}{count}</span>{dictionary}</li>')
        parts.append(f'<li><h3>{name}</h3><ul class="atlas-language-list">{"".join(rows)}</ul></li>')
    return '<ul class="atlas-language-groups">' + ''.join(parts) + '</ul>'


def grammar_blocks(content):
    result=[]
    for block in content:
        kind=block['kind']
        if kind=='paragraph':
            result.append(f'<p>{e(block["text"])}</p>')
        elif kind=='heading':
            result.append(f'<h4>{e(block["text"])}</h4>')
        elif kind=='table':
            columns=''.join(f'<th scope="col" dir="auto">{e(c)}</th>' for c in block['headers'])
            rows=''.join('<tr>'+''.join(f'<td dir="auto">{e(c)}</td>' for c in row)+'</tr>' for row in block['rows'])
            result.append(f'<div class="atlas-table-wrap" role="region" aria-label="文法表" tabindex="0"><table class="atlas-table"><thead><tr>{columns}</tr></thead><tbody>{rows}</tbody></table></div>')
        elif kind=='examples':
            rows=''.join('<li>'+''.join(f'<span dir="auto">{e(c)}</span>' for c in row)+'</li>' for row in block['rows'])
            result.append(f'<ul class="atlas-source-rows">{rows}</ul>')
        elif kind=='lines':
            lines=block['lines']
            if lines[0].startswith('〔'):
                paragraphs=''.join(f'<p dir="auto">{e(x)}</p>' for x in lines[1:])
                result.append(f'<figure class="atlas-source-example"><figcaption>{e(lines[0])}</figcaption>{paragraphs}</figure>')
            else:
                paragraphs='<br>'.join(e(line) for line in lines)
                result.append(f'<p>{paragraphs}</p>')
        else:
            raise ValueError(f'Unknown grammar content: {kind}')
    return ''.join(result)


def grammar_article(data):
    id_=data['id']
    name=e(data['name'])
    prefix='../../'
    d_url=href(prefix,dictionary_path(id_))
    native=f'<span class="muted small" dir="auto">{e(data["native"])}</span>' if data.get('native') else ''
    intro=''.join(f'<p>{e(text)}</p>' for text in data['intro'])
    outline=[]
    chapters=[]
    for part in data['parts']:
        idpart=part['id']
        ptitle=e(part['title'])
        links=''.join(f'<li><a href="#{x["id"]}">{e(x["title"])}</a></li>' for x in part['sections'])
        outline.append(f'<li><details><summary>{ptitle}</summary><ul>{links}</ul></details></li>')
        sections=''.join(f'<section class="atlas-source-chapter" id="{x["id"]}" aria-labelledby="{x["id"]}-title"><h3 id="{x["id"]}-title">{e(x["title"])}</h3>{grammar_blocks(x["blocks"])}</section>' for x in part['sections'])
        chapters.append(f'<section class="atlas-source-part" id="{idpart}" aria-labelledby="{idpart}-title"><h2 id="{idpart}-title">{ptitle}</h2>{grammar_blocks(part["blocks"])}{sections}<a href="#grammar-contents" class="small">目次に戻る</a></section>')
    return f'''<header class="atlas-intro"><h1>{name}の文法</h1>{native}<div class="atlas-source-intro">{intro}</div><div class="atlas-buttons"><a class="primary-link" href="{d_url}">{name}の辞書を引く</a></div></header>
<nav class="atlas-toc" id="grammar-contents" aria-label="章の一覧"><h2 class="toc-heading">目次</h2><ul>{"".join(outline)}</ul></nav>
<article class="atlas-prose">{"".join(chapters)}<nav class="atlas-between" aria-label="続けて読む"><a href="index.html">全言語の文法一覧へ</a><a href="{d_url}">{name}の辞書へ</a></nav></article>'''


def redirect(title,target):
    return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(title)} | RePubS</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="{e(BASE+target)}"><meta http-equiv="refresh" content="0; url=../{e(target)}"></head><body><main><p>このページは移転しました。自動で切り替わらない場合は、<a href="../{e(target)}">{e(title)}を開く</a>。</p></main></body></html>\n'''


def coinage_form(root):
    config = root / '_language_content' / 'settings' / 'coinage-form.json'
    if not config.is_file():
        return ''
    data=json.loads(config.read_text(encoding='utf-8'))
    url=urlsplit(data['url'])
    if (url.scheme!='https' or url.netloc!='docs.google.com' or
        not re.fullmatch(r'/forms/d/e/[A-Za-z0-9_-]+/viewform',url.path) or url.query or url.fragment):
        raise ValueError('Expected the public Google Forms response URL, not the edit URL')
    meaning=data['meaning']
    language=data['language']
    if any(not re.fullmatch(r'entry\.\d+', k) for k in (meaning,language)) or meaning==language:
        raise ValueError('Expected verified and distinct prefilling field identifiers')
    return (
        f'<p class="dict-coinage"><a id="dict-coinage" href="{e(data["url"])}" '
        f'data-form-url="{e(data["url"])}" data-meaning-entry="{e(meaning)}" data-language-entry="{e(language)}" '
        'rel="noreferrer">造語を依頼する（Googleフォーム）</a></p>'
    )


def build_language_atlas(root, write):
    docs={}
    groups=[]
    for _, name, slugs in GROUPS:
        group_docs=[]
        for slug in slugs:
            data=json.loads((root/'_language_content'/f'{slug}.json').read_text(encoding='utf-8'))
            if slug!=data['id'] or len(data['parts'])!=4 or not data['intro']:
                raise ValueError(f'Invalid language article {slug}')
            nodes=[n for part in data['parts'] for n in [part,*part['sections']]]
            anchors=[s['id'] for s in nodes]
            if len(set(anchors))!=len(anchors) or any(not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',a) for a in anchors):
                raise ValueError(f'Invalid chapter anchors in {slug}')
            if any(len(r)!=len(b['headers']) for node in nodes for b in node['blocks'] if b['kind']=='table' for r in b['rows']):
                raise ValueError(f'Invalid table in {slug}')
            docs[slug]=data
            group_docs.append(data)
        groups.append((name,group_docs))
    catalog_bytes=(root/'languages'/'dictionary'/'data'/'catalog.json').read_bytes()
    catalog=json.loads(catalog_bytes)
    if len(catalog)!=len(docs) or {row['id']:row['name'] for row in catalog}!={key:data['name'] for key,data in docs.items()}:
        raise ValueError('The grammar and dictionary language lists must match')
    versions={
        'dict_catalog':hashlib.sha256(catalog_bytes).hexdigest()[:12],
        "analytics": analytics_tag(root,"ASSETROOT/"),
        'reader':hashlib.sha256(b''.join((root/'assets'/'reader'/name).read_bytes()
                        for name in ('reader.css','reader.js','routing.js','catalog.js'))).hexdigest()[:12],
        'atlas':hashlib.sha256((root/'languages'/'atlas.css').read_bytes()).hexdigest()[:12],
        'dictionary':hashlib.sha256((root/'languages'/'dictionary'/'dictionary.css').read_bytes()).hexdigest()[:12],
        'dict_js':hashlib.sha256((root/'languages'/'dictionary'/'dictionary.js').read_bytes()).hexdigest()[:12],
        'dict_search':hashlib.sha256((root/'languages'/'dictionary'/'search.js').read_bytes()).hexdigest()[:12],
    }
    nav=[('RePubS','index.html'),('亜空世界の言語',H_PATH)]
    intro=f'''<header class="atlas-intro"><h1 class="atlas-icon-heading"><img src="{href('../',ICON)}" width="40" height="40" alt="">亜空世界の言語</h1>
<p class="reader-intro">{len(docs)}言語の辞書と文法を掲載しています。</p>
<div class="atlas-buttons"><a class="primary-link" href="dictionary/index.html">横断辞書</a><a class="primary-link" href="grammar/index.html">文法ガイド</a></div></header>
<section aria-labelledby="language-title"><h2 class="toc-heading" id="language-title">言語一覧</h2>{language_list(groups,'../')}</section>'''
    write(H_PATH,shell(H_PATH,'亜空世界の言語案内・創作言語', '架空世界「亜空世界」の創作言語を紹介。アルディア語、ヴァラリア語派などの読者向け文法と、言語横断辞書。',intro,nav,'home',versions))
    dict_source=(root/'_language_content'/'dictionary.html').read_text(encoding='utf-8').replace('<!-- COINAGE_FORM -->',coinage_form(root))
    write(D_PATH,shell(D_PATH,'言語横断辞書',f'亜空世界の創作言語を語形、発音、日本語の意味で横断検索。アルディア語やヴァラリア語など{len(docs)}言語を掲載。',dict_source,nav+[('横断辞書',D_PATH)],'dictionary',versions))
    nav=nav+[('文法ガイド',G_PATH)]
    grammar_index=f'''<header class="atlas-intro"><h1>文法ガイド</h1><p class="reader-intro">言語を選ぶと、発音・表記・文の組み立てを章ごとに読めます。</p></header>
<section aria-labelledby="select-language"><h2 class="toc-heading" id="select-language">言語一覧</h2>{language_list(groups,'../../',True)}</section>'''
    write(G_PATH,shell(G_PATH,'創作言語の文法ガイド',f'亜空世界の創作言語を例文と表で学ぶ。{len(docs)}言語の発音・表記・語順・活用などを、章立てで紹介します。',grammar_index,nav,'grammar',versions))
    for key,data in docs.items():
        path=grammar_path(key)
        title=data['name']+'の文法'
        desc=data['name']+'の発音・表記と文のしくみを、例文と表で紹介。'+data['intro'][0]
        write(path,shell(path,title,desc,grammar_article(data),nav+[(title,path)],'grammar',versions))
    for name,title,target in [('karabar-overview.html','亜空世界の言語案内',H_PATH),('fullgrammar.html','文法ガイド',G_PATH),('langdictionary.html','言語横断辞書',D_PATH)]:
        write('言語/'+name,redirect(title,target))
    return [H_PATH,D_PATH,G_PATH]+[grammar_path(k) for k in docs]
