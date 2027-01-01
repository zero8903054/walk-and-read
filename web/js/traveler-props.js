// Original pixel accessories from the walking prototype, rendered on the same grid as the sprites.
function makeTravelerProps() {
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(c,col,x,y,w,h){
 for(let j=-h;j<=h;j++){const u=Math.round(w*Math.sqrt(1-j*j/(h*h)));rect(c,col,x-u,y+j,2*u+1,1)}
}
function line(c,col,x,y,X,Y,b=1){
 const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
 for(let i=0;i<=n;i++)rect(c,col,x+(X-x)*i/n,y+(Y-y)*i/n,b,b);
}
const period=576,TAU=2*Math.PI;
function sheet(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const g=cv.getContext('2d');g.imageSmoothingEnabled=false;return [cv,g];
}
// Props use the same one-pixel grid as the actor. No image interpolation.
const hat=(()=>{
 const [cv,g]=sheet(39,21);
 const p=(c,x,y,a=1,b=1)=>rect(g,c,x,y,a,b);
 const edge='#381e25';
 // High foot and a lacquered, slightly flaring rim.
 p(edge,12,0,15,4);p('#c5853e',13,1,13);p('#ffe596',14,1,7);p('#8c2e22',14,2,11);
 const radii=[6,8,10,12,13,14,15,16,16,17,17,18,18,19,19,18];
 const colors=['#491c22','#75222a','#9a2924','#b53026','#c73727','#dc4025','#d03622','#c72d1f','#b7251d','#a2201f','#8c1e21','#741e23','#551823','#321923','#d9a553','#411c22'];
 for(let j=0;j<radii.length;j++){
  const r=radii[j],y=j+3;
  p(edge,19-r,y,r*2+1);p(colors[j],20-r,y,2*r-1);
  if(j>1&&j<12){p('#742023',18+r-Math.floor(r/3),y,Math.floor(r/3));p('#53151d',18+r,y,1);p('#a5231c',20-r,y,1)}
 }
 p('#f17c42',10,6,9);p('#ffb64e',12,6,4);p('#fa6a36',8,7,6);p('#ffc55e',9,7,3);p('#ffd68b',7,8,3);
 p('#ff6531',6,9,3);p('#ff9b49',6,10,1);p('#e94020',5,11,2);
 p('#f4bf57',2,15,35);p('#ffe8a2',5,15,10);p('#702723',29,15,3);p('#f5c264',30,15,1);
 p('#fce19d',3,17,12);p('#8d4e32',27,17,9);p('#401b21',5,19,29);p('#52212a',9,20,21);
 // Gold floret.
 for(const [x,y] of [[23,7],[21,8],[25,8],[22,10],[24,10]]){p('#e59a49',x,y,2,2);p('#ffde7c',x,y)}
 p('#b24d25',23,9);p('#fff4ba',24,9);p('#edb74e',20,11,2);p('#edb74e',26,11,2);
 return cv;
})();
const shade=(()=>{
 const [cv,g]=sheet(63,68);
 const p=(c,x,y,w=1,h=1)=>rect(g,c,x,y,w,h);
 const ink='#421c25';
 line(g,'#382024',4,66,32,26,3);line(g,'#d69c59',4,66,32,26);line(g,'#64312b',5,66,33,26);
 const reds=['#641c2c','#832032','#9f2131','#b5262d','#c92d29','#dd3826','#e74a2d','#f76131','#fb7837','#ff8d46'];
 // Warm paper between 24 bamboo ribs, shaded toward lower right.
 for(let j=-29;j<=29;j++)for(let i=-30;i<=30;i++){
  const r=Math.hypot(i,j*1.06),q=Math.atan2(j*1.06,i)*24/TAU;
  const f=q-Math.floor(q),z=Math.round(5-(i*.052+j*.076)+(f-.5)*2-Math.max(0,8-r)*.43);
  let color=reds[Math.min(9,Math.max(0,z))];
  if(r>30.1)continue;
  if(r>28.9)color=ink;
  else if(r>27.8)color=z>4?'#992332':'#632033';
  else if(r>26.7)color=z>4?'#fa9150':'#e26737';
  else if(r>25.4)color='#7f222e';
  else if(r>23.8)color=z>4?'#ffd281':'#f69559';
  else if(r>23)color='#b33729';
  else if(r>14&&r<14.9)color=z>4?'#ff994e':'#da472e';
  p(color,31+i,29+j);
 }
 for(let i=0;i<24;i++){
  const a=i*TAU/24,dx=Math.cos(a),dy=Math.sin(a)*.94;
  line(g,i>9&&i<21?'#bf3929':'#922031',31,29,31+dx*28,29+dy*28);
  line(g,'#652032',31+dx*26,29+dy*26,31+dx*30,29+dy*30);
  p('#f8bf72',31+dx*27.2,29+dy*27.2);p(ink,31+dx*30,29+dy*30);
 }
 oval(g,ink,31,29,6,6);oval(g,'#b45c36',31,29,5,5);oval(g,'#faba5f',31,28,4,4);
 oval(g,'#643323',31,29,3,3);oval(g,'#3e2726',31,29,2,2);p('#eda767',29,27,2);
 return cv;
})();
const scoop=(()=>{
 const [cv,g]=sheet(25,33);
 const p=(c,x,y,a=1,b=1)=>rect(g,c,x,y,a,b);
 // Cone with individually shaded wafer diamonds.
 for(let i=0;i<12;i++){
  const r=8-Math.round(i*.56);
  p('#49222b',12-r,21+i,2*r+1);
  for(let x=13-r;x<12+r;x++){
   p((x+i)%5===0||(x-i)%5===0?'#b56939':x<10?'#ffe19a':x>14?'#d9944a':'#f4b867',x,21+i)
  }
 }
 // Cream, strawberry ribbon, cheek highlights.
 const r=[
 '...............kk........',
 '..............kpk........',
 '............kkffk........',
 '..........kkfffpk........',
 '.........kffwwffpk.......',
 '........kffwwfffppk......',
 '........kwwfffppsskk.....',
 '......kkpsssspppfffk.....',
 '.....kpffpppffffffpk.....',
 '....kffwwwwffffffppkk....',
 '....kwwwwwffffffpppsk....',
 '....kfffpppppppsssssk....',
 '...kkppssssssspppffpk....',
 '..kpffffffppfffffffpkk...',
 '.kpffwwwwffffffffffppk...',
 '.kffwwwwffffffffffpppsk..',
 '.kfffkkffffffkkfffpppsk..',
 '.kfffwkffffffwkfffpppsk..',
 '.kpffkkffffffkkffpppssk..',
 '.ksprrrfffkkfffrrrppssk..',
 '..ksppffffffffffpppssk...',
 '...kkpsppffffppppsskk....',
 '.....kkkkpsppsskkkk......',
 '.........kkkkkk..........'
 ];
 const pal={k:'#512c2a',f:'#fff1ce',w:'#fffef3',p:'#ffd4ad',s:'#d78a70',r:'#fa8461'};
 r.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch])p(pal[ch],i,j)}));
 return cv;
})();
const wheels=[];
const ring=(g,col,x,y,r)=>{for(let n=0;n<84;n++){const a=TAU*n/84;rect(g,col,x+r*Math.cos(a),y+r*Math.sin(a),1,1)}};
function wheel(f){
 if(wheels[f])return wheels[f];
 const [cv,g]=sheet(21,21);
 for(let j=0;j<6;j++){
  const a=TAU*(j/6-f/48);
  line(g,'#dbd9b4',10,10,10+7*Math.cos(a),10+7*Math.sin(a));
 }
 ring(g,'#493235',10,10,9.5);ring(g,'#283236',10,10,9);ring(g,'#423b3c',10,10,8.4);ring(g,'#f4dbac',10,10,7.5);
 const z=-TAU*f/48;rect(g,'#ffbc46',9+7*Math.cos(z),9+7*Math.sin(z),2,2);
 oval(g,'#243c3a',10,10,2,2);rect(g,'#bcd2ac',9,9,2,2);
 wheels[f]=cv;return cv;
}
function friend(c,x,y,t=0){
 const turn=t/period*10,angle=turn*TAU;
 const f=Math.floor(turn*48)%48;
 const p=(col,a,b,w=1,h=1)=>rect(c,col,x+a,y+b,w,h);
 const l=(col,a,b,d,e,w=1)=>line(c,col,x+a,y+b,x+d,y+e,w);
 const ink='#30222a',teal='#1f645c',mint='#68d3ae';
 for(let dx of [-14,14])c.drawImage(wheel(f),x+dx-10,y-20);
 const rod=(a,b,d,e)=>{l('#1b3133',a-1,b-1,d-1,e-1,3);l(teal,a,b,d,e);l(mint,a,b-1,d,e-1)};
 rod(-14,-10,-9,-25);rod(-10,-21,0,-9);rod(0,-9,7,-21);rod(7,-21,14,-10);rod(14,-10,0,-9);
 rod(-10,-21,7,-21);l(ink,-9,-25,-14,-25,2);p('#e79e53',-15,-26,4);p('#ffdf79',-16,-25,2,2);
 p(ink,4,-24,8,3);p('#9e5134',5,-24,6);
 oval(c,'#42312d',x,y-9,3,3);oval(c,'#cb954f',x,y-9,2,2);
 const a=Math.round(4*Math.cos(angle)),b=Math.round(-4*Math.sin(angle));
 l('#533427',0,-9,a,b-9);p(ink,a-2,b-9,5,2);
 const bob=Math.round(Math.sin(angle));
 c.drawImage(scoop,x-11,y-52+bob);
 p('#593124',-11,-27+bob,3,3);p('#fff1cf',-11,-27+bob,2,2);
}
return {hat,shade,friend};
}
