// input.js — mouse and keyboard, translated into named actions for main.js.
// Coordinates are converted into the game's 1280x720 logical space, and
// clicks resolve against the hit targets render.js registered last frame.

export function attachInput(canvas, getState, dispatch) {
  // getState is a function: a restart swaps the run object, and input must
  // always read the live one's mouse/hits, never a stale closure.
  const toLogical = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) / rect.width * canvas.width,
      y: (ev.clientY - rect.top) / rect.height * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (ev) => { getState().mouse = toLogical(ev); });
  canvas.addEventListener('mousedown', (ev) => {
    const p = toLogical(ev);
    const state = getState();
    state.mouse = p;
    // last registered hit wins: cards drawn on top are registered last
    for (let i = state.hits.length - 1; i >= 0; i--) {
      const h = state.hits[i];
      if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
        dispatch(h.action, h.data);
        return;
      }
    }
    dispatch('background', p);
  });
  window.addEventListener('keydown', (ev) => {
    const key = ev.key;
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) ev.preventDefault();
    dispatch('key', key);
  });
}
