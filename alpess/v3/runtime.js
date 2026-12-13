'use strict';
function bounded(v){if(v<-(1n<<63n)||v>(1n<<63n)-1n)throw new Error("符号付き64ビット整数の範囲を超えています。");return v}
function integer(s){if(typeof s!=="string"||! /^(?:0|-?[1-9][0-9]{0,18})(?![\s\S])/.test(s))throw new Error("正規の十進整数を入力してください。");return bounded(BigInt(s))}
function compile(s){if(typeof s!=="string"||s.length>4096||Array.from(s).reduce((n,c)=>n+(c.codePointAt(0)<=127?1:c.codePointAt(0)<=2047?2:c.codePointAt(0)<=65535?3:4),0)>4096)throw new Error("ソースはUTF-8で4096バイト以内です。");const m=/^møpila zēden\n\n?wēluba çimen poplen\(ganet: pølvate(?:64)?\) -> pølvate(?:64)?:\n    brefen ganet ([+*\-]) (0|[1-9][0-9]{0,18})\n?(?![\s\S])/.exec(s.replace(/\r\n/g,"\n"));if(!m)throw new Error("未対応の構文です。掲載例の関数宣言と演算式を使用してください。");return {op:m[1],amount:integer(m[2])}}
function run(s,value){const {op,amount}=compile(s);const n=bounded(value);return bounded(op==="+"?n+amount:op==="-"?n-amount:n*amount)}
const source=document.getElementById("v3-source"), initial=document.getElementById("v3-initial"), output=document.getElementById("v3-value"), version=document.getElementById("v3-revision"), status=document.getElementById("v3-status");
let confirmed=400n,revision=0;
function render(){output.textContent=confirmed.toString();version.textContent=String(revision);}
document.getElementById("v3-run").addEventListener("click",()=>{try{const candidate=run(source.value,confirmed);if(candidate!==confirmed){if(revision===Number.MAX_SAFE_INTEGER)throw new Error("初期化してください。");confirmed=candidate;revision++;}render();status.textContent="操作成功。";}catch(e){status.textContent=e.message+" 確定状態は変更されません。";}});
document.getElementById("v3-reset").addEventListener("click",()=>{try{const candidate=integer(initial.value);confirmed=candidate;revision=0;render();status.textContent="初期化しました。";}catch(e){status.textContent=e.message+" 確定状態は変更されません。";}});
document.getElementById("v3-example").addEventListener("click",()=>{source.value="møpila zēden\n\nwēluba çimen poplen(ganet: pølvate) -> pølvate:\n    brefen ganet + 100\n";status.textContent="サンプルを読み込みました。";});render();
