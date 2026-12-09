(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = window.READER_PAGE;
  const catalog = window.READER_CATALOG;
  const book = catalog.find(b => b.id === page.book);
  const episode = book?.episodes.find(e => e.id === page.episode);
  const routing = window.ReaderRouting;
  const gate = $('#spoiler-gate');
  const canRead = () => !gate || gate.open;
  const defaults = {direction:'horizontal',font:'mincho',size:18,leading:2,width:'standard',theme:'light',remember:true};
  const keys = {settings:'repub-reader-settings-v2',progress:'repub-reader-progress-v2',bookmarks:'repub-reader-bookmarks-v2',route:'repub-reader-route-v1'};
  let noticeTimer, saveTimer, restoring = false, storageWarning = false;
  function announce(message) { const el=$('#notice');el.textContent=message;el.classList.add('visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('visible'),3600); }
  function load(key) { try { const value=JSON.parse(localStorage.getItem(key)||'{}');return value && typeof value==='object' && !Array.isArray(value) ? value : {}; } catch { return {}; } }
  function save(key,value) { try { localStorage.setItem(key,JSON.stringify(value));return true; } catch { if(!storageWarning){announce('このブラウザでは保存できません。読書はそのまま続けられます。');storageWarning=true;}return false; } }
  let settings={...defaults,...load(keys.settings)};
  for(const [key,allowed] of Object.entries({direction:['horizontal','vertical'],font:['mincho','gothic'],width:['narrow','standard','wide'],theme:['light','paper','gray','dark']})) if(!allowed.includes(settings[key]))settings[key]=defaults[key];
  settings.size=Number.isFinite(+settings.size)?Math.min(32,Math.max(14,+settings.size)):18;
  settings.leading=Number.isFinite(+settings.leading)?Math.min(2.8,Math.max(1.4,+settings.leading)):2;
  settings.remember=settings.remember!==false;
  let progress=load(keys.progress), bookmarks=load(keys.bookmarks);
  if('serviceWorker' in navigator){navigator.serviceWorker.register(page.root+'sw.js').catch(()=>{});}
  const offlineButton=$('#offline-download');
  if(offlineButton&&book&&'serviceWorker' in navigator){
    const episodeUrls=book.episodes.map(e=>new URL(e.path,'https://soshuko.github.io/RePubReader/').href);
    const askSW=(type,urls)=>new Promise(resolve=>{
      navigator.serviceWorker.ready.then(reg=>{
        const channel=new MessageChannel();
        channel.port1.onmessage=e=>{if(e.data.type==='PROGRESS')offlineButton.textContent='ダウンロード中 '+e.data.done+'/'+e.data.total;else resolve(e.data);};
        reg.active?.postMessage({type,urls},{ports:[channel.port2]});
        if(!reg.active)resolve(null);
      }).catch(()=>resolve(null));
    });
    const refreshOffline=async()=>{
      const result=await askSW('CHECK_URLS',episodeUrls);
      if(!result){offlineButton.hidden=true;return;}
      offlineButton.hidden=false;
      offlineButton.dataset.state=result.cached===result.total?'cached':'none';
      offlineButton.textContent=result.cached===result.total?'オフライン保存済み（削除）':'オフライン用にダウンロード（全'+result.total+'話）';
    };
    offlineButton.addEventListener('click',async()=>{
      if(offlineButton.dataset.state==='cached'){
        await askSW('DELETE_URLS',episodeUrls);announce('オフライン保存を削除しました。');
      }else{
        offlineButton.disabled=true;
        const result=await askSW('CACHE_URLS',episodeUrls);
        offlineButton.disabled=false;
        announce(result&&result.failed===0?'全話をオフライン保存しました。':result?'一部の話を保存できませんでした。':'保存できませんでした。');
      }
      refreshOffline();
    });
    refreshOffline();
  }
  const accessCount=$('#access-count');
  if(accessCount){
    const countedKey='repub-access-counted-v1';
    const nowD=new Date(), today=nowD.getFullYear()+'-'+String(nowD.getMonth()+1).padStart(2,'0')+'-'+String(nowD.getDate()).padStart(2,'0');
    let counted=false; try{counted=localStorage.getItem(countedKey)===today;}catch{}
    fetch('https://abacus.jasoncameron.dev/'+(counted?'get':'hit')+'/repubs-access-v1/visits').then(r=>r.ok?r.json():Promise.reject()).then(j=>{accessCount.textContent=(j.value||0).toLocaleString('ja-JP');if(!counted){try{localStorage.setItem(countedKey,today);}catch{}}}).catch(()=>{});
  }
  const requestedRoute=new URLSearchParams(location.search).get('route');
  let route=['main','all'].includes(requestedRoute)?requestedRoute:load(keys.route).value;
  if(!['main','all'].includes(route))route='main';
  if(requestedRoute===route)save(keys.route,{value:route});
  const viewport=$('#reader-viewport'), content=$('#reader-content');
  const paragraphs=content?$$('.paragraph',content):[];
  const originalText=paragraphs.map(p=>p.textContent);

  function currentPoint() {
    if(!content||!canRead())return {paragraph:0,ratio:0};
    let selected=0, best=Infinity;
    const vertical=settings.direction==='vertical';
    const edge=vertical?viewport.getBoundingClientRect().right-24:Math.min(innerHeight*.35,125);
    for(let i=0;i<paragraphs.length;i++){
      const rect=paragraphs[i].getBoundingClientRect();
      if(vertical ? rect.right>=edge&&rect.left<edge : rect.top<=edge&&rect.bottom>edge){selected=i;break;}
      const dist=vertical?Math.abs(rect.right-edge):Math.abs(rect.top-edge);
      if(dist<best){best=dist;selected=i;}
    }
    const max=vertical?viewport.scrollWidth-viewport.clientWidth:Math.max(0,content.getBoundingClientRect().height-innerHeight+140);
    const offset=vertical?Math.abs(viewport.scrollLeft):Math.max(0,125-content.getBoundingClientRect().top);
    return {paragraph:selected,ratio:max>0?Math.min(1,offset/max):0};
  }
  function persistPosition() {
    if(!episode||!canRead()||restoring||!settings.remember)return;
    const point=currentPoint();progress[episode.id]={...progress[episode.id],...point,updated:Date.now()};save(keys.progress,progress);
  }
  function restore(point,focus=false) {
    if(!content||!canRead())return;
    const n=Math.max(0,Math.min(paragraphs.length-1,Number(point?.paragraph)||0));
    const target=paragraphs[n]; if(!target)return;
    restoring=true;
    if(settings.direction==='vertical'){
      viewport.scrollLeft=0;
      const targetRect=target.getBoundingClientRect(), parentRect=viewport.getBoundingClientRect();
      viewport.scrollLeft=targetRect.right-(parentRect.right-parseFloat(getComputedStyle(viewport).paddingRight));
      if(focus)viewport.scrollIntoView({block:'start'});
    }else{
      const y=target.getBoundingClientRect().top+scrollY-105;
      scrollTo({top:Math.max(0,y),behavior:'instant'});
    }
    requestAnimationFrame(()=>{restoring=false;updateProgress();});
  }
  function updateProgress() {
    if(!episode||!canRead())return;
    const point=currentPoint();$('#reading-progress-bar').style.width=`${point.ratio*100}%`;
    const vertical=settings.direction==='vertical';
    const max=vertical?viewport.scrollWidth-viewport.clientWidth:Math.max(0,content.scrollHeight-innerHeight+140);
    const step=vertical?viewport.clientWidth*.85:innerHeight*.8;
    const total=Math.max(1,Math.ceil(max/step)+1);
    const number=Math.min(total,Math.round(point.ratio*(total-1))+1);
    $('#page-position').textContent=`${number} / ${total}`;
    $('#page-back').disabled=point.ratio<.001;
    $('#page-next').disabled=max<=0||point.ratio>.999;
  }
  function applySettings() {
    document.documentElement.dataset.theme=settings.theme;
    document.body.classList.toggle('vertical',settings.direction==='vertical'&&!!episode);
    const style=document.documentElement.style;
    style.setProperty('--font-size',`${settings.size}px`);
    style.setProperty('--leading',settings.leading);
    style.setProperty('--text-width',{narrow:'30em',standard:'38em',wide:'48em'}[settings.width]);
    style.setProperty('--reading-font',settings.font==='mincho'?'"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif':'"Hiragino Kaku Gothic ProN","Yu Gothic",Meiryo,sans-serif');
    const form=$('#settings-form');
    for(const [key,value] of Object.entries(settings)) {
      const field=form.elements.namedItem(key);if(!field)continue;
      if(key==='remember')field.checked=value;else field.value=String(value);
    }
    $('#size-value').textContent=`${settings.size}px`;$('#leading-value').textContent=settings.leading.toFixed(1);
    $('.giscus-frame')?.contentWindow?.postMessage({giscus:{setConfig:{theme:settings.theme==='dark'?'dark':'light'}}},'https://giscus.app');
    requestAnimationFrame(updateProgress);
  }
  applySettings();
  let settingsPoint;
  function openDialog(id) {
    const dialog=document.getElementById(id);
    if(id==='settings-dialog'&&episode)settingsPoint=currentPoint();
    if(id==='bookmarks-dialog')renderBookmarks();
    if(id==='toc-dialog')renderToc();
    if(!dialog.open)dialog.showModal();
    if(id==='search-dialog')$('#search-input').focus();
  }
  $$('[data-open]').forEach(b=>b.addEventListener('click',event=>{event.preventDefault();openDialog(b.dataset.open);}));
  $$('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
  $('#settings-dialog').addEventListener('close',()=>{if(episode&&settingsPoint)restore(settingsPoint);settingsPoint=null;});
  $('#settings-form').addEventListener('input',e=>{
    const {name,value,checked}=e.target;if(!(name in defaults))return;
    settings[name]=name==='remember'?checked:['size','leading'].includes(name)?Number(value):value;
    applySettings();save(keys.settings,settings);renderCatalogProgress();
  });
  $('#settings-form').addEventListener('submit',e=>e.preventDefault());
  $('#reset-settings').addEventListener('click',()=>{settings={...defaults};applySettings();save(keys.settings,settings);announce('表示設定を戻しました。');});
  $('#clear-history').addEventListener('click',()=>{
    if(!confirm('全作品の読書位置と既読を削除します。しおりは残ります。'))return;
    progress={};save(keys.progress,progress);renderCatalogProgress();refreshButtons();refreshNavigation();announce('読書位置と既読を削除しました。');
  });
  $('#export-data')?.addEventListener('click',()=>{
    const data={};for(const key of Object.values(keys)){const raw=localStorage.getItem(key);if(raw!=null){try{data[key]=JSON.parse(raw);}catch{}}}
    const url=URL.createObjectURL(new Blob([JSON.stringify({app:'repub-reader',version:1,exported:new Date().toISOString(),data},null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='repubs-records.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
    announce('記録をファイルに書き出しました。');
  });
  const importFile=$('#import-file');
  $('#import-data')?.addEventListener('click',()=>importFile?.click());
  importFile?.addEventListener('change',()=>{
    const file=importFile.files?.[0];if(!file)return;
    file.text().then(text=>{
      const parsed=JSON.parse(text);const data=parsed?.data;
      if(!data||typeof data!=='object')throw new Error('invalid');
      let applied=0;for(const key of Object.values(keys)){if(data[key]&&typeof data[key]==='object'){localStorage.setItem(key,JSON.stringify(data[key]));applied++;}}
      if(!applied)throw new Error('empty');
      announce('記録を読み込みました。再読み込みします。');setTimeout(()=>location.reload(),800);
    }).catch(()=>announce('記録ファイルを読み込めませんでした。書き出したファイルを選んでください。'));
    importFile.value='';
  });
  function renderCatalogProgress(){
    $$('[data-continue]').forEach(a=>{const b=catalog.find(b=>b.id===a.dataset.continue);const last=settings.remember&&b?.episodes.filter(e=>progress[e.id]?.updated).sort((a,b)=>progress[b.id].updated-progress[a.id].updated)[0];a.hidden=!last;if(last){a.href=routeHref(last.path)+'#p'+(progress[last.id].paragraph||0);a.textContent=`続きから読む${b.spoiler?'':' · '+last.title}`;}});
    $$('[data-progress]').forEach(el=>{const b=catalog.find(b=>b.id===el.dataset.progress);const ratio=b.episodes.reduce((sum,e)=>sum+(progress[e.id]?.done?1:Math.max(0,Math.min(1,+progress[e.id]?.ratio||0))),0)/b.episodes.length;el.replaceChildren();if(ratio>0){const bar=document.createElement('span');bar.style.width=`${ratio*100}%`;el.append(bar);el.setAttribute('role','progressbar');el.setAttribute('aria-label',b.title+'の読書進捗');el.setAttribute('aria-valuenow',Math.round(ratio*100));el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');}});
    $$('[data-read]').forEach(el=>el.textContent=progress[el.dataset.read]?.done?'・既読':'');
  }
  function renderToc(){
    const list=$('#toc-list');list.replaceChildren();if(!book)return;
    const ol=document.createElement('ol');ol.className='episode-list';let group;
    routing.ordered(book).forEach(e=>{
      if(book.id==='sheriff'&&e.group!==group){group=e.group;const li=document.createElement('li');li.className='toc-group';li.textContent=group;ol.append(li);}
      const li=document.createElement('li'),a=document.createElement('a');a.href=routeHref(e.path);a.textContent=e.title+(progress[e.id]?.done?' · 既読':'');if(e.id===episode?.id)a.setAttribute('aria-current','page');li.append(a);ol.append(li);
    });list.append(ol);
  }
  function renderBookmarks(){
    const list=$('#bookmarks-list');list.replaceChildren();
    const entries=Object.entries(bookmarks).filter(([id])=>catalog.some(b=>b.episodes.some(e=>e.id===id))).sort((a,b)=>(b[1].updated||0)-(a[1].updated||0));
    if(!entries.length){const p=document.createElement('p');p.className='muted';p.textContent='しおりはまだありません。小説の「しおりをはさむ」から保存できます。';list.append(p);}
    entries.forEach(([id,mark])=>{
      const b=catalog.find(b=>b.episodes.some(e=>e.id===id)),e=b.episodes.find(e=>e.id===id);
      const item=document.createElement('div');item.className='bookmark-item';
      const a=document.createElement('a');a.href=routeHref(e.path)+'#p'+(mark.paragraph||0);a.textContent=b.title+' · '+(b.spoiler?'しおりの位置を開く':e.title);
      if(e.id===episode?.id)a.addEventListener('click',ev=>{ev.preventDefault();$('#bookmarks-dialog').close();restore(mark,true);});
      const p=document.createElement('p');p.textContent=b.spoiler?'本文の引用は表示しません。':mark.excerpt||'';
      const remove=document.createElement('button');remove.textContent='しおりを外す';remove.addEventListener('click',()=>{delete bookmarks[id];save(keys.bookmarks,bookmarks);renderBookmarks();refreshButtons();});
      item.append(a,p,remove);list.append(item);
    });
  }
  function refreshButtons(){
    if(!episode)return;const marked=!!bookmarks[episode.id],done=!!progress[episode.id]?.done;
    $('#bookmark-toggle').setAttribute('aria-pressed',String(marked));$('#bookmark-toggle').textContent=marked?'しおりを外す':'しおりをはさむ';
    $('#mark-read').setAttribute('aria-pressed',String(done));$('#mark-read').textContent=done?'既読を解除':'既読にする';
  }
  function routeHref(path) { const query=new URLSearchParams({route});if(page.version)query.set('v',page.version);return page.root+path+'?'+query; }
  function replaceNav(selector,target,label) {
    $$(selector).forEach(old=>{
      const el=document.createElement(target?'a':'span');
      [...old.attributes].forEach(a=>{if(a.name.startsWith('data-'))el.setAttribute(a.name,a.value);});
      el.textContent=label;
      if(target)el.href=routeHref(target.path);else el.className='disabled';
      old.replaceWith(el);
    });
  }
  function refreshNavigation() {
    $$('[data-reading-route]').forEach(s=>s.value=route);
    $$('[data-roadmap]').forEach(s=>s.hidden=s.dataset.roadmap!==route);
    $$('[data-start]').forEach(a=>{
      const targetBook=catalog.find(b=>b.id===a.dataset.start),first=routing.start(targetBook,catalog,progress);
      if(first){a.href=routeHref(first.path);a.textContent='最初から読む';}
    });
    $$('[data-complete-work]').forEach(b=>{
      const done=routing.complete(catalog.find(w=>w.id===b.dataset.completeWork),progress);
      b.setAttribute('aria-pressed',String(done));b.textContent=done?'作品の読了を解除':'作品を読了にする';
    });
    $$('[data-work-done]').forEach(el=>el.textContent=routing.complete(catalog.find(b=>b.id===el.dataset.workDone),progress)?'読了済み':'');
    if(book){
      const neighbors=routing.works(book,catalog,route);
      replaceNav('[data-work-prev]',neighbors.prev,neighbors.prev?'前の推奨作品 · '+neighbors.prev.title:'');
      replaceNav('[data-work-next]',neighbors.next,neighbors.next?'次の推奨作品 · '+neighbors.next.title:'');
    }
    if(episode){
      const n=routing.episodes(book,episode,catalog,progress,route);
      replaceNav('[data-episode-prev]',n.prev,n.prev?'前の話 · '+n.prev.title:'最初の話');
      replaceNav('[data-episode-next]',n.next,n.next?(n.nextWork?.id===book.id?'次の話 · ':'次の推奨作品 · '+n.nextWork.title+' ')+n.next.title:'このルートの最後の話');
      const note=$('[data-ep2-note]');
      if(note){
        note.replaceChildren(document.createTextNode(progress['karabatan/ep0']?.done?'EP0は既読です。次はEP3へ進めます。':'次はEP0をおすすめします。すでに読んだ方は、'));
        if(!progress['karabatan/ep0']?.done){
          const skip=document.createElement('button');skip.textContent='EP0を既読にしてEP3へ';
          skip.addEventListener('click',()=>{progress['karabatan/ep0']={...progress['karabatan/ep0'],done:true};save(keys.progress,progress);location.href=routeHref('novels/karabatan/ep3.html');});note.append(skip);
        }
      }
      $('#finish-next').textContent=n.next?'読み終えて次へ':'読み終える';
    }
    // Keep the selected route even when browser storage is unavailable.
    $$('a[href]').forEach(a=>{
      const url=new URL(a.getAttribute('href'),location.href);
      if(url.origin===location.origin&&/\/(novels\/.*\.html|reading-order\.html|reader\.html)$/.test(url.pathname)){
        url.searchParams.set('route',route);if(page.version)url.searchParams.set('v',page.version);a.href=url.href;
      }
    });
  }
  $$('[data-reading-route]').forEach(s=>s.addEventListener('change',()=>{
    route=s.value;save(keys.route,{value:route});refreshNavigation();
  }));
  $$('[data-complete-work]').forEach(button=>button.addEventListener('click',()=>{
    const b=catalog.find(w=>w.id===button.dataset.completeWork),done=!routing.complete(b,progress);
    b.episodes.forEach(e=>{progress[e.id]={...progress[e.id],done};});
    save(keys.progress,progress);renderCatalogProgress();refreshNavigation();
    announce(done?'作品を読了にしました。':'作品の読了を解除しました。');
  }));
  renderCatalogProgress();refreshButtons();refreshNavigation();
  if(gate?.dataset.prologue==='true'&&routing.complete(catalog.find(b=>b.id==='karabatan'),progress))gate.open=true;
  gate?.addEventListener('toggle',()=>{
    document.body.classList.toggle('gate-accepted',gate.open);
    if(gate.open)$('#main').scrollIntoView({block:'start'});
  });
  window.addEventListener('storage',e=>{
    if(e.key===keys.progress){progress=load(keys.progress);renderCatalogProgress();refreshButtons();refreshNavigation();}
    if(e.key===keys.bookmarks){bookmarks=load(keys.bookmarks);refreshButtons();}
  });
  if(episode){
    $('#chapter-select').addEventListener('change',e=>{
      persistPosition();const url=new URL(e.target.value,location.href);
      url.searchParams.set('route',route);if(page.version)url.searchParams.set('v',page.version);
      location.href=url.href;
    });
    $('#bookmark-toggle').addEventListener('click',()=>{
      if(bookmarks[episode.id]){delete bookmarks[episode.id];announce('しおりを外しました。');}
      else {const point=currentPoint();bookmarks[episode.id]={...point,updated:Date.now(),excerpt:originalText[point.paragraph]?.slice(0,70)};announce('この位置にしおりをはさみました。');}
      save(keys.bookmarks,bookmarks);refreshButtons();
    });
    $('#mark-read').addEventListener('click',()=>{progress[episode.id]={...progress[episode.id],...currentPoint(),updated:Date.now(),done:!progress[episode.id]?.done};save(keys.progress,progress);refreshButtons();refreshNavigation();});
    $('#finish-next').addEventListener('click',()=>{
      progress[episode.id]={...progress[episode.id],...currentPoint(),updated:Date.now(),done:true};
      save(keys.progress,progress);
      const next=routing.episodes(book,episode,catalog,progress,route).next;
      location.href=routeHref(next?.path||book.path);
    });
    $('#to-start').addEventListener('click',()=>{restore({paragraph:0},true);requestAnimationFrame(persistPosition);});
    function turnPage(direction){
      if(settings.direction==='vertical')viewport.scrollBy({left:-direction*viewport.clientWidth*.85,behavior:'smooth'});
      else window.scrollBy({top:direction*innerHeight*.8,behavior:'smooth'});
    }
    $('#page-back').addEventListener('click',()=>turnPage(-1));$('#page-next').addEventListener('click',()=>turnPage(1));
    document.addEventListener('keydown',e=>{if(!canRead()||$('dialog[open]')||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(settings.direction==='vertical'&&['ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key)){e.preventDefault();turnPage(['ArrowLeft','PageDown'].includes(e.key)?1:-1);}});
    function onScroll(){updateProgress();clearTimeout(saveTimer);saveTimer=setTimeout(persistPosition,180);}
    window.addEventListener('scroll',onScroll,{passive:true});viewport.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('pagehide',persistPosition);document.addEventListener('visibilitychange',()=>{if(document.hidden)persistPosition();});
    window.addEventListener('resize',()=>requestAnimationFrame(updateProgress));
    $('#share-episode').addEventListener('click',async()=>{
      const url=new URL(episode.path,'https://soshuko.github.io/RePubReader/').href;
      const firstSentence=book.synopsis?book.synopsis.split('。')[0]+'。':'';
      const text='『'+book.title+'』'+episode.title+(firstSentence?'\n'+firstSentence:'')+'\n#RePubS #小説';
      const data={title:book.title+' '+episode.title,text,url};
      try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(text+'\n'+url);announce('共有文とリンクをコピーしました。');}}catch(error){if(error.name!=='AbortError')prompt('この話の共有文',text+'\n'+url);}
    });
    $('#search-form').addEventListener('submit',e=>{
      e.preventDefault();const term=$('#search-input').value.trim();if(!term)return;
      const results=$('#search-results');results.replaceChildren();let count=0;
      paragraphs.forEach((p,i)=>{
        const text=originalText[i];p.textContent=text;let at=text.indexOf(term);if(at<0)return;
        const first=at;count++;p.replaceChildren();let offset=0;
        while(at>=0){p.append(document.createTextNode(text.slice(offset,at)));const mark=document.createElement('mark');mark.textContent=term;p.append(mark);offset=at+term.length;at=text.indexOf(term,offset);}p.append(document.createTextNode(text.slice(offset)));
        const li=document.createElement('li'),button=document.createElement('button');button.textContent=(first>18?'…':'')+text.slice(Math.max(0,first-18),first+term.length+45);button.addEventListener('click',()=>{$('#search-dialog').close();restore({paragraph:i},true);});li.append(button);results.append(li);
      });$('#search-status').textContent=count?`${count}か所の段落が見つかりました。`:'見つかりませんでした。';
    });
    const ttsButton=$('#tts-toggle');
    if(ttsButton){
      if('speechSynthesis' in window){
        let speaking=false;
        const stopTts=()=>{speechSynthesis.cancel();speaking=false;ttsButton.textContent='読み上げ';ttsButton.setAttribute('aria-pressed','false');};
        ttsButton.addEventListener('click',()=>{
          if(speaking){stopTts();return;}
          if(!canRead()){announce('本文を開いてから読み上げできます。');return;}
          const chunks=originalText.filter(t=>t.trim());
          if(!chunks.length)return;
          speechSynthesis.cancel();speaking=true;ttsButton.textContent='読み上げを止める';ttsButton.setAttribute('aria-pressed','true');
          chunks.forEach((text,i)=>{const u=new SpeechSynthesisUtterance(text);u.lang='ja-JP';if(i===chunks.length-1)u.onend=stopTts;speechSynthesis.speak(u);});
        });
        window.addEventListener('pagehide',()=>speechSynthesis.cancel());
      }else{ttsButton.disabled=true;ttsButton.textContent='読み上げ非対応';}
    }
    const clapButton=$('#clap-button'), clapCount=$('#clap-count');
    if(clapButton&&clapCount){
      const clapKey='repub-reader-claps-v1';
      const clapApi='https://abacus.jasoncameron.dev';
      const counterKey='repubs-claps-v1/'+episode.id.split('/').join('-');
      const today=new Date().toISOString().slice(0,10);
      let myClaps=(()=>{try{const all=JSON.parse(localStorage.getItem(clapKey)||'{}');return all[episode.id]?.date===today?all[episode.id].count||0:0;}catch{return 0;}})();
      const renderClaps=total=>{clapCount.textContent=(typeof total==='number'?total+'回拍手されています':'拍手は下のボタンから')+(myClaps?' · 今日あなたの拍手 '+myClaps+'回':'');clapButton.disabled=myClaps>=10;clapButton.textContent=myClaps>=10?'今日の拍手は上限です':'拍手する';};
      renderClaps();
      fetch(clapApi+'/get/'+counterKey).then(r=>r.ok?r.json():Promise.reject()).then(j=>renderClaps(j.value||0)).catch(()=>{});
      clapButton.addEventListener('click',()=>{
        if(myClaps>=10)return;
        clapButton.disabled=true;
        fetch(clapApi+'/hit/'+counterKey).then(r=>r.ok?r.json():Promise.reject()).then(j=>{
          myClaps++;
          try{const all=JSON.parse(localStorage.getItem(clapKey)||'{}');all[episode.id]={date:today,count:myClaps};localStorage.setItem(clapKey,JSON.stringify(all));}catch{}
          renderClaps(j.value);announce('拍手しました。ありがとうございます。');
        }).catch(()=>{clapButton.disabled=false;announce('拍手を記録できませんでした。時間をおいてお試しください。');});
      });
    }
    function commentLoader(button, status, mount) {
      if(!button)return;
      if(!status){
        status=document.createElement('p');
        status.className='comment-status muted small';
        status.setAttribute('role','status');
        button.after(status);
      }
      const originalLabel=button.textContent;
      let attempt=0, slowTimer, timeout, loading=false;
      const clear=()=>{clearTimeout(slowTimer);clearTimeout(timeout);};
      button.addEventListener('click',()=>{
        if(loading)return;
        const current=++attempt;
        let rejected=false;
        const ifCurrent=fn=>()=>{if(current===attempt)fn();};
        const start=()=>{
          clear();
          loading=true;
          button.disabled=true;
          button.textContent=originalLabel;
          status.textContent='コメント欄を読み込んでいます…';
          slowTimer=setTimeout(()=>{status.textContent='コメント欄の接続に時間がかかっています…';},8000);
          timeout=setTimeout(()=>fail(false),45000);
        };
        const fail=(terminal=true)=>{
          if(current!==attempt)return;
          if(terminal)rejected=true;
          clear();
          loading=false;
          button.hidden=false;
          button.disabled=false;
          button.textContent='コメント欄を再読み込み';
          status.textContent=navigator.onLine
            ?'コメント欄を開けませんでした。必要に応じて、このサイトのコンテンツブロッカーの設定を確認してから再試行してください。'
            :'オフラインではコメント欄を開けません。接続してから再試行してください。';
        };
        const ready=ifCurrent(()=>{
          if(rejected)return;
          clear();
          loading=false;
          button.disabled=false;
          button.hidden=true;
          status.textContent='';
        });
        start();
        if(!navigator.onLine){fail();return;}
        try{mount({ready,fail});}catch{fail();}
      });
    }
    const disqusButton=$('#load-anon-comments');
    let disqusScript;
    commentLoader(disqusButton,$('#disqus-status'),({ready,fail})=>{
      const shortname=disqusButton.dataset.disqusShortname;
      const config=function(){
        this.page.url=new URL(episode.path,'https://soshuko.github.io/RePubReader/').href;
        this.page.identifier='reader-v2/'+episode.id;
        this.page.title=book.title+' '+episode.title;
        this.callbacks.onReady.push(ready);
      };
      if(window.DISQUS?.reset){
        window.DISQUS.reset({reload:true,config});
        return;
      }
      window.disqus_config=config;
      disqusScript?.remove();
      const script=disqusScript=document.createElement('script');
      script.async=true;
      script.src='https://'+shortname+'.disqus.com/embed.js';
      script.onerror=()=>{script.remove();fail();};
      $('#disqus_thread').after(script);
    });
    let giscusAttempt;
    const giscusThread=$('#comments-thread');
    if(giscusThread)window.addEventListener('message',event=>{
      const frame=giscusThread.querySelector('.giscus-frame');
      if(event.origin!=='https://giscus.app'||!frame||event.source!==frame.contentWindow)return;
      const message=event.data?.giscus;
      if(typeof message?.error==='string' && !/discussion not found|bad credentials|invalid state value|state has expired/i.test(message.error)){
        giscusAttempt?.fail();
      }else if(Number(message?.resizeHeight)>0){
        giscusAttempt?.ready();
      }
    });
    commentLoader($('#load-comments'),$('#giscus-status'),attempt=>{
      giscusAttempt=attempt;
      const frame=giscusThread.querySelector('.giscus-frame');
      if(frame){
        frame.src=frame.src;
        return;
      }
      giscusThread.replaceChildren();
      const script=document.createElement('script');
      script.src='https://giscus.app/client.js';
      script.async=true;
      script.crossOrigin='anonymous';
      const attrs={repo:'SoshuKo/RePubReader','repo-id':'R_kgDORr7bUw',category:'Announcements','category-id':'DIC_kwDORr7bU84C5BUP',mapping:'specific',term:'reader-v2/'+episode.id,strict:'1','reactions-enabled':'1','input-position':'bottom',theme:settings.theme==='dark'?'dark':'light',lang:'ja'};
      Object.entries(attrs).forEach(([k,v])=>script.setAttribute('data-'+k,v));
      script.onerror=()=>{script.remove();attempt.fail();};
      giscusThread.append(script);
    });
    function resumeReading(){
      if(!canRead())return;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const hash=location.hash.match(/^#p(\d+)$/);const saved=progress[episode.id];
      if(hash)restore({paragraph:+hash[1]},true);
      else if(settings.remember&&saved&&saved.paragraph>0){restore(saved,true);announce('前回の読書位置を開きました。');}
      updateProgress();
    }));}
    resumeReading();
    gate?.addEventListener('toggle',()=>{if(gate.open)resumeReading();});
    window.addEventListener('hashchange',()=>{const hash=location.hash.match(/^#p(\d+)$/);if(hash)restore({paragraph:+hash[1]},true);});
  }
  $('[data-refresh]')?.addEventListener('click',event=>{
    // A unique request URL bypasses previously cached page URLs. Keep reading
    // state, route, and fragment; never erase bookmarks or other site data.
    event.preventDefault();persistPosition();
    const url=new URL(location.href);
    if(page.version)url.searchParams.set('v',page.version);
    url.searchParams.set('_refresh',Date.now().toString(36));
    location.replace(url.href);
  });
  $$('[data-enhance]').forEach(el=>el.hidden=false);
  const gif=$('#century'),toggle=$('#animation-toggle');
  if(gif){
    const source=gif.src;let stopped=false,still;
    function stop(){try{const canvas=document.createElement('canvas');canvas.width=gif.naturalWidth;canvas.height=gif.naturalHeight;canvas.getContext('2d').drawImage(gif,0,0);still=canvas.toDataURL('image/png');gif.src=still;stopped=true;toggle.textContent='GIFを再生';toggle.setAttribute('aria-pressed','true');}catch{announce('アニメーションを停止できませんでした。');}}
    toggle.addEventListener('click',()=>{if(stopped){gif.src=source;stopped=false;toggle.textContent='GIFを止める';toggle.setAttribute('aria-pressed','false');}else stop();});
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){if(gif.complete&&gif.naturalWidth)stop();else gif.addEventListener('load',stop,{once:true});}
  }
})();
