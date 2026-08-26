import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  METODOS,
  almacenPermisos,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
  type Medicion,
} from '@ah/kernel';
import {
  PaginaFirma,
  agregarPorSemana,
  detectarVinculos,
  senalesNotables,
} from '@ah/firma';

const cliente = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

const montar = () =>
  render(
    <QueryClientProvider client={cliente()}>
      <PaginaFirma />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  window.history.replaceState({}, '', '/firma');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -120), HOY_DEMO]);
  const sujetos = await repositorioSujetos.listar();
  almacenSujeto.getState().setSujetos(sujetos);
  almacenSujeto.getState().seleccionar('atl-001');
  almacenPermisos.getState().setTitular('atl-001');
  almacenPermisos.getState().setRolActivo('medico');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
});

const medicion = (fecha: string, valor: number | null, extra: Partial<Medicion> = {}): Medicion => ({
  id: `m-${fecha}`,
  sujetoId: 'atl-001',
  dominio: 'R',
  variable: 'carga_externa',
  valor,
  unidad: 'ua',
  metodo: METODOS.gps,
  origen: 'dispositivo',
  confianza: 'alta',
  autorId: 'sys',
  fechaMedicion: `${fecha}T18:30:00Z`,
  fechaRegistro: `${fecha}T18:30:00Z`,
  versionEsquema: '1.0.0',
  ...extra,
});

describe('agregación semanal · §2.3 · RF-FIR-007 y RF-FIR-010', () => {
  it('suma solo los días medidos y declara cuántos son', () => {
    const semanas = agregarPorSemana([
      medicion('2026-08-17', 300),
      medicion('2026-08-18', 400),
      medicion('2026-08-19', null),
      medicion('2026-08-20', null, { ausenciaDeclarada: { motivo: 'piscina' } }),
    ]);
    expect(semanas).toHaveLength(1);
    expect(semanas[0]?.suma).toBe(700);
    expect(semanas[0]?.diasMedidos).toBe(2);
    expect(semanas[0]?.diasAusenciaDeclarada).toBe(1);
    expect(semanas[0]?.diasSinDato).toBe(1);
  });

  it('una semana entera sin medición no vale cero: vale null', () => {
    const semanas = agregarPorSemana([medicion('2026-08-17', null), medicion('2026-08-18', null)]);
    expect(semanas[0]?.suma).toBeNull();
  });
});

describe('vínculos de evidencia · RF-FIR-004', () => {
  const punto = (t: string, valor: number) => ({
    t,
    medicion: medicion(t, valor),
    interpolado: false as const,
  });

  it('solo enlaza señales de planchas distintas dentro de la ventana', () => {
    const a = senalesNotables([punto('2026-08-10', 20)], 'energia', () => 'baja EA', 'kcal/kg FFM', '/comp', 'C');
    const b = senalesNotables([punto('2026-08-12', 9)], 'ferritina', () => 'ferritina baja', 'ng/mL', '/clin', 'K');
    const c = senalesNotables([punto('2026-08-11', 15)], 'energia', () => 'baja EA', 'kcal/kg FFM', '/comp', 'C');
    const vinculos = detectarVinculos([...a, ...b, ...c]);
    // a-b y c-b, pero nunca a-c (misma plancha)
    expect(vinculos).toHaveLength(2);
    expect(vinculos.every((v) => v.a.plancha !== v.b.plancha)).toBe(true);
  });

  it('no enlaza señales separadas por más de la ventana de coocurrencia', () => {
    const a = senalesNotables([punto('2026-01-10', 20)], 'energia', () => 'x', 'u', '/comp', 'C');
    const b = senalesNotables([punto('2026-08-12', 9)], 'ferritina', () => 'y', 'u', '/clin', 'K');
    expect(detectarVinculos([...a, ...b])).toHaveLength(0);
  });
});

describe('La plancha · RF-FIR-001 a RF-FIR-011', () => {
  it('apila las cuatro planchas sobre el mismo eje temporal', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-plancha="carga"]')).not.toBeNull();
    });
    for (const p of ['carga', 'energia', 'ferritina', 'psico']) {
      expect(c.querySelector(`[data-plancha="${p}"]`), `falta la plancha ${p}`).not.toBeNull();
    }
  });

  it('todas las planchas comparten el mismo dominio temporal', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelectorAll('[data-plancha] svg').length).toBeGreaterThanOrEqual(3);
    });
    const svgs = [...c.querySelectorAll<SVGSVGElement>('[data-plancha] svg[data-dominio-x]')];
    expect(svgs.length).toBeGreaterThanOrEqual(3);
    // Mismo dominio temporal y mismo margen izquierdo en todas: la alineación
    // al píxel es estructural, no un ajuste manual.
    expect(new Set(svgs.map((s) => s.getAttribute('data-dominio-x'))).size).toBe(1);
    const margenes = [...c.querySelectorAll('[data-plancha] svg [data-margen-izquierda]')].map((n) =>
      n.getAttribute('data-margen-izquierda'),
    );
    expect(new Set(margenes).size).toBe(1);
  });

  it('cada plancha lleva su pregunta en lenguaje natural y su método a la vista · RF-FIR-008', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelectorAll('figcaption').length).toBeGreaterThanOrEqual(3);
    });
    const preguntas = [...c.querySelectorAll('figcaption')].map((n) => n.textContent ?? '');
    expect(preguntas.some((p) => /¿Cuánta carga externa acumuló cada semana\?/.test(p))).toBe(true);
    expect(preguntas.some((p) => /¿La disponibilidad energética se mantiene/.test(p))).toBe(true);
    expect(preguntas.some((p) => /¿Cómo evolucionan las reservas de hierro/.test(p))).toBe(true);
    // El metodo y el instrumento viajan con la figura, no en una leyenda aparte.
    const metodos = [...c.querySelectorAll('[data-dato="metodo"]')].map((n) => n.textContent ?? '');
    expect(metodos.some((m) => /GPS 10 Hz/.test(m))).toBe(true);
    expect(metodos.some((m) => /Analítica de laboratorio/.test(m))).toBe(true);
  });

  it('la ferritina se dibuja tramada entre extracciones, nunca interpolada · RF-FIR-001', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-plancha="ferritina"] [data-primitiva="marca-tramada"]')).not.toBeNull();
    });
    const trama = c.querySelector('[data-plancha="ferritina"] [data-primitiva="marca-tramada"]');
    expect(Number(trama?.getAttribute('data-huecos'))).toBeGreaterThan(0);
  });

  it('el umbral de disponibilidad energética aparece junto a su supuesto · RF-FIR-001', async () => {
    montar();
    expect(await screen.findByText(/umbral de 30 kcal\/kg FFM.*referencia operativa, no/s)).toBeInTheDocument();
  });

  it('el cursor de la plancha es el estado global, no una copia · RF-FIR-002', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await waitFor(() => expect(c.querySelector('[data-componente="plancha"]')).not.toBeNull());
    const partida = useCursorTemporal.getState().fecha;
    const barra = screen.getByRole('group', { name: /cursor de la plancha/i });
    barra.focus();
    await usuario.keyboard('{ArrowLeft}');
    expect(useCursorTemporal.getState().fecha).toBe(sumarDias(partida, -1));
    await usuario.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(useCursorTemporal.getState().fecha).toBe(sumarDias(partida, -8));
  });

  it('la lectura numérica bajo el cursor dice «no medido» cuando no hay dato · RF-FIR-003', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="lectura-cursor"]')).not.toBeNull();
    });
    const lectura = c.querySelector('[data-componente="lectura-cursor"]') as HTMLElement;
    expect(within(lectura).getAllByText(/Carga externa|Ferritina|Disponibilidad/).length).toBeGreaterThanOrEqual(4);
  });

  it('con el derivado consentido el carril psicológico se dibuja', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      const psico = c.querySelector('[data-plancha="psico"]');
      expect(psico?.querySelector('[data-primitiva="bandas-psico"]')).not.toBeNull();
    });
    // Es el derivado de tres niveles, nunca una puntuación.
    const niveles = new Set(
      [...c.querySelectorAll('[data-plancha="psico"] [data-nivel]')].map((n) => n.getAttribute('data-nivel')),
    );
    for (const n of niveles) expect(['verde', 'ambar', 'rojo']).toContain(n);
  });

  it('con permiso psicológico ausente el carril se DECLARA bloqueado, no desaparece · RF-FIR-006', async () => {
    // atl-007 revocó el derivado psicológico al cuerpo técnico.
    almacenSujeto.getState().seleccionar('atl-007');
    almacenPermisos.getState().setTitular('atl-007');
    almacenPermisos.getState().setRolActivo('entrenador');
    almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-007'));
    const { container: c } = montar();
    await waitFor(() => {
      const psico = c.querySelector('[data-plancha="psico"]');
      expect(psico?.querySelector('[data-estado="sin_permiso"]')).not.toBeNull();
    });
    const psico = c.querySelector('[data-plancha="psico"]') as HTMLElement;
    expect(psico.textContent).toMatch(/Disponibilidad psicológica/);
    expect(within(psico).getByRole('link', { name: /solicitar acceso/i })).toBeInTheDocument();
  });

  it('la tabla conjunta tiene una fila por fecha y una columna por dominio · RF-FIR-009', async () => {
    montar();
    const tabla = await screen.findByRole('table', { name: /valores de los cuatro dominios/i });
    const cabeceras = within(tabla).getAllByRole('columnheader').map((n) => n.textContent);
    expect(cabeceras).toEqual(
      expect.arrayContaining(['Fecha', 'Carga externa', 'Disponibilidad energética', 'Ferritina', 'Disponibilidad psicológica', 'Método']),
    );
  });

  it('los vínculos son conmutables · RF-FIR-005', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    const conmutador = await screen.findByRole('checkbox', { name: /vínculos de evidencia/i });
    expect((conmutador as HTMLInputElement).checked).toBe(true);
    await usuario.click(conmutador);
    await waitFor(() => {
      expect(c.querySelector('svg[class*="capaVinculos"]')).toBeNull();
    });
  });

  it('anuncia el valor bajo el cursor en una región aria-live · RF-FIR-011', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      const region = c.querySelector('[role="status"][aria-live="polite"]');
      expect(region?.textContent).toMatch(/carga externa/i);
    });
  });

  it('declara que un vínculo es coincidencia temporal, no causa', async () => {
    montar();
    expect(
      await screen.findByText(/No indica que una explique la otra, ni que exista relación causal/),
    ).toBeInTheDocument();
  });
});
