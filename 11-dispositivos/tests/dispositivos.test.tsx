import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  METODOS,
  SUJETO_PISCINA,
  almacenAuditoria,
  almacenConexion,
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
  CANALES,
  PaginaDispositivos,
  SALIDAS_CONFLICTO,
  canalesDe,
  coexistir,
  estadoDeCanal,
  explicarIncomparabilidad,
  reiniciarDispositivos,
  repositorioDispositivos,
  sonComparables,
  validarMapeo,
  type Mapeo,
} from '@ah/dispositivos';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaDispositivos />
    </QueryClientProvider>,
  );

const canal = (id: string) => {
  const c = CANALES.find((x) => x.id === id);
  if (!c) throw new Error(`no existe el canal ${id}`);
  return c;
};

const mapeoVacio = (canalId: string): Mapeo => ({
  canalId,
  variable: null,
  unidadDestino: null,
  factor: 1,
  metodo: null,
  declaradoPor: null,
  fecha: null,
});

beforeEach(async () => {
  reiniciarRepositorios();
  reiniciarDispositivos();
  almacenAuditoria.setState({ eventos: [] });
  almacenConexion.setState({ cola: [], enLinea: true, ultimaSincronizacion: null, sincronizando: false });
  window.history.replaceState({}, '', '/disp');
  useCursorTemporal.getState().reiniciar();
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-001');
  almacenPermisos.getState().setTitular('atl-001');
  almacenPermisos.getState().setRolActivo('medico');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
});

/* ================================================================== */
describe('RF-DIS-001 · un canal sin instrumento declarado no entra al expediente', () => {
  it('un canal sin mapeo queda «sin_mapear», no activo', () => {
    const est = estadoDeCanal(canal('h10-rr'), undefined, HOY_DEMO);
    expect(est.clase).toBe('sin_mapear');
  });

  it('la validación exige variable, unidad, método y factor distinto de cero', () => {
    const errores = validarMapeo(canal('h10-rr'), mapeoVacio('h10-rr'));
    expect(errores.map((e) => e.campo).sort()).toEqual(['metodo', 'unidadDestino', 'variable']);

    const conFactorCero = validarMapeo(canal('h10-rr'), {
      ...mapeoVacio('h10-rr'),
      variable: 'rr',
      unidadDestino: 'ms',
      metodo: METODOS.hrvNocturna,
      factor: 0,
    });
    expect(conFactorCero.map((e) => e.campo)).toEqual(['factor']);
  });

  it('declarado el mapeo, el canal pasa a activo', async () => {
    const ms = await repositorioDispositivos.guardarMapeo(
      { ...mapeoVacio('h10-rr'), variable: 'rr', unidadDestino: 'ms', metodo: METODOS.hrvNocturna, factor: 1 },
      'usuario-medico',
      HOY_DEMO,
    );
    const est = estadoDeCanal(canal('h10-rr'), ms.find((m) => m.canalId === 'h10-rr'), HOY_DEMO);
    expect(est).toEqual({ clase: 'activo', variable: 'rr' });
  });
});

/* ================================================================== */
describe('RF-DIS-002 · el dato de dispositivo no sobrescribe el manual', () => {
  const medicion = (origen: 'manual' | 'dispositivo', valor: number): Medicion => ({
    id: `m-${origen}`,
    sujetoId: 'atl-001',
    dominio: 'R',
    variable: 'fc_reposo',
    valor,
    unidad: 'lpm',
    metodo: METODOS.hrvNocturna,
    origen,
    confianza: 'alta',
    autorId: 'atl-001',
    fechaMedicion: `${HOY_DEMO}T07:00:00Z`,
    fechaRegistro: `${HOY_DEMO}T07:00:00Z`,
    versionEsquema: '1.0.0',
  });

  it('las dos mediciones se conservan, marcadas por origen', () => {
    const c = coexistir(medicion('manual', 48), medicion('dispositivo', 46));
    expect(c.manual?.valor).toBe(48);
    expect(c.dispositivo?.valor).toBe(46);
    expect(c.nota).toContain('no sustituye');
  });
});

/* ================================================================== */
describe('RF-DIS-003 · los conflictos no se promedian', () => {
  it('las salidas ofrecidas son exactamente tres y ninguna promedia', () => {
    expect(SALIDAS_CONFLICTO).toHaveLength(3);
    expect(SALIDAS_CONFLICTO.map((s) => s.tipo)).toEqual([
      'preferida',
      'alternativa',
      'ambas_baja_confianza',
    ]);
    const texto = JSON.stringify(SALIDAS_CONFLICTO).toLowerCase();
    expect(texto).not.toContain('promedi');
    expect(texto).not.toContain('media');
  });

  it('resolver por la fuente preferida deja constancia del autor y la fecha', async () => {
    const cs = await repositorioDispositivos.resolverConflicto('conf-0001', {
      tipo: 'preferida',
      instrumentoId: 'polar-h10',
      por: 'usuario-medico',
      fecha: HOY_DEMO,
    });
    const c = cs.find((x) => x.id === 'conf-0001');
    expect(c?.resolucion).toEqual({
      tipo: 'preferida',
      instrumentoId: 'polar-h10',
      por: 'usuario-medico',
      fecha: HOY_DEMO,
    });
  });

  it('la interfaz registra la resolución en la auditoría del titular', async () => {
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Conflictos/ }));
    const conflicto = await screen.findByText(/Conflicto en fc_reposo/);
    const tarjeta = conflicto.closest('section');
    if (!tarjeta) throw new Error('no se encontró la tarjeta del conflicto');
    const botones = within(tarjeta).getAllByRole('button', { name: /Aplicar/ });
    await userEvent.click(botones[0] as HTMLElement);

    await waitFor(() => {
      const eventos = almacenAuditoria.getState().eventos;
      expect(eventos.some((e) => e.tipo === 'resolucion_conflicto')).toBe(true);
    });
  });

  it('la salida alternativa no se puede aplicar sin motivo escrito', async () => {
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Conflictos/ }));
    const conflicto = await screen.findByText(/Conflicto en fc_reposo/);
    const tarjeta = conflicto.closest('section');
    if (!tarjeta) throw new Error('no se encontró la tarjeta del conflicto');
    const botones = within(tarjeta).getAllByRole('button', { name: /Aplicar/ });
    expect(botones[1]).toBeDisabled();
  });
});

/* ================================================================== */
describe('RF-DIS-004 · la calibración vencida bloquea', () => {
  it('el canal de un instrumento con calibración vencida queda bloqueado, no «a revisar»', () => {
    const est = estadoDeCanal(canal('moxy-smo2'), undefined, HOY_DEMO);
    expect(est.clase).toBe('bloqueado_calibracion');
  });

  it('el bloqueo declara el módulo de origen del dato', () => {
    const est = estadoDeCanal(canal('inbody-r'), undefined, '2027-01-01');
    if (est.clase !== 'bloqueado_calibracion') throw new Error('debería estar bloqueado');
    expect(est.moduloOrigen).toBe('/comp');
  });

  it('el bloqueo gana al «sin mapear»: primero el instrumento, luego el mapeo', () => {
    expect(estadoDeCanal(canal('moxy-thb'), undefined, HOY_DEMO).clase).toBe('bloqueado_calibracion');
  });
});

/* ================================================================== */
describe('RF-DIS-005 · el sitio de medición forma parte del método', () => {
  it('dos sitios NIRS distintos no son la misma serie', () => {
    expect(sonComparables(METODOS.nirsVlDistal, METODOS.nirsVlProximal)).toBe(false);
    expect(explicarIncomparabilidad(METODOS.nirsVlDistal, METODOS.nirsVlProximal)).toContain(
      'sitio de medición',
    );
  });

  it('el mismo método consigo mismo sí es comparable', () => {
    expect(sonComparables(METODOS.hrvNocturna, METODOS.hrvNocturna)).toBe(true);
    expect(explicarIncomparabilidad(METODOS.hrvNocturna, METODOS.hrvNocturna)).toBeNull();
  });

  it('DXA y BIA no son intercambiables', () => {
    expect(sonComparables(METODOS.dxa, METODOS.bia)).toBe(false);
  });
});

/* ================================================================== */
describe('RF-DIS-006 · la cola conserva la hora original', () => {
  it('sincronizar no altera la fechaMedicion de lo encolado', async () => {
    const m: Medicion = {
      id: 'm-piscina',
      sujetoId: 'atl-001',
      dominio: 'R',
      variable: 'srpe',
      valor: 6,
      unidad: 'ua',
      metodo: METODOS.srpe,
      origen: 'manual',
      confianza: 'alta',
      autorId: 'atl-001',
      fechaMedicion: `${HOY_DEMO}T07:12:00Z`,
      fechaRegistro: `${HOY_DEMO}T07:12:00Z`,
      versionEsquema: '1.0.0',
    };
    almacenConexion.getState().encolar(m, `${HOY_DEMO}T19:40:00Z`);
    const enviados = await almacenConexion.getState().sincronizar(() => Promise.resolve(), `${HOY_DEMO}T19:40:00Z`);
    expect(enviados).toHaveLength(1);
    expect(enviados[0]?.medicion.fechaMedicion).toBe(`${HOY_DEMO}T07:12:00Z`);
    expect(almacenConexion.getState().cola).toHaveLength(0);
  });

  it('la pantalla muestra la hora de la medición junto a la de encolado', async () => {
    almacenConexion.getState().encolar(
      {
        id: 'm-cola',
        sujetoId: 'atl-001',
        dominio: 'R',
        variable: 'srpe',
        valor: 6,
        unidad: 'ua',
        metodo: METODOS.srpe,
        origen: 'manual',
        confianza: 'alta',
        autorId: 'atl-001',
        fechaMedicion: `${HOY_DEMO}T07:12:00Z`,
        fechaRegistro: `${HOY_DEMO}T07:12:00Z`,
        versionEsquema: '1.0.0',
      },
      `${HOY_DEMO}T19:40:00Z`,
    );
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Cola sin conexión/ }));
    const fila = await screen.findByText('srpe');
    const celda = fila.closest('tr')?.querySelector('[data-campo="hora-medicion"]');
    expect(celda?.textContent).toContain('07:12');
  });
});

/* ================================================================== */
describe('RF-DIS-007 · los días de piscina no son ceros', () => {
  it('las ausencias se declaran con motivo y autor, sin valor numérico', async () => {
    const as = await repositorioDispositivos.ausencias(SUJETO_PISCINA);
    expect(as.length).toBeGreaterThan(0);
    for (const a of as) {
      expect(a.motivo).not.toBe('');
      expect(a.declaradoPor).not.toBe('');
      expect(Object.keys(a)).not.toContain('valor');
    }
  });
});

/* ================================================================== */
describe('RF-DIS-008 · los agregadores no son trazables', () => {
  it('sus canales quedan «no_trazable» aunque estuvieran mapeados', () => {
    const est = estadoDeCanal(
      canal('apple-pasos'),
      { ...mapeoVacio('apple-pasos'), variable: 'pasos', unidadDestino: 'pasos', metodo: METODOS.agregador },
      HOY_DEMO,
    );
    expect(est.clase).toBe('no_trazable');
  });

  it('todos los canales de Apple Health y Google Fit lo son', () => {
    for (const id of ['apple-health', 'google-fit']) {
      for (const c of canalesDe(id)) {
        expect(estadoDeCanal(c, undefined, HOY_DEMO).clase).toBe('no_trazable');
      }
    }
  });

  it('la pantalla los marca como contexto, no como evidencia', async () => {
    montar();
    const panel = await waitFor(() => {
      const p = document.querySelector('[data-instrumento="apple-health"]');
      if (!p) throw new Error('sin panel');
      return p;
    });
    expect(panel.getAttribute('data-trazable')).toBe('false');
    expect(panel.textContent).toContain('no trazable');
  });
});

/* ================================================================== */
describe('RF-DIS-009 · panel de estado por dispositivo', () => {
  it('muestra última sincronización, firmware y vencimiento de la calibración', async () => {
    montar();
    const panel = await waitFor(() => {
      const p = document.querySelector('[data-instrumento="polar-h10"]');
      if (!p) throw new Error('sin panel');
      return p;
    });
    expect(panel.querySelector('[data-campo="ultima-sincronizacion"]')?.textContent).not.toBe('');
    expect(panel.textContent).toContain('5.1.6');
    expect(panel.querySelector('[data-campo="calibracion"]')?.getAttribute('data-vencida')).toBe('false');
  });

  it('marca la calibración vencida del NIRS', async () => {
    montar();
    const panel = await waitFor(() => {
      const p = document.querySelector('[data-instrumento="moxy-5"]');
      if (!p) throw new Error('sin panel');
      return p;
    });
    expect(panel.querySelector('[data-campo="calibracion"]')?.getAttribute('data-vencida')).toBe('true');
    expect(panel.querySelector('[data-canal="moxy-smo2"]')?.getAttribute('data-estado')).toBe(
      'bloqueado_calibracion',
    );
  });
});

/* ================================================================== */
describe('RF-DIS-010 · auditoría de sincronizaciones', () => {
  it('cada sincronización declara la ventana que cubre, no solo su hora', async () => {
    const ss = await repositorioDispositivos.sincronizaciones();
    expect(ss.length).toBeGreaterThan(0);
    for (const s of ss) {
      expect(s.cubreDesde <= s.cubreHasta).toBe(true);
      expect(s.actorId).not.toBe('');
    }
  });

  it('la entrega rechazada por calibración vencida se conserva, no se descarta', async () => {
    const ss = await repositorioDispositivos.sincronizaciones();
    const fallida = ss.find((s) => s.resultado === 'fallida');
    expect(fallida?.detalle).toContain('retenidos');
  });

  it('el envío manual de la cola queda en la auditoría del titular', async () => {
    almacenConexion.getState().encolar(
      {
        id: 'm-cola-2',
        sujetoId: 'atl-001',
        dominio: 'R',
        variable: 'srpe',
        valor: 5,
        unidad: 'ua',
        metodo: METODOS.srpe,
        origen: 'manual',
        confianza: 'alta',
        autorId: 'atl-001',
        fechaMedicion: `${sumarDias(HOY_DEMO, -1)}T07:12:00Z`,
        fechaRegistro: `${sumarDias(HOY_DEMO, -1)}T07:12:00Z`,
        versionEsquema: '1.0.0',
      },
      `${HOY_DEMO}T19:40:00Z`,
    );
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Cola sin conexión/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Enviar la cola ahora/ }));
    await waitFor(() => {
      expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'sincronizacion')).toBe(true);
    });
  });
});
