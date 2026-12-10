'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const search=require('../languages/dictionary/search.js');
const data=path.join(__dirname,'../languages/dictionary/data');
const read=file=>JSON.parse(fs.readFileSync(path.join(data,file),'utf8'));
const languages=read('catalog.json');
const corpus=languages.flatMap(lang=>lang.files.flatMap(read).map(fields=>search.buildRecord(lang,fields)));

test('public corpus contains complete expected language inventories and only approved fields',()=>{
 assert.equal(languages.length,20);
 assert.equal(corpus.filter(x=>x.lang.id!=='karabar').length,19495);
 const added=new Set(['soran','nurketo','deltai','knyuun','fokoi','riten','torska','durgu','tamak','karabar']);
 assert.equal(languages.filter(lang=>added.has(lang.id)).length,10);
 assert.equal(corpus.filter(record=>!added.has(record.lang.id)).length,8651);
 const counts=Object.fromEntries(languages.map(lang=>[lang.id,0]));
 for(const record of corpus){
  counts[record.lang.id]++;
  assert(record.head.length>0);
  assert(record.gloss.length>0);
  assert(!/台帳|未確定|解釈保留|仮見出し|\.tsv\b|開発メモ|\bTODO\b/u.test([record.head,record.gloss,record.note].join(' ')));
 }
 for(const lang of languages)assert.equal(counts[lang.id],lang.count,lang.name);
 assert.equal(counts.karabar,2330);
 const latestKarabar=corpus.find(x=>x.lang.id==='karabar'&&x.head==='kuēr');
 assert(latestKarabar?.comparable.has('水'));
 assert.equal(latestKarabar.native,'كور');
 assert.equal(counts.aldia,3546);
 assert.equal(counts['south-valaria'],591);
 for(const record of corpus.filter(x=>added.has(x.lang.id)))
  assert(!/ア[・ ]?プリオリ|ア[・ ]?ポステリオリ|a[ -]?priori|a[ -]?posteriori/iu.test([record.head,record.gloss,record.tag,record.section,record.note,record.root,record.formed].join(' ')));
});

test('search finds native alphabets and user-friendly Latin or kana spellings',()=>{
 const needle=corpus.find(x=>x.lang.id==='aldia'&&x.head==='ēwen');
 assert(needle);
 assert.equal(search.score(needle,'ēwen',false),0);
 assert.equal(search.score(needle,'EWEN',false),2);
 const native=corpus.find(x=>x.lang.id==='valaria'&&x.native==='ада');
 assert.equal(search.score(native,'ада',false),0);
 const sample=corpus.find(x=>x.lang.id==='nyaugatil'&&x.head==='caar');
 assert.equal(search.score(sample,'くぁーる',false),2);
 assert.equal(search.fold('ｶﾞ'),search.fold('が'));
 assert.notEqual(search.fold('か'),search.fold('が'));
});

test('same-meaning comparison avoids substring noise across different languages',()=>{
 const hits=corpus.filter(record=>search.score(record,'水',true)>=0);
 const ids=new Set(hits.map(entry=>entry.lang.id));
 assert.equal(ids.size,20);
 for(const old of ['aldia','germania','trini','metia','nigra','nyaugatil','valaria','south-valaria','lefal','lotraz'])assert(ids.has(old));
 assert(hits.every(record=>record.comparable.has('水')));
 assert(corpus.some(record=>search.score(record,'水',false)>=0&&search.score(record,'水',true)<0));
 assert.equal(search.meaningTokens('売る（地域A、B）／売り渡す').join('|'),'売る（地域A、B）|売り渡す');
});

test('links preserve human-friendly, language-filtered searches',()=>{
 const url=search.writeUrl('https://example.test/dictionary/?other=1#top',{q:' 夜の駅 ',lang:'south-valaria',compare:true});
 assert.deepEqual(search.readUrl(url),{q:'夜の駅',lang:'south-valaria',compare:true});
 assert.equal(url.searchParams.get('other'),'1');
 assert.equal(url.hash,'#top');
 assert.equal(search.readUrl(new URL('https://example.test/?lang=../unsafe')).lang,'');
});

test('coinage request prefills the typed meaning and the selected language, if any',()=>{
 const config={formUrl:'https://docs.google.com/forms/d/e/example/viewform',meaningEntry:'entry.123',languageEntry:'entry.456'};
 const url=search.coinageUrl(config,' 終電を逃す & Ça? ','アルディア語');
 assert.equal(url.searchParams.get('entry.123'),'終電を逃す & Ça?');
 assert.equal(url.searchParams.get('entry.456'),'アルディア語');
 assert.equal(search.coinageUrl(config,'','').searchParams.has('entry.123'),false);
 assert.equal(search.coinageUrl(config,'水','').searchParams.has('entry.456'),false);
});
