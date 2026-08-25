import { describe, expect, it } from 'vitest';
import {
  compararMediciones,
  dividir,
  escalar,
  ic95,
  lineal,
  METODOS,
  multiplicar,
  sumar,
  umbralDeteccion,
  type Magnitud,
  type Medicion,
} from '@ah/kernel';

const m = (valor: number | null, extra: Partial<Medicion> = {}): Medicion => ({
  id: `m-${valor}`,
  sujetoId: 'atl-001',
  dominio: 'C',
  variable: 'ffm',
  valor,
  unidad: 'kg',
  metodo: METODOS.dxa,
  origen: 'dispositivo',
  confianza: 'alta',
  autorId: 'nut-001',
  fechaMedicion: '2026-01-01T09:00:00Z',
  fechaRegistro: '2026-01-01T09:00:00Z',
  versionEsquema: '1.0.0',
  incertidumbre: { etm: 0.32, fuenteEtm: 'ETM in vivo del equipo' },
  ...extra,
});

describe('compararMediciones · RF-KRN-008', () => {
  it('una diferencia por debajo del ETM no se presenta como cambio', () => {
    const r = compararMediciones(m(42.8), m(43.0));
    expect(r.tipo).toBe('sin_cambio_detectable');
    if (r.tipo === 'sin_cambio_detectable') {
      expect(r.umbral).toBe(0.32);
      expect(Math.abs(r.delta)).toBeLessThan(r.umbral);
    }
  });

  it('una diferencia por encima del ETM sí es un cambio, con su dirección', () => {
    const r = compararMediciones(m(42.8), m(44.1));
    expect(r.tipo).toBe('cambio');
    if (r.tipo === 'cambio') {
      expect(r.direccion).toBe('sube');
      expect(r.delta).toBeCloseTo(1.3, 5);
    }
  });

  it('métodos distintos no se restan: se declara la incomparabilidad', () => {
    const r = compararMediciones(m(42.8), m(43.7, { metodo: METODOS.bia }));
    expect(r.tipo).toBe('incomparable');
    if (r.tipo === 'incomparable') {
      expect(r.metodoA.id).not.toBe(r.metodoB.id);
    }
  });

  it('el mismo id de método con sitio distinto tampoco es comparable', () => {
    const r = compararMediciones(
      m(62, { metodo: METODOS.nirsVlDistal }),
      m(64, { metodo: METODOS.nirsVlProximal }),
    );
    expect(r.tipo).toBe('incomparable');
  });

  it('un valor nulo no genera delta', () => {
    expect(compararMediciones(m(42.8), m(null)).tipo).toBe('sin_dato');
    expect(compararMediciones(null, m(42.8)).tipo).toBe('sin_dato');
  });

  it('sin ETM recurre al CV del instrumento y lo declara', () => {
    const sinEtm = { incertidumbre: { cvPorcentual: 2 } } as Partial<Medicion>;
    const { umbral, fuente } = umbralDeteccion(m(100, sinEtm), m(101, sinEtm));
    expect(umbral).toBeCloseTo(2.02, 2);
    expect(fuente).toMatch(/CV/);
  });

  it('sin ETM ni CV no afirma que el cambio supere el error de medida', () => {
    const sin = { incertidumbre: undefined } as Partial<Medicion>;
    const r = compararMediciones(m(42.8, sin), m(44.1, sin));
    expect(r.tipo).toBe('cambio');
    if (r.tipo === 'cambio') expect(r.umbral).toBeNull();
  });
});

describe('propagación de incertidumbre · RF-NUT-003', () => {
  const a: Magnitud = { valor: 100, u: 3, unidad: 'kcal', etiqueta: 'a' };
  const b: Magnitud = { valor: 200, u: 4, unidad: 'kcal', etiqueta: 'b' };

  it('la suma combina incertidumbres en cuadratura, no linealmente', () => {
    const s = sumar(a, b);
    expect(s.valor).toBe(300);
    expect(s.u).toBeCloseTo(5, 6); // sqrt(9+16)
  });

  it('el escalado multiplica valor e incertidumbre', () => {
    expect(escalar(a, 2)).toMatchObject({ valor: 200, u: 6 });
  });

  it('el producto combina incertidumbres relativas', () => {
    const p = multiplicar(a, b, 'kcal', 'p');
    expect(p.valor).toBe(20000);
    expect(p.u / p.valor).toBeCloseTo(Math.sqrt(0.03 ** 2 + 0.02 ** 2), 6);
  });

  it('el cociente propaga y la disponibilidad energética hereda el error de la FFM', () => {
    const ingesta: Magnitud = { valor: 2400, u: 180, unidad: 'kcal', etiqueta: 'ingesta' };
    const ffm: Magnitud = { valor: 42.8, u: 0.32, unidad: 'kg', etiqueta: 'FFM medida' };
    const ea = dividir(ingesta, ffm, 'kcal/kg FFM', 'disponibilidad energética');
    expect(ea.valor).toBeCloseTo(56.07, 2);
    expect(ea.u).toBeGreaterThan(0);
    const [lo, hi] = ic95(ea);
    expect(lo).toBeLessThan(ea.valor);
    expect(hi).toBeGreaterThan(ea.valor);
  });

  it('la función lineal solo propaga el error de la entrada', () => {
    const ffm: Magnitud = { valor: 42.8, u: 0.32, unidad: 'kg', etiqueta: 'FFM' };
    // Cunningham: GER = 500 + 22 x FFM
    const ger = lineal(ffm, 22, 500, 'kcal', 'GER Cunningham');
    expect(ger.valor).toBeCloseTo(1441.6, 1);
    expect(ger.u).toBeCloseTo(7.04, 2);
  });
});
