
"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const root=path.resolve(__dirname,"..");
const tc=require(path.join(root,"assets/tariff-comparison.js"));
const checker=require(path.join(root,"scripts/check_tariff_rates.js"));
const data=JSON.parse(fs.readFileSync(path.join(root,"data/tariff-rates.json"),"utf8"));
assert.deepEqual(checker.validate(data),[]);
const rs=tc.pickRateSet(data.rateSets,"2027-01-01").rateSet;
const max=rs.tariffs.find(t=>t.id==="octopus-intelligent-go-max");
assert.ok(max);
assert.deepEqual(max.requires,["ev"]);
assert.equal(max.type,"variable");
assert.equal(max.exitFeeGbp,0);
assert.equal(Object.keys(max.regions).length,14);
assert.deepEqual([max.regions._F.cheap,max.regions._F.day,max.regions._F.standing],[6.5,36.85,60.57]);
assert.equal(tc.tariffMatchesFilter(max,{ev:false,solar:true,battery:true,heatpump:false},false),false);
const usage={importKwh:2500,exportKwh:2000,cheapPct:80,peakPct:5,};
const eq={ev:true,solar:true,battery:true,heatpump:false};
for(const region of ["_M","_F"]){
 const cap=rs.tariffs.find(t=>t.id==="ofgem-svt").regions[region];
 const res=tc.compareTariffs(rs.tariffs,region,{},usage,cap,eq,false);
 const sorted=res.rows.slice().sort((a,b)=>(a.netGbp??Infinity)-(b.netGbp??Infinity));
 console.log("\nREGION "+region+" current="+res.currentCost.netGbp.toFixed(2)+" cheapest="+res.cheapest.tariff.name+" saving="+res.savingGbp.toFixed(2));
 sorted.forEach((r,i)=>{
  const f=v=>v===null?"quote":v.toFixed(2);
  console.log([i+1,r.tariff.name+(r.paused?" [PAUSED]":""),f(r.rates.day),f(r.rates.cheap),f(r.rates.peak),f(r.rates.standing),f(r.rates.export),r.tariff.exitFeeGbp===null?"quote":"£"+r.tariff.exitFeeGbp,r.netGbp===null?"Enter quote":"£"+r.netGbp.toFixed(2)].join(" | "));
 });
 const m=sorted.find(r=>r.tariff.id===max.id);
 assert.ok(m);
 const expected=(2000*max.regions[region].cheap+500*max.regions[region].day+365*max.regions[region].standing-2000*12)/100;
 assert.ok(Math.abs(m.netGbp-expected)<1e-8);
 assert.ok(tc.compareTariffs(rs.tariffs,region,{},usage,cap,eq,true).rows.some(r=>r.tariff.id===max.id));
 for(const id of [max.id,"octopus-go","octopus-intelligent-go"]){
  const r=sorted.find(x=>x.tariff.id===id);
  console.log(id,JSON.stringify(r.cost));
 }
}
console.log("\nGO MAX TESTS PASSED");
