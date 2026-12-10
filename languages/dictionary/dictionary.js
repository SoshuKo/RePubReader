(() => {
  'use strict';
  const {normalize,buildRecord,score,readUrl,writeUrl,coinageUrl}=window.RepubDictionary;
  const byId=id=>document.getElementById(id);
  const query=byId('dict-query'), langSelect=byId('dict-lang'), compare=byId('dict-compare'),
    form=byId('dict-form'), status=byId('dict-status'), results=byId('dict-results'),
    next=byId('dict-next'), more=byId('dict-more');
  const coinage=byId('dict-coinage');
  const fmt=new Intl.NumberFormat('ja-JP');
  const alphabet=new Intl.Collator('und',{numeric:true,sensitivity:'base'});
  const PAGE=60;
  const catalogRevision=document.currentScript?.dataset.catalogRevision;
  let catalog, timer, searched=0, latest='', list=[], rendered=0, activeGroup=null, comparisonMode=false;
  const cache=new Map();
  const node=(tag,text,className)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(className)el.className=className;
    return el;
  };
  async function json(filename){
    const url=new URL('data/'+filename,document.baseURI);
    if(filename==='catalog.json'&&catalogRevision)url.searchParams.set('v',catalogRevision);
    const response=await fetch(url);
    if(!response.ok)throw Error('Dictionary data unavailable');
    return response.json();
  }
  function records(language){
    if(!cache.has(language.id)){
      cache.set(language.id,Promise.all(language.files.map(json)).then(files=>{
        const all=files.flat();
        if(all.length!==language.count)throw Error('Dictionary data incomplete');
        return all.map(row=>buildRecord(language,row));
      }).catch(error=>{cache.delete(language.id);throw error;}));
    }
    return cache.get(language.id);
  }
  function updateCoinage() {
    if(!coinage)return;
    const selected=catalog?.find(item=>item.id===langSelect.value);
    coinage.href=coinageUrl(coinage.dataset,query.value,selected?.name).href;
  }
  function fromUrl(){
    const state=readUrl(new URL(location.href));
    query.value=state.q;
    langSelect.value=catalog.some(l=>l.id===state.lang)?state.lang:'';
    compare.checked=state.compare;
    updateCoinage();
  }
  function state(){
    return {q:query.value.trim(),lang:langSelect.value,compare:compare.checked};
  }
  function urlFor(value){
    return writeUrl(location.href,value);
  }
  function link(label,href,className){
    const el=node('a',label,className);
    el.href=href;
    return el;
  }
  function pivot(value){
    const target={q:value,lang:'',compare:true};
    history.pushState(null,'',urlFor(target));
    fromUrl();
    run();
  }
  function glossLink(value){
    const el=link(value,urlFor({q:value,lang:'',compare:true}),'dict-meaning');
    el.title='同じ語義で比べる';
    el.addEventListener('click',event=>{
      if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      pivot(value);
      byId('dict-results-heading').focus();
    });
    return el;
  }
  function card(entry,comparison){
    const el=node('article',undefined,'dict-entry');
    const meta=node('div',undefined,'dict-entry-meta');
    if(!comparison)meta.append(link(entry.lang.name,'../grammar/'+entry.lang.id+'.html','dict-language'));
    if(entry.tag)meta.append(node('span',entry.tag,'dict-tag'));
    if(meta.childNodes.length)el.append(meta);
    const h=node(comparison?'h4':'h3',entry.head);
    h.dir='auto';
    el.append(h);
    if(entry.native){
      const native=node('p',entry.native,'dict-native');
      native.dir='auto';
      el.append(native);
    }
    if(entry.ipa || entry.kana){
      const pron=node('p',undefined,'dict-pron');
      if(entry.ipa)pron.append(node('span','['+entry.ipa+']','dict-ipa'));
      if(entry.kana)pron.append(node('span',entry.kana));
      el.append(pron);
    }
    const meaning=node('p',entry.gloss,'dict-gloss');
    el.append(meaning);
    if(entry.section)el.append(node('p',entry.section,'dict-context'));
    if(entry.note)el.append(node('p',entry.note,'dict-context'));
    if(entry.root || entry.formed){
      const detail=node('details',undefined,'dict-details');
      detail.append(node('summary','語根と語の組み立て'));
      if(entry.root)detail.append(node('p','語根：'+entry.root));
      if(entry.formed)detail.append(node('p','語根＋接辞：'+entry.formed));
      el.append(detail);
    }
    if(!comparison && entry.meanings.length){
      const pivotRow=node('div',undefined,'dict-pivot');
      pivotRow.append(node('span','他の言語で比較'));
      for(const gloss of entry.meanings.slice(0,5))pivotRow.append(glossLink(gloss));
      el.append(pivotRow);
    }
    return el;
  }
  function showMore(){
    const content=document.createDocumentFragment();
    const end=Math.min(rendered+PAGE,list.length);
    for(let i=rendered;i<end;i++){
      const entry=list[i].entry;
      if(!comparisonMode){
        content.append(card(entry,false));
        continue;
      }
      if(activeGroup?.dataset.lang!==entry.lang.id){
        activeGroup=node('section',undefined,'dict-group');
        activeGroup.dataset.lang=entry.lang.id;
        const heading=node('h3');
        heading.append(link(entry.lang.name,'../grammar/'+entry.lang.id+'.html'));
        activeGroup.append(heading);
        content.append(activeGroup);
      }
      activeGroup.append(card(entry,true));
    }
    results.append(content);
    rendered=end;
    next.hidden=rendered>=list.length;
    more.textContent='さらに表示（残り '+fmt.format(list.length-rendered)+'件）';
  }
  function message(text){results.append(node('p',text,'dict-empty'));}
  async function run(force=false){
    const view=state(), key=JSON.stringify(view);
    if(!force&&key===latest)return;
    latest=key;
    const current=++searched;
    list=[]; rendered=0; activeGroup=null; comparisonMode=Boolean(view.compare&&view.q);
    next.hidden=true;
    results.replaceChildren();
    results.setAttribute('aria-busy','false');
    if(!view.q&&!view.lang){
      status.textContent='';
      message('単語を入力するか、言語を選んで見出しを一覧できます。');
      return;
    }
    const chosen=view.lang?catalog.filter(language=>language.id===view.lang):catalog;
    status.textContent='辞書を検索しています…';
    results.setAttribute('aria-busy','true');
    try{
      const data=(await Promise.all(chosen.map(records))).flat();
      if(current!==searched)return;
      for(const entry of data){
        const rank=score(entry,view.q,view.compare);
        if(rank>=0)list.push({entry,rank});
      }
      const grouped=comparisonMode;
      const langRank=new Map(catalog.map((l,i)=>[l.id,i]));
      list.sort((a,b)=>(grouped?langRank.get(a.entry.lang.id)-langRank.get(b.entry.lang.id):a.rank-b.rank)
        || alphabet.compare(a.entry.head,b.entry.head) || langRank.get(a.entry.lang.id)-langRank.get(b.entry.lang.id));
      const n=new Set(list.map(item=>item.entry.lang.id)).size;
      status.textContent=list.length?fmt.format(list.length)+'件・'+n+'言語':'0件';
      if(!list.length){
        message(grouped?'この語義と一致する見出しはありません。別の日本語で比べるか、比較のチェックを外して部分一致で検索できます。'
          :'一致する見出しはありません。別の語で検索するか、言語の範囲を広げてください。');
      }else showMore();
    }catch{
      if(current!==searched)return;
      status.textContent='辞書を読み込めませんでした。';
      const retry=node('button','もう一度読み込む');
      retry.type='button';
      retry.addEventListener('click',()=>run(true));
      results.append(retry);
    }finally{if(current===searched)results.setAttribute('aria-busy','false');}
  }
  function replaceAndSearch(){
    clearTimeout(timer);
    history.replaceState(null,'',urlFor(state()));
    updateCoinage();
    run();
  }
  async function init(){
    try{
      catalog=await json('catalog.json');
      if(!Array.isArray(catalog)||!catalog.length)throw Error('Empty catalog');
      for(const l of catalog){
        const option=node('option',l.name+' · '+fmt.format(l.count)+'件');
        option.value=l.id;
        langSelect.append(option);
      }
      byId('dict-total').textContent=catalog.length+'言語 ／ '+fmt.format(catalog.reduce((sum,l)=>sum+l.count,0))+'件';
      form.addEventListener('submit',event=>{
        event.preventDefault();
        replaceAndSearch();
      });
      query.addEventListener('input',event=>{
        updateCoinage();
        if(event.isComposing)return;
        clearTimeout(timer);
        timer=setTimeout(replaceAndSearch,280);
      });
      query.addEventListener('compositionstart',()=>clearTimeout(timer));
      query.addEventListener('compositionend',()=>{clearTimeout(timer);timer=setTimeout(replaceAndSearch,100);});
      langSelect.addEventListener('change',replaceAndSearch);
      compare.addEventListener('change',replaceAndSearch);
      more.addEventListener('click',showMore);
      coinage?.addEventListener('click',updateCoinage);
      addEventListener('popstate',()=>{clearTimeout(timer);fromUrl();run();});
      fromUrl();
      run();
    }catch{
      status.textContent='辞書の一覧を読み込めませんでした。ページを再読み込みしてください。';
    }
  }
  init();
})();
