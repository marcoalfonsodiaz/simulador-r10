function windows(x: number, y: number, cols: number, rows: number): string {
  let out = '';
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      out += `<rect class="win" x="${x + col * 11}" y="${y + row * 14}" width="6" height="8"/>`;
    }
  }
  return out;
}

function stars(): string {
  const points = [
    [18, 28, 1.1], [46, 62, 0.7], [72, 22, 1.3], [104, 48, 0.8], [138, 18, 1], [168, 58, 0.6],
    [198, 26, 1.2], [230, 70, 0.7], [258, 20, 1.4], [292, 52, 0.8], [324, 24, 1], [360, 46, 0.9],
    [382, 18, 1.2], [54, 88, 0.5], [150, 84, 0.6], [210, 96, 0.5], [300, 90, 0.7], [90, 40, 0.9],
  ];
  return points
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--star)"/>`)
    .join('');
}

/** Original flat illustration. Layers are blurred from the depth-of-field math. */
export function sceneMarkup(): string {
  return `<svg id="scene" class="scene-art" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="var(--sky0)"/>
      <stop offset="100%" stop-color="var(--sky1)"/>
    </linearGradient>
    <filter id="blur-far" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feGaussianBlur id="gauss-far" stdDeviation="0"/>
    </filter>
    <filter id="blur-mid" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feGaussianBlur id="gauss-mid" stdDeviation="0"/>
    </filter>
    <filter id="blur-fg" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
      <feGaussianBlur id="gauss-fg" stdDeviation="0"/>
    </filter>
  </defs>
  <rect class="sky" width="400" height="250" fill="url(#skyGrad)"/>
  <g id="layer-far" data-gauss="gauss-far" data-filter="blur-far">
    <g id="sun">
      <circle id="sun-halo" cx="312" cy="46" r="36" fill="var(--sun)" opacity="0.28"/>
      <circle id="sun-disc" cx="312" cy="46" r="16" fill="var(--sun)"/>
    </g>
    <g id="clouds-few" fill="var(--cloud)">
      <ellipse cx="78" cy="52" rx="28" ry="12"/>
      <ellipse cx="100" cy="48" rx="18" ry="10"/>
    </g>
    <g id="clouds-lots" fill="var(--cloud)">
      <ellipse cx="70" cy="58" rx="46" ry="18"/>
      <ellipse cx="112" cy="50" rx="32" ry="16"/>
      <ellipse cx="230" cy="42" rx="54" ry="20"/>
      <ellipse cx="280" cy="50" rx="36" ry="16"/>
      <ellipse cx="340" cy="66" rx="40" ry="16"/>
    </g>
    <g id="stars">${stars()}</g>
    <g id="moon">
      <circle cx="318" cy="46" r="15" fill="var(--moon)"/>
      <circle cx="326" cy="41" r="12" fill="var(--sky0)"/>
    </g>
    <g id="mountains">
      <path fill="var(--far)" d="M0 170 L0 126 L48 96 L98 138 L158 72 L216 130 L274 88 L332 128 L400 94 L400 170 Z"/>
      <path fill="var(--far2)" d="M0 170 L0 148 L76 124 L142 158 L210 118 L292 156 L362 130 L400 148 L400 170 Z"/>
    </g>
    <g id="window-view">
      <rect width="400" height="250" fill="var(--window)"/>
      <path fill="var(--far)" d="M0 176 L70 132 L140 160 L220 114 L310 154 L400 126 L400 250 L0 250 Z"/>
    </g>
  </g>
  <g id="layer-mid" data-gauss="gauss-mid" data-filter="blur-mid">
    <rect id="ground" x="0" y="164" width="400" height="86" fill="var(--ground)"/>
    <g id="road-far">
      <path fill="var(--road)" d="M168 164 L246 164 L360 214 L40 214 Z"/>
      <path fill="var(--road-line)" d="M196 164 L208 164 L250 214 L214 214 Z"/>
    </g>
    <g id="trees">
      <rect x="68" y="142" width="9" height="28" fill="var(--trunk)"/>
      <circle cx="72" cy="126" r="28" fill="var(--tree)"/>
      <circle cx="50" cy="142" r="16" fill="var(--tree2)"/>
      <circle cx="96" cy="144" r="18" fill="var(--tree)"/>
      <rect x="164" y="146" width="8" height="22" fill="var(--trunk)"/>
      <circle cx="168" cy="132" r="22" fill="var(--tree2)"/>
    </g>
    <g id="town">
      <rect x="232" y="104" width="54" height="62" fill="var(--bldg)"/>
      <rect x="290" y="82" width="44" height="84" fill="var(--bldg2)"/>
      <rect x="338" y="116" width="62" height="50" fill="var(--bldg)"/>
      <g fill="var(--win)">
        ${windows(240, 112, 3, 3)}
        ${windows(298, 90, 2, 4)}
        ${windows(348, 124, 3, 2)}
      </g>
    </g>
    <g id="wall">
      <rect width="400" height="168" fill="var(--wall)"/>
      <rect y="168" width="400" height="82" fill="var(--floor)"/>
      <rect y="160" width="400" height="8" fill="var(--frame)"/>
    </g>
    <g id="room">
      <path fill="var(--wall)" fill-rule="evenodd" d="M0 0 H400 V250 H0 Z M28 32 H170 V142 H28 Z"/>
      <rect x="0" y="186" width="400" height="64" fill="var(--floor)"/>
      <rect x="20" y="24" width="158" height="126" fill="none" stroke="var(--frame)" stroke-width="8"/>
      <path d="M300 0 V30" stroke="var(--frame)" stroke-width="4"/>
      <path d="M274 30 H330 L316 52 H288 Z" fill="var(--lamp)"/>
      <ellipse cx="302" cy="66" rx="42" ry="12" fill="var(--lamp)" opacity="0.32"/>
      <rect x="206" y="48" width="56" height="40" fill="none" stroke="var(--frame)" stroke-width="4"/>
    </g>
  </g>
  <g id="layer-subject">
    <g id="sub-retrato" fill="var(--sil)">
      <path d="M112 250 C120 202 142 178 170 170 C176 214 224 214 230 170 C258 178 280 202 288 250 Z"/>
      <circle cx="200" cy="114" r="42"/>
      <path d="M160 116 C158 74 178 60 200 60 C228 60 246 78 244 112 C230 88 210 80 192 88 C176 74 166 90 160 116 Z"/>
    </g>
    <g id="sub-calle" fill="var(--sil)" transform="translate(92 86)">
      <circle cx="0" cy="0" r="15"/>
      <path d="M-12 16 L-22 62 L-8 64 L-4 38 L4 78 L18 74 L6 36 L18 70 L30 66 L10 18 Z"/>
      <path d="M8 28 L30 36 L28 54 L10 48 Z"/>
    </g>
    <g id="sub-viaje" fill="var(--sil)" transform="translate(248 148) scale(0.72)">
      <circle cx="0" cy="0" r="14"/>
      <path d="M-11 16 L-14 62 L-2 62 L0 36 L2 62 L14 62 L11 16 Z"/>
    </g>
    <g id="sub-motor">
      <path d="M0 178 L400 170 L400 250 L0 250 Z" fill="var(--road)"/>
      <path d="M196 172 L206 172 L214 248 L188 248 Z" fill="var(--road-line)"/>
      <g fill="var(--sil)">
        <circle cx="116" cy="190" r="26"/>
        <circle cx="116" cy="190" r="13" fill="var(--road)"/>
        <circle cx="214" cy="190" r="26"/>
        <circle cx="214" cy="190" r="13" fill="var(--road)"/>
        <path d="M122 178 L170 176 L198 146 L154 138 L128 160 Z"/>
        <path d="M168 178 L210 172 L196 154 Z"/>
        <circle cx="172" cy="122" r="12"/>
        <path d="M160 132 C154 148 150 160 142 170 L174 176 L204 158 L190 140 C184 130 176 128 168 136 Z"/>
      </g>
    </g>
    <g id="sub-objeto" fill="var(--sil)">
      <path d="M178 108 h44 v8 h8 c6 10 16 26 16 44 c0 26 -16 36 -46 36 c-30 0 -46 -10 -46 -36 c0 -18 10 -34 16 -44 h8 z"/>
      <ellipse cx="200" cy="108" rx="22" ry="6"/>
      <rect x="158" y="196" width="84" height="10"/>
      <rect x="140" y="206" width="120" height="12"/>
    </g>
    <g id="sub-interior" fill="var(--sil)" transform="translate(250 118)">
      <circle cx="0" cy="0" r="15"/>
      <path d="M-12 16 L-16 70 L-3 70 L0 40 L3 70 L16 70 L12 16 Z"/>
    </g>
  </g>
  <g id="layer-fg" data-gauss="gauss-fg" data-filter="blur-fg">
    <g id="fg-bushes" fill="var(--grass)">
      <ellipse cx="8" cy="236" rx="78" ry="40"/>
      <ellipse cx="78" cy="246" rx="46" ry="26"/>
      <ellipse cx="392" cy="232" rx="84" ry="42"/>
      <ellipse cx="318" cy="248" rx="40" ry="22"/>
    </g>
    <g id="fg-barrier" fill="var(--sil)">
      <rect x="-4" y="150" width="16" height="110"/>
      <rect x="-4" y="168" width="78" height="10"/>
      <rect x="386" y="146" width="18" height="114"/>
      <rect x="312" y="164" width="92" height="10"/>
    </g>
    <g id="fg-table">
      <path d="M0 208 H400 L400 250 H0 Z" fill="var(--table)"/>
      <rect x="36" y="196" width="28" height="18" rx="2" fill="var(--sil)"/>
      <rect x="48" y="188" width="8" height="12" fill="var(--sil)"/>
    </g>
  </g>
</svg>`;
}
