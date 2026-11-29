import { describe, expect, it } from 'vitest';
import { derive } from './lib/derive';
import { widestKit, widestTele } from './lib/gear';
import { normalize } from './lib/normalize';
import { circleOfConfusionMm, depthOfField } from './lib/optics';
import { customMode, presetSettings } from './lib/presets';
import { shield } from './lib/shield';
import { SHUTTERS } from './lib/stops';
import { formatMeters, formatShutter } from './lib/format';

describe('pasos de obturación', () => {
  it('van de lenta a rápida sin repetir', () => {
    for (let i = 1; i < SHUTTERS.length; i += 1) {
      expect(SHUTTERS[i]).toBeLessThan(SHUTTERS[i - 1]);
    }
  });
});

describe('aberturas de los zooms', () => {
  it('el 18-45 cierra por tramos como la cámara', () => {
    expect(widestKit(18)).toBe(4.5);
    expect(widestKit(21)).toBe(4.5);
    expect(widestKit(22)).toBe(5);
    expect(widestKit(29)).toBe(5);
    expect(widestKit(30)).toBe(5.6);
    expect(widestKit(36)).toBe(5.6);
    expect(widestKit(37)).toBe(6.3);
    expect(widestKit(45)).toBe(6.3);
  });

  it('el 75-300 abre f/4 en corto y f/5.6 en 300', () => {
    expect(widestTele(75)).toBe(4);
    expect(widestTele(89)).toBe(4);
    expect(widestTele(100)).toBe(4.5);
    expect(widestTele(135)).toBe(4.5);
    expect(widestTele(200)).toBe(5);
    expect(widestTele(300)).toBe(5.6);
  });

  it('no deja pasar de la máxima ni de la mínima del objetivo', () => {
    const kit = normalize({ ...presetSettings('calle'), focal: 45, aperture: 4.5, presetId: null });
    expect(kit.focal).toBe(45);
    expect(kit.aperture).toBe(6.3);
    expect(normalize({ ...presetSettings('calle'), aperture: 32 }).aperture).toBe(22);
    const tele = normalize({ ...presetSettings('motor'), focal: 24, aperture: 2, presetId: null });
    expect(tele.focal).toBe(75);
    expect(tele.aperture).toBe(4);
    expect(normalize({ ...presetSettings('motor'), aperture: 40 }).aperture).toBe(32);
  });
});

describe('profundidad de campo', () => {
  it('calcula hiperfocal, cerca y lejos', () => {
    const dof = depthOfField(50, 8, 5);
    expect(dof.hyperfocal).toBeCloseTo(16.497, 2);
    expect(dof.near).toBeCloseTo(3.84, 1);
    expect(dof.far).toBeCloseTo(7.15, 1);
    expect(dof.total).toBeGreaterThan(3);
    expect(dof.total).toBeLessThan(3.5);
  });

  it('el círculo de confusión en el límite cercano es el del sensor', () => {
    const dof = depthOfField(50, 8, 5);
    const coc = circleOfConfusionMm(50, 8, 5, dof.near);
    expect(coc).toBeGreaterThan(0.016);
    expect(coc).toBeLessThan(0.022);
  });

  it('enfocado a la hiperfocal, el fondo es infinito', () => {
    const viaje = derive(presetSettings('viaje'));
    expect(viaje.far).toBe(Infinity);
    expect(viaje.near).toBeCloseTo(viaje.hyperfocal / 2, 2);
    expect(viaje.equivalent).toBeCloseTo(28.8, 5);
  });

  it('a infinito el límite cercano es la hiperfocal', () => {
    const stars = derive(presetSettings('estrellas'));
    expect(stars.distance).toBeNull();
    expect(stars.near).toBeCloseTo(stars.hyperfocal, 2);
    expect(stars.far).toBe(Infinity);
  });
});

describe('exposición y preajustes', () => {
  it('C1 de motor es manual, 1/1000, f/5.6 e ISO Auto con tope 6400', () => {
    const motor = derive(presetSettings('motor'));
    expect(motor.settings.mode).toBe('M');
    expect(motor.settings.lensId).toBe('tele');
    expect(motor.focal).toBe(200);
    expect(motor.aperture).toBe(5.6);
    expect(motor.shutter).toBeCloseTo(1 / 1000, 6);
    expect(motor.settings.isoAuto).toBe(true);
    expect(motor.settings.isoMax).toBe(6400);
    expect(motor.iso).toBe(100);
    expect(Math.abs(motor.meter)).toBeLessThan(0.2);
    expect(motor.warnings.some((warning) => warning.level === 'bad')).toBe(false);
  });

  it('sube el ISO si la misma velocidad se queda corta de luz', () => {
    const cloudy = derive(
      normalize({
        ...presetSettings('motor'),
        scene: 'nublado',
        presetId: null,
      }),
    );
    expect(cloudy.iso).toBe(400);
    expect(Math.abs(cloudy.meter)).toBeLessThan(0.25);
  });

  it('C2 de fotogrametría es 45 mm, f/8, 1/125 e ISO 100', () => {
    const scan = derive(presetSettings('fotogrametria'));
    expect(scan.settings.lensId).toBe('kit');
    expect(scan.focal).toBe(45);
    expect(scan.aperture).toBe(8);
    expect(scan.shutter).toBeCloseTo(1 / 125, 6);
    expect(scan.iso).toBe(100);
    expect(scan.settings.isoAuto).toBe(false);
    expect(scan.settings.mode).toBe('M');
    expect(Math.abs(scan.meter)).toBeLessThan(0.2);
  });

  it('Av en sol a f/8 se queda en ISO 100 y alrededor de 1/500', () => {
    const street = derive(presetSettings('calle'));
    expect(street.settings.mode).toBe('Av');
    expect(street.iso).toBe(100);
    expect(street.shutter).toBeGreaterThanOrEqual(1 / 800);
    expect(street.shutter).toBeLessThanOrEqual(1 / 400);
    expect(Math.abs(street.meter)).toBeLessThan(0.35);
  });

  it('el retrato en sombra no avisa de trepidación', () => {
    const portrait = derive(presetSettings('retrato'));
    expect(portrait.focal).toBe(85);
    expect(portrait.aperture).toBe(4);
    expect(Math.abs(portrait.meter)).toBeLessThan(0.35);
    expect(portrait.warnings.some((warning) => warning.level === 'bad')).toBe(false);
    expect(portrait.blur.mid).toBeGreaterThan(4);
  });

  it('15 s a 18 mm pide trípode y las estrellas quedan dentro de la regla 500', () => {
    const stars = derive(presetSettings('estrellas'));
    expect(stars.shutter).toBe(15);
    expect(stars.iso).toBe(3200);
    expect(stars.aperture).toBe(4.5);
    const text = stars.warnings.map((warning) => warning.text).join(' ');
    expect(text).toMatch(/trípode/i);
    expect(text).not.toMatch(/regla 500/);
    expect(Math.abs(stars.meter)).toBeLessThan(0.25);
  });

  it('alargar más de la regla 500 avisa de trazas', () => {
    const trailing = derive(normalize({ ...presetSettings('estrellas'), shutter: 30, presetId: null }));
    expect(trailing.warnings.map((warning) => warning.text).join(' ')).toMatch(/regla 500/);
  });

  it('1/125 en el 200 mm avisa de trepidación y 1/1000 no', () => {
    const slow = derive(normalize({ ...presetSettings('motor'), shutter: 1 / 125, isoAuto: false, iso: 100, presetId: null }));
    expect(slow.warnings.map((warning) => warning.text).join(' ')).toMatch(/Trepidación/);
  });

  it('el IS del 18-45 cubre una velocidad que a pulso sería lenta', () => {
    const held = derive(
      normalize({
        ...presetSettings('interior'),
        shutter: 1 / 8,
        iso: 100,
        presetId: null,
      }),
    );
    expect(held.warnings.some((warning) => warning.level === 'good' && warning.text.includes('IS'))).toBe(true);
    expect(held.warnings.some((warning) => warning.level === 'bad' && warning.text.includes('Trepidación'))).toBe(false);
  });

  it('el interior a 1/60 avisa de gente movida', () => {
    const indoor = derive(presetSettings('interior'));
    expect(indoor.shutter).toBeCloseTo(1 / 60, 5);
    expect(indoor.warnings.map((warning) => warning.text).join(' ')).toMatch(/paso/);
    expect(Math.abs(indoor.meter)).toBeLessThan(0.25);
  });
});

describe('formato', () => {
  it('escribe velocidades y distancias como en la cámara', () => {
    expect(formatShutter(15)).toBe('15″');
    expect(formatShutter(0.3)).toBe('0,3″');
    expect(formatShutter(1 / 1000)).toBe('1/1000');
    expect(formatShutter(1 / 4)).toBe('1/4');
    expect(formatMeters(0.104)).toBe('10 cm');
    expect(formatMeters(2.15)).toBe('2,15 m');
    expect(formatMeters(Infinity)).toBe('∞');
  });

  it('rompe Sol y Calle para que iOS no los mande a Mapas', () => {
    expect(shield('Sol')).toBe('S\u200bol');
    expect(shield('Sol fuerte')).toBe('S\u200bol fuerte');
    expect(shield('Calle')).toBe('C\u200balle');
    expect(shield('Nublado')).toBe('Nublado');
    expect(shield('Noche')).toBe('Noche');
  });
});

describe('dial de la R10', () => {
  it('P en sol deja el fotómetro cerca de cero con ISO bajo', () => {
    const program = derive({ ...presetSettings('viaje'), mode: 'P', apertureAuto: true, shutterAuto: true, isoAuto: true, presetId: null });
    expect(program.apertureIsAuto).toBe(true);
    expect(program.shutterIsAuto).toBe(true);
    expect(program.iso).toBe(100);
    expect(Math.abs(program.meter)).toBeLessThan(0.35);
    expect(program.aperture).toBeGreaterThanOrEqual(4.5);
    expect(program.aperture).toBeLessThanOrEqual(22);
  });

  it('Tv a 1/1000 en sol calcula una abertura útil', () => {
    const tv = derive({
      ...presetSettings('calle'),
      mode: 'Tv',
      shutter: 1 / 1000,
      apertureAuto: true,
      shutterAuto: false,
      isoAuto: true,
      presetId: null,
    });
    expect(tv.shutter).toBeCloseTo(1 / 1000, 6);
    expect(tv.aperture).toBe(5.6);
    expect(tv.iso).toBe(100);
    expect(Math.abs(tv.meter)).toBeLessThan(0.25);
  });

  it('A+ en sombra busca una velocidad más rápida que P', () => {
    const base = { ...presetSettings('viaje'), scene: 'sombra' as const, presetId: null, apertureAuto: true, shutterAuto: true, isoAuto: true };
    const program = derive({ ...base, mode: 'P' });
    const auto = derive({ ...base, mode: 'A+' });
    expect(auto.shutter).toBeLessThanOrEqual(program.shutter);
    expect(Math.abs(auto.meter)).toBeLessThan(0.35);
  });

  it('Fv con todo fijo respeta los tres valores', () => {
    const flex = derive({
      ...presetSettings('fotogrametria'),
      mode: 'Fv',
      apertureAuto: false,
      shutterAuto: false,
      isoAuto: false,
      presetId: null,
    });
    expect(flex.aperture).toBe(8);
    expect(flex.shutter).toBeCloseTo(1 / 125, 6);
    expect(flex.iso).toBe(100);
  });

  it('C1 carga el modo de motor y C2 el de fotogrametría', () => {
    const c1 = derive(customMode('C1'));
    expect(c1.settings.mode).toBe('C1');
    expect(c1.settings.lensId).toBe('tele');
    expect(c1.aperture).toBe(5.6);
    expect(c1.shutter).toBeCloseTo(1 / 1000, 6);
    expect(c1.settings.isoAuto).toBe(true);
    expect(c1.settings.isoMax).toBe(6400);
    expect(c1.iso).toBe(100);
    const c2 = derive(customMode('C2'));
    expect(c2.settings.mode).toBe('C2');
    expect(c2.settings.lensId).toBe('kit');
    expect(c2.focal).toBe(45);
    expect(c2.aperture).toBe(8);
    expect(c2.shutter).toBeCloseTo(1 / 125, 6);
    expect(c2.iso).toBe(100);
    expect(c2.isoIsAuto).toBe(false);
  });
});
