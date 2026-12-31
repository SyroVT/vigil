// Which monitor a widget belongs to, and where it sits there.
// `screen` is the monitor you chose for it. While that monitor is not connected the widget waits on monitor 1.
// Its place on monitor 1 is side, x and y. Its place on monitor 2 is kept apart, in `two`, so moving between them loses neither.
const PLACE = {
  on: (w, screens) => screens > 1 && w.screen === 2 ? 2 : 1,
  here: (list, me, screens) => list.filter(w => PLACE.on(w, screens) === me),
  spot: (w, me) => me === 2 && w.two ? { ...w, ...w.two } : w,
  move: (w, me, to) => me === 2 ? { ...w, two: to } : { ...w, ...to },
  send: (w, n) => ({ ...w, screen: n }),
};
if (typeof module !== 'undefined') module.exports = PLACE;
