// A small vector title with a second, stitched scarf. Keeping the glyphs as text
// allows it to render crisply with the exact typeface bundled in the game.
export function title() {
  return `<h1 aria-label="펭귄은 뭉쳐야 산다" class="wordmark">
      <svg viewBox="0 0 616 305" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="ice-type" x2="0%" y2="100%">
           <stop stop-color="#ffffff"/><stop offset=".54" stop-color="#ffffff"/><stop offset="1" stop-color="#c4edff"/>
        </linearGradient>
        <linearGradient id="mint-type" x2="0%" y2="100%">
           <stop stop-color="#b0fff3"/><stop offset=".54" stop-color="#74ffe7"/><stop offset="1" stop-color="#2ae2e8"/>
        </linearGradient>
        <linearGradient id="stitched" x2="0%" y2="100%">
           <stop stop-color="#ff6a68"/><stop offset=".49" stop-color="#fc405a"/><stop offset="1" stop-color="#d01d48"/>
        </linearGradient>
        <g id="line-one">
           <text x="304" y="108" text-anchor="middle" font-size="108" textLength="298" lengthAdjust="spacingAndGlyphs">펭귄은</text>
        </g>
        <g id="line-two">
           <text x="199" y="233" text-anchor="middle" font-size="126" textLength="316" lengthAdjust="spacingAndGlyphs">뭉쳐야</text>
        </g>
        <g id="line-three">
           <text x="478" y="230" text-anchor="middle" font-size="127" textLength="208" lengthAdjust="spacingAndGlyphs">산다</text>
        </g>
        <g id="logo-type"><use href="#line-one"/><use href="#line-two"/><use href="#line-three"/></g>
        <g id="flake">
           <path d="M0-25V25M-21.65-12.5l43.3 25M21.65-12.5l-43.3 25M-6-19l6 6 6-6M-6 19l6-6 6 6M-19-4l8-2-2-8M19 4l-8 2 2 8M-19 4l8 2-2 8M19-4l-8-2 2-8" fill="none" stroke="white" stroke-width="4.8" stroke-linejoin="round" stroke-linecap="round"/>
        </g>
        <path id="spark" d="M0-17Q2-2 14 0Q2 2 0 17Q-2 2-14 0Q-2-2 0-17Z" fill="white"/>
      </defs>
      <g transform="rotate(-3 308 142)">
        <g stroke-linejoin="round">
          <path d="M65 235Q297 273 566 242L540 261L560 278Q312 298 77 261Z" fill="#9d1a49"/>
          <path d="M59 225Q305 266 574 236L541 255L560 270Q314 292 74 255Z" fill="url(#stitched)" stroke="#e7294e" stroke-width="2.5"/>
          <path d="M80 249Q315 281 541 265" stroke="#ffede3" stroke-width="3.1" stroke-dasharray="9 7" stroke-linecap="round" fill="none"/>
          <use href="#logo-type" stroke="#102f5c" stroke-width="18" y="10" fill="#102f5c"/>
          <use href="#logo-type" stroke="#133b67" stroke-width="18" fill="#143b67"/>
          <use href="#logo-type" stroke="#29659c" stroke-width="2" y="6.5" fill="#29659c"/>
          <use href="#logo-type" stroke="#71baf7" stroke-width="1" y="3.3" fill="#71baf7"/>
          <use href="#line-three" stroke="#1597b6" stroke-width="1" y="3.3" fill="#1597b6"/>
          <use href="#line-one" stroke="#abdbfa" stroke-width=".8" fill="url(#ice-type)"/>
          <use href="#line-two" stroke="#abdbfa" stroke-width=".8" fill="url(#ice-type)"/>
          <use href="#line-three" stroke="#a1fdf5" stroke-width="1" fill="url(#mint-type)"/>
        </g>
        <use href="#flake" transform="translate(103 73) rotate(8) scale(1.05)"/>
        <use href="#flake" transform="translate(510 71) rotate(14) scale(1.18)"/>
        <use href="#spark" transform="translate(143 36) scale(.75)"/>
        <use href="#spark" transform="translate(470 94) scale(.7)"/>
        <use href="#spark" transform="translate(548 37) scale(.54)"/>
        <circle cx="58" cy="94" r="4" fill="#f5feff"/><circle cx="462" cy="52" r="3.8" fill="#f2fbff"/>
      </g>
      </svg></h1>`
}
