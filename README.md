# RePubS（RePubReader）

相州（Soshu_K）が協同創作機構「亜空世界」で制作している小説・創作言語・架空鉄道・世界設定の公開サイトです。GitHub Pages 上で静的 HTML・CSS・JavaScript を配信しています。

**公開サイト： [RePubS](https://soshuko.github.io/RePubReader/)**

## サイト案内

| ページ | 内容 |
| --- | --- |
| [トップページ](https://soshuko.github.io/RePubReader/) | 亜空世界の紹介、リアルタイム鉄道路線図、更新履歴、作品紹介、公式コミュニティへのリンク |
| [小説一覧](https://soshuko.github.io/RePubReader/reader.html) | 通常掲載18作品・150話 |
| [推奨読書順](https://soshuko.github.io/RePubReader/reading-order.html) | 本編のみ／外伝を含む読書ルート |
| [全文検索](https://soshuko.github.io/RePubReader/search.html) | 公開小説の横断検索 |
| [登場人物一覧](https://soshuko.github.io/RePubReader/characters.html) | 登場人物の名前・肩書き・概要などの検索 |
| [カラベイ地理・交通案内](https://soshuko.github.io/RePubReader/地理/realtimemap.html) | 鉄道・BRT、地下鉄、乗換案内、地理アーカイブ |
| [亜空世界の言語案内](https://soshuko.github.io/RePubReader/languages/index.html) | 創作言語の紹介と文法 |
| [カラベイの通貨](https://soshuko.github.io/RePubReader/currency/index.html) | ドルマルト・クーケイの紙幣とチュイ硬貨 |
| [音楽](https://soshuko.github.io/RePubReader/music/index.html) | アルモナとウォールの音楽史の全11曲、三つの歌詞表記、オフライン再生 |
| [言語横断辞書](https://soshuko.github.io/RePubReader/languages/dictionary/) | 言語別検索、日本語語義による比較 |
| [Alpess](https://soshuko.github.io/RePubReader/alpess/) | アルディア語で書くプログラミング言語の入門・仕様・教材 |
| [Alpess プレイグラウンド](https://soshuko.github.io/RePubReader/alpess/playground/) | ブラウザ内でコードを編集・実行 |
| [ファストビザ申請](https://soshuko.github.io/RePubReader/その他/visa-top.html) | カラベイの査証申請ページ |
| [テキスト目次](https://soshuko.github.io/RePubReader/text/index.txt) | JavaScript 不要の作品・各話へのリンク |
| [サイトの更新情報](https://soshuko.github.io/RePubReader/site-status.html) | 小説の掲載状況・更新内容 |

## カラベイ地理・交通案内

トップページには、閲覧端末の現在時刻に合わせて列車が移動するリアルタイム路線図を掲載しています。路線図を選ぶと詳細な交通案内へ進めます。これは架空世界の設定ダイヤに基づくシミュレーションで、現実の鉄道の位置情報ではありません。

地理・交通案内は次の4つの機能を1ページにまとめています。

- [鉄道・BRT](https://soshuko.github.io/RePubReader/地理/realtimemap.html#rail)：運行位置、駅・列車情報、時刻表、路線の絞り込み、拡大・縮小、列車追跡、車内放送、指定時刻と再生速度の変更。
- [地下鉄](https://soshuko.github.io/RePubReader/地理/realtimemap.html#metro)：1号線・2号線の独立した運行図。
- [乗換案内](https://soshuko.github.io/RePubReader/地理/realtimemap.html#route)：出発駅・到着駅・出発時刻から同一のダイヤを使って経路を検索。乗換時間は5分。
- [地理アーカイブ](https://soshuko.github.io/RePubReader/地理/realtimemap.html#geo)：地形図・行政区分図・鉄道路線図、教区の基本情報と詳細記事20件。詳細記事はページ内で閲覧できます。

鉄道・BRTと地下鉄は0時から5時まで運休する設定です。運行図、経路検索、トップページの路線図で共通の路線データとダイヤを利用します。トップページの更新処理は画面外や非表示時に停止し、一時停止にも対応します。地理・交通案内とトップページはスマートフォン・PCに対応します。

### 交通データの更新

- `地理/assets/js/rail-network.js`：路線・駅・位置・距離の設定。
- `地理/assets/js/rail-timetable.js`：ダイヤ生成と経路検索。
- `地理/assets/js/transport.js` / `地理/assets/css/transport.css`：地理・交通案内の表示と操作。
- `地理/assets/js/parishes.js` / `地理/pages/stations/`：教区情報・詳細記事。
- `地理/assets/maps/`：地図画像。
- [鉄道ダイヤ](地理/assets/docs/カラベイ_鉄道ダイヤ.txt) / [交通設定資料](地理/assets/docs/カラベイの交通.txt)：公開用の時刻表と設定資料。
- `assets/reader/home-rail.js` / `assets/reader/home-rail.css`：トップページの運行図。

交通設定を変更するときは、路線・ダイヤ・設定資料の整合性を確認してください。旧 `地理/geo.html` と `地理/trainmap.html` は統合に伴い廃止しました。

## 小説・読書機能

各話を独立したHTMLとUTF-8のtxtで配信しています。本文・目次・前後の話への移動はJavaScriptが無効でも利用できます。通常掲載は18作品・150話です。

- 縦書き／横書き、明朝体／ゴシック体、文字サイズ・行間・本文幅・4種類の背景色。
- しおり、読書位置の保存と再開、進捗、既読、作品の読了登録、本文検索、各話URLの共有。
- 端末の音声合成による読み上げ、対応ブラウザでのオフライン閲覧・作品のダウンロード。
- ブラウザの localStorage に記録を保存。表示設定からJSONの書き出し・読み込みができ、端末間の自動同期は行いません。
- コメントは既存のgiscusを使用し、ボタンを押したときに読み込みます。新版の各話IDで管理し、旧版のコメントとは混在させません。

### 読書順・ネタバレへの配慮

推奨読書順で本編のみ／外伝を含むルートを選択できます。カラバァタン共和国物語は EP1 → EP2 → EP0 → EP3 → EP4 → EP4.5 → EP5 → EP6 → EP7。EP0が既読の場合はEP2からEP3へ進みます。ハーロピノン共和国物語のEP0は前作読了者向けです。

三次元保安官・裏：ハーロピノン共和国物語・桜月夜・千秋楽は閲覧前の警告を表示します。全文検索ではネタバレのある作品を初期状態で除外し、検索時に含めるかを選べます。警告や検索エンジン向けの noindex / nosnippet はアクセス制限ではありません。

### 原稿・生成方法

- 原稿は `content/` のUTF-8 txt、作品ロゴは `assets/logos/` に配置します。
- `scripts/build-reader.py` の BOOKS で作品・原稿・ロゴを管理し、`scripts/reading_order.py` で掲載順と読書案内を管理します。
- 原稿本文は書き換えず、EP番号や話の見出しで分割します。編・部の構造を維持し、副題も表示します。PDFと通常の付録は取り込みません。『只今ショウカイ中』の付録は独立した1話として掲載します。
- 通常一覧外の作品は専用カタログで管理し、通常一覧・ジャンル・読書順・公開テキスト目次・サイトマップに含めません。
- 話を削除・改名する場合は対応する旧HTML・txtも整理します。

## 創作言語・Alpess

### 亜空世界の言語案内

`languages/index.html` が言語案内、`languages/grammar/` が文法、`languages/dictionary/` が言語横断辞書です。

- 公開用に編集済みの文法データは `_language_content/` に置きます。サイトのビルドで案内・文法・旧URLの転送ページを生成します。
- 元の10言語の辞書は `languages/dictionary/build-data.py`、追加10言語は `python _language_content/import_new_dictionary.py SOURCE_DIR languages/dictionary/data --merge-catalog` で更新します。元原稿はリポジトリの外に置きます。
- 辞書URLの `?lang=aldia` で言語指定、`?q=水&compare=1` で日本語語義の比較ができます。

### Alpess

アルディア語を基にした静的型付けプログラミング言語です。言語仕様2.1の入門、技術辞典、学習用サンプル、コマンドライン処理系の使い方を公開しています。

- `alpess/`：紹介・教材・公開実行環境。
- `alpess/playground/`：Web WorkerとPyodideを利用したブラウザ内の実行環境。コードの実行は端末内で完結します。
- `_alpess/`：ネイティブ処理系 løveta、ランタイム、教材、テスト。Linux x86-64用ELFを生成します。

実装範囲やビルド方法については [Alpess 開発README](_alpess/README.md) を参照してください。

## リポジトリ構成

| パス | 役割 |
| --- | --- |
| `index.html`, `reader.html`, `reading-order.html`, `characters.html`, `search.html` | トップ・作品一覧・読書順・登場人物・全文検索 |
| `content/` | 小説原稿 |
| `novels/`, `text/` | 生成された各話HTML・txt、テキスト目次 |
| `assets/reader/` | 閲覧UI、カタログ、読書順、トップページの運行図、アクセス解析 |
| `地理/` | カラベイの地理・交通案内 |
| `languages/`, `_language_content/` | 公開言語資料・文法の編集用データ |
| `alpess/`, `_alpess/` | Alpess公開サイト・ネイティブ実装 |
| `その他/` | 査証申請など |
| `scripts/`, `tests/` | サイトの生成・検証 |
| `sw.js`, `manifest.webmanifest` | PWA・オフライン閲覧 |

## ローカルでの確認・更新

リポジトリを取得し、ルートディレクトリで実行してください。サイト生成・PythonテストにはPython 3、JavaScriptテストにはNode.jsを使います。

```sh
python scripts/build-reader.py
python -m unittest discover -s tests
node --test tests/*.test.cjs
python -m http.server 8000
```

ブラウザで `http://localhost:8000/` を開きます。教区記事の読み込みやオフライン機能などは、ファイルを直接開かずHTTP経由で確認してください。

生成されたトップページ、作品一覧、読書順、各話HTML・txt、カタログ、検索索引、サイトマップ等もコミットします。トップページの運行図は生成スクリプトにも組み込まれているため、ビルド後も保持されます。

Alpessのネイティブ処理系を検証する場合は、Linux x86-64環境、Python 3.10以降、GNU互換アセンブラを利用できるCコンパイラ（cc）が必要です。

```sh
python -m unittest discover -s _alpess -p 'test_*.py'
```

GitHub Actionsの `.github/workflows/alpess-checks.yml` は対象ファイルを変更するプルリクエストでAlpessとサイトの回帰テストを実行します。

## 公開・検索・キャッシュ

- GitHub Pagesで配信します。`_config.yml` で `_alpess/`、`_language_archive/`、`_language_content/`、旧観光局（`観光/`）を配信対象外にしています。
- [サイトマップ](https://soshuko.github.io/RePubReader/sitemap.xml)、[Atomフィード](https://soshuko.github.io/RePubReader/feed.xml)、[llms.txt](https://soshuko.github.io/RePubReader/llms.txt)、[掲載状況JSON](https://soshuko.github.io/RePubReader/site-status.json) を提供します。
- HTML・txtへのリンクは固定URLとし、生成時の版情報やアセットのバージョン指定で配信版を管理します。フッターの「ページを再読み込み」は記録を保持したまま再取得するための操作です。
- 廃止済みの旧小説・旧用語辞典・相関図・オーディオコメンタリ・Taswar・りぷにす・Axar・カラベイ観光局は復元しません。Git履歴は保持します。現在の登場人物一覧は公開ページです。
- 外部検索サービスのキャッシュ・再クロール・検索登録はサイト更新だけでは制御できません。プロジェクト内の `robots.txt` はホスト全体の制御を保証しません。
- Search Consoleは公開URLのプレフィックスを使用し、サイトマップを送信します。既存の所有権確認タグを維持します。
- GA4は既存ストリームを使用します。読書開始・次話リンク・明示的な読了操作・辞書への遷移・公式Wiki／Discordへのクリック等を計測します。辞書・全文検索・ネタバレ保護対象・査証結果画面には解析タグを挿入せず、検索語やフォーム入力を独自イベントに渡しません。

## 著作権

小説本文は別記のない限り **CC BY 4.0**。画像・その他の素材は別記のない限り **All rights reserved**。同梱する第三者ソフトウェアには各ソフトウェアのライセンスが適用されます。

## 関連リンク

- [亜空世界Wiki](https://subspaceworld.miraheze.org/wiki/メインページ)
- [亜空世界公式X](https://x.com/ssw_akusekai)
- [亜空世界Discord](https://discord.gg/vY48vaDcY5)
- [相州（Soshu_K）](https://twitter.com/PubRe26174)
