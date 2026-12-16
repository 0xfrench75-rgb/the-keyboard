// The Keyboard grading engine.
// Pure functions, no screen required. Works as a plain <script> in the
// browser (window.Grade) and as a CommonJS module in Node (for tests).
(function (root) {
  'use strict';

  var DIRECTIONS = {
    0: 'to the right',
    45: 'up and to the right',
    90: 'straight up',
    135: 'up and to the left',
    180: 'to the left',
    225: 'down and to the left',
    270: 'straight down',
    315: 'down and to the right'
  };

  // Pixels per second. Tuned on one person, after coffee.
  var SPEEDS = {
    low: { min: 0, max: 400, label: 'low velocity', vibe: 'a cat approaching a cucumber' },
    medium: { min: 400, max: 1500, label: 'medium velocity', vibe: 'a confident walk to the fridge' },
    high: { min: 1500, max: Infinity, label: 'high velocity', vibe: 'you just remembered the stove' }
  };

  var ANGLE_TOLERANCE = 20; // degrees either side
  var MIN_DISTANCE = 120; // pixels, so a nervous twitch doesn't count

  // Screen y grows downward, so flip it: up is 90 degrees, like in school.
  function angleOf(dx, dy) {
    var deg = Math.atan2(-dy, dx) * 180 / Math.PI;
    return Math.round((deg + 360) % 360);
  }

  function angleError(a, b) {
    var d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  function speedOf(pxPerSecond) {
    if (pxPerSecond < SPEEDS.low.max) return 'low';
    if (pxPerSecond < SPEEDS.medium.max) return 'medium';
    return 'high';
  }

  function describeMove(target) {
    return 'Move ' + target.angle + ' degrees (' + DIRECTIONS[target.angle] + ') at ' +
      SPEEDS[target.speed].label + '.';
  }

  // move = { dx, dy, ms }, target = { angle, speed }
  function gradeMove(move, target) {
    var distance = Math.sqrt(move.dx * move.dx + move.dy * move.dy);
    if (distance < MIN_DISTANCE) {
      return { pass: false, message: 'That was a twitch, not a move. Commit to it.' };
    }
    var ms = Math.max(move.ms, 1);
    var pxPerSecond = Math.round(distance / (ms / 1000));
    var angle = angleOf(move.dx, move.dy);
    var speed = speedOf(pxPerSecond);
    var err = angleError(angle, target.angle);
    var angleOk = err <= ANGLE_TOLERANCE;
    var speedOk = speed === target.speed;
    var stats = ' (' + angle + ' degrees, ' + pxPerSecond + ' px/s)';

    var message;
    if (angleOk && speedOk) {
      message = 'Flawless. ' + capitalize(SPEEDS[speed].vibe) + ', exactly as requested.';
    } else if (angleOk) {
      message = 'Right direction, wrong energy. That was ' + SPEEDS[speed].label +
        ', which is ' + SPEEDS[speed].vibe + '.';
    } else if (speedOk) {
      message = 'Great velocity. Wrong planet. You were off by ' + err + ' degrees.';
    } else {
      message = 'Bold choice. Every part of that was different from the instructions.';
    }
    return {
      pass: angleOk && speedOk,
      angle: angle,
      angleError: err,
      pxPerSecond: pxPerSecond,
      speed: speed,
      message: message + stats
    };
  }

  // Conviction is measured in milliseconds of key hold.
  function gradeKeyPress(key, holdMs, targetKey) {
    if (String(key).toLowerCase() !== String(targetKey).toLowerCase()) {
      return {
        pass: false,
        message: 'That was "' + key + '". Close, in the sense that it is also a key.'
      };
    }
    if (holdMs < 60) {
      return { pass: false, message: 'Too hesitant (' + Math.round(holdMs) + ' ms). The letter can tell.' };
    }
    if (holdMs > 400) {
      return { pass: false, message: 'That was a hug, not a press (' + Math.round(holdMs) + ' ms).' };
    }
    return { pass: true, message: 'Conviction detected (' + Math.round(holdMs) + ' ms). The letter respects you.' };
  }

  function gradeClicks(count, wanted, button) {
    button = button || 'left';
    if (button !== (wanted === 'right' ? 'right' : 'left')) {
      return wanted === 'right'
        ? { pass: false, message: 'That was the normal button. The other one. The one you never use.' }
        : { pass: false, message: 'That was the secret menu button. Normal button, please.' };
    }
    if (wanted === 'right') {
      return { pass: true, message: 'A menu of options you will never use. Perfect.' };
    }
    if (count === wanted) {
      return wanted === 2
        ? { pass: true, message: 'One opinion, said twice. Beautiful.' }
        : { pass: true, message: 'Short and decisive. Like closing a laptop after a pointless meeting.' };
    }
    if (wanted === 2 && count === 1) {
      return { pass: false, message: 'Click... pause... click. Those were two separate opinions. Faster.' };
    }
    if (wanted === 1 && count >= 2) {
      return { pass: false, message: 'We asked for one click. You gave ' + count + '. Calm down.' };
    }
    return { pass: false, message: 'That was ' + count + ' clicks. We are not sure what happened either.' };
  }

  // Positive deltaY means scrolling down, which on a trackpad means swiping up.
  // Nobody knows why. Do not ask.
  function gradeScroll(totalDeltaY, wanted) {
    if (Math.abs(totalDeltaY) < 200) {
      return { pass: false, message: 'Keep going. The page is long and so is life.' };
    }
    var dir = totalDeltaY > 0 ? 'down' : 'up';
    if (dir !== wanted) {
      return { pass: false, message: 'You scrolled ' + dir + '. The other way. Yes, it is confusing.' };
    }
    return { pass: true, message: 'You scrolled ' + dir + '. The content moved. Physics is working.' };
  }

  function gradeTyping(typed, wanted) {
    if (typed === wanted) {
      return { pass: true, message: 'You typed "' + wanted + '". No model was consulted.' };
    }
    if (wanted.indexOf(typed) === 0) {
      return { pass: false, message: 'So far so good. Keep typing.', partial: true };
    }
    return { pass: false, message: 'You typed "' + typed + '". Autocorrect would be proud. We are not.' };
  }

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  var api = {
    DIRECTIONS: DIRECTIONS,
    SPEEDS: SPEEDS,
    ANGLE_TOLERANCE: ANGLE_TOLERANCE,
    MIN_DISTANCE: MIN_DISTANCE,
    angleOf: angleOf,
    angleError: angleError,
    speedOf: speedOf,
    describeMove: describeMove,
    gradeMove: gradeMove,
    gradeKeyPress: gradeKeyPress,
    gradeClicks: gradeClicks,
    gradeScroll: gradeScroll,
    gradeTyping: gradeTyping
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Grade = api;
  }
})(this);
