"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Game = require("./game.js");
global.window = {};
require("./words.js");
const bank = global.window.WORD_BANK;

function freshState() {
  return {
    screen: "playing", deck: Game.makeDeck(bank), level: 0, question: 0,
    mistakes: 0, wrongWords: [], rewards: [], rewardOptions: [], feedback: null,
    avatar: { preset: "custom" }, spokenSentences: []
  };
}

test("each difficulty produces ten unique questions with three distinct options", () => {
  const deck = Game.makeDeck(bank);
  const allAnswers = deck.flat().map(question => question.answer);
  assert.equal(new Set(allAnswers).size, 30);
  for (const level of deck) {
    assert.equal(level.length, 10);
    for (const question of level) {
      assert.equal(new Set(question.options).size, 3);
      assert.ok(question.options.includes(question.answer));
    }
  }
});

test("optional clues use English and do not reveal their answer", () => {
  const clues = bank.flat().filter(word => word[3]);
  assert.ok(clues.length > 0);
  for (const [answer, , , clue] of clues) {
    assert.match(clue, /^[A-Za-z0-9 ,.'!?-]+$/);
    assert.doesNotMatch(clue, new RegExp(`\\b${answer}\\b`, "i"), answer);
  }
});

test("every word has a simple English example sentence", () => {
  const sentences = new Set();
  for (const [english, , , , sentence] of bank.flat()) {
    assert.ok(sentence, `missing example sentence for ${english}`);
    assert.match(sentence, /^[A-Za-z ,.'!?-]+[.!?]$/, english);
    assert.ok(sentence.toLowerCase().includes(english), `example sentence does not use ${english}`);
    assert.ok(!sentences.has(sentence.toLowerCase()), `duplicate example sentence: ${sentence}`);
    sentences.add(sentence.toLowerCase());
  }
});

test("spoken examples are normalized and only recorded once per run", () => {
  const state = freshState();
  assert.equal(Game.recordSpokenSentence(state.spokenSentences, "The cat is kind."), true);
  assert.equal(Game.recordSpokenSentence(state.spokenSentences, "  THE CAT IS KIND. "), false);
  assert.deepEqual(state.spokenSentences, ["the cat is kind."]);
});

test("legacy saves receive an empty spoken-sentence history", () => {
  const state = { screen: "playing" };
  Game.prepareSpokenSentences(state);
  assert.deepEqual(state.spokenSentences, []);
});

test("wrong attempts are shared across questions; the third causes failure", () => {
  const state = freshState();
  const question = () => state.deck[state.level][state.question];
  const wrong = () => question().options.find(option => option !== question().answer);
  Game.answer(state, wrong());
  assert.equal(state.mistakes, 1);
  Game.answer(state, wrong());
  assert.equal(state.mistakes, 1, "an unanswered feedback message cannot consume attempts");
  state.feedback = null;
  Game.answer(state, question().answer);
  Game.advance(state);
  assert.equal(state.question, 1);
  Game.answer(state, wrong());
  state.feedback = null;
  Game.answer(state, wrong());
  assert.equal(state.screen, "failed");
  assert.equal(state.mistakes, 3);
  assert.equal(state.wrongWords.length, 2);
});

test("three complete levels yield three rewards in different slots", () => {
  for (let run = 0; run < 50; run++) {
    const state = freshState();
    for (let level = 0; level < 3; level++) {
      for (let question = 0; question < 10; question++) {
        Game.answer(state, state.deck[level][question].answer);
        Game.advance(state);
      }
      assert.equal(state.screen, "reward");
      assert.equal(state.rewardOptions.length, 3);
      assert.ok(state.rewardOptions.every(item => !state.rewards.some(reward => reward.slot === item.slot)));
      Game.claim(state, state.rewardOptions[0].id);
      if (level < 2) {
        assert.equal(state.screen, "playing");
        assert.equal(state.mistakes, 0);
      }
    }
    assert.equal(state.screen, "complete");
    assert.equal(new Set(state.rewards.map(item => item.slot)).size, 3);
  }
});

test("Miya receives yukata-themed rewards and keeps one reward per accessory slot", () => {
  const state = freshState();
  state.avatar = { preset: "miya" };
  for (let level = 0; level < 3; level++) {
    for (let question = 0; question < 10; question++) {
      Game.answer(state, state.deck[state.level][state.question].answer);
      Game.advance(state);
    }
    assert.equal(state.screen, "reward");
    assert.equal(state.rewardOptions.length, 3);
    assert.ok(state.rewardOptions.every(item => Game.MIYA_REWARDS.some(reward => reward.id === item.id)));
    assert.ok(state.rewardOptions.every(item => !state.rewards.some(reward => reward.slot === item.slot)));
    if (level < 2) {
      assert.equal(new Set(state.rewardOptions.map(item => item.slot)).size, 3);
    }
    Game.claim(state, state.rewardOptions[0].id);
  }
  assert.equal(state.screen, "complete");
  assert.equal(state.rewards.length, 3);
  assert.equal(new Set(state.rewards.map(item => item.slot)).size, 3);
  assert.ok(state.rewards.every(item => item.id.startsWith("miya_")));
});
