import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  METODOS,
  almacenPermisos,
  almacenSujeto,
  bandaIndividual,
  clasificarContraBanda,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
  type Medicion,
  type PuntoSerie,
} from '@ah/kernel';
import {
  ECUACIONES_RM,
  ETIQUETA_ACWR,
  LIMITACIONES_ACWR,
  PROTOCOLOS,
  PaginaRendimiento,
  ajustarPerfilFv,
  calcularAcwr,
  compararPlan,
  estimarRm,
  evaluarAsimetria,
  monotonia,
  strain,
} from '@ah/rendimiento';

const punto = (t: string, valor: number | null): PuntoSerie => ({
  t,
  medicion:
    valor === null
      ? null
      : ({
          id: `m-${t}`,
          sujetoId: 'atl-002',
          dominio: 'R',
          variable: 'srpe',
          valor,
          unidad: 'ua',
          metodo: METODOS.srpe,
          origen: 'manual',
          confianza: 'alta',
          autorId: 'atl-002',
          fechaMedicion: `${t}T20:00:00Z`,
          fechaRegistro: `${t}T20:00:00Z`,
          versionEsquema: '1.0.0',
        } satisfies Medicion),
  interpolado: false,
});

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaRendimiento />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  window.history.replaceState({}, '', '/rend');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -90), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-002');
  almacenPermisos.getState().setTitular('atl-002');
  almacenPermisos.getState().setRolActivo('entrenador');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-002'));
});

/* ================================================================== */
describe('1RM estimado · RF-REN-003', () => {
  it('viaja siempre con su error y se declara como estimación', () => {
    const r = estimarRm(100, 5, ECUACIONES_RM[0]!);
    expect(r.tipo).toBe('estimado');
    if (r.tipo === 'estimado') {
      expect(r.magnitud.valor).toBeCloseTo(116.67, 1);
      expect(r.magnitud.u).toBeGreaterThan(0);
      expect(r.supuestos.join(' ')).toMatch(/ESTIMACIÓN/);
    }
  });

  it('fuera del rango de repeticiones no calcula', () => {
    expect(estimarRm(100, 18, ECUACIONES_RM[0]!).tipo).toBe('fuera_de_rango');
  });

  it('dos ecuaciones distintas dan valores distintos y se declara que no se promedian', () => {
    const a = estimarRm(100, 5, ECUACIONES_RM[0]!);
    const b = estimarRm(100, 5, ECUACIONES_RM[1]!);
    if (a.tipo === 'estimado' && b.tipo === 'estimado') {
      expect(a.magnitud.valor).not.toBeCloseTo(b.magnitud.valor, 3);
      expect(a.supuestos.join(' ')).toMatch(/no se promedian/);
    }
  });
});

/* ================================================================== */
describe('asimetría · RF-REN-007', () => {
  it('por debajo del error del test NO es un hallazgo', () => {
    const r = evaluarAsimetria(100, 102, 3.2, 'ETM del test');
    expect(r.tipo).toBe('por_debajo_del_error');
    if (r.tipo === 'por_debajo_del_error') expect(r.texto).toMatch(/no se presenta como hallazgo/);
  });

  it('por encima del error sí lo es, y declara el lado', () => {
    const r = evaluarAsimetria(100, 115, 3.2, 'ETM del test');
    expect(r.tipo).toBe('hallazgo');
    if (r.tipo === 'hallazgo') expect(r.ladoDominante).toBe('derecho');
  });

  it('sin uno de los dos lados no inventa la diferencia', () => {
    expect(evaluarAsimetria(100, null, 3.2, 'ETM').tipo).toBe('sin_dato');
  });
});

/* ================================================================== */
describe('ACWR · RF-REN-009', () => {
  const dias = Array.from({ length: 40 }, (_, i) => sumarDias('2026-07-01', i));

  it('no emite valor cuando la cobertura de la ventana crónica es baja', () => {
    const puntos = dias.map((d, i) => punto(d, i % 4 === 0 ? 400 : null));
    const r = calcularAcwr(puntos);
    expect(r.every((a) => a.valor === null)).toBe(true);
    expect(r.at(-1)?.coberturaInsuficiente).toBe(true);
  });

  it('con cobertura suficiente emite el cociente y declara los días medidos', () => {
    const puntos = dias.map((d) => punto(d, 400));
    const r = calcularAcwr(puntos);
    const ultimo = r.at(-1);
    expect(ultimo?.valor).toBeCloseTo(1, 5);
    expect(ultimo?.agudaN).toBe(7);
    expect(ultimo?.cronicaN).toBe(28);
  });

  it('cambiar las ventanas cambia el valor: es su propia limitación', () => {
    const puntos = dias.map((d, i) => punto(d, 300 + i * 10));
    const a = calcularAcwr(puntos, 7, 28).at(-1)?.valor;
    const b = calcularAcwr(puntos, 3, 21).at(-1)?.valor;
    expect(a).not.toBeCloseTo(b as number, 3);
  });

  it('las limitaciones y la etiqueta de «no es umbral» están declaradas', () => {
    expect(LIMITACIONES_ACWR.length).toBeGreaterThanOrEqual(4);
    expect(ETIQUETA_ACWR).toMatch(/no es un umbral de lesión/);
    expect(LIMITACIONES_ACWR.join(' ')).toMatch(/no existe validación causal/);
  });
});

/* ================================================================== */
describe('métricas compuestas · RF-REN-008', () => {
  it('declaran el efecto de las entradas ausentes, no solo su número', () => {
    const puntos = ['2026-08-01', '2026-08-02', '2026-08-03', '2026-08-04', '2026-08-05'].map((d, i) =>
      punto(d, i === 2 ? null : 300 + i * 40),
    );
    const m = monotonia(puntos);
    expect(m.tipo).toBe('calculada');
    if (m.tipo === 'calculada') {
      expect(m.faltantes).toBe(1);
      expect(m.efectoDeLasAusencias).toMatch(/quedan fuera del cálculo/);
    }
  });

  it('con menos de cuatro días medidos no se calcula', () => {
    const puntos = ['2026-08-01', '2026-08-02'].map((d) => punto(d, 300));
    expect(monotonia(puntos).tipo).toBe('no_calculable');
    expect(strain(puntos).tipo).toBe('no_calculable');
  });
});

/* ================================================================== */
describe('banda individual · RF-REN-005', () => {
  it('sale del histórico del propio sujeto y declara cuántos días la sostienen', () => {
    const dias = Array.from({ length: 40 }, (_, i) => sumarDias('2026-07-01', i));
    const puntos = dias.map((d, i) => punto(d, 55 + Math.sin(i) * 4));
    const banda = bandaIndividual(puntos, { ventanaDias: 30, k: 1 });
    expect(banda.length).toBeGreaterThan(0);
    expect(banda.at(-1)?.nDias).toBe(30);
    expect(banda.at(-1)?.min).toBeLessThan(banda.at(-1)!.max);
  });

  it('sin noches suficientes no se emite banda: no se extrapola', () => {
    const puntos = ['2026-07-01', '2026-07-02'].map((d) => punto(d, 55));
    expect(bandaIndividual(puntos, { ventanaDias: 30, k: 1 })).toHaveLength(0);
  });

  it('clasifica contra la banda del sujeto, no contra una población', () => {
    const banda = [{ t: '2026-07-30', min: 50, max: 60, nDias: 30 }];
    expect(clasificarContraBanda(55, banda, '2026-07-31')).toBe('normal');
    expect(clasificarContraBanda(45, banda, '2026-07-31')).toBe('atencion');
    expect(clasificarContraBanda(20, banda, '2026-07-31')).toBe('riesgo');
    expect(clasificarContraBanda(null, banda, '2026-07-31')).toBe('no_medido');
  });
});

/* ================================================================== */
describe('prescrito frente a ejecutado · RF-REN-002', () => {
  it('la desviación solo existe cuando existen las dos entradas', () => {
    const p = [punto('2026-08-01', 400).medicion as Medicion];
    const e = [punto('2026-08-01', 460).medicion as Medicion];
    const r = compararPlan(p, e, ['2026-08-01', '2026-08-02']);
    expect(r[0]?.desviacion).toBe(60);
    expect(r[1]?.desviacion).toBeNull();
    expect(r[1]?.ejecutado).toBeNull();
  });
});

describe('perfil fuerza-velocidad', () => {
  it('con menos de tres cargas no se ajusta', () => {
    expect(ajustarPerfilFv([{ carga: 30, velocidad: 1, fuerza: 700 }]).insuficiente).toBe(true);
  });

  it('con tres o más ajusta la recta y expone su r²', () => {
    const p = ajustarPerfilFv([
      { carga: 30, velocidad: 1.1, fuerza: 700 },
      { carga: 60, velocidad: 0.84, fuerza: 1050 },
      { carga: 90, velocidad: 0.58, fuerza: 1380 },
    ]);
    expect(p.insuficiente).toBe(false);
    expect(p.r2).toBeGreaterThan(0.9);
    expect(p.v0).toBeGreaterThan(0);
  });
});

describe('protocolos · RF-REN-004', () => {
  it('cada test declara protocolo, versión, instrumento y fuente', () => {
    for (const p of PROTOCOLOS) {
      expect(p.version.length).toBeGreaterThan(0);
      expect(p.instrumentoId.length).toBeGreaterThan(0);
      expect(p.fuente).toMatch(/PENDIENTE_VERIFICAR|protocolo/);
    }
  });
});

/* ================================================================== */
describe('pantalla de rendimiento · RF-REN-006, RF-REN-010, RF-REN-011 y RF-REN-012', () => {
  it('el ACWR muestra sus limitaciones en la propia interfaz', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /métricas compuestas/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="limitaciones-acwr"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-componente="limitaciones-acwr"]') as HTMLElement;
    expect(bloque.textContent).toMatch(/no es un umbral de lesión/i);
    expect(bloque.querySelectorAll('li').length).toBeGreaterThanOrEqual(4);
  });

  it('no hay semáforo de ACWR con umbral fijo ni predicción de lesión · anti-requisitos', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /métricas compuestas/i }));
    await waitFor(() => expect(c.textContent).toMatch(/ACWR/));
    expect(c.textContent).not.toMatch(/zona de riesgo|riesgo de lesión|probabilidad de lesión|predice/i);
  });

  it('la banda del RMSSD declara cuántas noches la sostienen', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /monitorización/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="dias-banda"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="dias-banda"]')?.textContent).toMatch(/noches/);
  });

  it('el instrumento y su frecuencia de muestreo están a la vista · RF-REN-001', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-dato="instrumento"]')).not.toBeNull();
    });
    const instrumentos = [...c.querySelectorAll('[data-dato="instrumento"]')].map((n) => n.textContent ?? '');
    expect(instrumentos.some((i) => /Hz/.test(i))).toBe(true);
  });

  it('las métricas compuestas declaran cuántas entradas faltan', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /métricas compuestas/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-compuesta]')).not.toBeNull();
    });
    const bloques = [...c.querySelectorAll('[data-compuesta]')];
    expect(bloques.length).toBe(2);
    for (const b of bloques) {
      expect(b.textContent).toMatch(/sin registrar|no se calcula|desviación típica/);
    }
  });
});
