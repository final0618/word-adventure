window.Social=(()=>{
const dlg=document.createElement('dialog'),style=document.createElement('style')
dlg.id='friends382';dlg.setAttribute('aria-label','好友專區')
style.textContent=`#friends382{padding:0;border:0;border-radius:26px;width:min(1120px,96vw);max-width:96vw;max-height:94dvh;color:#382752;background:#f6f2ff}#friends382::backdrop{background:#27174799}#park382,#friends382 .pad{background:radial-gradient(#e4dcfa 1px,transparent 1.5px) 0 0/18px 18px,#f6f2ff;border-radius:26px;padding:20px;color:#382752;font:bold 17px system-ui}#park382{max-width:1080px;margin:auto}
:is(#park382,#friends382) .line382{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:14px}
:is(#park382,#friends382) button{border:0;color:#573986;background:white;font:700 16px system-ui;padding:10px 17px;min-height:44px;border-radius:23px;box-shadow:0 3px #ded0f6;cursor:pointer;margin:2px;position:relative}
:is(#park382,#friends382) button.violet{background:#7048bd;color:white;box-shadow:0 3px #4d318b}
:is(#park382,#friends382) h2{margin:0;font-size:25px;color:#382752}
:is(#park382,#friends382) .grid382{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:19px}
#park382 .tile382{overflow:hidden;border:5px solid white;background:linear-gradient(155deg,white,var(--t));padding:0;box-shadow:0 5px #ded0f6}
#park382 .tile382 span{display:flex;align-items:center;justify-content:center;height:clamp(112px,20vh,190px);font-size:82px;background:radial-gradient(ellipse at 50% 87%,#53307a17 0 24%,transparent 25%)}
#park382 img{width:45%;height:90%;object-fit:contain;filter:drop-shadow(1px 2px white)}
#park382 .tile382 b{display:block;padding:10px;background:white;font-size:20px}
#park382 em:not(:empty){position:absolute;right:8px;top:8px;background:#e93d63;color:white;border-radius:22px;font:800 16px system-ui;padding:6px 11px;border:2px solid white}
#friends382 .sheet{background:white;border-radius:21px;padding:12px;box-shadow:0 4px #e4d9fc;text-align:center;min-width:0}
#friends382 .single{max-width:580px;margin:10px auto}#friends382 input:not([type=checkbox]){width:min(100%,310px);font:inherit;border:2px solid #ded2ef;border-radius:15px;padding:12px}#friends382 label:has(:checked){text-decoration:none;color:#463075;background:#f3efff;border-radius:14px}#friends382 #cap382{width:100px}#friends382 .status382{padding:8px;color:#573986}#friends382 label{display:flex;align-items:center;gap:12px;padding:10px;text-align:left}#friends382 input[type=checkbox]{width:22px;height:22px}#friends382 small{font:600 14px system-ui;color:#755b88}#friends382 #notice382{position:sticky;top:0;background:#fff5d7;color:#7c4700;text-align:center;z-index:5}#notice382:not(:empty){padding:10px}#friends382 video{width:100%;max-height:40vh}#friends382 .mailrow{padding:12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid #eee}#friends382 .mailrow small{margin-left:auto}
@media(max-width:940px){:is(#park382,#friends382) .grid382{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:610px){#friends382 .grid382{grid-template-columns:1fr}#park382 .grid382{gap:10px}#park382,#friends382 .pad{padding:10px}#park382 .tile382 b{font-size:16px;padding:7px 0}#park382 .tile382 span{font-size:58px} :is(#park382,#friends382) h2{font-size:18px}:is(#park382,#friends382) button{font-size:14px;padding:8px 10px}#friends382 .sheet{padding:6px}}`
document.head.append(style);document.body.append(dlg)
const $=id=>document.getElementById(id),esc=escapeHTML
const messages=['❤️ 喜歡你的名片','👋 你好呀！','💪 一起加油！','🌟 你好厲害！','💕 喜歡你的造型','🎉 恭喜過關！','🥰 好想你！','☀️ 早安！','🌙 晚安！','🐾 一起冒險！','🎉 成為好友了！']
const prefs={ask:'送出邀請需家長 PIN',approve:'接受邀請需家長 PIN',greetings:'接收問候',likes:'接收按讚',scores:'向好友展示學習成績與收藏'}
const defaults={enabled:false,ask:true,approve:true,greetings:true,likes:true,scores:false,capacity:30}
let data,screen,admin=false,camera=null,serial=0,working=false,invite='',scanLib
const people=()=>data?.people||[],friends=()=>people().filter(p=>p.state==='friend'),incoming=()=>people().filter(p=>p.state==='in'),mail=()=>data?.mail||[]
const btn=(a,n,on=false)=>`<button data-do="${a}" class="${on?'violet':''}">${n}</button>`
const code=()=>JSON.parse(localStorage.getItem('miya.player380')||'{}').code
const link=c=>location.origin+location.pathname.replace(/index(382)?\.html$/,'')+'#friend='+c
async function share(){const url=link(code());try{if(navigator.share)await navigator.share({title:'MIYA 好友邀請',url});else await navigator.clipboard.writeText(url),alert('已複製好友連結')}catch(e){if(e.name!=='AbortError')prompt('複製好友邀請',url)}}
function badges(){
 const a=$('inv382'),b=$('unread382')
 if(a)a.textContent=incoming().length||''
 if(b)b.textContent=mail().filter(m=>!m.seen).length||''
}
async function rpc(...args){
 const n=++serial,r=await MiyaCloud.social(...args)
 if(n===serial&&args[0]!=='preview'){data=r;badges()}
 return r
}
function count(el,preview){
 if(!MiyaCloud.linked()||!el)return
 const update=()=>{if(!el.isConnected)return
 el.textContent=data?.enabled?(preview?'❤️ '+data.hearts:'好友 '+friends().length+' 位　❤️ '+data.hearts):'好友功能尚未開啟'
 const stats=el.nextElementSibling
 if(preview&&stats)stats.style.display=data?.enabled&&data.scores?'flex':'none'}
 update();if(!data)rpc('list').then(update).catch(()=>{})
}
function park(){
 if(dlg.open)dlg.close()
 const tiles=[['史迪奇養成','<img src="cousins/626.webp" alt="">','bce8ff','Family.open(6)'],['造型館','<img src="mirror.webp" style="border-radius:48%" alt="">','ffd5e6','Family.open(7)'],['我的小屋','🏡','ffdfae','Family.open(1)'],['遊戲室','🎮','bdf3de',"location.href='games.html'"],['好友專區','<img src="cousins/624.webp" alt=""><img src="cousins/625.webp" alt="">','decfff','Social.open()'],['好友信箱','💌','ffc7bd',"Social.open('mail')"]]
 show(`<section id="park382"><div class="line382"><button onclick="returnMap()">‹ 返回首頁</button><h2>✦ MIYA 樂園 ✦</h2><button class="violet" onclick="PlayerCard.open()">我的名片</button></div><div class="grid382">${tiles.map(([name,icon,color,fn],i)=>`<button class="tile382" style="--t:#${color}" onclick="${fn}"><span>${icon}</span><b>${name}</b>${i>=4?'<em id="'+(i===4?'inv382':'unread382')+'"></em>':''}</button>`).join('')}</div></section>`)
 if(MiyaCloud.linked())rpc('list').catch(()=>{})
}
function stop(){camera?.getTracks().forEach(t=>t.stop());camera=null}
dlg.onclose=()=>{stop();admin=false;screen=''}
function note(t){if($('notice382'))$('notice382').textContent=t}
function layout(title,body,back='close'){
 stop()
 dlg.innerHTML='<div class="pad"><div class="line382">'+btn(back,back==='close'?'‹ 返回':'‹ 上一頁')+'<h2>'+title+'</h2>'+btn('close','關閉')+'</div><div role="status" id="notice382"></div>'+body+'</div>'
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function cards(rows){
 const grid=$('cards382');grid.replaceChildren()
 if(!rows.length){grid.textContent='目前沒有符合的好友';return}
 rows.forEach(p=>{
 const tile=document.createElement('div');tile.className='sheet'
 tile.innerHTML='<div data-do="detail:'+p.id+'" style="cursor:pointer"></div>'+ (p.state==='friend'?btn('favorite:'+p.id,p.fav?'♥ 已收藏':'♡ 收藏')+btn('detail:'+p.id,'查看名片 ›',true):p.state==='in'?btn('accept:'+p.id,'接受',true)+btn('remove:'+p.id,'拒絕')+btn('block:'+p.id,'封鎖'):btn('remove:'+p.id,'取消邀請'))
 grid.append(tile);PlayerCard.publicCard(tile.firstChild,p)
 })
}
function draw(page=screen){
 screen=page
 if(!MiyaCloud.linked())return layout('好友專區','<div class="sheet">請家長先在「家長專區 → 玩家備份與救援碼」建立或還原備份，再開啟好友功能。<p>'+btn('parents','家長專區',true)+'</p></div>')
 if(page==='settings'&&admin){
 const v={...defaults,...data}
 return layout('好友權限與管理','<div class="sheet single"><div class="status382">好友功能目前'+(v.enabled?'已開啟':'已關閉')+'</div><small>開啟後，持有代碼的人可預覽暱稱和造型。請使用暱稱，避免真名。PIN 使用本機家長設定。</small>'+Object.keys(prefs).map(k=>'<label><input type="checkbox" id="pref'+k+'" '+(v[k]?'checked':'')+'>'+prefs[k]+'</label>').join('')+'<label>好友上限 <input id="cap382" type="number" min="1" max="30" value="'+v.capacity+'"></label>'+btn('save',v.enabled?'儲存設定':'開啟好友功能並儲存',true)+(data.enabled?btn('all','管理好友')+btn('disable','關閉好友功能')+'<p>已封鎖</p>'+(data.blocks||[]).map(p=>btn('unblock:'+p.id,esc(p.nick)+' · 解封')).join(''):'')+'</div>')
 }
 if(!data?.enabled)return layout('好友專區','<div class="sheet">好友功能尚未開啟，請家長輸入 PIN 後設定。<p>'+btn('authorize','家長驗證後設定',true)+'</p></div>')
 if(page==='add')return layout('新增好友','<div class="sheet single"><p>輸入好友代碼或貼上邀請連結</p><input id="code382" placeholder="MY-…" value="'+esc(invite)+'"><p>'+btn('preview','預覽名片',true)+btn('scan','掃描 QR Code')+'</p><div id="scanner"></div><hr>'+btn('share','分享我的邀請連結')+btn('mine','我的 QR Code')+'</div>','all')
 if(page==='mail'){
 layout('好友信箱','<div class="sheet">'+btn('pending','好友邀請 '+incoming().length)+btn('read','全部已讀',true)+btn('refresh','重新整理')+'<p>最近 100 則通知</p>'+mail().map(m=>'<div class="mailrow">'+(m.seen?'':'🟣 ')+esc(people().find(p=>p.id===m.id)?.nick||'好友')+'　'+messages[m.kind]+'<small>'+new Date(m.sent).toLocaleString('zh-TW')+'</small></div>').join('')+(!mail().length?'還沒有新信件':'')+'</div>','all');return
 }
 layout('好友名片簿','<div class="line382"><div>'+btn('all','全部好友 '+friends().length,page==='all')+btn('fav','♥ 收藏',page==='fav')+btn('pending','邀請 '+incoming().length,page==='pending')+btn('mail','信箱 '+mail().filter(m=>!m.seen).length)+'</div>'+btn('add','＋ 新增好友',true)+'</div><div class="line382"><input type="search" placeholder="搜尋好友暱稱" id="find382">'+btn('refresh','重新整理')+(admin?btn('settings','家長設定'):btn('mine','我的名片'))+'</div><div class="grid382" id="cards382"></div>')
 const find=()=>cards(people().filter(p=>(page==='pending'?p.state!=='friend':p.state==='friend'&&(page!=='fav'||p.fav))&&p.nick.toLowerCase().includes($('find382').value.toLowerCase())))
 $('find382').oninput=find;find()
}
function detail(p,preview=false){
 const id=p.id,friend=p.state==='friend'
 layout(preview?'確認好友':'好友名片','<div class="sheet single"><div id="detail382"></div>'+(preview?btn('invite','送出邀請',true):friend?'<p>❤️ '+p.hearts+' 個讚</p>'+btn('like:'+id,'❤️ 按讚')+btn('hello:'+id,'👋 打招呼',true)+'<div id="hello382"></div><hr>'+btn('remove:'+id,'移除好友')+btn('block:'+id,'封鎖'):btn('pending','查看邀請'))+'</div>',preview?'add':screen)
 PlayerCard.publicCard($('detail382'),p,true)
}
async function open(page='all',parentMode=false){
 admin=parentMode;screen=page
 if(!MiyaCloud.linked())return draw()
 layout('好友專區','正在載入…')
 try{await rpc('list');if(dlg.open)draw(page)}catch(e){note(e.message)}
}
function parse(value){
 const c=value.trim().split('#friend=').pop().toUpperCase()
 if(!/^MY-[0-9A-F]{12}$/.test(c))throw Error('請確認好友代碼或邀請連結。')
 return c
}
async function scan(){
 stop()
 const area=$('scanner')
 if(!scanLib)scanLib=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='jsqr382.js';s.onload=resolve;s.onerror=reject;document.head.append(s)})
 await scanLib
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})
 if(!area.isConnected||!dlg.open){stream.getTracks().forEach(t=>t.stop());return}
 stop();camera=stream;area.innerHTML='<video playsinline muted></video>'+btn('add','停止掃描')
 const video=area.firstChild,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 video.srcObject=stream;await video.play()
 function tick(){
 if(camera!==stream)return
 if(video.videoWidth){
 canvas.width=640;canvas.height=Math.round(640*video.videoHeight/video.videoWidth);ctx.drawImage(video,0,0,640,canvas.height)
 const q=jsQR(ctx.getImageData(0,0,640,canvas.height).data,640,canvas.height)
 if(q){stop();try{invite=parse(q.data);draw('add');dlg.querySelector('[data-do=preview]').click()}catch(e){draw('add');note(e.message)}return}
 }
 setTimeout(tick,200)
 }
 setTimeout(tick,150)
}
function pin(){
 const box=document.createElement('dialog')
 box.innerHTML='<form method="dialog"><p>請家長確認</p><input aria-label="家長 PIN" type="password" autocomplete="off" inputmode="numeric" maxlength="4" placeholder="家長 PIN"><p><button value="yes">確認</button> <button value="no">取消</button></p></form>'
 document.body.append(box);box.showModal()
 return new Promise(resolve=>box.onclose=()=>{const ok=box.returnValue==='yes'&&box.querySelector('input').value===d.parentPin;box.remove();if(!ok)note('未通過家長確認。');resolve(ok)})
}
dlg.onclick=async e=>{
 const key=e.target.closest('[data-do]')?.dataset.do
 if(!key)return
 const [a,id,num]=key.split(':')
 if(a==='close')return dlg.close()
 if(working)return
 working=true;note('')
 try{
 if(a==='parents'){dlg.close();return parents()}
 if(a==='mine'){dlg.close();return PlayerCard.open()}
 if(a==='share')return await share()
 if(a==='scan'){try{await scan()}catch{stop();note('無法開啟相機，請允許相機權限或輸入代碼。')}return}
 if(a==='authorize'){
 if(await pin()&&dlg.open)await open('settings',true)
 return
 }
 if((a==='save'||a==='disable')&&admin&&screen==='settings'){
 if(a==='disable'&&!confirm('確定關閉好友功能？好友名單會保留。'))return
 const opts={enabled:a==='save',capacity:Number($('cap382').value)}
 if(!Number.isInteger(opts.capacity)||opts.capacity<1||opts.capacity>30)throw Error('上限請輸入 1 到 30。')
 for(const k in prefs)opts[k]=$('pref'+k).checked
 const form=dlg.querySelector('.sheet')
 const controls=form.querySelectorAll('input,button')
 controls.forEach(el=>el.disabled=true)
 note('正在儲存並確認設定…')
 try{
 await rpc('settings','',opts)
 const saved=await rpc('list')
 if(!form.isConnected||!dlg.open||!admin)return
 if(Object.keys(opts).some(k=>saved[k]!==opts[k]))throw Error('設定尚未確認，請重新載入後再試。')
 data=saved
 draw('settings')
 note('設定已儲存，好友功能已'+(saved.enabled?'開啟':'關閉'))
 if(saved.enabled&&invite){
 const next=document.createElement('button')
 next.textContent='繼續新增好友';next.dataset.do='add'
 $('notice382').append(next)
 }
 }finally{controls.forEach(el=>el.disabled=false)}
 return
 }
 if(a==='detail')return detail(people().find(p=>p.id===id))
 if(a==='preview'){invite=parse($('code382').value);const p=await rpc('preview',invite);if(dlg.open)detail(p,true);return}
 if(a==='hello'){$('hello382').innerHTML=messages.slice(1,10).map((m,i)=>btn('send:'+id+':'+(i+1),m)).join('');return}
 if(['all','fav','pending','mail','add','settings'].includes(a))return draw(a)
 if((a==='invite'&&data.ask||a==='accept'&&data.approve)&&!await pin())return
 if(['block','remove','unblock'].includes(a)&&!confirm('確定要'+({block:'封鎖並解除好友關係',remove:'移除好友或取消邀請',unblock:'解除封鎖'})[a]+'？'))return
 const op={refresh:'list',like:'send'}[a]||a
 await rpc(op,a==='invite'?invite:id||'',op==='send'?{kind:Number(num||0)}:{})
 if(!dlg.open)return
 if(a==='invite')invite=''
 draw(a==='invite'?'pending':a==='accept'?'all':screen)
 note(({invite:'已送出好友邀請',accept:'已成為好友！',like:'❤️ 已按讚',send:'問候已送達',block:'已封鎖',remove:'已移除',read:'已全部標為已讀'})[a]||'')
 }catch(err){note(err.message)}finally{working=false}
}
function handleHash(){
 if(!/^#friend=MY-[0-9A-F]{12}$/i.test(location.hash))return
 invite=parse(location.hash);history.replaceState(null,'',location.pathname+location.search)
 open('add')
}
window.addEventListener('hashchange',handleHash);handleHash()
return {park,open,parent:()=>open('settings',true),link,share,count,state:()=>data}
})()
