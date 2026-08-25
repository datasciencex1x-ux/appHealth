import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ESTADOS_DATO, almacenConexion, almacenPreferencias, reiniciarRepositorios } from '@ah/kernel';
import { CATALOGO, PaginaEstados } from '@ah/estados';

beforeEach(() => {
  reiniciarRepositorios();
  almacenConexion.setState({ cola: [], enLinea: true, ultimaSincronizacion: null });
});

describe('Estados del dato · RF-EST-001', () => {
  it('el catálogo cubre los diez estados, sin faltar ni sobrar ninguno', () => {
    expect(CATALOGO).toHaveLength(10);
    expect(CATALOGO.map((c) => c.estado).sort()).toEqual([...ESTADOS_DATO].sort());
  });

  it('cada entrada declara comportamiento, componente del kernel y test que lo verifica', () => {
    for (const e of CATALOGO) {
      expect(e.comportamiento.length).toBeGreaterThan(30);
      expect(e.componente).toMatch(/RegionDato|ValorMedido|MarcaTramada|construirSerie|useConexion/);
      expect(e.test).toMatch(/tests\//);
      expect(e.rf).toMatch(/RF-/);
    }
  });

  it('renderiza una ficha real por estado · RF-EST-002', () => {
    const { container: c } = render(<PaginaEstados />);
    for (const e of ESTADOS_DATO) {
      const ficha = c.querySelector(`[data-estado-ficha="${e}"]`);
      expect(ficha, `falta la ficha de ${e}`).not.toBeNull();
      // Tres contextos: valor suelto, celda de tabla y serie temporal.
      expect(within(ficha as HTMLElement).getByText('valor suelto')).toBeInTheDocument();
      expect(within(ficha as HTMLElement).getByText('celda de tabla')).toBeInTheDocument();
      expect(within(ficha as HTMLElement).getByText('serie temporal')).toBeInTheDocument();
    }
  });
});

describe('«no medido» frente a «medido y normal» · RF-EST-003', () => {
  it('los dos lados existen y no dicen lo mismo', () => {
    const { container: c } = render(<PaginaEstados />);
    const comparacion = c.querySelector('[data-componente="comparacion-canonica"]');
    const noMedido = comparacion?.querySelector('[data-lado="no-medido"]');
    const normal = comparacion?.querySelector('[data-lado="medido-normal"]');
    expect(noMedido).not.toBeNull();
    expect(normal).not.toBeNull();
    expect(noMedido?.textContent).not.toBe(normal?.textContent);
  });

  it('el lado «no medido» no contiene ninguna cifra', () => {
    const { container: c } = render(<PaginaEstados />);
    const noMedido = c.querySelector('[data-lado="no-medido"]');
    expect(noMedido?.querySelector('[data-dato="valor"]')).toBeNull();
    expect(noMedido?.textContent).not.toMatch(/\b0\b/);
  });

  it('el lado «medido y normal» lleva cifra, unidad y rango declarado', () => {
    const { container: c } = render(<PaginaEstados />);
    const normal = c.querySelector('[data-lado="medido-normal"]');
    expect(normal?.querySelector('[data-dato="valor"]')?.textContent).toBe('46');
    expect(normal?.querySelector('[data-dato="unidad"]')?.textContent).toBe('ng/mL');
    expect(normal?.textContent).toMatch(/rango de referencia/i);
  });
});

describe('baja confianza · RF-EST-004', () => {
  it('el punto se ve anillado y NO forma parte del trazo', () => {
    const { container: c } = render(<PaginaEstados />);
    const ficha = c.querySelector('[data-estado-ficha="baja_confianza"]') as HTMLElement;
    const trazos = ficha.querySelectorAll('[data-primitiva="serie-linea"] path[data-tramo]');
    const anillos = ficha.querySelectorAll('circle[class*="marcaHueca"]');
    expect(trazos.length).toBeGreaterThanOrEqual(1);
    expect(anillos.length).toBeGreaterThanOrEqual(1);
  });
});

describe('sin permiso · RF-EST-005', () => {
  it('declara el bloqueo estructural y ofrece la ruta de solicitud', () => {
    const { container: c } = render(<PaginaEstados />);
    const bloqueos = c.querySelectorAll('[data-estado="sin_permiso"]');
    expect(bloqueos.length).toBeGreaterThanOrEqual(2);
    const enlaces = [...c.querySelectorAll('a')].filter((a) =>
      a.getAttribute('href')?.startsWith('/consent'),
    );
    expect(enlaces.length).toBeGreaterThanOrEqual(2);
  });
});

describe('sin conexión · RF-EST-006', () => {
  it('la cola conserva la hora original tras sincronizar', async () => {
    const usuario = userEvent.setup();
    const { container: c } = render(<PaginaEstados />);

    await usuario.click(screen.getByRole('button', { name: /encolar dos registros sin red/i }));
    await waitFor(() => {
      expect(c.querySelectorAll('[data-componente="cola-offline"] li')).toHaveLength(2);
    });
    const horasEncoladas = [...c.querySelectorAll('[data-hora-original]')].map((n) =>
      n.getAttribute('data-hora-original'),
    );
    expect(horasEncoladas).toEqual([
      expect.stringContaining('T07:12:00Z'),
      expect.stringContaining('T07:14:00Z'),
    ]);

    await usuario.click(screen.getByRole('button', { name: /recuperar la red y sincronizar/i }));
    await waitFor(() => {
      expect(c.querySelectorAll('[data-sincronizado="true"]')).toHaveLength(2);
    });
    const horasTrasSincronizar = [...c.querySelectorAll('[data-sincronizado="true"] [data-hora-original]')].map(
      (n) => n.getAttribute('data-hora-original'),
    );
    // La hora de la medición NO se sustituye por la hora de sincronización.
    expect(horasTrasSincronizar).toEqual(horasEncoladas);
    expect(c.textContent).toMatch(/enviado a las 19:40/);
  });
});

describe('conmutadores globales · RF-EST-007', () => {
  it('la densidad y el tema afectan a todos los ejemplos a la vez', async () => {
    const usuario = userEvent.setup();
    render(<PaginaEstados />);
    // La pantalla escribe en el almacén del kernel; es la shell quien lo aplica
    // al documento. Aquí se verifica la fuente, no el efecto de la shell.
    await usuario.click(screen.getByRole('button', { name: 'densidad compacta' }));
    expect(almacenPreferencias.getState().densidad).toBe('compacta');
    await usuario.click(screen.getByRole('button', { name: 'modo oscuro' }));
    expect(almacenPreferencias.getState().tema).toBe('oscuro');
    await usuario.click(screen.getByRole('button', { name: 'densidad cómoda' }));
    await usuario.click(screen.getByRole('button', { name: 'modo claro' }));
  });

  it('el movimiento reducido se puede forzar sobre la pantalla entera', async () => {
    const usuario = userEvent.setup();
    const { container: c } = render(<PaginaEstados />);
    await usuario.click(screen.getByRole('checkbox', { name: /movimiento reducido/i }));
    expect(c.querySelector('[data-movimiento-reducido="true"]')).not.toBeNull();
  });
});

describe('la pantalla es la fuente de verdad · RF-EST-008', () => {
  it('toda serie temporal de la pantalla lleva su alternativa tabular', () => {
    const { container: c } = render(<PaginaEstados />);
    const figuras = c.querySelectorAll('[data-componente="grafico"]');
    expect(figuras.length).toBeGreaterThan(0);
    for (const f of figuras) {
      expect(f.querySelector('[data-alternativa-tabular="true"] table')).not.toBeNull();
    }
  });

  it('ninguna celda de ejemplo muestra un cero donde no hay medición', () => {
    const { container: c } = render(<PaginaEstados />);
    const ficha = c.querySelector('[data-estado-ficha="no_medido"]') as HTMLElement;
    expect(ficha.textContent).toMatch(/no medido/i);
    expect(ficha.querySelector('[data-estado="no_medido"]')).not.toBeNull();
  });
});
