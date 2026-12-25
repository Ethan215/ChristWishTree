import {prologue,lakeReflection} from './opening.js?9bd9e89b29d6';
import {createHandControl} from './handControl.js';
import {drawTrim} from './cardTrim.js';
import {wishes} from './wishes.js';
import {en,t,tr,toggle,translate} from './language.js';
import {nightSky,decorate,sleigh} from './festiveDecor.js';
import * as T from './lib/three.module.min.js';
import {effects} from './effects.js?984d23717b8d';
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
const initialAngle=.02;
let w,h,unit,cx,topY,ratio,angle=initialAngle,tilt=0,targetTilt=0,zoom=1,desired=1,velocity=0,time=0,pulse=-20,hover=false;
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
 $('hint').textContent=expanded?t('拖动探索星空　✦　点击照片查看回忆','Drag to explore　✦　Tap a photo to view it'):t('拖动旋转　✦　滚轮缩放　✦　点击照片查看','Drag to rotate　✦　Scroll to zoom　✦　Tap photos');
}
$('galaxy').onclick=()=>{
 expanded=!expanded;
 if(expanded)rings.length=0;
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
function notice(msg){clearTimeout(timer);$('notice').classList.toggle('byBase',globe);$('notice').textContent=tr(msg);timer=setTimeout(()=>$('notice').textContent='',3500)}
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
const rings=[],ringDuration=6.4;
let lastSpark=-20;
$('star').onclick=e=>{
 if(expanded || (dragged && e.detail))return;
 lastSpark=time;
 if(reduced)return;
 const start=max(time,(rings.at(-1)??-1)+.88);
 if(start<time+9)rings.push(start);
};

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
 if(document.querySelector('dialog[open]')||!e.isPrimary||fingers.size>1){fx.endTrace();return}
 fx.trace(e.clientX,e.clientY);
},{capture:true,passive:true});
document.documentElement.addEventListener('pointerleave',fx.endTrace);
window.addEventListener('blur',fx.endTrace);

main.addEventListener('wheel',e=>{e.preventDefault();scaleTo(desired*Math.exp(-.001*e.deltaY))},{passive:false});
$('minus').onclick=()=>scaleTo(desired-.1);$('plus').onclick=()=>scaleTo(desired+.1);
function resetView(){
 scaleTo(1);
 angle=initialAngle;
 targetTilt=velocity=0;
}
// The percentage recenters the current scene. Restore also returns to the tree.
$('reset').onclick=resetView;
function restoreTree(){
 fingers.clear();distance=0;dragged=hover=false;
 running=oldSpin=globe=expanded=false;
 spread=orbit=tilt=0;
 zoom=1;resetView();
 rings.length=0;lastSpark=pulse=-20;
 clearTimeout(timer);$('notice').textContent='';
 syncMotion();syncGalaxy();globeLabel();
 if(!reduced)$('restore').querySelector('svg').animate(
   [{transform:'rotate(0deg)'},{transform:'rotate(-360deg)'}],
   {duration:460,easing:'ease-out'}
 );
}
if($('restore'))$('restore').onclick=restoreTree;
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
   if(!document.getElementById('opening').open&&!sound.contains(e.target)&&wantMusic&&audio?.state!=='running')startMusic();
 },{capture:true,passive:true});
}
let opening, reveal=12, last=performance.now();
function frame(now){
 requestAnimationFrame(frame);
 if(dialog.open||$("wishBox").open||$("post").open||document.hidden){last=now;return}
 let dt=min(.5,(now-last)*.001);
 if(dt<.014)return;
 last=now;
 if(opening){
   reveal=opening.step(dt,w,h,now)??12;
   if(reveal<6.94)return;
 }
 time+=dt;listen(dt);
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
 $('rename').hidden=!globe;
 $('globe').title=globe?t('回到普通圣诞树','Return to the normal view'):t('把当前场景装进水晶球','Put this scene in a snow globe');
 $('globe').setAttribute('aria-pressed',String(globe));
 $('globe').querySelector('span').textContent=globe?t('退出球景','Exit globe'):t('水晶球','Globe');
}
let oldSpin=false;
$('globe').onclick=()=>{
 globe=!globe;
 if(globe){oldSpin=running;running=!reduced}else running=oldSpin;
 velocity=0;desired=zoom=1;scaleTo(1);syncMotion();globeLabel();
 if(globe&&w<=1040)notice(t('点底座改名字','Tap the base to rename'));
 else $('notice').textContent='';
};
function spiral(c,fade,age,horizontal,sceneTime=time){
 const clock=reduced?0:sceneTime;
 const boost=.51+.49*cos(clock*TAU/8.6);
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
 if(!reduced){
   // A single head follows the helix. Each trailing mote lags along that same curve.
   c.globalCompositeOperation='source-over';
   for(let j=335;j>=0;j--){
     const lag=j/335,u=(1+age/9.4-lag*.25)%1;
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
     c.beginPath();c.arc(x,y,size*(1.22+1.67*(1-lag)),0,TAU);c.fill();
     if(j%39===0)fx.gleam(x,y,size*(j===0?34:15),a);
   }
 }
 c.restore();
}
// The star is the target. Space successive rings so a double tap produces
// two separate trails, even if both taps arrive in the same animation frame.
function starRings(c,anchor,horizontal,fade){
 while(rings.length && time-rings[0]>ringDuration)rings.shift();
 const glow=1-smooth((time-lastSpark)/1.3);
 if(!rings.length && !glow)return;
 c.save();
 c.globalCompositeOperation='lighter';
 if(glow)fx.gleam(cx,anchor,unit*.157,glow*fade);
 const size=clamp(unit/620,.58,1.55);
 for(const start of rings){
   const u=(time-start)/ringDuration;
   if(u<0)break;
   const y=anchor+unit*u*1.035;
   const radius=unit*(.042+.582*u)*horizontal;
   const height=radius*.155;
   const level=fade*smooth(u/.045)*smooth((1-u)/.105);
   const head=TAU*u*3.8+angle*.35;
   c.save();c.translate(cx,y);c.rotate(.065*sin(head*.42));
   c.beginPath();c.ellipse(0,0,radius,height,0,0,PI);
   c.strokeStyle='#ffc251';c.globalAlpha=.09*level;c.lineWidth=7*size;c.stroke();
   c.globalAlpha=.41*level;c.lineWidth=1.55*size;c.stroke();
   const n=100+Math.floor(u*200);
   for(let i=0;i<n;i++){
     const a=i/n*TAU,front=sin(a);
     const crest=(.5+.5*cos(a-head))**12;
     const spark=(.5+.5*cos(i*13.6+start+time*4.3));
     const x=cos(a)*radius+size*2*sin(i*27);
     const dy=front*height+size*(3+4*crest)*sin(i*138.67);
     const alpha=(.25+.75*smooth((front+.36)/.8))*level;
     c.globalAlpha=alpha*(.28+.72*spark);
     c.fillStyle=i%4?'#ffb537':'#fff4bc';
     const d=size*(1.3+spark*1.8+crest*1.55);
     c.beginPath();c.arc(x,dy,d*.56,0,TAU);c.fill();
     if(i%13===0)fx.gleam(x,dy,size*(6+14*crest),alpha*(.28+.66*spark));
   }
   fx.gleam(radius*cos(head),height*sin(head),25*size,level*(.55+.4*sin(head)));
   c.restore();
 }
 c.restore();
}
function crystal(c,x,y,r){
 const t=reduced?0:time;
 // Work in engraving units (1000 per radius). Reuse the polished surface at each resolution.
 const px=r*Math.abs(c.getTransform().a);
 const side=px>730?2400:px>415?1600:1024;
 const cache=crystal.surfaces||(crystal.surfaces=new Map());
 if(!cache.has(side)){
   const pane=document.createElement('canvas');
   pane.width=pane.height=side;
   const g=pane.getContext('2d'),s=side/2400;
   g.setTransform(s,0,0,s,side/2,side/2);
   const stops=(grad,colors)=>{
     for(const p of colors)grad.addColorStop(...p);
     return grad;
   };
   const linear=(x,y,X,Y,colors)=>stops(g.createLinearGradient(x,y,X,Y),colors);
   const radial=(x,y,R,colors)=>stops(g.createRadialGradient(x,y,0,x,y,R),colors);
   function path(d,fill,stroke,w=2){
     const shape=new Path2D(d);
     if(fill){g.fillStyle=fill;g.fill(shape)}
     if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(shape)}
   }
   function oval(x,y,rx,ry,fill){
     g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
   }
   function haze(x,y,rx,ry,color){
     g.save();g.translate(x,y);g.scale(rx,ry);
     oval(0,0,1,1,radial(0,0,1,[[0,color],[1,color.slice(0,7)+'00']]));
     g.restore();
   }
   // Cast shadows and the faint outer caustic.
   haze(0,1070,941,117,'#010615f5');haze(0,1082,763,57,'#00030bf9');
   oval(0,0,1090,1090,radial(0,0,1090,[[0,'#00000000'],[.892,'#9bddff00'],[.918,'#9bdcff32'],[1,'#89d8ff00']]));
   g.save();
   g.beginPath();g.arc(0,0,999,0,Math.PI*2);g.clip();
   // A tiny winter landscape, layered behind the lower branches.
   haze(0,643,740,136,'#b7e9ff70');
   path('M-840 565 Q-687 530 -575 583 T-180 616 Q86 582 324 612 Q482 638 658 567 Q775 518 842 539 L800 850 H-835Z',
     linear(0,555,0,742,[[0,'#97cdf085'],[.48,'#5c88bcd4'],[1,'#295379']]));
   for(const [X,Y,H] of [[-744,642,117],[-700,630,79],[-669,654,111],[708,631,109],[758,603,126],[651,655,70]]){
     g.save();g.translate(X,Y);g.scale(H/100,H/100);
     for(let k=0;k<5;k++){
       const y=-100+k*14,half=11+k*4;
       path('M0 '+y+' Q-6 '+(y+19)+' '+(-half)+' '+(y+31)+' Q0 '+(y+25)+' '+half+' '+(y+31)+' Q6 '+(y+20)+' 0 '+y,'#294e72df','#cfeeffa1',2);
     }
     g.restore();
   }
   path('M-857 633 Q-750 567 -606 599 C-433 663 -282 577 -84 610 Q171 655 395 610 Q678 569 846 625 L815 907 H-845Z',
     linear(-180,593,-168,817,[[0,'#c9e7ff'],[.33,'#93bde8'],[.66,'#5b89bc'],[1,'#133a6f']]));
   haze(0,628,574,71,'#346190e0');
   path('M-840 682 Q-709 663 -576 636 C-309 589 -140 720 160 676 S580 604 835 650 V883 H-820Z',
     linear(0,624,0,806,[[0,'#f3fbff'],[.24,'#cee9ff'],[.61,'#82b4dc'],[1,'#45749e']]));
   path('M-810 667 C-523 725 -404 689 -185 681 S320 767 805 648 L816 896 H-795Z',
     linear(0,668,0,837,[[0,'#f7fdff'],[.46,'#b5d6ef'],[.78,'#668bb1'],[1,'#325372']]));
   haze(-180,656,421,47,'#fff1c180');haze(314,690,224,28,'#fffde5aa');
   for(let i=1;i<=580;i++){
     const X=739*Math.sin(i*5.218),Y=629+142*((i*.381966)%1),R=1.3+1.5*Math.sin(i*8)**4;
     oval(X,Y,R,R,i%4?'#fcffffa2':'#638ab778');
   }
   // Nonuniform rim and curved reflections on the glass.
   oval(0,0,1002,1002,radial(0,0,1002,[[0,'#f1fcff00'],[.64,'#a9e5ff03'],[.82,'#9cd5fd12'],[.90,'#7dbdf140'],[.94,'#9bdaff5c'],[.959,'#4e7baf63'],[.974,'#03204c87'],[.988,'#a1d3f975'],[.995,'#e8fcffaf'],[1,'#4a8aaa83']]));
   g.globalCompositeOperation='screen';
   haze(-620,-699,324,245,'#c2eeff55');haze(888,-342,204,408,'#abdfff46');
   haze(-915,308,118,410,'#88c9fc50');haze(657,708,270,167,'#ffe0a269');
   // A pair of tapered panes, drawn along the curvature instead of using parallel lines.
   function reflection(rot,a,b,width,inner,opacity,tint){
     g.save();g.rotate(rot);g.globalAlpha=opacity;
     const mid=inner+width*.52;
     const p=radial(0,0,inner+width,[[0,tint+'00'],[inner/(inner+width),tint+'00'],[mid/(inner+width),tint+'d9'],[1,tint+'00']]);
     g.beginPath();
     for(let j=0;j<=80;j++){
       const f=j/80,theta=a+(b-a)*f;
       const rad=mid+width*.5*Math.sin(Math.PI*f)**.65;
       g.lineTo(rad*Math.cos(theta),rad*Math.sin(theta));
     }
     for(let j=80;j>=0;j--){
       const f=j/80,theta=a+(b-a)*f;
       const rad=mid-width*.5*Math.sin(Math.PI*f)**.84;
       g.lineTo(rad*Math.cos(theta),rad*Math.sin(theta));
     }
     g.closePath();g.fillStyle=p;g.fill();g.restore();
   }
   reflection(3.93,-.53,.6,104,844,.28,'#bef5ff');
   reflection(3.89,-.33,.29,48,881,.78,'#f5ffff');
   reflection(3.89,.31,.49,35,893,.46,'#f2fbff');
   reflection(3.92,-.74,.82,18,956,.78,'#ecfdff');
   reflection(3.68,-.32,.52,9,987,.95,'#eeffff');
   reflection(5.99,-.56,.71,29,933,.52,'#d1e9ff');
   reflection(5.84,-.28,.42,11,981,.99,'#fffde2');
   reflection(.46,-.24,.32,36,893,.31,'#eafcff');
   reflection(2.91,-.39,.38,18,953,.53,'#dcf5ff');
   reflection(4.82,-.55,.41,38,956,.35,'#fffde3');
   g.restore();
   // A turned midnight enamel plinth with faceted champagne gold trim.
   const brass=linear(-676,0,676,0,[[0,'#532e19'],[.03,'#d1a15e'],[.06,'#6e4329'],[.11,'#cd8941'],[.155,'#ffeba9'],[.19,'#fffcdf'],[.26,'#d69851'],[.36,'#885322'],[.49,'#d79a47'],[.59,'#ffe6a1'],[.67,'#b27737'],[.78,'#815024'],[.86,'#f4cd80'],[.89,'#fff7d8'],[.95,'#ab6e31'],[1,'#663514']]);
   const lacquer=linear(-641,0,641,0,[[0,'#020c1e'],[.055,'#0b1d37'],[.11,'#11315b'],[.162,'#295377'],[.205,'#183f6a'],[.29,'#102e4f'],[.47,'#0c1b36'],[.74,'#081429'],[.84,'#0d2847'],[.91,'#153359'],[1,'#020915']]);
   const strip=(width,y1,y2,depth,paint,edge)=>{
     // The face of a turned band projects as two matching elliptical arcs.
     path('M'+(-width)+' '+y1+' C'+(-width)+' '+(y1+depth*1.33)+' '+width+' '+(y1+depth*1.33)+' '+width+' '+y1+' L'+width+' '+y2+' C'+width+' '+(y2+depth*1.33)+' '+(-width)+' '+(y2+depth*1.33)+' '+(-width)+' '+y2+'Z',paint,edge,1.7);
   };
   oval(0,1022,686,67,'#0c1932');strip(686,1014,1057,53,lacquer);
   strip(686,1043,1053,53,brass,'#f8d8928a');
   oval(0,1017,681,49,brass);strip(681,1017,1036,49,brass,'#ffeab097');
   strip(663,1011,1023,49,'#5c381d');
   oval(0,1010,655,48,'#1d4162');strip(655,997,1018,48,lacquer);strip(654,1008,1013,48,brass);
   oval(0,838,614,54,'#122448');strip(614,841,997,51,lacquer);
   strip(614,841,997,51,linear(0,845,0,1047,[[0,'#000817ed'],[.29,'#0b183400'],[.57,'#4774ab15'],[.79,'#0e1d3d1c'],[1,'#00091bbb']]));
   strip(614,978,982,51,brass);strip(614,865,868,51,brass);
   oval(0,823,638,42,brass);strip(638,822,847,45,brass,'#fff1be8c');
   strip(638,833,847,45,'#3e210965'); strip(634,848,854,45,brass);
   oval(0,812,619,41,brass);oval(0,809,603,36,'#203148');
   oval(0,807,592,31,linear(0,777,0,838,[[0,'#5987b7'],[.4,'#a7c4db'],[1,'#e9d59a']]));
   strip(620,810,823,44,lacquer);strip(620,810,815,44,brass,'#ffedb2a1');
   // Gilded compass points and tiny inlaid beads at either end of the name.
   for(const sign of [-1,1]){
     g.save();g.scale(sign,1);
     path('M486 961 Q509 961 515 926 Q519 958 545 958 Q520 962 515 990 Q510 962 486 961Z',brass,'#ffeaad',1.5);
     for(let i=0;i<4;i++)oval(556+i*12,956-i*2,3.3-i*.45,3.3-i*.45,'#ffdd95');
     g.restore();
   }
   cache.set(side,pane);
 }
 c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.translate(x,y);c.scale(r/1000,r/1000);
 c.drawImage(cache.get(side),-1200,-1200,2400,2400);
 const name=String(globeName||'').trim()||'✧    ✦    ✧';
 c.textAlign='center';c.textBaseline='middle';
 const chinese=/[\u3400-\u9fff]/.test(name);
 const font=chinese?'Georgia,"Songti SC","Noto Serif CJK SC",serif':'Georgia,"Times New Roman",serif';
 const face=(chinese?'':'italic ');
 c.font=face+'82px '+font;
 const fontSize=Math.max(42,Math.min(82,82*897/Math.max(1,c.measureText(name).width)));
 c.font=face+fontSize+'px '+font;
 c.fillStyle='#040d1e';c.fillText(name,0,978,904);
 c.fillStyle='#ffdfa0';c.fillText(name,0,974,904);
 // Small flakes drifting in front of the tree, limited to the inside silhouette.
 c.globalCompositeOperation='screen';
 for(let i=0;i<131;i++){
   const X=941*Math.sin(i*2.39996)+32*Math.sin(i+t*.51);
   const Y=((i*.6928217+t*(.019+.008*Math.cos(i)))%1)*1650-1000;
   if(X*X+Y*Y>918000)continue;
   const R=1.45+(i%5)*.92;
   c.globalAlpha=.43+.34*Math.sin(i+t*1.27)**2;
   c.fillStyle=i%8?'#d9f4ff':'#ffe5a5';c.beginPath();c.arc(X,Y,R,0,Math.PI*2);c.fill();
 }
 for(const [X,Y,S] of [[-683,-682,38],[918,-336,26],[-474,870,14],[518,1072,12]]){
   const glow=.3+.68*Math.cos(t*.68+X)**8;
   c.globalAlpha=glow;c.fillStyle=S>20?'#eafaff':'#ffefb3';
   c.beginPath();c.moveTo(X-S,Y);c.quadraticCurveTo(X,Y-1,X,Y-S*1.42);
   c.quadraticCurveTo(X,Y-1,X+S,Y);c.quadraticCurveTo(X,Y+1,X,Y+S*1.42);
   c.quadraticCurveTo(X,Y+1,X-S,Y);c.fill();
 }
 c.restore();
}
function render(now,card=false,growth=null,sceneTime=time){
 const preview=growth!==null;
 if(!preview){
 fx.paint(now,sceneTime,card);sky.clearRect(0,0,w,h);nightSky(sky,w,h,sceneTime,card);
 }
 const path=card||preview?[]:fx.stroke();
 const phone=w<=760&&h>525,land=h<=525;
 const top=card?87:phone?max(75,w*.148):h*.032,bottom=card?h-114:land?h-10:h-(phone?107:76);
 const inside=globe;
 const R=min(w*.458,(bottom-top)*.44)*(inside?min(zoom,1.07):1);
 const gy=(top+bottom)/2-.06*R;
 const natural=min((bottom-top)/1.115,w*(phone?1.55:.91));
 // One slow cycle of expansion, anchored near the lake to keep the tree grounded.
 const inhale=reduced?0:sin(sceneTime*TAU/6.4);
 const lift=inhale;
 unit=natural*zoom*(1+.016*lift);cx=w/2;topY=(bottom+top)/2-.432*unit-.005*lift*natural;
 if(inside){unit=1.315*R*(1+.009*lift);topY=gy-.723*R}
 const scale=clamp(unit/650,inside?.45:.72,1.7), horizontal=inside?.89:min(1.16,w*.827/natural)*(1+.015*lift);
 const co=cos(angle),si=sin(angle),ct=cos(tilt),st=sin(tilt);
 const pulseAge=sceneTime-pulse,breath=1+.006*lift;
 const ripple=reduced?10:((sceneTime+9)%12)/2.75-.12;
 const crown=reduced?.5:.5+.5*cos(sceneTime*TAU/6.8);
 const anchor=topY+unit*starY;
 const phase=card?Number(expanded):spread,mix=smooth(phase);
 if(!preview&&!card){
   const target=$('star'),diameter=clamp(unit*.132,48,114);
   target.hidden=expanded||phase>=.32;
   if(!target.hidden){
     target.style.width=target.style.height=diameter+'px';
     target.style.transform='translate('+(cx-diameter/2)+'px,'+(anchor-diameter/2)+'px)';
   }
 }
 const center=inside?gy-.07*R:(bottom+top)/2;
 const rx=inside?R*.93:w*.49*zoom,ry=inside?R*.91:(bottom-top)*.51*zoom;
 const spin=angle,cs=cos(spin),ss=sin(spin),cp=cos(tilt*1.64),sp=sin(tilt*1.64);
 if(phase>0){
   const c=fx.context;
   c.save();c.translate(cx,center);c.scale(rx,ry);
   const mist=c.createRadialGradient(0,0,0,0,0,1.2);
   mist.addColorStop(0,'#0c675442');mist.addColorStop(.65,'#16474022');mist.addColorStop(1,'#19295700');
   c.globalAlpha=mix;c.fillStyle=mist;c.fillRect(-1.2,-1.2,2.4,2.4);c.restore();
 }
 const arriving=!preview&&!card&&reveal<10.6;
 const ignition=smooth((reveal-7.32)/.64);
 if(!preview&&phase<.32&&ignition>0){
   fx.context.save();fx.context.globalAlpha=ignition;
   fx.gleam(cx,anchor,unit*(.080+crown*.018),(.53+crown*.25+.18*crown**7)*(1-smooth(phase/.32)));
   fx.context.globalAlpha=smooth((reveal-9.6)/.98);
   spiral(fx.context,1-smooth(phase/.32),sceneTime+.85,horizontal);
   starRings(fx.context,anchor,horizontal,1-smooth(phase/.32));
   fx.context.restore();
 }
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
   light=star?1.67+.57*crown+.34*crown**6:clamp(.82+near*1.29+.08*lift,.18,1.43);
   if(!star&&!card&&mix<.6){
     for(let j=path.length-1;j>=0;j--){
       const a=path[j],dx=a.x-a.x0,dy=a.y-a.y0;
       if(abs(x-a.x)>abs(dx)+23||abs(y-a.y)>abs(dy)+23)continue;
       const k=clamp(((x-a.x0)*dx+(y-a.y0)*dy)/(dx*dx+dy*dy||1),0,1);
       const d=(x-a.x0-k*dx)**2+(y-a.y0-k*dy)**2;
       if(d<484){lit[i]=sceneTime+sqrt(d)*.005;break}
     }
     const age=sceneTime-lit[i];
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
    const motion=sin(sceneTime*.8+p.phase);
    x+=motion*(star?.3:1.15);y+=cos(sceneTime*.67+p.phase)*(star?.3:1.35);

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
  if(preview){
    const k=star?smooth((growth-.91)/.2):smooth((growth-(1-p.y)*.71-p.delay*.34)/.27);
    const curl=(1-k)*unit;
    x+=curl*.19*sin(p.phase+4*k);
    y+=(topY+unit-y)*(1-k);
    light*=p.type===2?0:k;
  }
  if(arriving&&p.type!==2){
    const k=star?ignition:smooth((reveal-7.87-p.y*1.03-p.delay)/1.12);
    const arc=(1-k)*3.1+p.phase;
    x+=(1-k)*cos(arc)*unit*(star?.07:.5);
    y+=(1-k)*sin(arc)*unit*(star?.07:.39);
    light*=k;
  }
  if(inside&&p.type!==2&&Math.hypot(x-cx,y-gy)>R*.98)light=0;
  const phase=sin(p.phase+sceneTime*p.speed*1.49);
  const flash=reduced?.82:star?.87+.25*phase:.78+.52*phase;
  if(!preview&&!arriving&&!reduced&&p.type===0&&i%66===0&&(blend<.6||a.spark>.066)&&phase>.76){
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
 if(preview){
   const c=fx.context;
   c.clearRect(0,0,w,h);
   const shine=smooth((growth-.91)/.2);
   if(shine>0){
     c.save();
     c.globalCompositeOperation='lighter';
     fx.gleam(cx,anchor,unit*(.080+crown*.018),shine*.92);
     spiral(c,shine,sceneTime+.85,horizontal,sceneTime);
     c.globalAlpha=shine;
     decorate(c,{time:sceneTime,co,si,ct,st,unit,cx,topY,horizontal,breath,photos:[],mix,spin,rx,ry,center});
     c.restore();
   }
   return {stage,lights:c.canvas,cx,topY,unit,w,h};
 }
 if(!card&&!inside&&mix<1){
   const shore=min(h*.925,topY+unit*.989);
   lakeReflection(sky,stage,w,h,shore,reduced?0:sceneTime,1-mix);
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
 if(arriving)fx.context.globalAlpha=smooth((reveal-9.86)/.72);
 decorate(fx.context,{time,co,si,ct,st,unit,cx,topY,horizontal,breath,photos:activePhotos,mix,spin,rx,ry,center});
 fx.context.restore()}
 if(inside)crystal(fx.context,cx,gy,R);
 if(!card){
   const plate=$('engraving');
   plate.hidden=!inside;
   if(inside){
     const key=[cx,gy,R].join();
     if(plate.dataset.pos!==key){
       plate.dataset.pos=key;
       $('notice').style.setProperty('--baseTop',Math.min(h-173,gy+R*1.125+12)+'px');
       const hit=max(38,R*.23);
       plate.style.cssText='width:'+R*1.39+'px;height:'+hit+'px;left:'+(cx-R*.695)+'px;top:'+(gy+.974*R-hit/2)+'px';
     }
   }
 }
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
const globeNames=[
 ['圣诞快乐','Merry Christmas'],['平安喜乐','Peace and Joy'],['岁岁安好','Joy Every Year'],
 ['听雪','Snowfall'],['初雪','First Snow'],['冬安','Warm Wishes'],
 ['星夜','Starry Night'],['圣诞夜','Christmas Eve'],['如愿','Wishes Come True'],
 ['愿你常欢喜','Joy to You'],['冬日暖阳','Winter Sun'],['平安夜','Silent Night']
];
let nameIndex=0;
let nameDraftIndex=null,manualName=null,globeName='';
try{
 const saved=JSON.parse(localStorage.getItem('winterGlobeTitle'));
 if(saved&&typeof saved.text==='string')manualName=saved.text.slice(0,20);
 else if(Number.isInteger(saved?.index)&&globeNames[saved.index])nameIndex=saved.index;
}catch{}
function syncName(){
 globeName=manualName??globeNames[nameIndex][Number(en)];
 label($('engraving'),t('点击底座，给水晶球命名','Tap the base to name your globe'));
}
function previewName(index){
 nameDraftIndex=index;
 $('nameInput').value=globeNames[index][Number(en)];
}
function nameDialog(){
 nameDraftIndex=manualName===null?nameIndex:null;
 $('nameInput').value=globeName;
 $('picks').replaceChildren();
 for(const index of [0,1,2,3,4]){
   const b=document.createElement('button');b.type='button';
   b.textContent=globeNames[index][Number(en)];
   b.onclick=()=>previewName(index);$('picks').append(b);
 }
 $('engrave').showModal();
}
$('nameInput').oninput=()=>{nameDraftIndex=null};
$('luckyName').onclick=()=>{
 const choices=globeNames.map((_,i)=>i).filter(i=>globeNames[i][Number(en)]!==$('nameInput').value);
 previewName(choices[Math.floor(Math.random()*choices.length)]);
};
$('nameForm').onsubmit=e=>{
 e.preventDefault();
 if(nameDraftIndex===null)manualName=$('nameInput').value.trim();
 else{manualName=null;nameIndex=nameDraftIndex}
 try{localStorage.setItem('winterGlobeTitle',JSON.stringify(manualName===null?{index:nameIndex}:{text:manualName}))}catch{}
 syncName();$('engrave').close();
};
for(const id of ['rename','engraving'])$(id).onclick=nameDialog;
for(const el of document.querySelectorAll('.panel')){
 el.querySelector('.dismiss').onclick=()=>el.close();
}
$('how').onclick=()=>$('instructions').showModal();
$('readHelp').onclick=()=>$('instructions').close();
const guideRows=[
 ['散开 / 聚合','Scatter / Reform','点这个按钮，切换圣诞树和星空。','Tap to switch between the tree and the stars.'],
 ['树顶星星','Tree star','每点一次，多一圈金光绕树而下。','Tap the star again for another ring of light.'],
 ['复原','Reset','回到普通圣诞树的初始角度和 100% 大小，保留照片和文字。','Return to the original tree at 100% zoom. Your photos and messages stay in place.'],
 ['挂照片','Photos','最多 14 张。点照片可放大或取下。','Add up to 14 photos. Tap one to view or remove it.'],
 ['示例照片','Samples','先用示例试一试，再换成自己的照片。','Try the samples before adding your own photos.'],
 ['水晶球','Globe','点按钮装进球里，点底座改名字。','Put the tree in glass. Tap its base to rename it.'],
 ['手势','Gestures','点「开启手势」，张手散开，握拳聚合，比 V 打开贺卡。','Start gestures. Open palm to scatter, fist to return, V to preview a card.'],
 ['礼物 / 贺卡','Gift / Card','拆一份祝福，把当前场景做成贺卡。','Open a wish and turn your current scene into a card.'],
 ['沉浸','Focus','隐藏按钮。点「退出」恢复。','Hide controls. Tap Exit to bring them back.'],
 ['拖动 / 缩放','Move / Zoom','左右拖动旋转，双指或滚轮缩放。','Drag to rotate. Pinch or scroll to zoom.']
];
let state='off',pose='none';
function handUI(){
 const on=state==='ready'||state==='loading';
 $('handStatus').hidden=!on;
 $('cardCamOff').hidden=!on;
 $('cardCamOff').textContent=t('摄像头已开 · 点此关闭','Camera on · Tap to stop');
 $('gestures').dataset.on=String(on);
 $('gestures').querySelector('span').textContent=on?t('关闭手势','Stop'):t('手势','Gestures');
 $('gestures').title=on?t('关闭手势和摄像头','Turn off gestures and camera'):t('查看手势说明，选择是否开启摄像头','See the guide before turning on your camera');
 $('cameraState').textContent=state==='loading'?t('正在准备手势…','Starting…'):pose==='open'?t('已散开','Scattered'):pose==='fist'?t('已聚合','Tree restored'):pose==='card'?t('贺卡预览','Card preview'):t('请举起一只手','Show one hand');
 $('poseTip').textContent=t('🖐 散开　✊ 聚合　✌️ 贺卡','🖐 Scatter　✊ Return　✌️ Card');
 $('moveTip').textContent=t('☝️ 左右旋转　🤏 捏合缩放','☝️ Swipe to turn　🤏 Pinch to zoom');
 $('stopHand').textContent=state==='loading'?t('取消','Cancel'):t('关闭','Stop');
 $('stopHand').title=t('关闭摄像头','Turn off camera');
 const errors={
  denied:t('未获得摄像头权限。你仍可直接点「散开」按钮。','Camera access was denied. You can still tap Scatter.'),
  missing:t('没有找到可用的摄像头。请直接使用页面按钮。','No camera available. Use the buttons instead.'),
  failed:t('手势暂时不可用。可以重试，也可以点页面按钮。','Gestures are unavailable. Try again or use the buttons.')
 };
 $('problem').hidden=!errors[state];$('problem').textContent=errors[state]||'';
 $('startHand').textContent=errors[state]?t('重试','Try again'):t('开启手势','Start gestures');
}
const hand=createHandControl({
 video:$('handFeed'),
 onMotion(type,delta){
   if(fingers.size || state!=='ready' || document.querySelector('dialog[open]'))return;
   if(type==='rotate'){velocity=0;angle+=delta*TAU}
   else scaleTo(desired*Math.exp(delta*1.1));
 },
 onState(next){
   state=next;handUI();
   if(['denied','missing','failed'].includes(state)&&!document.hidden&&!document.querySelector('dialog[open]'))$('handInfo').showModal();
 },
 onPose(next){
   pose=next;
   if(state==='ready'&&!document.querySelector('dialog[open]')){
     if(pose==='card')makeCard();
     else if((pose==='open'&&!expanded)||(pose==='fist'&&expanded))$('galaxy').click();
   }
   handUI();
 }
});
$('gestures').onclick=()=>{
 if(state==='ready'||state==='loading'){hand.stop();return}
 $('handInfo').showModal();
};
$('startHand').onclick=()=>{$('handInfo').close();hand.start()};
$('useButtons').onclick=()=>$('handInfo').close();
$('cardCamOff').onclick=$('stopHand').onclick=()=>hand.stop();
function localUI(){
 syncName();handUI();
 for(const [id,zh,eng] of [
   ['nameHead','水晶球刻字','Personalize your globe'],
   ['nameTip','写个名字或一句祝福，留空只显示星星。','Add a name or a wish. Leave it blank for stars.'],
   ['luckyName','随机换一个','Surprise me'],['applyName','刻在底座上','Save name'],
   ['helpHead','按钮怎么玩？','How to play'],['readHelp','知道了','Got it'],
   ['handsHead','用手势控制圣诞树','Hand gestures'],
   ['handsIntro','举起一只手。比 V 就能预览贺卡，张手或握拳保持半秒。','Show one hand. Make a V to see your card. Hold a palm or fist for half a second.'],
   ['palm','张开手掌','Open palm'],['palmResult','让星光散开','Scatter the stars'],
   ['fist','握紧拳头','Closed fist'],['fistResult','聚回圣诞树','Bring back the tree'],
   ['victory','比个 V','V sign'],['victoryResult','预览贺卡','Preview card'],
   ['turnHand','左右旋转','Rotate'],['turnHint','只伸出食指，向左或向右滑动。','Point with one finger and move left or right.'],
   ['zoomHand','放大或缩小','Zoom'],['zoomTip','收起另外三指，拇指和食指拉开放大，捏近缩小。','Curl your other three fingers. Spread your thumb and index finger to zoom in. Pinch to zoom out.'],
   ['privacy','开启后会请求摄像头权限。画面只在本机识别，不录制、不上传。切到其他页面会自动关闭。','Camera access is optional. Video stays on this device and is never recorded or uploaded. Switching tabs turns the camera off.'],
   ['useButtons','直接用按钮玩','Use buttons instead']
 ])$(id).textContent=t(zh,eng);
 $('nameInput').placeholder=t('最多 20 个字符','Up to 20 characters');
 $('nameInput').setAttribute('aria-label',t('水晶球刻字','Globe inscription'));
 $('rename').querySelector('span').textContent=t('修改刻字','Edit name');
 $('how').querySelector('span').textContent=t('玩法','Help');
 if($('restore')){
   $('restore').querySelector('span').textContent=t('复原','Reset');
   $('restore').title=t('复原到初始圣诞树和 100% 大小，保留照片和文字','Reset the tree and zoom to 100%. Keep photos and messages.');
 }
 for(const b of document.querySelectorAll('.panel .dismiss'))label(b,t('关闭','Close'));
 $('guide').replaceChildren();
 for(const [cn,eng,desc,info] of guideRows){
   const row=document.createElement('div'),name=document.createElement('b'),tip=document.createElement('span');
   name.textContent=t(cn,eng);tip.textContent=t(desc,info);row.append(name,tip);$('guide').append(row);
 }
 document.querySelector('.tools').dataset.tip=t('点击按钮体验','Try these buttons');
 for(const [id,zh,eng] of [
   ['fire','点一下放烟花','Launch fireworks'],['add','选择照片挂上树，最多 14 张','Choose up to 14 photos'],
   ['card','把当前画面做成贺卡','Make a card from this scene'],['gift','拆一份随机祝福','Open a random wish'],
   ['star','每点一次，多一圈金光','Tap for another ring of light'],['rename','在底座刻上名字','Name the globe'],['how','查看所有按钮的用法','See what each button does'],
   ['examples','点一下显示或隐藏照片','Show or hide photos'],['swap','重新排列示例照片','Shuffle the samples']
 ])$(id).title=t(zh,eng);
}

function focusLabel(){
 const on=document.body.classList.contains('quiet');
 $('focusMode').title=on?t('恢复按钮','Show all controls'):t('隐藏按钮，欣赏星空','Hide controls');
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
 $('sceneName').textContent=globe?t('水晶球贺卡','Snow globe card'):expanded?t('星空贺卡','Starry night'):t('圣诞树贺卡','Christmas tree');
 for(const b of post.querySelectorAll('[data-cn]'))b.textContent=t(b.dataset.cn,b.dataset.en);
 for(const [id,txt] of [['recipient',t('收件人','To')],['sender',t('署名','From')]]){
  $(id).placeholder=txt;$(id).setAttribute('aria-label',txt)
 }
}
function treeName(){
 return t('圣诞树','Christmas Tree');
}
function language(){
 const name=treeName();
 document.title=name;
 document.querySelector('h1').textContent=name;
 main.setAttribute('aria-label',name);
 box.querySelector('small').textContent='✦　'+name+'　✦';
 $('download').download=name+'.jpg';
 localUI();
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
   if(post.open){clearTimeout(delay);if(globe&&base)capture(1);compose()}
 };
}
language();
function firstTip(){if(w<=1040){
 try{
  if(!sessionStorage.getItem('wishGuide')){
    notice(t('点下方按钮试玩，点「玩法」看说明','Tap the buttons below. Tap Help for tips.'));
    sessionStorage.setItem('wishGuide','1');
  }
 }catch{}
}
}
$('gift').onclick=()=>{pick();box.showModal()};
$('again').onclick=pick;
for(const modal of [box,post])modal.querySelector('.dismiss').onclick=()=>modal.close();
$('useWish').onclick=()=>{cardWish=lastWish;words.value=$('wishText').textContent;box.close();makeCard()};
$('card').onclick=makeCard;
const village=new Image();village.src='assets/village.webp';
let base,delay,downloadUrl,frames=[],trim=0,frameStyle=0,revision=0,shotAt=0,cardSession=0;
for(const id of ['trims','frames']){
 const list=Array.from($(id).children);
 list.forEach((b,i)=>{
  b.setAttribute('aria-pressed',String(i===0));
  b.onclick=()=>{
   if(id==='trims')trim=i;else frameStyle=i;
   list.forEach(k=>k.setAttribute('aria-pressed',String(k===b)));compose();
  }
 });
}
$('shuffleWish').onclick=()=>{pick();cardWish=lastWish;words.value=$('wishText').textContent;compose()};
function drawCard(g){
 const accent='#ffde98',ink='#fff1d1',dark='#101325';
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
 drawTrim(g,trim);
 g.fillStyle=accent;g.textAlign='center';g.font='italic 34px Georgia,serif';
 const to=$('recipient').value.trim(),from=$('sender').value.trim();
 g.fillText(to?t('致 '+to,'For '+to):globe&&globeName!==globeNames[0][Number(en)]?t('圣诞快乐','Merry Christmas'):treeName(),360,67,trim?470:568);
 g.font='22px Georgia,serif';
 if(from)g.fillText(t('来自 '+from,'From '+from),360,925,trim?490:550);
 g.fillStyle=ink;g.font='25px Georgia,serif';
 const msg=words.value.trim()||t('圣诞快乐！','Merry Christmas!');
 let rows=[];
 for(let size=25;size>=13;size--){
   g.font=size+'px Georgia,serif';rows=[];let row='';
   for(const part of msg.replace(/\s+/g,' ').match(/[a-zA-Z0-9’']{1,25}|./gu)||[]){
    if(g.measureText(row+part).width>(trim?575:615)){rows.push(row);row=''}
    row+=(row||part!==' ')?part:'';
   }
   if(row)rows.push(row);
   if(rows.length<=3)break;
 }
 rows.forEach((r,i)=>g.fillText(r,360,(from?864:882)+(i-(rows.length-1)/2)*30,623));
}
const draft=$('draft'),preview=$('preview'),art=$('cardArt');
function paintSheet(sheet){
 const g=sheet.getContext('2d'),scale=sheet.width/720;
 g.setTransform(scale,0,0,scale,0,0);
 g.drawImage(village,0,0,720,960);
 g.drawImage(base,0,0,720,960);
 drawCard(g);
}
function pendingCard(){
 clearTimeout(delay);
 const link=$('download');
 link.removeAttribute('href');link.setAttribute('aria-disabled','true');
 link.textContent=t('正在准备高清图…','Preparing HD…');
 return ++revision;
}
function cardFailure(){
 post.close();notice('贺卡生成失败，请稍后再试');
}
function compose(){
 if(!base || !post.open)return;
 const token=pendingCard();
 // Keep the interactive preview on canvas, with no JPEG round trip.
 paintSheet(draft);draft.hidden=false;preview.hidden=true;
 art.removeAttribute('aria-busy');
 function encode(){
   if(token!==revision||!post.open)return;
   try{
     if(base.width===720)capture(3);
     const sheet=document.createElement('canvas');
     sheet.width=base.width;sheet.height=base.height;
     paintSheet(sheet);
     sheet.toBlob(blob=>{
       if(token!==revision||!post.open)return;
       const lastUrl=downloadUrl;
       downloadUrl=blob?URL.createObjectURL(blob):sheet.toDataURL('image/jpeg',.95);
       preview.onload=()=>{
         if(token!==revision||!post.open)return;
         draft.hidden=true;preview.hidden=false;
       };
       preview.src=downloadUrl;
       $('download').href=downloadUrl;
       $('download').removeAttribute('aria-disabled');
       $('download').textContent=t('保存高清贺卡','Save HD card');
       if(lastUrl)URL.revokeObjectURL(lastUrl);
     },'image/jpeg',.95);
   }catch{cardFailure()}
 }
 requestAnimationFrame(()=>requestAnimationFrame(encode));
}
for(const input of [words,$('recipient'),$('sender')])input.oninput=()=>{
 if(input===words)cardWish=null;
 pendingCard();delay=setTimeout(compose,120);
};
post.onclose=()=>{
 cardSession++;revision++;clearTimeout(delay);
 if(downloadUrl)URL.revokeObjectURL(downloadUrl);
 downloadUrl=null;base=null;frames=[];preview.onload=null;preview.removeAttribute('src');$('download').removeAttribute('href');
 draft.getContext('2d').clearRect(0,0,draft.width,draft.height);
};
function makeCard(){
 if(post.open)return;
 const session=++cardSession;
 shotAt=performance.now();
 const visible=photos.filter(p=>!p.el.hidden&&!$('photos').hidden);
 $('frameLabel').hidden=$('frames').hidden=!visible.length;
 if(cardWish===-1||!words.value.trim()){pick();cardWish=lastWish;words.value=$('wishText').textContent}
 editorLabels();pendingCard();draft.hidden=false;preview.hidden=true;
 art.setAttribute('aria-busy','true');
 // Show the controls immediately, before any WebGL readback or image decode.
 post.showModal();post.scrollTop=0;
 requestAnimationFrame(()=>setTimeout(async()=>{
   if(session!==cardSession||!post.open)return;
   try{
     const loading=[sleigh,village,...visible.map(p=>p.img)].filter(img=>!img.complete||!img.naturalWidth);
     if(loading.length)await Promise.all(loading.map(img=>img.decode()));
     if(session!==cardSession||!post.open)return;
     capture(1);compose();
   }catch{if(session===cardSession&&post.open)cardFailure()}
 },0));
}

function capture(density=3){
  const old=zoom,now=shotAt;
  try{
   w=720;h=960;ratio=density;zoom=1;applySize();
   frames=render(now,true).sort((a,b)=>a.v-b.v);
   base=document.createElement('canvas');base.width=w*ratio;base.height=h*ratio;
   const g=base.getContext('2d');g.scale(ratio,ratio);
   for(const layer of [sky.canvas,stage,fx.context.canvas])g.drawImage(layer,0,0,w,h);
  }finally{zoom=old;resize();render(now)}
}

for(const id of ['unwrap','pass'])$(id).addEventListener('click',startMusic);
opening=prologue({particles,village,renderTree:(now,growth,age)=>render(now,false,growth,age),paintSnow:fx.paintSnow,t,reduced,change:()=>{toggle();language()},done:()=>{
  opening=null;reveal=12;last=performance.now();firstTip();
  if(!reduced){pulse=time;lastSpark=time;rings.push(time)}
}});
