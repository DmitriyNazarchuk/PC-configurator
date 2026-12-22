// Shares the few 3D scenes a page can afford between its cards. Cards come alive one after the
// other, each only after the one before it proved to run smoothly, and give their scene back
// once they have left the screen.

export const MAX_LIVE = 4;
// Scrolling back and forth should not rebuild a model every time.
const KEEP_OUT_OF_SIGHT = 4000;
// Cards that only fly past while scrolling are not worth building.
const DWELL = 250;

/**
 * `onSlow(slow)` hears whether this device can run a single scene smoothly.
 * A card is added with { wish, place, start, stop }:
 *   wish   'photo' | 'auto' (may start by itself) | '3d' (chosen on an earlier page)
 *   place  () => number, its position on the page; the smallest goes first
 *   start  ({ quiet }) => void; quiet: nobody asked for it, so load without a sign
 *   stop   () => void, back to the photo
 */
export function createPreviewQueue({
  limit = MAX_LIVE,
  open = true,
  onSlow = () => {},
  setTimer = (run, delay) => setTimeout(run, delay),
  clearTimer = (timer) => clearTimeout(timer),
} = {}) {
  const cards = new Set();
  let room = limit;
  let autoStart = true;
  let turn = 0;
  let timer = null;

  const live = () => [...cards].filter((card) => card.state !== 'off');

  function stop(card) {
    clearTimer(card.leaving);
    card.leaving = null;
    if (card.state === 'off') return;
    card.state = 'off';
    // Chosen by hand, but no longer worth pushing another card out for.
    if (card.wish === 'user') card.wish = '3d';
    card.stop();
  }

  function start(card) {
    card.state = 'loading';
    card.turn = turn += 1;
    card.start({ quiet: card.wish !== 'user' });
  }

  function freeSlot(hard) {
    const running = live().sort((a, b) => a.turn - b.turn);
    if (running.length < room) return true;
    const spare =
      running.find((card) => card.sight === 'out') ||
      // Only a strip of it is left, while another card stands in full view.
      running.find((card) => card.sight === 'edge' && card.wish !== 'user') ||
      (hard && (running.find((card) => card.wish === 'auto') || running[0]));
    if (!spare) return false;
    // A card in view that loses its scene to a choice made by hand stays a photo.
    if (spare.sight === 'in' && spare.wish !== 'auto') spare.wish = 'photo';
    stop(spare);
    return true;
  }

  function next() {
    timer = null;
    if (!open) return;
    if (live().some((card) => card.state === 'loading' && card.sight !== 'out')) return;
    const [card] = [...cards]
      .filter(
        ({ state, sight, wish }) =>
          state === 'off' && sight === 'in' && (wish === '3d' || (wish === 'auto' && autoStart)),
      )
      .sort((a, b) => a.place() - b.place());
    if (card && freeSlot(false)) start(card);
  }

  const schedule = (delay = 0) => {
    if (timer === null) timer = setTimer(next, delay);
  };

  return {
    /** Lets cards start by themselves, once the page itself has finished loading. */
    open() {
      open = true;
      schedule();
    },
    add({ wish, place, start: onStart, stop: onStop }) {
      const card = {
        wish,
        place,
        start: onStart,
        stop: onStop,
        state: 'off',
        sight: 'out',
        turn: 0,
        leaving: null,
      };
      cards.add(card);
      return {
        /** 'in' – well in view, 'edge' – a strip of it, 'out' – off the screen. */
        setSight(sight) {
          if (card.sight === sight) return;
          card.sight = sight;
          clearTimer(card.leaving);
          card.leaving = null;
          if (sight === 'out' && card.state !== 'off')
            card.leaving = setTimer(() => {
              stop(card);
              schedule();
            }, KEEP_OUT_OF_SIGHT);
          schedule(DWELL);
        },
        choose(mode) {
          if (mode === 'photo') {
            card.wish = 'photo';
            stop(card);
            schedule();
            return;
          }
          card.wish = 'user';
          if (card.state !== 'off') card.start({ quiet: false });
          else {
            freeSlot(true);
            start(card);
          }
        },
        /** The model is on screen and its speed is known. */
        settle(pace) {
          if (card.state !== 'loading') return;
          const alone = live().length === 1;
          if (alone) onSlow(pace === 'slow');
          card.state = 'on';
          if (pace === 'slow') {
            if (alone) autoStart = false;
            const byItself = card.wish === 'auto';
            room = Math.max(1, live().length - (byItself ? 1 : 0));
            if (byItself) {
              card.wish = 'photo';
              stop(card);
            }
          }
          schedule();
        },
        /** No 3D here, or the browser took the scene away. Returns whether to tell the visitor. */
        fail() {
          const asked = card.wish === 'user';
          card.wish = 'photo';
          autoStart = false;
          if (asked) card.state = 'off';
          else stop(card);
          schedule();
          return asked;
        },
        remove() {
          clearTimer(card.leaving);
          cards.delete(card);
          schedule();
        },
      };
    },
  };
}
