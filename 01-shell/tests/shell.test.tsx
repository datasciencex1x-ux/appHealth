import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  HOY_DEMO,
  almacenPermisos,
  almacenSalvaguarda,
  almacenSujeto,
  navegar,
  reiniciarRepositorios,
  SUJETO_SIN_CONSENTIMIENTO_PSICO,
  sumarDias,
  useCursorTemporal,
} from '@ah/kernel';
import { Shell, entradaDeRol, RUTAS } from '@ah/shell';

/** Dos «módulos» simulados que solo leen el cursor del kernel. */
function ModuloA() {
  const fecha = useCursorTemporal((s) => s.fecha);
  return <output data-modulo="a">{fecha}</output>;
}
function ModuloB() {
  const fecha = useCursorTemporal((s) => s.fecha);
  return <output data-modulo="b">{fecha}</output>;
}

beforeEach(() => {
  reiniciarRepositorios();
  window.history.replaceState({}, '', '/triaje');
  useCursorTemporal.getState().reiniciar();
  almacenSujeto.setState({ sujetoId: null, sujeto: null, sujetos: [] });
  almacenPermisos.getState().setRolActivo('entrenador');
  almacenSalvaguarda.getState().desactivar();
});

const montar = (hijos = (
  <>
    <ModuloA />
    <ModuloB />
  </>
)) => render(<Shell>{hijos}</Shell>);

describe('Shell · navegación y estructura · RF-SHL-001', () => {
  it('presenta las trece rutas agrupadas en las cuatro familias', async () => {
    montar();
    const nav = await screen.findByRole('navigation', { name: /navegación principal/i });
    for (const r of RUTAS) {
      expect(within(nav).getByText(r.etiqueta)).toBeInTheDocument();
    }
    expect(RUTAS).toHaveLength(13);
    for (const grupo of ['Contexto', 'Dominios', 'Instrumentos', 'Gobierno del dato']) {
      expect(within(nav).getByRole('heading', { name: grupo })).toBeInTheDocument();
    }
  });

  it('cada rol tiene su vista de entrada · RF-SHL-002', () => {
    expect(entradaDeRol('atleta')).toBe('/atleta');
    expect(entradaDeRol('entrenador')).toBe('/triaje');
    expect(entradaDeRol('nutricionista')).toBe('/plan');
    expect(entradaDeRol('medico')).toBe('/clin');
    expect(entradaDeRol('psicologo')).toBe('/psi');
  });

  it('las rutas sin permiso se DECLARAN bloqueadas, no se ocultan · RF-SHL-012', async () => {
    // La atleta atl-007 revocó el derivado psicológico al cuerpo técnico.
    almacenSujeto.setState({ sujetoId: SUJETO_SIN_CONSENTIMIENTO_PSICO });
    almacenPermisos.getState().setRolActivo('entrenador');
    const { container: c } = montar();
    await screen.findByRole('navigation', { name: /navegación principal/i });

    await waitFor(() => {
      const psi = c.querySelector('[data-ruta="psi"]');
      expect(psi?.getAttribute('data-bloqueada')).toBe('true');
    });
    const psi = c.querySelector('[data-ruta="psi"]');
    // La ruta sigue presente en la navegación: se declara, no desaparece.
    expect(psi?.textContent).toMatch(/Psicología/);
    expect(psi?.textContent).toMatch(/acceso no concedido/i);
  });

  it('una ruta con solo el derivado consentido se marca como parcial, no como abierta', async () => {
    almacenSujeto.setState({ sujetoId: 'atl-002' });
    almacenPermisos.getState().setRolActivo('entrenador');
    const { container: c } = montar();
    await screen.findByRole('navigation', { name: /navegación principal/i });
    await waitFor(() => {
      expect(c.querySelector('[data-ruta="psi"]')?.textContent).toMatch(/solo el derivado consentido/i);
    });
  });
});

describe('Shell · cursor temporal único · RF-SHL-005', () => {
  it('ACEPTACIÓN · cambiar la fecha en la shell la propaga a dos módulos a la vez', async () => {
    const { container: c } = montar();
    const entrada = c.querySelector('[data-dato="cursor-fecha"]') as HTMLInputElement;
    expect(entrada).not.toBeNull();

    const inicial = c.querySelector('[data-modulo="a"]')?.textContent;
    expect(c.querySelector('[data-modulo="b"]')?.textContent).toBe(inicial);

    const nueva = sumarDias(HOY_DEMO, -20);
    fireEvent.change(entrada, { target: { value: nueva } });

    expect(c.querySelector('[data-modulo="a"]')?.textContent).toBe(nueva);
    expect(c.querySelector('[data-modulo="b"]')?.textContent).toBe(nueva);
    expect(new URLSearchParams(window.location.search).get('t')).toBe(nueva);
  });

  it('las flechas mueven un día y mayúsculas+flecha una semana · RF-SHL-011', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    const entrada = c.querySelector('[data-dato="cursor-fecha"]') as HTMLInputElement;
    entrada.focus();
    const partida = useCursorTemporal.getState().fecha;

    await usuario.keyboard('{ArrowLeft}');
    expect(useCursorTemporal.getState().fecha).toBe(sumarDias(partida, -1));

    await usuario.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(useCursorTemporal.getState().fecha).toBe(sumarDias(partida, -8));

    await usuario.keyboard('{Home}');
    expect(useCursorTemporal.getState().fecha).toBe(useCursorTemporal.getState().rango[0]);
  });

  it('la navegación conserva la ventana temporal', async () => {
    montar();
    useCursorTemporal.getState().setFecha(sumarDias(HOY_DEMO, -33));
    navegar('/clin');
    expect(new URLSearchParams(window.location.search).get('t')).toBe(sumarDias(HOY_DEMO, -33));
  });
});

describe('Shell · cabecera de sujeto · RF-SHL-003 y RF-SHL-004', () => {
  it('muestra identidad, deporte, categoría y disponibilidad', async () => {
    montar();
    expect(await screen.findByRole('combobox', { name: /atleta en contexto/i })).toBeInTheDocument();
    expect(await screen.findByText(/Atletismo/)).toBeInTheDocument();
  });

  it('muestra la antigüedad del dato de los cuatro dominios', async () => {
    const { container: c } = montar();
    await screen.findByRole('group', { name: /antigüedad del dato por dominio/i });
    const grupo = c.querySelector('[aria-label*="Antigüedad"]');
    for (const d of ['C', 'R', 'K', 'P']) {
      expect(grupo?.querySelector(`[data-dominio="${d}"]`)).not.toBeNull();
    }
  });

  it('el porqué de la disponibilidad está a un clic, con chips navegables', async () => {
    const usuario = userEvent.setup();
    montar();
    const boton = await screen.findByRole('button', { name: /disponibilidad/i });
    await usuario.click(boton);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(await screen.findByText(/señales que determinan la disponibilidad/i)).toBeInTheDocument();
  });
});

describe('Shell · bandas persistentes · RF-SHL-009', () => {
  it('el aviso de producto de apoyo a la decisión no puede descartarse · RF-SHL-008', async () => {
    montar();
    expect(await screen.findByText(/No es un dispositivo diagnóstico/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /descartar|cerrar aviso/i })).toBeNull();
  });

  it('los datos sintéticos se declaran en pantalla · §2.11', async () => {
    montar();
    expect(await screen.findByText(/Datos de demostración/)).toBeInTheDocument();
  });

  it('con la salvaguarda activa la marca es global · RF-SHL-010', async () => {
    almacenSalvaguarda.getState().activar('cribado LEA positivo', 'crib-1', HOY_DEMO);
    montar();
    const marca = await screen.findByText(/Salvaguarda activa/);
    expect(marca).toBeInTheDocument();
    expect(screen.getByText(/Salud Responde/)).toBeInTheDocument();
  });
});

describe('Shell · accesibilidad y preferencias', () => {
  it('ofrece salto al contenido', async () => {
    montar();
    expect(await screen.findByRole('link', { name: /saltar al contenido/i })).toBeInTheDocument();
  });

  it('la densidad y el tema se aplican al documento · RF-SHL-007', async () => {
    const usuario = userEvent.setup();
    montar();
    await usuario.click(await screen.findByRole('button', { name: /compacta/i }));
    expect(document.documentElement.dataset.densidad).toBe('compacta');
    await usuario.click(screen.getByRole('button', { name: /cómoda/i }));
    expect(document.documentElement.dataset.densidad).toBe('comoda');
  });

  it('el panel del orquestador recuerda el contexto desde el que se abrió · RF-SHL-006', async () => {
    const usuario = userEvent.setup();
    window.history.replaceState({}, '', '/clin');
    render(
      <Shell
        panelIA={(ctx) => (
          <output data-contexto-panel>
            {ctx.camino}|{ctx.sujetoId}|{ctx.fecha}
          </output>
        )}
      >
        <ModuloA />
      </Shell>,
    );
    await usuario.click(await screen.findByRole('button', { name: /orquestador/i }));
    const salida = await screen.findByText(/\/clin\|/);
    expect(salida.textContent).toContain('/clin');
    expect(salida.textContent).toContain(useCursorTemporal.getState().fecha);
  });
});
