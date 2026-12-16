(function () {
  "use strict";
  const app = document.getElementById("app");
  const toast = document.getElementById("toast");
  const STORAGE_KEY = "word-adventure-save-v1";
  const bank = window.WORD_BANK;
  const allWords = bank.flat();
  const skins = ["#f6c6a9", "#e7ae89", "#c98763", "#935b45"];
  const hairColors = ["#42343a", "#735044", "#bf8b58", "#84618b"];
  const shirts = ["#91beb2", "#eaa78d", "#a99bc9", "#eac776"];
  const defaultAvatar = () => ({ preset: "custom", gender: "boy", skin: 0, hair: 0, hairColor: 0, eyes: 0, mouth: 0, shirt: 0 });
  const miyaImage = new Image();
  miyaImage.src = "assets/miya.png";
  miyaImage.addEventListener("load", () => paintAvatars());
  miyaImage.addEventListener("error", () => notify("Miya 角色圖片載入失敗，請重新整理頁面。"));
  let state = null;
  let draft = { name: "", avatar: defaultAvatar() };
  let reviewFrom = null;
  let toastTimer;
  const musicButton = document.getElementById("music-toggle");
  const musicNotes = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23, 261.63, 329.63, 392, 523.25, 440, 392, 349.23, 293.66];
  let musicContext = null;
  let musicGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let musicEnabled = false;
  let musicStarting = false;

  function notify(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 4500);
  }

  function save() {
    try {
      if (state) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      else localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("無法儲存遊戲進度", error);
      notify("無法儲存進度，請檢查瀏覽器儲存空間或隱私設定。");
    }
  }

  function load() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!parsed.avatar || !Array.isArray(parsed.deck) || parsed.deck.length !== 3 ||
          !Array.isArray(parsed.rewards) || !Array.isArray(parsed.wrongWords) ||
          !["playing", "reward", "failed", "complete"].includes(parsed.screen)) {
        throw new Error("存檔格式不正確");
      }
      Game.prepareSpokenSentences(parsed);
      state = parsed;
    } catch (error) {
      console.error("無法讀取遊戲進度", error);
      notify("無法讀取已儲存的進度，請重新開始。");
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function wordFor(english) {
    const word = allWords.find(item => item[0] === english);
    if (!word) throw new Error("找不到單字：" + english);
    return word;
  }

  function button(label, action, className = "button primary", extra = "") {
    return `<button type="button" class="${className}" data-action="${action}" ${extra}>${label}</button>`;
  }

  function avatarCanvas(size = "large", previewId = "") {
    return `<canvas class="avatar-canvas ${size}" width="176" height="208" ${previewId ? `data-reward-preview="${escapeHtml(previewId)}" aria-hidden="true"` : 'aria-label="像素探險家角色"'}></canvas>`;
  }

  function drawMiyaRewards(ctx, rewards) {
    const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    const equipped = slot => rewards.find(item => item.slot === slot);
    const head = equipped("head"), body = equipped("body"), ears = equipped("ears"), hands = equipped("hands");

    if (head) {
      if (head.id === "miya_kanzashi") {
        rect("#527344", 117, 43, 4, 8); rect("#73994c", 121, 44, 4, 7);
        rect(head.color, 117, 31, 7, 7); rect(head.color, 110, 35, 7, 7);
        rect(head.color, 124, 35, 7, 7); rect(head.color, 117, 42, 7, 7);
        rect("#ffde75", 117, 36, 7, 7);
      } else if (head.id === "miya_red_bow") {
        rect("#a42e48", 62, 23, 9, 10); rect("#a42e48", 78, 23, 9, 10);
        rect(head.color, 64, 21, 11, 12); rect(head.color, 76, 21, 11, 12);
        rect("#f4d174", 72, 24, 7, 8); rect("#fff0cf", 66, 23, 5, 5);
      } else if (head.id === "miya_pearl_pin") {
        rect("#8b5260", 79, 16, 25, 5); rect("#f6dce1", 80, 11, 6, 6);
        rect("#f6dce1", 91, 11, 6, 6); rect("#f6dce1", 101, 15, 6, 6);
        rect(head.color, 87, 16, 8, 8); rect("#fffaf2", 89, 18, 4, 4);
      } else if (head.id === "crown") {
        rect("#9f641f", 68, 13, 42, 5); rect(head.color, 70, 5, 38, 13);
        rect(head.color, 70, 0, 7, 7); rect(head.color, 86, 0, 8, 8); rect(head.color, 101, 0, 7, 7);
        rect("#e66c83", 86, 8, 8, 5);
      } else if (head.id === "cap") {
        rect("#b74f49", 63, 12, 49, 14); rect(head.color, 58, 19, 62, 9);
        rect("#f7d893", 82, 14, 12, 8);
      } else {
        rect("#735276", 64, 10, 48, 14); rect(head.color, 60, 17, 58, 12);
        rect("#fff2df", 64, 25, 50, 5); rect("#fff2df", 73, 8, 6, 8); rect("#fff2df", 94, 8, 6, 8);
      }
    }

    if (ears) {
      if (ears.id === "headphones") {
        rect("#614362", 55, 33, 8, 26); rect("#614362", 111, 33, 8, 26);
        rect(ears.color, 50, 40, 16, 23); rect(ears.color, 108, 40, 16, 23);
        rect("#fff0e7", 54, 46, 8, 11); rect("#fff0e7", 112, 46, 8, 11);
        rect("#614362", 64, 17, 47, 6);
      } else if (ears.id === "earmuffs") {
        rect(ears.color, 48, 43, 19, 24); rect(ears.color, 108, 43, 19, 24);
        rect("#fff3e8", 53, 49, 9, 12); rect("#fff3e8", 113, 49, 9, 12);
        rect("#dce8f4", 56, 35, 7, 12); rect("#dce8f4", 112, 35, 7, 12);
      } else {
        rect("#a56d29", 57, 57, 8, 8); rect("#a56d29", 111, 57, 8, 8);
        rect(ears.color, 55, 64, 12, 13); rect(ears.color, 109, 64, 12, 13);
        rect("#fff4c4", 59, 68, 5, 5); rect("#fff4c4", 113, 68, 5, 5);
      }
    }

    if (body) {
      if (body.id === "miya_sakura_haori") {
        rect("#b84e73", 72, 65, 40, 8); rect(body.color, 74, 67, 36, 7);
        rect("#b84e73", 66, 72, 10, 32); rect("#b84e73", 108, 72, 11, 32);
        rect(body.color, 68, 73, 7, 27); rect(body.color, 110, 73, 7, 27);
        rect("#fff2df", 70, 74, 3, 21); rect("#fff2df", 112, 74, 3, 21);
        rect("#fff8ee", 77, 68, 4, 27); rect("#fff8ee", 104, 68, 4, 27);
        rect("#5e8747", 67, 82, 4, 4); rect("#5e8747", 113, 82, 4, 4);
        rect("#ffe1e9", 71, 79, 5, 5); rect("#ffe1e9", 109, 79, 5, 5);
        rect("#f3c75e", 72, 82, 3, 3); rect("#f3c75e", 110, 82, 3, 3);
      } else if (body.id === "miya_peach_haori") {
        rect("#ae6548", 71, 65, 42, 7); rect(body.color, 74, 66, 36, 6);
        rect(body.color, 67, 72, 8, 25); rect(body.color, 110, 72, 8, 25);
        rect("#fff0d9", 69, 74, 3, 19); rect("#fff0d9", 113, 74, 3, 19);
        rect("#6c8c4a", 68, 82, 4, 4); rect("#6c8c4a", 113, 82, 4, 4);
        rect("#ffe6c8", 72, 79, 5, 5); rect("#ffe6c8", 109, 79, 5, 5);
        rect("#f5d477", 73, 82, 3, 3); rect("#f5d477", 110, 82, 3, 3);
      } else if (body.id === "miya_festival_haori") {
        rect("#62466e", 71, 64, 43, 9); rect(body.color, 74, 66, 36, 7);
        rect("#62466e", 65, 72, 11, 34); rect("#62466e", 108, 72, 12, 34);
        rect(body.color, 68, 73, 7, 29); rect(body.color, 111, 73, 7, 29);
        rect("#e9d8f1", 70, 74, 3, 22); rect("#e9d8f1", 113, 74, 3, 22);
        rect("#f2c65d", 67, 84, 4, 4); rect("#f2c65d", 114, 84, 4, 4);
        rect("#fff0db", 72, 80, 5, 5); rect("#fff0db", 109, 80, 5, 5);
        rect("#ed81a5", 73, 81, 3, 3); rect("#ed81a5", 110, 81, 3, 3);
      } else if (body.id === "jacket") {
        rect(body.color, 51, 65, 17, 49); rect(body.color, 108, 65, 17, 49);
        rect("#f3eee1", 65, 67, 8, 38); rect("#f3eee1", 103, 67, 8, 38);
        rect("#fff4df", 84, 70, 7, 47); rect("#557a70", 55, 99, 13, 8); rect("#557a70", 109, 99, 13, 8);
      } else if (body.id === "vest") {
        rect(body.color, 69, 68, 13, 42); rect(body.color, 95, 68, 13, 42);
        rect("#fff2d6", 67, 93, 18, 7); rect("#fff2d6", 94, 93, 18, 7);
        rect("#ad6b36", 71, 108, 9, 7); rect("#ad6b36", 98, 108, 9, 7);
      } else {
        rect(body.color, 46, 67, 22, 14); rect(body.color, 108, 67, 22, 14);
        rect(body.color, 47, 76, 8, 42); rect(body.color, 121, 76, 8, 42);
        rect("#f4df9c", 47, 108, 8, 8); rect("#f4df9c", 121, 108, 8, 8);
        rect(body.color, 73, 65, 30, 7); rect("#f4df9c", 84, 66, 8, 8);
      }
    }

    const waist = equipped("waist");
    if (waist) {
      if (waist.id === "miya_obi_charm") {
        rect("#8f394f", 82, 103, 12, 5); rect("#f6d375", 85, 108, 6, 7);
        rect(waist.color, 83, 115, 10, 10); rect("#fff0c4", 86, 118, 4, 4);
        rect("#8f394f", 87, 124, 3, 8);
      } else if (waist.id === "miya_tassel_obi") {
        rect("#fff0d8", 76, 100, 25, 6); rect("#a93850", 81, 106, 15, 7);
        rect(waist.color, 92, 111, 6, 15); rect("#f4c95f", 91, 123, 8, 5);
        rect("#d95061", 101, 109, 4, 15);
      } else if (waist.id === "miya_pearl_obi") {
        rect("#a63d58", 68, 103, 40, 5);
        rect("#fff4ea", 70, 100, 5, 5); rect("#fff4ea", 78, 100, 5, 5);
        rect("#fff4ea", 86, 100, 5, 5); rect("#fff4ea", 94, 100, 5, 5); rect("#fff4ea", 102, 100, 5, 5);
        rect(waist.color, 86, 109, 8, 8); rect("#fffaf1", 88, 111, 4, 4);
      }
    }

    if (hands) {
      if (hands.id === "miya_sakura_fan") {
        rect("#71454f", 66, 105, 4, 17); rect("#a44665", 63, 79, 6, 27);
        rect(hands.color, 57, 79, 30, 5); rect(hands.color, 61, 74, 23, 5);
        rect(hands.color, 66, 69, 12, 5); rect("#fff0d6", 61, 82, 21, 3);
        rect("#f3cc5f", 71, 74, 5, 5); rect("#799653", 76, 77, 5, 4);
      } else if (hands.id === "miya_festival_lantern") {
        rect("#624955", 109, 79, 4, 9); rect("#624955", 102, 87, 18, 4);
        rect("#9e3941", 104, 91, 14, 27); rect(hands.color, 106, 93, 10, 23);
        rect("#ffe29a", 106, 97, 10, 3); rect("#ffe29a", 106, 106, 10, 3);
        rect("#f5c65d", 107, 118, 8, 4); rect("#70424a", 108, 122, 6, 7);
        rect("#fff2d6", 110, 98, 3, 6);
      } else if (hands.id === "miya_kinchaku") {
        rect("#724253", 104, 82, 4, 12); rect("#724253", 100, 91, 13, 4);
        rect("#8e405e", 97, 95, 22, 27); rect(hands.color, 100, 98, 16, 19);
        rect("#f4d7dc", 100, 97, 16, 4); rect("#f4d7dc", 103, 108, 10, 7);
        rect("#fff1cc", 106, 110, 4, 4); rect("#73934d", 109, 105, 4, 4);
      } else if (hands.id === "gloves") {
        rect(hands.color, 72, 76, 13, 14); rect(hands.color, 94, 76, 13, 14);
        rect("#fff2db", 72, 76, 13, 4); rect("#fff2db", 94, 76, 13, 4);
        rect("#b86e65", 75, 85, 7, 5); rect("#b86e65", 97, 85, 7, 5);
      } else if (hands.id === "mittens") {
        rect(hands.color, 69, 75, 16, 18); rect(hands.color, 93, 75, 16, 18);
        rect("#fff2db", 71, 78, 12, 5); rect("#fff2db", 95, 78, 12, 5);
        rect("#fff2db", 72, 87, 10, 3); rect("#fff2db", 96, 87, 10, 3);
      } else {
        rect("#a56d29", 70, 79, 16, 5); rect(hands.color, 73, 80, 10, 3);
        rect("#a56d29", 92, 79, 16, 5); rect(hands.color, 95, 80, 10, 3);
        rect("#fff4c4", 75, 86, 7, 8); rect("#fff4c4", 97, 86, 7, 8);
      }
    }
  }

  function drawAvatar(canvas, avatar, rewards) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 176, 208);
    ctx.imageSmoothingEnabled = false;
    if (avatar.preset === "miya") {
      if (!miyaImage.complete || !miyaImage.naturalWidth) return;
      const scale = Math.min(176 / miyaImage.naturalWidth, 208 / miyaImage.naturalHeight);
      const width = miyaImage.naturalWidth * scale, height = miyaImage.naturalHeight * scale;
      ctx.drawImage(miyaImage, (176 - width) / 2, (208 - height) / 2, width, height);
      drawMiyaRewards(ctx, rewards);
      return;
    }
    const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    const skin = skins[avatar.skin], hair = hairColors[avatar.hairColor], shirt = shirts[avatar.shirt];
    const equipped = slot => rewards.find(item => item.slot === slot);
    const body = equipped("body"), hands = equipped("hands"), ears = equipped("ears"), head = equipped("head");
    if (body && body.id === "cape") {
      rect(body.color, 24, 118, 128, 62);
      rect(body.color, 18, 156, 140, 27);
      rect("#f4df9c", 26, 164, 8, 8); rect("#f4df9c", 142, 164, 8, 8);
    }
    rect("#665461", 54, 184, 28, 16); rect("#665461", 94, 184, 28, 16);
    rect("#667d8c", 54, 151, 28, 38); rect("#667d8c", 94, 151, 28, 38);
    const topColor = body && body.id !== "cape" ? body.color : shirt;
    rect(topColor, 48, 113, 80, 46);
    rect(body && body.id === "jacket" ? body.color : shirt, 36, 118, 16, 40);
    rect(body && body.id === "jacket" ? body.color : shirt, 124, 118, 16, 40);
    if (body && body.id === "jacket") {
      rect("#fff2db", 84, 119, 8, 36);
      rect("#fff2db", 52, 113, 24, 8); rect("#fff2db", 100, 113, 24, 8);
      rect("#446e60", 58, 135, 14, 11); rect("#446e60", 104, 135, 14, 11);
    } else if (body && body.id === "vest") {
      rect("#fff2db", 76, 113, 24, 11); rect("#fff2db", 82, 124, 12, 31);
      rect("#b97843", 60, 132, 12, 12); rect("#b97843", 104, 132, 12, 12);
    } else if (body && body.id === "cape") {
      rect(body.color, 48, 112, 80, 8);
      rect("#f4df9c", 82, 113, 12, 12);
    }
    rect(skin, 36, 154, 16, 18); rect(skin, 124, 154, 16, 18);
    if (hands && hands.id === "gloves") {
      rect(hands.color, 32, 151, 24, 23); rect(hands.color, 120, 151, 24, 23);
      rect("#fff2db", 32, 151, 24, 5); rect("#fff2db", 120, 151, 24, 5);
    } else if (hands && hands.id === "mittens") {
      rect(hands.color, 29, 151, 27, 24); rect(hands.color, 120, 151, 27, 24);
      rect("#fff2db", 34, 157, 17, 5); rect("#fff2db", 125, 157, 17, 5);
      rect("#fff2db", 34, 167, 17, 4); rect("#fff2db", 125, 167, 17, 4);
    } else if (hands && hands.id === "bracelet") {
      rect("#a56d29", 31, 151, 26, 8); rect(hands.color, 34, 153, 20, 4);
      rect("#a56d29", 119, 151, 26, 8); rect(hands.color, 122, 153, 20, 4);
      rect("#fff3c2", 42, 159, 7, 9); rect("#fff3c2", 127, 159, 7, 9);
    }
    rect(skin, 76, 100, 24, 20);
    if (avatar.hair === 2) { rect(hair, 43, 48, 14, 67); rect(hair, 119, 48, 14, 67); }
    rect(hair, 49, 28, 78, 20); rect(hair, 42, 42, 92, 40);
    rect(skin, 48, 55, 80, 49); rect(skin, 54, 101, 68, 9);
    rect(hair, 48, 43, 80, 15);
    if (avatar.hair === 0) { rect(hair, 48, 54, 28, 12); rect(hair, 112, 54, 16, 12); }
    if (avatar.hair === 1) { rect(hair, 48, 54, 43, 10); rect(hair, 48, 62, 16, 12); }
    if (avatar.hair === 2) { rect(hair, 48, 54, 24, 12); rect(hair, 113, 54, 15, 12); }
    if (avatar.eyes === 0) { rect("#3f3438", 65, 75, 7, 9); rect("#3f3438", 104, 75, 7, 9); }
    else { rect("#3f3438", 63, 78, 12, 4); rect("#3f3438", 101, 78, 12, 4); }
    rect("#e89591", 56, 88, 10, 5); rect("#e89591", 110, 88, 10, 5);
    if (avatar.mouth === 1) {
      rect("#a15e61", 80, 92, 4, 3); rect("#a15e61", 84, 95, 8, 3); rect("#a15e61", 92, 92, 4, 3);
    } else rect("#a15e61", 83, 92, 10, 3);
    if (head) {
      if (head.id === "crown") {
        rect(head.color, 55, 25, 66, 14); rect(head.color, 55, 14, 10, 12);
        rect(head.color, 83, 10, 10, 16); rect(head.color, 111, 14, 10, 12);
        rect("#df7d7e", 84, 29, 8, 6);
      } else {
        rect(head.color, 50, 23, 76, 20); rect(head.color, 60, 14, 56, 10);
        if (head.id === "cap") {
          rect(head.color, 48, 40, 96, 7); rect("#fff2db", 82, 27, 12, 9);
        } else {
          rect("#f9e1d0", 80, 6, 16, 12); rect("#e8d9f4", 50, 36, 76, 7);
        }
      }
    }
    if (ears && ears.id === "earrings") {
      rect("#a46f29", 37, 91, 9, 6); rect("#a46f29", 130, 91, 9, 6);
      rect(ears.color, 34, 97, 14, 14); rect(ears.color, 128, 97, 14, 14);
      rect("#fff4c4", 38, 101, 6, 6); rect("#fff4c4", 132, 101, 6, 6);
    } else if (ears && ears.id === "headphones") {
      rect("#845267", 31, 52, 13, 37); rect("#845267", 132, 52, 13, 37);
      rect(ears.color, 27, 58, 18, 27); rect(ears.color, 131, 58, 18, 27);
      rect("#fff2db", 31, 64, 8, 14); rect("#fff2db", 137, 64, 8, 14);
    } else if (ears && ears.id === "earmuffs") {
      rect("#758da8", 35, 54, 7, 20); rect("#758da8", 134, 54, 7, 20);
      rect(ears.color, 25, 70, 24, 23); rect(ears.color, 127, 70, 24, 23);
      rect("#f0f7ff", 29, 74, 16, 15); rect("#f0f7ff", 131, 74, 16, 15);
      rect(ears.color, 33, 78, 8, 7); rect(ears.color, 135, 78, 8, 7);
    }
  }

  function paintAvatars() {
    const avatar = state ? state.avatar : draft.avatar;
    const rewards = state ? state.rewards : [];
    document.querySelectorAll(".avatar-canvas").forEach(canvas => {
      const preview = state && state.rewardOptions.find(item => item.id === canvas.dataset.rewardPreview);
      drawAvatar(canvas, avatar, preview ? [...rewards, preview] : rewards);
    });
  }

  function palette(label, key, values, names) {
    return `<div class="setting-row"><span class="setting-label">${label}</span><div class="choice-set">${values.map((value, i) =>
      `<button type="button" class="swatch ${draft.avatar[key] === i ? "selected" : ""}" data-action="avatar" data-key="${key}" data-value="${i}" style="--swatch:${value}" aria-label="${names[i]}" aria-pressed="${draft.avatar[key] === i}"></button>`
    ).join("")}</div></div>`;
  }

  function textChoice(label, key, values) {
    return `<div class="setting-row"><span class="setting-label">${label}</span><div class="choice-set">${values.map((value, i) =>
      `<button type="button" class="mini-choice ${draft.avatar[key] === i ? "selected" : ""}" data-action="avatar" data-key="${key}" data-value="${i}" aria-pressed="${draft.avatar[key] === i}">${value}</button>`
    ).join("")}</div></div>`;
  }

  function setupView() {
    const isMiya = draft.avatar.preset === "miya";
    return `<section class="intro">
      <div class="intro-copy"><div class="eyebrow"><span>✦</span> YOUR ADVENTURE STARTS HERE</div>
        <h1>準備好出發了嗎<span class="accent">？</span></h1>
        <p>打造專屬角色，帶著好奇心出發！<br>認識新單字，收集屬於你的冒險回憶。</p>
        <div class="intro-stats"><span><b>03</b> 冒險大關</span><i></i><span><b>30</b> 趣味挑戰</span><i></i><span><b>✦</b> 驚喜獎勵</span></div>
      </div>
      <div class="intro-decoration" aria-hidden="true"><span>☁</span><span>✦</span><span>✿</span><div class="tiny-hill"></div></div>
    </section>
    <section class="setup-grid">
      <div class="card character-card">
        <div class="card-heading"><div><div class="section-kicker">STEP 01 <span>✦</span> YOUR CHARACTER</div><h2>打造你的探險家</h2><p>每個冒險故事，都從你開始。</p></div><span class="heading-icon">✿</span></div>
        <div class="character-presets" role="group" aria-label="選擇角色">
          <button type="button" class="preset-choice ${!isMiya ? "selected" : ""}" data-action="character-preset" data-value="custom" aria-pressed="${!isMiya}">
            <span class="preset-icon custom-icon">✦</span><span><strong>自訂角色</strong><small>打造專屬像素探險家</small></span><span class="preset-check">✓</span>
          </button>
          <button type="button" class="preset-choice ${isMiya ? "selected" : ""}" data-action="character-preset" data-value="miya" aria-pressed="${isMiya}">
            <span class="preset-image"><img src="assets/miya.png" alt=""></span><span><strong>Miya</strong><small>櫻花浴衣像素少女</small></span><span class="preset-check">✓</span>
          </button>
        </div>
        <div class="customizer">
          <div class="preview-column"><div class="avatar-stage"><span class="stage-star one">✦</span><span class="stage-star two">✧</span>${avatarCanvas()}<span class="avatar-shadow"></span></div><span class="preview-label">YOUR LITTLE EXPLORER</span></div>
          <div class="settings">
            <label class="name-label" for="player-name">${isMiya ? "探險家名字" : "你的名字"} <span>NAME</span></label>
            <input id="player-name" maxlength="16" placeholder="${isMiya ? "Miya" : "幫探險家取個名字"}" value="${escapeHtml(draft.name)}" autocomplete="off">
            ${isMiya ? `<div class="miya-note"><span>🌸</span><div><strong>這是 Miya！</strong><p>她會和你的探險一起前進，過關後也能獲得並穿戴裝飾品。</p></div></div>` : `
            <div class="setting-row"><span class="setting-label">角色預設</span><div class="choice-set">
              <button type="button" class="mini-choice ${draft.avatar.gender === "boy" ? "selected" : ""}" data-action="gender" data-value="boy" aria-pressed="${draft.avatar.gender === "boy"}">男</button>
              <button type="button" class="mini-choice ${draft.avatar.gender === "girl" ? "selected" : ""}" data-action="gender" data-value="girl" aria-pressed="${draft.avatar.gender === "girl"}">女</button></div></div>
            ${palette("膚色", "skin", skins, ["膚色一","膚色二","膚色三","膚色四"])}
            ${textChoice("髮型", "hair", ["短髮", "側分", "長髮"])}
            ${palette("髮色", "hairColor", hairColors, ["深棕","棕色","淺棕","紫棕"])}
            ${textChoice("眼睛", "eyes", ["圓眼", "笑眼"])}
            ${textChoice("嘴巴", "mouth", ["微笑", "開心"])}
            ${palette("衣服", "shirt", shirts, ["薄荷綠","珊瑚橘","薰衣草紫","奶油黃"])}`}
          </div>
        </div>
        <div class="setup-bottom"><span>✧ 隨心搭配，做最特別的自己</span>${button('準備好了，出發！ <span>→</span>', "start")}</div>
      </div>
      <aside class="side-column">
        <div class="card adventure-card"><div class="section-kicker">THE JOURNEY</div><h3>你的冒險地圖 <span>✦</span></h3>
          <div class="map-list"><div><span class="map-number mint">01</span><p><strong>暖身出發</strong><small>從熟悉的單字開始</small></p><span>🌱</span></div>
          <div><span class="map-number peach">02</span><p><strong>探索世界</strong><small>發現更多新鮮事物</small></p><span>🌼</span></div>
          <div><span class="map-number lavender">03</span><p><strong>勇敢挑戰</strong><small>迎接更厲害的自己</small></p><span>⭐</span></div></div>
        </div>
        <div class="tip-card"><div class="tip-icon">✦</div><div><strong>冒險小提示</strong><p>每過一大關就能挑選一件裝飾品，帶著它們一起前進吧！</p></div></div>
      </aside>
    </section>`;
  }

  function shell(content, kicker, title, subtitle) {
    return `<section class="game-intro"><div><div class="eyebrow"><span>✦</span> ${kicker}</div><h1>${title}</h1><p>${subtitle}</p></div><div class="player-chip">${avatarCanvas("tiny")}<div><small>小小探險家</small><strong>${escapeHtml(state.name)}</strong></div></div></section>${content}`;
  }

  function playingView() {
    const question = state.deck[state.level][state.question];
    const word = wordFor(question.answer);
    const feedback = state.feedback;
    const progress = (state.question / 10) * 100;
    const options = question.options.map((option, i) => {
      let cls = "answer-option";
      if (feedback && feedback.selected === option) cls += feedback.correct ? " correct" : " incorrect";
      return `<button type="button" class="${cls}" data-action="answer" data-value="${escapeHtml(option)}" ${feedback ? "disabled" : ""}><span class="option-letter">${String.fromCharCode(65 + i)}</span><strong>${escapeHtml(option)}</strong><span class="option-arrow">↗</span></button>`;
    }).join("");
    const example = feedback
      ? `<p class="example-sentence" lang="en" aria-live="polite"><span>例句：</span>${escapeHtml(wordFor(feedback.selected)[4])}</p>`
      : "";
    const notice = feedback ? (feedback.correct
      ? `<div class="feedback correct-feedback"><span>✦</span><div><strong>答對了，做得好！</strong><p>${escapeHtml(word[0])} 是「${escapeHtml(word[1])}」 <button type="button" class="inline-sound" data-action="speak" data-value="${escapeHtml(word[0])}" aria-label="播放 ${escapeHtml(word[0])} 的發音">🔊</button></p></div>${button("下一題 →", "next", "button primary small-button")}</div>`
      : `<div class="feedback wrong-feedback"><span>✳</span><div><strong>再試一次，你可以的！</strong><p>這一大關還有 ${3 - state.mistakes} 次機會</p></div>${button("再想一想 →", "retry", "button secondary small-button")}</div>`) : "";
    return shell(`<div class="play-layout"><section class="card quiz-card">
      <div class="quiz-top"><div><div class="section-kicker">LEVEL 0${state.level + 1} <span>✦</span> QUESTION ${String(state.question + 1).padStart(2, "0")}</div><h2>這個英文怎麼說？</h2></div><div class="hearts" aria-label="剩餘 ${3 - state.mistakes} 次機會">${[0,1,2].map(i => `<span class="${i < 3 - state.mistakes ? "" : "lost"}">♥</span>`).join("")}</div></div>
      <div class="progress-label"><span>關卡進度</span><b>${state.question + 1} <small>/ 10</small></b></div><div class="progress-track"><div style="width:${progress}%"></div></div>
      <div class="picture-box"><span class="picture-sparkle left">✧</span><span class="picture-sparkle right">✦</span><div class="picture-emoji" role="img" aria-label="單字圖片">${word[2]}</div><span class="picture-caption">LOOK &amp; CHOOSE</span></div>
      ${word[3] ? `<p class="clue"><span>✦ 小提示</span> <span class="clue-text" lang="en">${escapeHtml(word[3])}</span> <button type="button" class="inline-sound clue-sound" data-action="speak" data-value="${escapeHtml(word[3])}" aria-label="朗讀英文小提示">🔊</button></p>` : `<p class="clue muted">仔細看看圖片，選出正確的英文單字</p>`}
      <div class="answers">${options}</div>${notice}${example}
    </section><aside class="side-column"><div class="card companion-card"><div class="section-kicker">YOUR COMPANION</div><div class="companion-stage">${avatarCanvas()}</div><strong>${escapeHtml(state.name)}，繼續加油！</strong><p>每一步都是一次新的發現。</p><div class="reward-mini"><span>已收集的獎勵</span><b>${state.rewards.length} / 3</b></div><div class="reward-icons">${state.rewards.length ? state.rewards.map(item => `<span title="${escapeHtml(item.name)}">${item.icon}</span>`).join("") : "<small>通過大關後解鎖 ✦</small>"}</div></div><div class="tip-card"><div class="tip-icon">♥</div><div><strong>記得深呼吸</strong><p>每個大關都有三次機會，慢慢想，勇敢選！</p></div></div></aside></div>`,
      `THE ADVENTURE · 0${state.level + 1} / 03`, ["暖身出發","探索世界","勇敢挑戰"][state.level], "看圖認識單字，一起朝下一個目標前進。");
  }

  function rewardView() {
    const miya = state.avatar.preset === "miya";
    return shell(`<section class="card result-card ${miya ? "miya-reward-view" : ""}"><div class="celebration">✦ <span>${miya ? "🌸" : "🎁"}</span> ✦</div><div class="section-kicker">LEVEL 0${state.level + 1} COMPLETE</div><h2>${miya ? "Miya 的櫻花浴衣獎勵" : "太棒了，完成大關！"}</h2><p>${miya ? "挑選一件為 Miya 精心搭配的和風配件，繼續祭典冒險！" : "選一件喜歡的裝飾品，讓它陪你繼續冒險。"}</p><div class="reward-grid">${state.rewardOptions.map(item =>
      `<button type="button" class="reward-option" data-action="claim" data-value="${item.id}"><span class="reward-art">${avatarCanvas("reward-preview", item.id)}</span><strong>${escapeHtml(item.name)}</strong><small>選擇這個 <span>↗</span></small></button>`).join("")}</div><div class="result-note">✧ 預覽已包含${miya ? " Miya 專屬配件" : "你的獎勵"}；每次只能選擇一件，想好了再選喔！</div></section>`,
      miya ? "MIYA'S SAKURA COLLECTION" : "A LITTLE REWARD FOR YOU",
      miya ? "為 Miya 挑選祭典配件" : "送給努力的你",
      miya ? "櫻花、緋色與和風小物，陪 Miya 一起闖關。" : "每一次努力，都值得一份小小的驚喜。");
  }

  function failedView() {
    return shell(`<section class="card result-card"><div class="celebration">✧ <span>🌱</span> ✧</div><div class="section-kicker">KEEP GOING, EXPLORER</div><h2>這次先休息一下</h2><p>這個大關的三次機會用完了。沒關係，每一次練習都是進步！</p><div class="result-actions">${button("看看錯題", "review", "button secondary")}${button("重新開始 →", "reset")}</div><div class="result-note">重新開始會清除角色、進度與獎勵。</div></section>`,
      "EVERY STEP COUNTS", "冒險不怕重來", "勇敢嘗試的你，已經很棒了。");
  }

  function completeView() {
    return shell(`<section class="card result-card complete-card"><div class="section-kicker">ADVENTURE COMPLETE <span>✦</span></div><h2>恭喜你，完成冒險！</h2><p>30 個挑戰，3 件珍藏，還有好多進步的自己。</p><div class="certificate-preview"><span class="certificate-sparkle">✦</span>${avatarCanvas()}<div><small>WORD ADVENTURE</small><h3>${escapeHtml(state.name)}</h3><p>你是最棒的單字探險家！</p><div class="certificate-rewards">${state.rewards.map(item => `<span title="${escapeHtml(item.name)}">${item.icon}</span>`).join("")}</div></div><span class="certificate-sparkle">✧</span></div><div class="result-actions">${button("下載破關紀念圖 ↓", "download")}${button("複習錯題", "review", "button secondary")}${button("重新挑戰", "reset", "button text-button")}</div><div class="result-note">重新挑戰將清除這次的角色與獎勵。</div></section>`,
      "YOU DID IT!", "閃閃發光的旅程", "謝謝你一路勇敢探索，這份回憶屬於你。");
  }

  function reviewView() {
    const items = state.wrongWords.map(english => {
      const word = wordFor(english);
      return `<div class="review-item"><span class="review-emoji">${word[2]}</span><div><strong>${escapeHtml(word[0])}</strong><small>${escapeHtml(word[1])}</small></div><button type="button" class="sound-button" data-action="speak" data-value="${escapeHtml(word[0])}" aria-label="播放 ${escapeHtml(word[0])} 的發音">🔊</button></div>`;
    }).join("");
    return shell(`<section class="card review-card"><div class="card-heading"><div><div class="section-kicker">WORDS TO REMEMBER</div><h2>一起複習這些單字</h2><p>每個單字都值得再認識一次。</p></div><span class="heading-icon">✿</span></div><div class="review-list">${items || `<div class="empty-review">✦<p>太厲害了，這次沒有答錯的單字！</p></div>`}</div><div class="review-bottom">${button("← 返回", "back", "button secondary")}${reviewFrom === "failed" ? button("重新開始 →", "reset") : button("下載紀念圖 ↓", "download")}</div></section>`,
      "A LITTLE PRACTICE", "把學過的帶走", "再看一眼，讓新單字成為你的好朋友。");
  }

  function render() {
    if (reviewFrom) app.innerHTML = reviewView();
    else if (!state) app.innerHTML = setupView();
    else if (state.screen === "playing") app.innerHTML = playingView();
    else if (state.screen === "reward") app.innerHTML = rewardView();
    else if (state.screen === "failed") app.innerHTML = failedView();
    else if (state.screen === "complete") app.innerHTML = completeView();
    paintAvatars();
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      notify("此瀏覽器不支援語音播放。");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.85;
    utterance.onerror = () => notify("無法播放發音，請檢查瀏覽器的語音設定。");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function setMusicEnabled(enabled) {
    musicEnabled = enabled;
    musicButton.textContent = enabled ? "♫ 音樂播放中" : "♫ 開啟音樂";
    musicButton.setAttribute("aria-pressed", String(enabled));
    musicButton.setAttribute("aria-label", enabled ? "關閉背景音樂" : "播放背景音樂");
  }

  function playMusicNote(frequency, startAt, duration, volume) {
    const oscillator = musicContext.createOscillator();
    const noteGain = musicContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    noteGain.gain.setValueAtTime(0.0001, startAt);
    noteGain.gain.exponentialRampToValueAtTime(volume, startAt + 0.04);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(noteGain);
    noteGain.connect(musicGain);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  function playMusicStep() {
    const note = musicNotes[musicStep % musicNotes.length];
    const startAt = musicContext.currentTime;
    playMusicNote(note, startAt, 0.42, 0.55);
    if (musicStep % 4 === 0) playMusicNote(note / 2, startAt, 1.5, 0.2);
    musicStep++;
  }

  async function toggleMusic() {
    if (musicStarting) return;
    if (musicEnabled) {
      clearInterval(musicTimer);
      musicTimer = null;
      musicGain.gain.setTargetAtTime(0, musicContext.currentTime, 0.08);
      setMusicEnabled(false);
      return;
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      notify("此瀏覽器不支援背景音樂播放。");
      return;
    }

    musicStarting = true;
    musicButton.disabled = true;
    try {
      if (!musicContext) {
        musicContext = new AudioContextConstructor();
        musicGain = musicContext.createGain();
        musicGain.gain.value = 0;
        musicGain.connect(musicContext.destination);
      }
      await musicContext.resume();
      musicGain.gain.setTargetAtTime(0.12, musicContext.currentTime, 0.08);
      musicStep = 0;
      setMusicEnabled(true);
      playMusicStep();
      musicTimer = setInterval(playMusicStep, 480);
    } catch (error) {
      console.error("無法播放背景音樂", error);
      notify("背景音樂無法播放，請檢查瀏覽器的音訊設定。");
    } finally {
      musicStarting = false;
      musicButton.disabled = false;
    }
  }

  function downloadCertificate() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200; canvas.height = 800;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff8ed"; ctx.fillRect(0, 0, 1200, 800);
    ctx.fillStyle = "#e6f0e5"; ctx.fillRect(28, 28, 1144, 744);
    ctx.fillStyle = "#fffdf8"; ctx.fillRect(42, 42, 1116, 716);
    ctx.strokeStyle = "#e6c691"; ctx.lineWidth = 3; ctx.strokeRect(65, 65, 1070, 670);
    ctx.textAlign = "center"; ctx.fillStyle = "#719f8f"; ctx.font = "bold 28px sans-serif";
    ctx.fillText("✦  WORD ADVENTURE  ✦", 600, 125);
    ctx.fillStyle = "#574b4a"; ctx.font = "bold 48px sans-serif";
    ctx.fillText("單 字 探 險 完 成！", 600, 195);
    const avatar = document.createElement("canvas"); avatar.width = 176; avatar.height = 208;
    drawAvatar(avatar, state.avatar, state.rewards);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(avatar, 424, 210, 352, 416);
    ctx.fillStyle = "#cf8b71"; ctx.font = "bold 44px sans-serif";
    ctx.fillText(state.name, 600, 665, 700);
    ctx.fillStyle = "#8b8178"; ctx.font = "24px sans-serif";
    ctx.fillText("勇敢探索的你，是最棒的單字探險家！", 600, 710, 900);
    const link = document.createElement("a");
    link.download = "word-adventure-certificate.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  app.addEventListener("input", event => {
    if (event.target.id === "player-name") draft.name = event.target.value;
  });

  app.addEventListener("click", event => {
    const target = event.target.closest("[data-action]");
    if (!target) return;
    const action = target.dataset.action, value = target.dataset.value;
    if (action === "character-preset") {
      draft.avatar.preset = value;
      if (value === "miya" && !draft.name.trim()) draft.name = "Miya";
    } else if (action === "avatar") draft.avatar[target.dataset.key] = Number(value);
    else if (action === "gender") {
      draft.avatar.gender = value;
      draft.avatar.hair = value === "girl" ? 2 : 0;
    } else if (action === "start") {
      const name = draft.name.trim();
      if (!name) { notify("請先幫探險家取個名字！"); document.getElementById("player-name").focus(); return; }
      state = { name, avatar: { ...draft.avatar }, screen: "playing", deck: Game.makeDeck(bank), level: 0, question: 0, mistakes: 0, wrongWords: [], rewards: [], rewardOptions: [], feedback: null, spokenSentences: [] };
    } else if (action === "answer") {
      Game.answer(state, value);
      if (state.feedback && state.feedback.selected === value) {
        const sentence = wordFor(value)[4];
        speak(Game.recordSpokenSentence(state.spokenSentences, sentence) ? `${value}. ${sentence}` : value);
      }
    } else if (action === "retry") {
      state.feedback = null;
    } else if (action === "next") {
      Game.advance(state);
    } else if (action === "claim") {
      Game.claim(state, value);
    } else if (action === "review") {
      reviewFrom = state.screen;
    } else if (action === "back") {
      reviewFrom = null;
    } else if (action === "reset") {
      if (!window.confirm("確定重新開始？目前的角色、進度和獎勵都會清除。")) return;
      state = null; reviewFrom = null; draft = { name: "", avatar: defaultAvatar() };
    } else if (action === "speak") {
      speak(value); return;
    } else if (action === "download") {
      downloadCertificate(); return;
    }
    save();
    render();
  });

  musicButton.addEventListener("click", toggleMusic);
  load();
  render();
})();
