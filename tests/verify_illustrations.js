// Match every source file with its embedded counterpart and verify the two original inn drawings.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const data=require("../web/data/icons.json");
const html=fs.readFileSync(process.argv[2]||"WalkRead.html","utf8");
const start="window.WALK_PACK=",pos=html.indexOf(start);
assert.ok(pos>=0);
const pack=JSON.parse(html.slice(pos+start.length,html.indexOf(";</script>",pos)));
const keys=[...data.uiKeys,...data.landmarkKeys,...new Set(Object.values(data.emojiMap))];
assert.equal(keys.length,103);
assert.deepEqual(keys.sort(),Object.keys(pack.icons).sort());
const art=new Set();
for (const k of keys) {
  const bytes=fs.readFileSync("web/assets/icons/"+k+".png");
  assert.equal(bytes.subarray(1,4).toString(),"PNG");
  assert.ok(bytes.readUInt32BE(16)>=140 && bytes.readUInt32BE(20)>=140);
  assert.equal(bytes[25],6,"alpha "+k);
  assert.ok(pack.icons[k]==="data:image/png;base64,"+bytes.toString("base64"),"embedded "+k);
  const sha=crypto.createHash("sha256").update(bytes).digest("hex");
  assert.ok(!art.has(sha),"duplicate "+k);
  art.add(sha);
  if(k==="kaga_home_a") assert.equal(sha,"da25b41170806403ad9eafe64bcab7aa46b83d37fdd52fda329ab0778aa2d392");
  if(k==="kaga_home_b") assert.equal(sha,"9aefc5e2102f841b33c82e97b31ff02c1b57bc5f4edbdf380e59f5cb058b2b49");
}
const tracks=pack.data["data/kaga-station.json"];
const spots={
  ...pack.data["data/kaga-onsen.json"],
  station_back:{stops:[...Object.values(tracks.station_back.startVariants),...tracks.backIndividualStops]},
  station_front:{stops:tracks.frontIndividualStops},
  shimokita:pack.data["data/shimokitazawa.json"]
};
const originals=new Set();
for(const [route,cfg] of Object.entries(spots)) for(const s of cfg.stops) {
  const name=data.placeIcons[route]?.[s.id] || s.lmKey;
  assert.ok(data.landmarkKeys.includes(name),name);
  assert.ok(!originals.has(name),route+" repeats "+name);
  originals.add(name);
}
assert.equal(originals.size,54);
console.log("ILLUSTRATIONS_OK 103 unique full-resolution PNGs, two original houses, 54 distinct locations");

