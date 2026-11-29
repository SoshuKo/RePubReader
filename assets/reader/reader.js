(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const page = window.READER_PAGE;
  const catalog = window.READER_CATALOG;
  const book = catalog.find(b => b.id === page.book);
  const episode = book?.episodes.find(e => e.id === page.episode);
  const defaults = {direction:'horizontal',font:'mincho',size:18,leading:2,width:'standard',theme:'light',remember:true};
  const keys = {settings:'repub-reader-settings-v2',progress:'repub-reader-progress-v2',bookmarks:'repub-reader-bookmarks-v2'};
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
  const viewport=$('#reader-viewport'), content=$('#reader-content');
  const paragraphs=content?$$('.paragraph',content):[];
  const originalText=paragraphs.map(p=>p.textContent);

  function currentPoint() {
    if(!content)return {paragraph:0,ratio:0};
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
    if(!episode||restoring||!settings.remember)return;
    const point=currentPoint();progress[episode.id]={...progress[episode.id],...point,updated:Date.now()};save(keys.progress,progress);
  }
  function restore(point,focus=false) {
    if(!content)return;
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
    if(!episode)return;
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
  $$('[data-open]').forEach(b=>b.addEventListener('click',()=>openDialog(b.dataset.open)));
  $$('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
  $('#settings-dialog').addEventListener('close',()=>{if(episode&&settingsPoint)restore(settingsPoint);settingsPoint=null;});
  $('#settings-form').addEventListener('input',e=>{
    const {name,value,checked}=e.target;if(!(name in defaults))return;
    settings[name]=name==='remember'?checked:['size','leading'].includes(name)?Number(value):value;
    applySettings();save(keys.settings,settings);
  });
  $('#settings-form').addEventListener('submit',e=>e.preventDefault());
  $('#reset-settings').addEventListener('click',()=>{settings={...defaults};applySettings();save(keys.settings,settings);announce('表示設定を戻しました。');});
  $('#clear-history').addEventListener('click',()=>{
    if(!confirm('全作品の読書位置と既読を削除します。しおりは残ります。'))return;
    progress={};save(keys.progress,progress);renderCatalogProgress();refreshButtons();announce('読書位置と既読を削除しました。');
  });
  function renderCatalogProgress(){
    $$('[data-continue]').forEach(a=>{const b=catalog.find(b=>b.id===a.dataset.continue);const last=b?.episodes.filter(e=>progress[e.id]?.updated).sort((a,b)=>progress[b.id].updated-progress[a.id].updated)[0];a.hidden=!last;if(last){a.href=page.root+last.path+'#p'+(progress[last.id].paragraph||0);a.textContent=`続きから読む · ${last.title}`;}});
    $$('[data-progress]').forEach(el=>{const b=catalog.find(b=>b.id===el.dataset.progress);const ratio=b.episodes.reduce((sum,e)=>sum+(progress[e.id]?.done?1:Math.max(0,Math.min(1,+progress[e.id]?.ratio||0))),0)/b.episodes.length;el.replaceChildren();if(ratio>0){const bar=document.createElement('span');bar.style.width=`${ratio*100}%`;el.append(bar);el.setAttribute('role','progressbar');el.setAttribute('aria-label',b.title+'の読書進捗');el.setAttribute('aria-valuenow',Math.round(ratio*100));el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');}});
    $$('[data-read]').forEach(el=>el.textContent=progress[el.dataset.read]?.done?'・既読':'');
  }
  function renderToc(){
    const list=$('#toc-list');list.replaceChildren();if(!book)return;
    const ol=document.createElement('ol');ol.className='episode-list';let group;
    book.episodes.forEach(e=>{
      if(book.id==='sheriff'&&e.group!==group){group=e.group;const li=document.createElement('li');li.className='toc-group';li.textContent=group;ol.append(li);}
      const li=document.createElement('li'),a=document.createElement('a');a.href=page.root+e.path;a.textContent=e.title+(progress[e.id]?.done?' · 既読':'');if(e.id===episode?.id)a.setAttribute('aria-current','page');li.append(a);ol.append(li);
    });list.append(ol);
  }
  function renderBookmarks(){
    const list=$('#bookmarks-list');list.replaceChildren();
    const entries=Object.entries(bookmarks).filter(([id])=>catalog.some(b=>b.episodes.some(e=>e.id===id))).sort((a,b)=>(b[1].updated||0)-(a[1].updated||0));
    if(!entries.length){const p=document.createElement('p');p.className='muted';p.textContent='しおりはまだありません。小説の「しおりをはさむ」から保存できます。';list.append(p);}
    entries.forEach(([id,mark])=>{
      const b=catalog.find(b=>b.episodes.some(e=>e.id===id)),e=b.episodes.find(e=>e.id===id);
      const item=document.createElement('div');item.className='bookmark-item';
      const a=document.createElement('a');a.href=page.root+e.path+'#p'+(mark.paragraph||0);a.textContent=b.title+' · '+e.title;
      if(e.id===episode?.id)a.addEventListener('click',ev=>{ev.preventDefault();$('#bookmarks-dialog').close();restore(mark,true);});
      const p=document.createElement('p');p.textContent=mark.excerpt||'';
      const remove=document.createElement('button');remove.textContent='しおりを外す';remove.addEventListener('click',()=>{delete bookmarks[id];save(keys.bookmarks,bookmarks);renderBookmarks();refreshButtons();});
      item.append(a,p,remove);list.append(item);
    });
  }
  function refreshButtons(){
    if(!episode)return;const marked=!!bookmarks[episode.id],done=!!progress[episode.id]?.done;
    $('#bookmark-toggle').setAttribute('aria-pressed',String(marked));$('#bookmark-toggle').textContent=marked?'しおりを外す':'しおりをはさむ';
    $('#mark-read').setAttribute('aria-pressed',String(done));$('#mark-read').textContent=done?'既読を解除':'既読にする';
  }
  renderCatalogProgress();refreshButtons();
  if(episode){
    $('#chapter-select').addEventListener('change',e=>{persistPosition();location.href=e.target.value;});
    $('#bookmark-toggle').addEventListener('click',()=>{
      if(bookmarks[episode.id]){delete bookmarks[episode.id];announce('しおりを外しました。');}
      else {const point=currentPoint();bookmarks[episode.id]={...point,updated:Date.now(),excerpt:originalText[point.paragraph]?.slice(0,70)};announce('この位置にしおりをはさみました。');}
      save(keys.bookmarks,bookmarks);refreshButtons();
    });
    $('#mark-read').addEventListener('click',()=>{progress[episode.id]={...progress[episode.id],...currentPoint(),updated:Date.now(),done:!progress[episode.id]?.done};save(keys.progress,progress);refreshButtons();});
    $('#to-start').addEventListener('click',()=>{restore({paragraph:0},true);requestAnimationFrame(persistPosition);});
    function turnPage(direction){
      if(settings.direction==='vertical')viewport.scrollBy({left:-direction*viewport.clientWidth*.85,behavior:'smooth'});
      else window.scrollBy({top:direction*innerHeight*.8,behavior:'smooth'});
    }
    $('#page-back').addEventListener('click',()=>turnPage(-1));$('#page-next').addEventListener('click',()=>turnPage(1));
    document.addEventListener('keydown',e=>{if($('dialog[open]')||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(settings.direction==='vertical'&&['ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key)){e.preventDefault();turnPage(['ArrowLeft','PageDown'].includes(e.key)?1:-1);}});
    function onScroll(){updateProgress();clearTimeout(saveTimer);saveTimer=setTimeout(persistPosition,180);}
    window.addEventListener('scroll',onScroll,{passive:true});viewport.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('pagehide',persistPosition);document.addEventListener('visibilitychange',()=>{if(document.hidden)persistPosition();});
    window.addEventListener('resize',()=>requestAnimationFrame(updateProgress));
    $('#share-episode').addEventListener('click',async()=>{
      const data={title:book.title+' '+episode.title,url:new URL(episode.path,'https://soshuko.github.io/RePubReader/').href};
      try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);announce('この話のリンクをコピーしました。');}}catch(error){if(error.name!=='AbortError')prompt('この話のリンク',data.url);}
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
    $('#load-comments').addEventListener('click',e=>{
      e.target.hidden=true;const s=document.createElement('script');s.src='https://giscus.app/client.js';s.async=true;s.crossOrigin='anonymous';
      const attrs={repo:'SoshuKo/RePubReader','repo-id':'R_kgDORr7bUw',category:'Announcements','category-id':'DIC_kwDORr7bU84C5BUP',mapping:'specific',term:'reader-v2/'+episode.id,strict:'1','reactions-enabled':'1','input-position':'bottom',theme:settings.theme==='dark'?'dark':'light',lang:'ja'};
      Object.entries(attrs).forEach(([k,v])=>s.setAttribute('data-'+k,v));s.onerror=()=>{e.target.hidden=false;announce('コメントを読み込めませんでした。時間をおいてお試しください。');};$('#comments-thread').append(s);
    });
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const hash=location.hash.match(/^#p(\d+)$/);const saved=progress[episode.id];
      if(hash)restore({paragraph:+hash[1]},true);
      else if(settings.remember&&saved&&saved.paragraph>0){restore(saved,true);announce('前回の読書位置を開きました。');}
      updateProgress();
    }));
    window.addEventListener('hashchange',()=>{const hash=location.hash.match(/^#p(\d+)$/);if(hash)restore({paragraph:+hash[1]},true);});
  }
  const gif=$('#century'),toggle=$('#animation-toggle');
  if(gif){
    const source=gif.src;let stopped=false,still;
    function stop(){try{const canvas=document.createElement('canvas');canvas.width=gif.naturalWidth;canvas.height=gif.naturalHeight;canvas.getContext('2d').drawImage(gif,0,0);still=canvas.toDataURL('image/png');gif.src=still;stopped=true;toggle.textContent='GIFを再生';toggle.setAttribute('aria-pressed','true');}catch{announce('アニメーションを停止できませんでした。');}}
    toggle.addEventListener('click',()=>{if(stopped){gif.src=source;stopped=false;toggle.textContent='GIFを止める';toggle.setAttribute('aria-pressed','false');}else stop();});
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){if(gif.complete&&gif.naturalWidth)stop();else gif.addEventListener('load',stop,{once:true});}
  }
})();
