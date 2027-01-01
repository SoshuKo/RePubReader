"""Static discovery and text alternatives, shared by people and automated readers."""
import html
import json
from pathlib import Path
from reading_order import MAIN, ALL, WARNING, ordered_episodes

UPDATED = '2026-12-09'
ADDED_WORKS = ('sakura-tsukiyo',)
RETIRED = [
    ('用語辞典', 'glossary.html'),
    ('相関図', 'correlation.html'),
    ('オーディオコメンタリ', 'audiocommentary.html'),
]

def warning(book, episode=None):
    if book['spoiler']:
        if book['id']=='sakura-tsukiyo': return WARNING + ' 裏：ハーロピノン共和国物語の読了後をおすすめします。'
        if book['id']=='senshuraku': return WARNING + ' 本編のみではスクニューネ共和国物語Ⅲの後、外伝を含む場合はルートの最後をおすすめします。'
        return WARNING + (' 三次元保安官の読了後をおすすめします。' if book['id']=='ura-haropinon' else '')
    if episode and episode['id']=='haropinon/ep0':
        return 'このEP0はカラバァタン共和国物語の読了者向けプロローグです。未読の方はEP1からお読みください。'
    return ''

def text_preamble(book, episode):
    note=warning(book,episode)
    return (note+'\n\n--- 本文 ---\n\n') if note else ''

def plain_page(title, body, url, noindex=False):
    robots='<meta name="robots" content="noindex,follow">' if noindex else ''
    return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)} | RePubS</title>{robots}<link rel="canonical" href="{url}"><style>body{{max-width:48em;margin:3rem auto;padding:0 1.25rem;background:#f7f7f5;color:#232323;font:1rem/1.9 sans-serif}}a{{color:inherit;text-underline-offset:.2em}}h1{{font-size:1.7rem}}h2{{font-size:1.25rem;margin-top:2rem}}li{{margin:.6em 0}}.warning{{border-left:3px solid #8b2832;padding-left:1rem}}@media(prefers-color-scheme:dark){{body{{background:#17191c;color:#e5e5e2}}}}</style></head><body><main>{body}</main></body></html>'''

def update_date():
    return f'<time datetime="{UPDATED}">{UPDATED}</time>'

def update_details(public, prefix, heading='h2'):
    chapter_count=sum(len(b['episodes']) for b in public.values())
    links=''.join(f'<li><a href="{prefix+public[k]["path"]}">{html.escape(public[k]["title"])}</a></li>' for k in ADDED_WORKS)
    return f'<p>新版の小説{len(public)}作品・{chapter_count}話を公開しています。本文は各話ごとのページとtxtで読めます。</p><{heading}>追加した作品</{heading}><ul>{links}</ul>'

def home_updates(books):
    public={b['id']:b for b in books}
    titles='、'.join(f'『{html.escape(public[k]["title"])}』' for k in ADDED_WORKS)
    return f'''<section class="home-updates" id="updates" aria-labelledby="updates-title"><h2 id="updates-title">更新履歴</h2><details><summary><span class="muted">{update_date()}</span> {titles}を追加</summary><div class="update-details">{update_details(public, '', 'h3')}</div></details></section>'''

def build_text_access(books, write, base):
    public={b['id']:b for b in books if not b['hidden']}
    chapter_count=sum(len(b['episodes']) for b in public.values())
    status=f'''<p><a href="{base}">RePubS</a></p><h1>サイトの更新情報</h1><p>更新日：{update_date()}</p>{update_details(public, base)}<p><a href="{base}reader.html">現在の作品一覧</a> ／ <a href="{base}text/index.html">テキスト目次</a> ／ <a href="{base}reading-order.html">推奨読書順</a> ／ <a href="{base}characters.html">登場人物一覧</a></p>'''
    write('site-status.html',plain_page('サイトの更新情報',status,base+'site-status.html'))
    write('site-status.json',json.dumps(dict(updated=UPDATED,current_catalog=base+'text/index.txt',
        reading_order=base+'reading-order.html',characters=base+'characters.html',retired=[dict(name=name,url=base+path,status=404) for name,path in RETIRED]),ensure_ascii=False,indent=2)+'\n')
    missing=f'''<h1>ページが見つかりません</h1><p>URLが変更されたか、公開が終了しています。</p><p>旧版の小説、用語辞典、相関図、オーディオコメンタリは廃止しました。</p><p><a href="{base}reader.html">現在の作品一覧</a> ／ <a href="{base}text/index.html">テキスト目次</a> ／ <a href="{base}site-status.html">サイトの更新情報</a> ／ <a href="{base}characters.html">登場人物一覧</a></p>'''
    write('404.html',plain_page('ページが見つかりません',missing,base+'404.html',True))
    lines=['# RePubS 小説・テキスト目次',f'更新日: {UPDATED}',
        f'現在の掲載状況: {base}site-status.html',
        '旧版の小説・用語辞典・相関図・オーディオコメンタリは廃止済みです。',
        f'現在の登場人物一覧: {base}characters.html',
        '以下は現在公開中の新版です。各話の本文はJavaScriptを実行せず取得できます。',
        '読書位置・しおり・既読による案内はブラウザ内の機能です。本文取得には不要です。',
        '\n## 本編のみの推奨読書順', ' → '.join(public[k]['title'] for k in MAIN),
        '\n## 外伝を含む推奨読書順',' → '.join(public[k]['title'] for k in ALL)]
    body=f'''<p><a href="{base}">RePubS</a></p><h1>テキスト目次</h1><p>各話の本文をtxtで開けます。本文は通常のリーダーと同じです。</p><p><a href="index.txt">目次をtxtで開く</a> ／ <a href="{base}reading-order.html">推奨読書順</a> ／ <a href="{base}site-status.html">サイトの更新情報</a></p>'''
    for slug in ALL:
        b=public[slug]
        start=next(e for e in b['episodes'] if e['id']==b['start'])
        book_lines=[f'# {b["title"]}',f'更新日: {UPDATED}',f'作品ページ: {base+b["path"]}',b['note'],
            f'最初から読む: {base+start["path"]}','各話の順序は推奨読書順です。既読の判断・ルートの選択は通常のリーダーで行えます。']
        if b['spoiler']:book_lines.insert(1,warning(b))
        for e in ordered_episodes(b):
            book_lines.extend(['',f'## {e["group"]} / {e["title"]}'])
            if warning(b,e):book_lines.append(warning(b,e))
            book_lines.extend([f'リーダー: {base+e["path"]}',f'本文txt: {base+str(Path(e["path"]).with_suffix(".txt"))}'])
        write(f'text/{slug}.txt','\n'.join(book_lines)+'\n')
        lines.extend(['',f'## {b["title"]}',b['note']])
        body+=f'<section><h2>{html.escape(b["title"])}</h2><p>{html.escape(b["note"])}</p>'
        if b['spoiler']:
            # Keep the ordinary discovery path behind the same warning as the reader.
            lines.extend([warning(b),f'閲覧前の案内: {base+b["path"]}'])
            body+=f'<p class="warning">{html.escape(warning(b))}</p><p><a href="{base+b["path"]}">閲覧前の案内を開く</a></p>'
        else:
            lines.append(f'作品のテキスト目次: {base}text/{slug}.txt')
            body+=f'<p><a href="{slug}.txt">作品の目次をtxtで開く</a></p><ol>'
            for e in ordered_episodes(b):
                txt=str(Path(e['path']).with_suffix('.txt'))
                # The prologue retains its warning in the normal public entry path.
                target=e['path'] if e['id']=='haropinon/ep0' else txt
                label=e['title']+('（前作読了者向け・案内を開く）' if e['id']=='haropinon/ep0' else ' 本文txt')
                lines.append(f'- {label}: {base+target}')
                body+=f'<li><a href="{base+target}">{html.escape(label)}</a></li>'
            body+='</ol>'
        body+='</section>'
    write('text/index.txt','\n'.join(lines)+'\n')
    write('text/index.html',plain_page('テキスト目次',body,base+'text/index.html'))
    llms=f'''# RePubS

> Soshu_Kの亜空世界の小説。現在の通常掲載は新版{len(public)}作品・{chapter_count}話です。

更新日: {UPDATED}
本文と目次は静的HTML・UTF-8のtxtで配信しています。JavaScript、ログイン、Cookieは本文取得に不要です。
しおり・表示設定・既読に応じたナビゲーションはブラウザ内の機能です。
作品一覧には本文の引用や物語上のネタバレを含めていません。

## 現在のページ

- [テキスト目次]({base}text/index.txt): 最新の作品と各話への直接リンク。
- [HTMLのテキスト目次]({base}text/index.html): JavaScript不要のリンク一覧。
- [相州の個人ページ・人工言語制作依頼]({base}soshu/index.html): 制作活動、料金、相談窓口。
- [作品一覧]({base}reader.html)
- [カラベイの通貨]({base}currency/index.html): ドルマルト・クーケイの紙幣とチュイ硬貨。
- [音楽]({base}music/index.html): アルモナとウォールの音楽史の全11曲と同期歌詞。
- [登場人物一覧]({base}characters.html): 名前・肩書き・概要から検索できます。
- [推奨読書順]({base}reading-order.html): 本編のみ／外伝を含む。順番は強制しません。
- [サイトの更新情報]({base}site-status.html)
- [掲載状況JSON]({base}site-status.json)
- [サイトマップ]({base}sitemap.xml)
- [全文検索]({base}search.html): 公開中の本文を横断検索できます（ネタバレのある作品は任意で含められます）。
- [更新情報フィード]({base}feed.xml): Atom形式の作品一覧フィード。

## 旧情報について

旧版の小説・用語辞典・相関図・オーディオコメンタリ・Taswar・りぷにす・Axarは廃止済みです。
旧URLは404を返します。以前の検索結果やキャッシュは現在の掲載内容とは異なることがあります。
通常、付録は掲載対象外です。只今ショウカイ中の付録は本編の後に掲載しています。

## 閲覧前の案内

カラバァタン共和国物語はEP1から。推奨順はEP1 → EP2 → EP0 → EP3 → EP4 → EP4.5 → EP5 → EP6 → EP7です。
ハーロピノン共和国物語のEP0は前作読了者向けで、未読の方はEP1からです。
三次元保安官・裏：ハーロピノン共和国物語・桜月夜・千秋楽には重大なネタバレがあります。本文を読む前に作品ページの案内を確認してください。
'''
    write('llms.txt',llms)
