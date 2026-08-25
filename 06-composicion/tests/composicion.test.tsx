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
  ENTRADAS_KERR_ROSS,
  PaginaComposicion,
  calcularFfmi,
  calcularIct,
  construirSomatotipos,
  coordenadasSomatocarta,
  evaluarFraccionamiento,
  gerCunningham,
  poblacionBiva,
} from '@ah/composicion';

const med = (variable: string, valor: number | null, extra: Partial<Medicion> = {}): Medicion => ({
  id: `m-${variable}-${valor}`,
  sujetoId: 'atl-001',
  dominio: 'C',
  variable,
  valor,
  unidad: 'kg',
  metodo: METODOS.dxa,
  origen: 'dispositivo',
  confianza: 'alta',
  autorId: 'nut-001',
  fechaMedicion: `${HOY_DEMO}T09:00:00Z`,
  fechaRegistro: `${HOY_DEMO}T09:00:00Z`,
  versionEsquema: '1.0.0',
  incertidumbre: { etm: 0.32, fuenteEtm: 'ETM in vivo' },
  ...extra,
});

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaComposicion />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  window.history.replaceState({}, '', '/comp');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -365), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-001');
  almacenPermisos.getState().setTitular('atl-001');
  almacenPermisos.getState().setRolActivo('medico');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
  almacenSalvaguarda.getState().desactivar();
});

/* ================================================================== */
describe('derivados · RF-CMP-006', () => {
  it('el FFMI se calcula sobre la FFM del método declarado y propaga su error', () => {
    const r = calcularFfmi(med('ffm', 42.8), med('talla', 168, { unidad: 'cm', incertidumbre: { etm: 0.2 } }));
    expect(r.tipo).toBe('calculado');
    if (r.tipo === 'calculado') {
      expect(r.magnitud.valor).toBeCloseTo(15.16, 2);
      expect(r.magnitud.u).toBeGreaterThan(0);
      expect(r.formula).toMatch(/FFMI/);
    }
  });

  it('si falta una entrada NO estima: declara qué falta y cuántas', () => {
    const r = calcularIct(null, med('talla', 168, { unidad: 'cm' }));
    expect(r.tipo).toBe('faltan_entradas');
    if (r.tipo === 'faltan_entradas') {
      expect(r.faltan).toHaveLength(1);
      expect(r.faltan[0]?.clave).toBe('cintura');
      expect(r.entradas).toHaveLength(2);
    }
  });

  it('el GER de Cunningham exige FFM MEDIDA y lo declara como supuesto · RF-NUT-001', () => {
    const r = gerCunningham(med('ffm', 42.8));
    expect(r.tipo).toBe('calculado');
    expect(r.supuestos.join(' ')).toMatch(/FFM MEDIDA/);
    if (r.tipo === 'calculado') expect(r.magnitud.valor).toBeCloseTo(1441.6, 1);
    expect(gerCunningham(null).tipo).toBe('faltan_entradas');
  });
});

/* ================================================================== */
describe('fraccionamiento · RF-CMP-004', () => {
  it('Kerr-Ross exige el perfil ISAK completo y enumera lo que falta', () => {
    const f = evaluarFraccionamiento('Kerr-Ross', new Set(['talla', 'peso']));
    expect(f.puedeCalcular).toBe(false);
    expect(f.faltantes).toHaveLength(ENTRADAS_KERR_ROSS.length - 2);
    expect(f.supuestos.join(' ')).toMatch(/PENDIENTE_VERIFICAR/);
  });

  it('con todas las entradas presentes declara que puede calcular', () => {
    const f = evaluarFraccionamiento('Poortmans', new Set([
      'talla', 'perimetro_brazo_flexionado', 'perimetro_muslo', 'perimetro_pantorrilla',
      'pliegue_triceps', 'pliegue_muslo', 'pliegue_pantorrilla',
    ]));
    expect(f.puedeCalcular).toBe(true);
    expect(f.faltantes).toHaveLength(0);
  });
});

/* ================================================================== */
describe('somatotipo · RF-CMP-005', () => {
  it('la proyección de la somatocarta es la canónica', () => {
    expect(coordenadasSomatocarta(3, 5, 2)).toEqual({ x: -1, y: 5 });
  });

  it('solo construye un somatotipo cuando están los tres componentes', () => {
    const endo = [med('endomorfia', 3, { unidad: 'puntos' })];
    const meso = [med('mesomorfia', 5, { unidad: 'puntos' })];
    expect(construirSomatotipos(endo, meso, [])).toHaveLength(0);
    expect(construirSomatotipos(endo, meso, [med('ectomorfia', 2, { unidad: 'puntos' })])).toHaveLength(1);
  });

  it('conserva la marca de baja confianza para dejarla fuera de la trayectoria', () => {
    const s = construirSomatotipos(
      [med('endomorfia', 3, { unidad: 'puntos', confianza: 'baja' })],
      [med('mesomorfia', 5, { unidad: 'puntos' })],
      [med('ectomorfia', 2, { unidad: 'puntos' })],
    );
    expect(s[0]?.confianza).toBe('baja');
  });
});

/* ================================================================== */
describe('BIVA · RF-CMP-002', () => {
  it('cada población de referencia declara su fuente', () => {
    for (const sexo of ['femenino', 'masculino'] as const) {
      const p = poblacionBiva(sexo);
      expect(p.fuente.length).toBeGreaterThan(10);
      expect(p.nombre).toMatch(/referencia/);
      expect(Object.keys(p.ejes)).toEqual(['p50', 'p75', 'p95']);
    }
  });
});

/* ================================================================== */
describe('pantalla de composición · RF-CMP-001, RF-CMP-003 y RF-CMP-008', () => {
  it('presenta las tres series de método por separado · RF-CMP-007', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelectorAll('[class*="nombreMetodo"]').length).toBe(3);
    });
    const nombres = [...c.querySelectorAll('[class*="nombreMetodo"]')].map((n) => n.textContent);
    expect(nombres).toEqual(['DXA', 'Bioimpedancia', 'Pliegues ISAK']);
    // Cada serie declara su propio metodo en la figura: no hay una serie comun.
    const metodos = new Set(
      [...c.querySelectorAll('[data-dato="metodo"]')].map((n) => n.textContent),
    );
    expect(metodos.size).toBeGreaterThanOrEqual(3);
  });

  it('advierte de forma visible que los métodos no son comparables', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[class*="avisoMetodos"]')).not.toBeNull();
    });
    const aviso = c.querySelector('[class*="avisoMetodos"]') as HTMLElement;
    expect(aviso.getAttribute('role')).toBe('note');
    expect(aviso.textContent).toMatch(/bloquea por código el cálculo de esa diferencia/);
  });

  it('la comparación entre métodos no produce delta', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByText(/¿por qué no puedo comparar DXA con bioimpedancia\?/));
    await waitFor(() => {
      expect(c.querySelector('[data-tipo="incomparable"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-tipo="incomparable"]') as HTMLElement;
    expect(bloque.querySelector('[data-dato="delta"]')).toBeNull();
  });

  it('el ICT declara la entrada que falta en lugar de estimarla', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-derivado="ICT"]')).not.toBeNull();
    });
    const ict = c.querySelector('[data-derivado="ICT"]') as HTMLElement;
    expect(within(ict).getByText(/faltan 1 de 2 entradas/)).toBeInTheDocument();
    expect(ict.getAttribute('data-calculado')).toBe('false');
    // El FFMI, en cambio, sí tiene todas sus entradas.
    expect(c.querySelector('[data-derivado="FFMI"]')?.getAttribute('data-calculado')).toBe('true');
  });

  it('el fraccionamiento de Kerr-Ross declara cuántas medidas faltan', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-fraccionamiento="Kerr-Ross"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-fraccionamiento="Kerr-Ross"]') as HTMLElement;
    expect(bloque.textContent).toMatch(/de 25 medidas ISAK sin registrar: no se calcula/);
  });

  it('con la salvaguarda activa declara que oculta los objetivos · RF-CMP-010', async () => {
    almacenSalvaguarda.getState().activar('cribado LEA positivo', 'crib-1', HOY_DEMO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="salvaguarda-composicion"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-componente="salvaguarda-composicion"]') as HTMLElement;
    expect(bloque.textContent).toMatch(/no muestra objetivos de peso ni de grasa/);
    expect(bloque.textContent).toMatch(/Salud Responde/);
  });

  it('sin salvaguarda tampoco presenta metas de grasa como logro · anti-requisito', async () => {
    const { container: c } = montar();
    await waitFor(() => expect(c.textContent).toMatch(/Composición corporal/));
    expect(c.querySelector('progress')).toBeNull();
    expect(c.textContent).not.toMatch(/objetivo de grasa|meta de peso|has alcanzado/i);
  });

  it('muestra la trazabilidad completa de la medición · RF-CMP-011', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="trazabilidad"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-componente="trazabilidad"]') as HTMLElement;
    for (const campo of ['evaluador', 'instrumento', 'método', 'fecha de medición', 'versión de esquema']) {
      expect(bloque.textContent?.toLowerCase()).toContain(campo.toLowerCase());
    }
  });

  it('toda figura del módulo lleva su alternativa tabular · RF-CMP-012', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelectorAll('[data-componente="grafico"]').length).toBeGreaterThan(2);
    });
    for (const f of c.querySelectorAll('[data-componente="grafico"]')) {
      expect(f.querySelector('[data-alternativa-tabular="true"] table')).not.toBeNull();
    }
  });
});
