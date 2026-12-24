// All measurements are in the 720 by 960 card coordinate system.
export function drawTrim(c,trim){
  c.save();
  c.lineJoin='round';
  c.lineCap='round';
  const gold='#ffdc92',light='#fff4c9',ink='#8e5629';
  function path(d,fill,line,width=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
  }
  function dot(x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();
  }
  function ramp(x,y,dx,dy,colors){
    const g=c.createLinearGradient(x,y,dx,dy);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function sparkle(x,y,s,col=light){
    c.save();c.translate(x,y);c.scale(s,s);
    path('M0 -1 Q.07 -.09 .77 0 Q.07 .09 0 1 Q-.07 .09 -.77 0 Q-.07 -.09 0 -1',col);
    c.restore();
  }
  function sprig(x,y,angle,size){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
    path('M0 0Q34 1 65 -8',null,'#c5ac6c',1.5);
    for(let i=0;i<21;i++){
      const u=i/21,a=u*56,b=-u*u*6;
      for(const side of [-1,1]){
        const len=(.45+.55*Math.sin(u*3.1))*(13+4*Math.sin(i*9.3+side));
        const p='M'+a+' '+b+'q9 '+side*3+' '+(10+u*6)+' '+(side*len-3*u);
        path(p,null,['#2f8769','#0d5747','#7aaf82'][i%3],1.8);
        if(i%4===2)path(p,null,'#e5df9d',.8);
      }
    }
    c.restore();
  }
  function berries(x,y){
    for(const [u,v,r] of [[0,0,4.8],[8,3,4.4],[3,9,4.2]]){
      dot(x+u,y+v,r,'#7d1025');dot(x+u-.4,y+v-.8,r*.83,'#da3032');dot(x+u-1.4,y+v-2,1.2,'#ffcf92');
    }
  }
  function bell(x,y,rot,s){
    c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
    const brass=ramp(-18,0,18,0,['#83411b','#f0ae47','#fff7b1','#e8982d','#975020','#f9c455']);
    path('M-3 1C-8 -9 8 -9 3 1',null,light,2);
    path('M-19 29 C-9 20 -18 1 0 0 C18 1 9 20 19 29Q0 36 -19 29',brass,gold,1);
    path('M-14 22Q0 18 14 22M-15 25Q0 21 15 25',null,ink,1);
    path('M-11 16Q-11 6 -5 5',null,light,1.7);
    path('M-19 29Q0 24 19 29Q1 38 -19 29Z','#5b2a17',gold,1.7);
    dot(0,32,4.6,brass);sparkle(-5,13,5);
    c.restore();
  }
  function bells(){
    c.save();c.translate(48,38);c.rotate(-.22);
    bell(-5,3,.38,.85);bell(7,3,-.38,1);
    const silk=ramp(0,-11,1,7,['#f96347','#ae0d23','#5c0920','#cf2734']);
    for(const dir of [1,-1]){
      c.save();c.scale(dir,1);
      path('M1 1Q7 10 26 10L20 14L22 19Q8 15 1 1',silk,'#ef8863',.6);
      path('M1 0C23 -20 25 -14 22 0Q19 9 1 3Z',silk,'#f99a64',1);
      path('M2 1Q21 -6 20 1Q17 5 2 1','#650d1f');
      c.restore();
    }
    dot(0,1,5.4,gold);dot(0,1,4.6,'#b81022');sparkle(-1,-1,3);
    c.restore();
  }
  function snowflake(x,y,r,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r/24,r/24);
    c.shadowColor='#86ccff';c.shadowBlur=4;
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);
      path('M0 0V-22M-6 -18L0 -12L6 -18M-4 -22L0 -18L4 -22',null,'#d5efff',1.45);
      path('M0 -4L4 -8L7 -4',null,'#fefbe6',1.05);
      dot(0,-24,1.4,'#fff7d7');
    }
    dot(0,0,2.5,gold);c.restore();
  }
  c.strokeStyle=gold;c.lineWidth=1.2;c.strokeRect(14,14,692,932);
  c.lineWidth=.7;c.strokeStyle='#fbdc9ccb';c.strokeRect(18,18,684,924);
  for(const dir of [1,-1]){
    c.save();
    if(dir===-1){c.translate(720,0);c.scale(-1,1)}
    if(trim===1){
      sprig(36,27,.06,1.32);sprig(49,27,.25,.88);sprig(24,25,1.57,1.26);
      sprig(25,30,1.33,.83);berries(81,26);berries(24,64);
      bells();sparkle(112,39,5);sparkle(35,101,6);
      sprig(24,936,-.03,1.1);sprig(27,936,-1.46,.9);sprig(26,936,-.43,.57);
      berries(31,916);berries(51,926);sparkle(78,922,6);sparkle(29,872,4);
    }else if(trim===2){
      for(const [x,y,r] of [[37,90,13],[66,60,24],[104,37,10]]){
        const end=y-r-2;
        c.beginPath();c.moveTo(x,18);c.lineTo(x,end);
        c.lineWidth=.9;c.strokeStyle='#b6dcf3';c.stroke();
        for(let b=23;b<end;b+=10)dot(x,b,1.5,light);
        snowflake(x,y,r,0);
      }
      sparkle(33,50,7);sparkle(88,86,5);sparkle(51,119,4);
      snowflake(42,918,19,.23);snowflake(77,932,9,0);snowflake(29,877,9,.12);
      sparkle(63,909,6);sparkle(38,857,5);sparkle(101,930,5);
    }else{
      sparkle(45,47,11);sparkle(45,917,11);
    }
    c.restore();
  }
  c.restore();
}
