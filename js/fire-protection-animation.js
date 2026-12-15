(()=>{'use strict';const root=document.querySelector('#fire-protection .fire-animation'),c=root.querySelector('canvas'),g=c.getContext('2d'),status=root.querySelector('[data-fire-status]');if(!g)return;let elapsed=0,last=null,playing=false,raf=0,started=false,entryRaf=0,lastCenterDistance=null;const W=16,D=10,H=5.1,a=.68,b=.48;let s,cx,cy,w,h;const clamp=(x)=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},rnd=n=>{let x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
function P(x,y,z=0){return[cx+s*((x-W/2)*Math.cos(a)-(y-D/2)*Math.sin(a)),cy+s*(((x-W/2)*Math.sin(a)+(y-D/2)*Math.cos(a))*b-z)]}
function poly(v,col,edge='#151b1e88',lw=.7){g.beginPath();v.forEach((p,i)=>{let q=P(...p);i?g.lineTo(...q):g.moveTo(...q)});g.closePath();if(col){g.fillStyle=col;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=lw;g.stroke()}}
function line(v,col,lw=1){g.beginPath();v.forEach((p,i)=>{let q=P(...p);i?g.lineTo(...q):g.moveTo(...q)});g.strokeStyle=col;g.lineWidth=lw;g.lineJoin='round';g.lineCap='round';g.stroke()}
function shade(hex,f){let n=parseInt(hex.slice(1),16);return `rgb(${Math.min(255,Math.round((n>>16&255)*f))},${Math.min(255,Math.round((n>>8&255)*f))},${Math.min(255,Math.round((n&255)*f))})`}
function box(x,y,z,l,d,ht,col){poly([[x+l,y,z],[x+l,y+d,z],[x+l,y+d,z+ht],[x+l,y,z+ht]],shade(col,.69));poly([[x,y+d,z],[x+l,y+d,z],[x+l,y+d,z+ht],[x,y+d,z+ht]],shade(col,.86));poly([[x,y,z+ht],[x+l,y,z+ht],[x+l,y+d,z+ht],[x,y+d,z+ht]],shade(col,1.12))}
function dot(x,y,r,col){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill()}
function glow(x,y,r,col){let gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
function draw(t){w=c.clientWidth;h=c.clientHeight;if(!w||!h)return;let dpr=Math.min(devicePixelRatio||1,2);if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);s=Math.min((w-34)/23.6,(h-64)/15.8)*.91;cx=w*.5;cy=h*.62;
const fire=ease((t-1.5)/.55),alarm=t>=2.45,water=ease((t-3.45)/.4),flash=Math.max(0,1-Math.abs(t-1.35)/.13);const fp=P(6.22,6.75,1.79),spr=P(6.4,7.05,4.65),beacon=P(12.8,9.7,3.9);
// ground shadow, raised foundation and concrete slab
let shadow=P(8,5,-.45);g.save();g.translate(...shadow);g.scale(1,.36);glow(0,0,s*12,'#000000aa');g.restore();box(-.5,-.5,-.44,17,11,.28,'#394345');box(0,0,-.16,W,D,.16,'#798680');poly([[0,0,.01],[W,0,.01],[W,D,.01],[0,D,.01]],'#555f5d','#91a39c55');for(let i=2;i<W;i+=2)line([[i,0,.02],[i,D,.02]],'#a8b0a119',.6);for(let j=2;j<D;j+=2)line([[0,j,.02],[W,j,.02]],'#a8b0a119',.6);
// rear and left wall: corrugated industrial shell, loading door and high windows
poly([[0,0,0],[W,0,0],[W,0,H],[0,0,H]],'#48575b','#82928f');poly([[0,0,0],[0,D,0],[0,D,H],[0,0,H]],'#3c494d','#778988');for(let x=.35;x<W;x+=.43)line([[x,0,.05],[x,0,H]],'#91a5a31c',.75);for(let y=.35;y<D;y+=.43)line([[0,y,.05],[0,y,H]],'#8a9d9c1c',.75);
poly([[11,0,.08],[15,0,.08],[15,0,3.1],[11,0,3.1]],'#303b40','#8e9d98');for(let z=.3;z<3.1;z+=.23)line([[11,0.015,z],[15,0.015,z]],'#7a8888',.8);for(let x of [1.2,5.2,9.2,13.2]){poly([[x,.025,3.75],[x+2.6,.025,3.75],[x+2.6,.025,4.55],[x,.025,4.55]],'#66868b','#a4bab5');line([[x+1.3,.04,3.75],[x+1.3,.04,4.55]],'#3d565a',1.1)}
// markings and rear shelves
line([[.6,3.7,.035],[15.2,3.7,.035]],'#d3bb6f99',1.4);line([[.6,5.6,.035],[15.2,5.6,.035]],'#d3bb6f99',1.4);for(let x=1;x<15;x+=1.25)line([[x,9.3,.035],[x+.7,9.3,.035]],'#cfb67077',1.6);
function rack(x,y,l=3.1){for(let z of [.12,1.45,2.75]){box(x,y,z,l,1.25,.10,'#778a89');for(let j=0;j<3;j++){let q=x+.13+j*(l/3);let col=['#b69a70','#a58c68','#c0a47a'][j];box(q,y+.12,z+.10,l/3-.24,.95,.83,col);line([[q+l/6-.05,y+1.075,z+.12],[q+l/6-.05,y+1.075,z+.92]],'#e8c58e88',1.1)}}for(let xx of [x,x+l-.09])for(let yy of [y,y+1.2])box(xx,yy,.03,.09,.09,3.72,'#789097');for(let z of [1.45,2.75,3.72])line([[x,y+1.25,z],[x+l,y+1.25,z]],'#aabbb2',1.2)}
rack(.8,.55);rack(4.6,.55);rack(8.4,.55);rack(12.0,2.2,3.0);
// utility cabinet and instrument, crates and forklift representation
box(.5,5.6,0,1.25,1.6,2.6,'#a0aaa1');poly([[.55,7.21,.25],[1.68,7.21,.25],[1.68,7.21,2.4],[.55,7.21,2.4]],'#667b7d','#a6b7ad');for(let j=0;j<3;j++){let p=P(.9+j*.25,7.23,2.13);dot(...p,Math.max(1,s*.045),j===0?'#9fd7ad':'#d4b969')}
// Separate, grounded pallet zones with an unobstructed instrument footprint.
function pallet(x,y,l,d){
  box(x,y,.025,l,d,.08,'#655841');
  for(let i=0;i<3;i++)box(x+.08+i*(l-.18)/2,y+.06,.105,.10,d-.12,.07,'#99815e');
  for(let i=0;i<5;i++){let yy=y+i*d/5;box(x,yy,.175,l,d/5-.025,.065,'#9c805a');}
}
function carton(x,y,z,l,d,ht,col){
  box(x,y,z,l,d,ht,col);
  const tape='#d7ba8c';
  poly([[x+l*.43,y,z+ht+.012],[x+l*.57,y,z+ht+.012],[x+l*.57,y+d,z+ht+.012],[x+l*.43,y+d,z+ht+.012]],tape,null);
  line([[x,y+d*.5,z+ht+.013],[x+l,y+d*.5,z+ht+.013]],'#7c644666',.65);
  poly([[x+l*.43,y+d+.013,z+ht],[x+l*.57,y+d+.013,z+ht],[x+l*.57,y+d+.013,z+ht-.13],[x+l*.43,y+d+.013,z+ht-.13]],tape,null);
  const xx=x+l*.10,zz=z+ht*.50;
  poly([[xx,y+d+.016,zz],[xx+l*.24,y+d+.016,zz],[xx+l*.24,y+d+.016,zz+ht*.23],[xx,y+d+.016,zz+ht*.23]],'#d8cbb3',null);
  for(let k=0;k<4;k++)line([[xx+l*(.035+k*.045),y+d+.02,zz+ht*.045],[xx+l*(.035+k*.045),y+d+.02,zz+ht*.175]],'#575448',Math.max(.3,s*.014));
}
// Left pallet is offset towards the open front, away from the machine silhouette.
pallet(2.70,7.35,1.78,1.40);
carton(2.78,7.45,.24,.77,1.18,.73,'#b29770');
carton(3.64,7.45,.24,.76,1.18,.92,'#bda078');
carton(2.85,7.54,.97,.62,.99,.52,'#ad906a');
carton(3.70,7.56,1.16,.63,.91,.48,'#b59a71');
// Instrument: preserve its footprint, add feet, front doors, vents and indicator details.
box(5.35,6.12,.03,1.75,1.35,.13,'#45585c');
box(5.40,6.17,.16,1.65,1.25,1.42,'#788d90');
box(5.57,6.30,1.58,1.30,.95,.19,'#536a70');
poly([[5.53,7.435,.32],[6.91,7.435,.32],[6.91,7.435,1.37],[5.53,7.435,1.37]],'#384d52','#9eaca6');
line([[6.20,7.45,.33],[6.20,7.45,1.36]],'#9aa9a2',.8);
for(let j=0;j<3;j++){let p=P(5.8+j*.38,7.46,1.15);dot(...p,Math.max(1,s*.05),j===1?'#d7b96a':'#bbdba6')}
for(let j=0;j<5;j++)line([[5.68,7.46,.49+j*.07],[6.02,7.46,.49+j*.07]],'#7d9596',.85);
line([[6.72,7.46,.68],[6.72,7.46,.88]],'#b6c0b5',1.4);
// Right pallet: shift toward the open aisle so its projected silhouette clears the front alarm column.
pallet(8.95,7.40,1.72,1.38);
carton(9.03,7.49,.24,.76,1.19,.88,'#ba9d75');
carton(9.88,7.49,.24,.70,1.19,.67,'#bd9b6f');
carton(9.11,7.60,1.12,.62,.96,.54,'#a58a65');
carton(9.93,7.61,.91,.59,.91,.44,'#b7a383');
box(12.1,6.3,.2,1.9,1.28,.65,'#c3a24d');box(12.15,6.36,.85,1.05,1.15,.7,'#9a8f56');box(13.35,6.35,.9,.18,1.1,1.55,'#4a6063');line([[12.2,6.4,.85],[12.2,6.4,2.3],[13.35,6.4,2.3],[13.35,6.4,.85]],'#aab6ac',2);line([[12.2,7.5,.85],[12.2,7.5,2.3],[13.35,7.5,2.3],[13.35,7.5,.85]],'#aab6ac',2);for(let x of [12.35,13.6]){let p=P(x,7.62,.28);dot(...p,s*.25,'#222a2c');dot(...p,s*.12,'#7b8278')}line([[13.52,6.55,.23],[14.85,6.55,.23]],'#a8b5af',2);line([[13.52,7.35,.23],[14.85,7.35,.23]],'#a8b5af',2);
// dedicated red fire piping: riser and branches beneath roof
const red='#cb5148',rim='#ed8a75';line([[15.6,.6,.15],[15.6,.6,4.8],[15.6,7.05,4.8],[1,7.05,4.8]],red,Math.max(2,s*.09));line([[15.6,3.05,4.8],[1,3.05,4.8]],red,Math.max(2,s*.075));for(let y of [3.05,7.05])for(let x of [2.2,6.4,10.6,14.3]){line([[x,y,4.8],[x,y,4.6]],rim,Math.max(1.5,s*.07));let p=P(x,y,4.58);g.beginPath();g.ellipse(...p,s*.13,s*.047,0,0,Math.PI*2);g.fillStyle='#d4b9a4';g.fill()}
// roof framing and roof panel retained on rear third; remaining roof cut away to show interior
for(let x of [0,4,8,12,16])line([[x,0,H],[x,D,H]],'#a0afaa',Math.max(1.2,s*.075));for(let y of [0,3.3,6.65,10])line([[0,y,H],[W,y,H]],'#8fa29f',Math.max(1.2,s*.07));for(let x of [0,8,16])for(let y of [0,10])box(x-.055,y-.055,0,.11,.11,H,'#90a3a3');
poly([[-.28,-.28,H+.18],[W+.28,-.28,H+.18],[W+.28,2.55,H+.18],[-.28,2.55,H+.18]],'#849793','#bac7be',1);poly([[-.28,2.55,H],[W+.28,2.55,H],[W+.28,2.55,H+.18],[-.28,2.55,H+.18]],'#4f6466','#9eb0aa');for(let x=.2;x<W;x+=.52)line([[x,-.28,H+.19],[x,2.55,H+.19]],'#b4c4bb77',.7);box(2.0,.45,H+.18,2.2,1.6,.5,'#a0b0a8');for(let k=0;k<2;k++){let p=P(2.65+k*.95,1.25,H+.69);g.beginPath();g.ellipse(...p,s*.37,s*.19,0,0,7);g.fillStyle='#3c555a';g.fill();g.strokeStyle='#b8c8c2';g.stroke();line([[2.36+k*.95,1.25,H+.7],[2.94+k*.95,1.25,H+.7]],'#a8b8b1',1.8)}box(11.1,.6,H+.18,2.3,1.1,.35,'#627d81');
// front column mounted alarm beacon and fire cabinet
box(12.65,9.59,0,.32,.24,H,'#77898a');box(12.44,9.78,3.77,.72,.16,.31,'#9b3833');let q=P(12.8,9.96,3.93);dot(...q,s*.10,alarm?'#ff9e83':'#843a33');box(.05,8.2,.8,.3,.78,1.1,'#a4483f');line([[.36,8.28,.95],[.36,8.9,.95],[.36,8.9,1.75],[.36,8.28,1.75],[.36,8.28,.95]],'#e18b79',1);
// single illustrative flash; flames and smoke keep cycling rather than representing extinguishment
if(flash>0){glow(fp[0],fp[1],s*2.8,`rgba(255,194,100,${flash*.55})`);for(let i=0;i<13;i++){let angle=rnd(i+87)*Math.PI*2,rr=s*(.15+(1-flash)*1.7)*rnd(i+33);let x=fp[0]+Math.cos(angle)*rr,y=fp[1]+Math.sin(angle)*rr;g.strokeStyle=`rgba(255,218,142,${flash})`;g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(angle)*s*.19,y+Math.sin(angle)*s*.19);g.stroke()}}
if(fire>0){glow(fp[0],fp[1]-s*.45,s*3.0,`rgba(255,114,30,${.25*fire})`);for(let i=0;i<25;i++){let u=((t*.34+rnd(i+91))%1),x=fp[0]+(rnd(i+701)-.5)*s*.9+Math.sin(u*5+i)*s*.35*u,y=fp[1]-s*(.6+u*3.5);let rr=s*(.25+u*.70);glow(x,y,rr,`rgba(142,148,145,${Math.sin(u*Math.PI)*.13*fire})`)}
for(let i=0;i<7;i++){let xx=fp[0]+(i-3)*s*.12,yy=fp[1]+Math.abs(i-3)*s*.025,len=s*(.65+rnd(i+23)*.75+Math.sin(t*10+i*2)*.15)*fire,ww=s*(.16+rnd(i+55)*.10),sway=Math.sin(t*7+i)*s*.17;g.beginPath();g.moveTo(xx-ww,yy);g.bezierCurveTo(xx-ww*1.5,yy-len*.38,xx+sway-ww*.25,yy-len*.64,xx+sway,yy-len);g.bezierCurveTo(xx+sway+ww*.4,yy-len*.55,xx+ww*1.5,yy-len*.27,xx+ww,yy);g.quadraticCurveTo(xx,yy+ww*.3,xx-ww,yy);let grd=g.createLinearGradient(0,yy-len,0,yy);grd.addColorStop(0,'#f36b36');grd.addColorStop(.5,'#ff9e3f');grd.addColorStop(1,'#ffde7d');g.fillStyle=grd;g.globalAlpha=.77*fire;g.fill();g.globalAlpha=1}}
// Illustrative secondary carton flames: sustained visual loop, not a propagation model.
function cartonFire(x,y,z,delay,size,seed,compact=false){const f=ease((t-delay)/.7);if(f<=0)return;const p=P(x,y,z);glow(p[0],p[1]-s*.30,s*(compact?.85:1.8),`rgba(255,115,34,${.22*f})`);
for(let i=0;i<10;i++){let u=(t*.29+rnd(i+seed))%1;let xx=p[0]+(rnd(i+seed+210)-.5)*s*(compact?.30:.8)+Math.sin(u*5+i)*s*(compact?.08:.3)*u,yy=p[1]-s*(.45+u*(compact?1.30:2.5));glow(xx,yy,s*(.22+u*(compact?.20:.6)),`rgba(142,148,145,${Math.sin(u*Math.PI)*.095*f})`)}
for(let i=0;i<7;i++){let xx=p[0]+(i-3)*s*.13*size,yy=p[1]+Math.abs(i-3)*s*.026,len=s*(.60+rnd(i+seed)*.65+Math.sin(t*10+i*2+seed)*.17)*f*size,ww=s*(.15+rnd(i+seed+55)*.11)*size,sway=Math.sin(t*7+i+seed)*s*(compact?.08:.15);g.beginPath();g.moveTo(xx-ww,yy);g.bezierCurveTo(xx-ww*1.45,yy-len*.37,xx+sway-ww*.2,yy-len*.65,xx+sway,yy-len);g.bezierCurveTo(xx+sway+ww*.4,yy-len*.55,xx+ww*1.5,yy-len*.27,xx+ww,yy);g.quadraticCurveTo(xx,yy+ww*.3,xx-ww,yy);let grad=g.createLinearGradient(0,yy-len,0,yy);grad.addColorStop(0,'#f36b36');grad.addColorStop(.5,'#ff9e3f');grad.addColorStop(1,'#ffde7d');g.fillStyle=grad;g.globalAlpha=.79*f;g.fill();g.globalAlpha=1}}
cartonFire(3.98,8.00,1.64,2.05,.76,1250);cartonFire(3.16,8.02,1.49,2.3,.66,1420);cartonFire(9.42,8.06,1.66,2.22,.66,1600,true);cartonFire(10.23,8.06,1.35,2.8,.55,1850,true);
// Foreground support and beacon occlude effects behind them (painter ordering).
box(12.65,9.59,0,.32,.24,H,'#77898a');box(12.44,9.78,3.77,.72,.16,.31,'#9b3833');dot(...q,s*.10,alarm?'#ff9e83':'#843a33');
if(alarm){let pulse=.15+.85*Math.pow(Math.max(0,Math.sin((t-2.45)*Math.PI*1.5)),2);glow(...beacon,s*1.65,`rgba(255,57,46,${pulse*.5})`);dot(...q,s*.12,`rgba(255,177,142,${pulse})`)}
// Wider overlapping spray envelopes on the affected aisle only.
if(water>0){for(const [sx,sy,seed,delay] of [[6.4,7.05,0,0],[2.2,7.05,1000,.16],[10.6,7.05,2000,.28]]){const active=ease((t-3.45-delay)/.4);if(active<=0)continue;glow(...P(sx,sy,4.65),s*.65,'#b8e8ff23');for(let i=0;i<108;i++){let n=i+seed,u=((t*(.56+rnd(n+231)*.22)+rnd(n+90))%1),radius=(.12+u*2.90)*Math.sqrt(rnd(n+45)),ang=rnd(n+320)*Math.PI*2,z=4.58-u*u*4.12;let x=sx+Math.cos(ang)*radius,y=sy+Math.sin(ang)*radius;if(x<.25||x>W-.25||y<.25||y>D-.25)continue;let p=P(x,y,z),p2=P(x+Math.cos(ang)*.065,y+Math.sin(ang)*.065,z-.11-u*.16);g.strokeStyle=`rgba(158,216,247,${active*(.25+.57*Math.sin(Math.PI*u))})`;g.lineWidth=Math.max(.72,s*.039);g.beginPath();g.moveTo(...p);g.lineTo(...p2);g.stroke()}for(let i=0;i<24;i++){let n=i+seed,u=(t*.9+rnd(n+511))%1,x=sx+(rnd(n+14)-.5)*5.1,y=sy+(rnd(n+81)-.5)*4.7;if(x<.25||x>W-.25||y<.25||y>D-.25)continue;let p=P(x,y,.06+Math.sin(u*Math.PI)*.11);dot(...p,Math.max(.7,s*.034),`rgba(169,218,242,${active*(1-u)*.55})`)}}}

let next=t<1.2?'NORMAL OPERATION':t<1.65?'EQUIPMENT INCIDENT':t<2.45?'LOCALIZED FIRE':t<3.45?'ALARM ACTIVE':'PROTECTION SYSTEMS ACTIVE';if(status.textContent!==next)status.textContent=next;
}
function frame(now){raf=0;if(last!==null&&playing)elapsed+=Math.min(.05,(now-last)/1000);last=now;draw(elapsed);if(playing&&!document.hidden)raf=requestAnimationFrame(frame)}function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function checkCenterEntry(){entryRaf=0;if(started)return;const stage=root.querySelector('.fire-stage').getBoundingClientRect();const distance=stage.top+stage.height*.45-innerHeight/2;const crossed=lastCenterDistance!==null&&Math.sign(distance)!==Math.sign(lastCenterDistance);lastCenterDistance=distance;if(crossed){started=true;if(reducedMotion.matches)elapsed=5;else playing=true;schedule()}}
function queueCenterEntry(){if(!entryRaf&&!started)entryRaf=requestAnimationFrame(checkCenterEntry)}
lastCenterDistance=(()=>{const stage=root.querySelector('.fire-stage').getBoundingClientRect();return stage.top+stage.height*.45-innerHeight/2})();
addEventListener('scroll',queueCenterEntry,{passive:true});addEventListener('resize',schedule,{passive:true});document.addEventListener('visibilitychange',()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=null;if(!document.hidden)schedule()});schedule();})();