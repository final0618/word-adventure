'use strict'
const $=id=>document.getElementById(id),box=$('popbox'),watch=$('watch'),key='miya-cinema-v210'
const cover=film=>film.poster
let host,d
function startCinema(api){
 host=api
 d={passes:{},used:0,day:'',weekday:30,weekend:60,enabled:true,films:[],newPrice:100,log:[],...api.state,coins:api.coins}
 draw()
 if(api.manage)settings()
}
function leaveCinema(){
 if(session)finish('已結束觀看')
 if(host)host.exit()
 else location.replace('../')
}
if(window===parent)location.replace('../')
const validPrice=n=>Number.isSafeInteger(n)&&n>0
const clock=n=>[Math.floor(n/60),Math.floor(n%60)].map(v=>String(v).padStart(2,'0')).join(':')
function remaining(){
 const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'})
 if(d.day!==day){d.day=day;d.used=0}
 return Math.max(0,60*([0,6].includes(new Date(day).getUTCDay())?d.weekend:d.weekday)-d.used)
}
const available=remaining
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function save(label){
 if(label)d.log.unshift([new Date().toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}),label])
 try{d.log.length=Math.min(d.log.length,200);if(!host.store(d))throw Error();return true}
 catch{alert('無法儲存，請確認瀏覽器有足夠空間。');host.exit();return false}
}
const coin='<i class="coin">★</i> '
function cost(id){
 return Object.hasOwn(d.passes,id)?0:d.films.find(f=>f.id===id)?.price
}
function highlight(){
 const id=$('movie').value,price=cost(id)
 $('wallet').innerHTML=id?(price?coin+price:'續播'):'—'
 for(const b of $('shelf').children)b.setAttribute('aria-pressed',b.dataset.id===id)
 $('start').disabled=!id||!d.enabled||!remaining()||cost(id)>d.coins
 $('start').textContent=!id?'尚無影片':!cost(id)?'▶ 免費續播':d.coins<price?'還差 '+(price-d.coins)+' 枚金幣':'▶ 兌換觀看'
}
$('movie').onchange=highlight
function draw(msg=''){
 const left=remaining(),film=$('movie').value
 $('money').innerHTML=coin+d.coins
 $('left').textContent=left%60?clock(left):left/60+' 分鐘'
 const films=d.films
 $('firstUpload').hidden=!!films.length
 $('count').textContent='家長精選 · '+films.length+' 部'
 $('movie').replaceChildren(...films.map(v=>new Option(v.title,v.id)))
 if(films.some(v=>v.id===film))$('movie').value=film
 $('shelf').replaceChildren(...films.map(v=>{
  const b=document.createElement('button')
  b.dataset.id=v.id
  b.innerHTML='<img alt="" src="'+esc(cover(v))+'"><span>▶ '+esc(v.title)+'</span><span>'+(cost(v.id)?coin+v.price+' 枚金幣':'免費續播')+'</span>'
  b.onclick=()=>{$('movie').value=v.id;highlight();choose()}
  return b
 }))
 highlight()
 $('note').textContent=msg||(!d.enabled?'家長已關閉電影院':!left?'今日觀看時間已用完，明天再來吧！':!films.length?'請家長加入影片。':'開始播放才扣款。中途離開可免費續播，看完重播需重新兌換。')
}
function choose(){
 const film=d.films.find(f=>f.id===$('movie').value)
 if(!film||session||box.open||!d.enabled||!remaining())return
 const price=film.price
 if(!cost(film.id))return play(film)
 if(d.coins<price)return modal('<h2>還差 '+(price-d.coins)+' 枚金幣</h2>'+back)
 modal(`<h2>兌換這部影片？</h2><p>${esc(film.title)}</p><p>花費 ${coin}${price} 枚金幣，剩下 ${d.coins-price} 枚。</p><p>開始播放才扣款。中途離開可免費續播，看完重播需再兌換。</p><div class="row">${back}<button class="primary" id="ok">確認兌換</button></div>`)
 $('ok').onclick=()=>{
  if(!box.open||!d.enabled||!remaining()||d.coins<price)return
  box.close()
  play(film)
 }
}
function modal(html){box.innerHTML=html;if(!box.open)box.showModal()}
const back='<button type="button" onclick="box.close()">返回</button>'
function historyView(){modal('<div class="row"><h2>兌換與觀看紀錄</h2>'+back+'</div>'+(d.log.map(([t,s])=>'<p class="line"><span><small>'+t+'</small><br>'+esc(s)+'</span></p>').join('')||'<p>還沒有紀錄</p>'))}
function gate(){
 modal('<h2>家長設定</h2><form id="gate"><label>輸入家長 PIN<input inputmode="numeric" type="password" required maxlength="4" id="pin"></label><div class="row">'+back+'<button class="primary">進入</button></div></form>')
 $('gate').onsubmit=e=>{e.preventDefault();if(host.check($('pin').value))settings();else $('pin').select(),alert('PIN 不正確')}
}

// Keep large media in IndexedDB and only the catalog and small covers in localStorage.
function media(mode,operation){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(key+'-media',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('films')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result
   try{
    const tx=db.transaction('films',mode)
    tx.onabort=()=>reject(tx.error)
    const request=operation(tx.objectStore('films'))
    tx.oncomplete=()=>resolve(request?.result)
   }catch(error){reject(error)}
   finally{db.close()}
  }
 })
}
function inspect(file){
 return new Promise((resolve,reject)=>{
  const video=document.createElement('video')
  const url=URL.createObjectURL(file)
  const timer=setTimeout(()=>done(),15000)
  function done(poster){
   clearTimeout(timer)
   video.onerror=video.onloadeddata=null
   video.removeAttribute('src')
   video.load()
   URL.revokeObjectURL(url)
   if(poster)resolve(poster)
   else reject(new Error('無法讀取影片'))
  }
  video.muted=true
  video.playsInline=true
  video.preload='auto'
  video.onerror=()=>done()
  video.onloadeddata=()=>{
   if(!video.videoWidth||!Number.isFinite(video.duration)||video.duration<=0)return done()
   const canvas=document.createElement('canvas')
   canvas.width=320;canvas.height=180
   const scale=Math.min(320/video.videoWidth,180/video.videoHeight)
   const w=video.videoWidth*scale,h=video.videoHeight*scale
   canvas.getContext('2d').drawImage(video,(320-w)/2,(180-h)/2,w,h)
   done(canvas.toDataURL('image/jpeg',.72))
  }
  video.src=url
  video.play().catch(()=>{})
 })
}
function settings(){
 let films=d.films.map(v=>({...v}))
 modal(`<h2>家長設定</h2><form id="settings">
 <label><input type="checkbox" id="enable" style="width:22px;min-height:22px;vertical-align:middle" ${d.enabled?'checked':''}> 開放兌換與觀看</label>
 ${[['weekday','平日上限（分鐘）',0,1440],['weekend','週末上限（分鐘）',0,1440]].map(([id,t,min,max])=>`<label>${t}<input type="number" required min="${min}" max="${max}" value="${d[id]}" id="${id}"></label>`).join('')}
 <small>台灣時間午夜重算。設為 0 當天不開放觀看。今日已看 ${clock(d.used)}。</small>
 <h3>影片與票價</h3>
 <label>新影片預設金幣數<input type="number" inputmode="numeric" required min="1" id="newPrice" value="${d.newPrice||defaultPrice}"></label>
 <button type="button" id="apply">套用到所有影片</button>
 <label>＋ 上傳影片<input type="file" id="upload" accept="video/*" multiple></label>
 <small>建議使用 MP4（H.264）。影片只儲存在這台裝置的瀏覽器，清除網站資料會移除影片，請保留原檔。</small>
 <p id="feedback" role="status"></p><div id="list"></div>
 <small>票價以金幣為單位，至少 1 枚。已兌換的影片仍可免費續播。</small>
 <div class="row">${back}<button class="primary" id="commit">儲存設定</button></div></form>`)
 const pending=new Map(),form=$('settings'),status=$('feedback'),upload=$('upload'),commit=$('commit')
 function list(){
  $('list').innerHTML=films.map((v,i)=>`<div class="line"><img alt="" src="${esc(cover(v))}"><label>片名<input required maxlength="100" aria-label="影片 ${i+1} 名稱" value="${esc(v.title)}"></label><label>金幣<input type="number" inputmode="numeric" required min="1" aria-label="影片 ${i+1} 金幣" value="${v.price??''}"></label><button type="button">移除</button></div>`).join('')
  Array.from($('list').children).forEach((row,i)=>{
   const [title,price]=row.querySelectorAll('input')
   title.oninput=()=>films[i].title=title.value
   price.oninput=()=>films[i].price=price.valueAsNumber
   row.querySelector('button').onclick=()=>{
    pending.delete(films[i].id)
    films.splice(i,1);list();status.textContent='已從片單移除，儲存後生效。'
   }
  })
 }
 list()
 $('apply').onclick=()=>{
  if(!$('newPrice').reportValidity())return
  for(const film of films)film.price=$('newPrice').valueAsNumber
  list()
 }
 upload.onchange=async()=>{
  const files=Array.from(upload.files),failed=[]
  upload.disabled=commit.disabled=true
  for(const file of files){
   status.textContent='檢查影片中… '+file.name
   try{
    const poster=await inspect(file)
    if(!form.isConnected||!box.open)return
    const id='upload-'+crypto.randomUUID()
    pending.set(id,file)
    films.unshift({id,poster,title:file.name.replace(/\.[^.]+$/,'').slice(0,100),price:$('newPrice').valueAsNumber})
    list()
   }catch{failed.push(file.name)}
  }
  status.textContent='已加入 '+(files.length-failed.length)+' 部，請儲存設定。'+(failed.length?'無法播放，請改用 H.264 MP4。'+failed.join('、'):'')
  upload.value=''
  upload.disabled=commit.disabled=false
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(commit.disabled)return
  if(films.some(f=>!f.title.trim()||!validPrice(f.price))||!validPrice($('newPrice').valueAsNumber))return alert('請填寫片名及有效的金幣數。')
  const removed=d.films.filter(v=>!films.some(f=>f.id===v.id))
  const next={...d,films,enabled:$('enable').checked,passes:{...d.passes}}
  for(const k of ['weekday','weekend','newPrice'])next[k]=$(k).valueAsNumber
  for(const f of removed)delete next.passes[f.id]
  const controls=[...box.querySelectorAll('button,input')]
  controls.forEach(c=>c.disabled=true)
  box.oncancel=e=>e.preventDefault()
  status.textContent='正在儲存影片…'
  let stored=false
  try{
   if(pending.size)await media('readwrite',store=>{for(const [id,file] of pending)store.put(file,id)})
   if(!host.store(next))throw Error()
   stored=true
   d=next
   box.close();draw('✓ 已儲存家長設定')
   const ids=removed.map(f=>f.id)
   if(ids.length)await media('readwrite',store=>ids.forEach(id=>store.delete(id)))
  }catch{
   if(stored)return draw('片單已更新，部分影片檔案未能清除。')
   if(pending.size)await media('readwrite',store=>{for(const id of pending.keys())store.delete(id)}).catch(()=>{})
   status.textContent='無法儲存，請檢查瀏覽器儲存空間。'
   status.scrollIntoView({block:'center'})
  }finally{
   box.oncancel=null
   controls.forEach(c=>c.disabled=false)
  }
 }
}
let session=null
function tick(){
 const s=session
 if(!s||!s.running)return
 const now=performance.now(),elapsed=Math.floor((now-s.since)/1000)
 if(elapsed<1)return
 s.since+=elapsed*1000
 const n=Math.min(elapsed,available())
 d.used+=n;d.passes[s.id]=s.video.currentTime;s.spent+=n
 if(!available()){finish('今天的觀看時間到了，明天見！');return}
 save();update()
}
function update(){
 const s=session,n=available()
 $('clock').textContent='今日剩餘 '+clock(n)
 $('pause').textContent=s.running?'Ⅱ　暫停':'▶　繼續播放'
 $('message').textContent=!s.running?'已暫停，不扣時間':n<=60?'最後 1 分鐘，準備休息囉！':n<=300?'剩下 5 分鐘以內囉！':'本次可看 '+clock(n)
}
function run(on){
 if(!session||session.running===on)return
 if(!on)tick()
 if(!session)return
 const s=session
 if(on&&document.hidden){finish('切換頁面，已停止播放');return}
 s.running=on
 if(on)s.since=performance.now()-s.partial
 else s.partial=performance.now()-s.since
 update()
}
function finish(msg){
 const s=session
 if(!s)return
 if(s.running&&available()){tick();if(!session)return}
 if(s.ended)delete d.passes[s.id]
 else if(!cost(s.id)&&s.video.readyState)d.passes[s.id]=s.video.currentTime
 session=null;clearInterval(s.timer);
 if(s.video){
  s.abort.abort()
  s.video.pause()
  s.video.removeAttribute('src')
  s.video.load()
  if(s.url)URL.revokeObjectURL(s.url)
 }
 $('screen').replaceChildren();watch.close()
 if(s.spent||s.ended)save(s.title+' · 已用 '+clock(s.spent))
 else if(!cost(s.id))save()
 draw(msg+'　今日剩餘 '+clock(remaining()))
}
watch.oncancel=e=>{e.preventDefault();finish('已結束觀看')}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)finish('離開畫面，已停止播放')})
window.addEventListener('pagehide',()=>finish('已結束觀看'))
async function play(film){
 if(session||!available()||!d.enabled)return
 const {id,price}=film
 const s=session={id,spent:0,partial:0,title:film.title,running:false}
 $('nameplate').textContent=s.title
 watch.showModal();update();s.timer=setInterval(tick,200)
  const v=s.video=document.createElement('video')
  s.abort=new AbortController()
  v.playsInline=true
  v.disablePictureInPicture=true
  v.disableRemotePlayback=true
  v.poster=cover(film)
  v.style.cssText='width:100%;height:100%;object-fit:contain;display:block;background:black'
  $('screen').append(v)
  $('pause').disabled=true
  $('message').textContent=cost(id)?'正在載入影片，開始播放才扣款…':'正在載入影片，續播不扣款…'
  const fail=()=>{if(session===s)finish('影片載入失敗，請重新嘗試。')}
  const resume=()=>v.play().catch(e=>{
   if(session!==s||e.name==='AbortError')return
   if(e.name!=='NotAllowedError')return fail()
   $('message').textContent='請點下方按鈕開始播放'
   $('pause').textContent='▶ 開始播放'
  })
  v.onplaying=()=>{
   if(session!==s)return
   if(cost(id)){
    if(!remaining()||d.coins<price)return finish('無法兌換')
    d.coins-=price
    d.passes[id]=0
    if(!save(film.title+' · 扣款 '+price+' 枚金幣'))return finish('儲存失敗')
    draw()
   }
   run(true)
  }
  v.onpause=v.onwaiting=()=>{if(session===s)run(false)}
  v.onended=()=>{if(session===s){s.ended=true;finish('影片播放完畢')}}
  v.onerror=fail
  $('pause').onclick=()=>v.paused?resume():v.pause()
  v.onclick=$('pause').onclick
  try{
   const blob=await media('readonly',store=>store.get(id))
   if(!blob)throw Error()
   if(session!==s)return
   s.url=URL.createObjectURL(blob)
   v.src=s.url
   if(d.passes[id])v.currentTime=d.passes[id]
   $('pause').disabled=false
   resume()
  }catch{fail()}
  return
}
setInterval(()=>{if(d&&!session&&!box.open&&d.day!==new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'}))draw()},30000)
