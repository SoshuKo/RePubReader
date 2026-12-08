"""Editorial navigation. No plot summaries or appendix data belong here."""
MAIN = ['karabatan', 'haropinon', 'haropinon-2', 'sknyune', 'sknyune-2', 'sknyune-3', 'senshuraku']
ALL = ['karabatan', 'haropinon', 'haropinon-2', 'robin-footer', 'alrata', 'sknyune', 'tadaima-shoukaichu', 'villains',
       'sknyune-2', 'aduin', 'sknyune-3', 'maid-of-sun', 'concealer', 'sheriff', 'ura-haropinon', 'sakura-tsukiyo', 'automata', 'senshuraku']
GENRES = {
    'karabatan': '歴史・政治・宗教', 'haropinon': '学園・青春・思想',
    'sknyune': '音楽・バンド・民族文化', 'maid-of-sun': 'メイド・お仕事・ヒーロー',
    'robin-footer': '民話・歴史・戦争', 'alrata': '家族・食卓・革命',
    'aduin': 'お仕事・音楽・AI',
    'tadaima-shoukaichu': '海軍・お仕事・群像劇',
    'sakura-tsukiyo': '民話・家族・記憶',
    'concealer': '警察・不可思議な事件', 'automata': 'グルメ・旅行・異文化',
}
LABELS = {
    'karabatan': ['本編', '初読向け', '特殊な読書順'],
    'haropinon': ['本編', '初読向け'],
    'haropinon-2': ['本編', '続編', '前作読了推奨'],
    'sknyune': ['本編', '初読向け'],
    'sknyune-2': ['本編', '続編', '前作読了推奨'],
    'villains': ['外伝', '前作読了推奨'],
    'maid-of-sun': ['外伝', '初読向け'],
    'concealer': ['外伝', '初読向け'],
    'sheriff': ['外伝', '重大なネタバレ注意'],
    'ura-haropinon': ['外伝', '重大なネタバレ注意'],
    'automata': ['外伝', '初読向け'],
    'robin-footer': ['外伝', '初読向け'],
    'alrata': ['外伝', '前作読了推奨'],
    'aduin': ['外伝', '前作読了推奨'],
    'sknyune-3': ['本編', '続編', '前作読了推奨'],
    'tadaima-shoukaichu': ['外伝', '初読向け'],
    'sakura-tsukiyo': ['外伝', '前作読了推奨', '重大なネタバレ注意'],
    'senshuraku': ['本編', '最終章', '重大なネタバレ注意'],
}
NOTES = {
    'karabatan': '初めて読む方には、EP1 → EP2 → EP0 → EP3 → EP4 → EP4.5 → EP5 → EP6 → EP7 の順をおすすめします。目次から好きな話を選ぶこともできます。',
    'haropinon': 'EP0はカラバァタン共和国物語の読了者向けプロローグです。未読の方はEP1からお読みください。',
    'haropinon-2': 'ハーロピノン共和国物語の続編です。EP13から始まります。',
    'sknyune-2': 'スクニューネ共和国物語の続編です。EP12から始まります。',
    'villains': 'スクニューネ共和国物語の後、スクニューネ共和国物語Ⅱの前をおすすめします。',
    'sheriff': '共和国物語シリーズの読了後を強くおすすめします。三次元保安官 → Dreams for the Future → Awakening の順に並んでいます。',
    'ura-haropinon': '三次元保安官の読了後をおすすめします。',
    'robin-footer': 'マヌルケッタを舞台にした外伝です。単独でも読めます。外伝を含むルートでは、アルラータ共和国物語の前に置いています。',
    'alrata': 'フェングルの家族と共和国の来歴を描く外伝です。ハーロピノン共和国物語Ⅱの後をおすすめします。ロビンフッターも先に読むと、家族の来歴をたどりやすくなります。',
    'aduin': 'ハーロピノン共和国物語Ⅱを読了済みの方におすすめします。スクニューネ共和国物語Ⅲの前に読むと、ミナツとAduīnの背景が分かります。',
    'sknyune-3': 'スクニューネ共和国物語Ⅱの続編です。EP18から始まります。外伝を含める場合は、先にアデューン！をお読みください。',
    'tadaima-shoukaichu': 'カラベイ北部を舞台にした外伝です。単独でも読めます。スクニューネ共和国物語の後に読むと、ミオやVUISALが登場する場面の背景が分かります。本編6話の後に、カラベイ海軍の付録を収録しています。',
    'sakura-tsukiyo': 'サヤ・ハルゼラを軸に、リュウランドのメイコウを描く外伝です。裏：ハーロピノン共和国物語の読了後をおすすめします。',
    'senshuraku': '亜空世界の最終章です。本編のみではスクニューネ共和国物語Ⅲの後、外伝を含む場合は全作品の最後にお読みください。',
}
WARNING = 'ネタバレ注意：本作品には、亜空世界全体に関わる重大な情報が含まれます。共和国物語シリーズを読了してからお読みいただくことを強く推奨します。'
# Unlinked editions have their own catalogs; these IDs never enter public catalogs.
HIDDEN = ['a741e9d3c60f', 'b82d6f41a907']

def decorate(book):
    slug = book['id']
    book.update(labels=LABELS.get(slug, []), genre=GENRES.get(slug),
                note=NOTES.get(slug, ''), hidden=slug in HIDDEN,
                spoiler=slug in ('sheriff', 'ura-haropinon', 'senshuraku', 'sakura-tsukiyo'))
    order = [e['id'] for e in book['episodes']]
    if slug == 'karabatan':
        order = [slug + '/ep' + n for n in ['1','2','0','3','4','4.5','5','6','7']]
    book['recommended'] = order
    book['start'] = slug+'/ep1' if slug in ('karabatan','haropinon') else order[0]
    return book

def ordered_episodes(book):
    by_id = {e['id']: e for e in book['episodes']}
    return [by_id[k] for k in book['recommended']]
