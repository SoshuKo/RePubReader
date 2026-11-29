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
    def test_source_fidelity_and_all_episodes(self):
        manifest=json.loads((ROOT/'content/manifest.json').read_text())
        counts={'karabatan':9,'haropinon':13,'haropinon-2':6,'sknyune':11,'sknyune-2':6,'ura-haropinon':6,'maid-of-sun':6,'concealer':6,'sheriff':12,'villains':5,'automata':6,'a741e9d3c60f':1,'b82d6f41a907':1}
        for item in manifest:
            raw=(ROOT/'content'/item['file']).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(),item['sha256'])
            source=raw.decode('utf-8-sig')
            # Remove only standalone work/volume/episode headings, never prose.
            remaining=[]
            for line in source.splitlines():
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
                self.assertEqual(re.sub(r'\s','',split_text.split('\n',1)[1]),re.sub(r'\s','',''.join(parser.body)))
            normalize=lambda s:re.sub(r'\s','',s)
            self.assertEqual(normalize(''.join(actual)),normalize(''.join(remaining)),item['file'])
        self.assertEqual(sum(counts.values()),88)

    def test_links_ids_and_retirement(self):
        for p in [ROOT/'index.html',ROOT/'reader.html',ROOT/'reading-order.html',*ROOT.glob('novels/**/*.html')]:
            parser=Article();parser.feed(p.read_text())
            self.assertEqual(len(parser.ids),len(set(parser.ids)),str(p))
            for link in parser.links:
                if link.startswith(('https:','http:','#','data:')):continue
                self.assertTrue((p.parent/unquote(urlsplit(link).path)).exists(),f'{p}: {link}')
        for removed in ['characters.html','glossary.html','correlation.html','audiocommentary.html','Taswar','ゲーム','ゲーム2','data','再構成.txt','パラジェイ編_再構成.txt']:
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
        for slug in ['sheriff','ura-haropinon']:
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
        self.assertIn('data-start="karabatan" href="../../novels/karabatan/ep1.html?v=',k)
        self.assertIn('data-episode-next rel="next" href="../../novels/karabatan/ep0.html?v=',(ROOT/'novels/karabatan/ep2.html').read_text())
        self.assertIn('data-episode-next rel="next" href="../../novels/karabatan/ep3.html?v=',(ROOT/'novels/karabatan/ep0.html').read_text())
        self.assertIn('novels/haropinon-2/ep13.html',(ROOT/'novels/haropinon/ep12.html').read_text())
        self.assertIn('novels/sknyune-2/ep12.html',(ROOT/'novels/sknyune/ep11.html').read_text())

    def test_native_toc_and_versioned_navigation(self):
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
                self.assertEqual(parse_qs(urlsplit(link).query).get('v'),[revision])
            if 'id="spoiler-gate"' in source:
                self.assertLess(source.index('id="spoiler-gate"'),source.index('id="episode-toc"'))
            self.assertIn('data-open="toc-dialog" href="#episode-toc"',source)
            for button in re.findall(r'<button\b[^>]*>',source):
                self.assertRegex(button,r'\bhidden\b')
        for name in ['index.html','reader.html','text/index.html','llms.txt','text/index.txt']:
            self.assertIn('v='+revision,(ROOT/name).read_text())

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

if __name__=='__main__':unittest.main()
