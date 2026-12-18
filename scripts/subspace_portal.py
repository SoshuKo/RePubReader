"""Editorial copy and page metadata for the Subspace World portal."""
import hashlib
from urllib.parse import quote

from discovery import schema


PORTAL_PATH = 'subspace-world.html'
PORTAL_TITLE = '亜空世界ポータル'
PORTAL_DESCRIPTION = '亜空世界（あくうせかい、Subspace World）は、架空の国々が地図と歴史を共有する共同創作企画です。世界観、小説、架空地図、創作言語、架空鉄道と、公式Discordでの創作・参加方法を紹介します。'
PORTAL_ICON = 'assets/images/subspace-world.png'
DISCORD = 'https://discord.gg/vY48vaDcY5'
WIKI = 'https://subspaceworld.miraheze.org/wiki/'
WORLD = WIKI + quote('亜空世界')
RULES = 'https://subspaceworld.miraheze.org/wiki/' + quote('亜空世界Wiki:協同創作機構規約')


def portal_head(root, base):
    css = 'assets/reader/subspace-world.css'
    version = hashlib.sha256((root / css).read_bytes()).hexdigest()[:12]
    url = base + PORTAL_PATH
    home = base + 'index.html'
    icon = base + PORTAL_ICON
    metadata = schema({'@graph': [
        {'@type': 'WebPage', '@id': url, 'url': url, 'name': PORTAL_TITLE,
         'description': PORTAL_DESCRIPTION, 'inLanguage': 'ja',
         'isPartOf': {'@type': 'WebSite', 'name': 'RePubS', 'url': home},
         'about': {'@type': 'Thing', 'name': '亜空世界', 'alternateName': 'Subspace World', 'url': WORLD},
         'primaryImageOfPage': {'@type': 'ImageObject', 'url': icon, 'width': 240, 'height': 240},
         'breadcrumb': {'@id': url + '#breadcrumb'}},
        {'@type': 'BreadcrumbList', '@id': url + '#breadcrumb', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'RePubS', 'item': home},
            {'@type': 'ListItem', 'position': 2, 'name': PORTAL_TITLE, 'item': url},
        ]},
    ]})
    return (f'<link rel="stylesheet" href="{css}?v={version}">'
            '<meta property="og:site_name" content="RePubS">'
            '<meta property="og:locale" content="ja_JP">'
            '<meta property="og:image:width" content="240">'
            '<meta property="og:image:height" content="240">'
            '<meta property="og:image:alt" content="青地に白い地球を描いた亜空世界のアイコン">'
            '<meta name="twitter:card" content="summary">'
            + metadata)


def portal_body():
    return f'''<main id="main" class="home subspace-portal">
  <p class="subspace-back small"><a href="index.html#first-guide">← 亜空世界とは（RePubS）</a></p>
  <section aria-labelledby="portal-title">
    <header class="subspace-heading">
      <img src="{PORTAL_ICON}" alt="" width="64" height="64">
      <div><h1 id="portal-title">{PORTAL_TITLE}</h1><p class="muted small">協同創作機構「亜空世界」</p></div>
    </header>
    <p>亜空世界（あくうせかい、Subspace World）は、架空の国々が同じ地図と歴史を共有する共同創作の世界です。地球によく似た惑星を舞台に、国ごとの言葉や暮らし、そこで起きた出来事を持ち寄って作っています。</p>
    <div class="subspace-actions">
      <a class="primary-link community-discord" href="{DISCORD}">公式Discordに参加する <span aria-hidden="true">↗</span></a>
      <a class="community-wiki" href="{WORLD}">亜空世界Wikiで地図と世界史を見る</a>
    </div>
  </section>

  <section class="subspace-section" aria-labelledby="creation-title">
    <h2 id="creation-title">Discordでどんな話をしている？</h2>
    <p>地理地図会議では、国境をまたぐ川や山脈をどこに描くか、周辺の地形を見ながら案を出し合います。農学食文化会議では「この国では何を主食にしている？」という話から、米や麦が育つ土地や、足りない作物をどこから仕入れるかまで話が広がります。</p>
    <p>世界史を作るときも、同じ出来事をそれぞれの国から見直します。たとえば、カラベイの独立は、アルモナ側から見ると海外領土を失った後も、通商や基地をめぐる関係が続く話です。現実の地理や歴史も手がかりにしながら、隣の国の設定と照らし合わせて考えます。</p>
  </section>

  <section class="subspace-section" aria-labelledby="works-title">
    <h2 id="works-title">亜空世界の創作を見てみる</h2>
    <div class="subspace-works">
      <article><h3><a href="novels/karabatan/index.html">小説 ― カラバァタン共和国物語</a></h3><p>一本のナイフが親から子、子から孫へ渡る間に、カラベイがたどった約百年を描きます。</p></article>
      <article><h3><a href="地理/realtimemap.html">架空鉄道 ― カラベイ地理・交通案内</a></h3><p>駅や路線を地図に描き、時刻表を作る。RePubSでは設定上のダイヤに沿って列車が走ります。</p></article>
      <article><h3><a href="languages/index.html">創作言語 ― 文法と辞書</a></h3><p>ヴァラリア語やアルディア語など、作中の言語の文法や辞書を公開しています。<a href="alpess/">Alpess</a>ではアルディア語でプログラムを書けます。</p></article>
      <article><h3><a class="community-wiki" href="{WIKI + quote('国家の一覧')}">架空国家 ― 亜空世界Wikiの国家一覧</a></h3><p>各国の記事には、国旗や地図、歴史、制度、文化など、その国の設定がまとまっています。</p></article>
    </div>
  </section>

  <section class="subspace-section" aria-labelledby="join-title">
    <h2 id="join-title">参加するには</h2>
    <p>駅名を一つ考える、短い話を書く、郷土料理を考える。気になる話題があれば、Discordで聞いてみてください。国を担当せず、好きな分野から創作に加わることもできます。</p>
    <p>創作に参加するときは、Discordの「自己紹介」で挨拶し、サーバー内の案内に沿って参加申請をしてください。手続きは<a class="community-wiki" href="{RULES}">協同創作機構規約</a>にも載っています。</p>
    <div class="subspace-actions"><a class="primary-link community-discord" href="{DISCORD}">公式Discordに参加する <span aria-hidden="true">↗</span></a></div>
  </section>
</main>'''
