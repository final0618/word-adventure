(function (root) {
  "use strict";
  const REWARDS = [
    { id: "cap", name: "探險棒球帽", slot: "head", icon: "🧢", color: "#e88868" },
    { id: "crown", name: "小小皇冠", slot: "head", icon: "👑", color: "#f2c65d" },
    { id: "beanie", name: "暖暖毛帽", slot: "head", icon: "🧶", color: "#a68bd0" },
    { id: "jacket", name: "冒險家外套", slot: "body", icon: "🧥", color: "#77a99a" },
    { id: "vest", name: "陽光小背心", slot: "body", icon: "🦺", color: "#efa966" },
    { id: "cape", name: "星星披風", slot: "body", icon: "🦸", color: "#b49bd3" },
    { id: "headphones", name: "音樂耳機", slot: "ears", icon: "🎧", color: "#e8919f" },
    { id: "earmuffs", name: "軟綿耳罩", slot: "ears", icon: "🎧", color: "#9bb8d1" },
    { id: "earrings", name: "閃亮耳飾", slot: "ears", icon: "✨", color: "#f2c65d" },
    { id: "gloves", name: "探險手套", slot: "hands", icon: "🧤", color: "#dc917d" },
    { id: "mittens", name: "毛線手套", slot: "hands", icon: "🧤", color: "#8bb4ac" },
    { id: "bracelet", name: "幸運手環", slot: "hands", icon: "💫", color: "#eebd65" }
  ];
  const MIYA_REWARDS = [
    { id: "miya_kanzashi", name: "櫻花髮簪", slot: "head", icon: "🌸", color: "#ed75a1" },
    { id: "miya_red_bow", name: "緋紅蝶結髮飾", slot: "head", icon: "🎀", color: "#d94762" },
    { id: "miya_pearl_pin", name: "珍珠櫻花髮夾", slot: "head", icon: "🌼", color: "#e7bb67" },
    { id: "miya_sakura_haori", name: "櫻吹雪羽織", slot: "body", icon: "🌸", color: "#f08ab0" },
    { id: "miya_peach_haori", name: "桃花短羽織", slot: "body", icon: "🌺", color: "#efa46f" },
    { id: "miya_festival_haori", name: "祭典紫藤羽織", slot: "body", icon: "🎐", color: "#a889c9" },
    { id: "miya_obi_charm", name: "櫻鈴腰飾", slot: "waist", icon: "🔔", color: "#e9c25e" },
    { id: "miya_tassel_obi", name: "緋色流蘇腰飾", slot: "waist", icon: "🎀", color: "#d95061" },
    { id: "miya_pearl_obi", name: "珍珠腰鍊", slot: "waist", icon: "💮", color: "#f3d9d5" },
    { id: "miya_sakura_fan", name: "櫻花紙扇", slot: "hands", icon: "🌸", color: "#eb80a3" },
    { id: "miya_festival_lantern", name: "迷你祭典燈籠", slot: "hands", icon: "🏮", color: "#e46e58" },
    { id: "miya_kinchaku", name: "櫻紋手提巾着", slot: "hands", icon: "👛", color: "#c75d7a" }
  ];

  function shuffle(items, random = Math.random) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function makeDeck(bank, random = Math.random) {
    return bank.map(level => {
      if (level.length < 10 || new Set(level.map(word => word[0])).size !== level.length) {
        throw new Error("每個難度需要至少十個不重複的單字。");
      }
      return shuffle(level.map(word => word[0]), random).slice(0, 10).map(answer => ({
        answer,
        options: shuffle([answer, ...shuffle(level.filter(word => word[0] !== answer), random).slice(0, 2).map(word => word[0])], random)
      }));
    });
  }

  function rewardChoices(owned, avatar, random = Math.random) {
    const occupied = new Set(owned.map(item => item.slot));
    const rewards = avatar && avatar.preset === "miya" ? MIYA_REWARDS : REWARDS;
    const available = rewards.filter(item => !occupied.has(item.slot));
    const slots = shuffle([...new Set(available.map(item => item.slot))], random);
    const choices = slots.slice(0, 3).map(slot =>
      shuffle(available.filter(item => item.slot === slot), random)[0]
    );
    if (choices.length < 3) {
      const selected = new Set(choices.map(item => item.id));
      choices.push(...shuffle(available.filter(item => !selected.has(item.id)), random).slice(0, 3 - choices.length));
    }
    return shuffle(choices, random);
  }

  function prepareSpokenSentences(state) {
    if (state.spokenSentences === undefined) state.spokenSentences = [];
    if (!Array.isArray(state.spokenSentences) ||
        !state.spokenSentences.every(sentence => typeof sentence === "string" && sentence.trim())) {
      throw new Error("例句播放紀錄格式不正確。");
    }
    state.spokenSentences = state.spokenSentences.map(sentence => sentence.trim().toLowerCase());
  }

  function recordSpokenSentence(spokenSentences, sentence) {
    if (!Array.isArray(spokenSentences) || typeof sentence !== "string" || !sentence.trim()) {
      throw new Error("例句播放紀錄或句子格式不正確。");
    }
    const normalized = sentence.trim().toLowerCase();
    if (spokenSentences.includes(normalized)) return false;
    spokenSentences.push(normalized);
    return true;
  }

  function answer(state, selected) {
    if (state.screen !== "playing" || state.feedback) return;
    const question = state.deck[state.level][state.question];
    if (!question.options.includes(selected)) throw new Error("無效的答案選項。");
    const correct = selected === question.answer;
    if (!correct) {
      state.mistakes++;
      if (!state.wrongWords.includes(question.answer)) state.wrongWords.push(question.answer);
    }
    state.feedback = { correct, selected };
    if (!correct && state.mistakes >= 3) state.screen = "failed";
  }

  function advance(state, random = Math.random) {
    if (state.screen !== "playing" || !state.feedback || !state.feedback.correct) return;
    state.feedback = null;
    if (state.question < 9) {
      state.question++;
    } else {
      state.rewardOptions = rewardChoices(state.rewards, state.avatar, random);
      state.screen = "reward";
    }
  }

  function claim(state, id) {
    if (state.screen !== "reward") return;
    const reward = state.rewardOptions.find(item => item.id === id);
    if (!reward || state.rewards.some(item => item.slot === reward.slot)) throw new Error("無效的獎勵選擇。");
    state.rewards.push(reward);
    state.rewardOptions = [];
    if (state.level === 2) {
      state.screen = "complete";
    } else {
      state.level++;
      state.question = 0;
      state.mistakes = 0;
      state.screen = "playing";
    }
  }

  const api = { REWARDS, MIYA_REWARDS, shuffle, makeDeck, rewardChoices, prepareSpokenSentences, recordSpokenSentence, answer, advance, claim };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Game = api;
})(typeof window !== "undefined" ? window : globalThis);
