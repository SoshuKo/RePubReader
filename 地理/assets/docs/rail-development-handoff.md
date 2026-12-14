# カラベイ鉄道開発 — 作業再開・恒久設計方針
正本：Google Drive 作業台帳 https://docs.google.com/document/d/1l1rumrJ4NR8n3LJIQcGqS28JJ1v-pK3qQOGWL4_GV04/edit
車両運用設計書：https://docs.google.com/document/d/14VgmqAenBMwgdWCI2AVxLkUTCBtIrFBrFukRJ13Scic/edit
指定資料フォルダ：https://drive.google.com/drive/folders/1YG5AFWX-WxfDmEJl7lS4tifXVrB66MmK
GitHub：SoshuKo/RePubReader / main。新チャットは台帳の最新履歴と main を照合して再開。過去のチャットの有無に依存しない。
## 恒久設計方針
- 仮置き・暫定設定・ダミー禁止。既存設定と資料を根拠に、委任された範囲の新規設定は確認待ちせず確定してよい。原典・新規確定設定と根拠を区別。矛盾や根拠不足を捏造しない。
- 技術水準は亜空世界2000年＝現実2026年相当。標準軌1468.5mm、直流1500V、複線左側通行。現行営業ダイヤ rail-timetable.js を無断変更しない。
- ツァパ線の鉄道情景をUI・描画の基準にする。独自の簡略UIを増やさず共通処理を使う。情景内に文字を入れない。上部の詳細ボタン禁止。駅タップで詳細を開き、自動スクロール・マップ移動はしない。拡大縮小・ドラッグ・ピンチ・追跡を維持。
- 車両は既存形式図に基づく立体表現。固定IDの描画ノードを保持して差分更新し、同じ画像を再設定しない。外部ライブラリ・画像生成AIなし。
- 設計・製図・実装・検証・main統合・資料更新を一応答で実用単位まで進める。未確認を確認済みとしない。
- 作業終了ごとに台帳およびこのファイルに確定事項・変更ファイル・PR/コミット・検証・未確認事項・次工程を記録。mainの最新SHAは台帳とGitHubで確認する（コミット自身のSHAは自己参照できない）。未統合枝があればそのSHAも記録する。
## 第043版 — 2026-12-15
録画で停車中HV-23の全車両が瞬間的に消える現象を確認。原因候補として0.5秒ごとのSVG再生成を除去。local-rail-scene.js の車体ノード・画像・属性をID単位で保持。ツァパ線・地下鉄にも画像属性差分更新を適用。KLV-9形の既存形式図・20m/幅2.9m/屋根高4mを使用し、両側面・前後端・台車・床面・妻面貫通部・屋根肩・機器を一体化。妻面・屋根肩の寸法は既存形式図と車体限界に基づく新規描画設計。駅選択時の自動スクロールを削除。営業ダイヤや車両性能不変。変更ファイル：local-rail-scene.js、transport.js、metro1-view.js、metro2-view.js、rail-diorama.js、realtimemap.html、rail-operation.css、stable-stock-render.test.js。試験：{"stationaryFrames":1200,"movingFrames":240,"initialImageNodes":22,"stationaryImageWrites":0,"stationaryAttributeWrites":0,"stationaryDetaches":0,"movingImageWrites":0,"checks":11}。実iPhone/Safariの再生確認は未実施。次工程：実機視覚確認、ダーフレイ駅の留置・折返し設備およびハヴァレイキ～ヤシャーン間の連続情景。ダーフレイ未着手、全線連続情景・信号連動・地形等未完。直前のmainは PR #40 / e214cfbaa9415b967f9203ec027faea3c5cb3061。

## 第044版 — 2026-12-15
ユーザー録画（ツァパ線EV01追跡、倍率3.035、約94km/h、85.8km付近海底トンネル）でカクつきを確認。秒未満切捨ての現在時刻と0.5秒同期時の巻き戻し、30/33ms描画制限、短い間隔での背景全再構築が原因候補。ミリ秒時刻・同一サンプル時刻共有・RAF毎描画と連続時刻・背景構築間隔拡大・線路/架線SVGのパス集約・車両レイヤー保持を採用。局所3駅にもRAF連続走行を実装し、非表示時停止。運行モデル・ダイヤ・視点とUIの設計は維持。実機での描画速度は別途確認。次工程は実機確認、ダーフレイ留置・折返し設備と幹線連続情景。

検証（同一実運行モデル・同じ60秒の海底トンネル追跡、疑似DOM比較）：{"t0":25427,"before":{"rebases":19,"maxNodes":1442,"rollingChanged":19,"maxRebaseErrorPx":1.7112135109858136e-13},"after":{"rebases":3,"maxNodes":694,"rollingChanged":0,"maxRebaseErrorPx":4.3476855298588234e-13},"results":[{"hz":30,"steps":360,"stalls":0,"backward":0,"maxErrorM":0},{"hz":60,"steps":720,"stalls":0,"backward":0,"maxErrorM":0},{"hz":120,"steps":1440,"stalls":0,"backward":0,"maxErrorM":0}]}。ツァパ線既存回帰：{"yardSteps":1230,"connected":2,"intervalRenders":56,"followSteps":300,"upSteps":152,"seenStations":["70","71","72","73"],"seenTunnel":true,"renders":224,"locations":9,"scenarios":3,"blockSignals":66,"platforms":9,"textureImages":16,"physicalPlatforms":9,"pantographs":true,"signalAspects":true,"zoom":true,"animation":true,"stableAssets":true}。fpsは端末の実測値ではない。

## 第045版 — 2026-12-15
利用者の画像でKLV-9形の平板な車体、連結部、窓、屋根機器の粗さを確認。旧来の板状画像を貼る方式から、車体断面を12面に分けた連続立体殻、先頭の絞りと傾斜、実際の表面に沿う窓、妻面・幌・連結器、床下機器、独立した空調機器・パンタグラフへ変更。既存形式図の塗色、車長20m、幅2.9m、構体屋根高4m、車輪位置・直径、窓・扉配置を基礎に詳細を確定。パンタグラフ集電高さ5.1mは局所情景の既存架線高さに合わせる。前後向きに応じた面の可視判定・奥行順序、直線走行時は車体グループの平行移動だけとし、描画ノードの保持を維持。局所3駅・幹線共通処理に反映。元形式図は維持し詳細描画用SVGを追加。試験：{"details":{"mc":{"faces":80},"m":{"faces":67}},"projectionCases":40,"translationAttributeUpdates":1}、停車1200・走行240更新、駅選択24・共通UI11項目。iPhone実機未確認。次工程：実機確認、ダーフレイ留置・折返し設備と幹線連続情景。

## 第046版 — 2026-12-15
ダーフレイ駅D0（路線起点541.1km）を現行営業ダイヤ・46編成26日循環と整合させた確定設計。方向別本線2線、折返し1線、各ホーム340m、留置3線各180m・中心間隔6m、西側渡り線・東側基地連絡線、局所前後1200m（車体余裕50m）。3編成夜間留置、昼間折返し1組、入出庫6件、途中停車12本（営業11・HV-R01回送1）、接近発車32件、進路予約63件・30秒余裕。入出庫各300秒・25km/h、終着接近30km/h、営業途中停車70km/h上限、国境回送は既存速度曲線と時刻を維持。営業ダイヤ不変。101101時点（追加0.25秒14701）、車体近接940577組・干渉なし、26日15392車体境界と78夜間引継ぎ、局所最大4編成（接近列車含む）、回送最高73.363km/h。駅選択で共通ツァパ線基準UI・第045版精密車体・連続描画を使用。次工程：ハヴァレイキ〜ヤシャーンの駅間連続情景と未実装3駅（ビライタン・ゾパイタン・ヴィシャーン）、実機確認。地理測量・正式信号連動・電力・全線運転整理は未実施。

情景検証：{"cases":114,"returnChecks":6,"interactionChecks":6}、D0駅選択時スクロール呼出0、25駅振分け・共通UI11項目。実ブラウザ/実機は未確認。
