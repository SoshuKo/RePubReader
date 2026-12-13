Frontaliss / Web静的コンパイラ 0.1

compiler.mjs の compile(frtx, frss) は、UTF-8文字列を受け取り、{html,count,rules} を返します。エラーは例外として行番号付きで通知します。Node.jsでもESモジュールとして読み込めます。実行には外部パッケージを必要としません。
対応：plonie、vajēg、見出し、段落、文字・強調、一覧、表、HTTPSリンク、静的入力部品。FRSSの名前付き規則・ema・souj選択、色、寸法、境界、角丸、文字サイズ・太さ・整列、縦横配置。
制限：単一ページと直接のswibun.frss、JSON互換文字列エスケープ。入力部品は無効。画像、コンポーネント、外部記法、Alpessバインディング、動的描画拡張は未対応です。仕様書は言語の規則を記述しており、試用処理系の対応範囲と異なります。
実行例（Node.js）：
  import {compile} from "./compiler.mjs";
  import {readFileSync,writeFileSync} from "node:fs";
  writeFileSync("index.html",compile(readFileSync("plonie.frtx","utf8"),readFileSync("swibun.frss","utf8")).html);
