// Manual Agent training simulator. Plain script, no build step.
(function () {
  'use strict';

  var G = window.Grade;
  var MOVE_TRIGGER = 180; // pixels of travel before we grade a move
  var CLICK_WINDOW = 350; // ms to wait for a second click

  var $ = function (id) { return document.getElementById(id); };
  var arena = $('arena');
  var instruction = $('instruction');
  var hint = $('hint');
  var feedback = $('feedback');
  var scoreEl = $('score');
  var countEl = $('drill-count');

  var score = 0;
  var drillNumber = 0;
  var current = null;
  var cleanup = [];

  // The guided course, in README order. After this, endless random moves.
  var COURSE = [
    { type: 'move', angle: 45, speed: 'medium' },
    { type: 'click', wanted: 1 },
    { type: 'click', wanted: 2 },
    { type: 'click', wanted: 'right' },
    { type: 'scroll', wanted: 'down' },
    { type: 'key', key: 'e' },
    { type: 'type', text: 'hello' }
  ];

  function randomMove() {
    var angles = Object.keys(G.DIRECTIONS).map(Number);
    var speeds = Object.keys(G.SPEEDS);
    return {
      type: 'move',
      angle: angles[Math.floor(Math.random() * angles.length)],
      speed: speeds[Math.floor(Math.random() * speeds.length)]
    };
  }

  function on(target, event, fn, opts) {
    target.addEventListener(event, fn, opts);
    cleanup.push(function () { target.removeEventListener(event, fn, opts); });
  }

  function reset() {
    cleanup.forEach(function (fn) { fn(); });
    cleanup = [];
    arena.innerHTML = '';
    feedback.textContent = '';
    feedback.className = 'feedback';
  }

  function report(result) {
    feedback.textContent = result.message;
    feedback.className = 'feedback ' + (result.pass ? 'pass' : result.partial ? '' : 'fail');
    if (result.pass && !current.passed) {
      current.passed = true;
      score += 1;
      scoreEl.textContent = 'Score: ' + score;
    }
  }

  function start(drill) {
    reset();
    current = Object.assign({}, drill, { passed: false });
    countEl.textContent = drillNumber < COURSE.length
      ? 'Drill ' + (drillNumber + 1) + ' of ' + COURSE.length
      : 'Endless mode, drill ' + (drillNumber + 1);
    ({ move: moveDrill, click: clickDrill, scroll: scrollDrill, key: keyDrill, type: typeDrill })[drill.type](current);
  }

  function nextDrill() {
    drillNumber += 1;
    start(drillNumber < COURSE.length ? COURSE[drillNumber] : randomMove());
  }

  // Drills

  function moveDrill(d) {
    instruction.textContent = G.describeMove(d);
    hint.textContent = 'Press the blue dot, then move. ' +
      'Medium velocity is ' + G.SPEEDS.medium.vibe + '.';
    var dot = document.createElement('button');
    dot.className = 'start-dot';
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Start dot');
    arena.appendChild(dot);

    var origin = null;
    var startedAt = null;

    on(dot, 'pointerdown', function (e) {
      e.preventDefault();
      origin = { x: e.clientX, y: e.clientY };
      startedAt = null;
      arena.querySelectorAll('.trail').forEach(function (t) { t.remove(); });
      feedback.textContent = 'Go.';
      feedback.className = 'feedback';
    });

    on(window, 'pointermove', function (e) {
      if (!origin) return;
      var dx = e.clientX - origin.x;
      var dy = e.clientY - origin.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (startedAt === null && dist > 5) startedAt = performance.now();
      drawTrail(e);
      if (dist >= MOVE_TRIGGER) {
        var ms = performance.now() - (startedAt || performance.now());
        report(G.gradeMove({ dx: dx, dy: dy, ms: ms }, d));
        origin = null;
      }
    });
  }

  function drawTrail(e) {
    var box = arena.getBoundingClientRect();
    var t = document.createElement('div');
    t.className = 'trail';
    t.style.left = (e.clientX - box.left) + 'px';
    t.style.top = (e.clientY - box.top) + 'px';
    arena.appendChild(t);
  }

  function clickDrill(d) {
    var words = { 1: 'Click the button once.', 2: 'Double-click the button.', right: 'Right-click the button.' };
    var hints = {
      1: 'Short and decisive.',
      2: 'One opinion, said twice. Not click... pause... click.',
      right: 'The other button. On a trackpad, tap with two fingers.'
    };
    instruction.textContent = words[d.wanted];
    hint.textContent = hints[d.wanted];
    var btn = document.createElement('button');
    btn.className = 'target';
    btn.type = 'button';
    btn.textContent = 'Button';
    arena.appendChild(btn);

    var count = 0;
    var timer = null;

    on(btn, 'click', function () {
      if (d.wanted === 'right') {
        report(G.gradeClicks(1, d.wanted, 'left'));
        return;
      }
      count += 1;
      clearTimeout(timer);
      timer = setTimeout(function () {
        report(G.gradeClicks(count, d.wanted, 'left'));
        count = 0;
      }, CLICK_WINDOW);
    });
    cleanup.push(function () { clearTimeout(timer); });

    on(btn, 'contextmenu', function (e) {
      e.preventDefault();
      report(G.gradeClicks(1, d.wanted, 'right'));
    });
  }

  function scrollDrill(d) {
    instruction.textContent = 'Scroll ' + d.wanted + ' in the box.';
    hint.textContent = 'Wheel toward you. On a trackpad, two fingers up. Nobody knows why.';
    var box = document.createElement('div');
    box.className = 'scroller';
    var lines = [
      'This is a very long page.',
      'It keeps going.',
      'Still going.',
      'You are scrolling. The content is moving. This is normal.',
      'Almost there.',
      'There is nothing at the bottom. There never is.'
    ];
    lines.forEach(function (text) {
      var p = document.createElement('p');
      p.textContent = text;
      box.appendChild(p);
    });
    arena.appendChild(box);
    var startTop = 0;
    var done = false;
    on(box, 'scroll', function () {
      if (done) return;
      var result = G.gradeScroll(box.scrollTop - startTop, d.wanted);
      if (result.pass) done = true;
      report(result);
    });
  }

  function keyDrill(d) {
    instruction.textContent = 'Press the letter ' + d.key.toUpperCase() + ' with conviction.';
    hint.textContent = 'Not a tap. Not a hug. A press.';
    var big = document.createElement('div');
    big.className = 'big-letter';
    big.textContent = d.key.toUpperCase();
    arena.appendChild(big);
    arena.focus();
    var downAt = null;
    var downKey = null;
    on(window, 'keydown', function (e) {
      if (e.repeat || e.key.length !== 1) return;
      downAt = performance.now();
      downKey = e.key;
    });
    on(window, 'keyup', function (e) {
      if (downAt === null || e.key.toLowerCase() !== String(downKey).toLowerCase()) return;
      report(G.gradeKeyPress(downKey, performance.now() - downAt, d.key));
      downAt = null;
    });
  }

  function typeDrill(d) {
    instruction.textContent = 'Type "' + d.text + '".';
    hint.textContent = 'An entire word. You are ready.';
    var input = document.createElement('input');
    input.className = 'type-box';
    input.setAttribute('aria-label', 'Type here');
    input.autocomplete = 'off';
    input.spellcheck = false;
    arena.appendChild(input);
    input.focus();
    on(input, 'input', function () {
      report(G.gradeTyping(input.value, d.text));
    });
  }

  $('next').addEventListener('click', nextDrill);
  $('retry').addEventListener('click', function () { start(current); });

  start(COURSE[0]);
})();
