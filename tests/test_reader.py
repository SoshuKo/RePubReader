"""Run with python -m unittest discover -s tests -p 'test_reader.py'."""
import hashlib, html, json, re, unittest
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote,urlsplit,parse_qs

ROOT=Path(__file__).resolve().parents[1]

class Article(HTMLParser):
    def __init__(self):
        super().__init__();self.inside=False;self.body=[];self.links=[];self.ids=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='article' and a.get('id')=='reader-content':self.inside=True
        if 'id' in a:self.ids.append(a['id'])
        if self.inside and tag=='p':self.body.append('')
        for key in ('src','href'):
            if key in a:self.links.append(a[key])
    def handle_endtag(self,tag):
        if tag=='article':self.inside=False
    def handle_data(self,data):
        if self.inside and self.body:self.body[-1]+=data

class ReaderContent(unittest.TestCase):
    def test_retired_tourism_is_not_linked_or_published(self):
        from urllib.parse import unquote
        source=(ROOT/'index.html').read_text()
        self.assertNotIn('カラベイを知る',source)
        self.assertNotIn('カラベイ観光局',source)
        self.assertNotIn('観光/',unquote(source))
        self.assertNotIn('観光/',unquote((ROOT/'sitemap.xml').read_text()))
        self.assertIn('  - "観光"',(ROOT/'_config.yml').read_text())
        self.assertIn('地理/realtimemap.html',source)
        self.assertIn('その他/visa-top.html',source)


    def test_home_live_rail_preview(self):
        home=(ROOT/'index.html').read_text()
        self.assertIn('id="home-rail-preview"',home)
        self.assertIn('id="home-rail-trains"',home)
        self.assertLess(home.index('id="home-rail-preview"'),home.index('id="updates"'))
        for path in ('assets/reader/home-rail.css','assets/reader/home-rail.js','地理/assets/js/rail-network.js','地理/assets/js/rail-timetable.js'):
            self.assertIn(path+'?v=',home)
            self.assertTrue((ROOT/path).is_file())
        preview=home.split('id="home-rail-preview"',1)[1].split('</section>',1)[0]
        self.assertIn('href="地理/realtimemap.html"',preview)
        self.assertNotIn('<iframe',preview)

    def test_home_update_reuses_status_details(self):
        home=(ROOT/'index.html').read_text()
        status=(ROOT/'site-status.html').read_text()
        updates=home.split('id="updates"',1)[1].split('</section>',1)[0]
        self.assertIn('<details><summary>',updates)
        self.assertIn('『桜月夜』を追加</summary>',updates)
        for value in ('<time datetime="2026-12-09">2026-12-09</time>',
                      '新版の小説18作品・150話', '追加した作品',
                      'novels/sakura-tsukiyo/index.html">桜月夜</a>'):
            self.assertIn(value,updates)
            self.assertIn(value,status)
        self.assertNotIn('旧ページについて',home)
        self.assertNotIn('旧ページについて',status)


    def test_source_fidelity_and_all_episodes(self):
        manifest=json.loads((ROOT/'content/manifest.json').read_text())
        counts={'karabatan':9,'haropinon':13,'haropinon-2':6,'sknyune':11,'sknyune-2':6,'ura-haropinon':6,'maid-of-sun':6,'concealer':6,'sheriff':12,'villains':5,'automata':6,'robin-footer':8,'alrata':20,'sknyune-3':6,'aduin':7,'tadaima-shoukaichu':7,'senshuraku':10,'sakura-tsukiyo':6,'a741e9d3c60f':1,'b82d6f41a907':1}
        for item in manifest:
            raw=(ROOT/'content'/item['file']).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(),item['sha256'])
            source=raw.decode('utf-8-sig')
            # Remove only standalone work/volume/episode headings, never prose.
            remaining=[]
            for i, line in enumerate(source.splitlines()):
                if item['id'] in {'robin-footer','alrata','sknyune-3','aduin','tadaima-shoukaichu','senshuraku'} and i == 0:continue
                if item['id'] == 'tadaima-shoukaichu' and line == '只今ショウカイ中　付録':continue
                if item['id'] == 'alrata' and re.fullmatch(r'(?:第[一二三]部|[一二三四五六七])　.+',line):continue
                if item['id'] in {'sknyune-3','aduin','tadaima-shoukaichu','senshuraku','sakura-tsukiyo'} and re.fullmatch(r'EP[0-9]+(?:　.+|「.+」)',line):continue
                if re.fullmatch(r'偽書0[12][:：].*',line):continue
                if re.fullmatch(r'EP\d+(?:\.\d+)?|Anomaly\d+[:：].*|第[一二三四五六七八九十百\d]+話[\s　].*',line):continue
                if line in ('燃費不良オートマタ','悪役の幕間','メイド・オブ・サン','裏: ハーロピノン共和国物語','コンシーラー: 超常部門対策課','スクニューネ共和国物語_v2（統合版）','スクニューネ共和国物語Ⅱ（統合版）','三次元保安官','三次元保安官 Dreams for the Future','三次元保安官 Awakening'):continue
                remaining.append(line)
            catalog_text=(ROOT/'assets/reader/catalog.js').read_text()
            catalog=json.loads(catalog_text.removeprefix('window.READER_CATALOG = ').strip().removesuffix(';'))
            private_catalog=ROOT/'novels'/item['id']/'catalog.js'
            if private_catalog.exists():
                catalog+=json.loads(private_catalog.read_text().removeprefix('window.READER_CATALOG.push(...').strip().removesuffix(');'))
            book=next(b for b in catalog if b['id']==item['id'])
            self.assertEqual(len(book['episodes']),counts[item['id']])
            actual=[]
            for episode in book['episodes']:
                parser=Article();parser.feed((ROOT/episode['path']).read_text());actual.extend(parser.body)
                split_text=(ROOT/episode['path']).with_suffix('.txt').read_text()
                if '--- 本文 ---\n\n' in split_text:
                    split_text=split_text.split('--- 本文 ---\n\n',1)[1]
                self.assertTrue(split_text.startswith(episode['title']+'\n\n'))
                self.assertEqual([line for line in split_text.splitlines()[2:] if line.strip()],[line.rstrip('\n') for line in parser.body])
            normalize=lambda s:re.sub(r'\s','',s)
            if item['id'] in {'robin-footer','alrata','sknyune-3','aduin','tadaima-shoukaichu','senshuraku','sakura-tsukiyo'}:
                self.assertEqual([line.rstrip('\n') for line in actual],
                                 [line for line in remaining if line.strip()], item['file'])
            else:
                self.assertEqual(normalize(''.join(actual)),normalize(''.join(remaining)),item['file'])
        self.assertEqual(sum(counts.values()),152)

    def test_new_works_discoverable_with_parts_and_subtitles(self):
        import xml.etree.ElementTree as ET
        index=json.loads((ROOT/'search-index.json').read_text())
        for slug, first in {'robin-footer':'ep1','alrata':'part-1-chapter-1','sknyune-3':'ep18','aduin':'ep01'}.items():
            work=f'novels/{slug}/index.html'
            episode=f'novels/{slug}/{first}.html'
            for path in ('index.html','reader.html','reading-order.html','feed.xml','sitemap.xml'):
                self.assertIn(work,(ROOT/path).read_text(),path)
            self.assertIn(f'text/{slug}.txt',(ROOT/'text/index.txt').read_text())
            self.assertTrue(any(e['path']==episode and e['text'] for e in index))
            self.assertIn('id="offline-download"',(ROOT/work).read_text())
        alrata=(ROOT/'novels/alrata/index.html').read_text()
        for title in ('第一部　食卓','第二部　国','第三部　帰り道'):
            self.assertIn(f'class="toc-group">{title}',alrata)
        self.assertIn('EP1　第一話　野良犬たちの天幕',(ROOT/'novels/robin-footer/index.html').read_text())
        self.assertIn('novels/sknyune-3/ep18.html',(ROOT/'novels/sknyune-2/ep17.html').read_text())
        ET.parse(ROOT/'feed.xml')

    def test_finale_and_new_side_story(self):
        new_entries={'tadaima-shoukaichu':'ep01','senshuraku':'ep1'}
        for slug,chapter in new_entries.items():
            work=f'novels/{slug}/index.html'
            for page in ('index.html','reader.html','reading-order.html','feed.xml'):
                self.assertIn(work,(ROOT/page).read_text(),page)
            self.assertTrue((ROOT/'novels'/slug/(chapter+'.html')).exists())
            self.assertTrue((ROOT/'text'/(slug+'.txt')).exists())
        appendix='novels/tadaima-shoukaichu/appendix'
        work=(ROOT/'novels/tadaima-shoukaichu/index.html').read_text()
        self.assertIn('全7話',work)
        self.assertIn(appendix+'.html',work)
        self.assertIn(appendix+'.txt',(ROOT/'text/index.html').read_text())
        self.assertIn('カラベイ海軍 第1艦隊資料',(ROOT/(appendix+'.txt')).read_text())
        self.assertNotIn('novels/senshuraku/ep1.txt',(ROOT/'text/index.html').read_text())
        self.assertNotIn('novels/senshuraku/ep1.html',(ROOT/'sitemap.xml').read_text())
        index=json.loads((ROOT/'search-index.json').read_text())
        for slug,count,spoiler in (('senshuraku',10,True),('tadaima-shoukaichu',7,False)):
            entries=[e for e in index if e['path'].startswith(f'novels/{slug}/')]
            self.assertEqual(len(entries),count)
            self.assertTrue(all(e['spoiler']==spoiler for e in entries))
        self.assertIn('EP1「開演前」',(ROOT/'novels/senshuraku/ep1.html').read_text())
        self.assertIn('EP01　只今紹介中',(ROOT/'novels/tadaima-shoukaichu/ep01.html').read_text())

    def test_sakura_tsukiyo(self):
        for page in ('index.html','reader.html'):
            page_html=(ROOT/page).read_text()
            genres=re.search(r'<section class="genre-section".*?</section>',page_html,re.S)[0]
            self.assertNotIn('桜月夜',genres)
            self.assertIn('ロビンフッター',genres)
            self.assertIn('novels/sakura-tsukiyo/index.html',page_html)

        work='novels/sakura-tsukiyo/index.html'
        for page in ('index.html','reader.html','reading-order.html','site-status.html','feed.xml','text/index.html'):
            self.assertIn(work,(ROOT/page).read_text(),page)
        source=(ROOT/'novels/sakura-tsukiyo/ep01.html').read_text()
        self.assertIn('EP01　奉納所の赤子',source)
        self.assertIn('裏：ハーロピノン共和国物語の読了後',source)
        self.assertNotIn('novels/sakura-tsukiyo/ep01.html',(ROOT/'sitemap.xml').read_text())
        entries=[e for e in json.loads((ROOT/'search-index.json').read_text()) if e['path'].startswith('novels/sakura-tsukiyo/')]
        self.assertEqual(len(entries),6)
        self.assertTrue(all(e['spoiler'] for e in entries))
        characters=json.loads((ROOT/'content/characters.json').read_text())
        self.assertEqual(len(characters),len({c['name'] for c in characters}))
        names=['カクヤ・ハルゼラ','サヌキ・ハルゼラ','オウナ・ハルゼラ','シモツキ・テンラン','サツキ・スノサメ','ギラビト']
        self.assertTrue(set(names).issubset({c['name'] for c in characters}))

    def test_links_ids_and_retirement(self):
        for p in [ROOT/'index.html',ROOT/'reader.html',ROOT/'reading-order.html',*ROOT.glob('novels/**/*.html')]:
            parser=Article();parser.feed(p.read_text())
            self.assertEqual(len(parser.ids),len(set(parser.ids)),str(p))
            for link in parser.links:
                if link.startswith(('https:','http:','#','data:')):continue
                self.assertTrue((p.parent/unquote(urlsplit(link).path)).exists(),f'{p}: {link}')
        for removed in ['glossary.html','correlation.html','audiocommentary.html','Taswar','ゲーム','ゲーム2','data','再構成.txt','パラジェイ編_再構成.txt']:
            self.assertFalse((ROOT/removed).exists())
        self.assertTrue((ROOT/'novels/karabatan/ep4.5.html').exists())
        home=(ROOT/'index.html').read_text()
        parser=Article();parser.feed(home)
        self.assertIn('reader.html',[urlsplit(href).path for href in parser.links])
        self.assertIn('assets/images/Century.GIF',home)
        self.assertNotIn('タイトル.png',home)

    def test_hidden_editions_are_not_advertised(self):
        for name in ['index.html','reader.html','reading-order.html','assets/reader/catalog.js','sitemap.xml','llms.txt','text/index.html','text/index.txt','site-status.json']:
            text=(ROOT/name).read_text()
            self.assertNotIn('偽書',text,name)
            self.assertNotIn('EPisodeEucomis',text,name)
            self.assertNotIn('EPisodeSnowdrop',text,name)
        for slug in ['a741e9d3c60f','b82d6f41a907']:
            for p in (ROOT/'novels'/slug).glob('*.html'):
                self.assertIn('noindex,nofollow,nosnippet',p.read_text())
        self.assertIn('class="colophon-mark"',(ROOT/'index.html').read_text())

    def test_spoiler_gates_and_static_navigation(self):
        for slug in ['sheriff','ura-haropinon','senshuraku','sakura-tsukiyo']:
            for p in (ROOT/'novels'/slug).glob('*.html'):
                source=p.read_text()
                self.assertIn('ネタバレ注意：本作品には、亜空世界全体に関わる重大な情報が含まれます。共和国物語シリーズを読了してからお読みいただくことを強く推奨します。',source)
                self.assertIn('<details id="spoiler-gate"',source)
                self.assertNotIn('<details id="spoiler-gate" open',source)
                self.assertLess(source.index('id="spoiler-gate"'),source.index('class="protected-content"'))
                self.assertIn('内容を了承して読む',source)
                self.assertIn('推奨読書順を確認する',source)
                self.assertIn('作品一覧に戻る',source)
        k=(ROOT/'novels/karabatan/index.html').read_text()
        self.assertIn('data-start="karabatan" href="../../novels/karabatan/ep1.html"',k)
        self.assertIn('data-episode-next rel="next" href="../../novels/karabatan/ep0.html"',(ROOT/'novels/karabatan/ep2.html').read_text())
        self.assertIn('data-episode-next rel="next" href="../../novels/karabatan/ep3.html"',(ROOT/'novels/karabatan/ep0.html').read_text())
        self.assertIn('novels/haropinon-2/ep13.html',(ROOT/'novels/haropinon/ep12.html').read_text())
        self.assertIn('novels/sknyune-2/ep12.html',(ROOT/'novels/sknyune/ep11.html').read_text())

    def test_native_toc_and_stable_navigation(self):
        revision=json.loads((ROOT/'site-status.json').read_text())['revision']
        self.assertRegex(revision,r'^[0-9a-f]{16}$')
        for p in ROOT.glob('novels/**/*.html'):
            source=p.read_text()
            self.assertIn(f'<meta name="repub:revision" content="{revision}">',source)
            canonical=re.search(r'<link rel="canonical" href="([^"]+)"',source)[1]
            self.assertFalse(urlsplit(canonical).query)
            if p.name=='index.html':continue
            # A native disclosure contains ordinary links in every episode;
            # the same editorial order as its work page, without JS or selects.
            toc=re.search(r'<details id="episode-toc".*?</details>',source,re.S)[0]
            parser=Article();parser.feed(toc)
            work_parser=Article();work_parser.feed(re.search(r'<ol class="episode-list">.*?</ol>',(p.parent/'index.html').read_text(),re.S)[0])
            expected=[urlsplit(link).path for link in work_parser.links
                      if '/'+p.parent.name+'/' in link and not urlsplit(link).path.endswith('index.html')]
            self.assertEqual([urlsplit(link).path for link in parser.links],list(dict.fromkeys(expected)))
            for link in parser.links:
                self.assertNotIn('v',parse_qs(urlsplit(link).query))
            if 'id="spoiler-gate"' in source:
                self.assertLess(source.index('id="spoiler-gate"'),source.index('id="episode-toc"'))
            self.assertIn('data-open="toc-dialog" href="#episode-toc"',source)
            for button in re.findall(r'<button\b[^>]*>',source):
                self.assertRegex(button,r'\bhidden\b')
        for name in ['index.html','reader.html','text/index.html','llms.txt','text/index.txt']:
            self.assertNotIn('v='+revision,(ROOT/name).read_text())

    def test_character_directory_is_current_not_retired(self):
        base='https://soshuko.github.io/RePubReader/'
        status=json.loads((ROOT/'site-status.json').read_text())
        self.assertEqual(status['characters'],base+'characters.html')
        self.assertTrue((ROOT/'characters.html').is_file())
        self.assertNotIn(status['characters'],[entry['url'] for entry in status['retired']])
        for entry in status['retired']:
            self.assertFalse((ROOT/unquote(entry['url'].removeprefix(base))).exists(),entry['url'])
        for name in ('site-status.html','404.html','text/index.txt','llms.txt'):
            source=(ROOT/name).read_text()
            self.assertIn(base+'characters.html',source,name)
            self.assertNotIn('登場人物辞典',source,name)
        self.assertNotIn("('登場人物辞典', 'characters.html')",(ROOT/'scripts/text_access.py').read_text())

    def test_text_discovery_without_javascript(self):
        import xml.etree.ElementTree as ET
        paths=['text/index.html','site-status.html','404.html']
        for name in paths:
            source=(ROOT/name).read_text()
            self.assertNotIn('<script',source)
            parser=Article();parser.feed(source)
            for link in parser.links:
                base='https://soshuko.github.io/RePubReader/'
                if link.startswith(base):target=ROOT/unquote(urlsplit(link[len(base):]).path)
                elif link.startswith(('http:','https:','#')):continue
                else:target=(ROOT/name).parent/unquote(urlsplit(link).path)
                self.assertTrue(target.exists(),f'{name}: {link}')
        for name in ['llms.txt','text/index.txt',*['text/'+p.name for p in (ROOT/'text').glob('*.txt')]]:
            for link in re.findall(r'https://soshuko.github.io/RePubReader/[^\s)]+',(ROOT/name).read_text()):
                target=ROOT/unquote(urlsplit(link).path.removeprefix('/RePubReader/'))
                self.assertTrue(target.exists(),f'{name}: {link}')
        text_index=(ROOT/'text/index.html').read_text()
        self.assertIn('novels/karabatan/ep1.txt',text_index)
        self.assertNotIn('novels/sheriff/episode-01.txt',text_index)
        self.assertNotIn('novels/haropinon/ep0.txt',text_index)
        self.assertIn('type="text/plain"',(ROOT/'novels/karabatan/ep1.html').read_text())
        self.assertIn('本文をtxtで開く',(ROOT/'novels/karabatan/ep1.html').read_text())
        for name in ['novels/sheriff/episode-01.txt','novels/ura-haropinon/ep1.txt','novels/haropinon/ep0.txt']:
            self.assertIn('--- 本文 ---',(ROOT/name).read_text())
        self.assertIn('noindex,follow',(ROOT/'404.html').read_text())
        sitemap=ET.fromstring((ROOT/'sitemap.xml').read_text())
        ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
        urls={e.find('s:loc',ns).text:e for e in sitemap}
        self.assertIsNotNone(urls['https://soshuko.github.io/RePubReader/text/index.html'].find('s:lastmod',ns))

    def test_search_metadata_and_sitemap(self):
        from html import unescape
        from xml.etree import ElementTree as ET
        base='https://soshuko.github.io/RePubReader/'
        urls=[entry[0].text for entry in ET.parse(ROOT/'sitemap.xml').getroot()]
        self.assertEqual(len(urls),len(set(urls)))
        for url in urls:
            self.assertTrue(url.startswith(base) and url.endswith(('.html','/')),url)
            target=ROOT/unquote(url.removeprefix(base))
            source=(target/'index.html' if url.endswith('/') else target).read_text()
            canonical=re.search(r'<link rel="canonical" href="([^"]+)"',source)[1]
            self.assertEqual(canonical,url)
            self.assertNotRegex(source,r'<meta name="robots" content="[^"]*noindex')
        self.assertIn(base+'novels/karabatan/ep1.html',urls)
        for path in ('alpess/', 'alpess/playground/', 'alpess/v3/', 'alpess/v3/playground/',
                     'frontaliss/', 'frontaliss/live/', 'frontaliss/vuisal/'):
            self.assertIn(base+path,urls)
            source=(ROOT/path/'index.html').read_text().split('</head>',1)[0]
            self.assertIn('name="description"',source)
            self.assertIn('property="og:url" content="'+base+path+'"',source)
            self.assertIn('assets/reader/analytics.js',source)
            structured=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',source)[1])
            self.assertEqual(structured['url'],base+path)
        self.assertNotIn(base+'frontaliss/examples/ticket/',urls)
        self.assertNotIn(base+'frontaliss/examples/document/',urls)
        self.assertNotIn(base+'frontaliss/live/?embed=1',urls)
        self.assertNotIn(base+'search.html',urls)
        self.assertNotIn(base+'novels/haropinon/ep0.html',urls)
        home=(ROOT/'index.html').read_text()
        self.assertIn('<title>亜空世界のWeb小説・創作言語・架空鉄道 | RePubS</title>',home)
        self.assertIn('<h1>亜空世界とは</h1>',home)
        self.assertIn('<a href="alpess/"><img src="alpess/assets/alpess.png"',home)
        self.assertIn('同じ地図と歴史を共有する共同創作',home)
        self.assertIn('href="index.html#first-guide">亜空世界</a>',(ROOT/'reader.html').read_text())
        def episode(n): return (ROOT/f'novels/karabatan/ep{n}.html').read_text()
        def description(source):
            return unescape(re.search(r'<meta name="description" content="([^"]+)"',source)[1])
        self.assertNotEqual(description(episode(1)),description(episode(2)))
        data=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',episode(1))[1])
        self.assertEqual(data['@type'],'BreadcrumbList')
        self.assertEqual([c['item'] for c in data['itemListElement']],
                         [base+'index.html',base+'novels/karabatan/index.html',base+'novels/karabatan/ep1.html'])
        protected=(ROOT/'novels/sakura-tsukiyo/ep01.html').read_text()
        self.assertIn('noindex,nofollow,nosnippet',protected)
        self.assertNotIn('BreadcrumbList',protected)

if __name__=='__main__':unittest.main()
