// Stable identifiers are shared by the wallet, mirror and saved photos.
const beautyGoods = {}
function collection(group,keys,icons,names,prices){
 const symbols=icons.split(' '),labels=names.split(' ')
 keys.split(' ').forEach((key,i)=>beautyGoods[key]={group,icon:symbols[i],name:labels[i],price:prices[i]})
}
collection('彩妝','heart fairy aurora pearl shine','💗 🧚 🌈 🫧 🌟','愛心腮紅 花仙子彩繪 極光眼影 珍珠唇蜜 星光閃粉',[30,50,80,100,200])
collection('彩妝','peach jelly sakura candy liner sea diamond night','🍑 🍓 🌸 🍭 🦋 🧜‍♀️ 💎 🌌','水蜜桃腮紅 草莓果凍唇蜜 櫻花腮紅 糖果眼影 蝴蝶眼線 人魚眼影 鑽石唇蜜 星空眼影',[30,40,50,60,80,100,120,150])
collection('頭飾','bow flower berry cat bunny wreath horn crown','🎀 🌼 🍓 🐱 🐰 🌸 🦄 👑','粉紅蝴蝶結 小花髮夾 草莓髮夾 貓咪耳朵 兔子耳朵 櫻花花環 獨角獸頭飾 鑽石公主皇冠',[30,30,40,60,80,100,150,250])
collection('耳環','love star cherry jewel','❤️ ⭐ 🍒 💎','愛心耳環 星星耳環 櫻桃耳環 鑽石耳環',[30,40,50,100])
collection('項鍊','pearls pendant moon royal','🫧 🦋 🌙 💖','珍珠項鍊 蝴蝶項鍊 月亮寶石項鍊 皇家寶石項鍊',[60,80,120,200])
collection('彩繪','whiskers sweets rainbow snow crystalFlower gems flutter comet','🐾 🍬 🌈 ❄️ 🌻 💎 🦋 🌠','貓咪鬍鬚 糖果貼紙組 彩虹臉彩 雪花亮片 花朵彩繪 水晶臉鑽 動態蝴蝶 流星彩繪',[30,30,40,50,60,80,150,200])
collection('特效','bubble hearts petals flakes garden halo galaxy wings','🫧 💕 🌸 ❄️ 🦋 🌈 🌌 😇','夢幻泡泡 愛心環繞 櫻花飄落 冰雪世界 蝴蝶花園 彩虹光環 銀河星空 天使翅膀',[100,120,150,150,200,250,300,500])
