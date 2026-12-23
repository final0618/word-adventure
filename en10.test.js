"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("./zhuyin/index.html", "utf8");

function readWords() {
  const start = html.indexOf("const words=`");
  const end = html.indexOf("`.split('\\n')", start);
  assert.ok(start >= 0 && end > start, "EN word bank not found");
  return html.slice(start + "const words=`".length, end).trim().split("\n").filter(Boolean).map((row, id) => {
    const parts = row.split("|");
    assert.equal(parts.length, 4, `word row ${id} must contain four fields`);
    return { id, w: parts[0], z: parts[1], p: parts[2], s: parts[3] };
  });
}

test("English adventure contains 10 courses of 10 unique words", () => {
  const words = readWords();
  assert.equal(words.length, 100);
  assert.equal(new Set(words.map(word => word.w)).size, 100);
  for (let level = 0; level < 10; level++) {
    const group = words.slice(level * 10, level * 10 + 10);
    assert.equal(group.length, 10);
    assert.equal(new Set(group.map(word => word.w)).size, 10);
  }
});

test("every English word has Chinese text, picture, and example sentence", () => {
  for (const word of readWords()) {
    assert.ok(word.w, `missing English word at id ${word.id}`);
    assert.ok(word.z, `missing Chinese text for ${word.w}`);
    assert.ok(word.p, `missing picture for ${word.w}`);
    assert.ok(word.s, `missing sentence for ${word.w}`);
  }
});

test("English progress logic accepts level indexes from 0 to 9", () => {
  assert.match(html, /nextUnit=\[0,1,2,3,4,5,6,7,8,9\]/);
  assert.match(html, /unit<10/);
  assert.match(html, /q\.unit<10/);
  assert.match(html, /places=\['家庭與問候'.*'交通與世界'\]/);
});

test("all 10 map icons and scenes are unique", () => {
  const iconsMatch = html.match(/const levelIcons=\[(.*?)\]/);
  assert.ok(iconsMatch, "map icon list not found");
  const icons = [...iconsMatch[1].matchAll(/'([^']*)'/g)].map(match => match[1]);
  assert.equal(icons.length, 10);
  assert.equal(new Set(icons).size, 10);
  assert.match(html, /const sky=\[[^\]]+\]\[i\]/);
  const illustrationsMatch = html.match(/const illustrations=\[([\s\S]*?)\n \]/);
  assert.ok(illustrationsMatch, "map scene list not found");
  const scenes = illustrationsMatch[1].split(/,\s*(?=(?:lawn|'<|<))/).filter(Boolean);
  assert.equal(scenes.length, 10);
});
