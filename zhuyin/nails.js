const Salon=(()=>{
 const box=document.createElement('dialog')
 box.id='salon'
 box.innerHTML=`<div class="salTop"></div>
 <div class="desk"><div class="silk"><div class="line" id="handsN"></div><canvas width="1533" height="1284"></canvas></div><div id="toolsN"></div></div>
 <div id="stepsN" class="line"></div>`
 document.body.append(box)
 const cv=box.querySelector('canvas'),ctx=cv.getContext('2d'),tools=$('#toolsN')
 const key=paintKey+'.manicure', blank=()=>({color:'#ffceb9',finish:0,art:[]})
 function blossom(){
  return Array.from({length:10},(_,i)=>({
   color:['#f88ea9','#ff749c','#ff99b6','#ee5c88','#ff96b2'][i%5],finish:2,
   art:i%2?[{icon:'🌸',x:0,y:-7,s:62,r:15},...[-2,-1,0,1,2].map(j=>({icon:'pearl',x:j*15,y:46-j*j*3,s:14,r:0}))]:[{icon:'✨',x:0,y:-4,s:45,r:0}]
  }))
 }
 let set=Array.from({length:10},blank),side=0,index=1,zoom=false,tab=0,pick=-1,drag=false
 const history=[],future=[],snapshot=()=>JSON.parse(JSON.stringify(set))
 try{const data=JSON.parse(localStorage.getItem(key));if(data?.length===10)set=data;else if(trial)set=blossom()}catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify(set))}catch{alert('空間不足，美甲暫時只保留在此頁。')}}
 function remember(){history.push(snapshot());if(history.length>50)history.shift();future.length=0}
 const current=()=>set[side*5+index]
 const colors='ff749c f34e78 ff907a ffd074 c895f9 92b7ff 85e1bd fff3ed 922354 922fa0 2855ac 473358'.split(' ').map(x=>'#'+x)
 const packs=[colors,['🌸','🎀','🍓','🦋','🐾','🌙','🍒','🐰','🌼','🍀','🐱','🩷'],['💎','💖','✨','⭐','🔮','💍','👑','❄️','🫧','💠','🌟','🦪']]
 // Noto Color Emoji tiles, 6 columns in pack order (see nail-art-license.txt).
 const tiles=packs.slice(1).flat(),sheet=new Image()
 sheet.onload=()=>{
  if(box.open&&!market)show()
  if($('#album').open&&!$('#compose').hidden)compose()
 }
 sheet.src='nail-art.png'
 function decoration(g,a){
  const product=nailGoods[a.product]
  if(product?.type==='gem'){
   if(!product.i){
    for(let i=-2;i<=2;i++){g.save();g.translate(i*a.s*.19,-i*i*a.s*.05);decoration(g,{icon:'pearl',s:a.s*.21});g.restore()}
    return
   }
   g.shadowColor='#823517aa';g.shadowBlur=4;g.shadowOffsetY=2
   decoration(g,{icon:a.icon,s:a.s})
   g.shadowBlur=0;g.shadowOffsetY=0
   for(let i=-1;i<2;i++){
    g.save();g.translate(i*a.s*.19,a.s*(.39-i*i*.06));decoration(g,{icon:'pearl',s:a.s*.15});g.restore()
   }
   g.translate(a.s*.23,-a.s*.25);decoration(g,{icon:'✨',s:a.s*.36})
   return
  }
  if(a.icon==='🌸' &&artboards[1].naturalWidth){
   g.save()
   g.scale(a.s/144,a.s/144);g.translate(-309,-216)
   g.clip(new Path2D('M289 190 Q282 167 309 150 Q335 168 333 189 Q357 176 377 200 Q374 228 347 232 Q355 259 329 277 Q312 274 301 260 Q284 282 263 275 Q251 250 266 232 Q239 225 240 204 Q255 178 289 190Z'))
   g.drawImage(artboards[1],0,0,800,559.47)
   g.restore();return
  }
  if(a.icon==='pearl'){
   const pearl=g.createRadialGradient(-a.s*.18,-a.s*.2,0,0,0,a.s/2)
   pearl.addColorStop(0,'white');pearl.addColorStop(.58,'#fff1dd');pearl.addColorStop(1,'#bd7447')
   g.fillStyle=pearl;g.beginPath();g.arc(0,0,a.s/2,0,7);g.fill();return
  }
  const tile=premiumIcons.indexOf(a.icon)
  if(tile>=0&&premium.naturalWidth){
   g.drawImage(premium,tile%10*128,Math.floor(tile/10)*128,128,128,-a.s/2,-a.s/2,a.s,a.s)
   return
  }
  const i=tiles.indexOf(a.icon)
  if(sheet.naturalWidth&&i>=0){
   g.drawImage(sheet,i%6*128,Math.floor(i/6)*128,128,128,-a.s/2,-a.s/2,a.s,a.s)
  }else{
   g.fillStyle='#231624'
   g.textAlign='center';g.textBaseline='middle'
   g.font=a.s+'px "Apple Color Emoji","Noto Color Emoji",system-ui'
   g.fillText(a.icon,0,0)
  }
 }
 function sample(icon){
  const i=tiles.indexOf(icon)
  return sheet.naturalWidth?`<span style="display:inline-block;vertical-align:middle;width:32px;height:32px;background:url(nail-art.png) -${i%6*32}px -${Math.floor(i/6)*32}px/192px 128px"></span>`:icon
 }
 // Coordinates are in the left-hand drawing, reflected for the right hand.
 const tips=[[521,338,.68,76],[366,108,.11,68],[267,67,0,70],[165,101,-.12,64],[69,202,-.25,57]]
 // Reference coordinates use the original artwork scaled to 800 px wide.
 const artboards=['hand','detail','camera'].map(name=>{
  const img=new Image()
  img.onload=()=>{if(box.open)draw();if(album.open&&!$('#compose').hidden)compose()}
  img.src='salon-'+name+'.png'
  return img
 })
 const centers=[[431,304,.59,42,66],[369,148,.29,54,73],[287,102,.09,44,65],[212,128,.24,42,62],[112,198,-.10,35,54]]
 function stamp(g,n,[x,y,r,w,h],flip=false,active=false){
  g.save();g.translate(x,y);g.rotate(r);g.scale(w/100*(flip?-1:1),h/130);nail(g,n,active);g.restore()
 }
 function nail(g,n,active=false){
  g.save()
  g.beginPath();g.moveTo(0,-65);g.bezierCurveTo(39,-65,50,-43,50,0);g.bezierCurveTo(50,49,42,65,0,65);g.bezierCurveTo(-42,65,-50,49,-50,0);g.bezierCurveTo(-50,-43,-39,-65,0,-65);g.closePath()
  g.fillStyle=n.color;g.fill()
  g.lineWidth=1.3;g.strokeStyle='#d7807980';g.stroke();g.clip()
  if(n.polish)specialPolish(g,nailGoods[n.polish])
  if(n.finish===1){
   const grad=g.createLinearGradient(0,-60,0,60);grad.addColorStop(0,'#fff0');grad.addColorStop(1,'#fff9ed');g.fillStyle=grad;g.fill()
  }
  if(n.finish===2){
   const fade=g.createLinearGradient(0,-60,0,65)
   fade.addColorStop(0,'#ffd8ef22');fade.addColorStop(.45,'#eb005838');fade.addColorStop(1,'#ffede9aa')
   g.fillStyle=fade;g.fill()
   for(let j=0;j<650;j++){g.fillStyle=j%2?'#fffd':'#fff5';g.fillRect((j*73.07)%100-50,j*j*7.85%130-65,.32,.32)}
   for(let i=0;i<110;i++){g.fillStyle=i%2?'#fff9':'#ffe292';g.beginPath();g.arc(i*47%101-50,i*i*13%131-65,.4+i%4*.25,0,7);g.fill()}
  }
  const gloss=g.createLinearGradient(-50,0,50,0)
  ;['#80203033','#fff9','#fff1','#fff0','#85213533'].forEach((c,i)=>gloss.addColorStop(i/4,c))
  g.fillStyle=gloss;g.fill()
  g.fillStyle='#ffffffba';g.beginPath();g.ellipse(-25,-33,5,20,.42,0,7);g.fill()
  if(n.magic)magic(g,nailGoods[n.magic])
  n.art.forEach((a,j)=>{
   g.save();g.translate(a.x,a.y);g.rotate(a.r*Math.PI/180)
   decoration(g,a)
   if(active&&zoom&&pick===j){g.beginPath();g.arc(0,0,a.s*.59,0,7);g.setLineDash([3,2]);g.lineWidth=1;g.strokeStyle='#fff';g.stroke()}
   g.restore()
  })
  g.restore()
 }
 function hand(g,s,editing=false){
  g.save()
  if(s){g.translate(600,0);g.scale(-1,1)}
  const shape=new Path2D('M150 1200 L150 640 Q165 540 100 440 L34 213 C15 142 89 131 107 194 L142 291 L123 108 C115 29 199 29 206 97 L225 250 L223 65 C224 -9 309 -9 310 65 L310 247 L325 102 C335 29 417 41 409 114 L394 311 Q396 400 480 313 C535 242 604 309 556 368 L450 508 Q390 571 399 640 L399 1200Z')
  const skin=g.createLinearGradient(65,330,480,300)
  skin.addColorStop(0,'#efaa91');skin.addColorStop(.48,'#ffe0c6');skin.addColorStop(1,'#ffbba3')
  g.fillStyle=skin;g.shadowColor='#93294655';g.shadowBlur=20;g.shadowOffsetY=9;g.fill(shape);g.shadowColor='transparent'
  g.strokeStyle='#ba6c58';g.lineWidth=2;g.stroke(shape)
  tips.forEach(([x,y,r,w],i)=>{
   g.save();g.translate(x,y);g.rotate(r);g.scale((s?-1:1)*w/100,w/100)
   nail(g,set[s*5+i],editing&&index===i);g.restore()
  })
  if(editing){
   for(let i=0;i<15;i++){
    const x=152+i*17,y=555+Math.pow(i-7,2)*.53
    g.fillStyle='#fffb';g.beginPath();g.arc(x,y,15,0,7);g.fill()
    g.save();g.translate(x,y);decoration(g,{icon:'pearl',s:16});g.restore()
   }
   g.save();g.translate(270,569);decoration(g,{icon:'🎀',s:98});g.restore()
  }
  g.restore()
 }
 function pose(g,mode){
  if(!mode)return
  if(mode===1&&artboards[2].naturalWidth){
   // Composite just the two illustrated hands over MIYA's live makeup.
   for(let right=0;right<2;right++){
    g.save()
    g.translate(450,602);g.scale(1.75,1.75);g.translate(-282,-365)
    const mask=new Path2D(right?
     'M298 405 Q294 387 330 361 L342 331 Q351 315 359 329 L365 314 Q376 298 383 317 Q396 312 398 333 Q416 322 406 355 Q399 397 355 416 L342 446 L313 446Z':
     'M267 406 Q273 386 231 357 Q221 314 207 330 L201 313 Q190 298 183 319 Q169 313 167 335 Q150 324 161 361 Q172 400 214 416 L226 446 L253 446Z')
    g.clip(mask)
    g.drawImage(artboards[2],0,0,800,559.47)
    const points=right?[[350,336,.4,17,26],[373,322,.3,23,32],[391,328,.23,15,23],[404,342,.23,12,20]]:
     [[215,338,-.4,18,25],[194,323,-.29,23,32],[175,329,-.25,15,24],[163,343,-.18,12,21]]
    points.forEach((pt,i)=>stamp(g,set[right*5+i+1],pt))
    g.restore()
   }
   return
  }
  for(let s=0;s<2;s++){
   g.save()
   const sign=s?1:-1
   g.translate(450+sign*[0,251,270,215][mode],mode===3?355:mode===2?474:512)
   g.rotate(sign*(mode===1?.32:-.13))
   const k=[0,.49,.62,.68][mode];g.scale(k,k);g.translate(-270,0)
   hand(g,s);g.restore()
  }
 }
 function draw(){
  const img=artboards[+zoom]
  ctx.setTransform(3,0,0,3,0,-162)
  ctx.clearRect(0,54,511,428)
  if(!img.naturalWidth)return
  ctx.save()
  if(side&&!zoom){ctx.translate(511,0);ctx.scale(-1,1)}
  ctx.drawImage(img,0,0,800,800*img.height/img.width)
  if(zoom){
   // Mirror a strip of satin from beside the finger over the printed rotate handle.
   ctx.save()
   ctx.clip(new Path2D('M339 123 Q375 115 376 159 Q389 195 385 239 L347 236Z'))
   ctx.translate(526,0);ctx.scale(-1,1);ctx.drawImage(img,0,0,800,800*img.height/img.width)
   ctx.restore()
   stamp(ctx,current(),[268,232,.05,222,318],false,true)
  }else{
   centers.forEach((c,i)=>stamp(ctx,market&&choice&&i===index?applyProduct(current(),choice):set[side*5+i],c,!!side))
  }
  ctx.restore()
 }
 const btn=(id,title,on=false)=>`<button data-do="${id}" class="${on?'on':''}">${title}</button>`
 function show(){
  const n=current(),a=n.art[pick]
  const oldScroll=tools.querySelector('.rack')?.scrollTop||0
  const sameTab=tools.dataset.tab===String(tab)
  tools.dataset.tab=tab
  box.classList.toggle('detailN',zoom)
  box.classList.toggle('rightN',!!side&&!zoom)
  const title=zoom?['拇指','食指','中指','無名指','小指'][index]+' '+(index+1)+'/5':'MIYA 美甲沙龍'
  box.querySelector('.salTop').innerHTML=btn(zoom?'zoom':'exit',zoom?'← 返回手掌':'← 化妝間',true)+'<strong>'+title+'</strong><b>'+(wallet?.coins?.toLocaleString()??'試玩')+'</b>'
  $('#handsN').innerHTML='<div>'+(zoom?'':btn('left','左手',!side)+btn('right','右手',side))+'</div><div>'+btn('undo','↶')+btn('redo','↷')+'</div>'
  $('#handsN [data-do=undo]').ariaLabel='復原'
  $('#handsN [data-do=redo]').ariaLabel='重做'
  $('#stepsN').innerHTML=zoom?btn('prev','← 上一指')+btn('zoom','✓　完成',true)+btn('next','下一指 →'):btn('wipe','🧴 卸甲')+btn('store','🛍️ 商店')+btn('library','📖 相簿')+btn('photo','📷 完成拍照',true)
  tools.classList.toggle('zoomed',zoom)
  tools.innerHTML='<div class="line">'+['指甲油','貼紙','鑽飾'].map((v,i)=>btn('tab'+i,v,i===tab)).join('')+'</div><div class="rack">'+packs[tab].map((v,i)=>`<button data-do="add${i}" class="${n.color===v||a?.icon===v?'chosen':''}" aria-label="${v}">${tab?sample(v):'<i style="--polish:'+v+'"></i>'}</button>`).join('')+'</div>'+
  (!tab?'<div class="line">'+['純色','漸層','亮粉'].map((v,i)=>btn('fx'+i,v,i===n.finish)).join('')+'</div>':a?`<label>大小 <input type="range" data-prop="s" min="12" max="84" value="${a.s}"></label><br><label>旋轉 <input type="range" data-prop="r" min="-180" max="180" value="${a.r}"></label><br>${btn('copy','複製')} ${btn('delete','刪除')}`:'點選圖案，加到指甲上')+
  '<button class="wide on" data-do="all">✦　套用五指　✦</button>'
  if(zoom)tools.querySelector('.wide').insertAdjacentHTML('afterend',btn('clean','卸甲'))
  const rack=tools.querySelector('.rack')
  if(!tab){
   const order=[0,2,7,4,5,6,3,1,8]
   const items=[...rack.children]
   for(const [j,k] of order.entries()){
    const item=items[k]
    item.style.setProperty('--x',String([571,660,748][j%3]))
    item.style.setProperty('--y',String([147,232,317][Math.floor(j/3)]))
    item.classList.add('bottle')
    rack.append(item)
   }
   for(const k of [9,10,11])rack.append(items[k])
  }
  if(sameTab)rack.scrollTop=oldScroll
  draw()
 }
 const categories={polish:'指甲油',gem:'鑽飾',pack:'貼紙包',magic:'魔法',mine:'已擁有'}
 let market=false,category='polish',choice=null,variant=0,paying=null,confirming=false
 const products=Object.values(nailGoods)
 const premiumIcons=products.filter(p=>['gem','pack'].includes(p.type)).flatMap(p=>p.style.split(' '))
 const premium=new Image()
 premium.onload=()=>{if(box.open)draw()}
 premium.src='nail-premium.png'
 function applyProduct(n,item){
  const {id,type,style}=item
  if(type==='polish')return {...n,polish:id,finish:0}
  if(type==='magic')return {...n,magic:id}
  return {...n,art:[...n.art,{product:id,icon:style.split(' ')[variant],x:0,y:0,r:0,s:58}]}
 }
 function shopView(message=''){
  box.classList.add('market')
  const list=products.filter(p=>category==='mine'?owned(p.id):p.type===category)
  const coins=wallet?.coins??0
  const itemButton=p=>{
   const icon=p.type==='polish'?'<span style="background:linear-gradient(145deg,'+p.style.split(' ').join(',')+')"></span>':p.style.split(' ')[0]
   return `<button data-item="${p.id}" class="${choice===p?'chosen':''}"><em>${icon}</em>${p.name}<small>${owned(p.id)?'✅ 已擁有':'🪙 '+p.price}</small></button>`
  }
  let info=message,actions=''
  if(choice){
   const p=choice,diff=coins-p.price
   if(p.type==='pack')actions+='<div class="variants">'+p.style.split(' ').map((v,i)=>btn('variant'+i,v,i===variant)).join('')+'</div>'
   if(owned(p.id))actions+=btn('use','使用 '+p.name,true)
   else if(confirming){
    info=p.name+'　🪙 '+coins+' − '+p.price+' ＝ '+diff
    actions+=btn('no','取消')+btn('pay','確認購買',true)
   }else{
    info=message||('試用 '+p.name+(diff<0?' · 還差 🪙 '+(-diff):''))
    if(diff>=0)actions+=btn('buy','購買 🪙 '+p.price,true)
   }
  }
  const scroll=tools.querySelector('.products')?.scrollTop||0
  tools.innerHTML='<div class="categories">'+Object.entries(categories).map(([k,v])=>btn(k,v,k===category)).join('')+'</div><div class="products">'+(list.map(itemButton).join('')||'還沒有收藏')+'</div><div class="checkout"><div role="status">'+info+'</div>'+actions+'</div>'
  tools.querySelector('.products').scrollTop=scroll
  $('#stepsN').innerHTML=btn('leave','← 返回美甲')+btn('free','🌸 免費櫻花套組')+btn('stop','移除魔法')
  box.querySelector('.salTop b').textContent=wallet?.coins?.toLocaleString()??'試玩'
  draw()
 }
 function leaveShop(){
  market=false;choice=null;confirming=false;box.classList.remove('market');show()
 }
 function wearProduct(){
  remember()
  const n=applyProduct(current(),choice)
  set[side*5+index]=n
  if(['pack','gem'].includes(choice.type)){
   tab=choice.type==='pack'?1:2;pick=n.art.length-1;zoom=true
  }else{tab=0;pick=-1}
  save();leaveShop()
 }
 function shopAction(button){
  if(paying||!button)return
  const id=button.dataset.do
  if(id==='pay'&&confirming&&choice&&!owned(choice.id)){
   paying=choice.id;send('buy',paying)
   button.disabled=true;button.textContent='處理中…';return
  }
  confirming=false
  if(id==='exit'||id==='leave')return leaveShop()
  if(id==='left'||id==='right'){
   side=+(id==='right');pick=-1;show();return shopView()
  }
  if(id==='undo'||id==='redo')return
  if(id==='free'||id==='stop'){
   remember()
   if(id==='free')set=blossom()
   else delete current().magic
   pick=-1;save();return leaveShop()
  }
  if(Object.hasOwn(categories,id)){
   category=id;choice=null;tools.querySelector('.products').scrollTop=0
  }else if(button.dataset.item){choice=nailGoods[button.dataset.item];variant=0}
  else if(id?.startsWith('variant'))variant=+id.slice(7)
  else if(id==='buy')confirming=true
  else if(id==='use'&&owned(choice.id))return wearProduct()
  shopView()
 }
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='balance'||!market)return
  const paid=paying;paying=null;confirming=false
  if(paid&&owned(paid))return wearProduct()
  shopView(wallet.error)
 })
 box.addEventListener('cancel',e=>{if(market){e.preventDefault();if(!paying)leaveShop()}})
 function specialPolish(g,p){
  const t=performance.now()/1000,i=p.i
  const x=i===6||i===7?Math.sin(t*1.5)*40:0
  const grad=g.createLinearGradient(-50+x,-35,50+x,35)
  const colors=p.style.split(' ')
  colors.forEach((c,j)=>grad.addColorStop(j/(colors.length-1),c))
  g.fillStyle=grad;g.fillRect(-50,-65,100,130)
  if(i===8){
   for(let k=0;k<30;k++){
    const u=k%5*24-60,v=Math.floor(k/5)*25-70
    g.fillStyle=k%2?'#fff7':'#6a54cd50'
    g.fill(new Path2D('M'+u+' '+v+'l24 0 -12 25Z'))
   }
  }
  if(i===5||i===9)for(let k=0;k<70;k++){
   g.fillStyle=i===9?'#ffe786':'white'
   g.globalAlpha=.6+.4*Math.sin(t*3+k)
   g.fillRect(k*39%100-50,k*k*17%131-65,i===9?4:2,2)
  }
  g.globalAlpha=1
 }
 function magic(g,p){
  const t=performance.now()/1000,i=p.i
  g.save()
  if(i===6){
   g.fillStyle='hsla('+t*75%360+',95%,63%,.55)';g.fillRect(-50,-65,100,130)
  }
  if(i===7){
   g.strokeStyle='#ffec89';g.lineWidth=3;g.shadowBlur=10;g.shadowColor='gold'
   g.beginPath();g.ellipse(0,0,42,55,t,0,7);g.stroke()
  }
  for(let k=0;k<(i===4?2:6);k++){
   const f=(t*.38+k*.37)%1
   g.save();g.globalAlpha=Math.sin(Math.PI*f)
   g.translate(i===5?56-112*f:Math.sin(k*9+t)*32,[1,2].includes(i)?65-130*f:[3,5].includes(i)?130*f-65:Math.cos(k*7+t*.7)*47)
   if(i===4)g.scale(.65+.35*Math.cos(12*t),1)
   if(i===5){g.strokeStyle='white';g.beginPath();g.moveTo(0,0);g.lineTo(20,-23);g.stroke()}
   decoration(g,{icon:['✨','🫧','💖','🌸','🦋','⭐','✨','💎'][i],s:i===4?37:19})
   g.restore()
  }
  g.restore()
 }
 // Keep the animation clock local to visible previews.
 function animate(){
  if(!document.hidden&&(box.open||album.open)&&
     (set.some(n=>n.magic||n.polish)||choice?.type==='magic'||choice?.type==='polish')){
   if(box.open)draw()
   else if(!$('#compose').hidden&&$('#gesture').selectedIndex&&skin.naturalWidth)compose()
  }
 }
 setInterval(animate,66)
 const menu=document.createElement('dialog')
 menu.id='nailMenu'
 box.append(menu)
 let fromSalon=false
 album.addEventListener('close',()=>{
  if(!fromSalon)return
  fromSalon=false;album.classList.remove('nPhoto');$('#albumName').textContent='🎀 專屬造型相簿'
  if(!returningLook){box.showModal();show()}
  returningLook=false
 })
 let returningLook=false
 $('#apply').addEventListener('click',()=>{returningLook=!album.open})
 box.onclick=e=>{
  if(market)return shopAction(e.target.closest('button'))
  const id=e.target.closest('button')?.dataset.do
  if(!id)return
  const n=current(),i=parseInt(id.match(/\d+/)?.[0])
  if(menu.open)menu.close()
  if(id==='cancel')return
  if(id==='store'){market=true;category='polish';variant=0;choice=products[0];return shopView()}
  if(id==='wipe'){
   menu.innerHTML=(id==='wipe'?'<h3>卸甲</h3>'+btn('clean','這一指')+btn('reset','這隻手'):'<h3>🌸 櫻花珍珠套組</h3>免費套用到雙手，可復原<br>'+btn('set','套用雙手',true))+btn('cancel','取消')
   menu.showModal();return
  }
  if(id==='library'||id==='photo'){
   box.close();fromSalon=true;returningLook=false
   album.classList.add('nPhoto');$('#albumName').textContent='🎀 MIYA 美甲相簿'
   album.style.setProperty('--balance',JSON.stringify(wallet?.coins?.toLocaleString()??'試玩'))
   $('#gesture').selectedIndex=1
   openAlbum().then(()=>{syncChoices();if(id==='library')listPhotos()})
   return
  }
  if(id==='exit'){
   box.close()

   return
  }
  if(id==='left'||id==='right'){side=+(id==='right');pick=-1}
  else if(id==='prev'||id==='next'){index=(index+(id==='prev'?4:1))%5;pick=-1}
  else if(id==='zoom')zoom=!zoom
  else if(id.startsWith('tab')){tab=i;if(tab){zoom=true;pick=n.art.findIndex(a=>a.icon!=='pearl');if(pick<0)pick=n.art.length-1}}
  else if(id==='undo'||id==='redo'){
   const [from,to]=id==='undo'?[history,future]:[future,history]
   if(from.length){to.push(snapshot());set=from.pop();pick=-1}
  }else{
   remember()
   if(id==='set'){set=blossom();pick=-1;zoom=false;tab=0}
   else if(id==='copy'){const a=n.art[pick];pick=n.art.push({...a,x:a.x>0?a.x-17:a.x+17,y:a.y>0?a.y-17:a.y+17})-1}
   else if(id.startsWith('add')){
    if(!tab){n.color=colors[i];delete n.polish}
    else{zoom=true;pick=n.art.push({icon:packs[tab][i],s:40,r:0,x:0,y:0})-1}
   }else if(id.startsWith('fx'))n.finish=i
   else if(id==='delete'){n.art.splice(pick,1);pick=-1}
   else if(id==='clean'){set[side*5+index]=blank();pick=-1}
   else if(id==='reset'||id==='all'){
    for(let j=0;j<5;j++)set[side*5+j]=id==='reset'?blank():JSON.parse(JSON.stringify(n))
    zoom=false;pick=-1
   }
  }
  save();show()
 }
 tools.oninput=e=>{if(!drag){remember();drag=true}current().art[pick][e.target.dataset.prop]=+e.target.value;draw()}
 tools.onchange=()=>{drag=false;save()}
 function point(e){
  const r=cv.getBoundingClientRect()
  const u=(e.clientX-r.left)*511/r.width,v=54+(e.clientY-r.top)*428/r.height
  if(!zoom)return [side?511-u:u,v]
  const x=u-268,y=v-232,c=Math.cos(.05),s=Math.sin(.05)
  return [(x*c+y*s)*100/219,(y*c-x*s)*130/318]
 }
 cv.onpointerdown=e=>{
  if(paying)return
  const [x,y]=point(e)
  if(!zoom){
   const j=centers.findIndex(([u,v])=>Math.hypot(x-u,y-v)<39)
   if(j>=0&&market){index=j;pick=-1;return shopView()}
   if(j>=0){index=j;zoom=true;pick=-1;show()}
  }else{
   const art=current().art
   for(let j=art.length-1;j>=0;j--){
    const a=art[j]
    if(Math.hypot(x-a.x,y-a.y)<a.s*.68){
     remember();pick=j;tab=packs[1].includes(a.icon)?1:2;cv.setPointerCapture(e.pointerId);show();break
    }
   }
  }
 }
 cv.onpointermove=e=>{
  if(!cv.hasPointerCapture(e.pointerId))return
  const [x,y]=point(e),a=current().art[pick]
  a.x=Math.max(-40,Math.min(40,x));a.y=Math.max(-53,Math.min(53,y));draw()
 }
 cv.onlostpointercapture=save
 // Keep the original selects as the source of truth for album and unlocks.
 const controls=document.createElement('div')
 controls.id='poseChoices'
 $('#gesture').after(controls)
 function syncChoices(){
  controls.replaceChildren()
  for(const [id,label] of [['gesture','手勢'],['bg','背景']]){
   const select=$('#'+id),group=document.createElement('div')
   group.innerHTML='<b>❀ '+label+'</b>'
   Array.from(select.options).forEach((opt,i)=>{
    const b=document.createElement('button')
    b.textContent=opt.text;b.classList.toggle('primary',select.selectedIndex===i)
    b.onclick=()=>{select.selectedIndex=i;select.onchange()}
    group.append(b)
   })
   controls.append(group)
  }
 }
 $('#gesture').onchange=$('#bg').onchange=()=>{syncChoices();compose()}
 album.addEventListener('click',e=>{if(e.target.id==='studio')syncChoices()})
 $('#closeAlbum').textContent='← 返回'
 $('#faces').insertAdjacentHTML('beforebegin','<b class="faceTitle">❀ 表情</b>')

 $('#nailBtn').onclick=()=>{if(!shopping&&!preview&&!pending){box.showModal();show()}}
 return {pose,snapshot,allowed:data=>!data||data.every(n=>[n.polish,n.magic,...n.art.map(a=>a.product)].every(k=>!k||owned(k))),restore(data){remember();set=JSON.parse(JSON.stringify(data));pick=-1;save()}}
})()
