#!/usr/bin/env python3
"""Build a dependency-free, episode-per-page reader from the author's UTF-8 texts."""
import html, json, re, hashlib
from pathlib import Path
from urllib.parse import quote
from reading_order import MAIN, ALL, GENRES, HIDDEN, WARNING, decorate, ordered_episodes
from text_access import UPDATED, build_text_access, home_updates, text_preamble
from page_delivery import finalize_pages
from language_atlas import build_language_atlas
from discovery import analytics_tag, schema
import music_page
from subspace_portal import (
    PORTAL_DESCRIPTION, PORTAL_ICON, PORTAL_PATH, PORTAL_TITLE, portal_body, portal_head,
)

DISQUS_SHORTNAME = 'repubs'  # Disqusのサイトshortname。設定するとハンドルネーム式コメント欄が有効になる

GENERATED = set()

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://soshuko.github.io/RePubReader/'
BOOKS = [
 ('karabatan','カラバァタン共和国物語','カラバァタン共和国物語_v2.txt','カラバァタン共和国物語.png'),
 ('haropinon','ハーロピノン共和国物語','ハーロピノン共和国物語_v2.txt','ハーロピノン共和国物語.png'),
 ('haropinon-2','ハーロピノン共和国物語Ⅱ','ハーロピノン共和国物語Ⅱ_v2.txt','ハーロピノン共和国物語.png'),
 ('sknyune','スクニューネ共和国物語','スクニューネ共和国物語_v2.txt','スクニューネ共和国物語.png'),
 ('sknyune-2','スクニューネ共和国物語Ⅱ','スクニューネ共和国物語Ⅱ_v2.txt','スクニューネ共和国物語.png'),
 ('ura-haropinon','裏：ハーロピノン共和国物語','裏：ハーロピノン共和国物語_v2.txt','裏：ハーロピノン共和国物語.png'),
 ('maid-of-sun','メイド・オブ・サン','メイド・オブ・サン_v2.txt','メイド・オブ・サン.png'),
 ('concealer','コンシーラー：超常部門対策課','コンシーラー_v2.txt','コンシーラー.png'),
 ('sheriff','三次元保安官','三次元保安官_統合_v2.txt','三次元保安官.PNG'),
 ('villains','悪役の幕間','悪役の幕間_v2.txt',None),
 ('automata','燃費不良オートマタ','燃費不良オートマタ_v2.txt',None),
 ('robin-footer','ロビンフッター','ロビンフッター_v2.txt',None),
 ('alrata','アルラータ共和国物語','アルラータ共和国物語_v2.txt',None),
 ('sknyune-3','スクニューネ共和国物語Ⅲ','スクニューネ共和国物語Ⅲ_v2.txt','スクニューネ共和国物語.png'),
 ('aduin','アデューン！','アデューン！.txt',None),
 ('tadaima-shoukaichu','只今ショウカイ中','只今ショウカイ中.txt',None),
 ('senshuraku','亜空世界　最終章『千秋楽』','千秋楽.txt',None),
 ('sakura-tsukiyo','桜月夜','桜月夜.txt',None),
 (HIDDEN[0],'偽書01：EPisodeEucomis','偽書01.txt',None),
 (HIDDEN[1],'偽書02：EPisodeSnowdrop','偽書02.txt',None),
]
SYNOPSES = {
 "karabatan": "1899年、デルタイの属領カラバァタン。シャウン家に生まれた左利きの男児パラジェイは、預言の「天命の子」と恐れられ、共和主義の騎士団で育てられる。一本のナイフが親から子、子から孫へ渡っていく、カラベイのおよそ百年の年代記。",
 "ura-haropinon": "1989年、旧首都リポーツ。ロントから来た新入生サヤ・ハルゼラは、飛び級組だけが集まるロピノン語の教室で四人の同級生と机を並べる。最初の課題は自己紹介。ところが五人とも、人に言えないことを抱えていた。",
 "haropinon": "1994年、警察と学生自治組織とマフィアが睨み合う学研都市ヘリエン。君主国から留学してきたアリーとレトは、「西アルトス研究会」の仲間と、何を頼んでも炒飯が出てくる店で騒がしい学生生活を送る。ただ、祖国からの呼び出しはいつか必ず来る。",
 "haropinon-2": "1995年秋、後輩を迎えた西アルトス研究会。ミナツはカラベイへインターンに出かけ、研究会の荷物からは灰色のケースが一つ消える。隣国の内戦が長引くなか、多国籍の学生が囲む円卓にもその影が届き始める。",
 "maid-of-sun": "1996年、カラベイ。地方へ飛ばされた商務事務次官ナレン・サレイは、ベール姿の店員が給仕する「セリュール喫茶」の街で、難民の見習いイオと出会う。口癖は「おばあちゃんは言っていた」。よろず屋を始めた彼のもとに、街の厄介ごとが集まってくる。",
 "concealer": "1999年、内戦下のデルタイ。カルト教団で「天使」と祀られていた少女エミエは、人のやましさを嗅ぎ分ける。彼女を引き取った秘密警察の超常部門と組んで、経費を気にしながら怪事件を解いていく。",
 "sknyune": "1999年、首都スツューフテ。ガールズバンド・ダンスユニット「VUISAL」の新人キーボーディスト、ヴィオンは、駅で声をかけられる日を夢見ている。来るのは職質だけ。黒曜石のナイフを手にしたころから、彼女のまわりで物騒なことが起き始める。",
 "sknyune-2": "2000年。少しは顔が知られてきたVUISALは、ワールドツアーで南の島国や王国の都を回る。ニプロは着いてすぐ食べ物を調べ、レイマーは海に入りたがる。そのころ、ある王家の冠が宝物庫から消える。",
 "sheriff": "1999年末、新首都ルコーク。スピリチュアル被害に強い弁護士事務所の司法修習生ハルは、怪しいサプリ「アイズ」を調べるため自分で一粒飲んでみる。翌朝から、見た夢を忘れなくなった。同時収録の二編では、怪しい夜勤バイトに応募した大学生と、交番の「大豆警官」を描く。",
 "villains": "シリーズの敵役たちの、本筋から外れた時間を集めた短編集。パンクバンドの密着ドキュメンタリー、刑務所でチワワと暮らす囚人、大雪で二人しか集まらなかったマフィアの幹部会議ほか。",
 "automata": "VUISALのギタリスト、ニプロはステージの外でも「感情のないオートマタ」を演じ続ける二十二歳。燃費が悪い。要するに大食いである。ツアーの合間にひとりで、毎月ちがう国の料理をたくさん食べる。",
 "robin-footer": "1923年、マヌルケッタ。港と鉄道を押さえる総督府の下で、「天幕」の一団は街の暮らしを支えている。十八歳のセツラは、父が腰に下げた刀が天から授かったものだと聞いて育った。けれど、同じ刀について町の大人たちは違う話をする。赤い剣の英雄ロビンの民話に、戦争の時代を生きる人々の物語が重なる。",
 "alrata": "1996年、ヘリエン。学生寮ノルトの寮母サテラ・ロンのもとに、巡査が最後の面談に来る。家族欄には、亡くなった両親と、海の向こうで政変をくぐり抜けた二人の叔母の名が並ぶ。厨房で交わす話は、三姉妹が囲んだ食卓から、フェングルに生まれたひとつの共和国へとさかのぼる。",
 "sknyune-3": "2000年春、スツューフテ。VUISALのヴィオンはリュウランド公演に向け、外国で声をかけられたときの想定問答集を五十一ページも用意した。そこへ、ミナツのもとに失踪を知らせる電話が入る。旅の準備でにぎやかなバンドのそばで、一通の置き手紙が別の旅の始まりになる。",
 "aduin": "1996年秋、リポーツ。Aduīnの新人ミナツは、希望していた「猫」こと家電部門ではなく、地下の録音室にいる「魚」こと音楽部門に配属される。相棒は「ワン」と鳴きながら企画を量産する試作AI。予算も実績もない部署で、まだ誰にも聴かせるつもりのない音を拾う。",

 "tadaima-shoukaichu": "1999年春、カラベイ北部。艦艇雑誌を手放さない新人タイラン・カイの配属先は、雑誌に写真すら載っていない哨戒艦「カウ」。最初の仕事は錆落としで、国境の海では向こうの艇にも同じ年頃の見張りがいる。国防省で新型機の導入が進む一方、小さな艦の乗組員たちは今日も海に出る。",
 "senshuraku": "2000年8月。VUISALは初めてのウォール公演に向けて海を渡る。ヴィオンたちを迎えたのは、初めて来た街で掲げられた「おかえりなさい」の横断幕。一方、ヘリエンの病室には今週も白い百合が届く。舞台の開演が近づくころ、遠く離れた場所で続いてきた物語が交わり始める。",
 "sakura-tsukiyo": "2000年4月、リュウランド皇国のメイコウ。サヤ・ハルゼラは、子どものころに覚えた祝詞のとおり、境内の桜の下から淡い紫の石を見つける。頭の中の声「つきちゃん」が止めるのも聞かず、石を両手で包むと、指の隙間から百十年前の春の光がこぼれた。",
}

HEADING = re.compile(r'^(?:EP\d+(?:\.\d+)?|Anomaly\d+[:：].+|第[一二三四五六七八九十百\d]+話[\s　].+)$',re.M)
esc = html.escape

TITLED_EPISODE = re.compile(r'^EP([0-9]+)(?:[ 　]+[^\n]+|「[^\n]+」)?$', re.M)
ROBIN_SUBTITLE = re.compile(r'^第[一二三四五六七八]話　[^\n]+')
ALRATA_PART = re.compile(r'^第[一二三]部　[^\n]+$', re.M)
ALRATA_CHAPTER = re.compile(r'^[一二三四五六七]　[^\n]+$', re.M)
GROUPED_BOOKS = {'sheriff', 'alrata'}


def import_new_episodes(slug, title, raw):
    if slug == 'alrata':
        parts = list(ALRATA_PART.finditer(raw))
        for i, part in enumerate(parts):
            block = raw[part.end():parts[i+1].start() if i+1<len(parts) else len(raw)]
            chapters = list(ALRATA_CHAPTER.finditer(block))
            preface = block[:chapters[0].start()]
            for j, chapter in enumerate(chapters):
                body = block[chapter.end():chapters[j+1].start() if j+1<len(chapters) else len(block)]
                if j == 0:
                    body = preface.strip('\n') + '\n\n' + body.lstrip('\n')
                yield f'part-{i+1}-chapter-{j+1}', chapter[0], part[0], body.strip('\n')
        return

    appendix = None
    if slug == 'tadaima-shoukaichu':
        mark = re.search(r'^只今ショウカイ中　付録$', raw, re.M)
        if not mark:
            raise ValueError(f'Missing appendix: {title}')
        appendix = ('appendix', mark[0], title, raw[mark.end():].strip('\n'))
        raw = raw[:mark.start()]
    matches = list(TITLED_EPISODE.finditer(raw))
    for i, episode in enumerate(matches):
        body = raw[episode.end():matches[i+1].start() if i+1<len(matches) else len(raw)]
        heading = episode[0]
        if slug == 'robin-footer':
            subtitle = ROBIN_SUBTITLE.match(body.lstrip('\n'))
            if subtitle is None:
                raise ValueError(f'Missing subtitle: {title} {heading}')
            heading += '　' + subtitle[0]
            body = body.lstrip('\n')[subtitle.end():]
            if i == 0:
                preface = raw[:episode.start()].split('\n', 1)[1].strip('\n')
                body = preface + '\n\n' + body.lstrip('\n')
        yield 'ep' + episode[1], heading, title, body.strip('\n')
    if appendix:
        yield appendix


def parse_book(slug,title,filename,logo):
    raw=(ROOT/'content'/filename).read_text(encoding='utf-8-sig')
    if slug in HIDDEN:
        body=raw.split('\n',1)[1].strip()
        e=dict(id=f'{slug}/text',title=title,group=title,path=f'novels/{slug}/text.html',body=body,characters=len(re.sub(r'\s','',body)))
        return decorate(dict(id=slug,title=title,source=filename,logo=None,path=f'novels/{slug}/index.html',episodes=[e],characters=e['characters'],sha256=hashlib.sha256((ROOT/'content'/filename).read_bytes()).hexdigest()))
    if slug in {'robin-footer', 'alrata', 'sknyune-3', 'aduin', 'tadaima-shoukaichu', 'senshuraku', 'sakura-tsukiyo'}:
        episodes = [
            dict(id=f'{slug}/{token}', title=heading, group=group,
                 path=f'novels/{slug}/{token}.html', body=body,
                 characters=len(re.sub(r'\s', '', body)))
            for token, heading, group, body in import_new_episodes(slug, title, raw)
        ]
        return decorate(dict(id=slug,title=title,source=filename,logo=f'assets/logos/{logo}' if logo else None,path=f'novels/{slug}/index.html',episodes=episodes,characters=sum(e['characters'] for e in episodes),sha256=hashlib.sha256((ROOT/'content'/filename).read_bytes()).hexdigest()))
    matches=list(HEADING.finditer(raw))
    assert matches, filename
    episodes=[]
    group=title
    for i,m in enumerate(matches):
        end=matches[i+1].start() if i+1<len(matches) else len(raw)
        body=raw[m.end():end].strip()
        source_title=raw.splitlines()[0].strip()
        if i+1<len(matches) and not HEADING.fullmatch(source_title):
            body=re.sub(r'\n+'+re.escape(source_title)+r'\s*$','',body).rstrip()
        # The integrated Sheriff's file resets its numbering at each named volume.
        next_group=None
        if slug=='sheriff':
            split=re.search(r'\n+(三次元保安官 (?:Dreams for the Future|Awakening))\s*$',body)
            if split:
                next_group=split.group(1); body=body[:split.start()].rstrip()
        heading=m.group().strip()
        token=heading.lower() if heading.startswith('EP') else f'episode-{i+1:02d}'
        path=f'novels/{slug}/{token}.html'
        episodes.append(dict(id=f'{slug}/{token}',title=heading,group=group,path=path,body=body,characters=len(re.sub(r'\s','',body))))
        if next_group: group=next_group
    return decorate(dict(id=slug,title=title,source=filename,logo=f'assets/logos/{logo}' if logo else None,path=f'novels/{slug}/index.html',episodes=episodes,characters=sum(e['characters'] for e in episodes),sha256=hashlib.sha256((ROOT/'content'/filename).read_bytes()).hexdigest()))

def dialogs():
    return '''<dialog id="settings-dialog" aria-labelledby="settings-title"><div class="dialog-head"><h2 id="settings-title">表示設定</h2><button data-close aria-label="表示設定を閉じる">閉じる</button></div>
<form id="settings-form"><fieldset><legend>組み方向</legend><label><input type="radio" name="direction" value="horizontal">横書き</label><label><input type="radio" name="direction" value="vertical">縦書き</label></fieldset>
<fieldset><legend>書体</legend><label><input type="radio" name="font" value="mincho">明朝体</label><label><input type="radio" name="font" value="gothic">ゴシック体</label></fieldset>
<label class="setting">文字サイズ <output id="size-value"></output><input name="size" type="range" min="14" max="32" step="1"></label>
<label class="setting">行間 <output id="leading-value"></output><input name="leading" type="range" min="1.4" max="2.8" step="0.1"></label>
<label class="setting">本文の幅 <select name="width"><option value="narrow">狭め</option><option value="standard">標準</option><option value="wide">広め</option></select></label>
<fieldset><legend>背景色</legend><label><input type="radio" name="theme" value="light">白</label><label><input type="radio" name="theme" value="paper">生成り</label><label><input type="radio" name="theme" value="gray">グレー</label><label><input type="radio" name="theme" value="dark">黒</label></fieldset>
<label class="setting check"><input type="checkbox" name="remember">読書位置を自動で保存</label><p class="muted small">設定・しおり・読書位置は、このブラウザに保存されます。</p>
<div class="dialog-actions"><button type="button" id="reset-settings">表示設定を戻す</button><button type="button" id="clear-history">読書位置を削除</button></div><fieldset><legend>記録の移行</legend><p class="muted small">しおり・読書位置・既読・表示設定・読書ルートをファイルに書き出し、別のブラウザや端末で読み込めます。</p><div class="dialog-actions"><button type="button" id="export-data">記録を書き出す</button><button type="button" id="import-data">記録を読み込む</button><input type="file" id="import-file" accept="application/json,.json" hidden></div></fieldset></form></dialog>
<dialog id="toc-dialog" aria-labelledby="toc-title"><div class="dialog-head"><h2 id="toc-title">目次</h2><button data-close>閉じる</button></div><div id="toc-list"></div></dialog>
<dialog id="bookmarks-dialog" aria-labelledby="bookmarks-title"><div class="dialog-head"><h2 id="bookmarks-title">しおり</h2><button data-close>閉じる</button></div><div id="bookmarks-list"></div></dialog>
<dialog id="search-dialog" aria-labelledby="search-title"><div class="dialog-head"><h2 id="search-title">この話を検索</h2><button data-close>閉じる</button></div><form id="search-form"><label for="search-input">本文中の言葉</label><div class="search-row"><input id="search-input" type="search" required maxlength="100"><button type="submit">検索</button></div></form><p id="search-status" role="status"></p><ol id="search-results"></ol></dialog>
<div id="notice" role="status" aria-live="polite"></div>'''

PAGE_DESCRIPTIONS = {
    music_page.PATH: music_page.DESCRIPTION,
    PORTAL_PATH: PORTAL_DESCRIPTION,
    'index.html': '亜空世界は、架空の国々が同じ地図と歴史を共有する共同創作の世界です。相州の創作サイトRePubSでは、亜空世界を舞台にしたWeb小説、創作言語の文法と辞書、架空鉄道の路線図を読めます。',
    'reader.html': '亜空世界を舞台にした相州（Soshu_K）のWeb小説一覧。あらすじから気になる作品を選び、各作品の目次・本文へ進めます。',
    'reading-order.html': '亜空世界のWeb小説の推奨読書順。本編だけの順番と外伝を含む順番、前作の読了がおすすめの作品を案内します。',
    'characters.html': '亜空世界の小説に登場する人物の一覧。名前、肩書き、概要などから検索できます。',
}

def breadcrumb_metadata(path, book, episode):
    crumbs=[('RePubS','index.html'),(book['title'],book['path'])]
    if episode:
        crumbs.append((episode['title'],path))
    data={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':i,'name':name,'item':BASE+quote(target)}
        for i,(name,target) in enumerate(crumbs,1)
    ]}
    return '<script type="application/ld+json">'+json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')+'</script>'

def shell(title,content,path='index.html',book=None,episode=None,*,page_head='',page_image=None):
    depth=len(Path(path).parts)-1; prefix='../'*depth
    version=hashlib.sha256(b''.join((ROOT/'assets/reader'/name).read_bytes() for name in ['reader.css','reader.js','routing.js','catalog.js'])).hexdigest()[:12]
    config=json.dumps(dict(root=prefix or './',book=book['id'] if book else None,episode=episode['id'] if episode else None),ensure_ascii=False)
    protected=book and (book['spoiler'] or book['hidden'] or episode and episode['id']=='haropinon/ep0')
    if protected:
        title=book['title']+(' | 本文' if episode else '')
    if protected:
        desc='閲覧前に読書順をご確認ください。'
    elif episode:
        desc=f'相州（Soshu_K）のWeb小説『{book["title"]}』「{episode["title"]}」の本文。目次と前後の話へのリンクも掲載しています。'
    elif book:
        desc=book.get('synopsis') or f'亜空世界のWeb小説『{book["title"]}』の作品紹介・目次・本文。'
    else:
        desc=PAGE_DESCRIPTIONS.get(path,'相州（Soshu_K）の亜空世界の小説と創作。')
    robots=('<meta name="robots" content="noindex,nofollow,nosnippet,noimageindex">' if protected
            else '<meta name="robots" content="noindex,follow">' if path=='search.html' else '')
    breadcrumbs=breadcrumb_metadata(path,book,episode) if book and not protected else ''
    discovery=''
    if path=='index.html':
        discovery=schema({'@type':'WebSite','name':'RePubS','url':BASE+'index.html',
                          'inLanguage':'ja','description':desc,
                          'publisher':{'@type':'Person','name':'相州','alternateName':'Soshu_K',
                                       'sameAs':['https://note.com/love_phonetics','https://www.youtube.com/@repubs_soshu','https://twitter.com/PubRe26174']}})
    elif path==PORTAL_PATH:
        discovery=portal_head(ROOT,BASE)
    elif book and not episode and not protected:
        discovery=schema({'@type':'Book','name':book['title'],'url':BASE+path,'inLanguage':'ja',
                          'description':desc,'author':{'@type':'Person','name':'相州','alternateName':'Soshu_K'},
                          'isPartOf':{'@type':'WebSite','name':'RePubS','url':BASE+'index.html'}})
    analytics='' if protected or path=='search.html' else analytics_tag(ROOT,prefix)
    private_catalog=f'<script defer src="{prefix}novels/{book["id"]}/catalog.js?v={version}"></script>' if book and book['hidden'] else ''
    text_path=str(Path(path).with_suffix('.txt')) if episode else f'text/{book["id"]}.txt' if book else 'text/index.txt'
    alternate='' if book and book['hidden'] else f'<link rel="alternate" type="text/plain" title="本文・目次のテキスト版" href="{prefix+text_path}"><link rel="help" href="{prefix}llms.txt">'
    if path in (PORTAL_PATH, music_page.PATH):
        alternate=f'<link rel="help" href="{prefix}llms.txt">'
    social_image=page_image or (PORTAL_ICON if path==PORTAL_PATH else book['logo'] if book and book['logo'] else 'assets/images/アイコン.png')
    home_colophon='''<p id="official-status">RePubSは、亜空世界総監の相州（Soshu_K、RePubS）による、亜空世界の公式の創作物置き場です。</p><p><a href="https://subspaceworld.miraheze.org/wiki/%E3%83%A1%E3%82%A4%E3%83%B3%E3%83%9A%E3%83%BC%E3%82%B8">Miraheze上の亜空世界Wiki</a>が公式Wikiです。WikiOasis上の同名Wikiは、協同創作機構「亜空世界」の許可・公認を受けていない非公式のWikiです。</p>''' if path=='index.html' else ''
    profile_link='<a href="soshu/index.html">相州の個人ページ・制作依頼</a>' if path=='index.html' else ''
    home_rail_assets=''
    if path=='index.html':
        for asset in ["assets/reader/home-rail.css","地理/assets/js/rail-network.js","地理/assets/js/rail-timetable.js","assets/reader/home-rail.js"]:
            data=(ROOT/asset).read_bytes()
            asset_version=hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()[:12]
            asset_url=f'{prefix}{asset}?v={asset_version}'
            home_rail_assets+=(f'<link rel="stylesheet" href="{asset_url}">' if asset.endswith('.css') else f'<script defer src="{asset_url}"></script>')
    return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(title)} | RePubS</title><meta name="description" content="{esc(desc)}"><meta name="theme-color" content="#f7f7f5"><meta name="google-site-verification" content="02NYtmYvbsFZ1hgdCzjDVNtUwTkSz77iIYg7C1UBffs"><link rel="canonical" href="{BASE+path}"><meta property="og:title" content="{esc(title)} | RePubS"><meta property="og:type" content="{'article' if episode else 'website'}"><meta property="og:url" content="{BASE+path}"><meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="{BASE+social_image}">{robots}{breadcrumbs}{discovery}{alternate}<link rel="alternate" type="application/atom+xml" title="RePubS 更新情報" href="{prefix}feed.xml"><link rel="icon" href="{prefix}assets/images/アイコン.png"><link rel="manifest" href="{prefix}manifest.webmanifest"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="RePubS"><link rel="apple-touch-icon" href="{prefix}assets/images/アイコン.png"><link rel="stylesheet" href="{prefix}assets/reader/reader.css?v={version}"><script>window.READER_PAGE={config};try{{document.documentElement.dataset.theme=JSON.parse(localStorage.getItem('repub-reader-settings-v2')||'{{}}').theme||'light'}}catch{{}}</script><script defer src="{prefix}assets/reader/catalog.js?v={version}"></script>{private_catalog}<script defer src="{prefix}assets/reader/routing.js?v={version}"></script><script defer src="{prefix}assets/reader/reader.js?v={version}"></script>{analytics}{home_rail_assets}{page_head}</head>
<body class="{'reading' if episode else 'catalog-page'}"><a class="skip-link" href="#main">本文へ移動</a><header class="site-header"><a class="wordmark" href="{prefix}index.html">RePubS</a><nav aria-label="サイト"><a href="{prefix}index.html#novels">小説</a><a href="{prefix}reading-order.html">読書順</a><a href="{prefix}search.html">全文検索</a><a href="{prefix}characters.html">登場人物</a><a class="guide-nav" href="{prefix}index.html#first-guide">はじめての方へ</a><button data-open="bookmarks-dialog">しおり</button><button data-open="settings-dialog">表示設定</button></nav></header>
{content}
<footer class="site-footer"><a href="{prefix}index.html">RePubS</a>{profile_link}<a href="https://twitter.com/PubRe26174">@PubRe26174</a><a href="{prefix}text/index.html">テキスト目次</a><a href="{prefix}site-status.html">サイトの更新情報</a><a data-refresh href="{Path(path).name}">ページを再読み込み</a>{home_colophon}<p><a class="colophon-mark" href="{prefix}novels/{HIDDEN[0]}/index.html" rel="nofollow" aria-label="©">©</a> 2026 RePubS. 本文：<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> ／ 画像・その他の素材：All rights reserved.</p></footer>{dialogs()}</body></html>'''

def logo_html(book,prefix='',large=False):
    if book['logo']:
        return f'<img src="{prefix}{esc(book["logo"])}" alt="{esc(book["title"])}" {"" if large else "loading=lazy"} decoding="async">'
    return f'<span class="text-cover">{esc(book["title"])}</span>'

def toc(book,prefix=''):
    out=''; group=None
    for e in ordered_episodes(book):
        if group!=e['group'] and book['id'] in GROUPED_BOOKS:
            group=e['group'];out+=f'<li class="toc-group">{esc(group)}</li>'
        out+=f'<li><a href="{prefix}{e["path"]}" data-episode="{e["id"]}"><span>{esc(e["title"])}</span><span class="toc-meta">{e["characters"]:,}字 <span data-read="{e["id"]}"></span></span></a></li>'
    return '<ol class="episode-list">'+out+'</ol>'

def nav_episodes(book,index,prefix):
    current=book['episodes'][index]
    eps=ordered_episodes(book); index=eps.index(current)
    prev=f'<a data-episode-prev rel="prev" href="{prefix}{eps[index-1]["path"]}">前の話 · {esc(eps[index-1]["title"])}</a>' if index else '<span data-episode-prev class="disabled">最初の話</span>'
    nxt=f'<a data-episode-next rel="next" href="{prefix}{eps[index+1]["path"]}">次の話 · {esc(eps[index+1]["title"])}</a>' if index+1<len(eps) else '<span data-episode-next class="disabled">最終話</span>'
    return f'<nav class="episode-nav" aria-label="各話の移動">{prev}<a href="{prefix}{book["path"]}">作品の目次</a>{nxt}</nav>'

def labels(book):
    return '<ul class="book-labels">'+''.join(f'<li class="{"caution" if "ネタバレ" in t else ""}">{t}</li>' for t in book['labels'])+'</ul>'

def route_picker():
    return '<label class="route-picker">読書ルート <select data-reading-route><option value="main">本編のみ</option><option value="all">外伝を含む</option></select></label>'

def genre_entries(books):
    by_id={b['id']:b for b in books}
    return '<section class="genre-section" aria-labelledby="genres-title"><h2 id="genres-title">好みから選ぶ</h2><div class="genre-entries">'+''.join(f'<a href="{by_id[k]["path"]}"><span>{genre}</span><strong>{by_id[k]["title"]}</strong></a>' for k,genre in GENRES.items() if k != 'sakura-tsukiyo')+'</div></section>'

def roadmap(books):
    by_id={b['id']:b for b in books}
    result='<section class="order-intro"><h1>推奨読書順</h1><p>亜空世界は、複数の国家・時代・登場人物を共有する群像劇シリーズです。</p><p>作中の時系列ではなく、伏線の回収や人物の再登場、情報が明らかになる順序に合わせて並べています。順番は目安です。気になる作品から自由にお読みください。</p>'+route_picker()+'</section>'
    for key,order,heading in [('main',MAIN,'本編のみ'),('all',ALL,'外伝を含む')]:
        result+=f'<section data-roadmap="{key}"><h2>{heading}</h2><ol class="roadmap">'
        for n,k in enumerate(order,1):
            b=by_id[k]
            result+=f'<li><span class="roadmap-step">{n}</span><div><a href="{b["path"]}">{b["title"]}</a>{labels(b)}<p>{esc(b["note"])}</p><span data-work-done="{k}"></span></div></li>'
        result+='</ol></section>'
    result+='<section class="order-note"><h2>読み始める話について</h2><p>カラバァタン共和国物語はEP1から。EP2の後にEP0を読み、EP3へ進む順をおすすめします。EP0が既読なら、そのままEP3へ進めます。</p><p>ハーロピノン共和国物語のEP0は、カラバァタン共和国物語の読了者向けです。未読の方はEP1からお読みください。</p><p>各話の「既読にする」または作品ページの「作品を読了にする」で読了状況を記録できます。記録はこのブラウザに保存されます。</p></section>'
    return result

def work_navigation(book,books,prefix='../../'):
    order=HIDDEN if book['hidden'] else ALL
    index=order.index(book['id']); by_id={b['id']:b for b in books}
    parts=[]
    for delta,label,attr in [(-1,'前の推奨作品','prev'),(1,'次の推奨作品','next')]:
        if 0<=index+delta<len(order):
            other=by_id[order[index+delta]]
            parts.append(f'<a data-work-{attr} href="{prefix}{other["path"]}"><span>{label}</span>{other["title"]}</a>')
        else: parts.append(f'<span data-work-{attr}></span>')
    return '<nav class="work-navigation" aria-label="推奨作品の移動">'+''.join(parts)+'</nav>'

def protect(body,book,episode=None):
    prologue=episode and episode['id']=='haropinon/ep0'
    if not book['spoiler'] and not prologue: return body
    warning=WARNING
    if book['id']=='sakura-tsukiyo': warning+=' 裏：ハーロピノン共和国物語の読了後をおすすめします。'
    if book['id']=='senshuraku': warning+=' 本編のみではスクニューネ共和国物語Ⅲの後、外伝を含む場合はルートの最後をおすすめします。'
    if book['id']=='ura-haropinon': warning+=' 三次元保安官を読了してからお読みいただくことをおすすめします。'
    if prologue: warning='このEP0はカラバァタン共和国物語の読了者向けプロローグです。未読の方にはEP1からの読書をおすすめします。'
    start=body.index('>')+1; end=body.rindex('</main>')
    protected=body[start:end]
    extra='<a href="ep1.html">EP1から読む</a>' if prologue else ''
    return body[:start]+f'''<section class="spoiler-warning" id="spoiler-warning"><h1>読む前に</h1><p>{warning}</p></section><details id="spoiler-gate" data-prologue="{'true' if prologue else 'false'}"><summary>内容を了承して読む</summary><div class="protected-content">{protected}</div></details><nav class="spoiler-options" aria-label="閲覧前の選択">{extra}<a href="../../reading-order.html">推奨読書順を確認する</a><a href="../../reader.html">作品一覧に戻る</a></nav>'''+body[end:]

def write(path,content,*,reader_controls=True):
    GENERATED.add(path)
    if reader_controls and path.endswith('.html'):
        # Native navigation remains usable while optional controls wait for JS.
        content=re.sub(r'<button\b', '<button data-enhance hidden', content)
        content=re.sub(r'<label class="(route-picker|chapter-picker)"', r'<label data-enhance hidden class="\1"', content)
    target=ROOT/path;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(content,encoding='utf-8')



CHAR_SCRIPT = """<script>
(function(){
  var list=document.getElementById('char-list');if(!list)return;
  var cards=Array.prototype.slice.call(list.children);
  var q=document.getElementById('char-search'),eth=document.getElementById('char-eth'),sort=document.getElementById('char-sort'),count=document.getElementById('char-count'),empty=document.getElementById('char-empty');
  function apply(){
    var term=(q.value||'').trim().toLowerCase(),shown=0;
    cards.forEach(function(card){
      var ok=(!term||card.dataset.search.indexOf(term)>=0)&&(!eth.value||card.dataset.ethnicity===eth.value);
      card.hidden=!ok;if(ok)shown++;
    });
    var sorted=cards.slice().sort(function(a,b){
      if(sort.value==='birth-asc'||sort.value==='birth-desc'){
        var av=+a.dataset.birth||(sort.value==='birth-asc'?99999999:0), bv=+b.dataset.birth||(sort.value==='birth-asc'?99999999:0);
        var d=sort.value==='birth-asc'?av-bv:bv-av; if(d)return d;
      }
      return a.dataset.kana.localeCompare(b.dataset.kana,'ja');
    });
    sorted.forEach(function(card){list.appendChild(card);});
    count.textContent=shown+'\u540d\u3092\u8868\u793a';
    empty.hidden=shown>0;
  }
  [q,eth,sort].forEach(function(el){el.addEventListener('input',apply);el.addEventListener('change',apply);});
  apply();
})();
</script>"""

def build():
    GENERATED.clear()
    books=[parse_book(*b) for b in BOOKS]
    for b in books: b['synopsis']=SYNOPSES.get(b['id'],'')
    public=[next(b for b in books if b['id']==slug) for slug in ALL]
    catalog=[{**{k:v for k,v in b.items() if k not in ('source','sha256','episodes')},'episodes':[{k:v for k,v in e.items() if k!='body'} for e in b['episodes']]} for b in books]
    public_catalog=[b for b in catalog if not b['hidden']]
    write('assets/reader/catalog.js','window.READER_CATALOG = '+json.dumps(public_catalog,ensure_ascii=False,separators=(',',':'))+';\n')
    for hidden_id in HIDDEN:
        hidden_catalog=[b for b in catalog if b['hidden']]
        write(f'novels/{hidden_id}/catalog.js','window.READER_CATALOG.push(...'+json.dumps(hidden_catalog,ensure_ascii=False,separators=(',',':'))+');\n')
    cards=''.join(f'''<article class="book"><a class="book-cover" href="{b['path']}">{logo_html(b)}</a><div class="book-info"><h3><a href="{b['path']}">{esc(b['title'])}</a></h3>{labels(b)}<p class="muted">全{len(b['episodes'])}話 <span class="divider">／</span> {b['characters']:,}字</p>{f'<p class="synopsis">{esc(b["synopsis"])}</p>' if b.get("synopsis") else ""}<div class="book-progress" data-progress="{b['id']}"></div><a class="continue-link" data-continue="{b['id']}" hidden>続きから読む</a></div></article>''' for b in public)
    guide=''.join(f'<a href="{url}"><img src="{im}" alt="" width="48" height="48"><span>{label}</span></a>' for url,im,label in [('alpess/','alpess/assets/alpess.png','Alpess 特設ページ'),('frontaliss/','frontaliss/assets/logo-solid.png','Frontaliss 特設ページ'),('reader.html','assets/images/小説アイコン.png','小説を読む'),('地理/realtimemap.html','assets/images/地理アイコン.png','カラベイ地理・交通案内'),('languages/index.html','assets/images/言語アイコン.png','亜空世界の言語を知る'),('currency/index.html','currency/assets/kicb.png','カラベイの通貨'),(music_page.PATH,music_page.COVER,'音楽')])
    guide=guide.replace('src="frontaliss/assets/logo-solid.png" alt="" width="48" height="48"','src="frontaliss/assets/logo-solid.png" alt="" width="48" height="48" style="object-fit:contain"')
    guide+='<a href="https://soshuko.github.io/Duile/" title="デューレイ"><img src="https://soshuko.github.io/Duile/icon-192.png" alt="" width="48" height="48"><span>ゲーム①</span></a>'
    related='''<details id="related"><summary>関連ページ</summary><div class="related-grid"><div><h3>地理</h3><a href="地理/realtimemap.html">カラベイ地理・交通案内</a></div><div><h3>言語</h3><a href="languages/index.html">亜空世界の言語案内</a><a href="languages/grammar/index.html">言語別の文法ガイド</a><a href="languages/dictionary/index.html">言語横断辞書</a></div><div><h3>その他</h3><a href="その他/visa-top.html">ファストビザ申請</a></div></div></details>'''
    community='''<nav class="community-links" aria-label="亜空世界の公式リンク"><a class="community-card community-wiki" href="https://subspaceworld.miraheze.org/wiki/%E3%83%A1%E3%82%A4%E3%83%B3%E3%83%9A%E3%83%BC%E3%82%B8"><span class="community-icon"><svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5A5 5 0 0 0 8.5 5H3v13h5.5a5 5 0 0 1 3.5 1.5A5 5 0 0 1 15.5 18H21V5h-5.5A5 5 0 0 0 12 6.5Zm0 0v13"/><path d="M6 9h3m-3 4h3m6-4h3m-3 4h3"/></svg></span><span class="community-copy"><strong>亜空世界Wiki</strong><small>公式Wikiで世界設定を読む</small></span><span class="community-arrow" aria-hidden="true">↗</span></a><a class="community-card community-x" href="https://x.com/ssw_akusekai"><span class="community-icon"><svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h4.5L20 20h-4.5L4 4Zm16 0L4 20"/></svg></span><span class="community-copy"><strong>亜空世界公式X</strong><small>協同創作機構「亜空世界」の公式アカウント</small></span><span class="community-arrow" aria-hidden="true">↗</span></a><a class="community-card community-discord" href="https://discord.gg/vY48vaDcY5"><span class="community-icon"><svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a6.5 6.5 0 0 1-6.5 6.5H9l-5 3v-5.3a6.5 6.5 0 0 1 4.5-11.2h5a6.5 6.5 0 0 1 6.5 6.5Z"/><path d="M8 11h.01m4 0h.01m4 0h.01" stroke-width="3"/></svg></span><span class="community-copy"><strong>Discordに参加</strong><small>協同創作機構「亜空世界」</small></span><span class="community-arrow" aria-hidden="true">↗</span></a></nav>'''
    home_rail_preview='''<section class="home-rail-preview" id="home-train-preview" aria-labelledby="home-train-title"><div class="home-rail-heading"><h2 id="home-train-title"><a href="地理/realtimemap.html">カラベイ鉄道情景</a></h2></div><iframe src="地理/realtimemap.html?preview=train&amp;v=1" title="現在の鉄道情景・編成追跡" loading="lazy" width="960" height="390" style="display:block;width:100%;height:auto;aspect-ratio:960/390;border:1px solid var(--line);box-sizing:border-box;background:#e5e6de"></iframe><p class="home-rail-caption"><span>現在時刻の走行中の編成を自動追跡します。運行時間外は留置中の編成を表示します。</span><a href="地理/realtimemap.html">鉄道情景を詳しく見る →</a></p></section><section class="home-rail-preview" id="home-rail-preview" aria-labelledby="home-rail-title"><div class="home-rail-heading"><h2 id="home-rail-title"><a href="地理/realtimemap.html">カラベイ鉄道リアルタイム路線図</a></h2><div class="home-rail-statusline"><time id="home-rail-clock"></time><span id="home-rail-status"></span><button id="home-rail-pause" type="button" hidden aria-pressed="false">一時停止</button></div></div><a class="home-rail-map" href="地理/realtimemap.html" aria-label="鉄道リアルタイム路線図を開く"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1428 1005" role="img" aria-label="カラベイ全国鉄道路線図と運行中の列車"><image href="地理/assets/maps/鉄道路線図.png" width="1428" height="1005"/><g id="home-rail-trains"></g></svg></a><p class="home-rail-caption"><span>カラベイのダイヤに沿って列車が走ります。</span><a href="地理/realtimemap.html">路線図を詳しく見る →</a></p></section>'''
    home=f'''<main id="main" class="home"><section class="opening"><div class="hero"><img id="century" src="assets/images/Century.GIF" alt="Century" width="1376" height="768" fetchpriority="high"><button id="animation-toggle" class="animation-toggle" aria-pressed="false">GIFを止める</button></div><section id="first-guide" class="first-guide"><h1>亜空世界とは</h1><p>架空の国々が同じ地図と歴史を共有する共同創作の世界です。国ごとに言葉や暮らしが違い、同じ出来事も、どの国の誰から見るかで変わります。</p><p>RePubSは、協同創作機構「亜空世界」に参加する<a href="soshu/index.html">相州（Soshu_K）</a>の創作サイトです。カラバァタンの百年を描く小説、カラベイを走る鉄道の路線図、ヴァラリア語やアルディア語の文法と辞書を公開しています。</p><p><a href="{PORTAL_PATH}">{PORTAL_TITLE}へ →</a>　<a href="weapons/">武器資料（ネタバレ注意）</a></p><div class="guide-links">{guide}</div>{community}</section></section>{home_rail_preview}{home_updates(public)}<section class="reading-entry"><h2>どこから読みますか</h2><p>気になる作品から自由にどうぞ。読む順番に迷ったら、<a href="reading-order.html">推奨読書順</a>をご覧ください。</p></section>{genre_entries(public)}<section id="novels"><div class="section-title"><h2>小説</h2><span class="muted">{len(public)}作品</span></div><div class="books">{cards}</div></section><section class="access-counter"><p>あなたは <span id="access-count">―</span> 人目の訪問者です</p></section>{related}</main>'''
    write('index.html',shell('亜空世界のWeb小説・創作言語・架空鉄道',home))
    write(PORTAL_PATH,shell(PORTAL_TITLE,portal_body(),PORTAL_PATH))
    music_body, music_head = music_page.render(ROOT, BASE)
    write(music_page.PATH, shell(music_page.TITLE, music_body, music_page.PATH,
                                page_head=music_head, page_image=music_page.COVER))
    reader_index='<main id="main" class="home reader-index"><h1>亜空世界の小説</h1><p class="reader-intro"><a href="index.html#first-guide">亜空世界</a>を舞台にした相州のWeb小説です。気になる作品からお読みください。迷ったときは<a href="reading-order.html">推奨読書順</a>へ。</p>'+genre_entries(public)+'<div class="books">'+cards+'</div></main>'
    write('reader.html',shell('亜空世界のWeb小説一覧',reader_index,'reader.html'))
    write('reading-order.html',shell('推奨読書順','<main id="main" class="home order-page">'+roadmap(public)+'</main>','reading-order.html'))
    paths=['index.html',PORTAL_PATH,'reader.html','reading-order.html','alpess/','alpess/playground/',
           'alpess/v3/','alpess/v3/playground/','frontaliss/','frontaliss/live/','frontaliss/vuisal/']
    for b in books:
        prefix='../../'
        start=next(e for e in b['episodes'] if e['id']==b['start'])
        note='<p class="work-note">'+esc(b['note'])+'</p>' if b['note'] else ''
        if b['id']=='haropinon':note+='<p class="prologue-note">カラバァタン共和国物語を読了済みの方は、<a href="ep0.html">EP0から読む</a>こともできます。</p>'
        if b['hidden']:note='<p class="work-note">偽書01 → 偽書02 の順をおすすめします。</p>'
        picker='' if b['hidden'] else route_picker()
        body=f'''<main id="main" class="work-page"><a class="back-link" href="../../index.html#novels">作品一覧</a><div class="work-heading"><div class="work-logo">{logo_html(b,prefix,True)}</div><h1>{esc(b['title'])}</h1>{labels(b)}<p class="muted">全{len(b['episodes'])}話 ／ {b['characters']:,}字</p>{f'<p class="work-synopsis">{esc(b["synopsis"])}</p>' if b.get('synopsis') else ''}{note}<div class="work-actions"><a class="primary-link" data-start="{b['id']}" href="{prefix+start['path']}">最初から読む</a><a class="continue-link" data-continue="{b['id']}" hidden>続きから読む</a></div><button class="work-complete" data-complete-work="{b['id']}" aria-pressed="false">作品を読了にする</button><button id="offline-download" hidden>オフライン用にダウンロード</button></div>{picker}<h2 class="toc-heading">目次</h2>{'' if b['hidden'] else '<p><a href="../../text/'+b['id']+'.txt">目次をtxtで開く</a></p>'}{toc(b,prefix)}{work_navigation(b,books)}</main>'''
        write(b['path'],shell(b['title'],protect(body,b),b['path'],b))
        if not b['hidden'] and not b['spoiler']:paths.append(b['path'])
        for i,e in enumerate(b['episodes']):
            paragraphs=[];blank=False
            for line in e['body'].splitlines():
                if not line.strip(): blank=True;continue
                cls=' gap' if blank else '';blank=False
                paragraphs.append(f'<p id="p{len(paragraphs)}" class="paragraph{cls}">{esc(line)}</p>')
            content='\n'.join(paragraphs)
            select=''.join(f'<option value="{prefix+x["path"]}" {"selected" if x==e else ""}>{esc(x["title"])}{(" — "+esc(x["group"])) if b["id"] in GROUPED_BOOKS else ""}</option>' for x in ordered_episodes(b))
            body=f'''<main id="main"><div class="reader-toolbar"><a href="{prefix+b['path']}">{esc(b['title'])}</a><div><a data-open="toc-dialog" href="#episode-toc">目次</a><button id="bookmark-toggle" aria-pressed="false">しおりをはさむ</button><button data-open="search-dialog">検索</button></div></div><div class="reading-progress"><span id="reading-progress-bar"></span></div><header class="chapter-heading"><p class="muted">{esc(e['group'])}</p><h1>{esc(e['title'])}</h1><p class="muted">{e['characters']:,}字</p><label class="chapter-picker">各話へ移動 <select id="chapter-select">{select}</select></label></header>{nav_episodes(b,i,prefix)}<div id="reader-viewport" tabindex="0" aria-label="小説本文。縦書きでは横方向にスクロールできます"><article id="reader-content">{content}</article></div><div class="reader-bottom"><div class="page-controls"><button id="page-back">前のページ</button><span id="page-position" aria-live="polite"></span><button id="page-next">次のページ</button></div><div class="reading-actions"><button id="to-start">先頭に戻る</button><button id="mark-read" aria-pressed="false">既読にする</button><button id="tts-toggle" aria-pressed="false">読み上げ</button><button id="share-episode">この話を共有</button></div></div>{nav_episodes(b,i,prefix)}<section class="comments"><div class="clap-row"><button id="clap-button" aria-pressed="false">拍手する</button><span id="clap-count" class="muted" role="status"></span></div><button id="load-comments">コメントを読む・書く（GitHub）</button><p id="giscus-status" class="comment-status muted small" role="status"></p><div id="comments-thread"></div><!--ANON-SECTION--></section></main>'''
            body=body.replace('<div id="reader-viewport"', '<details id="episode-toc" class="inline-toc"><summary>各話の目次</summary>'+toc(b,prefix)+'</details><div id="reader-viewport"', 1)
            end_note=''
            if e['id']=='karabatan/ep2':
                end_note='<p class="episode-note" data-ep2-note>次はEP0をお読みください。既読の場合は<a href="ep3.html">EP3へ進めます</a>。</p>'
            if e['id']=='karabatan/ep0':
                end_note='<p class="episode-note">EP0の次はEP3です。選んだ読書ルートは引き継がれます。</p>'
            sequel={'haropinon/ep12':('haropinon-2','EP13'),'sknyune/ep11':('sknyune-2','EP12'),'sknyune-2/ep17':('sknyune-3','EP18')}.get(e['id'])
            if sequel:
                target=next(x for x in books if x['id']==sequel[0])
                end_note+=f'<p class="episode-note"><a href="{prefix}novels/{sequel[0]}/{sequel[1].lower()}.html">続編を読む · {target["title"]} {sequel[1]}</a></p>'
            body=body.replace('</header>'+nav_episodes(b,i,prefix),'</header><div class="episode-route">'+picker+'</div>'+nav_episodes(b,i,prefix))
            body=body.replace('<section class="comments">',end_note+'<div class="finish-row"><button id="finish-next">読み終えて次へ</button></div>'+work_navigation(b,books)+'<section class="comments">')
            if not b['hidden']:
                body=body.replace('</header>'+ '<div class="episode-route">','<p><a rel="alternate" type="text/plain" href="'+Path(e['path']).with_suffix('.txt').name+'">本文をtxtで開く</a></p></header><div class="episode-route">')
            anon=''
            if DISQUS_SHORTNAME:
                anon=f'<div class="anon-comments"><h3>ハンドルネームでコメント</h3><p class="muted small">Disqusの「名前」欄を選ぶと「ゲストとして投稿する」が表示されます。アカウント登録は不要ですが、メールアドレスの入力と管理者の承認が必要です。</p><button id="load-anon-comments" data-disqus-shortname="{DISQUS_SHORTNAME}">ハンドルネームでコメントを読む・書く</button><p id="disqus-status" class="comment-status muted small" role="status"></p><div id="disqus_thread"></div></div>'
            body=body.replace('<!--ANON-SECTION-->',anon)
            write(e['path'],shell(e['title']+' | '+b['title'],protect(body,b,e),e['path'],b,e))
            write(str(Path(e['path']).with_suffix('.txt')),text_preamble(b,e)+e['title']+'\n\n'+e['body']+'\n')
            if not b['hidden'] and not b['spoiler'] and e['id']!='haropinon/ep0':paths.append(e['path'])
    search_entries=[]
    for b in public:
        for e in b['episodes']:
            search_entries.append(dict(book=b['title'],title=e['title'],path=e['path'],text=e['body'],spoiler=bool(b['spoiler'])))
    write('search-index.json',json.dumps(search_entries,ensure_ascii=False,separators=(',',':'))+'\n')
    search_script="""<script>(()=>{const form=document.getElementById('global-search-form'),input=document.getElementById('global-search-input'),spoilerBox=document.getElementById('global-search-spoiler'),status=document.getElementById('global-search-status'),list=document.getElementById('global-search-results');let indexPromise;async function run(){const term=input.value.trim();if(!term)return;const includeSpoiler=spoilerBox.checked;status.textContent='検索しています…';list.replaceChildren();try{indexPromise=indexPromise||fetch('search-index.json').then(r=>{if(!r.ok)throw new Error();return r.json();});const entries=await indexPromise;let hits=0;for(const entry of entries){if(entry.spoiler&&!includeSpoiler)continue;let count=0,at=entry.text.indexOf(term),first=at;while(at>=0){count++;at=entry.text.indexOf(term,at+term.length);}if(!count)continue;hits++;const li=document.createElement('li'),a=document.createElement('a');a.href=entry.path;a.textContent=entry.book+' · '+entry.title+(entry.spoiler?'（ネタバレ注意）':'');const snip=document.createElement('p');snip.textContent=(first>30?'…':'')+entry.text.slice(Math.max(0,first-30),first+term.length+50).split(String.fromCharCode(10)).join(' ')+(count>1?'（'+count+'か所）':'');li.append(a,snip);list.append(li);if(hits>=100)break;}status.textContent=hits?hits+'件の話が見つかりました。':'見つかりませんでした。';}catch{status.textContent='検索データを読み込めませんでした。';}}form.addEventListener('submit',e=>{e.preventDefault();run();});spoilerBox.addEventListener('change',()=>{if(input.value.trim())run();});})();</script>"""
    search_main='<main id="main" class="home"><h1>全文検索</h1><p class="reader-intro">公開中の作品の本文から言葉を探します。初期状態では重大なネタバレのある作品（三次元保安官・裏：ハーロピノン共和国物語・桜月夜・千秋楽）を除きます。「ネタバレを含む」を選ぶとそれらの作品も対象になります。ハーロピノン共和国物語EP0はどちらでも検索できます。</p><form id="global-search-form"><label for="global-search-input">本文中の言葉</label><div class="search-row"><input id="global-search-input" type="search" required maxlength="100"><button type="submit">検索</button></div><label class="setting check"><input type="checkbox" id="global-search-spoiler"> ネタバレのある作品も含める</label></form><p id="global-search-status" role="status"></p><ol id="global-search-results"></ol>'+search_script+'</main>'
    write('search.html',shell('全文検索',search_main,'search.html'))
    characters=json.loads((ROOT/'content/characters.json').read_text(encoding='utf-8'))
    cards=[]
    for idx,c in enumerate(characters,1):
        search_text=(c['name']+' '+c['latin']+' '+c['birth']+' '+c['origin']+' '+c['ethnicity']+' '+c['title']+' '+c['summary']+' '+c['quote']+' '+c['likes']+' '+c['dislikes']+' '+c['style']).replace('\n',' ').lower()
        def br(x): return esc(x).replace('\n','<br>')
        cards.append(f'<article class="char-card" id="char-{idx:03d}" data-kana="{esc(c["name"])}" data-ethnicity="{esc(c["ethnicity"])}" data-birth="{c["birthSort"] or 0}" data-search="{esc(search_text)}"><h3><a class="char-anchor" href="#char-{idx:03d}">{esc(c["name"])}</a>{f' <span class="char-alias">{esc(c["latin"])}</span>' if c["latin"] else ""}</h3><p class="char-title">{br(c["title"])}</p><p class="char-meta">{esc(c["birth"])}生まれ／{esc(c["origin"])}／{esc(c["ethnicity"])}</p><blockquote class="char-quote">{br(c["quote"])}</blockquote><details class="char-detail"><summary>概要・プロフィール</summary><p>{br(c["summary"])}</p><p><strong>好きなもの:</strong> {br(c["likes"])}</p><p><strong>嫌いなもの:</strong> {br(c["dislikes"])}</p><p><strong>戦闘スタイル:</strong> {br(c["style"])}</p></details></article>')
    eth_counts={}
    for c in characters: eth_counts[c['ethnicity']]=eth_counts.get(c['ethnicity'],0)+1
    eth_options=''.join(f'<option value="{esc(e)}">{esc(e)}（{n}）</option>' for e,n in sorted(eth_counts.items(),key=lambda kv:-kv[1]))
    char_main=f'<main id="main" class="chars-page"><h1>登場人物一覧</h1><p class="muted">全{len(characters)}名。名前・ラテン文字表記・肩書き・概要から検索でき、民族で絞り込み、生年月日順にも並べ替えられます。</p><div class="char-controls"><input id="char-search" type="search" placeholder="名前・肩書き・概要で検索" aria-label="登場人物を検索"><select id="char-eth" aria-label="民族で絞り込み"><option value="">すべての民族</option>{eth_options}</select><select id="char-sort" aria-label="並び替え"><option value="kana">五十音順</option><option value="birth-asc">生年月日順（古い順）</option><option value="birth-desc">生年月日順（新しい順）</option></select></div><p id="char-count" class="muted" role="status"></p><div id="char-list" class="char-grid">{"".join(cards)}</div><p id="char-empty" class="muted" hidden>条件に合う登場人物がいません。</p></main>' + CHAR_SCRIPT
    write('characters.html',shell('登場人物一覧',char_main,'characters.html'))
    feed_entries=''.join(f'<entry><title>{esc(b["title"])}</title><link href="{BASE+b["path"]}"/><id>{BASE+b["path"]}</id><updated>{UPDATED}T00:00:00Z</updated><summary>{esc(b["note"] or (b["title"]+" 全"+str(len(b["episodes"]))+"話"))}</summary></entry>' for b in public)
    write('feed.xml','<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>RePubS 更新情報</title><link href="'+BASE+'feed.xml" rel="self"/><link href="'+BASE+'"/><id>'+BASE+'</id><updated>'+UPDATED+'T00:00:00Z</updated>'+feed_entries+'</feed>')
    build_text_access(books,write,BASE)
    # Submit the preferred, indexable HTML pages. Plain-text alternatives and
    # the feed remain accessible via their existing links, not competing entries.
    language_paths=build_language_atlas(ROOT, lambda path, content: write(path, content, reader_controls=False))
    paths += ['text/index.html','site-status.html','characters.html','soshu/index.html','currency/index.html',music_page.PATH,*language_paths]
    paths += [str(p.relative_to(ROOT)) for folder in ['地理','その他']
              for p in sorted((ROOT/folder).glob('*.html')) if p.name not in {'fast-visa.html','visa-status.html'}]
    lastmod={'soshu/index.html':'2026-12-18','index.html':'2026-12-19','currency/index.html':'2026-12-19','alpess/':'2026-12-11','alpess/playground/':'2026-12-11','alpess/v3/':'2026-12-13','alpess/v3/playground/':'2026-12-13',
             'frontaliss/':'2026-12-13','frontaliss/live/':'2026-12-13','frontaliss/vuisal/':'2026-12-13','reader.html':'2026-12-10','text/index.html':UPDATED,
             '地理/realtimemap.html':'2026-12-12', **dict.fromkeys(language_paths, '2026-12-10')}
    write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n'
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          +''.join(f'<url><loc>{BASE+quote(p)}</loc>'+ (f'<lastmod>{lastmod[p]}</lastmod>' if p in lastmod else '') + '</url>\n' for p in paths)
          +'</urlset>\n')
    write('content/manifest.json',json.dumps([dict(id=b['id'],file=b['source'],sha256=b['sha256'],episodes=len(b['episodes'])) for b in books],ensure_ascii=False,indent=2)+'\n')
    revision=finalize_pages(ROOT,GENERATED,BASE)
    print(f'Revision {revision}')
    print(f'Built {len(books)} works, {sum(len(b["episodes"]) for b in books)} episodes. All original text sources retained.')

if __name__=='__main__': build()
