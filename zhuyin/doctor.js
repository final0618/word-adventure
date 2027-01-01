const Doctor=(()=>{
 // One short effect per animation cue. Schedule on the audio clock.
 function entranceSound(c,short){
  const start=c.currentTime+.02
  function sweep(at,duration,from,to,level,type='sine'){
   const t=start+at,o=c.createOscillator(),g=c.createGain()
   o.type=type
   o.frequency.setValueAtTime(from,t)
   o.frequency.exponentialRampToValueAtTime(to,t+duration)
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(level,t+duration*.15)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   o.connect(g);g.connect(c.destination)
   o.start(t);o.stop(t+duration)
  }
  if(!short){
   sweep(0,.83,125,1540,.105,'triangle')
   sweep(.14,.66,265,1890,.06)
   sweep(.42,.49,430,95,.1)
   sweep(.98,.32,206,52,.18,'triangle')
   sweep(1.05,.26,235,525,.09)
   sweep(1.34,.16,490,1050,.055)
   sweep(2.14,.16,590,1280,.055)
   sweep(2.8,.37,690,105,.09,'triangle')
  }
  const reward=short?0:3.3
  sweep(reward,.22,480,950,.09)
  sweep(reward+.13,.48,1340,1330,.065)
  sweep(reward+.13,.23,3070,3040,.021)
 }
 function prepareSound(){
  if(!Bgm.enabled())return null
  try{
   const ctx=new (window.AudioContext||window.webkitAudioContext)()
   ctx.resume().catch(()=>{})
   return ctx
  }catch{return null}
 }
 let active=false
 const fallback={
 ja:[['貓','ねこ'],['狗','いぬ'],['魚','さかな'],['花','はな'],['車站','えき']],
 en:[['貓','cat'],['狗','dog'],['魚','fish'],['花','flower'],['書','book']],
 zh:[['花','ㄏㄨㄚ'],['小','ㄒㄧㄠˇ'],['山','ㄕㄢ'],['手','ㄕㄡˇ'],['早','ㄗㄠˇ']]
 }
 const names={zh:'注音',en:'英文',ja:'日文'}
 const valid=x=>typeof x==='string'&&x.trim()&&x.length<=20&&!/[<>]/.test(x)
 function question(lang,items,school){
  if(school){
   for(const q of mix(items)){
    if(q.audio||q.pass||q.order||q.speech||q.write||q.trace||!valid(q.a)||!q.p||q.p.length>36||!q.options?.includes(q.a))continue
    const others=mix([...new Set(q.options.filter(x=>valid(x)&&x!==q.a))])
    if(others.length>=2)return {prompt:q.p,answer:q.a,choices:mix([q.a,...others.slice(0,2)])}
   }
   items=[]
  }
  const pairs=items.map(x=>lang==='ja'?[x[2]||x[1],x[0]]:lang==='en'?[x.z,x.w]:[x.w,x.z])
   .filter(([p,a])=>valid(p)&&valid(a)&&p.length<=12)
  const [p,answer]=mix(pairs.length?pairs:fallback[lang])[0]
  const others=[...new Set([...mix(pairs),...mix(fallback[lang])].filter(([k,a])=>k!==p&&a!==answer).map(x=>x[1]))]
  return {prompt:'「'+p+'」的'+names[lang]+'是哪一個？',answer,choices:mix([answer,...others.slice(0,2)])}
 }
 function open(lang,q,trial=false){
  if(active)return
  active=true
  const ctx=prepareSound()
  let timer
  function silence(){
   clearTimeout(timer)
   if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
  }
  const dlg=document.createElement('dialog'),frame=document.createElement('iframe')
  dlg.style.cssText='border:0;padding:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;background:#110d34'
  frame.style.cssText='border:0;width:100%;height:100%;display:block'
  frame.title='博士突襲'
  let settled=false
  function close(){dlg.close()}
  const timeout=setTimeout(close,10000)
  dlg.onclose=()=>{silence();clearTimeout(timeout);active=false;dlg.remove();window.speechSynthesis?.cancel()}
  frame.onload=()=>{
   if(!frame.contentWindow?.startDoctor)return close()
   clearTimeout(timeout)
   frame.contentWindow.startDoctor(q,trial,choice=>{
    if(settled||!dlg.open||!q.choices.includes(choice))return false
    settled=true
    if(choice!==q.answer)return false
    if(!trial){
     Rewards.credit('博士挑戰',3,50,lang,1,1,true)
     save()
    }
    return true
   },close,silence)
   if(ctx){
    const short=matchMedia('(prefers-reduced-motion: reduce)').matches
    try{entranceSound(ctx,short)}catch{silence()}
    timer=setTimeout(silence,short?750:4100)
   }
  }
  frame.src='doctor.html?v=358s'
  dlg.append(frame);document.body.append(dlg);dlg.showModal()
 }
 function after(lang,items,school){
  if(active||d.doctorOff)return
  const a=Rewards.ledger()
  if(a.doctorCount>=5)return
  a.doctorSteps=(a.doctorSteps||0)+1
  if(a.doctorSteps<5&&Math.random()>=.25)return
  const q=question(lang,items||[],school)
  a.doctorSteps=0;a.doctorCount=(a.doctorCount||0)+1
  queueMicrotask(()=>{save();open(lang,q)})
 }
 function panel(){
  return `<details class="dual"><summary>博士突襲 · 今日已出現 ${Rewards.ledger().doctorCount||0} / 5 次</summary>
  <label><input type="checkbox" ${d.doctorOff?'':'checked'} onchange="d.doctorOff=!this.checked;save()">開啟過關後的博士挑戰</label>
  <p>每次過關有 25% 機會出現，連續四次沒遇到，第五次必定出現。跳過也算一次。答對另得 3 顆蘋果和 50 枚金幣，不加倍、不占一般獎勵上限。</p>
  <button onclick="Doctor.test()">試玩博士挑戰（不發獎）</button></details>`
 }
 return {after,panel,test:()=>open('ja',question('ja',[]),true)}
})()
