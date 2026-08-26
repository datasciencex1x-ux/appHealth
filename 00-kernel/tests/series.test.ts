import { describe, expect, it } from 'vitest';
import {
  construirSerie,
  huecos,
  mediaDeclarada,
  MetodosMezcladosError,
  METODOS,
  resumir,
  segmentos,
  valorDe,
  type Medicion,
  type PuntoSerie,
} from '@ah/kernel';

const medicion = (fecha: string, valor: number | null, extra: Partial<Medicion> = {}): Medicion => ({
  id: `m-${fecha}`,
  sujetoId: 'atl-001',
  dominio: 'K',
  variable: 'ferritina',
  valor,
  unidad: 'ng/mL',
  metodo: METODOS.laboratorio,
  origen: 'manual',
  confianza: 'alta',
  autorId: 'med-001',
  fechaMedicion: `${fecha}T08:00:00Z`,
  fechaRegistro: `${fecha}T09:00:00Z`,
  versionEsquema: '1.0.0',
  ...extra,
});

const punto = (t: string, valor: number | null): PuntoSerie => ({
  t,
  medicion: valor === null ? null : medicion(t, valor),
  interpolado: false,
});

describe('construirSerie · RF-KRN-009, RF-CMP-009, §2.2, §2.3', () => {
  it('emite un hueco explícito por cada fecha sin medición', () => {
    const { serie } = construirSerie([medicion('2026-01-01', 42), medicion('2026-01-04', 51)], {
      fechas: ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04'],
      pregunta: '¿cómo evoluciona la ferritina?',
    });
    expect(serie.puntos).toHaveLength(4);
    expect(serie.puntos[1]?.medicion).toBeNull();
    expect(serie.puntos[2]?.medicion).toBeNull();
    // Un hueco NUNCA se representa con cero.
    // invariante-ok: la sustitucion por 'hueco' es la asercion misma del test, no una representacion de interfaz.
    expect(serie.puntos.map((p) => p.medicion?.valor ?? 'hueco')).toEqual([42, 'hueco', 'hueco', 51]);
  });

  it('ningún punto puede declararse interpolado', () => {
    const { serie } = construirSerie([medicion('2026-01-01', 42)], {
      fechas: ['2026-01-01'],
      pregunta: 'p',
    });
    expect(serie.puntos.every((p) => p.interpolado === false)).toBe(true);
  });

  it('bloquea por código la mezcla de métodos en una misma serie', () => {
    expect(() =>
      construirSerie(
        [
          medicion('2026-01-01', 42, { metodo: METODOS.dxa }),
          medicion('2026-01-02', 43, { metodo: METODOS.bia }),
        ],
        { fechas: ['2026-01-01', '2026-01-02'], pregunta: 'p' },
      ),
    ).toThrow(MetodosMezcladosError);
  });

  it('distingue dos sitios de NIRS como métodos distintos', () => {
    expect(() =>
      construirSerie(
        [
          medicion('2026-01-01', 62, { metodo: METODOS.nirsVlDistal }),
          medicion('2026-01-02', 64, { metodo: METODOS.nirsVlProximal }),
        ],
        { fechas: ['2026-01-01', '2026-01-02'], pregunta: 'p' },
      ),
    ).toThrow(MetodosMezcladosError);
  });

  it('excluye de la serie longitudinal los puntos de baja confianza, sin perderlos', () => {
    const { serie, bajaConfianza } = construirSerie(
      [
        medicion('2026-01-01', 42),
        medicion('2026-01-02', 999, { confianza: 'baja' }),
        medicion('2026-01-03', 45),
      ],
      { fechas: ['2026-01-01', '2026-01-02', '2026-01-03'], pregunta: 'p' },
    );
    expect(serie.puntos[1]?.medicion).toBeNull();
    expect(bajaConfianza).toHaveLength(1);
    expect(bajaConfianza[0]?.valor).toBe(999);
  });

  it('una enmienda posterior sustituye a la medición enmendada en la vista', () => {
    const original = medicion('2026-01-01', 61);
    const enmienda = medicion('2026-01-01', 84, {
      id: 'enm-1',
      enmiendaDe: original.id,
      fechaRegistro: '2026-01-04T10:00:00Z',
    });
    const { serie } = construirSerie([original, enmienda], {
      fechas: ['2026-01-01'],
      pregunta: 'p',
    });
    expect(serie.puntos[0]?.medicion?.valor).toBe(84);
    expect(serie.puntos[0]?.medicion?.enmiendaDe).toBe(original.id);
  });
});

describe('segmentos · garantía estructural del hueco', () => {
  it('un null intermedio parte la serie en dos tramos', () => {
    const p = [punto('2026-01-01', 10), punto('2026-01-02', null), punto('2026-01-03', 12)];
    expect(segmentos(p)).toHaveLength(2);
  });

  it('sin huecos hay un solo tramo', () => {
    expect(segmentos([punto('2026-01-01', 10), punto('2026-01-02', 11)])).toHaveLength(1);
  });

  it('dos huecos producen tres tramos', () => {
    const p = [
      punto('2026-01-01', 10),
      punto('2026-01-02', null),
      punto('2026-01-03', 12),
      punto('2026-01-04', null),
      punto('2026-01-05', 14),
    ];
    expect(segmentos(p)).toHaveLength(3);
  });
});

describe('huecos', () => {
  it('agrupa las ausencias consecutivas y las cuenta', () => {
    const p = [
      punto('2026-01-01', 10),
      punto('2026-01-02', null),
      punto('2026-01-03', null),
      punto('2026-01-04', 12),
    ];
    expect(huecos(p)).toEqual([{ desde: '2026-01-02', hasta: '2026-01-03', n: 2 }]);
  });
});

describe('valorDe', () => {
  it('lanza sobre un hueco en lugar de devolver cero', () => {
    expect(() => valorDe(punto('2026-01-02', null))).toThrow(/hueco/);
  });
});

describe('mediaDeclarada · §2.3', () => {
  it('declara sobre cuántos puntos se calcula y no promedia los huecos como cero', () => {
    const p = [punto('2026-01-01', 10), punto('2026-01-02', null), punto('2026-01-03', 20)];
    expect(mediaDeclarada(p)).toEqual({ media: 15, n: 2, deTotal: 3 });
  });

  it('sin ningún valor, la media es null y no cero', () => {
    expect(mediaDeclarada([punto('2026-01-01', null)]).media).toBeNull();
  });
});

describe('resumir', () => {
  it('cuenta medidos, huecos y ausencias declaradas', () => {
    const { serie, bajaConfianza } = construirSerie(
      [
        medicion('2026-01-01', 42),
        medicion('2026-01-02', null, { ausenciaDeclarada: { motivo: 'piscina' } }),
        medicion('2026-01-03', 44, { confianza: 'baja' }),
      ],
      { fechas: ['2026-01-01', '2026-01-02', '2026-01-03'], pregunta: 'p' },
    );
    const r = resumir(serie, bajaConfianza);
    expect(r.medidos).toBe(1);
    expect(r.huecos).toBe(2);
    expect(r.bajaConfianza).toBe(1);
    expect(r.ausenciasDeclaradas).toBe(1);
  });
});
