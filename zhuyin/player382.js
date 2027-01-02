// V3.80. No account or requests until the parent opts in.
window.MiyaCloud=(()=>{
 const store='miya.player380',sessionKey=store+'.auth',look='miya.roomLook330',nails='miya.paint2.manicure'
 const read=k=>JSON.parse(localStorage.getItem(k)||'null'),write=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
 let m=read(store)||{},busy=false,timer,message='',conflict=false,again=false
 const snapshot=()=>({game:cloudProgress(),look:read(look),nails:read(nails)})
 const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
 const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).join('.')
 function record(changes){m={...m,...changes};write(store,m)}
 async function call(path,data,token){
  const headers={apikey:Cloud.pub,'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  const res=await fetch(Cloud.base+path,{method:'POST',headers,body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(15000)})
  const out=await res.json()
  if(!res.ok){
   const reason={'unavailable':'找不到這位玩家或對方目前未開放。','capacity':'好友或待處理邀請已達上限。','exists':'已是好友或已送出邀請。','daily limit':'今天已達上限（按讚 1 次、問候 3 次）。','disabled':'對方已關閉這項互動。'}[out.message]
   if(reason)throw Error(reason)
  }
  if(!res.ok)throw Error(out.message==='invalid ticket'?'救援碼不正確或已使用。':res.status===429?'請稍後再試。':out.error_code==='anonymous_provider_disabled'?'Supabase 尚未開啟匿名登入。':res.status===401?'裝置連線失效，請保留本機紀錄。':'雲端暫時無法使用，請稍後重試。')
  return out
 }
 let chain=Promise.resolve()
 function rpc(op,options={},social=false){
  const task=chain.then(()=>request(op,options,social))
  chain=task.catch(()=>{})
  return task
 }
 async function request(op,options,social){
  let a=read(sessionKey)
  if(!a&&m.code)throw Error('裝置憑證遺失，請在新裝置使用救援碼。')
  if(!a||a.expires_at<Date.now()/1000+90){
   a=await (a?call('/auth/v1/token?grant_type=refresh_token',{refresh_token:a.refresh_token}):call('/auth/v1/signup',{data:{}}))
   if(!a.access_token||!a.user?.is_anonymous)throw Error('匿名連線尚未啟用。')
   write(sessionKey,{access_token:a.access_token,refresh_token:a.refresh_token,expires_at:a.expires_at||Date.now()/1000+a.expires_in})
  }
  return call('/rest/v1/rpc/'+(social?'miya382':'miya380'),{op,...options},a.access_token)
 }
 function badge(){return m.code?'<small>好友代碼　'+escapeHTML(m.code)+' · '+(conflict?'待確認':!m.enabled?'暫停':message||'已連結')+'</small>':''}
 function open(){
  show(`<div id="cloud380" class="box left" style="max-width:670px;margin:auto">
   <div class="row"><button onclick="parentDashboard()">‹ 家長區</button><b>V3.80</b></div>
   <h2>☁️ 玩家備份與救援碼</h2>
   <section style="background:linear-gradient(120deg,#dff8f3,#e2eeff);padding:18px;border-radius:20px;line-height:1.8">
    <b>${m.code?'好友代碼　'+escapeHTML(m.code):'目前只儲存在這台裝置'}</b><br>
    🍎 ${d.fruit}　金幣 ${d.en.coins}　Lv. ${Family.level()}<br>
    ${m.modified?'上次同步 '+new Date(m.modified).toLocaleString('zh-TW')+' · 第 '+m.rev+' 版':''}
    <div id="cloudNote" role="status"></div>
   </section>
   <p>家長同意後，以匿名身分備份學習進度、獎勵設定、金幣、蘋果、小屋、妝容和美甲至 Supabase。離線時先存本機，連線後再同步。</p>
   <small>姓名、生日、家長 PIN、作業清單、影片及相簿留在本機。與原有信箱備份分開。</small>
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0">
   ${m.code?`<button class="green" data-action="sync">${m.enabled?'立即同步':'恢復同步'}</button>
    ${m.enabled?'<button data-action="pause">暫停同步</button>':''}
    <button data-action="pull">還原雲端進度</button><button data-action="issue">產生救援碼</button>`:
    '<button class="green" data-action="create">同意並開啟免登入備份</button>'}
   </div>
   <div id="choice380" hidden><button data-action="push">保留本機，更新雲端</button></div>
   <div id="secret380" style="overflow-wrap:anywhere;color:#774328"></div>
   ${m.code?'<p>換機前請妥善保存救援碼。每組限用一次，重新產生後舊碼失效。好友代碼不能用來還原。</p>':
    '<details><summary>已有救援碼？連結舊進度</summary><p>請先確認這台裝置的進度可以被取代。</p><input type="password" style="width:100%;padding:12px" autocomplete="off" placeholder="輸入一次性救援碼" id="rescue380"><button data-action="recover">連結並還原</button></details>'}
   </div>`)
  for(const b of document.querySelectorAll('[data-action]'))if(b.closest('#cloud380'))b.onclick=()=>run(b.dataset.action)
  update()
 }
 function update(){
  if(!get('cloud380'))return
  get('cloudNote').textContent=busy?'連線中…':message||(!m.enabled?'自動同步未開啟':'已啟用自動同步')
  get('choice380').hidden=!conflict
  document.querySelectorAll('#cloud380 button').forEach(b=>b.disabled=busy)
 }
 function queue(){
  if(!m.enabled||conflict)return
  clearTimeout(timer);timer=setTimeout(()=>run('auto'),3000)
 }
 let remoteRev
 function mismatch(row){
  remoteRev=row.rev;conflict=true
  message='雲端已有第 '+row.rev+' 版（'+new Date(row.modified).toLocaleString('zh-TW')+'）。自動同步已暫停，請選擇還原雲端或保留本機。'
 }
 async function run(action){
  if(busy){if(action==='auto')again=true;return}
  if(action==='auto'&&(!m.enabled||conflict))return
  if(action==='pause'){record({enabled:false});message='已暫停，雲端備份仍保留。';open();return}
  if(action==='push'&&!confirm('確定用這台裝置的進度取代雲端版本？'))return
  busy=true;update()
  try{
   if(!navigator.onLine)throw Error('離線中，已保留本機進度。')
   if(action==='issue'){
    const ticket=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
    await rpc('issue',{ticket})
    get('secret380').textContent='請私下保存，離開後不再顯示。'
    const input=document.createElement('input');input.readOnly=true;input.value=ticket.match(/.{4}/g).join('-');input.style='width:100%;padding:12px;font-size:16px';input.onclick=()=>input.select()
    get('secret380').append(input);message='新救援碼已生效。';return
   }
   const snap=snapshot(),str=canonical(snap),hash=await digest(str)
   if(action==='recover'||action==='pull'){
    const ticket=get('rescue380')?.value.replace(/[-\s]/g,'').toLowerCase()
    if(action==='recover'&&!/^[a-f0-9]{32}$/.test(ticket))throw Error('請輸入完整救援碼。')
    if(!confirm('確定以雲端進度取代本機進度？家長 PIN 與孩子檔案會保留。'))return
    const row=await rpc(action==='recover'?'recover':'read',{ticket})
    const v=row?.payload
    if(!v||!Cloud.validate(v.game))throw Error('無法讀取這份存檔。')
    const restored={...v.game}
    for(const k of ['cinema','profile','parentPin','dictationPracticeRounds','dictationPracticeLog'])restored[k]=d[k]
    const old=[key,look,nails,store].map(k=>[k,localStorage.getItem(k)])
    try{
     write(key,restored)
     for(const [k,val] of [[look,v.look],[nails,v.nails]])val==null?localStorage.removeItem(k):write(k,val)
     sessionStorage.removeItem('miya.paint2')
     record({code:row.code,rev:row.rev,modified:row.modified,enabled:true,hash:await digest(canonical(v))})
    }catch(e){for(const [k,val] of old)val===null?localStorage.removeItem(k):localStorage.setItem(k,val);throw e}
    location.reload();return
   }
   if(!Cloud.validate(snap.game))throw Error('存檔驗證未通過，請保留本機資料。')
   if(str.length>1900000)throw Error('備份過大，請先簡化自由彩妝。')
   let row
   if(action==='create'){
    row=await rpc('create',{snapshot:snap})
    record({code:row.code,rev:row.rev,modified:row.modified,enabled:false})
    if(canonical(row.payload)!==str){mismatch(row);open();return}
   }else if(action!=='push'&&hash===m.hash){
    if(action==="auto")return
    row=await rpc('check')
    if(row.rev!==m.rev){mismatch(row);return}
   }else{
    row=await rpc('push',{snapshot:snap,expected:action==='push'?remoteRev:m.rev})
    if(row.conflict){mismatch(row);return}
   }
   conflict=false;record({code:row.code,rev:row.rev,modified:row.modified,enabled:true,hash})
   message='✓ 已同步'
   if(get('cloud380')&&action!=='auto')open()
  }catch(e){message=e.name==='TypeError'||e.name==='TimeoutError'?'連線失敗，請稍後重試。本機進度仍保留。':e.message}
  finally{busy=false;update();if(again){again=false;queue()}}
 }
 window.addEventListener('online',()=>{if(m.enabled&&!conflict)run('sync')})
 window.addEventListener('offline',()=>{message='離線中，進度保留在本機。';update()})
 window.addEventListener('storage',e=>{if(e.key===store||e.key===key){conflict=true;message='另一個分頁變更了存檔，請重新整理。';update()}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&m.enabled&&!conflict)run('auto')})
 if(m.enabled)setTimeout(()=>{if(m.enabled&&!conflict)run('sync')},1500)
 return {open,queue,badge,linked:()=>Boolean(m.code),social:(op,target='',opts={})=>{
  if(!m.code)throw Error('請家長先啟用玩家備份。')
  return rpc(op,{target,opts},true)
 }}
})()
