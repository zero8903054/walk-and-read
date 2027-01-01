// One animation clock for the active surface. Preserve every edited cel and its own exposure.
const travelStage = (() => {
  const images=new Map(), towns=new Map();
  const enabled=()=>typeof CanvasRenderingContext2D!=="undefined" && typeof Image!=="undefined";
  const anchor={recorder_f:66,recorder_m:64,guide_f:65,guide_m:66,bard_f:66,bard_m:60,calculator_f:66,
    calculator_m:66,time_mage_f:66,time_mage_m:61,supply_f:68,supply_m:64,mercenary_f:66,mercenary_m:62};
  let props, selected, clock=0, last=null, raf, paused=false;
  function image(src) {
    if (!src) return;
    if (!images.has(src)) {
      const img=new Image();
      images.set(src,img);
      img.onload=()=>{ thumbnails(); draw(); };
      img.src=src;
    }
    const img=images.get(src);
    return img.complete && img.naturalWidth ? img : null;
  }
  function box(c,x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h); }
  // A separate, illustrative townscape for routes without the seven painted Yamanaka panoramas.
  function town(route) {
    if (towns.has(route)) return towns.get(route);
    const tile=()=>{const cv=document.createElement("canvas"); cv.width=576;cv.height=208;return cv;};
    const tiles=[tile(),tile(),tile()];
    const [b,c,g]=tiles.map(v=>v.getContext("2d"));
    const water=route==="hashitate" || route==="katayamazu";
    const urban=route==="station_front" || route==="shimokita";
    const autumn=route==="daishoji" || route==="yamashiro";
    const sky=autumn?"#f5dba8":urban?"#a5ccdc":"#addbcf";
    box(b,0,0,576,208,sky);
    for(let i=0;i<6;i++) {
      const x=96*i, y=[54,83,40,58,74,63][i];
      box(b,x+9,y,66,4,"#fff8dc"); box(b,x+26,y-5,21,5,"#fff8dc");
      box(b,x+49,y-2,13,2,"#fff8dc");
    }
    for(let x=0;x<576;x+=4) {
      const u=x*Math.PI/288, y=Math.round(94+Math.sin(u*3)*14+Math.cos(u*7)*6);
      box(b,x,y,4,78,autumn?"#c5946a":"#76aa9a");
      box(b,x,Math.round(108+Math.sin(4*u)*11),4,62,autumn?"#9e6955":"#497f79");
    }
    if (water) {
      box(b,0,123,576,50,"#5ea5ad"); box(b,0,123,576,2,"#a0d5bf");
      for(let j=0;j<50;j++) box(b,(j*53)%570,126+j%17,4+j%9,1,"#b5dcc2");
    }
    for(let i=0;i<8;i++) {
      const x=i*72, h=urban? [80,60,88,94,62,72,85,69][i] : [46,58,40,62][i%4];
      if (!water && i%4!==2) {
        const y=166-h, wood="#634f46", plaster=["#d9b989","#f0dbb6","#c59b73","#f1cb9d"][i%4];
        box(c,x,y,70,h,plaster);box(c,x,y+h-29,70,29,wood);
        box(c,x+4,y+6,62,Math.floor(h/4),urban?"#557382":"#534d44");
        for(let a=0;a<6;a++) {
          box(c,x+7+10*a,y+6,2,Math.floor(h/4),plaster);
          box(c,x+7+10*a,143,6,18,a%2?"#a5714e":"#dfb775");
        }
        box(c,x+21,143,22,23,"#3a4146");
        const fabric=["#974a43","#3e7269","#965438","#47697b"][i%4];
        box(c,x-1,134,72,7,fabric);box(c,x,133,70,2,"#ecd7ad");
        for(let a=0;a<6;a++) box(c,x+a*12,136,2,6,"#efdebb");
        if (!urban) for(let j=0;j<8;j++) box(c,x+j*2-3,y-2*j,76-4*j,2,j%2?"#445154":"#556463");
        box(c,x-2,y-2,75,4,"#36464c");
        if (urban) {box(c,x+3,y-11,18,9,"#78888b");box(c,x+6,y-9,9,4,"#344b55");}
      }
      if(water) {
        box(c,x,149,72,3,"#424e50"); box(c,x,152,72,2,"#bea47b");
        for(let j=0;j<3;j++) box(c,x+j*24,147,3,20,"#514b43");
      }
      if(i%4===2 || (water&&i%3===0)) {
        box(c,x+23,107,7,62,"#644837");box(c,x+24,113,2,55,"#a97850");
        for(let j=0;j<3;j++) {
          const a=x+1+j*14,y=j===1?81:93+j*3,col=autumn?["#9c4b2d","#c66635","#df9c43"]:["#2d6156","#468063","#7aa75d"];
          box(c,a-4,y+6,33,27,col[0]);box(c,a+1,y,26,39,col[0]);box(c,a-3,y+4,29,23,col[1]);
          box(c,a+3,y-2,18,19,col[1]);box(c,a+2,y+1,12,7,col[2]);box(c,a-1,y+9,6,5,col[2]);
        }
      }
    }
    box(g,0,166,576,42,"#d3bb95");
    box(g,0,166,576,3,"#755f51");box(g,0,169,576,2,"#f4deb6");
    for(let j=0;j<4;j++){
      box(g,0,172+10*j,576,1,"#b29e84");
      for(let i=0;i<12;i++) {
        const x=i*48+(j%2)*24;
        box(g,x,172+10*j,1,10,"#b09a7f");box(g,x+3,173+10*j,26,1,"#e7d1aa");
        box(g,x+6,179+10*j,5,1,"#c2aa87");
      }
    }
    towns.set(route,tiles);
    return tiles;
  }
  function layer(c,img,offset) {
    if(!img) return;
    const u=(Math.round(offset)%img.width+img.width)%img.width;
    for(let x=u-img.width;x<384;x+=img.width) c.drawImage(img,x,0);
  }
  // The two source scales use identical 128 px cells. Select the scale once per
  // loop using the tallest pose, never the bobbing height of an individual frame.
  function layout(r) {
    const height=r.groundY+1-Math.min(...r.frames.map(f=>f.top));
    const scale=height<110 ? 1.25 : 1;
    const size=128*scale, y=185-Math.round((r.groundY+1)*scale);
    const crown=64+Math.round((anchor[r.id]-64)*scale);
    return {size,y,crown,heads:r.frames.map(f=>185-Math.round((r.groundY+1-f.top)*scale))};
  }
  function actorFrame(c,actor,r,k,x,body) {
    const {size,y,heads}=body, left=x+64-size/2, sx=k*128;
    if(size===128) { c.drawImage(actor,sx,0,128,128,left,y,128,128); return; }
    // Use a constant sampling grid relative to the hairline so eyes and chin
    // do not change shape when a frame moves up one source pixel. Feet stay pinned.
    const head=heads[k], neck=32*size/128;
    c.drawImage(actor,sx,r.frames[k].top,128,32,left,head,size,neck);
    c.save(); c.beginPath(); c.rect(left,head+neck,size,y+size-head-neck); c.clip();
    c.drawImage(actor,sx,0,128,128,left,y,size,size); c.restore();
  }
  function draw() {
    if(!selected || !enabled()) return;
    const {cv,r,gear,place,route}=selected, c=cv.getContext("2d");
    const shift=Math.floor((384-cv.width)/2);
    c.setTransform(1,0,0,1,-shift,cv.height-201);
    c.imageSmoothingEnabled=false;
    const walk=clock*84/r.cycleMs;
    const [far,mid,road]=place?place.l.map(image):town(route);
    box(c,0,0,384,208,"#ead5b2"); layer(c,far,.42*walk-94);
    box(c,0,0,384,164,"#fff1d12b"); layer(c,mid,.71*walk);layer(c,road,walk);
    const actor=image(r.src);
    if(!actor) return;
    let k=0, t=clock%r.cycleMs;
    while(k<r.frames.length-1 && t>=r.frames[k].durationMs) {t-=r.frames[k].durationMs;k++;}
    const x=gear.friend?114:128, body=selected.body, head=body.heads[k];
    box(c,x+30,183,68,4,"#38292132");box(c,x+38,184,52,2,"#38292136");
    if(gear.shade) c.drawImage(props.shade,x+75,head+7);
    if(gear.friend) props.friend(c,x+146,185,clock*.06);
    actorFrame(c,actor,r,k,x,body);
    if(gear.hat) c.drawImage(props.hat,x+body.crown-19,head-12);
    if(gear.pin) {
      const badge=image(sfcLandmarkUrls[travelLog.item(gear.pin)?.icon]);
      const bx=x+16, by=head+27+Math.round(Math.sin(clock*Math.PI/r.cycleMs)*2);
      box(c,bx-2,by,27,23,"#6e4228");box(c,bx,by-2,23,27,"#6e4228");
      box(c,bx-1,by,25,23,"#ffdd8d");box(c,bx,by-1,23,25,"#ffdd8d");
      if (badge) c.drawImage(badge,bx,by,23,23);
    }
  }
  function thumbnails() {
    if(!enabled() || !$("travelerDialog")?.hasAttribute("open")) return;
    document.querySelectorAll("#travelerDialog canvas[data-portrait]").forEach(cv=>{
      if(cv.dataset.loaded) return;
      const r=travelLog.role(cv.dataset.portrait), img=image(r.src);
      if(!img) return;
      const c=cv.getContext("2d");
      c.imageSmoothingEnabled=false;
      const size=r.groundY+1-r.frames[0].top;
      c.drawImage(img,64-Math.floor(size/2),r.frames[0].top,size,size,0,0,128,128);
      cv.dataset.loaded="1";
    });
  }
  function token(cv,it) {
    if(!enabled()) return;
    if(!props) props=makeTravelerProps();
    const c=cv.getContext("2d");
    if(it.slot==="hat") c.drawImage(props.hat,14,23);
    if(it.slot==="shade") c.drawImage(props.shade,2,0);
    if(it.slot==="friend") props.friend(c,34,60);
  }
  function loop(ms) {
    raf=null;
    if(!selected || document.hidden || paused) return;
    if(last===null || ms-last>=30) {
      clock+=last===null?0:Math.min(100,ms-last);
      last=ms; draw();
    }
    raf=window.requestAnimationFrame(loop);
  }
  function show(cv,profile,route,id,animate) {
    if(!enabled()) return;
    if(raf!=null) window.cancelAnimationFrame(raf);
    raf=null; last=null;selected=null;
    if(!cv || document.hidden) return;
    if(!props) props=makeTravelerProps();
    const place=route==="yamanaka" && travelerArt.places.find(p=>p.id===id);
    const r=travelLog.role(profile.role);
    selected={cv,r,body:layout(r),gear:profile.gear,route,place};
    draw(); thumbnails();
    if(animate && !paused && window.requestAnimationFrame) raf=window.requestAnimationFrame(loop);
  }
  function motion(value) { if(value!==undefined) paused=value; return paused; }
  return {show,token,motion,layout};
})();
