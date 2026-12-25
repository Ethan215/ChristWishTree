const {PI,cos,sin,random,min,max,abs,hypot}=Math;
const tau=2*PI;
export function effects(canvas){
 const c=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let width,height,ratio,previous,flashes=[],dust=[],paths=[],rockets=[];
 function resize(W=innerWidth,H=innerHeight,D=min(2,devicePixelRatio||1)){
  width=W;height=H;ratio=D;
  canvas.width=width*ratio;canvas.height=height*ratio;c.setTransform(ratio,0,0,ratio,0,0);
 }
 resize();
 // Different depths use different fall speeds, drift, focus and scale.
 const snow=Array.from({length:440},(_,i)=>{
   const layer=i%12, depth=layer<6?0:layer<11?1:2;
   return {x:random(),y:random(),depth,size:[.65,1.5,3.1][depth]*(.76+random()*.65),
    v:[18,39,70][depth]*(.77+random()*.52),phase:i*3.19,flake:depth===2&&i%3!==0&&random()<.48};
 });
 function stamp(draw){
   const tile=document.createElement('canvas');tile.width=tile.height=96;
   const g=tile.getContext('2d');g.translate(48,48);draw(g);return tile;
 }
 const flake=stamp(g=>{
   g.strokeStyle='#e1f0ff';g.lineWidth=3.9;g.lineCap='round';
   for(let i=0;i<6;i++){
    g.rotate(PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-40);
    for(const y of [-16,-26]){g.moveTo(-8,y-7);g.lineTo(0,y);g.lineTo(8,y-7)}
    g.stroke();
   }
 });
 const soft=stamp(g=>{
   const grad=g.createRadialGradient(0,0,0,0,0,48);
   grad.addColorStop(0,'#fff');grad.addColorStop(.34,'#eef7ffed');grad.addColorStop(.65,'#dfedff65');grad.addColorStop(1,'#daeaff00');
   g.fillStyle=grad;g.fillRect(-48,-48,96,96);
 });
 const spark=stamp(g=>{
   const grad=g.createRadialGradient(0,0,0,0,0,47);
   grad.addColorStop(0,'#ffffff');grad.addColorStop(.14,'#ffdf8aba');grad.addColorStop(.4,'#ffb43b38');grad.addColorStop(1,'#72bdff00');
   g.fillStyle=grad;g.fillRect(-48,-48,96,96);
   for(let a=0;a<4;a++){
    g.rotate(PI/2);g.beginPath();g.moveTo(-6,0);g.quadraticCurveTo(-1,-4,0,-46);g.quadraticCurveTo(1,-4,6,0);g.fillStyle='#fff9deb0';g.fill();
   }
 });
 function gleam(x,y,r,alpha){
   c.globalAlpha=min(1,alpha);c.drawImage(spark,x-r,y-r,r*2,r*2);c.globalAlpha=1;
 }
 function endTrace(){previous=null}
 function trace(x,y){
   const t=performance.now()*.001,prev=previous;
   previous={x,y,t};
   if(reduced)return;
   // Start a fresh stroke after a pause, even if the browser sends sparse events.
   const join=prev && t-prev.t<.68;
   const dx=join?x-prev.x:0,dy=join?y-prev.y:0,d=hypot(dx,dy);
   if(join&&d<.5)return;
   const speed=join?min(1,d/max(.008,t-prev.t)/1150):0;
   const n=min(96,max(2,Math.ceil(d/3.2)));
   if(join)paths.push({x,y,t,life:.24+.51*speed,x0:prev.x,y0:prev.y});
   for(let i=0;i<n;i++){
     const k=i/n, lateral=(random()-.5)*30, spread=1+random()*4;
     const ux=dx/max(d,1),uy=dy/max(d,1);
     dust.push({x:x-k*dx+spread*(random()-.5),y:y-k*dy+spread*(random()-.5),
       vx:ux*10-uy*lateral,vy:uy*10+ux*lateral-9,t,r:.85+random()**2*1.85,
       life:.47+.77*speed+random()*.42,glint:random()<.13});
   }
   if(dust.length>540)dust.splice(0,dust.length-540);
 }
 function drawTrace(){
   if(!previous&&!paths.length&&!dust.length)return;
   const t=performance.now()*.001;
   c.save();c.lineCap='round';c.globalCompositeOperation='lighter';
   if(previous){
     const k=reduced?.46:max(0,1-(t-previous.t)/.46);
     if(k>0)gleam(previous.x,previous.y,reduced?10:19,k*.94);
   }
   paths=paths.filter(p=>{
     const f=1-(t-p.t)/p.life;if(f<=0)return false;
     line(p.x0,p.y0,p.x,p.y,'255,158,49',.12*f*f,8*f);
     line(p.x0,p.y0,p.x,p.y,'255,229,145',.85*f*f,2*f);
     return true;
   });
   dust=dust.filter(p=>{
     const u=t-p.t,f=1-u/p.life;if(f<=0)return false;
     const x=p.x+p.vx*u,y=p.y+p.vy*u+36*u*u;
     const r=p.r*Math.sqrt(f);
     point(x,y,r*2.4,'255,147,42',.17*f);
     point(x,y,r,'255,228,142',f);
     if(p.glint)gleam(x,y,4+11*f,f);
     return true;
   });
   c.restore();
 }
 const colors=['196,227,255','255,206,142','246,173,214','186,253,239','210,195,255'];
 function fire(x,y,index=0,delay=0,scale=1){
   const t=performance.now()/1000+delay;
   rockets.push({scale,x,y,t,life:reduced?.01:.54,color:colors[index%5]});
 }
 function burst(b,t){
   for(let i=0;i<125;i++){
     let a=tau*i/125+random()*.02,r=b.scale*(.34+random()*.66)*min(width*.27,height*.31);
     flashes.push({x:b.x,y:b.y,t,vx:r*cos(a),vy:r*sin(a),life:1.12+random()*.93,r:(random()*1.32+.52)*Math.sqrt(b.scale),color:i%6?b.color:'255,248,221'});
   }
 }
 function line(x0,y0,x,y,color,a,size){
   c.strokeStyle='rgba('+color+','+a+')';c.lineWidth=size;c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke();
 }
 function point(x,y,r,color,a){
   c.fillStyle='rgba('+color+','+a+')';c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 // Both canvases sample the same flakes at the same frame timestamp during the dissolve.
 function paintSnow(c,now){
   const t=now/1000;
   c.save();c.globalCompositeOperation='lighter';
   const count=min(snow.length,max(145,Math.round(width*height/2700)));
   for(let i=0;i<count;i++){
     const s=snow[i],dt=reduced?0:t;
     const y=(s.y*(height+40)+dt*s.v)%(height+40)-20;
     const x=(s.x*(width+100)+(2+1.38*sin(dt*.32)+.37*sin(dt*.81))*s.v+sin(dt*.9+s.phase)*(11+s.depth*9)+50)%(width+100)-50;
     const a=(.38+.113*s.depth)*(.86+.14*sin(dt*.8+s.phase));
     c.globalAlpha=a;
     if(s.flake){
       const r=s.size*2.35;
       c.save();c.translate(x,y);c.rotate(s.phase+dt*.56);c.drawImage(flake,-r,-r,r*2,r*2);c.restore();
     }else{
       const r=s.size*1.65;c.drawImage(soft,x-r,y-r,r*2,r*2);
     }
   }
   c.restore();
 }
 let lastShow=-1;
 function paint(now,time,card=false){
   let t=now/1000;
   c.clearRect(0,0,width,height);c.globalCompositeOperation='lighter';
   c.save();
   if(!reduced&&!card){
     const cycle=Math.floor(time/45),phase=time%45;
     if(phase>=26&&phase<27&&lastShow!==cycle){
       lastShow=cycle;
       const edge=cycle%2?.83:.17;
       fire(width*edge,height*.27,1,0,.48);
       fire(width*(1-edge),height*.21,0,.73,.35);
       fire(width*abs(edge-.07),height*.18,4,1.3,.29);
     }
     for(let i=0;i<5;i++){
       const u=(phase-12-i*.73)/1.22;
       if(u<0||u>1)continue;
       const dx=min(width*.34,height*.49),dy=dx*.59;
       const x=width*[.95,.44,.79,.35,.93][i]-u*dx,y=height*(.01+i*.024)+dy*u;
       const g=c.createLinearGradient(x,y,x+dx*.41,y-dy*.41);
       g.addColorStop(0,'#fff8de');g.addColorStop(1,'#aaccff00');
       c.globalAlpha=sin(PI*u);c.strokeStyle=g;c.lineWidth=1.45;
       c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*.41,y-dy*.41);c.stroke();
       gleam(x,y,10,sin(PI*u));
     }
   }
   paintSnow(c,now);
   c.restore();
   if(card)return;
   c.lineCap='round';
   rockets=rockets.filter(p=>{
     let u=(t-p.t)/p.life;if(u<0)return true;
     if(u>=1){burst(p,t);return false}
     const y=p.y+(height*(p.scale<1?.55:1)-p.y)*(1-u)**2;
     line(p.x,y+42,p.x,y,p.color,.38,1.1);point(p.x,y,2,p.color,1);return true;
   });
   flashes=flashes.filter(p=>{
     let u=t-p.t,f=1-u/p.life;if(f<=0)return false;
     let r=1-Math.exp(-2.75*u),g=42*u*u;
     const x=p.x+p.vx*r,y=p.y+p.vy*r+g;
     line(x-p.vx*(1-r)*.18,y-p.vy*(1-r)*.18-6*u,x,y,p.color,.56*f,p.r*.7);
     point(x,y,p.r,p.color,.95*f);point(x,y,p.r*2.7,p.color,.14*f);return true;
   });
 }
 return {resize,paintSnow,stroke:()=>paths.filter(p=>performance.now()*.001-p.t<.12).slice(-12),context:c,trace,endTrace,drawTrace,paint,gleam,fire,celebrate(){
  const narrow=width<700;
  [[.19,.32],[.81,.30],[.36,.25],[.69,.39],[.5,.24]].forEach(([x,y],i)=>fire(width*(narrow?.5+(x-.5)*.8:x),height*y,i,.34*i));
 }};
}
