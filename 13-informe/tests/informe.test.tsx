import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  METODOS,
  almacenAuditoria,
  almacenPermisos,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
  type Medicion,
  type PermisoRegistrado,
} from '@ah/kernel';
import {
  ETIQUETA_IA,
  PLANTILLAS,
  PPP_INFORME,
  PaginaInforme,
  ProcedenciaIncompletaError,
  aValorInforme,
  admisibles,
  componer,
  esTrazable,
  pieDe,
  puedeIncluirseComoValidado,
  validar,
  type ContenidoIA,
} from '@ah/informe';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaInforme />
    </QueryClientProvider>,
  );

const medicion = (over: Partial<Medicion> = {}): Medicion => ({
  id: 'm-1',
  sujetoId: 'atl-001',
  dominio: 'C',
  variable: 'ffm',
  valor: 52.4,
  unidad: 'kg',
  metodo: METODOS.dxa,
  instrumentoId: 'hologic-horizon-a',
  origen: 'dispositivo',
  confianza: 'alta',
  autorId: 'M. Rivas',
  fechaMedicion: `${HOY_DEMO}T09:00:00Z`,
  fechaRegistro: `${HOY_DEMO}T09:00:00Z`,
  versionEsquema: '1.0.0',
  ...over,
});

const permiso = (
  dominio: PermisoRegistrado['dominio'],
  rol: PermisoRegistrado['rol'],
  nivel: 'derivado' | 'crudo',
): PermisoRegistrado =>
  ({
    titularId: 'atl-001',
    dominio,
    rol,
    nivel,
    concedidoEn: HOY_DEMO,
    revocable: true,
  }) as PermisoRegistrado;

beforeEach(async () => {
  reiniciarRepositorios();
  almacenAuditoria.setState({ eventos: [] });
  window.history.replaceState({}, '', '/informe');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -120), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-001');
  almacenPermisos.getState().setTitular('atl-001');
  almacenPermisos.getState().setRolActivo('medico');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
});

/* ================================================================== */
describe('RF-INF-001 · compositor', () => {
  it('cada plantilla propone sus dominios y su grado de detalle', () => {
    expect(PLANTILLAS.federacion.dominios).toEqual(['R']);
    expect(PLANTILLAS.medico_externo.detalle).toBe('completo');
    expect(PLANTILLAS.atleta.dominios).toHaveLength(4);
  });

  it('la ventana temporal la hereda del cursor global', async () => {
    montar();
    expect(
      await screen.findByText(/La ventana temporal la hereda del cursor global/),
    ).toBeTruthy();
    // La ventana del cursor, y no otra, es la que encabeza el documento.
    const portada = document.querySelector('[data-componente="documento"] header');
    expect(portada?.textContent).toContain(String(sumarDias(HOY_DEMO, -120).slice(0, 4)));
  });
});

/* ================================================================== */
describe('RF-INF-002 · un dominio sin consentimiento se declara ausente', () => {
  it('el dominio no concedido sale en `omitidos`, no desaparece', () => {
    const c = componer('medico_externo', ['C', 'K', 'P'], [permiso('C', 'medico', 'crudo')], 'medico', 'atl-001');
    expect(c.secciones.map((s) => s.dominio)).toEqual(['C']);
    expect(c.omitidos.map((o) => o.dominio).sort()).toEqual(['K', 'P']);
    for (const o of c.omitidos) expect(o.motivo).not.toBe('');
  });

  it('la omisión estructural se distingue de la que decide el titular', () => {
    const c = componer('federacion', ['P'], [], 'admin', 'atl-001');
    expect(c.omitidos[0]?.estructural).toBe(true);
  });

  it('un nivel derivado entra, pero avisa de que no lleva los datos que lo sostienen', () => {
    const c = componer('medico_externo', ['R'], [permiso('R', 'medico', 'derivado')], 'medico', 'atl-001');
    expect(c.secciones[0]?.nivel).toBe('derivado');
    expect(c.secciones[0]?.aviso).toContain('No incluye los datos que lo sostienen');
  });

  it('la ausencia se imprime dentro del documento', async () => {
    // El informe consulta los permisos vivos del repositorio, no una copia.
    await repositorioPermisos.revocar('atl-001', 'K', 'medico');
    montar();
    const documento = await waitFor(() => {
      const d = document.querySelector('[data-componente="documento"]');
      if (!d) throw new Error('sin documento');
      return d;
    });
    await waitFor(() => {
      expect(documento.querySelector('[data-omitido="K"]')).not.toBeNull();
    });
    expect(documento.querySelector('[data-omitido="K"]')?.textContent).toContain(
      'no se incluye en el informe',
    );
  });
});

/* ================================================================== */
describe('RF-INF-003 · ninguna sección se sostiene en fuentes no trazables', () => {
  it('las mediciones de un agregador quedan excluidas por construcción', () => {
    const r = admisibles([
      medicion(),
      medicion({ id: 'm-2', instrumentoId: 'apple-health', variable: 'pasos', unidad: 'pasos' }),
    ]);
    expect(r.admitidas.map((m) => m.id)).toEqual(['m-1']);
    expect(r.excluidas[0]?.motivo).toContain('agregador');
  });

  it('una medición sin instrumento declarado tampoco entra', () => {
    const r = admisibles([medicion({ id: 'm-3', instrumentoId: undefined })]);
    expect(r.admitidas).toHaveLength(0);
    expect(r.excluidas[0]?.motivo).toContain('sin trazabilidad');
  });

  it('`esTrazable` es falso para los agregadores y verdadero para el resto', () => {
    expect(esTrazable(medicion())).toBe(true);
    expect(esTrazable(medicion({ instrumentoId: 'google-fit' }))).toBe(false);
    expect(esTrazable(medicion({ instrumentoId: undefined }))).toBe(false);
  });

  it('no existe una salida que permita incluirlas de todos modos', () => {
    const r = admisibles([medicion({ instrumentoId: 'apple-health' })]);
    expect(Object.keys(r).sort()).toEqual(['admitidas', 'excluidas']);
  });
});

/* ================================================================== */
describe('RF-INF-004 y RF-INF-008 · figuras exportables con su tabla anexa', () => {
  it('el informe exige 600 ppp y no lo deja configurar', () => {
    expect(PPP_INFORME).toBe(600);
  });

  it('la figura del informe lleva su tabla de datos siempre en el DOM', async () => {
    montar();
    const figura = await waitFor(() => {
      const f = document.querySelector('figure');
      if (!f) throw new Error('sin figura');
      return f;
    });
    expect(figura.querySelector('table')).not.toBeNull();
    expect(figura.querySelector('caption')?.textContent).not.toBe('');
  });
});

/* ================================================================== */
describe('RF-INF-005 · cada valor lleva su procedencia completa', () => {
  it('convierte una medición completa en una línea con los seis atributos', () => {
    const v = aValorInforme(medicion({ incertidumbre: { etm: 0.4, fuenteEtm: 'ETM del evaluador' } }));
    expect(v.unidad).toBe('kg');
    expect(v.metodo).toContain('DXA');
    expect(v.instrumento).toBe('Hologic Horizon A');
    expect(v.autor).toBe('M. Rivas');
    expect(v.fecha).not.toBe('');
    expect(v.incertidumbre).toContain('ETM');
  });

  it('rompe la exportación antes que emitir un número sin origen', () => {
    expect(() => aValorInforme(medicion({ unidad: '' }))).toThrow(ProcedenciaIncompletaError);
    expect(() => aValorInforme(medicion({ instrumentoId: undefined }))).toThrow(ProcedenciaIncompletaError);
    expect(() => aValorInforme(medicion({ autorId: '' }))).toThrow(ProcedenciaIncompletaError);
  });

  it('un valor no medido viaja como null, nunca como cero', () => {
    expect(aValorInforme(medicion({ valor: null })).valor).toBeNull();
  });

  it('la incertidumbre no declarada se dice, no se omite', () => {
    expect(aValorInforme(medicion()).incertidumbre).toBe('no declarada');
  });
});

/* ================================================================== */
describe('RF-INF-006 · el contenido de IA se marca y exige validación humana', () => {
  const borrador: ContenidoIA = {
    id: 'ia-t',
    texto: 'la ferritina desciende',
    apoyos: ['dos determinaciones de laboratorio'],
    validacion: null,
  };

  it('sin validación no puede incluirse como validado', () => {
    expect(puedeIncluirseComoValidado(borrador)).toBe(false);
  });

  it('validar exige nombre, rol y fecha', () => {
    const v = validar(borrador, 'Dra. I. Sepúlveda', 'medico', HOY_DEMO);
    expect(v.validacion).toEqual({ por: 'Dra. I. Sepúlveda', rol: 'medico', fecha: HOY_DEMO });
    expect(puedeIncluirseComoValidado(v)).toBe(true);
  });

  it('la etiqueta dice que no es una interpretación clínica', () => {
    expect(ETIQUETA_IA).toContain('No es una interpretación clínica');
  });

  it('la interfaz no ofrece incluirlo hasta que alguien lo valida', async () => {
    montar();
    const bloque = await waitFor(() => {
      const b = document.querySelector('[data-componente="bloque-ia"]');
      if (!b) throw new Error('sin bloque de IA');
      return b;
    });
    expect(within(bloque as HTMLElement).queryByLabelText(/incluir este texto/)).toBeNull();
    expect(bloque.querySelector('[data-validado="false"]')).not.toBeNull();

    await userEvent.type(within(bloque as HTMLElement).getByLabelText(/Quién valida/), 'Dra. I. Sepúlveda');
    await userEvent.click(within(bloque as HTMLElement).getByRole('button', { name: /Validar este texto/ }));

    await waitFor(() => {
      expect(document.querySelector('[data-validado="true"]')).not.toBeNull();
    });
    expect(screen.getByLabelText(/incluir este texto/)).toBeTruthy();
  });
});

/* ================================================================== */
describe('RF-INF-007 · pie permanente', () => {
  it('declara la naturaleza del producto y las versiones', () => {
    const p = pieDe(['ISAK 2019']);
    expect(p.naturaleza).toContain('apoyo a la decisión');
    expect(p.naturaleza).toContain('No es un dispositivo diagnóstico');
    expect(p.versionPlataforma).not.toBe('');
    expect(p.versionEsquema).not.toBe('');
    expect(p.protocolos).toEqual(['ISAK 2019']);
  });

  it('el pie aparece en el documento renderizado', async () => {
    montar();
    const pie = await waitFor(() => {
      const f = document.querySelector('[data-componente="pie-informe"]');
      if (!f) throw new Error('sin pie');
      return f;
    });
    expect(pie.textContent).toContain('apoyo a la decisión');
    expect(pie.textContent).toContain('sintéticos');
  });
});

/* ================================================================== */
describe('RF-INF-009 · cada exportación queda en la auditoría', () => {
  it('exportar registra el evento con el número de secciones y de ausencias', async () => {
    montar();
    await userEvent.click(await screen.findByRole('button', { name: /Imprimir o guardar en PDF/ }));
    await waitFor(() => {
      const e = almacenAuditoria.getState().eventos.find((x) => x.tipo === 'exportacion');
      expect(e).toBeDefined();
      expect(e?.detalle).toContain('secciones');
    });
  });
});

/* ================================================================== */
describe('RF-INF-010 · plantillas por destinatario, misma trazabilidad', () => {
  it('la de federación no propone dominio clínico ni psicológico', () => {
    expect(PLANTILLAS.federacion.dominios).not.toContain('K');
    expect(PLANTILLAS.federacion.dominios).not.toContain('P');
  });

  it('cambiar de plantilla cambia los dominios propuestos', async () => {
    montar();
    await userEvent.selectOptions(await screen.findByLabelText(/Plantilla/), 'federacion');
    await waitFor(() => {
      expect(screen.getByText(/una federación no necesita la historia clínica/)).toBeTruthy();
    });
  });

  it('las tres plantillas declaran que la trazabilidad no cambia', async () => {
    montar();
    expect(
      await screen.findByText(/La trazabilidad de cada valor es la misma en todas/),
    ).toBeTruthy();
  });
});
