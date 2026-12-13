import {lines,property,tags,str,scalar} from "../compiler.mjs";
const own=(o,k)=>Object.hasOwn(o,k);
const ID="[A-Za-záéēøçðÁÉĒØÇÐ_][A-Za-záéēøçðÁÉĒØÇÐ_0-9]*";
const id=new RegExp("^"+ID+"$","u");
const refPattern=new RegExp("^(@@?)("+ID+")\\.("+ID+")$","u");
const fieldPattern=new RegExp("^("+ID+"): (.+)$","u");
const head=new RegExp("^("+ID+")(?: (.*))?$","u");
const loopPattern=new RegExp("^suç ("+ID+") we (.+):$","u");
const T="zēlipa", I="pølvate64", B="gøsima";
const norm=t=>t==="pølvate"?I:t;
const controls={snostuien:T,snostuien_pølvate:I,smaxen_souj:B};
const inline=new Set(["vel","tar_vel","fritwar_vel","fag"]);
const nodeTags={...tags,snostuien_vajēg:"form"};
const common={ema:T,swibun:T,enfeg:T,zēkléss_tu:B};
const attributes={plonie:{plonie_ema:T},gafláen_ema:{gafláen_ema_gensen:I},jubē:{jubē_gensen:B},zéltam_ema:{zéltam_ema_ast:T},fag:{ast:T},meflustil:{ema_vel:T,suden:B,pieven:"operation"},snostuien_vajēg:{zēden:"operation"},snostuien:{ema_vel:T,snostuien_vel:T,népta:T,mausen:B,suden:B},snostuien_pølvate:{ema_vel:T,népta:I,mausen:B,suden:B,népta_flen:I,népta_ross:I,népta_cangen:I},smaxen_souj:{ema_vel:T,népta:B,mausen:B,suden:B}};
const constantOnly=new Set(["ema","swibun","enfeg","plonie_ema","gafláen_ema_gensen","jubē_gensen","ast","zéltam_ema_ast","ema_vel","snostuien_vel","mausen","népta_flen","népta_ross","népta_cangen"]);
const error=(file,line,msg)=>{throw Error(file+" "+line+"行: "+msg)};
const need=(test,file,line,msg)=>{if(!test)error(file,line,msg)};
const integer=(v,file,line)=>{need(typeof v==="string"&&/^(?:0|-?[1-9][0-9]{0,18})$/.test(v),file,line,"正規十進整数が必要です。");const n=BigInt(v);need(n>=-(1n<<63n)&&n<(1n<<63n),file,line,"64ビット整数の範囲外です。");return n};
const constant=(value,type,line)=>({type,value,line});
function validName(s){return id.test(s)&&s!=="_"&&!["fēkta","nēen","ma","nela","suç","we","sem","jal","nol","amla","wēluba"].includes(s)}
function scalarType(v){return typeof v==="string"?T:typeof v==="boolean"?B:I}
function val(raw,expected,scope,ctx,line,{write=false,staticOnly=false}={}){
 const m=raw.match(refPattern);
 if(m){
  need(!staticOnly,"FRTX",line,"この属性には定数が必要です。");
  const [,mode,owner,name]=m;
  if(owner===ctx.alias){
   if(expected==="operation"){
    need(mode==="@"&&own(ctx.manifest.operations,name),"FRTX",line,"未公開の操作です: "+name);
    const op=ctx.manifest.operations[name];
    need(op.arguments.length===0&&op.result==="vøçabe"&&op.por.length===0,"FRTX",line,"操作署名・権限が不適合です。");
    return {type:expected,operation:name,line};
   }
   need(own(ctx.manifest.fields,name),"FRTX",line,"未公開の状態です: "+name);
   const field=ctx.manifest.fields[name],type=norm(field.mēdul);
   need(!expected||expected===type,"FRTX",line,"状態の型が不適合です: "+name);
   need(mode==="@"||write&&field.jetanen,"FRTX",line,"書き込みできない参照です: "+name);
   return {type,field:name,writable:mode==="@@",columns:field.columns,line};
  }
  need(mode==="@"&&own(scope,owner)&&own(scope[owner],name),"FRTX",line,"未公開の局所参照です: "+owner+"."+name);
  const type=norm(scope[owner][name]);
  need(!expected||expected===type,"FRTX",line,"局所参照の型が不適合です。");
  return {type,local:owner,name,line};
 }
 need(expected!=="operation"&&!write,"FRTX",line,"公開参照が必要です。");
 const v=scalar(raw,"FRTX",line),type=scalarType(v);
 need(!expected||expected===type,"FRTX",line,"属性の型が不適合です。");
 return constant(v,type,line)
}
function get(v,state,locals){
 if(v===undefined)return undefined;
 let x=own(v,"field")?state[v.field].népta:own(v,"local")?locals[v.local][v.name]:v.value;
 if(v.type===I)return typeof x==="bigint"?x:integer(x,"FRTX",v.line);
 return x
}
function getStyleValue(v,state){
 const x=get(v,state,{});
 return v.type===B?(x?"jal":"nol"):String(x)
}
function parseStyle(src,ctx){
 const rows=lines(src,"FRSS"),rules=[],names=new Set();let i=0;
 const dynamicTypes={warph_lon:I,zévrrat_siekt:I,vel_cuviken:B,vel_draza:B,wlucz:I,røela:I,vajēg_we:I,souj_firint:I,søpuelt_shakou:I};
 while(i<rows.length){
  const r=rows[i++];need(r.level===0,"FRSS",r.line,"規則の字下げが不正です。");
  const named=r.t.match(new RegExp("^swibun ("+ID+"):$","u")),selected=r.t.match(/^swibun_smaxen\((.*)\):$/);
  let name=null,selectors=[];
  if(named){name=named[1];need(validName(name)&&!names.has(name),"FRSS",r.line,"規則名が不正または重複しています。");names.add(name)}
  else if(selected){selectors=selected[1].split(",").map(s=>{const m=s.trim().match(new RegExp("^(ema|souj)\\(("+ID+")\\)$","u"));need(m&&(m[1]!=="souj"||own(nodeTags,m[2])),"FRSS",r.line,"選択子が不正です。");return [m[1],m[2]]});need(new Set(selectors.map(s=>s[0])).size===selectors.length,"FRSS",r.line,"選択子が重複しています。")}
  else error("FRSS",r.line,"未対応の規則です。");
  const props=[],seen=new Set();
  while(i<rows.length&&rows[i].level>0){
   const p=rows[i++],m=p.t.match(fieldPattern);need(p.level===1&&m&&!seen.has(m[1]),"FRSS",p.line,"属性が不正または重複しています。");const [,key,raw]=m;seen.add(key);
   if(raw.startsWith("@")){
    const d=raw.match(/^(@[^ ]+)(?: (tēlum_souj|%))?$/);
    need(d&&own(dynamicTypes,key),"FRSS",p.line,"この属性の状態参照は未対応です。");
    const ref=d[1].match(refPattern);
    need(ref&&ref[1]==="@"&&ref[2]===ctx.alias&&own(ctx.manifest.fields,ref[3]),"FRSS",p.line,"未公開の状態または書込参照です。");
    const type=dynamicTypes[key];need(norm(ctx.manifest.fields[ref[3]].mēdul)===type,"FRSS",p.line,"状態の型が不適合です。");
    const length=["wlucz","røela","vajēg_we","souj_firint","søpuelt_shakou"].includes(key);
    need(length===Boolean(d[2]),"FRSS",p.line,"寸法の単位が不適合です。");
    const unit=d[2]?" "+d[2]:"";
    property(key,(length?"1":type===B?"jal":"1")+unit,p.line);
    props.push({key,ref:{field:ref[3],type,line:p.line},unit,line:p.line});
   }else props.push({fixed:property(key,raw,p.line)})
  }
  need(props.length>0,"FRSS",r.line,"空の規則です。");
  rules.push({name,selectors,props,line:r.line,rank:name?3:selectors.some(x=>x[0]==="ema")?2:1})
 }
 return {rules:rules.sort((a,b)=>a.rank-b.rank),names}
}
function childAllowed(parent,child){
 if(parent==="jubē")return child==="souj";
 if(parent==="vel_zéltam")return child==="zéltam_gafláen";
 if(parent==="zéltam_gafláen")return ["zéltam_ema","zéltam_souj"].includes(child);
 if(["souj","zéltam_gafláen","zéltam_ema","zéltam_souj","plonie"].includes(child))return false;
 if(inline.has(parent)||["gafláen_souj","gafláen_ema"].includes(parent))return inline.has(child)&&!(parent==="fag"&&child==="fag");
 return !own(controls,parent)&&parent!=="meflustil"
}
export function buildTemplate(frtx,frss,manifest){
 const rows=lines(frtx,"FRTX");let i=0,alias=null,hasStyle=false;
 while(rows[i]?.level===0&&rows[i].t.startsWith("nēen ")){
  const r=rows[i++],m=r.t.match(new RegExp('^nēen "\\./call\\.alp" sem ('+ID+')$',"u"));
  if(m){need(!alias&&validName(m[1]),"FRTX",r.line,"公開契約が重複しています。");alias=m[1]}
  else if(r.t==='nēen "./swibun.frss"'){need(!hasStyle,"FRTX",r.line,"外観参照が重複しています。");hasStyle=true}
  else error("FRTX",r.line,"統合実行ではcall.alpとswibun.frssを使用します。");
 }
 need(alias,"FRTX",1,"公開契約の参照が必要です。");
 need(hasStyle||!frss.trim(),"FRSS",1,"FRTXからの外観参照が必要です。");
 const ctx={alias,manifest},sty=parseStyle(frss,ctx),ids=new Set(),elements=[];
 function suite(level,parent,scope,form,repeated){
  const out=[];
  while(rows[i]?.level>=level){
   const r=rows[i];need(r.level===level,"FRTX",r.line,"字下げが不正です。");
   if(r.t==="nela:")break;
   if(r.t.startsWith("ma ")&&r.t.endsWith(":")){
    i++;const cond=val(r.t.slice(3,-1),B,scope,ctx,r.line);
    const yes=suite(level+1,parent,scope,form,repeated);need(yes.length,"FRTX",r.line,"空の条件です。");
    let no=[];if(rows[i]?.level===level&&rows[i].t==="nela:"){i++;no=suite(level+1,parent,scope,form,repeated);need(no.length,"FRTX",r.line,"空の代替条件です。")}
    out.push({branch:cond,yes,no,line:r.line});continue
   }
   const loop=r.t.match(loopPattern);
   if(loop){
    i++;const name=loop[1],source=val(loop[2],null,scope,ctx,r.line);
    need(source.columns&&source.field&&validName(name)&&name!==alias&&!own(scope,name),"FRTX",r.line,"公開レコード配列と固有の局所名が必要です。");
    const nextScope={...scope,[name]:source.columns};
    const k=rows[i++],keyMatch=k?.t.match(/^ema_sace: (.+)$/);
    need(k?.level===level+1&&keyMatch,"FRTX",r.line,"先頭にema_saceが必要です。");
    const key=val(keyMatch[1],null,nextScope,ctx,k.line);
    need(key.local===name&&[T,I].includes(key.type),"FRTX",k.line,"安定キーは行の文字列または整数です。");
    const children=suite(level+1,parent,nextScope,form,true);need(children.length,"FRTX",r.line,"空の反復です。");
    out.push({loop:source,name,key,children,line:r.line});continue
   }
   out.push(node(level,parent,scope,form,repeated))
  }return out
 }
 function node(level,parent,scope,form,repeated){
  const r=rows[i++];need(r&&r.level===level,"FRTX",r?.line||1,"要素の字下げが不正です。");
  let block=r.t.endsWith(":"),t=block?r.t.slice(0,-1):r.t,kind,content;
  const raw=r.t.match(/^(vel|gafláen_souj|gafláen_ema) \| ?(.*)$/);
  const short=r.t.match(/^(vel|tar_vel|fritwar_vel): (.+)$/);
  if(raw){kind=raw[1];content=constant(raw[2],T,r.line);block=false}
  else if(short){kind=short[1];content=val(short[2],T,scope,ctx,r.line);block=false}
  else{const m=t.match(head);need(m&&own(nodeTags,m[1]),"FRTX",r.line,"未対応の要素です: "+t);kind=m[1];if(m[2]!==undefined)content=constant(str(m[2],"FRTX",r.line),T,r.line)}
  need(parent?childAllowed(parent,kind):kind==="plonie","FRTX",r.line,"親子関係が不適合です。");
  need(!(content&&["plonie","jubē","vel_zéltam","zéltam_gafláen","snostuien_vajēg"].includes(kind)),"FRTX",r.line,"直接文字列を置けません。");
  need(!(kind==="snostuien_vajēg"&&form),"FRTX",r.line,"フォームを入れ子にできません。");
  need(!(repeated&&(own(controls,kind)||kind==="meflustil"||kind==="snostuien_vajēg")),"FRTX",r.line,"反復内の操作部品は未対応です。");
  const a=Object.create(null),schema={...common,...attributes[kind]};
  if(block){
   need(rows[i]?.level===level+1,"FRTX",r.line,"空のブロックです。");
   while(rows[i]?.level===level+1){
    const p=rows[i],m=p.t.match(fieldPattern);if(!m||!own(schema,m[1]))break;
    i++;const k=m[1];need(!own(a,k),"FRTX",p.line,"属性が重複しています。");
    a[k]=val(m[2],schema[k],scope,ctx,p.line,{write:k==="népta",staticOnly:constantOnly.has(k)})
   }
  }
  if(a.ema){const name=a.ema.value;need(validName(name)&&!ids.has(name)&&!repeated,"FRTX",r.line,"emaが不正、重複、または反復内です。");ids.add(name)}
  if(a.swibun)need(sty.names.has(a.swibun.value),"FRTX",r.line,"未定義のswibunです。");
  if(a.enfeg)need(/^[A-Za-z0-9-]{1,35}$/.test(a.enfeg.value),"FRTX",r.line,"言語タグが不正です。");
  if(a.gafláen_ema_gensen)need(a.gafláen_ema_gensen.value>=1n&&a.gafláen_ema_gensen.value<=6n,"FRTX",r.line,"見出し階層は1〜6です。");
  if(a.zéltam_ema_ast)need(["gafláen","zuscra"].includes(a.zéltam_ema_ast.value),"FRTX",r.line,"表の軸が不正です。");
  if(kind==="fag")need(a.ast&&/^https:\/\/[A-Za-z0-9][^\s<>"\\]*$/.test(a.ast.value),"FRTX",r.line,"HTTPSのリンクが必要です。");
  if(own(controls,kind)){
   need(a.ema_vel?.value&&a.népta?.field,"FRTX",r.line,"入力にはema_velと公開状態néptaが必要です。");
   need(!form||a.népta.writable,"FRTX",r.line,"フォーム内の入力は書込可能である必要があります。");
   need(!content,"FRTX",r.line,"入力に本文を置けません。");
   const min=a.népta_flen?.value,max=a.népta_ross?.value,step=a.népta_cangen?.value;
   need((min===undefined||max===undefined||min<=max)&&(step===undefined||step>0n),"FRTX",r.line,"整数の範囲・刻みが不正です。");
  }
  if(kind==="meflustil")need(a.pieven||form,"FRTX",r.line,"ボタンには公開操作が必要です。");
  if(kind==="meflustil"&&form)need(!a.pieven,"FRTX",r.line,"フォーム内のボタンは送信専用です。");
  if(kind==="snostuien_vajēg")need(a.zēden,"FRTX",r.line,"フォームにzēdenが必要です。");
  const children=block?suite(level+1,kind,scope,form||kind==="snostuien_vajēg",repeated):[];
  need(!(children.length&&(own(controls,kind)||kind==="meflustil")),"FRTX",r.line,"操作部品に子を置けません。");
  if(kind==="meflustil")need(content?.value||a.ema_vel?.value,"FRTX",r.line,"ボタン名が必要です。");
  const n={kind,a,content,children,line:r.line};elements.push(n);return n
 }
 const root=node(0,null,{},false,false);need(i===rows.length,"FRTX",rows[i]?.line||1,"入口は単一のplonieです。");
 for(const r of sty.rules)if(!r.name)need(elements.some(n=>r.selectors.every(([k,v])=>k==="ema"?n.a.ema?.value===v:n.kind===v)),"FRSS",r.line,"選択子に対応する要素がありません。");
 return {root,rules:sty.rules,manifest}
}
export function materialize(template,snapshot){
 const state=snapshot.state;let count=0;
 const resolved=template.rules.map(r=>({...r,style:Object.fromEntries(r.props.flatMap(p=>p.fixed||property(p.key,getStyleValue(p.ref,state)+p.unit,p.line)))}));
 function children(list,scope,key){
  const out=[];
  for(const n of list){
   if(n.branch){out.push(...children(get(n.branch,state,scope)?n.yes:n.no,scope,key+"/"+n.line));continue}
   if(n.loop){const rows=get(n.loop,state,scope),seen=new Set();need(Array.isArray(rows)&&rows.length<=512,"FRTX",n.line,"配列の上限です。");
    for(const row of rows){const next={...scope,[n.name]:row},v=get(n.key,state,next);need(v!==""&&v!==undefined,"FRTX",n.line,"空の安定キーです。");const k=n.key.type+":"+String(v);need(!seen.has(k),"FRTX",n.line,"安定キーが重複しています。");seen.add(k);out.push(...children(n.children,next,key+"/"+n.line+"/"+JSON.stringify(k)))}
    continue
   }
   out.push(render(n,scope,key))
  }return out
 }
 function render(n,scope,parent){
  need(++count<=4096,"FRTX",n.line,"表示要素は4096個までです。");
  const a=Object.fromEntries(Object.entries(n.a).map(([k,v])=>[k,v.operation||get(v,state,scope)]));
  const style=Object.create(null);
  for(const r of resolved)if(r.name?r.name===a.swibun:r.selectors.every(([k,v])=>k==="ema"?a.ema===v:n.kind===v))Object.assign(style,r.style);
  let tag=nodeTags[n.kind];if(n.kind==="gafláen_ema")tag="h"+String(a.gafláen_ema_gensen??2n);if(n.kind==="jubē"&&a.jubē_gensen)tag="ol";
  const attrs={};if(a.ema)attrs.id=a.ema;if(a.enfeg)attrs.lang=a.enfeg;if(a.zēkléss_tu===false)attrs.hidden=true;
  if(n.kind==="zéltam_ema")attrs.scope=a.zéltam_ema_ast==="gafláen"?"row":"col";
  if(n.kind==="fag"){attrs.href=a.ast;attrs.rel="noopener noreferrer";attrs.target="_blank"}
  const control=own(controls,n.kind)?{field:n.a.népta.field,write:n.a.népta.writable,type:controls[n.kind],value:a.népta,label:a.ema_vel,placeholder:a.snostuien_vel,required:a.mausen===true,disabled:a.suden===false,min:a.népta_flen,max:a.népta_ross,step:a.népta_cangen}:null;
  if(control)checkInput(control,control.value,false,n.line);
  return {tag,key:parent+"/"+n.line,attrs,style,text:n.content?get(n.content,state,scope):"",children:children(n.children,scope,parent+"/"+n.line),control,operation:n.kind==="meflustil"?a.pieven:null,submit:n.kind==="snostuien_vajēg"?a.zēden:null,button:n.kind==="meflustil",disabled:a.suden===false,label:a.ema_vel}
 }
 return render(template.root,{},"")
}
export function checkInput(c,raw,required=true,line=1){
 if(c.type===B){need(typeof raw==="boolean","FRTX",line,"真偽値が必要です。");need(!required||!c.required||raw,"FRTX",line,"選択が必要です。");return raw}
 if(c.type===T){need(typeof raw==="string"&&Array.from(raw).length<=65536&&!/[\u0000\uD800-\uDFFF]/u.test(raw),"FRTX",line,"文字列が不正です。");need(!required||!c.required||raw.trim()!=="","FRTX",line,"入力が必要です。");return raw}
 const n=typeof raw==="bigint"?raw:integer(raw,"FRTX",line);
 need((c.min===undefined||n>=c.min)&&(c.max===undefined||n<=c.max)&&(c.step===undefined||(n-(c.min??0n))%c.step===0n),"FRTX",line,"整数が範囲・刻みから外れています。");return String(n)
}
