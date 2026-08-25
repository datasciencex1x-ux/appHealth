import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  HOY_DEMO,
  METODOS,
  almacenConexion,
  almacenPermisos,
  almacenSalvaguarda,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
} from '@ah/kernel';
import { PaginaAtleta } from '@ah/atleta';
import { LEXICO_PROHIBIDO } from '@ah/psicologia';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaAtleta />
    </QueryClientProvider>,
  );

beforeEach(async () => {
  reiniciarRepositorios();
  almacenConexion.setState({ cola: [], enLinea: true });
  almacenSalvaguarda.getState().desactivar();
  window.history.replaceState({}, '', '/atleta');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -14), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenSujeto.getState().seleccionar('atl-002');
  almacenPermisos.getState().setTitular('atl-002');
  almacenPermisos.getState().setRolActivo('atleta');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-002'));
});

describe('inicio del atleta · RF-ATL-001 a RF-ATL-010', () => {
  it('presenta qué toca hoy en una sola columna', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="hoy"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="comidas"]')).not.toBeNull();
    expect(c.querySelector('[data-componente="psicologico"]')).not.toBeNull();
  });

  it('el estado propio se cuenta en frases, sin puntuación compuesta · RF-ATL-002', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="estado-propio"]')).not.toBeNull();
    });
    const estado = c.querySelector('[data-componente="estado-propio"]') as HTMLElement;
    // Ni un número que resuma a la persona.
    expect(estado.querySelector('[data-dato="valor"]')).toBeNull();
    expect(estado.textContent).not.toMatch(/\b\d{1,3}\s*\/\s*100\b|puntuación|nota global/i);
  });

  it('las comidas del día son marcables · RF-ATL-003', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-comida="c1"]')).not.toBeNull();
    });
    const comida = c.querySelector('[data-comida="c1"]') as HTMLElement;
    expect(comida.getAttribute('data-hecha')).toBe('false');
    await usuario.click(comida);
    expect(c.querySelector('[data-comida="c1"]')?.getAttribute('data-hecha')).toBe('true');
  });

  it('la pauta de hidratación está visible', async () => {
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="hidratacion"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="hidratacion"]')?.textContent).toMatch(/mL/);
  });

  it('con salvaguarda activa no hay ningún objetivo numérico y sí vía de derivación · RF-ATL-004', async () => {
    almacenSujeto.getState().seleccionar('atl-001');
    almacenPermisos.getState().setTitular('atl-001');
    almacenPermisos.getState().cargar(await repositorioPermisos.listar('atl-001'));
    almacenSalvaguarda.getState().activar('cribado LEA positivo', 'crib-1', HOY_DEMO);
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="salvaguarda-atleta"]')).not.toBeNull();
    });
    const bloque = c.querySelector('[data-componente="salvaguarda-atleta"]') as HTMLElement;
    expect(bloque.textContent).toMatch(/Salud Responde/);
    expect(c.textContent).not.toMatch(/kcal|objetivo de peso|% de grasa/i);
  });

  it('el registro está a un toque · RF-ATL-005', async () => {
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('link', { name: /registrar la sesión/i }));
    expect(window.location.pathname).toBe('/registro');
  });

  it('da acceso al propio registro de auditoría y al consentimiento · RF-ATL-006', async () => {
    montar();
    expect(await screen.findByRole('link', { name: /quién puede ver qué/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /quién ha mirado tus datos/i })).toBeInTheDocument();
  });

  it('muestra el recordatorio de visibilidad antes del registro psicológico · RF-ATL-007', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(await screen.findByRole('button', { name: /registrar cómo estoy/i }));
    await waitFor(() => {
      expect(c.querySelector('[data-componente="recordatorio-visibilidad"]')).not.toBeNull();
    });
  });

  it('lo registrado sin conexión es visible para el atleta con su hora original · RF-ATL-008', async () => {
    almacenConexion.getState().setEnLinea(false);
    almacenConexion.getState().encolar(
      {
        id: 'm-cola',
        sujetoId: 'atl-002',
        dominio: 'R',
        variable: 'srpe',
        valor: 480,
        unidad: 'ua',
        metodo: METODOS.srpe,
        origen: 'manual',
        confianza: 'alta',
        autorId: 'atl-002',
        fechaMedicion: `${HOY_DEMO}T07:12:00Z`,
        fechaRegistro: `${HOY_DEMO}T07:12:00Z`,
        versionEsquema: '1.0.0',
      },
      `${HOY_DEMO}T07:12:30Z`,
    );
    const { container: c } = montar();
    await waitFor(() => {
      expect(c.querySelector('[data-componente="cola-atleta"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="cola-atleta"]')?.textContent).toMatch(/07:12/);
  });

  it('no hay rachas, insignias ni felicitaciones · RF-ATL-009', async () => {
    const { container: c } = montar();
    await waitFor(() => expect(c.textContent).toMatch(/Hoy/));
    for (const patron of LEXICO_PROHIBIDO) {
      expect(c.textContent ?? '', `viola el tono: ${patron}`).not.toMatch(patron);
    }
  });
});
