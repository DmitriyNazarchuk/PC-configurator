// Slower than this feels like stutter. Displays limited to 30 Hz still count as smooth.
const SLOW_FRAME = 1 / 28;
const ROUND = { frames: 30, seconds: 1.5, atLeast: 6 };
// The picture is made coarser step by step while frames are slow, so it gets a few rounds.
const ROUNDS = 3;
// The first frames still upload textures.
const WARM_UP = 8;

/**
 * Tells once whether a scene runs smoothly: `onDone('fast' | 'slow')`. Call the result with the
 * seconds since the previous frame.
 */
export function createPaceCheck(onDone) {
  let times = [];
  let spent = 0;
  let warmUp = WARM_UP;
  let slowRounds = 0;
  let done = false;
  return (elapsed) => {
    // About one frame a second is a window the browser put to sleep, not a slow device.
    if (done || elapsed > 0.9) return;
    if (warmUp > 0) {
      warmUp -= 1;
      return;
    }
    times.push(elapsed);
    spent += elapsed;
    if (times.length < ROUND.atLeast) return;
    if (times.length < ROUND.frames && spent < ROUND.seconds) return;
    const typical = times.sort((a, b) => a - b)[times.length >> 1];
    times = [];
    spent = 0;
    if (typical <= SLOW_FRAME) {
      done = true;
      onDone('fast');
    } else {
      slowRounds += 1;
      if (slowRounds < ROUNDS) return;
      done = true;
      onDone('slow');
    }
  };
}
