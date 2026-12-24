const {PI,cos,sin,min,max,abs,sqrt}=Math;
const TAU=PI*2;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function tile(size){
 const t=document.createElement('canvas');t.width=t.height=size;return t;
}
function ornament(kind){
 const tileImage=tile(224),c=tileImage.getContext('2d');
 c.translate(112,112);c.scale(2,2);c.lineCap='round';c.lineJoin='round';
 const gold='#ffbc42',ivory='#ffefcc',scarlet='#ff303b';
 function shape(path,color=gold,width=2.9,fill=null){
   let p=new Path2D(path);c.shadowBlur=9;c.shadowColor=color;
   if(fill){c.fillStyle=fill;c.fill(p)}
   c.setLineDash([]);c.lineWidth=width;c.strokeStyle=color;c.stroke(p);
   c.lineWidth=width*.82;c.setLineDash([.3,4]);c.strokeStyle=color===scarlet?'#ffada0':'#fffbe7';c.stroke(p);
   c.setLineDash([]);c.shadowBlur=0;
 }
 if(kind==='bow'){
   shape('M-3 0 C-50 -48 -55 18 -4 2 M3 0 C50 -48 55 18 4 2 M-2 4 Q-7 16 -21 35 M2 4 Q7 16 21 35',gold,3.6);
   shape('M0 -5a5 5 0 1 0 .1 0',ivory);
 }else if(kind==='bell'){
   shape('M-5 -25 Q-6 -37 0 -37 Q7 -37 5 -25 M-26 18 C-12 3 -25 -24 0 -25 C25 -24 12 3 26 18 Z',gold,3.6,'#452408c7');
   shape('M-28 19 Q0 27 28 19 M-6 26 Q0 38 6 26 M-12 6 L-10 -5',ivory,3);
 }else if(kind==='flake'){
   for(let i=0;i<6;i++){
     c.rotate(PI/3);shape('M0 0 V-38 M-9 -28 L0 -19 L9 -28 M-6 -35 L0 -29 L6 -35',ivory,2.7);
   }
 }else if(kind==='cane'){
   c.rotate(.32);let path='M10 35 V-18 A15 15 0 0 0 -20 -18';
   shape(path,ivory,12);
   c.setLineDash([8,8]);c.strokeStyle='#e62c23';c.lineWidth=10;c.lineCap='butt';c.stroke(new Path2D(path));
 }else if(kind==='ball'){
   const g=c.createRadialGradient(-10,-13,1,1,1,28);g.addColorStop(0,'#ffdd9f');g.addColorStop(.25,'#ff4c33');g.addColorStop(1,'#8e0621');
   shape('M-6 -26V-32H6V-26',gold,4);shape('M0 -26 A26 26 0 1 1 -.1 -26Z',scarlet,3,g);
   for(let i=0;i<58;i++){let r=sqrt(i/58)*24;c.fillStyle=i%3?'#ffa445':'#fff2be';c.fillRect(r*sin(i*2.4),r*cos(i*2.4),1.9,1.9)}
 }else{
   shape('M0 -37 L10 -11 L36 -11 L15 6 L22 33 L0 17 L-22 33 L-15 6 L-36 -11 L-10 -11 Z',gold,3.5);
 }
 return tileImage;
}
const tiles=Object.fromEntries(['bow','bell','cane','ball','flake','star'].map(k=>[k,ornament(k)]));
// Horizontal offsets and heights at the resting angle.
const mounts=[
 ['bow',.00,.195],['bell',-.174,.278],['ball',.17,.282],
 ['flake',-.052,.365],['star',.222,.425],['cane',-.208,.479],
 ['flake',.066,.528],['cane',.30,.574],['bow',-.286,.617],
 ['bell',.18,.672],['star',-.066,.697],['ball',-.42,.786],
 ['bell',.395,.806],['flake',-.192,.857],['bow',.104,.899]
].map(([kind,x,y],i)=>{
 x*=.885;const radius=max(abs(x)+.006,y*.45);
 const z=sqrt(radius**2-x*x);
 return {kind,x,y:y-z*.047,z,phase:i*2.39,s:kind==='ball'?.055:kind==='cane'?.079:.073};
});
export const sleigh=new Image();sleigh.src='assets/sleigh.webp';
function moonTexture(){
 const el=tile(360),g=el.getContext('2d');g.translate(180,180);
 const gradient=g.createRadialGradient(0,0,0,0,0,180);
 for(const [stop,color] of [[0,'#fff8dc'],[.33,'#ffe7b9'],[.358,'#fff1c9'],[.366,'#ffc37888'],[.48,'#ffbd703b'],[.70,'#e4a65d19'],[1,'#e4a65d00']])gradient.addColorStop(stop,color);
 g.fillStyle=gradient;g.fillRect(-180,-180,360,360);
 g.beginPath();g.arc(0,0,64,0,TAU);g.clip();
 for(let i=0;i<470;i++){
  const r=63*sqrt(i/470);g.beginPath();g.arc(r*sin(i*1.48),r*cos(i*1.48),1+7*sin(i*19)**2,0,TAU);
  g.fillStyle=i%3?'#d7873912':'#fff8d851';g.fill();
 }
 return el;
}
const moon=moonTexture();
export function nightSky(g,w,h,time,card=false){
 const phone=w<760,mx=w*(phone?.844:.865),my=max(phone?132:110,h*.167);
 const r=min(w*.084,h*.053,59);
 g.save();g.drawImage(moon,mx-r*2.5,my-r*2.5,r*5,r*5);
 const phase=card?-.9:reduced?0:((time+7.5)%22.5)-11;
 if(phase<7&&phase>-7&&sleigh.naturalWidth){
   const d=max(r*3.4,min(w*.19,100));
   const speed=(w*.46+d)/12;
   const x=mx+phase*speed,y=my-speed*phase*.24+4*sin(phase*1.5);
   g.globalAlpha=min(1,(phase+7)/2,(7-phase)/1.6);
   g.translate(x,y);g.rotate(-.24+.022*cos(phase*1.5));
   for(let i=0;i<95;i++){
     let a=i/95;g.fillStyle='rgba(255,197,98,'+((1-a)*.85)+')';
     g.beginPath();g.arc(-d*(.47+a*.93),d*(.105+sin(i*2.03)*a*.085+.06*a*a),.4+sin(i*7)**2,0,TAU);g.fill();
   }
   g.drawImage(sleigh,-d/2,-d*.164,d,d*.328);
 }
 g.restore();
}
export function decorate(c,{time,co,si,ct,st,unit,cx,topY,horizontal,breath,photos,mix,spin,rx,ry,center}){

 const occupied=[];
 c.save();c.globalCompositeOperation='source-over';
 for(const m of mounts){
  let z=m.z*co-m.x*si,visible=min(1,max(.14,.7+z*4));
  let size=max(26,min(unit*m.s,84))*(.97+z*.22);
  let x=cx+(m.x*co+m.z*si)*unit*horizontal*breath*(1+z*.166);
  let y=topY+unit*(m.y*ct+z*(st+.047));
  if(mix){
    const a=m.phase+spin+1.3+(reduced?0:.12*sin(time*.35+m.phase));
    const drift=reduced?0:.065*cos(time*.46+m.phase);
    const reach=.53+.32*sin(m.phase*2.8);
    x+=mix*(cx+rx*reach*sin(a)-x);
    y+=mix*(center+ry*(.71*cos(m.phase*1.45)+drift)-y);
    size*=1+mix*(.16*cos(a)-.19);
    visible+=mix*(.83+.17*cos(a)-visible);
  }
  const overlap=photos.some(p=>abs(p.x-x)<(p.size+size)*.48&&abs(p.y-y)<(p.size+size)*.53)
   ||occupied.some(p=>abs(p.x-x)<size*.65&&abs(p.y-y)<size*.67);
  if(!overlap)occupied.push({x,y});
  const swing=reduced?0:sin(m.phase+time*1.27);
  c.save();c.globalAlpha*=visible*(overlap?.10:1)*(.94+.06*swing);
  c.translate(x,y-size*.92);c.rotate(swing*(.065+.23*mix));c.save();c.globalAlpha*=1-mix;
  c.lineWidth=1;c.strokeStyle='#ffd07eaf';c.beginPath();c.moveTo(0,0);c.lineTo(0,size*.67);c.stroke();
  c.fillStyle='#fff5b5';c.beginPath();c.arc(0,0,1.6,0,TAU);c.fill();
  c.restore();c.drawImage(tiles[m.kind],-size*.5,size*.42,size,size);c.restore();
 }
 c.restore();
}
