import {wishes} from './wishes.js?v=9';
import {en,t,tr,toggle,translate} from './language.js';
import {nightSky,decorate,sleigh} from './festiveDecor.js';
import * as T from './lib/three.module.min.js';
import {effects} from './effects.js';
const $=id=>document.getElementById(id), stage=$('stage'), main=document.querySelector('main'),dialog=document.querySelector('dialog');
const sky=$('skyLayer').getContext('2d');
const fx=effects($('trail'));
const {sin,cos,min,max,abs,sqrt,PI}=Math, TAU=PI*2, clamp=(n,a,b)=>min(b,max(a,n));
let seed=13905;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const noise=()=>rand()+rand()+rand()-1.5;
const particles=[];
function dot(x,y,z,s,a,type=0){
  particles.push({x,y,z,s,a,type,phase:rand()*TAU,speed:1+rand()*2.5,dx:noise()*1.7,dy:noise()*1.4,delay:rand()*.42});
}
// Each bough is a curved spine with soft sprays and smaller lateral twigs.
const layers=[.072,.14,.225,.312,.405,.50,.604,.71,.822,.934];
layers.forEach((t,j)=>{
 const n=8+j,offset=j*2.4;
 for(let b=0;b<n;b++){
   const az=offset+(b+noise()*.26)*TAU/n;
   const length=(.029+t*.586)*(.98+noise()*.066);
   const rise=(.046+t*.146)*(1+noise()*.24);
   const bend=noise()*.165;
   const base=t-rise+noise()*.018;
   for(let q=0;q<111+length*810;q++){
     const u=rand()**.78, spread=(.002+length*.038)*(1.14-.85*u);
     const side=rand()<.5?-1:1;
     const twig=(q%4===0?0:rand()**1.25)*(.19*length)*sin(u*PI);
     const a=az+bend*u, r=length*u+twig*.46;
     const across=side*twig+noise()*spread;
     const x=r*sin(a)+across*cos(a),z=r*cos(a)-across*sin(a);
     const y=base+rise*(u*1.49-.51*u**5)+twig*.43+noise()*(spread+.006);
     dot(x,y,z,.62+rand()**3*1.92,.36+rand()*.61);
     const p=particles[particles.length-1];
     p.gold=u>.869+noise()*.095||p.phase<.14;
     if(p.gold)p.a*=1.41;
   }
 }
});
// Firefly lights tracing the curled rims of the branches in three dimensions.
for(const [j,t] of layers.entries()){
 const extent=.029+t*.586;
 const amount=110+j*53;
 for(let k=0;k<amount;k++){
   const a=rand()*TAU, u=.74+.26*rand();
   const r=extent*u*(.985+.035*sin((8+j)*a+.9*j));
   const y=t-(.046+t*.146)*(1-1.49*u+.51*u**5)+noise()*.009+.005*sin(a*7+j);
   dot(r*sin(a),y,r*cos(a),.66+rand()**2*1.47,.52+.47*rand());
   particles[particles.length-1].gold=true;
 }
}
for(let i=0;i<7100;i++){
 const t=sqrt(rand()),a=TAU*rand(),r=t*(.22+rand()*.37);
 dot(r*sin(a),t*.94+noise()*.046,r*cos(a),.52+rand()**3*1.55,.16+rand()*.46);
}
for(let i=0;i<1450;i++){
 const r=rand()*.58,a=rand()*TAU;
 dot(r*sin(a),.975+noise()*.017,r*cos(a),rand()*1.65+.5,rand()*.79);particles[particles.length-1].gold=i%4!==0;
}
// A floating star made of separate points, with a faintly defined rim.
const starY=-.069,starR=.054;
function vertex(i){const r=starR*(i%2?.45:1);return [r*sin(i*PI/5),-r*cos(i*PI/5)]}
for(let k=0;k<680;k++){
 const i=Math.floor(10*rand()),a=vertex(i),b=vertex(i+1),v=rand(),r=k<212?1:sqrt(rand());
 dot((a[0]*v+b[0]*(1-v))*r+noise()*.002,starY+(a[1]*v+b[1]*(1-v))*r+noise()*.002,noise()*.01,.7+rand()**3*1.84,.5+.5*rand(),1);
}
for(let k=0;k<370;k++)dot(rand(),rand(),0,.54+rand()**5*1.5,rand()*.64,2);
const palette=[[.05,.74,.265],[.19,1,.47],[.038,.49,.19],[.43,1,.6],[1,.63,.18],[1,.84,.41],[1,.56,.12],[.86,.93,1]];
const hues=particles.map((p,i)=>p.type===2?7:p.type===1?4+i%2:p.gold?4+i%3:i%4);
const rgb=new Float32Array(hues.flatMap(k=>palette[k]));
const inks=palette.map(col=>'rgb('+col.map(n=>Math.round(n*255)).join(',')+')');
const count=particles.length;
const coords=new Float32Array(count*3), looks=new Float32Array(count*2);
let renderer,ctx,camera,scene,material,mesh;
let w,h,unit,cx,topY,ratio,angle=.02,tilt=0,targetTilt=0,zoom=1,desired=1,velocity=0,time=0,pulse=-20,ignition=-20,hover=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let running=false;

// Keep each particle on the same path when reversing direction or resizing.
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
let spread=0,expanded=false,orbit=0;
const galaxy=particles.map((p,i)=>{
 const az=TAU*rand(), y=2*rand()-1, radial=sqrt(1-y*y);
 const r=.18+1.16*Math.cbrt(rand());
 return {x:r*radial*cos(az),y:y*r,z:r*radial*sin(az),
   lag:clamp((p.y+.1)*.16+rand()*.15,0,.33),spark:rand()**7};
});
function syncGalaxy(){
 $('galaxy').querySelector('span').textContent=expanded?t('聚合','Reform'):t('散开','Scatter');
 $('galaxy').setAttribute('aria-pressed',String(expanded));
 $('galaxy').title=expanded?t('聚回圣诞树','Reform the tree'):t('散成星空','Scatter into the stars');
 if(expanded)$('hint').textContent=t('拖动探索星空　✦　点击照片查看回忆','Drag to explore　✦　Tap a photo to view it');
}
$('galaxy').onclick=()=>{
 expanded=!expanded;
 if(expanded){pulse=time;if($('photos').hidden)notice(t('点「示例照片」或挂上自己的照片', 'Try Samples or add your photos'))}
 else translate();
 syncGalaxy();
};
function prepare(){
 let gl=stage.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true});
 if(!gl){ctx=stage.getContext('2d');return}
 renderer=new T.WebGLRenderer({canvas:stage,context:gl,alpha:true,antialias:false,premultipliedAlpha:true});
 renderer.setClearColor(0,0);
 camera=new T.OrthographicCamera(-1,1,1,-1,0,10);
 scene=new T.Scene();
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('tint',new T.BufferAttribute(rgb,3));
 geometry.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
 geometry.setAttribute('light',new T.BufferAttribute(looks,2).setUsage(T.DynamicDrawUsage));
 material=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{screenSize:{value:new T.Vector2()},dpi:{value:1}},
  vertexShader:`attribute vec2 light; attribute vec3 tint; varying vec3 hue;
   uniform vec2 screenSize; uniform float dpi; varying float alpha;
   void main(){gl_Position=vec4(position.xy/screenSize*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    gl_PointSize=max(2.,light.x*dpi*3.4);alpha=light.y;hue=tint;}`,
  fragmentShader:`varying vec3 hue; varying float alpha;
    void main(){float d=length(gl_PointCoord-.5)*2.;
    float p=1.-smoothstep(.105,.37,d)+.17*exp(-4.2*d);
    gl_FragColor=vec4(hue,p*alpha);}`
 });
 mesh=new T.Points(geometry,material);mesh.frustumCulled=false;scene.add(mesh);
}
prepare();
function resize(){
 w=innerWidth;h=innerHeight;ratio=min(2,devicePixelRatio||1);applySize();
}
function applySize(){
 fx.resize(w,h,ratio);
 sky.canvas.width=w*ratio;sky.canvas.height=h*ratio;sky.setTransform(ratio,0,0,ratio,0,0);
 if(renderer){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);material.uniforms.screenSize.value.set(w,h);material.uniforms.dpi.value=ratio}
 else{stage.width=w*ratio;stage.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)}
}
window.addEventListener('resize',resize);resize();
let selected=-1, personal=[],samples=false;
const removedSamples=new Set();
const photoCount=()=>personal.filter(Boolean).length;
let photoHidden=false;
// Tree ornaments and card exports use embedded images, even on a slow connection.
const thumbnails=JSON.parse($('samplesData').textContent);
const originals=new Map();
function loadOriginal(path){
 if(originals.has(path))return originals.get(path);
 const pending=(async()=>{
   for(const suffix of ['?v=9','?v=9&retry=1']){
     const original=new Image();
     original.src=path+suffix;
     try{await original.decode();return original}catch{}
   }
   originals.delete(path);
   return null;
 })();
 originals.set(path,pending);
 return pending;
}
const photos=[
 ['puppy','圣诞小狗',.271,-.15,-.09],['kitten','圣诞小猫',.352,.178,.12],
 ['reindeer','圣诞小驯鹿',.47,-.285,-.069],['fox','雪地狐狸',.504,.26,.128],
 ['cocoa','热巧克力',.63,-.153,.11],['bunny','礼物旁的小白兔',.697,.182,.142],
 ['cabin','雪中小屋',.804,-.371,-.115],['snow','雪人',.842,.372,.085]
,['cardinal','红雀',.398,.005,.075],['penguins','小企鹅',.553,-.103,-.07],
 ['cookie','姜饼人',.595,.121,.075],['gingerbread','姜饼屋',.745,-.055,-.11],
 ['mountain','山间日落',.865,-.205,.1],['gift','圣诞礼物',.901,.196,-.08]
].map(([name,alt,y,x,tilt],i)=>{
 const el=document.createElement('button'),img=new Image();
 const src='assets/'+name+'.jpg';img.src=thumbnails[src];img.alt=alt;el.className='print';el.append(img);el.title='查看示例照片';$('photos').append(el);
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});
 el.addEventListener('pointerleave',()=>hover=false);
 el.onclick=e=>{if(!dragged||!e.detail)openPhoto(i)};
 const r=max(abs(x)*.91,y*.44);x*=.87;
 return {x,y,z:sqrt(r*r-x*x),tilt,el,img,src,alt};
});
function shuffled(list){
 const copy=list.slice();
 for(let i=copy.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}
$('swap').onclick=()=>{
 const group=shuffled(photos.map(p=>[p.src,p.alt]));
 removedSamples.clear();
 photos.forEach((p,i)=>{[p.src,p.alt]=group[i];p.shown=false});
 showPhotos();
};
let closingPhoto=false;
function photoMotion(back,remove=false){
 const from=photos[selected].img.getBoundingClientRect();
 const to=$('big').getBoundingClientRect(),panel=dialog.getBoundingClientRect();
 const dx=from.left+from.width/2-to.left-to.width/2;
 const dy=from.top+from.height/2-to.top-to.height/2;
 const k=min(.9,from.width/max(1,to.width),from.height/max(1,to.height));
 dialog.style.transformOrigin=(to.left+to.width/2-panel.left)+'px '+(to.top+to.height/2-panel.top)+'px';
 const small={transform:'translate('+dx+'px,'+dy+'px) scale('+k+') rotate('+photos[selected].tilt+'rad)',opacity:.4};
 const full={transform:'none',opacity:1};
 const away={transform:'translateY(50px) scale(.72)',opacity:0};
 return dialog.animate(back?[full,remove?away:small]:[small,full],{
    duration:back?470:820,easing:'cubic-bezier(.22,.68,.22,1)',fill:'none'
 });
}
async function openPhoto(i){
 if(dialog.open||closingPhoto)return;
 selected=i;hover=false;
 const image=$('big'),photo=photos[i];
 const full=personal[i]?null:loadOriginal(photo.src);
 image.src=photo.img.src;image.alt=photo.img.alt;
 try{await image.decode()}catch{return}
 if(selected!==i||dialog.open||photos[i].el.hidden)return;
 dialog.showModal();
 if(!reduced)photoMotion(false);
 if(full){
   const original=await full;
   if(original&&dialog.open&&selected===i&&!closingPhoto)image.src=original.src;
 }
}
async function closePhoto(remove=false){
 if(closingPhoto||!dialog.open)return;
 closingPhoto=true;
 if(!reduced){
   for(const animation of dialog.getAnimations())animation.finish();
   dialog.classList.add('leaving');
   await photoMotion(true,remove).finished.catch(()=>{});
 }
 dialog.close();dialog.classList.remove('leaving');closingPhoto=false;
 if(remove)removePhoto();
 $('big').removeAttribute('src');
}
$('close').onclick=()=>closePhoto();
dialog.oncancel=e=>{e.preventDefault();closePhoto()};
dialog.onclick=e=>{if(e.target===dialog)closePhoto()};
function showPhotos(){
 const n=photoCount(),visible=!photoHidden&&(samples||n>0);
 let order=0;
 photos.forEach((p,i)=>{
   const show=visible&&(n?!!personal[i]:!removedSamples.has(i));
   const src=personal[i]||thumbnails[p.src];
   const enter=show&&(p.el.hidden||!p.shown||p.img.getAttribute("src")!==src);
   p.el.hidden=!show;p.shown=show;
   if(!show){if(!personal[i]&&p.img.getAttribute("src")!==src)p.img.src=src;p.img.getAnimations().forEach(a=>a.cancel());return}
   p.el.title=t('点击查看或取下照片','View or remove photo');
   if(p.img.getAttribute("src")!==src)p.img.src=src;
   p.img.alt=n?t('我的照片 ','My photo ')+(i+1):tr(p.alt);
   if(enter&&!n)loadOriginal(p.src);
   if(enter&&!reduced){
     const side=i%2?1:-1;
     p.img.animate([
       {opacity:0,transform:'translateY(-14px) rotate('+side*8+'deg) scale(.12)'},
       {opacity:1,transform:'translateY(1px) rotate('+side*-3+'deg) scale(1.035)',offset:.78},
       {opacity:1,transform:'translateY(-1px) rotate('+side*1+'deg) scale(.995)',offset:.92},
       {opacity:1,transform:'none'}
     ],{duration:1350,delay:order++*175,easing:'cubic-bezier(.32,.13,.26,1)',fill:'backwards'});
   }
 });
 $('swap').hidden=!samples||!!n;
 $('photos').hidden=!visible;
 $('examples').querySelector('span').textContent=n?(photoHidden?t('显示照片','Show photos'):t('照片 ','Photos ')+n+'/14'):samples?t('隐藏示例','Hide'):t('示例照片','Samples');
 $('examples').setAttribute('aria-pressed',String(visible));
}
$('examples').onclick=()=>{
 if(photoCount())photoHidden=!photoHidden;
 else{samples=!samples;photoHidden=false;removedSamples.clear()}
 showPhotos();
 if(samples)notice('点击照片可以放大或取下');
};
let timer;
function notice(msg){clearTimeout(timer);$('notice').textContent=tr(msg);timer=setTimeout(()=>$('notice').textContent='',3500)}
function save(){
 try{localStorage.setItem('festivePhotos',JSON.stringify(personal))}
 catch{notice('浏览器空间不足，本次更改未保存')}
 showPhotos();
}
try{personal=JSON.parse(localStorage.getItem('festivePhotos')||localStorage.getItem('silverPhotos')||'[]')}catch{}
showPhotos();
$('add').onclick=()=>{
 if(photoCount()>=14){notice(t('最多挂 14 张，点击照片可以取下','Up to 14 photos. Tap one to remove it.'));return}
 $('files').click()
};
$('files').onchange=async e=>{
 let files=Array.from(e.target.files),failed=0,added=0;
 $('add').disabled=true;
 for(const file of files){
   if(photoCount()>=14)break;
   let url=URL.createObjectURL(file);
   try{
    const image=new Image();image.src=url;await image.decode();
    const ratio=min(1,960/max(image.width,image.height));
    const canvas=document.createElement('canvas');canvas.width=max(1,Math.round(image.width*ratio));canvas.height=max(1,Math.round(image.height*ratio));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    const slot=personal.findIndex(item=>!item);personal[slot<0?personal.length:slot]=canvas.toDataURL('image/jpeg',.78);added++;
   }catch{failed++}finally{URL.revokeObjectURL(url)}
 }
 e.target.value='';$('add').disabled=false;if(added){samples=false;photoHidden=false;}
 notice(failed?'有照片无法读取，请试试 JPG 或 PNG':added<files.length?t('最多挂 14 张，已挂上前 '+added+' 张','Added '+added+' photos. Limit reached.'):'照片仅保存在本机，点击照片可以取下');
 save();
};
$('remove').onclick=()=>closePhoto(true);
function removePhoto(){
 if(personal[selected]){
   personal[selected]=null;
   if(!photoCount())personal=[];
   save();
 }else{
   removedSamples.add(selected);
   if(removedSamples.size===photos.length)samples=false;
   showPhotos();
 }
 notice('已取下照片');};
$('fire').onclick=()=>fx.celebrate();
stage.ondblclick=e=>fx.fire(e.clientX,e.clientY);

const fingers=new Map();
let dragged=false,px,py,lastMove=0,distance=0;
function scaleTo(z){desired=clamp(z,.65,globe?1.07:2.1);$('reset').textContent=Math.round(desired*100)+'%'}
function pinch(){let [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
main.onpointerdown=e=>{
 if(e.button!==0)return;
 e.target.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 px=e.clientX;py=e.clientY;velocity=0;lastMove=e.timeStamp;dragged=fingers.size>1;
 if(fingers.size===2)distance=pinch();
};
main.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return;
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(fingers.size>1){const d=pinch();if(distance>1)scaleTo(desired*d/distance);distance=d;return}
 const dx=e.clientX-px,dy=e.clientY-py;
 if(!dragged&&abs(dx)+abs(dy)<4)return;
 dragged=true;
 let d=dx*4/unit;angle+=d;
 targetTilt=clamp(targetTilt-dy/unit*(1+spread*.3),-.31,.31);
 velocity=clamp(d*1000/max(14,e.timeStamp-lastMove),-2,2);
 lastMove=e.timeStamp;px=e.clientX;py=e.clientY;
};
main.onpointerup=main.onpointercancel=e=>{
 fingers.delete(e.pointerId);if(e.timeStamp-lastMove>95)velocity=0;
 if(fingers.size){const p=fingers.values().next().value;px=p.x;py=p.y}
 if(e.pointerType==='touch')fx.endTrace();
};
// Keep tracing across buttons, ornaments and photos without moving the tree.
window.addEventListener('pointermove',e=>{
 if(dialog.open||$("wishBox").open||$("post").open||!e.isPrimary||fingers.size>1){fx.endTrace();return}
 fx.trace(e.clientX,e.clientY);
},{capture:true,passive:true});
document.documentElement.addEventListener('pointerleave',fx.endTrace);
window.addEventListener('blur',fx.endTrace);

main.addEventListener('wheel',e=>{e.preventDefault();scaleTo(desired*Math.exp(-.001*e.deltaY))},{passive:false});
$('minus').onclick=()=>scaleTo(desired-.1);$('plus').onclick=()=>scaleTo(desired+.1);
$('reset').onclick=()=>{scaleTo(1);targetTilt=angle=velocity=0};
$('star').onclick=()=>{if(!dragged)ignition=time};
function label(el,str){el.title=str;el.setAttribute('aria-label',str)}
function syncMotion(){
 label($('motion'),running?t('暂停旋转','Pause rotation'):t('开始旋转','Start rotation'));
 $('motion').dataset.caption=running?t('暂停旋转','Pause spin'):t('开始旋转','Rotate');
 $('motion').querySelector('path').setAttribute('d',running?'M8 5v14M16 5v14':'M7 5 18 12 7 19Z');
}
syncMotion();
$('motion').onclick=()=>{running=!running;velocity=0;syncMotion()};
if(matchMedia('(pointer:coarse)').matches)$('zoomHint').textContent='双指缩放';
stage.onkeydown=e=>{
 if(e.key==='ArrowLeft')angle-=.16;
 if(e.key==='ArrowRight')angle+=.16;
 if(e.key===' '){e.preventDefault();$('motion').click()}
};

let audio,level,track,meter,signal,beat=0,average=.05;
function listen(dt){
 let target=0;
 if(track&&audio.state==='running'&&!reduced){
   meter.getFloatTimeDomainData(signal);
   let sum=0;
   for(const sample of signal)sum+=sample*sample;
   const rms=sqrt(sum/signal.length);
   average+=(rms-average)*min(1,dt*1.6);
   target=clamp((rms/max(.002,average)-.63)*.84,0,1);
 }
 beat+=(target-beat)*min(1,dt*(target>beat?19:5));
}
$('volume').oninput=e=>{if(level)level.gain.value=e.target.value/100};
const sound=$('sound');
let loading,wantMusic=true;
function syncSound(){
 const active=!!track&&audio.state==='running'&&wantMusic;
 $('volume').hidden=!active;
 label(sound,active?t('暂停音乐','Pause music'):t('播放音乐','Play music'));
 sound.dataset.caption=active?t('暂停音乐','Pause music'):t('播放音乐','Play music');
 sound.setAttribute('aria-pressed',String(active));
}
function startMusic(){
 if(!wantMusic||track&&audio.state==='running')return;
 try{
   if(!audio){
     audio=new AudioContext();level=audio.createGain();level.gain.value=$('volume').value/100;
     meter=audio.createAnalyser();meter.fftSize=2048;signal=new Float32Array(meter.fftSize);
     level.connect(meter);meter.connect(audio.destination);audio.onstatechange=syncSound;
   }
   // A blocked resume may stay pending until a trusted input event.
   if(audio.state!=='running')audio.resume().then(syncSound).catch(syncSound);
   if(!loading&&!track)loading=fetch('assets/carol.mp3').then(response=>{
     if(!response.ok)throw Error('Music unavailable');
     return response.arrayBuffer();
   }).then(bytes=>audio.decodeAudioData(bytes)).then(buffer=>{
     track=audio.createBufferSource();track.buffer=buffer;track.loop=true;
     track.connect(level);track.start();syncSound();
   }).catch(()=>{loading=null;wantMusic=false;notice('音乐加载失败，点击音符重试')});
 }catch{wantMusic=false;notice('当前浏览器暂时无法播放音乐')}
}
sound.onclick=()=>{
 if(track&&audio.state==='running'&&wantMusic){
   wantMusic=false;audio.suspend().then(syncSound);
 }else{wantMusic=true;startMusic()}
};
for(const type of ['pointerdown','touchend','keydown','click']){
 window.addEventListener(type,e=>{
   if(!sound.contains(e.target)&&wantMusic&&audio?.state!=='running')startMusic();
 },{capture:true,passive:true});
}
startMusic();
let last=performance.now();
function frame(now){
 requestAnimationFrame(frame);
 if(dialog.open||$("wishBox").open||$("post").open||document.hidden){last=now;return}
 let dt=min(.5,(now-last)*.001);
 if(dt<.014)return;
 last=now;time+=dt;listen(dt);
 if(!fingers.size&&!hover){
   angle+=((running?.10472:0)+velocity)*dt;
   velocity*=Math.exp(-3.85*dt);
 }
 tilt+=(targetTilt-tilt)*min(1,dt*10);
 zoom+=(desired-zoom)*min(1,dt*10);
 const prior=spread;
 spread=reduced?Number(expanded):clamp(spread+(expanded?dt:-dt)/2.45,0,1);
 if(spread===0&&prior>0)pulse=time;
 if(!reduced&&!hover&&!fingers.size)orbit+=dt*spread;
 render(now);
}
const lit=new Float32Array(count).fill(-1);
let globe=false;
function globeLabel(){
 $('globe').setAttribute('aria-pressed',String(globe));
 $('globe').querySelector('span').textContent=globe?t('退出球景','Exit globe'):t('水晶球','Globe');
}
let oldSpin=false;
$('globe').onclick=()=>{
 globe=!globe;
 if(globe){oldSpin=running;running=!reduced}else running=oldSpin;
 velocity=0;desired=zoom=1;scaleTo(1);syncMotion();globeLabel();
};
function spiral(c,fade,age,horizontal){
 const clock=reduced?0:time;
 const boost=smooth(age/.8)*(1-smooth((age-8)/2.2));
 const strength=fade*(1.03+.09*boost),size=clamp(unit/630,.57,1.65);
 c.save();c.globalCompositeOperation='lighter';
 // A winding stream with a moving crest and sparse sparks along the edges.
 for(let i=0;i<1840;i++){
   const u=(i/1840+clock/14)%1;
   const theta=TAU*(4.12*u-clock/6.5)+angle*.35;
   const front=cos(theta),side=sin(theta);
   const scatter=sin(i*34.12)*cos(i*7.313);
   const r=(.016+.673*u)*horizontal;
   if(front<-.54&&u>.055)continue;
   const x=cx+unit*(r*side+.011*scatter);
   const y=topY+unit*(-.069+1.036*u+r*front*.105+scatter*.016);
   const crest=(.5+.5*cos(TAU*(u-clock/10)))**9;
   const twinkle=.5+.5*sin(i*72.71+clock*2.35);
   const light=strength*smooth((front+.54)/.63)*smooth((1-u)/.049)*(.35+.57*twinkle+.3*crest);
   if(i%3===0){
     c.globalAlpha=min(.24,light*.23);
     c.fillStyle='#ff781a';c.beginPath();c.arc(x,y,4.2*size,0,TAU);c.fill();
   }
   c.fillStyle=i%4?'#ff9e38':'#fffbea';
   c.globalAlpha=min(1,light);
   const radius=size*(.67+.89*twinkle+.66*crest+(i%13===0?.75:0));
   c.beginPath();c.arc(x,y,radius,0,TAU);c.fill();
   if(i%31===0)fx.gleam(x,y,size*(7+8*twinkle+8*crest),light);
 }
 if(age>=0&&age<10&&!reduced){
   // A single head follows the helix. Each trailing mote lags along that same curve.
   c.globalCompositeOperation='source-over';
   for(let j=245;j>=0;j--){
     const lag=j/245,u=age/8.2-lag*.17;
     if(u<0||u>1)continue;
     const theta=TAU*(4.12*u-clock/6.5)+angle*.35;
     const r=(.016+.673*u)*horizontal,front=cos(theta);
     const x=cx+unit*(r*sin(theta)+.013*lag*sin(j*3.4));
     const y=topY+unit*(-.069+1.036*u+r*front*.105+.017*lag*cos(j*1.33));
     const a=fade*(1-lag)**1.6*(.32+.68*smooth((front+.8)/.88));
     if(j%5===0){
       c.globalAlpha=.34*a;c.fillStyle='#eb690f';
       c.beginPath();c.arc(x,y,size*(7-4*lag),0,TAU);c.fill();
     }
     c.globalAlpha=a;c.fillStyle=j%4?'#ffb041':'#fffbeb';
     c.beginPath();c.arc(x,y,size*(1.1+1.4*(1-lag)),0,TAU);c.fill();
     if(j%39===0)fx.gleam(x,y,size*(j===0?34:15),a);
   }
 }
 c.restore();
}
function crystal(c,x,y,r){
 c.save();c.globalCompositeOperation='source-over';c.translate(x,y);c.scale(r,r);
 const ellipse=(x,y,a,b,fill)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=fill;c.fill()};
 const gradient=(g,stops)=>{for(const [t,col] of stops)g.addColorStop(t,col);return g};
 ellipse(0,1.075,.83,.087,'#0106199c');
 const metal=gradient(c.createLinearGradient(-.68,0,.68,0),[[0,'#573217'],[.08,'#bc8144'],[.16,'#fff1bc'],[.32,'#ac692d'],[.52,'#ffdc89'],[.74,'#955121'],[.92,'#ffe1a0'],[1,'#654226']]);
 const navy=gradient(c.createLinearGradient(-.66,0,.66,0),[[0,'#090e19'],[.18,'#234153'],[.4,'#102338'],[.76,'#142835'],[1,'#060c1a']]);
 c.save();c.beginPath();c.arc(0,0,1,0,TAU);c.clip();
 const glass=gradient(c.createRadialGradient(0,-.03,.16,0,0,1),[[0,'#b5faff00'],[.61,'#8cdfff04'],[.83,'#8cdfff15'],[.93,'#afeaff48'],[.97,'#40648269'],[1,'#cdf8ffbf']]);
 c.fillStyle=glass;c.fillRect(-1,-1,2,2);
 ellipse(0,.806,.83,.175,'#83a9c4cc');ellipse(.04,.763,.714,.128,'#deeffff2');
 ellipse(-.21,.74,.48,.11,'#f4faff');
 for(let i=0;i<350;i++){
   const x=.58*sin(i*28.2),y=.736+.058*sin(i*1.7)*cos(i*4);
   ellipse(x,y,.002,.002,i%2?'#81a8ce70':'#ffffff');
 }
 for(let i=0;i<112;i++){
   const a=i*2.4,px=.99*sin(a),py=reduced?sin(i*12):((i*.618+time*(.019+.005*cos(i)))%1)*1.92-1;
   if(py<.7)ellipse(px+.025*sin(i+time*.5),py,.002+i%4*.001,.002+i%4*.001,'#eaf8ffc9');
 }
 c.restore();
 function arc(a,b,rad,width,color){
   c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.arc(0,0,rad,a,b);c.stroke();
 }
 arc(0,TAU,.995,.005,'#dbf8ffb0');arc(3.46,4.48,.954,.013,'#e4fbff92');
 arc(3.79,4.19,.899,.047,'#f3ffff79');arc(3.57,3.69,.9,.026,'#ffffffa8');
 arc(5.31,6.41,.975,.016,'#ffffffb0');arc(.18,.59,.933,.026,'#c1e8ff69');
 arc(2.55,3.19,.961,.009,'#ffffffb0');
 ellipse(0,.828,.633,.077,metal);
 c.fillStyle=metal;c.fillRect(-.63,.828,1.26,.052);ellipse(0,.88,.63,.073,metal);
 c.fillStyle=navy;c.fillRect(-.602,.875,1.204,.164);ellipse(0,1.029,.67,.073,metal);
 c.fillStyle=metal;c.fillRect(-.67,1.017,1.34,.04);ellipse(0,1.057,.67,.065,metal);
 ellipse(0,1.01,.62,.059,navy);ellipse(0,.868,.602,.06,navy);

 c.fillStyle='#ffdf9d';c.textAlign='center';c.font='italic 0.082px Georgia,serif';
 c.scale(.001,.001);c.font='italic 80px Georgia,serif';c.fillText('✧   Christ wish tree   ✧',0,997,985);
 c.restore();
}

function render(now,card=false){
 fx.paint(now,time,card);sky.clearRect(0,0,w,h);nightSky(sky,w,h,time,card);
 const path=card?[]:fx.stroke();
 const phone=w<=760&&h>525,land=h<=525;
 const top=card?87:phone?max(68,w*.148):h*.032,bottom=card?h-114:land?h-10:h-(phone?107:76);
 const inside=card?theme===2:globe;
 const R=min(w*.458,(bottom-top)*.44)*(inside?min(zoom,1.07):1);
 const gy=(top+bottom)/2-.06*R;
 const natural=min((bottom-top)/1.115,w*(phone?1.55:.91));
 // One slow cycle of expansion, anchored near the lake to keep the tree grounded.
 const inhale=reduced?0:sin(time*TAU/6.4);
 const lift=inhale;
 unit=natural*zoom*(1+.016*lift);cx=w/2;topY=(bottom+top)/2-.432*unit-.005*lift*natural;
 if(inside){unit=1.315*R*(1+.009*lift);topY=gy-.723*R}
 const scale=clamp(unit/650,inside?.45:.72,1.7), horizontal=inside?.89:min(1.16,w*.827/natural)*(1+.015*lift);
 const co=cos(angle),si=sin(angle),ct=cos(tilt),st=sin(tilt);
 const pulseAge=time-pulse,breath=1+.006*lift;
 const ripple=reduced?10:((time+9)%12)/2.75-.12;
 const crown=reduced?.5:.5+.5*cos(time*TAU/6.8);
 const anchor=topY+unit*starY;
 const phase=card?Number(expanded):spread,mix=smooth(phase);
 const center=inside?gy-.07*R:(bottom+top)/2;
 const rx=inside?R*.93:w*.49*zoom,ry=inside?R*.91:(bottom-top)*.51*zoom;
 const spin=angle,cs=cos(spin),ss=sin(spin),cp=cos(tilt*1.64),sp=sin(tilt*1.64);
 if(!card)$('star').hidden=phase>.1;
 if(phase>0){
   const c=fx.context;
   c.save();c.translate(cx,center);c.scale(rx,ry);
   const mist=c.createRadialGradient(0,0,0,0,0,1.2);
   mist.addColorStop(0,'#0c675442');mist.addColorStop(.65,'#16474022');mist.addColorStop(1,'#19295700');
   c.globalAlpha=mix;c.fillStyle=mist;c.fillRect(-1.2,-1.2,2.4,2.4);c.restore();
 }
 if(phase<.32){
   fx.gleam(cx,anchor,unit*(.080+crown*.018),(.38+crown*.23)*(1-smooth(phase/.32)));
   spiral(fx.context,1-smooth(phase/.32),time-ignition,horizontal);
 }
 const starSize=max(unit*.14,44);
 if(!card)$('star').style.cssText='width:'+starSize+'px;height:'+starSize+'px;transform:translate('+(cx-starSize/2)+'px,'+(topY+unit*starY-starSize/2)+'px)';
 if(ctx){ctx.clearRect(0,0,w,h);ctx.fillStyle='#deedff';ctx.globalCompositeOperation='lighter'}
 for(let i=0;i<count;i++){
  const p=particles[i],star=p.type===1;
  let x,y,depth=1,light=1;
  if(p.type===2){x=p.x*w;y=p.y*h}
  else{
   let near=p.z*co-p.x*si;
   depth=star?1:1+near*.166;
   const t=star?starY+(p.y-starY)*breath:p.y*ct+near*st;
   const turn=star?p.x:(p.x*co+p.z*si)*depth*breath;
   x=cx+unit*turn*horizontal;y=topY+unit*(t+near*.047);

   

   const wave=abs(pulseAge*.255-p.y-.08);
   light=star?1.56+.58*crown:clamp(.82+near*1.29+.08*lift,.18,1.43);
   if(!star&&!card&&mix<.6){
     for(let j=path.length-1;j>=0;j--){
       const a=path[j],dx=a.x-a.x0,dy=a.y-a.y0;
       if(abs(x-a.x)>abs(dx)+23||abs(y-a.y)>abs(dy)+23)continue;
       const k=clamp(((x-a.x0)*dx+(y-a.y0)*dy)/(dx*dx+dy*dy||1),0,1);
       const d=(x-a.x0-k*dx)**2+(y-a.y0-k*dy)**2;
       if(d<484){lit[i]=time+sqrt(d)*.005;break}
     }
     const age=time-lit[i];
     if(age>=0&&age<.65){
       const glow=(1-age/.65)**2;
       light+=glow*1.55;depth+=glow*.52;
       if(i%29===0)fx.gleam(x,y,9*glow,glow*.7);
     }
   }
   if(p.gold||star){light+=beat*.78;depth+=beat*.17}
   else light+=beat*.14;
   const shimmer=max(0,1-abs(ripple-p.y)/.12);
   if(shimmer>0){light+=.39*shimmer;depth+=.12*shimmer}
   if(wave<.145){const energy=1-wave/.145;light+=energy*.55;depth+=energy*.21}
   if(!reduced){
    const motion=sin(time*.8+p.phase);
    x+=motion*(star?.3:1.15);y+=cos(time*.67+p.phase)*(star?.3:1.35);

   }
  }
  let blend=0;
  const a=galaxy[i];
  if(mix>0&&p.type!==2){
    blend=smooth(((card?Number(expanded):spread)-a.lag)/.65);
    const z=a.z*cs-a.x*ss, forward=z*cp-a.y*sp;
    const perspective=1/(1-.32*forward);
    const burst=blend*(1+.48*(1-blend)**2);
    x+=burst*(cx+rx*(a.x*cs+a.z*ss)*perspective-x);
    y+=burst*(center+ry*(a.y*cp+z*sp)*perspective-y);
    light+=blend*((.47+1.56*a.spark)*perspective-light)+blend*(1-blend)*a.spark*3;
    depth+=blend*((.81+.77*a.spark)*perspective-depth);
  }
  if(inside&&p.type!==2&&Math.hypot(x-cx,y-gy)>R*.98)light=0;
  const phase=sin(p.phase+time*p.speed*1.49);
  const flash=reduced?.82:star?.87+.25*phase:.78+.52*phase;
  if(!reduced&&p.type===0&&i%66===0&&(blend<.6||a.spark>.066)&&phase>.76){
    const shine=(phase-.76)/.24;
    fx.gleam(x,y,scale*(4+shine*(5+3*p.s)),shine*shine*.82);
  }
  let alpha=p.a*flash*light*(1-blend*(.42-.36*a.spark));

  let size=p.s*scale*depth*(p.type===0?1.36:star?1.13:1)*(1-blend*(.15-.14*a.spark));
  if(ctx){
   ctx.fillStyle=inks[hues[i]];
   ctx.globalAlpha=min(1,alpha);ctx.fillRect(x-size/2,y-size/2,size,size);
   if(alpha>.53&&size>1.35){ctx.globalAlpha=alpha*.072;ctx.fillRect(x-size*1.48,y-size*1.48,size*2.96,size*2.96)}
  }else{
   coords[3*i]=x;coords[3*i+1]=y;
   looks[2*i]=size;looks[2*i+1]=alpha;
  }
 }
 if(renderer){
  mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.light.needsUpdate=true;
  renderer.render(scene,camera);
 }
 const activePhotos=[];
 for(const [i,p] of photos.entries()){
  if(p.el.hidden)continue;
  const v=p.z*co-p.x*si,front=clamp((v+.24)*3.5,.23,1);
  let x=cx+unit*horizontal*breath*(p.x*co+p.z*si)*(1+v*.166),y=topY+unit*(ct*p.y+v*(st+.047));

  let size=clamp(unit*.065,inside?20:phone?30:35,69)*(1+v*.36);
  const m=smooth((phase-.08-i*.012)/.75);
  let layer=v;
  if(m>0){
    const latitude=([1,11,4,9,6,13,0,8,3,12,5,10,2,7][i]-6.5)*.116;
    const a=spin+i*2.4-.85;
    const ring=sqrt(1-latitude*latitude)*.76;
    const z=ring*cos(a),near=z*cp-latitude*sp;
    const perspective=1/(1-.38*near);
    const sway=reduced?0:sin(orbit*.64+i*2.5)*.019;
    const endX=cx+rx*(ring*sin(a)+sway)*perspective*(phone?.91:.89);
    const endY=center+ry*(latitude*cp+z*sp+sway)*perspective*.80;
    x+=m*(endX-x);y+=m*(endY-y);
    size+=m*((inside?clamp(.155*R,26,54):clamp(min(w,h)*.085,36,75))*perspective*clamp(zoom,.85,1.45)-size);
    layer+=m*(near-layer);
    if(!reduced&&m<1)fx.gleam(x,y,size*1.23,Math.sin(m*PI)**6*.84);
  }
  if(m>0||card){
    for(const other of activePhotos){
      const dx=x-other.x,dy=y-other.y,dist=Math.hypot(dx,dy);
      const gap=(size+other.size)*.55+6;
      if(dist<gap){
        const push=(card?1:m)*(gap-dist);
        x+=push*dx/max(dist,1);y+=push*(dist<1?1:dy/dist);
      }
    }
  }
  if(card){x=clamp(x,45,w-45);y=clamp(y,120,790)}
  if(inside){
    y=min(y,gy+.57*R);
    const shrink=min(1,(R*.94-size*.61)/(Math.hypot(x-cx,y-gy)||1));
    x=cx+(x-cx)*shrink;y=gy+(y-gy)*shrink;
  }
  if(!$('photos').hidden)activePhotos.push({x,y,size,img:p.img,rotation:p.tilt,v:layer});
  if(card)continue;
  const s=p.el.style;
  p.el.style.setProperty('--round','50%');
  p.el.style.setProperty('--shine',m);
  s.transform='translate3d('+(x-56)+'px,'+(y-56)+'px,0) rotate('+(p.tilt*(1-m))+'rad) scale('+size/112+')';
  s.opacity=1-(1-m)*.65*(1-front)-m*.15*max(0,-layer);
  s.zIndex=Math.round(100+layer*85);
  s.pointerEvents='auto';
 }
 if(card){
   // Separate the projected photos on the portrait card, including frame corners.
   for(let k=0;k<36;k++)for(const [i,a] of activePhotos.entries()){
     for(let j=0;j<i;j++){
       const b=activePhotos[j],dx=a.x-b.x,dy=a.y-b.y;
       const gap=.55*(a.size+b.size)+10;
       if(abs(dx)<gap&&abs(dy)<gap){
         if(abs(dx)>abs(dy)){
           const move=Math.sign(dx)*(gap-abs(dx))*.5;a.x+=move;b.x-=move;
         }else{
           const move=(dy<0?-1:1)*(gap-abs(dy))*.5;a.y+=move;b.y-=move;
         }
       }
     }
     const margin=a.size*.62+23;
     a.x=clamp(a.x,margin,w-margin);
     a.y=clamp(a.y,a.x>465?225+margin:78+margin,831-margin);
     if(inside){
       a.y=min(a.y,gy+.56*R);
       const shrink=min(1,(R*.95-margin)/(Math.hypot(a.x-cx,a.y-gy)||1));
       a.x=cx+(a.x-cx)*shrink;a.y=gy+(a.y-gy)*shrink;
     }
   }
 }
 {fx.context.save();
 if(inside){const c=fx.context;c.beginPath();c.arc(cx,gy,R*.98,0,TAU);c.clip()}
 decorate(fx.context,{time,co,si,ct,st,unit,cx,topY,horizontal,breath,photos:activePhotos,mix,spin,rx,ry,center});
 fx.context.restore()}
 if(inside)crystal(fx.context,cx,gy,R);
 if(card)return activePhotos;
 fx.drawTrace();
}
requestAnimationFrame(frame);

const box=$('wishBox'),post=$('post'),words=$('words');
let bag=[],lastWish=-1,cardWish=-1;
try{
 const saved=JSON.parse(localStorage.getItem('wishBag9'));
 if(saved&&Array.isArray(saved.bag)&&saved.bag.every(i=>Number.isInteger(i)&&wishes[i])){
   bag=saved.bag;lastWish=saved.lastWish;
 }
}catch{}
function pick(){
 if(!bag.length){
   bag=shuffled(wishes.map((_,i)=>i));
   if(bag.at(-1)===lastWish)bag.reverse();
 }
 lastWish=bag.pop();
 try{localStorage.setItem('wishBag9',JSON.stringify({bag,lastWish}))}catch{}
 const out=$('wishText');
 out.textContent=wishes[lastWish][Number(en)];
 if(!reduced)out.animate([{opacity:0,transform:'translateY(9px) scale(.93)'},{opacity:1,transform:'none'}],{duration:500,easing:'ease-out'});
}
function focusLabel(){
 const on=document.body.classList.contains('quiet');
 $('focusMode').setAttribute('aria-pressed',String(on));
 $('focusMode').querySelector('span').textContent=on?t('退出','Exit'):t('沉浸','Focus');
}
$('focusMode').onclick=()=>{document.body.classList.toggle('quiet');focusLabel()};
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('quiet')&&!document.querySelector('dialog[open]'))$('focusMode').click()
});
function editorLabels(){
 globeLabel();
 focusLabel();
 $('sceneName').textContent=expanded?t('星空贺卡','Starry night'):t('圣诞树贺卡','Christmas tree');
 for(const b of post.querySelectorAll('[data-cn]'))b.textContent=t(b.dataset.cn,b.dataset.en);
 for(const [id,txt] of [['recipient',t('收件人','To')],['sender',t('署名','From')]]){
  $(id).placeholder=txt;$(id).setAttribute('aria-label',txt)
 }
}
function language(){
 editorLabels();
 translate();syncGalaxy();syncMotion();syncSound();showPhotos();$('notice').textContent='';
 for(const button of document.querySelectorAll('.switchLang')){
   button.textContent=$('lang').textContent;
   button.title=$('lang').title;
 }
 if(box.open&&lastWish>=0)$('wishText').textContent=wishes[lastWish][Number(en)];
 if(cardWish!==null)words.value=cardWish<0?t('圣诞快乐，愿你岁岁平安。','Merry Christmas! Wishing you peace and joy.'):wishes[cardWish][Number(en)];
}
for(const button of document.querySelectorAll('#lang,.switchLang')){
 button.onclick=()=>{
   toggle();language();
   if(post.open){clearTimeout(delay);compose()}
 };
}
language();
$('gift').onclick=()=>{pick();box.showModal()};
$('again').onclick=pick;
for(const modal of [box,post])modal.querySelector('.dismiss').onclick=()=>modal.close();
$('useWish').onclick=()=>{cardWish=lastWish;words.value=$('wishText').textContent;box.close();makeCard()};
$('card').onclick=makeCard;
const village=new Image();village.src='assets/village.webp';
let base,delay,downloadUrl,frames=[],theme=0,frameStyle=0;
for(const id of ['themes','frames']){
 const list=Array.from($(id).children);
 list.forEach((b,i)=>{
  b.setAttribute('aria-pressed',String(i===0));
  b.onclick=()=>{
   if(id==='themes'){theme=i;capture()}else frameStyle=i;
   list.forEach(k=>k.setAttribute('aria-pressed',String(k===b)));compose();
  }
 });
}
$('shuffleWish').onclick=()=>{pick();cardWish=lastWish;words.value=$('wishText').textContent;compose()};
function drawCard(g){
 const [accent,dark,ink]=[['#ffde98','#101325','#fff1d1'],['#bcf0ff','#082845','#e6fcff'],['#ffdc98','#111c34','#fff3dd']][theme];
 const band=g.createLinearGradient(0,0,0,960);
 band.addColorStop(0,dark);band.addColorStop(.135,dark+'00');band.addColorStop(.811,dark+'00');band.addColorStop(.91,dark+'ee');band.addColorStop(1,dark);
 g.fillStyle=band;g.fillRect(0,0,720,960);
 for(const {x,y,size,img,rotation} of frames){
   g.save();g.translate(x,y);g.rotate(rotation);
   const r=size*(frameStyle?.46:.52),d=min(img.naturalWidth,img.naturalHeight);
   g.fillStyle=frameStyle?'#fff9ea':accent;g.shadowColor=accent+'99';g.shadowBlur=15;
   if(frameStyle)g.fillRect(-r-2,-r-2,r*2+4,r*2+9);
   else{g.beginPath();g.arc(0,0,r+2,0,TAU);g.fill();g.beginPath();g.arc(0,0,r,0,TAU);g.clip()}
   g.shadowBlur=0;g.drawImage(img,(img.naturalWidth-d)/2,(img.naturalHeight-d)/2,d,d,-r,-r,r*2,r*2);g.restore();
 }
 g.strokeStyle=accent;g.lineWidth=1;g.strokeRect(14,14,692,932);
 if(theme===0)g.strokeRect(18,18,684,924);
 g.fillStyle=accent;g.textAlign='center';g.font='italic 34px Georgia,serif';
 const to=$('recipient').value.trim(),from=$('sender').value.trim();
 g.fillText(to?t('致 '+to,'For '+to):theme===2?t('圣诞快乐','Merry Christmas'):'Christ wish tree',360,67,568);
 g.font='22px Georgia,serif';
 for(const x of [45,675])for(const y of [55,922])g.fillText(['✦','❄','✧'][theme],x,y);
 if(from)g.fillText(t('来自 '+from,'From '+from),360,925,550);
 g.fillStyle=ink;g.font='25px Georgia,serif';
 const msg=words.value.trim()||t('圣诞快乐！','Merry Christmas!');
 let rows=[];
 for(let size=25;size>=13;size--){
   g.font=size+'px Georgia,serif';rows=[];let row='';
   for(const part of msg.replace(/\s+/g,' ').match(/[a-zA-Z0-9’']{1,25}|./gu)||[]){
    if(g.measureText(row+part).width>615){rows.push(row);row=''}
    row+=(row||part!==' ')?part:'';
   }
   if(row)rows.push(row);
   if(rows.length<=3)break;
 }
 rows.forEach((r,i)=>g.fillText(r,360,(from?864:882)+(i-(rows.length-1)/2)*30,623));
}
function compose(){
 if(!base)return;
 const sheet=document.createElement('canvas');sheet.width=base.width;sheet.height=base.height;
 const g=sheet.getContext('2d');g.drawImage(base,0,0);g.scale(3,3);
 drawCard(g);
 const data=sheet.toDataURL('image/jpeg',.95);
 $('preview').src=data;
 const bytes=atob(data.split(',')[1]),buffer=new Uint8Array(bytes.length);
 for(let i=0;i<bytes.length;i++)buffer[i]=bytes.charCodeAt(i);
 if(downloadUrl)URL.revokeObjectURL(downloadUrl);
 downloadUrl=URL.createObjectURL(new Blob([buffer],{type:'image/jpeg'}));
 $('download').href=downloadUrl;
}
for(const input of [words,$('recipient'),$('sender')])input.oninput=()=>{if(input===words)cardWish=null;
 clearTimeout(delay);$('download').removeAttribute('href');
 delay=setTimeout(compose,180);
};
$('download').onclick=()=>{if(!$('download').hasAttribute('href')){clearTimeout(delay);compose()}};
post.onclose=()=>{if(downloadUrl)URL.revokeObjectURL(downloadUrl);clearTimeout(delay);base=null;$('preview').removeAttribute('src');$('download').removeAttribute('href')};
async function makeCard(){
 $('card').disabled=true;
 try{
  await Promise.all([sleigh.decode(),village.decode(),...photos.filter(p=>!p.el.hidden&&!$('photos').hidden).map(p=>p.img.decode())]);
  theme=globe?2:(theme===2?0:theme);
  Array.from($('themes').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===theme)));
  capture();
  if(cardWish===-1||!words.value.trim()){pick();cardWish=lastWish;words.value=$('wishText').textContent}
  compose();post.showModal();post.scrollTop=0;
 }catch(e){notice('贺卡生成失败，请稍后再试');console.warn(e)}
 finally{$('card').disabled=false}
}

function capture(){
  const old=zoom,now=performance.now();
  try{
   w=720;h=960;ratio=3;zoom=1;applySize();
   frames=render(now,true).sort((a,b)=>a.v-b.v);
   $('frames').hidden=!frames.length;editorLabels();
   base=document.createElement('canvas');base.width=w*ratio;base.height=h*ratio;
   const g=base.getContext('2d');g.scale(ratio,ratio);
   for(const layer of [village,sky.canvas,stage,fx.context.canvas])g.drawImage(layer,0,0,w,h);
  }finally{zoom=old;resize();render(now)}
}
