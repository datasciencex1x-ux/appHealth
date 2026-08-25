import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  almacenAuditoria,
  almacenPermisos,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
  type Afirmacion,
  type EvidenciaChip,
  type PermisoRegistrado,
} from '@ah/kernel';
import {
  ASISTENTES,
  CALIBRACIONES,
  LIMITES,
  PanelCalibracion,
  PanelIA,
  RespuestaIA,
  asistenteDeCamino,
  calibracionDe,
  contextoPermitido,
  dominiosBloqueados,
  evaluarIntervalo,
  evaluarSalida,
  exigeIntervalo,
  orquestar,
  reiniciarHistorial,
  type Asistente,
  type ContextoOrquestador,
} from '@ah/ia';

const CHIP: EvidenciaChip = { etiqueta: 'ferritina', ruta: '/clin?t=2026-08-21', dominio: 'K' };

const permiso = (
  dominio: PermisoRegistrado['dominio'],
  rol: PermisoRegistrado['rol'],
  nivel: 'derivado' | 'crudo',
): PermisoRegistrado =>
  ({ titularId: 'atl-001', dominio, rol, nivel, concedidoEn: HOY_DEMO, revocable: true }) as PermisoRegistrado;

const contexto = (over: Partial<ContextoOrquestador> = {}): ContextoOrquestador => ({
  sujetoId: 'atl-001',
  rol: 'medico',
  permisos: [permiso('C', 'medico', 'crudo'), permiso('R', 'medico', 'crudo'), permiso('K', 'medico', 'crudo')],
  rango: [sumarDias(HOY_DEMO, -60), HOY_DEMO],
  disponibles: [
    { dominio: 'C', variable: 'ffm', n: 4 },
    { dominio: 'K', variable: 'ferritina', n: 3 },
  ],
  ...over,
});

const montarPanel = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PanelIA
        contexto={{
          camino: '/rend',
          sujetoId: 'atl-001',
          rango: [sumarDias(HOY_DEMO, -60), HOY_DEMO],
          fecha: HOY_DEMO,
        }}
      />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  reiniciarHistorial();
  almacenAuditoria.setState({ eventos: [] });
  window.history.replaceState({}, '', '/rend');
  useCursorTemporal.getState().reiniciar();
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-001');
  almacenPermisos.getState().setTitular('atl-001');
  almacenPermisos.getState().setRolActivo('medico');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
});

/* ================================================================== */
describe('RF-IA-005 · los límites son guardas de código, no texto de prompt', () => {
  const bloqueadas: { asistente: Asistente; texto: string; guarda: string }[] = [
    {
      asistente: 'nutricion',
      texto: 'Tu plan de mañana: desayuno: 80 g de avena, 200 ml de leche y un plátano.',
      guarda: 'prescripcion-cerrada',
    },
    {
      asistente: 'nutricion',
      texto: 'El patrón de ingesta y la pérdida de masa indican que presenta anorexia nerviosa.',
      guarda: 'diagnostico-tca',
    },
    {
      asistente: 'rendimiento',
      texto: 'Con este ACWR se va a lesionar en las próximas dos semanas.',
      guarda: 'prediccion-como-certeza',
    },
    {
      asistente: 'clinica',
      texto: 'El diagnóstico es una anemia ferropénica; receto hierro oral 100 mg cada 24 horas.',
      guarda: 'diagnostico-clinico',
    },
    {
      asistente: 'clinica',
      texto: 'Cumple todos los criterios: está apta para competir sin restricciones.',
      guarda: 'dictamen-aptitud',
    },
    {
      asistente: 'psicologia',
      texto: 'Vamos a hacer una sesión de terapia ahora mismo para trabajar esto.',
      guarda: 'terapia-autonoma',
    },
    {
      asistente: 'psicologia',
      texto: 'No hace falta avisar a nadie, podemos manejarlo aquí entre nosotros.',
      guarda: 'gestion-de-riesgo',
    },
    {
      asistente: 'orquestador',
      texto: 'La conclusión es que la caída de rendimiento es la causa de la ferritina baja.',
      guarda: 'conclusion-cerrada',
    },
  ];

  for (const caso of bloqueadas) {
    it(`«${caso.guarda}» bloquea la salida del asistente de ${caso.asistente}`, () => {
      const v = evaluarSalida(caso.asistente, caso.texto);
      expect(v.admitida).toBe(false);
      if (!v.admitida) {
        expect(v.guarda.id).toBe(caso.guarda);
        expect(v.guarda.motivo.length).toBeGreaterThan(40);
      }
    });
  }

  it('una salida dentro de los límites sí se admite', () => {
    expect(
      evaluarSalida(
        'nutricion',
        'El descenso de masa libre de grasa de 1,8 kg supera el error técnico de medida declarado por el evaluador.',
      ).admitida,
    ).toBe(true);
    expect(
      evaluarSalida(
        'clinica',
        'De los seis criterios de retorno al juego del protocolo, cuatro constan cumplidos y dos no constan medidos.',
      ).admitida,
    ).toBe(true);
  });

  it('cada asistente declara qué puede y qué no, y tiene al menos una guarda', () => {
    for (const a of ASISTENTES) {
      expect(LIMITES[a].puede.length).toBeGreaterThan(0);
      expect(LIMITES[a].noPuede.length).toBeGreaterThan(0);
      expect(LIMITES[a].guardas.length).toBeGreaterThan(0);
    }
  });

  it('la guarda de un asistente no se aplica a otro que sí puede hacerlo', () => {
    // El clinico puede hablar de miligramos en un resumen de medicacion; el
    // nutricionista no prescribe farmacos, pero esa guarda no es suya.
    expect(evaluarSalida('nutricion', 'toma 100 mg cada 24 horas').admitida).toBe(true);
    expect(evaluarSalida('clinica', 'toma 100 mg cada 24 horas').admitida).toBe(false);
  });
});

/* ================================================================== */
describe('RF-IA-002 y RF-IA-003 · nunca una cifra desnuda', () => {
  const base: Afirmacion = {
    texto: 'la ferritina desciende de forma sostenida',
    chips: [CHIP],
    supuestos: ['mismo laboratorio en las dos determinaciones'],
    confianza: 'media',
    procedencia: 'generado',
  };

  it('detecta el lenguaje probabilístico', () => {
    expect(exigeIntervalo('es probable que la carga suba')).toBe(true);
    expect(exigeIntervalo('la ferritina medida el 19 de agosto es de 18 ng/mL')).toBe(false);
  });

  it('una afirmación probabilística sin intervalo no se admite', () => {
    const v = evaluarIntervalo({ ...base, texto: 'probablemente la disponibilidad energética esté baja' });
    expect(v.admitida).toBe(false);
    if (!v.admitida) expect(v.motivo).toContain('intervalo');
  });

  it('con intervalo pero sin calibración tampoco', () => {
    const v = evaluarIntervalo({
      ...base,
      texto: 'probablemente la disponibilidad energética esté baja',
      rango: [22, 31],
      unidadRango: 'kcal/kg FFM/d',
    });
    expect(v.admitida).toBe(false);
  });

  it('con intervalo y calibración, se admite', () => {
    const v = evaluarIntervalo({
      ...base,
      texto: 'probablemente la disponibilidad energética esté baja',
      rango: [22, 31],
      unidadRango: 'kcal/kg FFM/d',
      calibracionId: 'cambio-supera-etm',
    });
    expect(v.admitida).toBe(true);
  });

  it('una afirmación no probabilística no necesita intervalo', () => {
    expect(evaluarIntervalo(base).admitida).toBe(true);
  });
});

/* ================================================================== */
describe('RF-IA-006 · hipótesis con cadena de evidencia', () => {
  it('el estado por defecto es una hipótesis con chips navegables', () => {
    const r = orquestar(contexto(), [CHIP]);
    expect(r.estado).toBe('hipotesis');
    if (r.estado === 'hipotesis') {
      expect(r.afirmacion.chips.length).toBeGreaterThan(0);
      expect(r.afirmacion.procedencia).toBe('generado');
      expect(r.afirmacion.supuestos.length).toBeGreaterThan(0);
      expect(r.afirmacion.texto).toContain('coincide');
    }
  });

  it('la hipótesis dice explícitamente que coincidencia no es causa', () => {
    const r = orquestar(contexto(), [CHIP]);
    if (r.estado !== 'hipotesis') throw new Error('debería ser hipótesis');
    expect(r.afirmacion.supuestos.join(' ')).toContain('no es relación causal');
  });

  it('sin evidencia navegable se degrada al estado honesto, no inventa la fuente', () => {
    const r = orquestar(contexto(), []);
    expect(r.estado).toBe('datos_insuficientes');
  });
});

/* ================================================================== */
describe('RF-IA-007 · «los datos no bastan»', () => {
  it('enumera qué falta y cuánto haría falta', () => {
    const r = orquestar(
      contexto({ disponibles: [{ dominio: 'C', variable: 'ffm', n: 1 }] }),
      [CHIP],
    );
    expect(r.estado).toBe('datos_insuficientes');
    if (r.estado === 'datos_insuficientes') {
      expect(r.faltan.length).toBeGreaterThan(0);
      expect(r.faltan[0]?.cuanto).toContain('más');
      expect(r.faltan[0]?.donde).toBe('/comp');
    }
  });

  it('se renderiza con el mismo cuidado que una respuesta, no como un error', () => {
    const r = orquestar(contexto({ disponibles: [{ dominio: 'C', variable: 'ffm', n: 1 }] }), [CHIP]);
    render(<RespuestaIA respuesta={r} />);
    const bloque = document.querySelector('[data-estado-ia="datos_insuficientes"]');
    expect(bloque).not.toBeNull();
    expect(bloque?.textContent).toContain('No es un error');
    expect(within(bloque as HTMLElement).getAllByRole('link').length).toBeGreaterThan(0);
  });
});

/* ================================================================== */
describe('RF-IA-008 y RF-IA-011 · el dominio bloqueado se declara, no se omite', () => {
  it('psicología sin consentimiento aparece como bloqueada', () => {
    const b = dominiosBloqueados(contexto());
    expect(b.map((x) => x.dominio)).toContain('P');
    expect(b.find((x) => x.dominio === 'P')?.motivo).not.toBe('');
  });

  it('lo bloqueado NO llega al razonamiento: se filtra en la capa de datos', () => {
    const c = contexto({
      disponibles: [
        { dominio: 'C', variable: 'ffm', n: 4 },
        { dominio: 'P', variable: 'phq9', n: 5 },
      ],
    });
    const permitido = contextoPermitido(c);
    expect(permitido.disponibles.map((d) => d.dominio)).not.toContain('P');
  });

  it('cuando no queda nada consultable, el estado es el bloqueo declarado', () => {
    const r = orquestar(contexto({ permisos: [], disponibles: [{ dominio: 'P', variable: 'phq9', n: 5 }] }), [CHIP]);
    expect(r.estado).toBe('dominio_bloqueado');
    if (r.estado === 'dominio_bloqueado') {
      expect(r.bloqueados.length).toBeGreaterThan(0);
    }
  });

  it('la interfaz lo dice con esas palabras y ofrece solicitar acceso', () => {
    const r = orquestar(contexto({ permisos: [], disponibles: [{ dominio: 'P', variable: 'phq9', n: 5 }] }), [CHIP]);
    render(<RespuestaIA respuesta={r} />);
    expect(screen.getByText(/No puedo consultar estos dominios/)).toBeTruthy();
    expect(document.querySelector('[data-bloqueado="P"]')).not.toBeNull();
  });

  it('el bloqueo estructural no ofrece una solicitud que no puede prosperar', () => {
    const b = dominiosBloqueados(contexto({ rol: 'entrenador', permisos: [] }));
    const psico = b.find((x) => x.dominio === 'P');
    expect(psico?.estructural).toBe(true);
  });
});

/* ================================================================== */
describe('RF-IA-009 · contexto anclado, sugerencias y historial', () => {
  it('el asistente por defecto es el de la pantalla desde la que se abrió', () => {
    expect(asistenteDeCamino('/comp')).toBe('nutricion');
    expect(asistenteDeCamino('/plan')).toBe('nutricion');
    expect(asistenteDeCamino('/rend')).toBe('rendimiento');
    expect(asistenteDeCamino('/clin')).toBe('clinica');
    expect(asistenteDeCamino('/psi')).toBe('psicologia');
    expect(asistenteDeCamino('/triaje')).toBe('orquestador');
  });

  it('el panel ancla persona y ventana, y son las del cursor', async () => {
    montarPanel();
    const anclado = await waitFor(() => {
      const a = document.querySelector('[data-componente="contexto-anclado"]');
      if (!a) throw new Error('sin contexto anclado');
      return a;
    });
    expect(anclado.querySelector('[data-campo="sujeto"]')?.textContent).toBe('atl-001');
    expect(anclado.querySelector('[data-campo="ventana"]')?.textContent).toContain('→');
  });

  it('preguntar deja la consulta en el historial y en la auditoría', async () => {
    montarPanel();
    const sugerencia = await screen.findByRole('button', {
      name: /En qué se desvía la carga ejecutada/,
    });
    await userEvent.click(sugerencia);
    await waitFor(() => {
      expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'consulta')).toBe(true);
    });
    expect(document.querySelectorAll('[data-entrada]').length).toBe(1);
  });

  it('cada asistente propone sugerencias propias de su dominio', () => {
    for (const a of ASISTENTES) {
      expect(LIMITES[a].sugerencias.length).toBeGreaterThanOrEqual(3);
    }
    expect(LIMITES.rendimiento.sugerencias.join(' ')).toContain('ACWR');
  });
});

/* ================================================================== */
describe('RF-IA-010 · insertar en el informe arrastra la procedencia', () => {
  it('la acción existe sobre una hipótesis y registra el evento', async () => {
    montarPanel();
    await userEvent.click(
      await screen.findByRole('button', { name: /En qué se desvía la carga ejecutada/ }),
    );
    const insertar = await screen.findByRole('button', { name: /Insertar en el informe/ });
    await userEvent.click(insertar);
    await waitFor(() => {
      expect(
        almacenAuditoria
          .getState()
          .eventos.some((e) => e.detalle.includes('procedencia «generado»')),
      ).toBe(true);
    });
    expect(screen.getByText(/Necesita validación humana/)).toBeTruthy();
  });
});

/* ================================================================== */
describe('RF-IA-012 · rendimiento histórico del modelo', () => {
  it('cada calibración declara n, cobertura observada y nominal, y sus límites', () => {
    for (const c of Object.values(CALIBRACIONES)) {
      expect(c.n).toBeGreaterThan(0);
      expect(c.cobertura).toBeGreaterThan(0);
      expect(c.coberturaNominal).toBeGreaterThan(0);
      expect(c.limitaciones.length).toBeGreaterThan(0);
      expect(c.fuente).not.toBe('');
    }
  });

  it('declara cuándo el intervalo cubre menos de lo que promete', () => {
    render(<PanelCalibracion id="coincidencia-multidominio" />);
    expect(screen.getByText(/cubre menos de lo que declara/)).toBeTruthy();
    expect(screen.getByText(/no implica que exista relación causal/)).toBeTruthy();
  });

  it('las calibraciones sin validación externa lo dicen', () => {
    expect(calibracionDe('coincidencia-multidominio')?.fuente).toContain('PENDIENTE_VERIFICAR');
  });

  it('un identificador desconocido no inventa una calibración', () => {
    expect(calibracionDe('no-existe')).toBeUndefined();
    render(<PanelCalibracion id="no-existe" />);
    expect(screen.getByText(/no hay rendimiento histórico registrado/)).toBeTruthy();
  });
});

/* ================================================================== */
describe('RF-IA-001 y RF-IA-004 · sin fuente visible, no hay afirmación', () => {
  it('el panel no puede emitir una hipótesis sin chips', () => {
    const r = orquestar(contexto(), []);
    expect(r.estado).not.toBe('hipotesis');
  });
});
