export let en=false;
try{en=localStorage.getItem('treeLanguage')==='en'}catch{}
export function toggle(){en=!en;try{localStorage.setItem('treeLanguage',en?'en':'zh')}catch{}}
export const t=(cn,eng)=>en?eng:cn;
const strings={
'烟花':'Fireworks','挂照片':'Photos','礼物':'Gift','贺卡':'Card','换一组':'Shuffle','取下照片':'Remove photo','再拆一次':'Open another','做成贺卡':'Make a card','保存高清贺卡':'Save HD card','也可以长按或右键保存上方图片':'You can also hold or right click the image to save it.',
'照片预览':'Photo preview','关闭照片':'Close photo','圣诞祝福':'Christmas wish','关闭祝福':'Close wish','圣诞贺卡':'Christmas card','关闭贺卡':'Close card','高清贺卡预览':'Card preview','贺卡祝福语':'Card message','写一句祝福':'Write a wish','点亮星星':'Light up the star','音量':'Volume','缩小':'Zoom out','放大':'Zoom in','重置视角':'Reset view',
'左右拖动或使用方向键旋转圣诞树，滚轮缩放':'Drag or use arrow keys to rotate. Scroll to zoom.',
'点击照片可以放大或取下':'Tap a photo to enlarge or remove it.',
'浏览器空间不足，本次更改未保存':'Browser storage full. Changes were not saved.',
'最多挂 8 张，点击照片可以取下':'Up to 8 photos. Tap one to remove it.',
'有照片无法读取，请试试 JPG 或 PNG':'Try a JPG or PNG image.',
'照片仅保存在本机，点击照片可以取下':'Photos stay on this device. Tap a photo to remove it.',
'已取下照片':'Photo removed','音乐加载失败，点击音符重试':'Tap the music note to retry.',
'当前浏览器暂时无法播放音乐':'Music is unavailable in this browser.',
'贺卡生成失败，请稍后再试':'Could not create the card. Please try again.',
'圣诞小狗':'Christmas puppy','圣诞小猫':'Christmas kitten','圣诞小驯鹿':'Little reindeer','雪地狐狸':'Snow fox','热巧克力':'Hot cocoa','礼物旁的小白兔':'Bunny with a gift','雪中小屋':'Snowy cabin','雪人':'Snowman','山间日落':'Mountain sunset','圣诞礼物':'Christmas present','红雀':'Cardinal','姜饼人':'Gingerbread cookie','姜饼屋':'Gingerbread house','小企鹅':'Penguin chicks'
};
export const tr=s=>en?strings[s]||s:s;
const updates=[];
for(const el of document.querySelectorAll('[aria-label],[title],[placeholder],[alt]')){
 for(const key of ['aria-label','title','placeholder','alt']){
   const s=el.getAttribute(key);
   if(strings[s])updates.push(()=>el.setAttribute(key,tr(s)));
 }
}
for(const el of document.querySelectorAll('.tools button,#swap,#remove,#again,#useWish,#download,#post small')){
 const node=el.lastChild,original=node.textContent;
 updates.push(()=>node.textContent=tr(original));
}
export function translate(){
 document.documentElement.lang=en?'en':'zh-CN';
 document.getElementById('lang').textContent=t('EN','中文');
 document.getElementById('lang').title=t('Switch to English','切换到中文');
 for(const update of updates)update();
 const touch=matchMedia('(pointer:coarse)').matches;
 document.getElementById('hint').innerHTML=[t('拖动旋转','Drag to rotate'),touch?t('双指缩放','Pinch to zoom'):t('滚轮缩放','Scroll to zoom'),t('点击星星','Tap the star')].join(' <i>✦</i> ');
}
