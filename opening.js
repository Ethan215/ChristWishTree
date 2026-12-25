// The lake and its reflection use the same village and branch positions as the main scene.
export function prologue({particles, village, renderTree, paintSnow, t, change, reduced, done}){
 const by=id=>document.getElementById(id);
 const panel=by('opening'),canvas=panel.querySelector('canvas'),g=canvas.getContext('2d');
 const {sin,cos,PI,min,max}=Math;
 const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 let age=-1,clock=0,playing=false,finished=false;
 const labels=()=>{
   by('line').textContent=t('有人为你准备了一场雪','A little Christmas snow, just for you');
   by('unwrap').querySelector('span').textContent=t('拆开礼物','Open your gift');
   by('pass').textContent=t('跳过','Skip');
   by('locale').textContent=t('EN','中文');
 };
 function close(){
   if(finished)return;
   finished=true;tree.width=tree.height=1;panel.close();canvas.width=canvas.height=1;done();
 }
 by('locale').onclick=()=>{change();labels()};
 by('pass').onclick=close;
 panel.oncancel=e=>{e.preventDefault();close()};
 by('unwrap').onclick=()=>{
   if(playing)return;
   if(reduced)return close();
   playing=true;age=0;panel.classList.add('playing');
   by('unwrap').disabled=true;by('pass').focus({preventScroll:true});
 };
 labels();panel.showModal();
 const dust=particles.filter((p,i)=>p.type===0&&i%6===0);
 const trails=Array.from({length:56},(_,i)=>({a:i*2.4,r:.22+.76*sin(i*42)**2,delay:(i%8)*.043}));
 function glow(x,y,r,color){
   const gradient=g.createRadialGradient(x,y,0,x,y,r);
   gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(255,194,90,0)');
   g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);
 }
 function spark(x,y,r){
   glow(x,y,r*4,'#ffbd5080');glow(x,y,r*1.4,'#fff4c4');
   g.fillStyle='#fffae0';g.beginPath();
   for(let i=0;i<16;i++){
     const size=i%2?r*.12:i%4?r*.48:r*1.35;
     g.lineTo(x+size*cos(i*PI/8),y+size*sin(i*PI/8));
   }
   g.fill();
 }
 // A transparent frame from the main particle renderer feeds both views and their reflections.
 const tree=document.createElement('canvas'),buffer=tree.getContext('2d');
 let frame=null;
 function pine(x,base,L,mirror=false){
   if(!frame)return;
   g.save();g.translate(x,base);
   g.imageSmoothingQuality='high';
   const scale=L/frame.unit,left=-frame.cx*scale,top=-(frame.topY+frame.unit)*scale;
   const width=frame.w*scale,height=frame.h*scale;
   if(!mirror){
     g.drawImage(tree,left,top,width,height);
   }else{
     g.scale(1,-.56);
     const bands=64;
     for(let i=0;i<bands;i++){
       const offset=sin(i*2.8+clock*4)*L*.014;
       g.drawImage(tree,0,i*tree.height/bands,tree.width,tree.height/bands,
         left+offset,top+i*height/bands,width,height/bands+.35);
     }
   }
   g.restore();
 }
 function sphere(x,y,r){
   g.save();g.translate(x,y);
   g.strokeStyle='#ffd391a0';g.lineWidth=1.4;
   g.beginPath();g.moveTo(0,-r);g.lineTo(0,-r*3);g.stroke();
   g.fillStyle='#a47945';g.fillRect(-r*.11,-r*1.08,r*.22,r*.09);
   g.fillStyle='#ffe3a2';
   for(let j=-4;j<=4;j++)g.fillRect(j*r*.023,-r*1.077,r*.006,r*.08);
   spark(r*.97,-r*.23,r*.045);
   g.beginPath();g.arc(0,0,r,0,PI*2);g.clip();
   g.fillStyle='#061635';g.fillRect(-r,-r,2*r,2*r);
   if(village.naturalWidth)g.drawImage(village,-r,-r,2*r,1.56*r);
   g.fillStyle='#0c2342';g.fillRect(-r,r*.43,r*2,r);
   pine(0,r*.43,r*1.02);
   g.save();g.globalAlpha*=.46;pine(0,r*.43,r*1.02,true);g.restore();
   const glass=g.createRadialGradient(0,0,r*.55,0,0,r);
   ['#abcfff00','#81b9ff12','#b3deff42','#fff9deac','#8fbbff30','#ffe5a6'].forEach((c,i)=>glass.addColorStop([0,.6,.87,.94,.98,1][i],c));
   g.fillStyle=glass;g.fillRect(-r,-r,2*r,2*r);
   g.rotate(-.65);g.scale(1,.17);glow(0,-4.85*r,.48*r,'#fffdf3ca');
   g.restore();
 }
 function draw(w,h){
   const d=min(2,devicePixelRatio||1);
   if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
     canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
   }
   g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
   const x=w/2,L=min(w*.83,h*.54),base=h*.68,water=h*.81;
   const zoom=ease((age-4.05)/1.35),dive=ease((age-6.65)/1.25);
   g.save();canvas.style.opacity=1-ease((age-6.95)/.95);
   g.fillStyle='#030c20';g.fillRect(0,0,w,h);
   if(village.naturalWidth){
     g.drawImage(village,0,0,w,h*.735);
     g.save();g.translate(0,base);g.scale(1,-.68);
     g.drawImage(village,0,-base,w,h*.735);g.restore();
   }
   g.save();g.globalCompositeOperation='lighter';
   for(let i=0;i<220;i++){
     const u=i/220,y=h*(.16+.06*sin(8*u+clock*.36)+.024*sin(u*19-clock*.5));
     const aurora=g.createLinearGradient(0,0,0,y);
     aurora.addColorStop(0,'#00000000');aurora.addColorStop(.8,u<.5?'#2be8c9':'#ad81ff');aurora.addColorStop(1,'#00000000');
     g.globalAlpha=.17*Math.abs(2*u-1)*(.77+.23*sin(i*19));g.fillStyle=aurora;
     g.fillRect(u*w,0,w/220+1,y);
   }
   g.restore();
   const lake=g.createLinearGradient(0,base,0,h);
   lake.addColorStop(0,'#06112b59');lake.addColorStop(1,'#03091cea');
   g.fillStyle=lake;g.fillRect(0,base,w,h-base);
   for(let i=0;i<1300;i++){
     const p=dust[i],v=p.delay/.42;
     g.fillStyle=i%5?'#93cfff19':'#ffc48233';
     g.fillRect(w*(p.phase/6.284)+4*sin(clock+v*171),base+v*h*.32,1+v*9,.65);
   }
   g.save();g.globalAlpha*=1-zoom;
   const fall=ease((age-.24)/.98);
   const sy=h*(h<451?.23:.335);
   if(age<1.52){
     g.save();g.globalAlpha*=1-ease((age-1.19)/.32);
     for(let i=0;i<540;i++){
       const p=dust[i],q=p.phase,r=(1-fall)*min(w,h)*(.009+p.delay*.21);
       const a=q+clock*.27;
       const flake=.32+.68*Math.pow(absCos(3*q),12);
       g.fillStyle=i%4?'#43ee90cf':'#ffd66c';
       g.fillRect(x+cos(a)*r*flake,sy+fall*(water-sy)+sin(a)*r*flake,1.2,1.2);
     }
     spark(x,sy+fall*(water-sy),min(w,h)*(.023+.021*fall));g.restore();
   }
   const impact=max(0,age-1.17);
   g.save();g.translate(x,water);g.scale(1,min(.31,h/w*.23));
   g.globalCompositeOperation='lighter';
   const opacity=g.globalAlpha*(1-ease(impact/2.7));
   for(let i=0;i<3000;i++){
     const p=dust[i%dust.length],u=i/3000,a=u*30+clock*.4;
     const r=w*(.06+u*.46+p.dy*.014)*(1-.94*ease(age/1.17)+1.2*ease(impact/1.54));
     g.globalAlpha=opacity*(.48+.39*sin(p.phase+clock*2))*(1-u*.75);
     g.fillStyle=i%3?'#ffcd59':'#32f990';g.fillRect(r*cos(a),r*sin(a),1.45,5);
   }
   for(let j=0;j<4;j++){
     const k=ease((impact-j*.13)/1.48);
     if(k>0){g.globalAlpha=opacity*(1-k);g.beginPath();g.arc(0,0,k*w*.53,0,PI*2);g.strokeStyle='#ffe3a2';g.lineWidth=2;g.stroke()}
   }
   g.restore();
   if(impact>0&&zoom<1){
     glow(x,water,L*.48*(1-ease(impact/.95))+.1,'#fff2c8');
     for(const strand of trails){
       const u=(impact-strand.delay)/1.87;
       if(u<=0||u>1.34)continue;
       g.save();g.globalAlpha*=.72*(1-ease((u-.65)/.68));
       for(let j=0;j<42;j++){
         const k=u-j*.008;if(k<0)break;
         const a=strand.a+k*8;
         const r=L*strand.r*sin(PI*min(k,1))*.54;
         const xx=x+r*cos(a),yy=water-(water-base+L)*min(1,k)+r*sin(a)*.24;
         g.fillStyle=(j+Math.floor(strand.a))%3?'#2af589':'#ffcc4d';
         g.fillRect(xx+sin(j*77)*j*.045,yy,2.35-j*.044,2.35-j*.044);
       }
       g.restore();
     }
     const height=L*(1+zoom*2);
     pine(x,base+zoom*L,height);
     g.globalAlpha*=.32;pine(x,base+zoom*L,height,true);
   }
   g.restore();
   if(zoom>0){
     g.save();g.globalAlpha*=zoom;
     g.fillStyle='#02091ad9';g.fillRect(0,0,w,h);
     const R=min(w*.355,h*.34);
     for(let i=0;i<52;i++){
       const p=dust[i];glow(p.phase*w/6.28,p.delay*h*2.4,4+p.s*9,i%3?'#ffce7850':'#8abfff52');
     }
     const r=R*(.08+.92*zoom)+dive*max(w,h);
     sphere(x,h*.5,r);
     if(age>5.05){
       for(let j=85;j>=0;j--){
         const k=min(1,(age-5.05-j*.006)/1.95);if(k<0)continue;
         const a=k*PI*2;
         const xx=x+sin(a)*min(w*.42,R*1.46),yy=h*.5+R*(sin(2*a)*.55-.5*k);
         if(!j)spark(xx,yy,R*.089);
         else{g.fillStyle=j%2?'#ffe5a3ac':'#fff3ce78';g.fillRect(xx+sin(j*17)*j*.05,yy+cos(j*27)*j*.05,2-j*.018,2-j*.018)}
       }
     }
     g.restore();
   }
   g.restore();
 }
 function absCos(x){return Math.abs(cos(x))}
 return {step(dt,w,h,now){
   if(!reduced)clock+=dt;
   if(playing)age+=dt;
   if(age>1.72&&age<6.94){
     frame=renderTree(now,(age-1.72)/1.55,age);
     const source=frame.stage;
     if(tree.width!==source.width||tree.height!==source.height){
       tree.width=source.width;tree.height=source.height;
     }
     buffer.globalCompositeOperation='copy';
     buffer.drawImage(source,0,0);
     // Compensate for light lost when the full tree is reduced to a small ornament.
     buffer.save();
     buffer.globalCompositeOperation='lighter';
     buffer.globalAlpha=.44;
     buffer.drawImage(source,0,0);
     buffer.globalCompositeOperation='source-over';
     buffer.globalAlpha=1;
     buffer.drawImage(frame.lights,0,0);
     buffer.restore();
   }
   if(age>=10.6){close();return}
   if(age<8&&(!reduced||canvas.dataset.ready!==String(village.naturalWidth)||canvas.width!==Math.round(w*min(2,devicePixelRatio||1))||canvas.height!==Math.round(h*min(2,devicePixelRatio||1)))){draw(w,h);paintSnow(g,now);canvas.dataset.ready=String(village.naturalWidth)}
   if(age>=8&&canvas.width>1)canvas.width=1;
   return age;
 }};
}

// Mirror narrow bands of the rendered tree, with a different displacement per wave.
export function lakeReflection(g,stage,w,h,shore,time,opacity){
 const {sin,min}=Math;
 if(shore>=h||opacity<=0||shore<=0)return;
 const depth=h-shore;
 g.save();g.globalAlpha=opacity;
 const water=g.createLinearGradient(0,shore,0,h);
 water.addColorStop(0,'#112d5055');water.addColorStop(1,'#030a1ddd');
 g.fillStyle=water;g.fillRect(0,shore,w,depth);
 g.globalCompositeOperation='lighter';
 for(let i=0;i<64;i++){
   const v=i/64,y=shore+v*depth;
   const dx=(2+10*v)*(sin(i*5.4+time*2)+sin(i*.63-time*1.8));
   const sy=(shore-v*min(shore*.85,depth*2.85))*stage.height/h;
   g.globalAlpha=opacity*(1-v)**1.7*(.22+.12*sin(i*31+time));
   g.drawImage(stage,0,sy,stage.width,stage.height/h*2.7,dx,y,w,depth/64+.35);
 }
 for(let i=0;i<370;i++){
   const v=(i*.1379)%1;
   g.globalAlpha=opacity*(1-v)*(.1+.09*sin(i+time*1.65));
   g.fillStyle=i%4?'#79bdff':'#ffd78e';
   g.fillRect(w*((i*.618)%1)+6*sin(i+time),shore+v*depth,3+12*v,.8);
 }
 g.restore();
}
