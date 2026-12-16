const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/grade.js');

test('angleOf treats up as 90 degrees (screen y points down)', () => {
  assert.equal(G.angleOf(100, 0), 0);
  assert.equal(G.angleOf(0, -100), 90);
  assert.equal(G.angleOf(-100, 0), 180);
  assert.equal(G.angleOf(0, 100), 270);
  assert.equal(G.angleOf(100, -100), 45);
});

test('angleError wraps around 360', () => {
  assert.equal(G.angleError(350, 10), 20);
  assert.equal(G.angleError(45, 45), 0);
  assert.equal(G.angleError(0, 180), 180);
});

test('speedOf buckets velocity', () => {
  assert.equal(G.speedOf(100), 'low');
  assert.equal(G.speedOf(800), 'medium');
  assert.equal(G.speedOf(3000), 'high');
});

test('45 degrees at medium velocity passes', () => {
  // ~200 px up and to the right in 250 ms = ~800 px/s
  const r = G.gradeMove({ dx: 141, dy: -141, ms: 250 }, { angle: 45, speed: 'medium' });
  assert.equal(r.pass, true);
  assert.equal(r.angle, 45);
  assert.equal(r.speed, 'medium');
});

test('right direction, wrong energy fails', () => {
  const r = G.gradeMove({ dx: 141, dy: -141, ms: 2000 }, { angle: 45, speed: 'medium' });
  assert.equal(r.pass, false);
  assert.equal(r.speed, 'low');
  assert.match(r.message, /wrong energy/);
});

test('wrong direction fails with the error in degrees', () => {
  const r = G.gradeMove({ dx: -141, dy: 141, ms: 250 }, { angle: 45, speed: 'medium' });
  assert.equal(r.pass, false);
  assert.equal(r.angleError, 180);
});

test('a twitch is not a move', () => {
  const r = G.gradeMove({ dx: 10, dy: -10, ms: 50 }, { angle: 45, speed: 'medium' });
  assert.equal(r.pass, false);
  assert.match(r.message, /twitch/);
});

test('describeMove reads like the README', () => {
  assert.equal(
    G.describeMove({ angle: 45, speed: 'medium' }),
    'Move 45 degrees (up and to the right) at medium velocity.'
  );
});

test('pressing E with conviction', () => {
  assert.equal(G.gradeKeyPress('E', 150, 'e').pass, true);
  assert.equal(G.gradeKeyPress('e', 20, 'e').pass, false);
  assert.match(G.gradeKeyPress('e', 900, 'e').message, /hug/);
  assert.match(G.gradeKeyPress('r', 150, 'e').message, /also a key/);
});

test('clicks', () => {
  assert.equal(G.gradeClicks(1, 1).pass, true);
  assert.equal(G.gradeClicks(2, 2).pass, true);
  assert.equal(G.gradeClicks(1, 2).pass, false);
  assert.equal(G.gradeClicks(3, 1).pass, false);
  assert.equal(G.gradeClicks(1, 'right', 'right').pass, true);
  assert.equal(G.gradeClicks(1, 'right', 'left').pass, false);
  assert.equal(G.gradeClicks(1, 1, 'right').pass, false);
});

test('scrolling', () => {
  assert.equal(G.gradeScroll(50, 'down').pass, false);
  assert.equal(G.gradeScroll(300, 'down').pass, true);
  assert.equal(G.gradeScroll(-300, 'down').pass, false);
});

test('typing hello', () => {
  assert.equal(G.gradeTyping('hello', 'hello').pass, true);
  assert.equal(G.gradeTyping('hel', 'hello').partial, true);
  assert.equal(G.gradeTyping('help', 'hello').pass, false);
});
