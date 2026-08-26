import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  METODOS,
  almacenPermisos,
  almacenSalvaguarda,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
  type Medicion,
} from '@ah/kernel';
import {
  DIAS_SEMANA,
  PaginaPlan,
  REGLA_MACROS_DEFECTO,
  TIEMPOS,
  calcularRequerimiento,
  calcularTasaSudoracion,
  cotejarConGet,
  distribuirMacros,
  generarSemana,
  listaDeCompras,
  puedeAsignarse,
  reiniciarCatalogo,
  repositorioCatalogo,
  resumirAdherencia,
  type DiaSemana,
} from '@ah/plan';

const med = (variable: string, valor: number | null, unidad = 'kg'): Medicion => ({
  id: `m-${variable}`,
  sujetoId: 'atl-001',
  dominio: 'C',
  variable,
  valor,
  unidad,
  metodo: METODOS.dxa,
  origen: 'dispositivo',
  confianza: 'alta',
  autorId: 'nut-001',
  fechaMedicion: `${HOY_DEMO}T09:00:00Z`,
  fechaRegistro: `${HOY_DEMO}T09:00:00Z`,
  versionEsquema: '1.0.0',
  incertidumbre: { etm: 0.32, fuenteEtm: 'ETM in vivo' },
});

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaPlan />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  reiniciarCatalogo();
  window.history.replaceState({}, '', '/plan');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -60), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-002');
  almacenPermisos.getState().setTitular('atl-002');
  almacenPermisos.getState().setRolActivo('nutricionista');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-002'));
  almacenSalvaguarda.getState().desactivar();
});

/* ================================================================== */
describe('requerimiento · RF-NUT-001 a RF-NUT-005', () => {
  const entrada = { dia: 'lunes' as DiaSemana, cargaExterna: 400, duracionMin: 80, fcMedia: 148 };

  it('sin FFM medida NO estima: declara que no puede calcular', () => {
    const r = calcularRequerimiento(null, entrada);
    expect(r.tipo).toBe('sin_ffm_medida');
    if (r.tipo === 'sin_ffm_medida') expect(r.queHaceFalta).toMatch(/composición corporal/);
  });

  it('con FFM medida calcula el GER de Cunningham y propaga el error al GET', () => {
    const r = calcularRequerimiento(med('ffm', 63.9), entrada);
    expect(r.tipo).toBe('calculado');
    if (r.tipo === 'calculado') {
      expect(r.ger.valor).toBeCloseTo(500 + 22 * 63.9, 5);
      expect(r.get.u).toBeGreaterThan(0);
      expect(r.ic[0]).toBeLessThan(r.get.valor);
      expect(r.ic[1]).toBeGreaterThan(r.get.valor);
      expect(r.supuestos.join(' ')).toMatch(/NO un objetivo de ingesta/);
    }
  });

  it('un día sin sesión registrada no imputa un gasto típico', () => {
    const r = calcularRequerimiento(med('ffm', 63.9), { ...entrada, duracionMin: null, fcMedia: null });
    expect(r.tipo).toBe('calculado');
    if (r.tipo === 'calculado') {
      expect(r.gastoSesion.valor).toBe(0);
      expect(r.metodoGasto).toMatch(/sin sesión registrada/);
    }
  });
});

describe('distribución de macros · RF-NUT-004', () => {
  it('el hidrato sigue la carga del día y la proteína es constante', () => {
    const alta = distribuirMacros(3000, 70, 600);
    const baja = distribuirMacros(3000, 70, 100);
    expect(alta.cho.gPorKg).toBe(8);
    expect(baja.cho.gPorKg).toBe(5);
    expect(alta.proteina.gPorKg).toBe(REGLA_MACROS_DEFECTO.proteinaGPorKg);
    expect(baja.proteina.gPorKg).toBe(REGLA_MACROS_DEFECTO.proteinaGPorKg);
  });

  it('sin carga registrada aplica el tramo bajo Y LO DECLARA', () => {
    const d = distribuirMacros(3000, 70, null);
    expect(d.cho.regla).toMatch(/sin carga externa registrada/);
  });

  it('si la regla no deja resto para la grasa, lo dice en vez de dar un número negativo', () => {
    const d = distribuirMacros(1200, 90, 600);
    expect('imposible' in d.grasa).toBe(true);
  });
});

/* ================================================================== */
describe('plan semanal · RF-NUT-009 a RF-NUT-011', () => {
  it('el cotejo con el GET va por texto además de por estado', () => {
    expect(cotejarConGet(3000, 3000, 5)).toMatchObject({ estado: 'normal' });
    expect(cotejarConGet(3400, 3000, 5).texto).toMatch(/por encima/);
    expect(cotejarConGet(2000, 3000, 5).estado).toBe('riesgo');
    expect(cotejarConGet(0, 3000, 0).estado).toBe('no_medido');
    expect(cotejarConGet(3000, null, 5).texto).toMatch(/falta la FFM medida/);
  });

  it('el generador declara su regla y no rellena los tiempos sin candidato', async () => {
    const platillos = await repositorioCatalogo.platillos();
    const carga = Object.fromEntries(DIAS_SEMANA.map((d) => [d, 400])) as Record<DiaSemana, number | null>;
    const objetivo = Object.fromEntries(DIAS_SEMANA.map((d) => [d, 3000])) as Record<DiaSemana, number | null>;
    const r = generarSemana(platillos, TIEMPOS, carga, objetivo);
    expect(r.celdas).toHaveLength(35);
    expect(r.regla.length).toBeGreaterThan(60);
    expect(r.regla).toMatch(/no se rellenan/);
  });

  it('la lista de compras agrega cantidades por ingrediente', async () => {
    const platillos = await repositorioCatalogo.platillos();
    const celdas = [{ platilloId: 'pl-001' }, { platilloId: 'pl-001' }, { platilloId: null }];
    const lista = listaDeCompras(celdas, platillos);
    const avena = lista.find((l) => l.ingrediente === 'avena');
    expect(avena?.cantidad).toBe(160);
    expect(avena?.vecesUsado).toBe(2);
  });
});

/* ================================================================== */
describe('alimentos · RF-NUT-014 y RF-NUT-015', () => {
  it('cada platillo declara su fuente de composición', async () => {
    const platillos = await repositorioCatalogo.platillos();
    expect(platillos.every((p) => p.fuente.tipo.length > 0)).toBe(true);
  });

  it('editar un platillo lo desliga de la tabla y lo marca como local para siempre', async () => {
    const editado = await repositorioCatalogo.editarPlatillo(
      'pl-001',
      { kcal: 500, proteina: 20, carbohidrato: 70, grasa: 12 },
      'nut-001',
      HOY_DEMO,
    );
    expect(editado.editadoLocalmente).toBe(true);
    expect(editado.fuente.tipo).toBe('local');
    if (editado.fuente.tipo === 'local') {
      expect(editado.fuente.derivadoDe).toMatch(/Tabla de composición/);
    }
    const otra = await repositorioCatalogo.editarPlatillo(
      'pl-001',
      { kcal: 510, proteina: 20, carbohidrato: 70, grasa: 12 },
      'nut-001',
      HOY_DEMO,
    );
    // La marca no se pierde al volver a editar: conserva el origen.
    expect(otra.editadoLocalmente).toBe(true);
    if (otra.fuente.tipo === 'local') expect(otra.fuente.derivadoDe).toMatch(/Tabla de composición/);
  });
});

/* ================================================================== */
describe('hidratación y suplementos · RF-NUT-016 a RF-NUT-018', () => {
  it('sin las cuatro entradas la tasa de sudoración no se calcula', () => {
    const r = calcularTasaSudoracion(med('peso', 70), null, med('liquido', 600, 'mL'), 60);
    expect(r.tipo).toBe('faltan_entradas');
    if (r.tipo === 'faltan_entradas') expect(r.faltan).toContain('peso después de la sesión');
  });

  it('la tasa y el porcentaje de reposición llevan su incertidumbre', () => {
    const r = calcularTasaSudoracion(med('peso', 70), med('peso', 69.1), med('liquido', 600, 'mL'), 75);
    expect(r.tipo).toBe('calculada');
    if (r.tipo === 'calculada') {
      expect(r.tasa.valor).toBeCloseTo(1200, 0);
      expect(r.tasa.u).toBeGreaterThan(0);
      expect(r.porcentajeReposicion.u).toBeGreaterThan(0);
    }
  });

  it('el grupo D está bloqueado para asignación', async () => {
    const s = await repositorioCatalogo.suplementos();
    const d = s.filter((x) => x.nivel === 'D');
    expect(d.length).toBeGreaterThan(0);
    expect(d.every((x) => x.bloqueado && !puedeAsignarse(x.nivel))).toBe(true);
    expect(d.every((x) => (x.alertaAntidopaje ?? '').length > 10)).toBe(true);
  });

  it('los grupos C y D llevan su ausencia de evidencia escrita, no se ocultan', async () => {
    const s = await repositorioCatalogo.suplementos();
    for (const x of s.filter((y) => y.nivel === 'C' || y.nivel === 'D')) {
      expect(x.evidencia).toMatch(/NO/);
    }
  });
});

/* ================================================================== */
describe('adherencia · RF-NUT-019 y RF-NUT-020', () => {
  it('los días sin registro son null y quedan fuera del promedio', () => {
    const r = resumirAdherencia([
      { fecha: '2026-08-01', porcentaje: 80, platillosPlanificados: 5, platillosRegistrados: 4 },
      { fecha: '2026-08-02', porcentaje: null, platillosPlanificados: 5, platillosRegistrados: 0 },
      { fecha: '2026-08-03', porcentaje: 60, platillosPlanificados: 5, platillosRegistrados: 3 },
    ]);
    expect(r.media).toBe(70);
    expect(r.n).toBe(2);
    expect(r.deTotal).toBe(3);
    expect(r.diasSinRegistro).toBe(1);
  });
});

/* ================================================================== */
describe('pantalla del plan · RF-NUT-002, RF-NUT-012, RF-NUT-013, RF-NUT-017 y RF-NUT-021', () => {
  it('el aviso de que el GET no es un objetivo es permanente', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="aviso-get"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="aviso-get"]')?.textContent).toMatch(
      /no es un objetivo de ingesta/,
    );
    expect(screen.queryByRole('button', { name: /descartar/i })).toBeNull();
  });

  it('la rejilla tiene siete días por cinco tiempos · RF-NUT-006', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /plan semanal/i }));
    await waitFor(() => {
      expect(c.querySelectorAll('[data-celda]').length).toBe(35);
    });
  });

  it('ACEPTACIÓN · la ruta accesible asigna igual que el arrastre · RF-NUT-007', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /plan semanal/i }));
    await waitFor(() => expect(c.querySelector('[data-celda="lunes-desayuno"]')).not.toBeNull());

    // 1. seleccionar la celda destino
    await usuario.click(c.querySelector('[data-celda="lunes-desayuno"]') as HTMLElement);
    // 2. pulsar el platillo del catálogo
    await usuario.click(c.querySelector('[data-platillo="pl-001"]') as HTMLElement);

    await waitFor(() => {
      expect(c.querySelector('[data-celda="lunes-desayuno"]')?.textContent).toMatch(/Avena con leche/);
    });
  });

  it('un clic sobre un platillo colocado lo retira, y deshacer lo repone · RF-NUT-008', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /plan semanal/i }));
    await waitFor(() => expect(c.querySelector('[data-celda="lunes-desayuno"]')).not.toBeNull());
    await usuario.click(c.querySelector('[data-celda="lunes-desayuno"]') as HTMLElement);
    await usuario.click(c.querySelector('[data-platillo="pl-001"]') as HTMLElement);
    await waitFor(() =>
      expect(c.querySelector('[data-celda="lunes-desayuno"]')?.textContent).toMatch(/Avena/),
    );

    await usuario.click(c.querySelector('[data-celda="lunes-desayuno"]') as HTMLElement);
    await waitFor(() =>
      expect(c.querySelector('[data-celda="lunes-desayuno"]')?.getAttribute('data-vacia')).toBe('true'),
    );

    await usuario.click(screen.getByRole('button', { name: /deshacer/i }));
    await waitFor(() =>
      expect(c.querySelector('[data-celda="lunes-desayuno"]')?.textContent).toMatch(/Avena/),
    );
  });

  it('el generador declara la regla usada en la propia pantalla · RF-NUT-010', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /plan semanal/i }));
    await usuario.click(await screen.findByRole('button', { name: /generar la semana/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="regla-generacion"]')).not.toBeNull();
    });
  });

  it('el botón del grupo D está deshabilitado en la interfaz · RF-NUT-018', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /hidratación/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-suplemento="sup-009"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-suplemento="sup-009"]') as HTMLElement;
    expect(bloque.getAttribute('data-bloqueado')).toBe('true');
    expect(within(bloque).getByRole('button')).toBeDisabled();
    expect(within(bloque).getByRole('alert').textContent).toMatch(/bloqueada/);
  });

  it('la adherencia declara «registrado ≠ ingerido» y el n del promedio', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /adherencia/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="registrado-no-ingerido"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="media-declarada"]')?.textContent).toMatch(
      /calculado sobre \d+ de \d+ días/,
    );
  });

  it('no hay cuenta atrás de kilocalorías restantes ni rachas · anti-requisitos', async () => {
    const { container: c } = montar();
    await waitFor(() => expect(c.textContent).toMatch(/Plan nutricional/));
    expect(c.textContent).not.toMatch(/te quedan|kcal restantes|racha|días seguidos/i);
  });

  it('con salvaguarda activa retira los objetivos de macronutrientes · §5', async () => {
    almacenSalvaguarda.getState().activar('cribado LEA positivo', 'crib-1', HOY_DEMO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="macros-ocultos"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="macros"]')).toBeNull();
    expect(c.querySelector('[data-macro="cho"]')).toBeNull();
    expect(c.querySelector('[data-componente="macros-ocultos"]')?.textContent).toMatch(/Salud Responde/);
  });
});
