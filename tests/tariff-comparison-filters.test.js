
"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const root=path.resolve(__dirname,"..");
const tc=require(path.join(root,"assets/tariff-comparison.js"));
const data=JSON.parse(fs.readFileSync(path.join(root,"data/tariff-rates.json"),"utf8"));
const tariffs=tc.pickRateSet(data.rateSets,"2027-01-01").rateSet.tariffs;
const usage={importKwh:2500,exportKwh:2000,cheapPct:80,peakPct:5};
const eq={ev:true,solar:true,battery:true,heatpump:false};
const cap=tariffs.find(t=>t.id==="ofgem-svt").regions._M;
const run=(list,filter,equipment=eq,overrides={},u=usage)=>tc.compareTariffs(list,"_M",overrides,u,cap,equipment,filter);

for(const [filter,expected] of [
 ["all","octopus-intelligent-go-max"],
 ["fixed","octopus-intelligent-go-fix"],
 ["variable","octopus-intelligent-go-max"]
]){
 test("filter "+filter+" combines with equipment and determines the cheapest tariff",()=>{
  const res=run(tariffs,filter);
  const expectedIds=tariffs.filter(t=>(filter==="all"||t.type===filter)&&t.requires.every(k=>eq[k])).map(t=>t.id);
  assert.deepEqual(res.rows.map(r=>r.tariff.id),expectedIds);
  assert.equal(res.cheapest.tariff.id,expected);
  const nets=res.rows.filter(r=>r.netGbp!==null).map(r=>r.netGbp);
  assert.equal(res.cheapest.netGbp,Math.min(...nets));
  assert.ok(Math.abs(res.savingGbp-(res.currentCost.netGbp-res.cheapest.netGbp))<1e-8);
  assert.match(tc.resultSummary(res).headline,/^Cheapest for you here: /);
 });
}

test("filters follow the selected equipment",()=>{
 const heat={ev:false,solar:false,battery:false,heatpump:true};
 const fixed=run(tariffs,"fixed",heat).rows.map(r=>r.tariff.id);
 assert.deepEqual(fixed,["octopus-12m-fixed","octopus-18m-fixed"]);
 const variable=run(tariffs,"variable",heat).rows.map(r=>r.tariff.id);
 assert.ok(variable.includes("octopus-cosy"));
 assert.ok(!variable.includes("octopus-go"));
 assert.ok(!run(tariffs,"fixed",heat).rows.some(r=>r.tariff.type!=="fixed"));
});

test("no matching tariffs gives a clear message",()=>{
 for(const filter of ["all","fixed","variable"]){
  const res=run([],filter);
  assert.equal(res.rows.length,0);
  assert.equal(res.cheapest,null);
  assert.equal(res.savingGbp,null);
  const summary=tc.resultSummary(res);
  assert.equal(summary.empty,true);
  assert.equal(summary.headline,"No tariffs match the filters you've chosen");
  assert.match(summary.sub,/Resetting the filters/);
 }
 const heatTariffs=tariffs.filter(t=>t.id==="octopus-cosy");
 assert.equal(run(heatTariffs,"fixed").rows.length,0);
});

test("quote-only tariffs are never cheapest",()=>{
 const quotes=tariffs.filter(t=>t.incompleteRates);
 const res=run(quotes,"fixed");
 assert.equal(res.rows.length,quotes.length);
 assert.ok(res.rows.every(r=>r.netGbp===null));
 assert.equal(res.cheapest,null);
 assert.equal(res.savingGbp,null);
 assert.equal(tc.resultSummary(res).headline,"We can't work out a yearly cost for these tariffs yet");

 const partial={"edf-goelectric":{day:1,peak:1,standing:1}};
 assert.equal(run(quotes,"fixed",eq,partial).cheapest,null,"missing export rate leaves the net cost unknown");
 const complete={"edf-goelectric":{day:1,peak:1,standing:1,export:0}};
 assert.equal(run(quotes,"fixed",eq,complete).cheapest.tariff.id,"edf-goelectric");
 assert.ok(run(quotes,"fixed",eq,partial,{...usage,exportKwh:0}).cheapest,"no export means no export rate is needed");
});
