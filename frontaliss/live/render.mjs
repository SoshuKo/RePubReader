import {checkInput} from "./template.mjs";
export class Renderer{
 constructor(surface,send,report){this.surface=surface;this.send=send;this.report=report;this.records=new Map()}
 clear(){this.surface.replaceChildren();this.records.clear()}
 render(tree){
  const old=this.records,next=new Map(),doc=this.surface.ownerDocument;
  const put=(model,parent,position,form=null)=>{
   const tag=model.control?"label":model.tag;
   let rec=old.get(model.key);
   if(!rec||rec.tag!==tag){
    const el=doc.createElement(tag),text=doc.createTextNode("");
    el.append(text);rec={tag,el,text,attrs:[],style:[],last:undefined,composing:false};
    if(model.control){rec.input=doc.createElement("input");el.append(" ",rec.input)}
   }
   next.set(model.key,rec);
   const el=rec.el;
   if(el!==position)parent.insertBefore(el,position);
   for(const key of rec.attrs)if(!Object.hasOwn(model.attrs,key))el.removeAttribute(key);
   for(const [key,value] of Object.entries(model.attrs))el.setAttribute(key,value===true?"":String(value));
   rec.attrs=Object.keys(model.attrs);
   for(const key of rec.style)if(!Object.hasOwn(model.style,key))el.style.removeProperty(key);
   for(const [key,value] of Object.entries(model.style))el.style.setProperty(key,value);
   rec.style=Object.keys(model.style);
   rec.text.nodeValue=model.control?model.control.label:String(model.text||model.label||"");
   rec.model=model;rec.form=form;
   if(model.control){
    const c=model.control,input=rec.input,value=c.type==="gøsima"?c.value:String(c.value),type=c.type==="gøsima"?"checkbox":"text";
    if(input.type!==type)input.type=type;
    input.inputMode=c.type==="pølvate64"?"numeric":"text";
    input.disabled=c.disabled||!c.write;input.required=c.required;input.placeholder=c.placeholder||"";
    input.maxLength=65536;
    if(rec.last!==value){if(type==="checkbox")input.checked=value;else input.value=value;rec.last=value}
    input.oncompositionstart=()=>{rec.composing=true};input.oncompositionend=()=>{rec.composing=false};
    input.onchange=()=>{if(rec.form||rec.composing||input.disabled||this.records.get(model.key)!==rec)return;
      try{this.send({edits:{[c.field]:this.read(rec)}})}catch(e){this.report(e.message)}};
   }
   if(model.button){
    el.type=form?"submit":"button";el.disabled=model.disabled;el.setAttribute("aria-label",model.label||model.text);
    el.onclick=form?null:()=>{if(!el.disabled&&this.records.get(model.key)===rec)this.send({name:model.operation})};
   }
   let owner=form;
   if(model.submit){
    owner=rec;el.noValidate=true;
    el.onsubmit=e=>{
     e.preventDefault();if(this.records.get(model.key)!==rec)return;
     try{
      const edits=Object.create(null);
      for(const item of this.records.values())if(item.form===rec&&item.input&&!item.input.disabled&&!item.input.closest("[hidden]")){
       const field=item.model.control.field;
       if(Object.hasOwn(edits,field))throw Error("フォーム内で同じ状態が重複しています。");
       edits[field]=this.read(item)
      }
      this.send({edits,name:model.submit})
     }catch(err){this.report(err.message)}
    };
   }
   if(!model.control){
    let cursor=rec.text.nextSibling;
    for(const child of model.children){const childEl=put(child,el,cursor,owner);cursor=childEl.nextSibling}
    while(cursor){const after=cursor.nextSibling;cursor.remove();cursor=after}
   }
   return el
  };
  const el=put(tree,this.surface,this.surface.firstChild);
  for(const node of [...this.surface.childNodes])if(node!==el)node.remove();
  for(const [key,record] of old)if(!next.has(key))record.el.remove();
  this.records=next;
 }
 read(rec){
  if(rec.composing)throw Error("文字の変換を確定してください。");
  const c=rec.model.control,input=rec.input;
  return checkInput(c,c.type==="gøsima"?input.checked:input.value)
 }
}
