import json
import re
import unittest
from pathlib import Path
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

ROOT=Path(__file__).resolve().parents[1]
BASE='https://soshuko.github.io/RePubReader/'
NEW={'soran','nurketo','deltai','knyuun','fokoi','riten','torska','durgu','tamak','karabar'}


class LanguageAtlasTest(unittest.TestCase):
    def test_navigation_redirects_and_search_discovery(self):
        home=(ROOT/'index.html').read_text(encoding='utf-8')
        self.assertIn('languages/index.html',home)
        self.assertNotIn('カラバル語を知る',home)
        self.assertIn('言語アイコン.png',home)
        listed=[unquote(url[0].text.removeprefix(BASE)) for url in ElementTree.parse(ROOT/'sitemap.xml').getroot()]
        self.assertEqual(len(listed),len(set(listed)))
        redirects={'karabar-overview':'languages/index.html','fullgrammar':'languages/grammar/index.html','langdictionary':'languages/dictionary/index.html'}
        for key,target in redirects.items():
            old=f'言語/{key}.html'
            self.assertNotIn(old,listed)
            html=(ROOT/old).read_text(encoding='utf-8')
            self.assertIn('noindex, follow',html)
            self.assertIn('url=../'+target,html)
        self.assertIn('languages/dictionary/index.html',listed)
        self.assertIn('languages/grammar/karabar.html',listed)
        self.assertTrue((ROOT/'languages/grammar/karabar.html').is_file())
        self.assertFalse((ROOT/'言語/lexicon/lexicon.json').is_file())
        for source in sorted((ROOT/'_language_content').glob('*.json')):
            page=f'languages/grammar/{source.stem}.html'
            self.assertIn(page,listed)
            self.assertTrue((ROOT/page).is_file())

    def test_language_pages_share_the_novel_site_style(self):
        home=(ROOT/'languages/index.html').read_text(encoding='utf-8')
        self.assertNotIn('<svg',home)
        self.assertNotIn('atlas-hero',home)
        self.assertIn('言語一覧',home)
        self.assertIn('言語アイコン',unquote(home))
        for page in ('index.html','grammar/index.html','grammar/aldia.html','dictionary/index.html'):
            html=(ROOT/'languages'/page).read_text(encoding='utf-8')
            self.assertIn('assets/reader/reader.css?v=',html)
            self.assertIn('class="site-header atlas-header"',html)
            self.assertIn('class="site-footer atlas-footer"',html)
            self.assertIn('repub-reader-settings-v2',html)
        dictionary=(ROOT/'languages/dictionary/index.html').read_text(encoding='utf-8')
        self.assertIn('<button type="submit" id="dict-submit">',dictionary)
        self.assertIn('id="dict-compare"',dictionary)
        self.assertNotIn('比べてみる',dictionary)
        self.assertNotIn('dict-samples',dictionary)
        for page in ('index.html','grammar/index.html'):
            html=(ROOT/'languages'/page).read_text(encoding='utf-8')
            for group in ('ヴァラリア語派','ウドゥルグ・ラプログ語派','アルディア語派'):
                self.assertIn('<h3>'+group+'</h3>',html)
            for native in ('Gutsma Alariska Gazig','Gertanes','Mitieri','toliner'):
                self.assertNotIn(native,html)

    def test_new_languages_share_the_navigation_and_dictionary_catalog(self):
        catalog=json.loads((ROOT/'languages/dictionary/data/catalog.json').read_text())
        by_id={row['id']:row for row in catalog}
        pages=[(ROOT/'languages'/path).read_text() for path in ('index.html','grammar/index.html')]
        self.assertEqual(len(by_id),20)
        self.assertIn('20言語',pages[0])
        for page in pages:
            for family, members in {
                'ダハレジネ語族': ('deltai',),
                'ヨウフォン語族': ('nurketo',),
                'ドルマルト語族': ('karabar','knyuun'),
            }.items():
                self.assertEqual(page.count(f'<h3>{family}</h3>'),1)
                group=page.split(f'<h3>{family}</h3>',1)[1].split('</ul>',1)[0]
                self.assertEqual(re.findall(r'\?lang=([a-z-]+)',group),list(members))
            for retired_label in ('北ドゥラム語派','南ドゥラム語派','ケルヒグ・スマリャフ語派','ヌルケト語派'):
                self.assertNotIn(f'<h3>{retired_label}</h3>',page)
        for key in NEW:
            for page in pages:
                self.assertIn(f'?lang={key}',page)
                self.assertIn(f'{key}.html',page)
                self.assertIn(by_id[key]['name'],page)
            self.assertGreater(by_id[key]['count'],0)
        from hashlib import sha256
        revision=sha256((ROOT/'languages/dictionary/data/catalog.json').read_bytes()).hexdigest()[:12]
        self.assertIn(f'data-catalog-revision="{revision}"',(ROOT/'languages/dictionary/index.html').read_text())

    def test_cyrillic_keeps_original_spelling_and_has_proportional_fonts(self):
        grammar=(ROOT/'languages/grammar/nyaugatil.html').read_text(encoding='utf-8')
        self.assertIn('Эм пӱр пиикам.　私は子供を見る。',grammar)
        css=(ROOT/'languages/atlas.css').read_text(encoding='utf-8')
        self.assertIn('font-family:"RePubS Cyrillic Serif",var(--reading-font)',css)
        self.assertIn('unicode-range:U+0400-052F',css)
        for weight in ('regular','bold'):
            path=ROOT/f'languages/fonts/repubs-cyrillic-serif-{weight}.woff'
            self.assertTrue(path.read_bytes().startswith(b'wOFF'))
        self.assertIn('SIL OPEN FONT LICENSE',(ROOT/'languages/fonts/OFL.txt').read_text())

    def test_all_grammar_articles_have_linked_chapters_and_curated_content(self):
        curated=sorted((ROOT/'_language_content').glob('*.json'))
        self.assertEqual(len(curated),20)
        for source in curated:
            data=json.loads(source.read_text(encoding='utf-8'))
            path=ROOT/f'languages/grammar/{data["id"]}.html'
            html=path.read_text(encoding='utf-8')
            self.assertIn(f'?lang={data["id"]}',html)
            self.assertEqual(len(data['parts']),4)
            chapters=[c for p in data['parts'] for c in p['sections']]
            self.assertGreaterEqual(len(chapters),20 if data["id"] in NEW else 25)
            self.assertIn('<table class="atlas-table">',html)
            self.assertGreaterEqual(len(html),19000)
            for section in chapters:
                id_=section['id']
                self.assertEqual(len(re.findall(r'\bid="'+id_+'"',html)),1)
                self.assertIn(f'href="#{id_}"',html)
            for href in re.findall(r'\bhref="([^"]+)"',html):
                url=urlsplit(href)
                if not url.scheme and url.path:
                    self.assertTrue((path.parent/unquote(url.path)).is_file(),href)
            self.assertNotRegex(html,r'開発メモ|TODO|未確定事項|全文原稿|file:///|ア[・ ]?プリオリ|ア[・ ]?ポステリオリ|(?i:a[ -]?priori|a[ -]?posteriori)')
