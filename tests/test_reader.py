"""Run with python -m unittest discover -s tests -p 'test_reader.py'."""
import hashlib, html, json, re, unittest
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote,urlsplit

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
        counts={'karabatan':9,'haropinon':13,'haropinon-2':6,'sknyune':11,'sknyune-2':6,'ura-haropinon':6,'maid-of-sun':6,'concealer':6,'sheriff':12,'villains':5,'automata':6}
        for item in manifest:
            raw=(ROOT/'content'/item['file']).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(),item['sha256'])
            source=raw.decode('utf-8-sig')
            # Remove only standalone work/volume/episode headings, never prose.
            remaining=[]
            for line in source.splitlines():
                if re.fullmatch(r'EP\d+(?:\.\d+)?|Anomaly\d+[:：].*|第[一二三四五六七八九十百\d]+話[\s　].*',line):continue
                if line in ('燃費不良オートマタ','悪役の幕間','メイド・オブ・サン','裏: ハーロピノン共和国物語','コンシーラー: 超常部門対策課','スクニューネ共和国物語_v2（統合版）','スクニューネ共和国物語Ⅱ（統合版）','三次元保安官','三次元保安官 Dreams for the Future','三次元保安官 Awakening'):continue
                remaining.append(line)
            catalog_text=(ROOT/'assets/reader/catalog.js').read_text()
            catalog=json.loads(catalog_text.removeprefix('window.READER_CATALOG = ').strip().removesuffix(';'))
            book=next(b for b in catalog if b['id']==item['id'])
            self.assertEqual(len(book['episodes']),counts[item['id']])
            actual=[]
            for episode in book['episodes']:
                parser=Article();parser.feed((ROOT/episode['path']).read_text());actual.extend(parser.body)
            normalize=lambda s:re.sub(r'\s','',s)
            self.assertEqual(normalize(''.join(actual)),normalize(''.join(remaining)),item['file'])
        self.assertEqual(sum(counts.values()),86)

    def test_links_ids_and_retirement(self):
        for p in [ROOT/'index.html',ROOT/'reader.html',*ROOT.glob('novels/**/*.html')]:
            parser=Article();parser.feed(p.read_text())
            self.assertEqual(len(parser.ids),len(set(parser.ids)),str(p))
            for link in parser.links:
                if link.startswith(('https:','http:','#','data:')):continue
                self.assertTrue((p.parent/unquote(urlsplit(link).path)).exists(),f'{p}: {link}')
        for removed in ['characters.html','glossary.html','correlation.html','audiocommentary.html','Taswar','ゲーム','ゲーム2','data','再構成.txt','パラジェイ編_再構成.txt']:
            self.assertFalse((ROOT/removed).exists())
        self.assertTrue((ROOT/'novels/karabatan/ep4.5.html').exists())
        home=(ROOT/'index.html').read_text()
        self.assertIn('href="reader.html"',home)
        self.assertIn('assets/images/Century.GIF',home)
        self.assertNotIn('タイトル.png',home)

if __name__=='__main__':unittest.main()
