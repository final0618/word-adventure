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

  function rewardChoices(owned, random = Math.random) {
    const occupied = new Set(owned.map(item => item.slot));
    return shuffle(REWARDS.filter(item => !occupied.has(item.slot)), random).slice(0, 3);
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
      state.rewardOptions = rewardChoices(state.rewards, random);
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

  const api = { REWARDS, shuffle, makeDeck, rewardChoices, answer, advance, claim };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Game = api;
})(typeof window !== "undefined" ? window : globalThis);
