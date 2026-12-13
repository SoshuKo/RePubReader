// Frontaliss 0.1 — static document compiler. No executable input.
const ID="[A-Za-záéēøçðÁÉĒØÇÐ_][A-Za-záéēøçðÁÉĒØÇÐ_0-9]*";
const id=new RegExp("^"+ID+"$","u"), head=new RegExp("^("+ID+")(?: (.*))?$","u"), attr=new RegExp("^("+ID+"): (.+)$","u");
const tags={plonie:"main",vajēg:"div",gafláen_ema:"h2",gafláen_souj:"p",vel:"span",tar_vel:"em",fritwar_vel:"strong",jubē:"ul",souj:"li",vel_zéltam:"table",zéltam_gafláen:"tr",zéltam_ema:"th",zéltam_souj:"td",fag:"a",meflustil:"button",snostuien:"input",snostuien_pølvate:"input",smaxen_souj:"input"};
const inline=["vel","tar_vel","fritwar_vel","fag"],controls=["meflustil","snostuien","snostuien_pølvate","smaxen_souj"];
const attrs={plonie:["plonie_ema"],gafláen_ema:["gafláen_ema_gensen"],jubē:["jubē_gensen"],zéltam_ema:["zéltam_ema_ast"],fag:["ast"],meflustil:["ema_vel","suden"],snostuien:["ema_vel","népta_asmel","snostuien_vel","suden","mausen"],snostuien_pølvate:["ema_vel","népta_asmel","suden","mausen"],smaxen_souj:["ema_vel","népta_asmel","suden","mausen"]};
const common=["ema","swibun","enfeg","zēkléss_tu"];
const own=(o,k)=>Object.hasOwn(o,k);
const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
function fail(file,line,msg){throw Error(file+" "+line+"行: "+msg)}
function lines(s,f){
 if(typeof s!=="string"||Array.from(s).reduce((n,c)=>n+(c.codePointAt(0)<128?1:c.codePointAt(0)<2048?2:c.codePointAt(0)<65536?3:4),0)>65536)fail(f,1,"ソースは64 KiBまでです。");
 s=s.replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
 if(/[\r\t\u0000-\u0008\u000B-\u001F\uFEFF\uD800-\uDFFF]/u.test(s))fail(f,1,"使用できない文字があります。");
 const a=[];for(const [i,raw] of s.split("\n").entries()){
 const n=raw.match(/^ */)[0].length;let t=raw.slice(n);if(!t.trim()||t.startsWith("#"))continue;
 if(!/^(vel|gafláen_souj|gafláen_ema) \|/.test(t)){let q=false,slash=false;for(let j=0;j<t.length;j++){const c=t[j];if(q&&slash){slash=false;continue}if(q&&c==="\\"){slash=true;continue}if(c==='"')q=!q;else if(c==="#"&&!q){t=t.slice(0,j);break}}t=t.trimEnd()}
 if(n%4||n>64)fail(f,i+1,"字下げは4空白、最大16段です。");a.push({level:n/4,t,line:i+1})}
 if(a.length>2048)fail(f,1,"行数上限です。");return a
}
function str(s,f,l){try{if(!s.startsWith('"'))throw 0;const v=JSON.parse(s);if(typeof v!=="string"||/[\u0000\uD800-\uDFFF]/u.test(v))throw 0;return v}catch{fail(f,l,"二重引用符の文字列が必要です。")}}
function scalar(s,f,l){if(s.startsWith('"'))return str(s,f,l);if(s==="jal")return true;if(s==="nol")return false;if(/^(?:0|-?[1-9][0-9]{0,18})$/.test(s)){const v=BigInt(s);if(v>=-(1n<<63n)&&v<(1n<<63n))return v}fail(f,l,"文字列、真偽値または64ビット整数を指定してください。")}
function markup(s){
 const f="FRTX",r=lines(s,f),ids=new Set();let i=0,count=0,hasStyle=false;
 if(r[0]?.t==='nēen "./swibun.frss"'&&r[0].level===0){i++;hasStyle=true}
 function node(level){
 const p=r[i++];if(!p||p.level!==level)fail(f,p?.line||1,"字下げが不正です。");
 let t=p.t,block=t.endsWith(":"),kind,text="";
 const raw=t.match(/^(vel|gafláen_souj|gafláen_ema) \| ?(.*)$/);
 if(raw){kind=raw[1];text=raw[2];block=false}else{if(block)t=t.slice(0,-1).trimEnd();const m=t.match(head);if(!m||!own(tags,m[1]))fail(f,p.line,"未対応の要素・構文: "+t);kind=m[1];if(m[2]!==undefined)text=str(m[2],f,p.line)}
 if(++count>1024)fail(f,p.line,"要素は1024個までです。");
 const a=Object.create(null),children=[];let hadChild=false;
 if(block){if(r[i]?.level!==level+1)fail(f,p.line,"ブロックが空です。");while(i<r.length&&r[i].level>level){const next=r[i];if(next.level!==level+1)fail(f,next.line,"字下げが不正です。");const m=next.t.match(attr);
 if(m&&(common.includes(m[1])||(attrs[kind]||[]).includes(m[1]))){if(hadChild||own(a,m[1]))fail(f,next.line,"属性は子より先に一度だけ指定します。");a[m[1]]=scalar(m[2],f,next.line);i++}
 else if(m&&inline.includes(m[1])&&m[1]!=="fag"){hadChild=true;children.push({kind:m[1],text:str(m[2],f,next.line),a:Object.create(null),children:[],line:next.line});i++;if(++count>1024)fail(f,next.line,"要素数上限です。")}
 else{hadChild=true;children.push(node(level+1))}}}
 for(const [k,v] of Object.entries(a)){
 if(["ema","swibun","enfeg","plonie_ema","ema_vel","snostuien_vel","ast","zéltam_ema_ast"].includes(k)&&typeof v!=="string")fail(f,p.line,k+" は文字列です。");
 if(["zēkléss_tu","jubē_gensen","suden","mausen"].includes(k)&&typeof v!=="boolean")fail(f,p.line,k+" は真偽値です。")}
 for(const k of ["ema","swibun"]){if(a[k]!==undefined){a[k]=a[k].normalize("NFC");if(!id.test(a[k])||a[k]==="_")fail(f,p.line,"識別子が不正です。")}}
 if(a.ema){if(ids.has(a.ema))fail(f,p.line,"emaが重複しています。");ids.add(a.ema)}
 if(a.enfeg&&!/^[A-Za-z0-9-]{1,35}$/.test(a.enfeg))fail(f,p.line,"言語タグが不正です。");
 if(a.gafláen_ema_gensen!==undefined&&(typeof a.gafláen_ema_gensen!=="bigint"||a.gafláen_ema_gensen<1n||a.gafláen_ema_gensen>6n))fail(f,p.line,"見出し階層は1〜6です。");
 if(a.zéltam_ema_ast!==undefined&&!["gafláen","zuscra"].includes(a.zéltam_ema_ast))fail(f,p.line,"見出しセルの軸が不正です。");
 if(kind==="fag"&&(!a.ast||!/^https:\/\/[A-Za-z0-9][^\s<>"\\]*$/.test(a.ast)))fail(f,p.line,"HTTPSの移動先が必要です。");
 if(controls.includes(kind)&&children.length)fail(f,p.line,"操作部品には子を置けません。");
 if(["plonie","jubē","vel_zéltam","zéltam_gafláen"].includes(kind)&&text)fail(f,p.line,"直接文字列を置けません。");
 if(tags[kind]==="input"&&!a.ema_vel)fail(f,p.line,"入力にはema_velが必要です。");
 if(a.népta_asmel!==undefined&&typeof a.népta_asmel!==(kind==="snostuien"?"string":kind==="snostuien_pølvate"?"bigint":"boolean"))fail(f,p.line,"初期値の型が不適合です。");
 for(const c of children){let ok=c.kind!=="plonie";
 if(kind==="jubē")ok=c.kind==="souj";else if(kind==="vel_zéltam")ok=c.kind==="zéltam_gafláen";else if(kind==="zéltam_gafláen")ok=["zéltam_ema","zéltam_souj"].includes(c.kind);else if(["souj","zéltam_gafláen","zéltam_ema","zéltam_souj"].includes(c.kind))ok=false;else if(inline.includes(kind)||["gafláen_souj","gafláen_ema"].includes(kind))ok=inline.includes(c.kind);if(!ok)fail(f,c.line,"子要素の種類が不適合です。")}
 return {kind,text,a,children,line:p.line}
 }
 const root=node(0);if(root.kind!=="plonie"||i!==r.length)fail(f,root.line,"入口は単一のplonieです。");return {root,hasStyle}
}
const lengths={wlucz:"width",røela:"height",wlucz_flen:"min-width",wlucz_ross:"max-width",røela_flen:"min-height",røela_ross:"max-height",vajēg_aw:"margin",vajēg_we:"padding",souj_firint:"gap",søpuelt_shakou:"border-radius",romi_siekt:"border-width",zévrrat_tēlum:"font-size",zévrrat_firint:"letter-spacing",gafláen_firint:"line-height"};
function property(k,v,l){
 const bad=()=>fail("FRSS",l,"値が不正または未対応: "+k);
 if(own(lengths,k)){const m=v.match(/^(-?\d+(?:\.\d+)?) (tēlum_souj|zévrrat_tēlum_souj|plonie_wlucz|plonie_røela|%)$/);if(!m||Math.abs(+m[1])>4096||(+m[1]<0&&k!=="zévrrat_firint")||(["zévrrat_tēlum","gafláen_firint"].includes(k)&&+m[1]<=0)||(m[2]==="%"&&!/^(wlucz|røela)/.test(k))||(k==="zévrrat_tēlum"&&m[2]==="zévrrat_tēlum_souj"))bad();return [[lengths[k],Number(m[1])+({tēlum_souj:"px",zévrrat_tēlum_souj:"em",plonie_wlucz:"vw",plonie_røela:"vh","%":"%"})[m[2]]]]}
 if(["warph_vajēg","warph_foxel","romi_warph"].includes(k)){const m=v.match(/^warph\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0(?:\.\d+)?|1(?:\.0+)?))?\s*\)$/);if(!m||m.slice(1,4).some(x=>+x>255))bad();return [[{warph_vajēg:"background-color",warph_foxel:"color",romi_warph:"border-color"}[k],"rgba("+[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]].join(",")+")"]]}
 if(k==="warph_lon"){if(!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(v))bad();return [["opacity",String(+v)]]}
 if(k==="zévrrat_siekt"){if(!/^\d{1,4}$/.test(v)||+v<1||+v>1000)bad();return [["font-weight",String(+v)]]}
 const e={romi_swibun:["border-style",{amla:"none",gan:"solid",cuviken:"dashed"}],vel_tēlum:["text-align",{asmel:"start",çopfuph:"center",cegt:"end"}],dēcim_tēlum:["flex-direction",{gafláen:"row",zuscra:"column"}],tēlum:["align-items",{asmel:"flex-start",çopfuph:"center",cegt:"flex-end"}],vel_cuviken:["white-space",{jal:"normal",nol:"nowrap"}],vel_draza:["text-wrap",{jal:"balance",nol:"wrap"}]};
 if(own(e,k)){const [p,m]=e[k];if(!own(m,v))bad();return k==="dēcim_tēlum"?[["display","flex"],[p,m[v]]]:[[p,m[v]]]}bad()
}
function styles(s){
 const rows=lines(s,"FRSS"),a=[],names=new Set();let i=0;
 while(i<rows.length){const r=rows[i++];if(r.level!==0)fail("FRSS",r.line,"規則宣言が必要です。");
 const n=r.t.match(new RegExp("^swibun ("+ID+"):$","u")),sel=r.t.match(/^swibun_smaxen\((.*)\):$/);let name=null,selectors=[];
 if(n){name=n[1].normalize("NFC");if(names.has(name))fail("FRSS",r.line,"規則名が重複しています。");names.add(name)}
 else if(sel){selectors=sel[1].split(",").map(x=>{const m=x.trim().match(new RegExp("^(ema|souj)\\(("+ID+")\\)$","u"));if(!m||m[1]==="souj"&&!own(tags,m[2]))fail("FRSS",r.line,"未対応の選択子です。");return [m[1],m[2].normalize("NFC")]});if(new Set(selectors.map(x=>x[0])).size!==selectors.length)fail("FRSS",r.line,"選択条件が重複しています。")}
 else fail("FRSS",r.line,"未対応の規則です。");
 const props=[],seen=new Set();while(i<rows.length&&rows[i].level>0){const p=rows[i++],m=p.t.match(attr);if(p.level!==1||!m||seen.has(m[1]))fail("FRSS",p.line,"属性宣言が不正または重複しています。");seen.add(m[1]);props.push(...property(m[1],m[2],p.line))}
 if(!props.length)fail("FRSS",r.line,"規則は空にできません。");a.push({name,selectors,props,line:r.line,matched:false,rank:name?3:selectors.some(x=>x[0]==="ema")?2:1})
 }return a.sort((a,b)=>a.rank-b.rank)
}
export function compile(frtx,frss=""){
 const {root,hasStyle}=markup(frtx);if(!hasStyle&&frss.trim())fail("FRTX",1,'nēen "./swibun.frss" が必要です。');
 const rules=styles(frss);if(hasStyle&&!rules.length)fail("FRSS",1,"外観規則がありません。");
 const named=new Set(rules.filter(r=>r.name).map(r=>r.name));let count=0;
 function render(n){count++;const a=n.a;if(a.swibun&&!named.has(a.swibun))fail("FRTX",n.line,"未定義のswibunです。");const m=Object.create(null);
 for(const r of rules){if(r.name?r.name===a.swibun:r.selectors.every(([k,v])=>k==="ema"?a.ema===v:n.kind===v)){r.matched=true;for(const [k,v] of r.props)m[k]=v}}
 const style=Object.entries(m).map(([k,v])=>k+":"+v).join(";");
 let at=(a.ema?' id="'+esc(a.ema)+'"':"")+(style?' style="'+esc(style)+'"':"")+(a.enfeg?' lang="'+esc(a.enfeg)+'"':"")+(a.zēkléss_tu===false?" hidden":"");
 let tag=tags[n.kind];if(n.kind==="gafláen_ema")tag="h"+String(a.gafláen_ema_gensen??2n);if(n.kind==="jubē"&&a.jubē_gensen)tag="ol";if(n.kind==="zéltam_ema")at+=' scope="'+(a.zéltam_ema_ast==="gafláen"?"row":"col")+'"';if(n.kind==="fag")at+=' href="'+esc(a.ast)+'" rel="noopener noreferrer"';
 if(tag==="input"){const type=n.kind==="smaxen_souj"?"checkbox":"text";return '<label>'+esc(a.ema_vel)+' <input type="'+type+'" disabled'+at+(type==="checkbox"?(a.népta_asmel?" checked":""):(a.népta_asmel!==undefined?' value="'+esc(a.népta_asmel)+'"':""))+(a.snostuien_vel?' placeholder="'+esc(a.snostuien_vel)+'"':"")+'></label>'}
 if(tag==="button")at+=' type="button" disabled'+(a.ema_vel?' aria-label="'+esc(a.ema_vel)+'"':"");
 return "<"+tag+at+">"+esc(n.text)+n.children.map(render).join("")+"</"+tag+">"}
 const body=render(root);for(const r of rules)if(!r.name&&!r.matched)fail("FRSS",r.line,"静的選択子に一致する要素がありません。");
 const html='<!doctype html>\n<html lang="'+esc(root.a.enfeg||"ja")+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; form-action &apos;none&apos;; base-uri &apos;none&apos;"><title>'+esc(root.a.plonie_ema||"Frontaliss")+'</title><style>*{box-sizing:border-box}body{margin:0;font:16px/1.65 system-ui,sans-serif;overflow-wrap:anywhere}main{min-height:100vh}h1,h2,h3,p{margin:0 0 .6em}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{text-align:start;border-bottom:1px solid currentColor;padding:8px}button,input{font:inherit}span{white-space:pre-wrap}[hidden]{display:none!important}</style><body>'+body+'</body></html>';return {html,count,rules:rules.length}
}

// Shared lexical and style validation for the live renderer.
export {lines, property, tags, str, scalar};
