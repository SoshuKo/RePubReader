"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),R=require("../js/station-scene.js"),N=require("../js/rail-network.js");
const cases=[["20","タネイ・トライポート","幹線","M1-0","タネイ・トライポート","地下鉄1号線"],["05","イラー中央","幹線","M1-1","ナラター","地下鉄1号線"],["27","アーケイ中央","幹線","M2-0","マラゼイ","地下鉄2号線"]];
for(const [id,name,line,other,otherName,otherLine] of cases){const a=R.stationLabel(id,N.lines),b=R.stationLabel(other,N.lines);assert.deepEqual(a.own,{code:id,name,line});assert.deepEqual(a.other,{code:other,name:otherName,line:otherLine});assert.deepEqual(b.own,a.other);assert.deepEqual(b.other,a.own)}
assert.equal(R.stationLabel("22",N.lines),null);assert.equal(R.stationLabel("M2-1",N.lines),null);
const source=fs.readFileSync(path.join(__dirname,"../js/transport.js"),"utf8"),part=source.slice(source.indexOf("function stationInfo()"),source.indexOf("function showTrain(")),els={details:{innerHTML:""},stationRoute:{},from:{}},trains=[];
const renderStation=new Function("selectedStation","StationScene","lines","trains","visible","actualTrain","minute","$","fmt","title","terminal","metro1View","metroView",part+";stationInfo()");
for(const [id,name,line,other,otherName,otherLine] of cases){
 for(const [code,n,l,on,ol] of [[id,name,line,otherName,otherLine],[other,otherName,otherLine,name,line]]){
  renderStation({code,name:n},R,N.lines,trains,()=>true,x=>x,0,k=>els[k],String,String,String,null,null);
  assert(els.details.innerHTML.includes("<strong>"+n+"（"+l+"）</strong>"));
  assert(els.details.innerHTML.includes("乗換："+ol+" "+on+"駅"));
 }
}
console.log({pairs:3,identities:6,stationDetails:6,unrelated:2});
