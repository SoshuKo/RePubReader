"""Render the RePubS music catalogue from the supplied track and lyric data."""
import hashlib
import json
from html import escape
from pathlib import Path

from discovery import schema

PATH = 'music/index.html'
TITLE = 'アルモナとウォールの音楽史'
DESCRIPTION = '亜空世界の「アルモナとウォールの音楽史」に登場する全11曲を、ジャケットと同期歌詞付きで聴けるRePubSの音楽プレイヤー。'
COVER = 'music/assets/covers/01.webp'

ICONS = {
    'play': '<path d="m8 5 12 7-12 7Z" fill="currentColor" stroke="none"/>',
    'pause': '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
    'previous': '<path d="M5 5v14m14-14L7 12l12 7Z"/>',
    'next': '<path d="M19 5v14M5 5l12 7-12 7Z"/>',
    'shuffle': '<path d="M3 6h3c5 0 6 12 11 12h4m-4-4 4 4-4 4M3 18h3c1.5 0 3-1.5 4-3.5m4-5C15 7.5 16 6 18 6h3m-4-4 4 4-4 4"/>',
    'repeat': '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
    'volume': '<path d="M11 4 5 9H2v6h3l6 5Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    'mute': '<path d="M11 4 5 9H2v6h3l6 5Zm5 5 6 6m0-6-6 6"/>',
    'download': '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    'check': '<path d="m5 12 5 5L20 7"/>',
}


def icon(name):
    return ('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def time_text(seconds):
    whole = int(seconds)
    return f'{whole // 60}:{whole % 60:02}'


def render(root, base):
    tracks = json.loads((root / 'music/tracks.json').read_text(encoding='utf-8'))
    first = tracks[0]
    count = len(tracks)
    first_runtime = time_text(first['duration'])
    total = time_text(sum(t['duration'] for t in tracks))
    total_bytes = sum((root / f'music/audio/{t["id"]}.mp3').stat().st_size for t in tracks)
    size = round(total_bytes / 1_000_000)
    covers = 'assets/covers'
    rows = []
    for track in tracks:
        id_, name, artist = track['id'], escape(track['title']), escape(track['artist'])
        audio = f'audio/{id_}.mp3'
        duration = time_text(track['duration'])
        rows.append(f'''<li class="music-track" data-track="{id_}">
  <a class="music-track-select" href="{audio}" data-select="{id_}" aria-label="{name}、{artist}を再生">
    <span class="music-track-index"><span>{id_}</span>{icon('play')}{icon('pause')}</span>
    <img src="{covers}/{id_}.webp" width="44" height="44" alt="" loading="lazy">
    <span class="music-track-copy"><strong>{name}</strong><span>{artist} · {escape(track['year'])}</span></span>
    <span class="music-track-time">{duration}</span>
  </a>
  <button class="music-icon-button music-track-save" type="button" data-save="{id_}" aria-label="{name}をオフライン保存" title="{name}をオフライン保存">
    {icon('download')}{icon('check')}
  </button>
</li>''')
    data = json.dumps(tracks, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    body = f'''<main id="main" class="music-main" tabindex="-1">
<nav class="music-breadcrumb" aria-label="パンくずリスト"><a href="../index.html">RePubS</a><span aria-hidden="true">›</span><span aria-current="page">音楽</span></nav>
<header class="music-hero">
  <div class="music-hero-copy">
    <p class="music-section-label">亜空世界の音楽</p>
    <h1>アルモナと<wbr>ウォールの<br class="music-title-break">音楽史</h1>
    <p class="music-collection-meta">全{count}曲 <span aria-hidden="true">·</span> {total} <span aria-hidden="true">·</span> 1954–2000</p>
    <div class="music-hero-actions">
      <button type="button" class="music-start" id="music-start">{icon('play')}{icon('pause')}<span>再生</span></button>
      <button type="button" class="music-action" id="music-save-all" title="約{size} MB">{icon('download')}{icon('check')}<span>全曲をオフライン保存</span></button>
    </div>
  </div>
  <div class="music-hero-art">
    <img id="music-cover" src="{covers}/01.webp" width="720" height="720" alt="" fetchpriority="high">
  </div>
</header>
<div class="music-page-tools" id="music-page-tools" hidden>
  <span id="music-offline-count"></span>
  <button type="button" id="music-install">アプリをインストール</button>
</div>
<p class="music-status" id="music-status" role="status"></p>
<nav class="music-mobile-nav" aria-label="音楽プレイヤー"><a href="#music-tracks">収録曲</a><a href="#music-lyrics">歌詞</a></nav>
<div class="music-layout">
  <section id="music-tracks" class="music-panel music-tracks" aria-labelledby="music-tracks-heading">
    <header class="music-panel-heading"><h2 id="music-tracks-heading">収録曲</h2><span>{count}曲</span></header>
    <ol class="music-track-list">
    {''.join(rows)}
    </ol>
  </section>
  <section id="music-lyrics" class="music-panel music-lyrics" aria-labelledby="music-lyrics-heading">
    <header class="music-panel-heading"><h2 id="music-lyrics-heading">歌詞</h2><button type="button" id="music-follow" aria-pressed="true">自動スクロール</button></header>
    <p class="music-lyric-track"><strong id="music-lyric-title">{escape(first['title'])}</strong><span id="music-lyric-artist">{escape(first['artist'])}</span></p>
    <div class="music-language" role="group" aria-label="歌詞の表記">
      <button type="button" data-language="ja" aria-pressed="true">日本語</button>
      <button type="button" data-language="latin" aria-pressed="false">アルディア語（ラテン文字）</button>
      <button type="button" data-language="ardia" aria-pressed="false">アルディア語（アルディア文字）</button>
    </div>
    <div class="music-lyric-scroll" id="music-lyric-scroll" tabindex="0" role="region" aria-label="歌詞の行">
      <ol class="music-lyric-lines" id="music-lyric-lines"></ol>
      <p id="music-lyric-empty" hidden>この曲は器楽曲です。</p>
    </div>
  </section>
</div>
<noscript><p>収録曲のリンクから音源を開けます。同期歌詞とオフライン保存にはJavaScriptを有効にしてください。</p></noscript>
<audio id="music-audio" preload="none"></audio>
<section class="music-dock" id="music-dock" aria-label="再生コントロール" hidden>
  <div class="music-dock-inner">
    <div class="music-dock-track">
      <img id="music-mini-cover" src="{covers}/01.webp" width="52" height="52" alt="">
      <div><strong id="music-current-title">{escape(first['title'])}</strong><span id="music-current-artist">{escape(first['artist'])}</span></div>
    </div>
    <div class="music-transport">
      <div class="music-controls">
        <button class="music-icon-button" type="button" id="music-shuffle" aria-pressed="false" aria-label="シャッフル" title="シャッフル">{icon('shuffle')}</button>
        <button class="music-icon-button" type="button" id="music-previous" aria-label="前の曲" title="前の曲">{icon('previous')}</button>
        <button class="music-icon-button music-play" type="button" id="music-play" aria-label="再生" title="再生">{icon('play')}{icon('pause')}</button>
        <button class="music-icon-button" type="button" id="music-next" aria-label="次の曲" title="次の曲">{icon('next')}</button>
        <button class="music-icon-button" type="button" id="music-repeat" aria-pressed="false" aria-label="リピートなし" title="リピートなし">{icon('repeat')}<span hidden>1</span></button>
      </div>
      <div class="music-seek-row"><span id="music-elapsed">0:00</span><input type="range" id="music-seek" min="0" max="{first['duration']}" step="0.1" value="0" aria-label="再生位置"><span id="music-duration">{first_runtime}</span></div>
    </div>
    <div class="music-volume">
      <button class="music-icon-button" type="button" id="music-mute" aria-pressed="false" aria-label="ミュート" title="ミュート">{icon('volume')}{icon('mute')}</button>
      <input type="range" id="music-volume" min="0" max="1" step="0.05" value="1" aria-label="音量">
      <a class="music-dock-lyrics" href="#music-lyrics">歌詞</a>
    </div>
  </div>
</section>
<script type="application/json" id="music-data">{data}</script>
</main>'''
    recordings = [{
        '@type': 'MusicRecording',
        'position': index,
        'name': t['title'],
        'byArtist': {'@type': 'MusicGroup', 'name': t['artist']},
        'duration': f"PT{int(t['duration']) // 60}M{t['duration'] % 60:.1f}S",
        'audio': {'@type': 'AudioObject', 'contentUrl': base + f'music/audio/{t["id"]}.mp3',
                  'encodingFormat': 'audio/mpeg'},
    } for index, t in enumerate(tracks, 1)]
    canonical = base + PATH
    metadata = schema({'@type': 'CollectionPage', 'name': TITLE, 'url': canonical, 'inLanguage': 'ja',
                       'isPartOf': {'@type': 'WebSite', 'name': 'RePubS', 'url': base + 'index.html'},
                       'mainEntity': {'@type': 'MusicPlaylist', 'name': TITLE, 'numTracks': count, 'track': recordings}})
    metadata += schema({'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'RePubS', 'item': base + 'index.html'},
        {'@type': 'ListItem', 'position': 2, 'name': '音楽', 'item': canonical},
    ]})
    for asset, markup in [('player.css', '<link rel="stylesheet" href="{}">'),
                          ('player.js', '<script defer src="{}"></script>')]:
        version = hashlib.sha256((Path(root) / 'music/assets' / asset).read_bytes()).hexdigest()[:12]
        metadata += markup.format(f'assets/{asset}?v={version}')
    return body, metadata
