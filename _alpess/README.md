# Alpess 最小ネイティブ実装

ALP-LS-210 の入門教材向けの構文と標準機能を Linux x86-64 用の ELF にコンパイルします。Python 3.10 以降と、GNU 互換のアセンブラを利用できる C コンパイラ（cc）が必要です。

    _alpess/løveta fofulen _alpess/examples/asmel.alp
    _alpess/løveta çimen _alpess/examples/asmel.alp --aw _alpess/examples --ça /tmp/alpess-asmel
    /tmp/alpess-asmel

出力は spetámp と 42 の2行、終了値は0です。

- gēvila はソースを検査し、診断を標準エラーに出します。
- fērruva は ELF オブジェクトを出力します。現段階で手動リンクする場合は cc <object.o> _alpess/runtime.c -o <output> を使用します。
- gensen --sace は参照言語仕様と実装段階を表示します。

## 変数と分岐

    _alpess/løveta çimen _alpess/examples/branch.alp --ça /tmp/alpess-branch
    /tmp/alpess-branch

出力は 42 と jal の2行です。

- 符号付き32／64ビット整数と真偽値を、局所束縛・引数・戻り値に使えます。
- 不変の sace と可変の jetanen は、宣言時の式で初期化します。型注釈は省略できます。jetanen には =、+=、-=、*= で再代入できます。
- 4スペースの字下げで ma／nela ma／nela のブロックを作ります。整数の比較、真偽値の等値比較、否定 nø を条件に使えます。関数は到達可能なすべての経路で戻り値を返します。
- 単一の UTF-8 ファイルで最大6引数の関数呼び出し、整数の加減乗算、整数・真偽値・文字列の zēloma に対応します。

## 繰り返しと短絡評価

    _alpess/løveta çimen _alpess/examples/loops.alp --ça /tmp/alpess-loops
    /tmp/alpess-loops

出力は 13、nol、jal の3行です。

- firint で各反復の前に条件を判定します。suç は pēmuca で指定した開始値を含み終了値を含まない整数範囲を順に処理します。歩幅の初期値は1で、負の歩幅は降順になります。
- welten で最内側のループを終了し、naken で最内側のループの次の反復へ進みます。suç の反復変数はループ本体の不変束縛です。
- de の左辺が nol、vitt の左辺が jal のときは右辺をスキップします。de は vitt より優先されます。

## 文字列

    _alpess/løveta çimen _alpess/examples/strings.alp --ça /tmp/alpess-strings
    /tmp/alpess-strings

出力は Alpess 日本語、10、16、jal の4行です。

- zēlipa を局所束縛・引数・戻り値に使えます。+ で連結し、可変の束縛には += を使えます。
- 同型の文字列を比較し、Unicode スカラー値の辞書順で並べられます。部分文字列 we 全体 で包含を判定できます。
- gensen（互換名 døziva）は Unicode スカラー数、zēlipa.gép は UTF-8 のバイト数を返します。埋め込まれた NUL も1文字として扱います。

## 配列

    _alpess/løveta çimen _alpess/examples/arrays.alp --ça /tmp/alpess-arrays
    /tmp/alpess-arrays

出力は 2、4、15 の3行です。

- zømina[T] の要素型は符号付き32／64ビット整数、真偽値、文字列に対応します。空配列には型注釈などの型文脈が必要です。
- 添字は0始まりです。可変の束縛では要素への = による代入と cafen による末尾追加ができます。配列をコピーしてから更新すると、コピー元の値は保たれます。
- gensen／døziva で要素数を取得できます。suç は反復開始時の配列を保持し、その要素を順に処理します。

## 辞書

    _alpess/løveta çimen _alpess/examples/dictionaries.alp --ça /tmp/alpess-dictionaries
    /tmp/alpess-dictionaries

- fēloma[K, V] のキーと値には、それぞれ符号付き32／64ビット整数、真偽値、文字列を使えます。空の辞書には型注釈などの型文脈が必要です。
- 辞書リテラル内の重複キーは、最後の値を採用し、最初の挿入位置を保ちます。可変の束縛には添字代入で新規キーを追加したり値を更新したりできます。未登録のキーを添字で読み出すと実行時診断が出ます。
- we でキーの有無を確認し、gensen／døziva で件数を取得します。suç は反復開始時に存在するキーを挿入順にたどります。

型検査の後、処理系が x86-64 命令バイトを生成します。アセンブラはセクションと再配置を ELF に格納し、リンカは標準出力などの小さな C ランタイムを結合します。関数呼び出し規約は単一ファイル内で完結する内部実装です。この段階では辞書のキーを線形探索し、配列と辞書は更新のたびにコピーを作ります。ヒープ上の配列・辞書・文字列は終了時にまとめて解放します。辞書のハッシュ索引、削除と比較、入れ子のコレクション、固定長配列、スライス、文字列の添字、モジュール間 ABI、型付き IR の出力、テスト用 CLI は今後の段階です。

## 仮想ファイルと診断

    _alpess/løveta çimen _alpess/examples/files.alp --por mēsle \
        --fixture lesson/welcome.txt=_alpess/examples/welcome.txt --ça /tmp/alpess-files
    /tmp/alpess-files

教材用の UTF-8 ファイルをビルド時に ELF へ埋め込みます。仮想パスは空の区間や .、..、バックスラッシュを含まない相対パスです。サンプルは埋め込んだ教材と、実行中に作った調査メモを読み戻して表示します。

- nēen mēsle でインポートし、通常の関数では por [mēsle] を宣言します。入口へ権限を付与するには løveta に --por mēsle を渡します。
- mēsle.viplueen は dēluca[zēlipa, viezoba] を返します。mēsle.swuzebien は仮想ファイルを新規作成または上書きし、dēluca[vøçabe, viezoba] を返します。書き込み内容はそのプロセスのメモリに保持し、終了とともに破棄します。
- smaxen で成功の dēluca.dluçeben と失敗の dēluca.foxēten を分けられます。書き込み成功は dēluca.dluçeben(()) で照合できます。失敗の gløke で診断コード、vel でメッセージを取得できます。
- gēvila --format json は、診断コードとソース範囲を JSON で標準エラーへ出力します。行と列は1始まり、UTF-8 バイト位置は0始まりで、終端は範囲に含まれません。型不一致の診断には、取得できる場合に期待型と実際の型を含めます。

## ブラウザ実行環境

Alpess サイトの /RePubReader/alpess/playground/ で、教材の対応範囲のコードを編集・実行できます。Web Worker 内のインタープリタと løveta は、alpess/playground/runtime/frontend.py の構文解析・型検査を共有します。ブラウザは Linux ELF を直接起動せず、Pyodide 上で検査済みの構文木を実行します。実行結果の標準出力と終了値は教材7本で両者を照合しています。

Pyodide 0.27.7 と Python 3.12.7 は npm の pyodide パッケージから取得し、配信サイト内に同梱しています。初回実行時に約14 MB を読み込みます。配信ファイルは alpess/playground/runtime/pyodide/ にあり、ライセンス本文も同梱しています。Pyodide のソースは https://github.com/pyodide/pyodide/tree/0.27.7 です。

実行はユーザーの端末内で完結します。入力128 KiB、標準出力64 KiB、実行10万ステップ、関数呼び出し深さ128、実行中に作るデータ量の目安4 MiBに加え、Worker の実行時間を制限します。停止すると Worker を終了し、次の実行で再起動します。仮想ファイルを許可した場合だけ教材データの読み書きを使えます。仮想ファイルは実行ごとに初期化されます。

## MOKO 検証用モック

moko_mock.py は MOKO API リファレンスのうち、セッションの作成・閉鎖・同意確認（A01–A03）、登録資料の検索（A20）、登録ページの閲覧（A22）を扱います。ホストが渡した固定資料を使い、同意の撤回をその後の操作に反映します。ゲーム側の画面と Alpess への接続は次の段階で実装します。

## テスト

    python3 -m unittest discover -s _alpess -p 'test_*.py' -v
