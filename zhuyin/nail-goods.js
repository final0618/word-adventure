// Prices are also read by the parent wallet. IDs must stay stable across releases.
const nailGoods={}
function nailGroup(type,names,prices,styles){
 names.split(' ').forEach((name,i)=>{
  const id='nail-'+type+i
  nailGoods[id]={id,type,i,name,price:prices[i],style:styles[i]}
 })
}
nailGroup('polish','草莓牛奶 蜜桃果凍 水晶玻璃 人魚珍珠 彩虹糖果 星光亮粉 月光貓眼 極光星空 鑽石幻彩 皇家玫瑰金',
 [80,80,100,120,150,180,200,250,300,350],
 ['#ff548e #ffd3df #fffdf6','#ff856a #ffdebd #ff998a','#92cbef #fff #b1f5fd #fdf4ff','#c09bea #fff8eb #91fbe4 #fabada','#ff7676 #ffe981 #6de9be #77bfff #e482ff','#5338b0 #f287da #8553e9','#171640 #7097ed #d3faff #5443b8 #12143c','#261660 #4168b6 #46ffce #9a4afa #211355','#7e91ee #fff #69daf6 #fd9edc #fff','#9e4225 #ffb38c #fff0c4 #e98672 #923b37'])
nailGroup('gem','珍珠串 水晶櫻花 粉紅寶石蝴蝶結 愛心水鑽 水晶蝴蝶 月亮吊飾 冰雪結晶 七彩大鑽石 公主皇冠 天使之翼',
 [60,80,100,100,120,150,150,180,250,300],['📿','🌸','🎀','💗','🦋','🌙','❄️','💎','👑','🪽'])
nailGroup('pack','甜點派對 萌寵樂園 水果派對 櫻花物語 海洋世界 夢幻獨角獸 宇宙星球 公主城堡',
 [100,100,100,120,150,180,180,200],
 ['🍰 🧁 🍩 🍮 🍧 🍭 🍪 🍬','🐶 🐱 🐾 🐰 🐹 🐼 🐻 🦊','🍓 🍒 🍑 🍇 🍉 🥝 🍍 🍋','🌸 🪭 🎐 🏮 🌺 👘 🍡 ⛩️','🐚 🐬 🪸 🐠 🐳 🐙 🦀 ⭐','🦄 🌈 ☁️ 💕 🍭 🪽 🌟 🪄','🚀 🪐 🌎 ☄️ 🌙 🛸 🌞 👽','🏰 👑 👸 🪄 💍 👠 🦢 💐'])
nailGroup('magic','星星閃爍 夢幻泡泡 心動魔法 櫻花飛舞 蝴蝶精靈 流星雨 彩虹魔法 皇家鑽石光',
 [200,250,250,300,350,400,450,500],['✨','🫧','💕','🌸','🦋','🌠','🌈','💎'])
