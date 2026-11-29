"""Editorial navigation. No plot summaries or appendix data belong here."""
MAIN = ['karabatan', 'haropinon', 'haropinon-2', 'sknyune', 'sknyune-2']
ALL = ['karabatan', 'haropinon', 'haropinon-2', 'sknyune', 'villains',
       'sknyune-2', 'maid-of-sun', 'concealer', 'sheriff', 'ura-haropinon', 'automata']
GENRES = {
    'karabatan': '歴史・政治・宗教', 'haropinon': '学園・青春・思想',
    'sknyune': '音楽・バンド・民族文化', 'maid-of-sun': 'メイド・お仕事・ヒーロー',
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
}
NOTES = {
    'karabatan': '初めて読む方には、EP1 → EP2 → EP0 → EP3 → EP4 → EP4.5 → EP5 → EP6 → EP7 の順をおすすめします。目次から好きな話を選ぶこともできます。',
    'haropinon': 'EP0はカラバァタン共和国物語の読了者向けプロローグです。未読の方はEP1からお読みください。',
    'haropinon-2': 'ハーロピノン共和国物語の続編です。EP13から始まります。',
    'sknyune-2': 'スクニューネ共和国物語の続編です。EP12から始まります。',
    'villains': 'スクニューネ共和国物語の後、スクニューネ共和国物語Ⅱの前をおすすめします。',
    'sheriff': '共和国物語シリーズの読了後を強くおすすめします。三次元保安官 → Dreams for the Future → Awakening の順に並んでいます。',
    'ura-haropinon': '三次元保安官の読了後をおすすめします。',
}
WARNING = 'ネタバレ注意：本作品には、亜空世界全体に関わる重大な情報が含まれます。共和国物語シリーズを読了してからお読みいただくことを強く推奨します。'
# Unlinked editions have their own catalogs; these IDs never enter public catalogs.
HIDDEN = ['a741e9d3c60f', 'b82d6f41a907']

def decorate(book):
    slug = book['id']
    book.update(labels=LABELS.get(slug, []), genre=GENRES.get(slug),
                note=NOTES.get(slug, ''), hidden=slug in HIDDEN,
                spoiler=slug in ('sheriff', 'ura-haropinon'))
    order = [e['id'] for e in book['episodes']]
    if slug == 'karabatan':
        order = [slug + '/ep' + n for n in ['1','2','0','3','4','4.5','5','6','7']]
    book['recommended'] = order
    book['start'] = slug+'/ep1' if slug in ('karabatan','haropinon') else order[0]
    return book

def ordered_episodes(book):
    by_id = {e['id']: e for e in book['episodes']}
    return [by_id[k] for k in book['recommended']]
