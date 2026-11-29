import { distanceEnds, distanceToSlider, sliderToDistance, stepDistance } from './lib/distance';
import { derive } from './lib/derive';
import { DIALS, dialById, exposureFlags } from './lib/dials';
import { SCENES } from './lib/gear';
import { formatAperture, formatEquiv, formatIso, formatMeter, formatMeters, formatShutter } from './lib/format';
import { normalize } from './lib/normalize';
import { customMode, PRESETS, presetSettings } from './lib/presets';
import { shield } from './lib/shield';
import { ISO_CAPS, ISOS, nearestIndex, SHUTTERS } from './lib/stops';
import { loadSettings, saveSettings } from './lib/storage';
import type { Mode, SceneId, Settings } from './lib/types';
import { sceneMarkup } from './scene';

const LIGHT_ICON: Record<SceneId, string> = {
  sol: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="currentColor"/><path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M12 3.2v2.2M12 18.6V21M3.2 12h2.2M18.6 12H21M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>',
  nublado: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7.2 17h9.6a3.5 3.5 0 0 0 .5-7 4.7 4.7 0 0 0-9-1.1A3.3 3.3 0 0 0 7.2 17z"/></svg>',
  sombra: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8.5" r="2.6" fill="currentColor"/><path fill="currentColor" d="M9.2 18h8.4a3 3 0 0 0 .2-6 4 4 0 0 0-6.4-2A2.8 2.8 0 0 0 9.2 18z"/></svg>',
  atardecer: '<svg viewBox="0 0 24 24"><path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M3.5 16.5h17"/><path fill="currentColor" d="M8.2 16.5a3.8 3.8 0 0 1 7.6 0z"/></svg>',
  interior: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9.5 2.5h5L13 9h3.2L8.2 21.5 10.5 12H7.2z"/></svg>',
  noche: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M14.2 3.2a7.4 7.4 0 1 0 6.4 10.6A8.2 8.2 0 0 1 14.2 3.2z"/></svg>',
};

export function mount(root: HTMLElement): void {
  let state: Settings = loadSettings() ?? presetSettings('viaje');
  let origin: string | undefined;

  root.innerHTML = shell();
  const filter = must<HTMLElement>(root, '#scene-filter');
  filter.innerHTML = sceneMarkup();
  const svg = must<SVGSVGElement>(root, '#scene');

  const onClick = (event: Event) => {
    const anchor = (event.target as HTMLElement | null)?.closest('a');
    const href = anchor instanceof HTMLAnchorElement ? anchor.href : '';
    if (anchor?.hasAttribute('x-apple-data-detectors') || href.startsWith('maps:') || /maps\.(apple|google)\.com/.test(href)) {
      event.preventDefault();
    }
    const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'preset' && target.dataset.id) {
      state = presetSettings(target.dataset.id);
      commit();
      root.querySelector<HTMLElement>('.preset.is-on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      return;
    }
    if (action === 'mode' && target.dataset.value && dialById(target.dataset.value)) {
      enterMode(target.dataset.value as Mode);
      commit();
      root.querySelector<HTMLElement>('.dial button.is-on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      return;
    }
    if (action === 'lens' && (target.dataset.value === 'kit' || target.dataset.value === 'tele')) {
      state.lensId = target.dataset.value;
      state.presetId = null;
      commit();
      return;
    }
    if (action === 'light') {
      const light = target.dataset.value;
      if (!isScene(light)) return;
      state.scene = light;
      state.presetId = null;
      commit();
      return;
    }
    if (action === 'param-mode' && state.mode === 'Fv') {
      const view = derive(state);
      const fixed = target.dataset.value === 'fixed';
      if (target.dataset.key === 'ap') {
        state.apertureAuto = !fixed;
        if (fixed) state.aperture = view.aperture;
      }
      if (target.dataset.key === 'shutter') {
        state.shutterAuto = !fixed;
        if (fixed) state.shutter = view.shutter;
      }
      state.presetId = null;
      commit();
      return;
    }
    if (action === 'iso-mode') {
      const manualOk = state.mode === 'M' || state.mode === 'C1' || state.mode === 'C2' || state.mode === 'Fv';
      if (target.dataset.value === 'auto') state.isoAuto = true;
      if (target.dataset.value === 'manual' && manualOk) {
        state.iso = derive(state).iso;
        state.isoAuto = false;
      }
      state.presetId = null;
      commit();
      return;
    }
    if (action === 'hyperfocal') {
      state.distance = derive(normalize(state)).hyperfocal;
      state.presetId = null;
      commit();
      return;
    }
    if (action === 'infinity') {
      state.distance = null;
      state.presetId = null;
      commit();
      return;
    }
    if (action === 'step') {
      step(target.dataset.key ?? '', Number(target.dataset.dir) < 0 ? -1 : 1);
    }
  };

  root.addEventListener('click', onClick);
  bindRange('focal', () => {
    state.focal = Number(must<HTMLInputElement>(root, '#focal').value);
  });
  bindRange('ap', () => {
    const list = derive(state).apertures;
    const next = list[Number(must<HTMLInputElement>(root, '#ap').value)];
    if (next) state.aperture = next;
  });
  bindRange('shutter', () => {
    if (exposureFlags(state).shutterAuto) return;
    const next = SHUTTERS[Number(must<HTMLInputElement>(root, '#shutter').value)];
    if (next) state.shutter = next;
  });
  bindRange('iso', () => {
    const view = derive(state);
    const list = view.isoIsAuto ? ISO_CAPS : ISOS;
    const next = list[Number(must<HTMLInputElement>(root, '#iso').value)];
    if (!next) return;
    if (view.isoIsAuto) state.isoMax = next;
    else state.iso = next;
  });
  bindRange('dist', () => {
    state.distance = sliderToDistance(Number(must<HTMLInputElement>(root, '#dist').value), derive(state).mfd);
  });

  commit();

  function bindRange(id: string, apply: () => void): void {
    must<HTMLInputElement>(root, `#${id}`).addEventListener('input', () => {
      apply();
      state.presetId = null;
      origin = id;
      commit();
      origin = undefined;
    });
  }

  function step(key: string, dir: -1 | 1): void {
    const view = derive(state);
    if (key === 'focal') state.focal = view.focal + dir;
    if (key === 'ap' && !view.apertureIsAuto) {
      const index = view.apertures.findIndex((value) => Math.abs(value - view.aperture) < 0.05);
      const next = view.apertures[clampIndex(index + dir, view.apertures.length)];
      if (next) state.aperture = next;
    }
    if (key === 'shutter' && !view.shutterIsAuto) {
      const index = nearestIndex(SHUTTERS, view.shutter);
      state.shutter = SHUTTERS[clampIndex(index + dir, SHUTTERS.length)];
    }
    if (key === 'iso') {
      const list = view.isoIsAuto ? ISO_CAPS : ISOS;
      const current = view.isoIsAuto ? state.isoMax : state.iso;
      const next = list[clampIndex(nearestIndex(list, current) + dir, list.length)];
      if (next) {
        if (view.isoIsAuto) state.isoMax = next;
        else state.iso = next;
      }
    }
    if (key === 'dist') state.distance = stepDistance(state.distance, dir, view.mfd);
    state.presetId = null;
    commit();
  }

  function enterMode(mode: Mode): void {
    const view = derive(state);
    if (mode === 'C1' || mode === 'C2') {
      state = customMode(mode);
      return;
    }
    state.aperture = view.aperture;
    state.shutter = view.shutter;
    state.iso = view.iso;
    state.mode = mode;
    state.presetId = null;
    if (mode === 'A+' || mode === 'P') {
      state.apertureAuto = true;
      state.shutterAuto = true;
      state.isoAuto = true;
    } else if (mode === 'Tv') {
      state.apertureAuto = true;
      state.shutterAuto = false;
      state.isoAuto = true;
    } else if (mode === 'Av') {
      state.apertureAuto = false;
      state.shutterAuto = true;
      state.isoAuto = true;
    } else if (mode === 'M') {
      state.apertureAuto = false;
      state.shutterAuto = false;
    } else {
      state.apertureAuto = view.apertureIsAuto;
      state.shutterAuto = view.shutterIsAuto;
      state.isoAuto = view.isoIsAuto;
    }
  }

  function commit(): void {
    state = normalize(state);
    saveSettings(state);
    paint();
  }

  function paint(): void {
    const view = derive(state);
    for (const dial of DIALS) press(`#${modeDomId(dial.id)}`, state.mode === dial.id);
    text('#mode-pill', state.mode);
    text('#mode-note', DIALS.find((dial) => dial.id === state.mode)?.note ?? '');
    text('#scene-pill', shield(view.sceneLabel));
    text(
      '#hud-exp',
      `${view.focal} mm · ${formatAperture(view.aperture)} · ${formatShutter(view.shutter)} · ISO ${formatIso(view.iso)}${view.isoIsAuto ? ' A' : ''}`,
    );
    const clamped = Math.max(-3, Math.min(3, view.meter));
    must<HTMLElement>(root, '#needle').style.left = `${((clamped + 3) / 6) * 100}%`;
    const meter = must<HTMLElement>(root, '#meter-val');
    meter.textContent = formatMeter(view.meter);
    meter.classList.toggle('off', Math.abs(view.meter) >= 0.7);

    const finder = must<HTMLElement>(root, '.finder');
    finder.style.setProperty('--b', view.look.b.toFixed(3));
    finder.style.setProperty('--c', view.look.c.toFixed(3));
    finder.style.setProperty('--sat', view.look.sat.toFixed(3));
    finder.style.setProperty('--veil', view.look.veil.toFixed(3));
    finder.style.setProperty('--clip', view.look.clip.toFixed(3));
    finder.style.setProperty('--shade', view.look.shade.toFixed(3));
    syncScene(svg, state);
    setBlur(svg, 'layer-far', view.blur.far);
    setBlur(svg, 'layer-mid', view.blur.mid);
    setBlur(svg, 'layer-fg', view.blur.fg);

    text('#near', formatMeters(view.near));
    text('#far', formatMeters(view.far));
    text('#dof', formatMeters(view.total));
    text('#hyper', formatMeters(view.hyperfocal));
    text('#equiv', formatEquiv(view.focal));

    const alerts = must<HTMLElement>(root, '#alerts');
    alerts.innerHTML = view.warnings
      .map((warning) => `<p class="alert ${warning.level}">${escapeHtml(warning.text)}</p>`)
      .join('');

    text('#tips-title', view.preset ? view.preset.title : 'Ajuste manual');
    text('#tips-1', view.preset ? view.preset.tips[0] : 'Se guarda en este teléfono.');
    text('#tips-2', view.preset?.tips[1] ?? '');

    press('[data-action="lens"][data-value="kit"]', state.lensId === 'kit');
    press('[data-action="lens"][data-value="tele"]', state.lensId === 'tele');
    text('#lens-note', view.lens.name);
    for (const scene of SCENES) press(`#light-${scene.id}`, state.scene === scene.id);
    for (const preset of PRESETS) press(`#preset-${preset.id}`, state.presetId === preset.id);

    text('#focal-val', `${view.focal} mm`);
    text('#focal-note', `Equivalente a ${formatEquiv(view.focal)} en full frame.`);
    text('#focal-min', String(view.lens.focalMin));
    text('#focal-max', String(view.lens.focalMax));
    setRange('focal', String(view.focal), String(view.lens.focalMax), String(view.lens.focalMin));
    disable('#focal-dec', view.focal <= view.lens.focalMin);
    disable('#focal-inc', view.focal >= view.lens.focalMax);

    const apIndex = Math.max(0, view.apertures.findIndex((value) => Math.abs(value - view.aperture) < 0.05));
    text('#ap-val', formatAperture(view.aperture));
    toggle('#ap-badge', view.apertureIsAuto);
    text('#ap-note', view.apertureIsAuto
      ? 'Auto · dentro del rango de este zoom.'
      : `En ${view.focal} mm la máxima es ${formatAperture(view.widest)} y la mínima ${formatAperture(view.smallest)}.`);
    text('#ap-min', formatAperture(view.widest));
    text('#ap-max', formatAperture(view.smallest));
    setRange('ap', String(apIndex), String(view.apertures.length - 1), '0');
    const apInput = must<HTMLInputElement>(root, '#ap');
    apInput.disabled = view.apertureIsAuto;
    must<HTMLElement>(root, '#card-ap').classList.toggle('is-locked', view.apertureIsAuto);
    disable('#ap-dec', view.apertureIsAuto || apIndex <= 0);
    disable('#ap-inc', view.apertureIsAuto || apIndex >= view.apertures.length - 1);
    toggle('#ap-lock', state.mode === 'Fv');
    press('#ap-auto', view.apertureIsAuto);
    press('#ap-fixed', !view.apertureIsAuto);

    const shutterIndex = nearestIndex(SHUTTERS, view.shutter);
    text('#shutter-val', formatShutter(view.shutter));
    toggle('#shutter-badge', view.shutterIsAuto);
    text('#shutter-note', shutterNote(state.mode, view.sceneLabel, view.shutterIsAuto));
    setRange('shutter', String(shutterIndex), String(SHUTTERS.length - 1), '0');
    const shutterInput = must<HTMLInputElement>(root, '#shutter');
    shutterInput.disabled = view.shutterIsAuto;
    must<HTMLElement>(root, '#card-shutter').classList.toggle('is-locked', view.shutterIsAuto);
    disable('#shutter-dec', view.shutterIsAuto || shutterIndex <= 0);
    disable('#shutter-inc', view.shutterIsAuto || shutterIndex >= SHUTTERS.length - 1);
    toggle('#shutter-lock', state.mode === 'Fv');
    press('#shutter-auto', view.shutterIsAuto);
    press('#shutter-fixed', !view.shutterIsAuto);

    const isoManualOk = state.mode === 'M' || state.mode === 'C1' || state.mode === 'C2' || state.mode === 'Fv';
    const isoList = view.isoIsAuto ? ISO_CAPS : ISOS;
    const isoIndex = nearestIndex(isoList, view.isoIsAuto ? state.isoMax : view.iso);
    text('#iso-val', formatIso(view.iso));
    toggle('#iso-badge', view.isoIsAuto);
    press('#iso-auto', view.isoIsAuto);
    press('#iso-manual', !view.isoIsAuto);
    disable('#iso-manual', !isoManualOk);
    text('#iso-note', view.isoIsAuto ? `Tope ${formatIso(state.isoMax)}. El número de arriba es el ISO que saldrá.` : '');
    text('#iso-min', view.isoIsAuto ? '200' : '100');
    text('#iso-max', '32000');
    setRange('iso', String(isoIndex), String(isoList.length - 1), '0');
    disable('#iso-dec', isoIndex <= 0);
    disable('#iso-inc', isoIndex >= isoList.length - 1);

    text('#dist-val', formatMeters(view.distance ?? Infinity));
    text('#dist-note', `Este objetivo enfoca desde ${formatMeters(view.mfd)}.`);
    const ends = distanceEnds(view.mfd);
    text('#dist-min', ends.min);
    text('#dist-max', ends.max);
    setRange('dist', String(distanceToSlider(view.distance, view.mfd)), '1000', '0');
    disable('#dist-dec', view.distance != null && view.distance <= view.mfd + 0.001);
    disable('#dist-inc', view.distance == null);
  }

  function setRange(id: string, value: string, max: string, min: string): void {
    const input = must<HTMLInputElement>(root, `#${id}`);
    input.min = min;
    input.max = max;
    input.setAttribute('aria-valuemin', min);
    input.setAttribute('aria-valuemax', max);
    input.setAttribute('aria-valuenow', value);
    if (origin === id) return;
    if (input.value !== value) input.value = value;
  }
}

function shell(): string {
  return `<div class="app">
    <header class="topbar">
      <div class="brand">
        <svg class="mark" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#c8102e"/>
          <circle cx="16" cy="16" r="6.5" fill="none" stroke="#fff" stroke-width="2"/>
          <path d="M16 6.2v2.4M16 23.4V25.8M6.2 16h2.4M23.4 16H25.8M8.6 8.6l1.7 1.7M21.7 21.7l1.7 1.7M23.4 8.6l-1.7 1.7M10.3 21.7l-1.7 1.7" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
        <div>
          <h1>Simulador R10</h1>
          <p>EOS R10 · APS-C</p>
        </div>
      </div>
    </header>
    <div class="dial" role="group" aria-label="Dial de modos">
      ${DIALS.map((dial) => `<button type="button" id="${modeDomId(dial.id)}" data-action="mode" data-value="${dial.id}" aria-label="${escapeHtml(dial.note)}">${dial.label}</button>`).join('')}
    </div>
    <p class="mode-note" id="mode-note"></p>
    <section class="finder" aria-label="Vista previa">
      <div class="scene-filter" id="scene-filter"></div>
      <div class="clip-high"></div>
      <div class="veil"></div>
      <div class="shade"></div>
      <div class="vignette"></div>
      <div class="finder-hud">
        <div class="pills">
          <span class="pill" id="mode-pill">M</span>
          <span class="pill" id="scene-pill">Sol fuerte</span>
        </div>
        <div class="hud-bottom">
          <div class="hud-exp" id="hud-exp"></div>
          <div class="meter" role="img" aria-label="Fotómetro de −3 a +3">
            <div class="meter-scale">
              <span>−3</span><span>−2</span><span>−1</span><span>0</span><span>+1</span><span>+2</span><span>+3</span>
              <i id="needle"></i>
            </div>
            <strong id="meter-val">0,0</strong>
          </div>
        </div>
      </div>
    </section>
    <section class="stats" aria-label="Profundidad de campo">
      ${stat('near', 'Cerca')}
      ${stat('far', 'Lejos')}
      ${stat('dof', 'PDC', 'Profundidad de campo')}
      ${stat('hyper', 'Hiperfocal')}
      ${stat('equiv', 'Equivalente')}
    </section>
    <div class="alerts" id="alerts" aria-live="polite"></div>
    <div class="tips" id="tips">
      <strong id="tips-title"></strong>
      <p id="tips-1"></p>
      <p id="tips-2"></p>
    </div>
    <div class="deck">
      <section class="card">
        <div class="lens-head"><span class="card-label">Objetivo</span></div>
        <div class="lens-row">
          <button type="button" class="lens" data-action="lens" data-value="kit"><b>RF-S 18-45</b><span>IS · f/4.5–6.3</span></button>
          <button type="button" class="lens" data-action="lens" data-value="tele"><b>RF 75-300</b><span>sin IS · f/4–5.6</span></button>
        </div>
        <p class="note" id="lens-note"></p>
      </section>
      ${sliderCard('focal', 'Focal', 'Distancia focal')}
      ${sliderCard('dist', 'Distancia', 'Distancia de enfoque')}
      <div class="card" id="card-dist-actions">
        <div class="split">
          <button type="button" data-action="hyperfocal">Hiperfocal</button>
          <button type="button" data-action="infinity" aria-label="Enfocar a infinito">∞</button>
        </div>
      </div>
      <section class="card">
        <span class="card-label">Luz de la escena</span>
        <div class="lights" role="group" aria-label="Luz de la escena">
          ${SCENES.map((scene) => `<button type="button" class="light" id="light-${scene.id}" data-action="light" data-value="${scene.id}" aria-label="${escapeHtml(scene.label)}"><span class="light-ico" aria-hidden="true">${LIGHT_ICON[scene.id]}</span><span>${shield(scene.short)}</span></button>`).join('')}
        </div>
      </section>
      ${sliderCard('ap', 'Abertura', 'Abertura', true)}
      ${sliderCard('shutter', 'Velocidad', 'Velocidad de obturación', true)}
      <section class="card" id="card-iso">
        <div class="ctrl-head">
          <span class="ctrl-label" id="iso-label">ISO</span>
          <span class="ctrl-value"><span id="iso-val"></span><i class="badge" id="iso-badge">Auto</i></span>
        </div>
        <div class="seg" role="group" aria-label="ISO automático o manual">
          <button type="button" id="iso-auto" data-action="iso-mode" data-value="auto">Auto</button>
          <button type="button" id="iso-manual" data-action="iso-mode" data-value="manual">Manual</button>
        </div>
        <div class="ctrl-row">
          <button type="button" class="step" id="iso-dec" data-action="step" data-key="iso" data-dir="-1" aria-label="Menos ISO">−</button>
          <input id="iso" type="range" min="0" max="1" step="1" aria-labelledby="iso-label"/>
          <button type="button" class="step" id="iso-inc" data-action="step" data-key="iso" data-dir="1" aria-label="Más ISO">+</button>
        </div>
        <div class="ends"><span id="iso-min">100</span><span id="iso-max">32000</span></div>
        <p class="note" id="iso-note"></p>
      </section>
      <p class="foot">CoC 0,019 mm · recorte 1,6× · el cuerpo no tiene IBIS. La luz «Noche» es cielo estrellado. <span id="build">v2</span></p>
    </div>
    <nav class="presets" aria-label="Preajustes">
      ${PRESETS.map((preset) => `<button type="button" class="preset" id="preset-${preset.id}" data-action="preset" data-id="${preset.id}" aria-label="${escapeHtml(preset.title)}">${shield(preset.label)}</button>`).join('')}
    </nav>
  </div>`;
}

function stat(id: string, label: string, title?: string): string {
  return `<div class="stat"${title ? ` title="${title}"` : ''}><span>${label}</span><b id="${id}">—</b></div>`;
}

function sliderCard(id: string, label: string, aria: string, fvToggle = false): string {
  const badge = id === 'focal' || id === 'dist' ? '' : `<i class="badge" id="${id}-badge">Auto</i>`;
  const lock = fvToggle
    ? `<div class="seg" id="${id}-lock" hidden>
        <button type="button" id="${id}-auto" data-action="param-mode" data-key="${id}" data-value="auto">Auto</button>
        <button type="button" id="${id}-fixed" data-action="param-mode" data-key="${id}" data-value="fixed">Fijo</button>
      </div>`
    : '';
  return `<section class="card" id="card-${id}">
    <div class="ctrl-head">
      <span class="ctrl-label" id="${id}-label">${label}</span>
      <span class="ctrl-value"><span id="${id}-val"></span>${badge}</span>
    </div>
    ${lock}
    <div class="ctrl-row">
      <button type="button" class="step" id="${id}-dec" data-action="step" data-key="${id}" data-dir="-1" aria-label="Bajar ${label}">−</button>
      <input id="${id}" type="range" min="0" max="1" step="1" aria-label="${aria}"/>
      <button type="button" class="step" id="${id}-inc" data-action="step" data-key="${id}" data-dir="1" aria-label="Subir ${label}">+</button>
    </div>
    <div class="ends"><span id="${id}-min"></span><span id="${id}-max"></span></div>
    <p class="note" id="${id}-note"></p>
  </section>`;
}

function modeDomId(id: Mode): string {
  return `mode-${id === 'A+' ? 'aplus' : id}`;
}

function shutterNote(mode: Mode, sceneLabel: string, auto: boolean): string {
  if (!auto) return '';
  if (mode === 'Tv') return '';
  if (mode === 'A+') return `A+ la calcula para «${sceneLabel}».`;
  if (mode === 'P') return `P la empareja con la abertura para «${sceneLabel}».`;
  return `Auto para «${sceneLabel}».`;
}

function syncScene(svg: SVGSVGElement, state: Settings): void {
  svg.dataset.light = state.scene;
  const indoor = state.scene === 'interior';
  const outdoor = !indoor;
  const motif = state.motif;
  show(svg, 'sun', outdoor && (state.scene === 'sol' || state.scene === 'atardecer'));
  show(svg, 'clouds-few', outdoor && state.scene === 'sol');
  show(svg, 'clouds-lots', outdoor && (state.scene === 'nublado' || state.scene === 'sombra'));
  show(svg, 'stars', outdoor && state.scene === 'noche');
  show(svg, 'moon', outdoor && state.scene === 'noche');
  show(svg, 'mountains', outdoor && motif !== 'objeto');
  show(svg, 'ground', outdoor && motif !== 'objeto');
  show(svg, 'town', outdoor && motif !== 'objeto');
  show(svg, 'trees', outdoor && motif !== 'objeto' && motif !== 'motor');
  show(svg, 'road-far', outdoor && motif === 'motor');
  show(svg, 'wall', outdoor && motif === 'objeto');
  show(svg, 'room', indoor);
  show(svg, 'window-view', indoor);
  show(svg, 'fg-bushes', outdoor && motif !== 'motor' && motif !== 'objeto');
  show(svg, 'fg-barrier', outdoor && motif === 'motor');
  show(svg, 'fg-table', indoor);
  const subject = indoor
    ? motif === 'objeto'
      ? 'objeto'
      : 'interior'
    : motif === 'estrellas'
      ? 'viaje'
      : motif === 'interior'
        ? 'calle'
        : motif;
  for (const id of ['retrato', 'calle', 'viaje', 'motor', 'objeto', 'interior']) {
    show(svg, `sub-${id}`, id === subject);
  }
  const disc = svg.querySelector('#sun-disc');
  const halo = svg.querySelector('#sun-halo');
  if (state.scene === 'atardecer') {
    moveSun(disc, halo, '78', '124', '22', '46');
  } else {
    moveSun(disc, halo, '312', '46', '16', '34');
  }
}

function moveSun(disc: Element | null, halo: Element | null, x: string, y: string, r: string, haloR: string): void {
  disc?.setAttribute('cx', x);
  disc?.setAttribute('cy', y);
  disc?.setAttribute('r', r);
  halo?.setAttribute('cx', x);
  halo?.setAttribute('cy', y);
  halo?.setAttribute('r', haloR);
}

function show(svg: SVGSVGElement, id: string, on: boolean): void {
  const el = svg.querySelector<SVGElement>(`#${id}`);
  if (!el) return;
  el.toggleAttribute('hidden', !on);
  el.style.display = on ? '' : 'none';
}

function setBlur(svg: SVGSVGElement, layerId: string, sigma: number): void {
  const layer = svg.querySelector(`#${layerId}`);
  if (!layer) return;
  const filter = layer.getAttribute('data-filter');
  const gauss = layer.getAttribute('data-gauss');
  if (!filter || !gauss) return;
  if (sigma < 0.2) {
    layer.removeAttribute('filter');
    return;
  }
  layer.setAttribute('filter', `url(#${filter})`);
  svg.querySelector(`#${gauss}`)?.setAttribute('stdDeviation', sigma.toFixed(2));
}

function isScene(value: string | undefined): value is SceneId {
  return SCENES.some((scene) => scene.id === value);
}

function clampIndex(index: number, length: number): number {
  return Math.min(length - 1, Math.max(0, index));
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

function must<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`No está ${selector}`);
  return found;
}

function text(rootSelector: string, value: string, root: ParentNode = document): void {
  const node = root.querySelector(rootSelector);
  if (node) node.textContent = value;
}

function press(selector: string, on: boolean, root: ParentNode = document): void {
  const node = root.querySelector<HTMLElement>(selector);
  if (!node) return;
  node.classList.toggle('is-on', on);
  node.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function toggle(selector: string, on: boolean, root: ParentNode = document): void {
  const node = root.querySelector<HTMLElement>(selector);
  if (!node) return;
  node.hidden = !on;
}

function disable(selector: string, disabled: boolean, root: ParentNode = document): void {
  const node = root.querySelector<HTMLButtonElement>(selector);
  if (node) node.disabled = disabled;
}
