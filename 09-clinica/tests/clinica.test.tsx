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
  rangoDe,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
  type Medicion,
} from '@ah/kernel';
import { PaginaClinica, ValorLaboratorio, reiniciarClinica, repositorioClinico } from '@ah/clinica';

const lab = (variable: string, valor: number, fecha = HOY_DEMO): Medicion => ({
  id: `m-${variable}-${fecha}`,
  sujetoId: 'atl-001',
  dominio: 'K',
  variable,
  valor,
  unidad: variable === 'hemoglobina' ? 'g/dL' : 'ng/mL',
  metodo: METODOS.laboratorio,
  instrumentoId: 'lab-central',
  origen: 'manual',
  confianza: 'alta',
  autorId: 'med-001',
  fechaMedicion: `${fecha}T08:10:00Z`,
  fechaRegistro: `${fecha}T09:00:00Z`,
  versionEsquema: '1.0.0',
  incertidumbre: { cvPorcentual: 4.8 },
});

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaClinica />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  reiniciarClinica();
  almacenAuditoria.setState({ eventos: [] });
  window.history.replaceState({}, '', '/clin');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -365), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-001');
  almacenPermisos.getState().setTitular('atl-001');
  almacenPermisos.getState().setRolActivo('medico');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
});

/* ================================================================== */
describe('valor de laboratorio · RF-CLI-004 y RF-CLI-005', () => {
  it('muestra el rango de referencia CON su fuente', () => {
    const { container: c } = render(<ValorLaboratorio actual={lab('ferritina', 46)} previa={null} sexo="femenino" />);
    expect(c.querySelector('[data-dato="fuente-rango"]')?.textContent).toMatch(/PENDIENTE_VERIFICAR/);
    expect(c.querySelector('[data-dato="rango"]')?.textContent).toMatch(/rango de referencia/);
  });

  it('marca cuándo el rango procede de población deportiva · RF-CLI-003', () => {
    const { container: c } = render(<ValorLaboratorio actual={lab('ferritina', 46)} previa={null} sexo="femenino" />);
    expect(c.querySelector('[data-dato="rango"]')?.textContent).toMatch(/población deportiva/);
    expect(rangoDe('ferritina', { preferirDeportiva: true })?.especificoDeporte).toBe(true);
  });

  it('«esperable» es una categoría propia, distinta de riesgo', () => {
    const { container: c } = render(
      <ValorLaboratorio
        actual={lab('hemoglobina', 11.4)}
        previa={null}
        sexo="femenino"
        esperable={{ motivo: 'expansión plasmática del entrenamiento de resistencia' }}
      />,
    );
    expect(c.querySelector('[data-componente="valor-laboratorio"]')?.getAttribute('data-estado')).toBe('esperable');
    expect(c.querySelector('[data-dato="esperable"]')?.textContent).toMatch(/clínicamente esperable/);
  });

  it('sin rango declarado NO clasifica el valor', () => {
    const { container: c } = render(
      <ValorLaboratorio actual={lab('variable_sin_rango', 42)} previa={null} sexo="femenino" />,
    );
    expect(c.querySelector('[data-dato="sin-rango"]')?.textContent).toMatch(/no se clasifica/);
  });

  it('el delta respecto al previo no afirma cambio por debajo del error', () => {
    const { container: c } = render(
      <ValorLaboratorio
        actual={lab('ferritina', 46, HOY_DEMO)}
        previa={lab('ferritina', 47, sumarDias(HOY_DEMO, -90))}
        sexo="femenino"
      />,
    );
    expect(c.querySelector('[data-tipo="sin_cambio_detectable"]')).not.toBeNull();
  });

  it('expone la trazabilidad completa del valor · RF-CLI-006', async () => {
    const usuario = userEvent.setup();
    const { container: c } = render(<ValorLaboratorio actual={lab('ferritina', 46)} previa={null} sexo="femenino" />);
    await usuario.click(screen.getByText(/trazabilidad completa/i));
    const texto = c.textContent ?? '';
    for (const campo of ['laboratorio', 'instrumento', 'método', 'autor', 'versión de esquema']) {
      expect(texto.toLowerCase()).toContain(campo.toLowerCase());
    }
  });
});

/* ================================================================== */
describe('expediente clínico · RF-CLI-001, RF-CLI-008 y RF-CLI-013', () => {
  it('el dictamen lleva firma, fecha de emisión y caducidad · RF-CLI-002', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="dictamen"]')).not.toBeNull();
    });
    const d = c.querySelector('[data-componente="dictamen"]') as HTMLElement;
    expect(d.textContent).toMatch(/Apto con condiciones/);
    expect(d.querySelector('[data-dato="caducidad"]')?.textContent).toMatch(/caduca el/);
    expect(d.textContent).toMatch(/firmado por/);
  });

  it('las lesiones llevan codificación OSTRC con su fuente · RF-CLI-007', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /lesiones/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-lesion]')).not.toBeNull();
    });
    const lesion = c.querySelector('[data-lesion]') as HTMLElement;
    expect(lesion.textContent).toMatch(/OSTRC-H2/);
    expect(lesion.textContent).toMatch(/PENDIENTE_VERIFICAR/);
    expect(lesion.textContent).toMatch(/días perdidos/);
  });

  it('la recidiva se marca como tal', async () => {
    almacenSujeto.getState().seleccionar('atl-002');
    almacenPermisos.getState().setTitular('atl-002');
    almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-002'));
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /lesiones/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-recidiva="true"]')).not.toBeNull();
    });
  });

  it('el retorno al juego documenta la decisión compartida con sus desacuerdos · RF-CLI-009', async () => {
    almacenSujeto.getState().seleccionar('atl-002');
    almacenPermisos.getState().setTitular('atl-002');
    almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-002'));
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /retorno al juego/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-decision]')).not.toBeNull();
    });
    expect(c.querySelector('[data-desacuerdo]')?.textContent).toMatch(/entrenador/);
    // Cada criterio declara cumplido, no cumplido o sin evaluar.
    const criterios = [...c.querySelectorAll('[data-criterio]')].map((n) => n.getAttribute('data-cumplido'));
    expect(new Set(criterios)).toEqual(new Set(['true', 'false', 'null']));
  });

  it('el escalado de valor crítico se registra y admite acuse · RF-CLI-012', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="escalado"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-componente="escalado"]') as HTMLElement;
    expect(bloque.textContent).toMatch(/no depende de que nadie abra la aplicación/);
    expect(bloque.textContent).toMatch(/pendiente de acuse/);

    await usuario.click(within(bloque).getByRole('button', { name: /acusar recibo/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="escalado"]')?.textContent).toMatch(/acuse recibido/);
    });
    expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'escalado')).toBe(true);
  });

  it('declara que ninguna función automática emite el apto ni prescribe · anti-requisito', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="limite-ia"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="limite-ia"]')?.textContent).toMatch(
      /emite el dictamen de aptitud, ni diagnostica, ni prescribe/,
    );
  });

  it('la salud femenina está integrada en el eje temporal común · RF-CLI-011', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /salud femenina/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="ciclo"]')).not.toBeNull();
    });
    const ciclo = c.querySelector('[data-componente="ciclo"]') as HTMLElement;
    // Los días sin registrar se declaran, no se rellenan.
    expect(ciclo.querySelector('[data-fase="no_registrado"]')).not.toBeNull();
  });

  it('la anticoncepción hormonal advierte sobre la interpretación del ciclo', async () => {
    almacenSujeto.getState().seleccionar('atl-005');
    almacenPermisos.getState().setTitular('atl-005');
    almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-005'));
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /salud femenina/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="nota-anticoncepcion"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="nota-anticoncepcion"]')?.textContent).toMatch(
      /NO descarta baja disponibilidad energética/,
    );
  });

  it('la medicación declara cuál requiere autorización de uso terapéutico · RF-CLI-010', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('tab', { name: /medicación/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-medicamento]')).not.toBeNull();
    });
    expect(c.textContent).toMatch(/requiere autorización de uso terapéutico/);
    expect(c.querySelector('[data-aut]')?.textContent).toMatch(/vigente hasta el/);
  });

  it('sin permiso sobre el dominio clínico la sección se declara bloqueada', async () => {
    almacenPermisos.getState().setRolActivo('entrenador');
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-estado="sin_permiso"]')).not.toBeNull();
    });
    expect(c.textContent).toMatch(/Valoración clínica/);
  });
});

describe('repositorio clínico', () => {
  it('el proceso de retorno solo existe si hay lesión activa', async () => {
    expect(await repositorioClinico.rtp('atl-001')).toBeNull();
    expect(await repositorioClinico.rtp('atl-002')).not.toBeNull();
  });

  it('el acuse queda registrado en el escalado', async () => {
    const e = await repositorioClinico.registrarAcuse('esc-atl-001-1', 'med-001', HOY_DEMO);
    expect(e.acuse?.por).toBe('med-001');
  });
});
