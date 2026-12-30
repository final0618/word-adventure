'use strict'
const $=id=>document.getElementById(id),box=$('popbox'),watch=$('watch'),key='miya-cinema-youtube-test'
const cover=film=>film.poster||(film.youtubeId?'https://i.ytimg.com/vi/'+encodeURIComponent(film.youtubeId)+'/hqdefault.jpg':'')
let host,d
function startCinema(api){
 host=api
 d={passes:{},used:0,day:'',weekday:30,weekend:60,enabled:true,films:[],newPrice:100,log:[],initialized:false,...api.state,coins:api.coins}
 if(!d.initialized){
  d.initialized=true
  d.films=[
   {id:'youtube-AFqRybFCPLg',youtubeId:'AFqRybFCPLg',title:'YouTube 測試影片 1',poster:'https://i.ytimg.com/vi/AFqRybFCPLg/hqdefault.jpg',price:d.newPrice||100},
   {id:'youtube-kXB-Ibr55LI',youtubeId:'kXB-Ibr55LI',title:'YouTube 測試影片 2',poster:'https://i.ytimg.com/vi/kXB-Ibr55LI/hqdefault.jpg',price:d.newPrice||100},
   {id:'youtube-Kw3935PH01E',youtubeId:'Kw3935PH01E',title:'YouTube 測試影片 3',poster:'https://i.ytimg.com/vi/Kw3935PH01E/hqdefault.jpg',price:d.newPrice||100}
  ]
 }
 d.films=d.films.filter(v=>v&&youtubeId(v.youtubeId||v.id))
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
function gate(destination='settings'){
 modal('<h2>'+(destination==='search'?'家長找影片':'家長設定')+'</h2><form id="gate"><label>輸入家長 PIN<input inputmode="numeric" type="password" required maxlength="4" id="pin"></label><div class="row">'+back+'<button class="primary">進入</button></div></form>')
 $('gate').onsubmit=e=>{e.preventDefault();if(host.check($('pin').value))destination==='search'?parentSearch():settings();else $('pin').select(),alert('PIN 不正確')}
}

function youtubeId(input){
 const value=(input||'').trim()
 const direct=/^[A-Za-z0-9_-]{11}$/.exec(value)
 if(direct)return direct[0]
 try{
  const url=new URL(value)
  const host=url.hostname.toLowerCase().replace(/^www\./,'')
  if(!['youtube.com','m.youtube.com','youtube-nocookie.com','youtu.be'].includes(host))return ''
  let id=''
  if(host==='youtu.be')id=url.pathname.split('/').filter(Boolean)[0]||''
  else if(url.pathname==='/'||url.pathname.startsWith('/watch'))id=url.searchParams.get('v')||''
  else id=url.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/)?.[1]||''
  return /^[A-Za-z0-9_-]{11}$/.test(id)?id:''
 }catch{return ''}
}
function parentSearch(){
 modal('<div class="row"><h2>家長找影片</h2>'+back+'</div><iframe id="parentSearchFrame" title="家長找影片" src="search-preview.html?v=214"></iframe>')
 const frame=$('parentSearchFrame')
 frame.onload=()=>{
  if(box.open&&frame.isConnected)frame.contentWindow.startParentSearch({youtubeId,add:addParentFilm})
 }
}
function addParentFilm(input,title){
 const id=youtubeId(input)
 if(!id)return '請貼入有效的 YouTube 網址或 11 碼影片 ID。'
 if(d.films.some(f=>f.youtubeId===id))return '這部影片已在電影院片單中。'
 if(!validPrice(d.newPrice))return '預設票價無效，請先到家長設定確認。'
 const name=title.trim()
 if(name.length>100)return '片名不能超過 100 個字。'
 const film={id:'youtube-'+id,youtubeId:id,title:name||'YouTube 影片 '+id,poster:cover({youtubeId:id}),price:d.newPrice}
 const next={...d,films:[film,...d.films]}
 try{
  if(!host.store(next))throw Error('store failed')
 }catch{
  return '無法儲存影片，請檢查瀏覽器儲存空間。'
 }
 d=next
 box.close()
 draw('✓ 已加入電影院片單，請選擇影片兌換觀看。')
 $('movie').value=film.id
 highlight()
 return ''
}
function settings(){
 let films=d.films.map(v=>({...v}))
 modal(`<h2>家長設定</h2><form id="settings">
 <label><input type="checkbox" id="enable" style="width:22px;min-height:22px;vertical-align:middle" ${d.enabled?'checked':''}> 開放兌換與觀看</label>
 ${[['weekday','平日上限（分鐘）',0,1440],['weekend','週末上限（分鐘）',0,1440]].map(([id,t,min,max])=>`<label>${t}<input type="number" required min="${min}" max="${max}" value="${d[id]}" id="${id}"></label>`).join('')}
 <small>台灣時間午夜重算。設為 0 當天不開放觀看。今日已看 ${clock(d.used)}。</small>
 <h3>影片與票價</h3>
 <label>新影片預設金幣數<input type="number" inputmode="numeric" required min="1" id="newPrice" value="${d.newPrice||100}"></label>
 <button type="button" id="apply">套用到所有影片</button>
 <h3>＋ 新增 YouTube 影片</h3>
 <label>YouTube 網址或影片 ID<input type="text" id="youtubeUrl" placeholder="https://youtu.be/11位影片ID"></label>
 <label>片名（可留白，自動使用測試名稱）<input type="text" maxlength="100" id="youtubeTitle" placeholder="例如：兒童故事一"></label>
 <button type="button" id="addYoutube">加入片單</button>
 <small>支援 youtube.com、youtu.be 與 youtube-nocookie.com；僅接受 YouTube 影片 ID。</small>
 <p id="feedback" role="status"></p><div id="list"></div>
 <small>票價以金幣為單位，至少 1 枚。已兌換的影片仍可免費續播。</small>
 <div class="row">${back}<button class="primary" id="commit">儲存設定</button></div></form>`)
 const form=$('settings'),status=$('feedback'),commit=$('commit')
 function list(){
  $('list').innerHTML=films.map((v,i)=>`<div class="line"><img alt="" src="${esc(cover(v))}"><label>片名<input required maxlength="100" aria-label="影片 ${i+1} 名稱" value="${esc(v.title)}"></label><label>YouTube ID<input readonly aria-label="影片 ${i+1} YouTube ID" value="${esc(v.youtubeId||'')}"></label><label>金幣<input type="number" inputmode="numeric" required min="1" aria-label="影片 ${i+1} 金幣" value="${v.price??''}"></label><button type="button">移除</button></div>`).join('')
  Array.from($('list').children).forEach((row,i)=>{
   const inputs=row.querySelectorAll('input'),title=inputs[0],price=inputs[2]
   title.oninput=()=>films[i].title=title.value
   price.oninput=()=>films[i].price=price.valueAsNumber
   row.querySelector('button').onclick=()=>{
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
 $('addYoutube').onclick=()=>{
  if(!$('newPrice').reportValidity())return
  const id=youtubeId($('youtubeUrl').value)
  if(!id){status.textContent='請貼入有效的 YouTube 網址或 11 碼影片 ID。';$('youtubeUrl').select();return}
  if(films.some(f=>f.youtubeId===id)){status.textContent='這部 YouTube 影片已在片單中。';return}
  const title=$('youtubeTitle').value.trim()||'YouTube 測試影片 '+(films.length+1)
  films.unshift({id:'youtube-'+id,youtubeId:id,title,poster:cover({youtubeId:id}),price:$('newPrice').valueAsNumber})
  $('youtubeUrl').value=$('youtubeTitle').value=''
  list()
  status.textContent='已加入片單，請確認後儲存設定。'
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
  try{
    next.initialized=true
    if(!host.store(next))throw Error()
   d=next
   box.close();draw('✓ 已儲存家長設定')
  }catch{
   status.textContent='無法儲存，請檢查瀏覽器儲存空間。'
   status.scrollIntoView({block:'center'})
  }finally{
   box.oncancel=null
   controls.forEach(c=>c.disabled=false)
  }
 }
}
let session=null,ytReady=null
function youtubeReady(){
 if(window.YT&&window.YT.Player)return Promise.resolve(window.YT)
 if(!ytReady){
  ytReady=new Promise(resolve=>{
   window.onYouTubeIframeAPIReady=()=>resolve(window.YT)
   const script=document.createElement('script')
   script.src='https://www.youtube.com/iframe_api'
   document.head.append(script)
  })
 }
 return ytReady
}
function tick(){
 const s=session
 if(!s||!s.running)return
 const now=performance.now(),elapsed=Math.floor((now-s.since)/1000)
 if(elapsed<1)return
 s.since+=elapsed*1000
 const n=Math.min(elapsed,available())
 d.used+=n
 if(s.video?.getCurrentTime)d.passes[s.id]=Math.max(0,Math.floor(s.video.getCurrentTime()))
 s.spent+=n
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
 else if(!cost(s.id)&&s.video?.getCurrentTime)d.passes[s.id]=Math.max(0,Math.floor(s.video.getCurrentTime()))
 session=null;clearInterval(s.timer)
 if(s.video?.destroy)s.video.destroy()
 $('screen').replaceChildren();watch.close()
 if(s.spent||s.ended)save(s.title+' · 已用 '+clock(s.spent))
 else if(!cost(s.id))save()
 draw(msg+'　今日剩餘 '+clock(remaining()))
}
watch.oncancel=e=>{e.preventDefault();finish('已結束觀看')}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)finish('離開畫面，已停止播放')})
window.addEventListener('pagehide',()=>finish('已結束觀看'))
async function play(film){
 if(session||!available()||!d.enabled||!film.youtubeId)return
 const {id,price,youtubeId}=film
 const s=session={id,spent:0,partial:0,title:film.title,running:false,ended:false}
 $('nameplate').textContent=s.title
 watch.showModal();update();s.timer=setInterval(tick,200)
 $('pause').disabled=true
 $('message').textContent=cost(id)?'正在載入 YouTube，開始播放才扣款…':'正在載入 YouTube，續播不扣款…'
 try{
  const YT=await youtubeReady()
  if(session!==s)return
  const host=document.createElement('div')
  $('screen').append(host)
  s.video=new YT.Player(host,{
   host:'https://www.youtube-nocookie.com',
   width:'100%',height:'100%',videoId:youtubeId,
   playerVars:{playsinline:1,rel:0,modestbranding:1,origin:location.origin,widget_referrer:location.href,iv_load_policy:3},
   events:{
    onReady(event){
     if(session!==s)return
     if(d.passes[id])event.target.seekTo(d.passes[id],true)
     $('pause').disabled=false
     $('message').textContent='請點「繼續播放」開始 YouTube 影片'
     $('pause').textContent='▶　繼續播放'
    },
    onStateChange(event){
     if(session!==s)return
     if(event.data===YT.PlayerState.PLAYING){
      if(cost(id)){
       if(!remaining()||d.coins<price)return finish('無法兌換')
       d.coins-=price
       d.passes[id]=0
       if(!save(film.title+' · 扣款 '+price+' 枚金幣'))return finish('儲存失敗')
       draw()
      }
      run(true)
     }else if(event.data===YT.PlayerState.PAUSED){
      run(false)
     }else if(event.data===YT.PlayerState.ENDED){
      s.ended=true
      finish('影片播放完畢')
     }
    },
    onError(){if(session===s)finish('YouTube 影片無法嵌入或播放。')}
   }
  })
  $('pause').onclick=()=>{
   if(!s.video)return
   if(s.video.getPlayerState()===YT.PlayerState.PLAYING)s.video.pauseVideo()
   else s.video.playVideo()
  }
 }catch{
  if(session===s)finish('YouTube 播放器載入失敗，請檢查網路或連結。')
 }
}
setInterval(()=>{if(d&&!session&&!box.open&&d.day!==new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'}))draw()},30000)
