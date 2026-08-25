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
} from '@ah/kernel';
import {
  INSTRUMENTOS,
  LEXICO_PROHIBIDO,
  PaginaPsicologia,
  SUJETO_VIA_RIESGO,
  cruda,
  derivarConsentido,
  detectarRiesgo,
  etiquetaCorte,
  reiniciarPsicologia,
  repositorioPsicologia,
  violaTono,
  visibilidadDe,
  type Resultado,
} from '@ah/psicologia';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaPsicologia />
    </QueryClientProvider>,
  );

const seleccionar = async (sujetoId: string, rol: 'psicologo' | 'entrenador' | 'medico' = 'psicologo') => {
  almacenSujeto.getState().seleccionar(sujetoId);
  almacenPermisos.getState().setTitular(sujetoId);
  almacenPermisos.getState().setRolActivo(rol);
  almacenPermisos.getState().cargar(await repositorioPermisos.listar(sujetoId));
};

beforeEach(async () => {
  reiniciarRepositorios();
  reiniciarPsicologia();
  almacenAuditoria.setState({ eventos: [] });
  window.history.replaceState({}, '', '/psi');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -60), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  await seleccionar('atl-002');
});

/* ================================================================== */
describe('salida del dominio · RF-PSI-008', () => {
  const resultado = (instrumentoId: string, p: number | null): Resultado => ({
    id: `r-${instrumentoId}`,
    sujetoId: 'atl-002',
    instrumentoId,
    fecha: HOY_DEMO,
    puntuacion: p === null ? null : cruda(p),
    centinelas: [],
    notas: null,
    autorId: 'atl-002',
  });

  it('sin consentimiento no sale nada, ni siquiera el semáforo', () => {
    const r = derivarConsentido([resultado('phq-9', 4)], INSTRUMENTOS, { concedido: false, vigenteHasta: null }, HOY_DEMO);
    expect(r.tipo).toBe('sin_consentimiento');
  });

  it('con el consentimiento caducado tampoco sale', () => {
    const r = derivarConsentido(
      [resultado('phq-9', 4)],
      INSTRUMENTOS,
      { concedido: true, vigenteHasta: sumarDias(HOY_DEMO, -1) },
      HOY_DEMO,
    );
    expect(r.tipo).toBe('sin_consentimiento');
    if (r.tipo === 'sin_consentimiento') expect(r.motivo).toMatch(/caducó/);
  });

  it('lo único que sale es verde, ámbar o rojo', () => {
    const r = derivarConsentido([resultado('phq-9', 22)], INSTRUMENTOS, { concedido: true, vigenteHasta: null }, HOY_DEMO);
    expect(r.tipo).toBe('derivado');
    if (r.tipo === 'derivado') expect(['verde', 'ambar', 'rojo']).toContain(r.nivel);
  });

  it('sin cribado respondido no hay derivado que emitir', () => {
    const r = derivarConsentido([resultado('phq-9', null)], INSTRUMENTOS, { concedido: true, vigenteHasta: null }, HOY_DEMO);
    expect(r.tipo).toBe('sin_dato');
  });
});

/* ================================================================== */
describe('detección de la vía de riesgo · RF-PSI-002', () => {
  it('un ítem centinela por encima de su umbral activa la vía', () => {
    const r = detectarRiesgo(
      [
        {
          id: 'r1',
          sujetoId: 'atl-003',
          instrumentoId: 'phq-9',
          fecha: HOY_DEMO,
          puntuacion: cruda(16),
          centinelas: [{ indice: 9, valor: 2 }],
          notas: null,
          autorId: 'atl-003',
        },
      ],
      INSTRUMENTOS,
    );
    expect(r.hayRiesgo).toBe(true);
    expect(r.itemCentinela).toMatch(/ítem 9/);
  });

  it('sin respuesta en el ítem centinela no se activa', () => {
    const r = detectarRiesgo(
      [
        {
          id: 'r1',
          sujetoId: 'atl-002',
          instrumentoId: 'phq-9',
          fecha: HOY_DEMO,
          puntuacion: cruda(16),
          centinelas: [{ indice: 9, valor: 0 }],
          notas: null,
          autorId: 'atl-002',
        },
      ],
      INSTRUMENTOS,
    );
    expect(r.hayRiesgo).toBe(false);
  });
});

/* ================================================================== */
describe('tono · RF-PSI-005 y RF-PSI-006', () => {
  it('el léxico de gamificación está prohibido y se detecta', () => {
    expect(violaTono('llevas una racha de 5 días')).not.toBeNull();
    expect(violaTono('¡Enhorabuena, tu mejor semana!')).not.toBeNull();
    expect(violaTono('has desbloqueado una insignia')).not.toBeNull();
    expect(violaTono('registro guardado')).toBeNull();
    expect(LEXICO_PROHIBIDO.length).toBeGreaterThan(8);
  });

  it('la interfaz del módulo no usa ninguna expresión prohibida', async () => {
    await seleccionar('atl-002');
    const { container: c } = montar();
    await waitFor(() => expect(c.textContent).toMatch(/Psicología/));
    for (const patron of LEXICO_PROHIBIDO) {
      expect(c.textContent ?? '', `viola el tono: ${patron}`).not.toMatch(patron);
    }
  });
});

/* ================================================================== */
describe('recordatorio de visibilidad · RF-PSI-007', () => {
  it('la dirección técnica NUNCA puede ver respuestas ni puntuaciones', () => {
    const lineas = visibilidadDe({ concedido: true, vigenteHasta: null });
    const direccion = lineas.find((l) => l.rol.includes('dirección técnica'));
    expect(direccion?.puede).toBe(false);
    expect(direccion?.que).toMatch(/nunca/);
  });

  it('con consentimiento, entrenador y médico solo ven el semáforo', () => {
    const lineas = visibilidadDe({ concedido: true, vigenteHasta: null });
    for (const rol of ['entrenador', 'médic']) {
      const l = lineas.find((x) => x.rol.includes(rol));
      expect(l?.que).toMatch(/semáforo de tres niveles/);
    }
  });

  it('aparece en la pantalla y también en el formulario de registro', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelectorAll('[data-componente="recordatorio-visibilidad"]').length).toBeGreaterThanOrEqual(1);
    });
    await usuario.click(await screen.findByRole('tab', { name: /registro diario/i }));
    await waitFor(() => {
      expect(c.querySelectorAll('[data-componente="recordatorio-visibilidad"]').length).toBeGreaterThanOrEqual(2);
    });
  });
});

/* ================================================================== */
describe('vía de riesgo en pantalla · RF-PSI-002 y RF-PSI-003', () => {
  it('CRÍTICO · con la vía abierta no se muestra ningún resultado numérico', async () => {
    await seleccionar(SUJETO_VIA_RIESGO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="via-riesgo"]')).not.toBeNull();
    });
    // Ni cifras, ni gráficos, ni pestañas de resultados.
    expect(c.querySelector('[data-dato="valor"]')).toBeNull();
    expect(c.querySelector('[data-componente="grafico"]')).toBeNull();
    expect(c.querySelector('svg[role="img"]')).toBeNull();
    expect(c.querySelector('[role="tablist"]')).toBeNull();
    expect(c.querySelector('[data-instrumento]')).toBeNull();
  });

  it('presenta contacto humano identificado, línea local y contacto de confianza', async () => {
    await seleccionar(SUJETO_VIA_RIESGO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="profesional-responsable"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="profesional-responsable"]')?.textContent).toMatch(/Ps\. M\. Larraín/);
    expect(c.querySelector('[data-componente="linea-local"]')?.textContent).toMatch(/Salud Responde/);
    expect(c.querySelector('[data-componente="contacto-confianza"]')?.textContent).toMatch(/madre/);
  });

  it('el escalado a una profesional identificada consta y la IA no gestiona · RF-PSI-003', async () => {
    await seleccionar(SUJETO_VIA_RIESGO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="constancia-escalado"]')).not.toBeNull();
    });
    const constancia = c.querySelector('[data-componente="constancia-escalado"]') as HTMLElement;
    expect(constancia.textContent).toMatch(/Escalado a Ps\. M\. Larraín/);
    expect(constancia.textContent).toMatch(/no la gestiona, no la interpreta y no la cierra/);
  });

  it('la vía la cierra una persona con su nota, y entonces sí aparecen los resultados', async () => {
    const usuario = userEvent.setup();
    await seleccionar(SUJETO_VIA_RIESGO);
    const { container: c } = montar();
    await waitFor(() => expect(c.querySelector('[data-componente="via-riesgo"]')).not.toBeNull());

    const boton = screen.getByRole('button', { name: /registrar el cierre/i });
    expect(boton).toBeDisabled();

    await usuario.type(
      screen.getByLabelText(/qué se hizo y cuándo/i),
      'Contacto telefónico el mismo día; cita presencial mañana a las 09:00.',
    );
    await usuario.click(screen.getByRole('button', { name: /registrar el cierre/i }));

    await waitFor(() => {
      expect(c.querySelector('[role="tablist"]')).not.toBeNull();
    });
    expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'escalado')).toBe(true);
  });
});

/* ================================================================== */
describe('cribado · RF-PSI-001 y RF-PSI-011', () => {
  it('cada resultado lleva instrumento, versión y fecha', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-instrumento="phq-9"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-instrumento="phq-9"]') as HTMLElement;
    expect(bloque.textContent).toMatch(/PHQ-9/);
    expect(bloque.textContent).toMatch(/versión/);
  });

  it('un cuestionario no respondido es no medido, nunca cero ni normal', () => {
    const sinRespuesta = etiquetaCorte(null, INSTRUMENTOS[1]!);
    expect(sinRespuesta).toBe('no respondido');
  });

  it('cada instrumento declara sus puntos de corte y su fuente', () => {
    for (const i of INSTRUMENTOS) {
      expect(i.cortes.length).toBeGreaterThan(0);
      expect(i.fuente).toMatch(/PENDIENTE_VERIFICAR/);
      expect(i.version.length).toBeGreaterThan(0);
    }
  });
});

/* ================================================================== */
describe('vista del titular · RF-PSI-009 y RF-PSI-010', () => {
  it('las notas de sesión declaran su visibilidad restringida', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-nota]')).not.toBeNull();
    });
    expect(c.querySelector('[data-nota]')?.textContent).toMatch(/visible solo para el psicólogo y el titular/);
  });

  it('el titular puede exportar y eliminar, y ambas cosas quedan registradas', async () => {
    const usuario = userEvent.setup();
    await seleccionar('atl-002', 'psicologo');
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /mis datos/i }));
    await usuario.click(await screen.findByRole('button', { name: /exportar mis datos/i }));
    expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'exportacion')).toBe(true);

    await usuario.click(screen.getByRole('button', { name: /eliminar mis datos/i }));
    const dialogo = await screen.findByRole('dialog');
    await usuario.click(within(dialogo).getByRole('button', { name: /sí, eliminar/i }));
    await waitFor(() => {
      expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'eliminacion')).toBe(true);
    });
    expect(c.textContent).toMatch(/La constancia del ejercicio del derecho queda en tu registro/);
  });
});

/* ================================================================== */
describe('bloqueo para otros roles', () => {
  it('el entrenador no ve el dominio: solo el semáforo consentido', async () => {
    await seleccionar('atl-002', 'entrenador');
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-estado="sin_permiso"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-instrumento]')).toBeNull();
    expect(c.querySelector('[data-nota]')).toBeNull();
    expect(c.textContent).toMatch(/único derivado que sale del dominio/);
  });

  it('el médico tampoco alcanza el crudo', async () => {
    await seleccionar('atl-002', 'medico');
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-estado="sin_permiso"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-instrumento]')).toBeNull();
  });
});

describe('anti-requisito · ninguna puntuación en gráfico compartido', () => {
  it('la serie de ánimo solo contiene la variable psicológica', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /registro diario/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="grafico"]')).not.toBeNull();
    });
    const figuras = [...c.querySelectorAll('[data-componente="grafico"]')];
    expect(figuras.length).toBeGreaterThan(0);
    for (const f of figuras) {
      // Las columnas de la figura son las del dominio psicológico y ninguna más.
      const columnas = [...f.querySelectorAll('[data-alternativa-tabular="true"] th[scope="col"]')].map(
        (n) => n.textContent,
      );
      expect(columnas).toEqual(['Fecha', 'Estado de ánimo', 'Energía']);
      // Y el método declarado es el del cuestionario, no el de carga ni el de composición.
      const metodo = f.querySelector('[data-dato="metodo"]')?.textContent ?? '';
      expect(metodo).not.toMatch(/GPS|DXA|BIA|ISAK|laboratorio/i);
    }
  });
});

describe('repositorio psicológico · RF-PSI-004', () => {
  it('el registro diario del titular se guarda y se recupera', async () => {
    await repositorioPsicologia.registrarDiario('atl-002', HOY_DEMO, 5, 6, 'nota');
    const d = await repositorioPsicologia.diario('atl-002', HOY_DEMO, HOY_DEMO);
    expect(d[0]?.animo).toBe(5);
  });

  it('eliminar deja el dominio vacío', async () => {
    await repositorioPsicologia.eliminarTodo('atl-002');
    expect(await repositorioPsicologia.resultados('atl-002')).toHaveLength(0);
    expect(await repositorioPsicologia.notas('atl-002')).toHaveLength(0);
  });
});
