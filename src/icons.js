// Hand-authored SVG symbols. Keep text and graphics sharp at mobile sizes.
const line = {
  targetStar:
    '<path stroke-width="2.5" d="M16 2.8c.7 0 1.2.3 1.6 1l3.5 7.1 7.9 1.2c1.4.2 1.9 1.9.9 2.9l-5.7 5.6 1.3 7.8c.2 1.4-1.2 2.4-2.5 1.7l-7-3.7-7 3.7c-1.3.7-2.7-.3-2.5-1.7L7.8 20.6 2.1 15c-1-1-.5-2.7.9-2.9l7.9-1.2 3.5-7.1c.4-.7.9-1 1.6-1Z"/>',
  flight:
    '<path d="M5 19 26 5l-8 23-3-10-10 1Zm10-1L26 5" fill="currentColor" stroke-width="1.8"/><path d="m4 25 5-3m0 7 3-4" stroke-width="2.4"/>',
  camera:
    '<path d="M7 9h3l2.6-4h6.8L22 9h3c2.7 0 4 1.6 4 4v10c0 2.5-1.3 4-4 4H7c-2.7 0-4-1.5-4-4V13c0-2.4 1.3-4 4-4Z"/><circle cx="16" cy="18" r="5.3"/><circle cx="24.6" cy="13.4" r=".75" stroke="none" fill="currentColor"/>',
  album:
    '<rect x="3" y="5" width="26" height="22" rx="4"/><circle cx="11" cy="12" r="2.2"/><path d="m4 23 6-5 4 3 7-8 7 8"/>',
  gear: '<path d="M13 3h6l1 4 3 1.8 4-1 3 5-3 3v2l3 3-3 5-4-1-3 1.8-1 3h-6l-1-3L9 24l-4 1-3-5 3-3v-2l-3-3 3-5 4 1L12 7z"/><circle cx="16" cy="16" r="4.5"/>',
  next: '<path d="m11 6 10 10-10 10"/>',
  prev: '<path d="m21 6-10 10 10 10"/>',
  play: '<path d="M8 5.4Q8 2.2 11 4l16 10.1q2.7 1.8 0 3.8L11 28Q8 30 8 26.6Z" fill="currentColor" stroke="none"/>',
  pause: '<path stroke-width="5.8" d="M10.3 6v20M21.7 6v20"/>',
  close: '<path d="M7 7l18 18M25 7 7 25"/>',
  home: '<path d="M3 14 16 3l13 11M6 12.8v12q0 2 2 2h5v-8h6v8h5q2 0 2-2v-12"/>',
  undo: '<path d="M11 6 3 14l8 8M5 14h12q11 0 11 11"/>',
  reset: '<path d="M6 13a11 11 0 1 1 .9 9M5 5v8h8"/>',
  bulb: '<path d="M12 22c0-4-5-5-5-11a9 9 0 0 1 18 0c0 6-5 7-5 11zm1 5h6m-4 3h2"/>',
  clock: '<circle cx="16" cy="17" r="11.5"/><path d="M16 11v6l4.5 2.5M13 2h6"/>',
  map: '<path d="m3 8 9-4 8 4 9-4v20l-9 4-8-4-9 4zm9-4v20m8-16v20"/>',
  lock: '<rect x="6" y="13" width="20" height="15" rx="4"/><path d="M10 12V9a6 6 0 1 1 12 0v3m-6 7v3"/>',
  ok: '<path stroke-width="4" d="m5 15 7 7 15-14"/>',
  music:
    '<path d="M11 23V8l16-4v16M11 13l16-4"/><ellipse cx="7" cy="24" rx="4" ry="3"/><ellipse cx="23" cy="20" rx="4" ry="3"/>',
  speaker: '<path d="M4 12h5l7-6v20l-7-6H4zm18-1q4 5 0 10m4-14q7 9 0 18"/>',
  gates:
    '<ellipse cx="16" cy="16" rx="13" ry="11" stroke-width="3.6"/><ellipse cx="16" cy="16" rx="6" ry="5" stroke-width="3"/>',
  jets: '<path stroke-width="4.8" d="m3 7 7 9-7 9M12 7l7 9-7 9m9-18 7 9-7 9"/>',
  wind: '<path d="M3 12h16c7 0 7-9 1-9q-4 0-4 4M2 17h23a4 4 0 1 0 0-8M5 22h10a3.5 3.5 0 1 1-3.5 3.5"/>',
  sun: '<circle cx="16" cy="16" r="6"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2"/>',
  moon: '<path d="M15 3a13 13 0 1 0 14 14A11 11 0 0 1 15 3z"/><path d="M24 3v7m-3.5-3.5h7" stroke-width="2"/>',
  sleep: '<path stroke-width="4.7" d="M4 12h14L4 27h14"/><path stroke-width="3.7" d="M21 4h8l-8 9h8"/>',
  aurora:
    '<path d="M15 3q1 12 13 13-12 1-13 13Q14 17 2 16 14 15 15 3Z"/><path d="M26 3v6m-3-3h6" stroke-width="2"/>',
  info: '<circle cx="16" cy="16" r="13"/><path d="M16 15v8m0-14v.3"/>',
  undoArrow: '<path d="M16 27V6m-9 9 9-9 9 9"/>',
  flag: '<path d="M6 29V6q5-4 10-1t11 0v14q-7 3-11 0T6 20"/>',
  fullscreen: '<path d="M12 4H4v8M4 20v8h8m8 0h8v-8m0-8V4h-8"/>',
  save: '<path d="M16 3v17m-6-6 6 6 6-6M5 20v6q0 2 2 2h18q2 0 2-2v-6"/>',
  snow: '<path stroke-width="2.25" d="M16 2v28M3.9 9l24.2 14M3.9 23l24.2-14M12 4l4 4 4-4m-8 24 4-4 4 4M4 14l5-2-1-5m20 11-5 2 1 5M4 18l5 2-1 5M28 14l-5-2 1-5"/>',
}
const paintings = {
  scarf:
    '<path d="m14 18 2 11 8-1-2-13M8 17l-5 9 7 4 6-11" fill="#cb2142" stroke="#92283d" stroke-width="1.5"/><rect x="3" y="5" width="25" height="14" rx="6" fill="#ff5061" stroke="#b32548" stroke-width="1.8"/><path d="M8 9v6m4-7v7m4-7v7m4-7v7m4-6v5M7 25l4 2m7-3 4-.6" stroke="#ff9d95" stroke-width="1.9"/>',
  fish: '<path d="M12 15 2 8l2 8-2 8 10-6" fill="#ff613b" stroke="#cd482b" stroke-width="1.6"/><ellipse cx="18" cy="16" rx="11.5" ry="8.6" fill="#ff8544" stroke="#d24c27" stroke-width="1.6"/><path d="M13 10q-3 6 0 12m5-13q-3 7 0 14" stroke="white" stroke-width="2.6"/><circle cx="24" cy="14.5" r="1.8" fill="#263047" stroke="none"/>',
  star: '<path d="M13.8 4q2.2-4.1 4.4 0l3.45 6.18 6.87 1.27q3.8.74 1.1 3.68l-4.95 5.1.75 6.88q.4 4.45-3.53 2.48L16 26.66l-5.88 2.93q-3.94 1.98-3.5-2.48l.7-6.88-4.93-5.1q-2.7-2.94 1.1-3.68l6.87-1.27Z" fill="#ffa745" stroke="#c86c37" stroke-width="1.4"/><path d="m16 3.7 4.05 7.7 8.7 1.87-6.5 6.1 1.4 7.99L16 23.55l-7.5 3.8 1.3-8-6.5-6.08 8.7-1.87Z" fill="#ffda73" stroke="#ffeaa3" stroke-width="1.1"/><path d="m8.7 14.27 4.24-.9 2.41-4.72" stroke="#fffaf3" stroke-width="2.2"/>',
  chick:
    '<g stroke="none"><path fill="#9db1c8" d="M8 15C2 16 -1 24 1 25s6-2 7-5l16 0c1 3 5 6 7 5s-1-9-7-10Z"/><ellipse cx="16" cy="21.3" rx="10.9" ry="9.2" fill="#98afc8"/><ellipse cx="16" cy="21.5" rx="8.8" ry="8.6" fill="#f0f7ff"/><ellipse cx="16" cy="11.9" rx="11.6" ry="11.5" fill="#414f69"/><path d="M16 22.1C3 22.1 5 6.4 10.8 6.2 14.7 6 13.8 13.1 16 13.1S17.3 6 21.2 6.2C27 6.4 29 22.1 16 22.1" fill="#fff"/><g fill="#1a2337"><circle cx="10.3" cy="11.9" r="1.3"/><circle cx="21.7" cy="11.9" r="1.3"/><path d="M12.7 14.1q3.3-3.4 6.6 0-3.3 3.1-6.6 0"/><ellipse cx="11.7" cy="29.5" rx="3.3" ry="1.65"/><ellipse cx="20.3" cy="29.5" rx="3.3" ry="1.65"/></g></g>',
  glove:
    '<path d="M11 16 9 5c-.6-3 3.5-4 4.8-.8l2 7 1.25-.5q1-.3 2 1l2-.4q1.5-.1 2.6 1.6 4.2.6 4.2 6.3 0 7-4.3 9l-8 1Q9 27 4 20q-2-5 2-5 2 0 5 3z" fill="#fff" stroke="#275586" stroke-width="1.8"/>',
}
export const icon = (name, cl = '') =>
  '<svg aria-hidden="true" class="ico ' +
  cl +
  '" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">' +
  (line[name] || paintings[name] || '') +
  '</svg>'
export const starsHTML = (mask, k = 3) =>
  '<span class="stars">' +
  Array.from({ length: k }, (_, i) => icon('star', mask & (1 << i) ? 'won' : 'off')).join('') +
  '</span>'
