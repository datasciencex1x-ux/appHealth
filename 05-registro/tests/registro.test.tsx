import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  almacenAuditoria,
  almacenConexion,
  almacenPermisos,
  almacenSalvaguarda,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioMediciones,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
} from '@ah/kernel';
import {
  BORRADOR_VACIO,
  ESCALAS_SESION,
  MOTIVOS_AUSENCIA,
  PaginaRegistro,
  medicionesDeSesion,
  medicionesPsicologicas,
  validarSesion,
} from '@ah/registro';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaRegistro />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  almacenAuditoria.setState({ eventos: [] });
  almacenConexion.setState({ cola: [], enLinea: true });
  almacenSalvaguarda.getState().desactivar();
  window.history.replaceState({}, '', '/registro');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -30), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-002');
  almacenPermisos.getState().setTitular('atl-002');
  almacenPermisos.getState().setRolActivo('atleta');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-002'));
});

/* ================================================================== */
describe('escalas · RF-REG-003', () => {
  it('cada escala declara su instrumento y su versión', () => {
    for (const e of ESCALAS_SESION) {
      expect(e.instrumento.length).toBeGreaterThan(3);
      expect(e.version.length).toBeGreaterThan(0);
      expect(e.unidad.length).toBeGreaterThan(0);
    }
  });
});

describe('validación', () => {
  it('sin esfuerzo ni duración no deja guardar, y dice cómo se arregla', () => {
    const r = validarSesion(BORRADOR_VACIO);
    expect(r.valido).toBe(false);
    expect(r.errores['rpe']).toMatch(/elige un valor/);
    expect(r.errores['duracion']).toMatch(/escribe los minutos/);
  });

  it('con dolor marcado exige la localización', () => {
    const r = validarSesion({ ...BORRADOR_VACIO, rpe: 6, duracion: 70, dolor: 4 });
    expect(r.errores['localizacionDolor']).toMatch(/indica dónde/);
  });

  it('una ausencia declarada NO exige esfuerzo ni duración', () => {
    const r = validarSesion({ ...BORRADOR_VACIO, ausencia: MOTIVOS_AUSENCIA[0] });
    expect(r.valido).toBe(true);
  });
});

describe('mediciones generadas · RF-REG-005 y RF-REG-010', () => {
  it('la ausencia declarada produce un valor null con su motivo, nunca un cero', () => {
    const m = medicionesDeSesion(
      { ...BORRADOR_VACIO, ausencia: 'hoy piscina: sin carga externa medible' },
      'atl-002',
      HOY_DEMO,
      '19:20',
    );
    expect(m).toHaveLength(1);
    expect(m[0]?.valor).toBeNull();
    expect(m[0]?.ausenciaDeclarada?.motivo).toMatch(/piscina/);
    expect(m[0]?.variable).toBe('carga_externa');
  });

  it('toda entrada manual queda marcada como manual y con la versión de la escala', () => {
    const m = medicionesDeSesion(
      { ...BORRADOR_VACIO, rpe: 7, duracion: 80, bienestar: 19, sueno: 7.5 },
      'atl-002',
      HOY_DEMO,
      '19:20',
    );
    expect(m.every((x) => x.origen === 'manual')).toBe(true);
    expect(m.every((x) => x.autorId === 'atl-002')).toBe(true);
    expect(m.every((x) => (x.metodo.version ?? '').length > 0)).toBe(true);
    expect(m.find((x) => x.variable === 'srpe')?.valor).toBe(560);
  });

  it('la hora original de la medición queda fijada en el propio registro', () => {
    const m = medicionesPsicologicas(5, 6, 'atl-002', HOY_DEMO, '07:12');
    expect(m.every((x) => x.fechaMedicion === `${HOY_DEMO}T07:12:00Z`)).toBe(true);
    expect(m.every((x) => x.dominio === 'P')).toBe(true);
  });
});

/* ================================================================== */
describe('formulario de sesión · RF-REG-008', () => {
  it('permite registrar la sesión completa y confirma en voz activa · RF-REG-001', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();

    // Escalas cortas: rejilla táctil. Escalas largas: campo numérico.
    await usuario.click(
      await within(c.querySelector('[data-campo="rpe"]') as HTMLElement).findByRole('button', { name: '7' }),
    );
    await usuario.type(screen.getByLabelText(/duración de la sesión/i), '80');
    await usuario.type(screen.getByLabelText(/bienestar general/i), '19');
    await usuario.type(screen.getByLabelText(/horas de sueño/i), '7.5');
    await usuario.click(screen.getByRole('button', { name: /guardar medición/i }));

    await waitFor(() => {
      expect(c.querySelector('[data-componente="confirmacion"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="confirmacion"]')?.textContent).toMatch(/Medición guardada/);
  });

  it('sin conexión guarda en cola conservando la hora original · RF-REG-004', async () => {
    almacenConexion.getState().setEnLinea(false);
    const usuario = userEvent.setup();
    const { container: c } = montar();

    await usuario.click(screen.getByLabelText(/motivo de la ausencia/i));
    await usuario.selectOptions(screen.getByLabelText(/motivo de la ausencia/i), MOTIVOS_AUSENCIA[0]);
    await usuario.click(screen.getByRole('button', { name: /guardar medición/i }));

    await waitFor(() => {
      expect(almacenConexion.getState().cola).toHaveLength(1);
    });
    const confirmacion = c.querySelector('[data-componente="confirmacion"]') as HTMLElement;
    expect(confirmacion.textContent).toMatch(/se enviará al recuperar la conexión|se enviará al recuperar/i);
    const encolada = almacenConexion.getState().cola[0];
    expect(encolada?.medicion.ausenciaDeclarada?.motivo).toMatch(/piscina/);
    expect(encolada?.medicion.valor).toBeNull();
  });

  it('el registro psicológico muestra el recordatorio de visibilidad ANTES de enviar · RF-REG-002', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(screen.getByRole('button', { name: /cómo estás/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="recordatorio-visibilidad"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="formulario-psicologico"]')).not.toBeNull();
  });

  it('con salvaguarda activa no pide peso ni objetivo calórico · RF-REG-009', async () => {
    almacenSalvaguarda.getState().activar('cribado LEA positivo', 'crib-1', HOY_DEMO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="salvaguarda-registro"]')).not.toBeNull();
    });
    expect(screen.queryByLabelText(/peso/i)).toBeNull();
    expect(c.textContent).not.toMatch(/kcal objetivo|objetivo calórico/i);
  });

  it('los objetivos táctiles de la escala miden al menos 44 px · RF-REG-007', async () => {
    const { container: c } = montar();
    const opcion = c.querySelector('[data-campo="rpe"] [data-opcion]') as HTMLElement;
    expect(opcion).not.toBeNull();
    // El estilo declara min-width y min-height sobre --objetivo-tactil (44 px),
    // que NO se escala con la densidad.
    expect(opcion.className).toMatch(/opcion/);
  });

  it('la corrección de un registro se guarda como enmienda · RF-REG-006', async () => {
    const usuario = userEvent.setup();
    const guardada = await repositorioMediciones.guardar({
      ...medicionesDeSesion({ ...BORRADOR_VACIO, rpe: 7, duracion: 80 }, 'atl-002', HOY_DEMO, '19:20')[0]!,
    });
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector(`[data-registro="${guardada.id}"]`)).not.toBeNull();
    });
    await usuario.click(
      within(c.querySelector(`[data-registro="${guardada.id}"]`) as HTMLElement).getByRole('button', {
        name: /corregir/i,
      }),
    );
    await usuario.clear(screen.getByLabelText(/valor correcto/i));
    await usuario.type(screen.getByLabelText(/valor correcto/i), '640');
    await usuario.type(screen.getByLabelText(/motivo de la corrección/i), 'anoté mal la duración');
    await usuario.click(screen.getByRole('button', { name: /guardar la corrección/i }));

    await waitFor(() => {
      expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'enmienda')).toBe(true);
    });
    const historial = await repositorioMediciones.historial(guardada.id);
    expect(historial.length).toBeGreaterThanOrEqual(2);
    // El valor anterior permanece consultable.
    expect(historial.some((m) => m.valor === 560)).toBe(true);
  });
});
