import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  HOY_DEMO,
  almacenPermisos,
  almacenSujeto,
  reiniciarRepositorios,
  repositorioSujetos,
  sumarDias,
  useCursorTemporal,
} from '@ah/kernel';
import {
  DESCRIPCION_CRITERIO,
  PaginaTriaje,
  calcularNecesidad,
  construirTriaje,
  ordenar,
  resumirGrupo,
  type CeldaDominio,
  type CeldaPsicologica,
  type FilaTriaje,
} from '@ah/triaje';

const celda = (dominio: 'C' | 'R' | 'K', estado: CeldaDominio['estado']): CeldaDominio => ({
  dominio,
  estado,
  ultima: null,
  diasDesde: 3,
  caducado: false,
});

const celdas = (c: CeldaDominio['estado'], r: CeldaDominio['estado'], k: CeldaDominio['estado']) => ({
  C: celda('C', c),
  R: celda('R', r),
  K: celda('K', k),
});

beforeEach(async () => {
  reiniciarRepositorios();
  window.history.replaceState({}, '', '/triaje');
  useCursorTemporal.getState().reiniciar();
  useCursorTemporal.getState().setRango([sumarDias(HOY_DEMO, -60), HOY_DEMO]);
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  almacenPermisos.getState().setRolActivo('entrenador');
});

describe('criterio de orden · RF-TRI-001', () => {
  it('el criterio está declarado en texto para cada clave', () => {
    for (const clave of ['necesidad', 'nombre', 'antiguedad', 'disponibilidad'] as const) {
      expect(DESCRIPCION_CRITERIO[clave].length).toBeGreaterThan(30);
    }
  });

  it('la necesidad nunca aparece sin su desglose', () => {
    const r = calcularNecesidad(
      celdas('riesgo', 'normal', 'atencion'),
      { clase: 'derivado', nivel: 'rojo', diasDesde: 2, caducado: false },
      false,
    );
    expect(r.necesidad).toBeGreaterThan(0);
    expect(r.aportaciones.length).toBeGreaterThanOrEqual(3);
    expect(r.aportaciones.every((a) => a.motivo.length > 5)).toBe(true);
  });

  it('la salvaguarda activa pesa más que cualquier otra señal aislada', () => {
    const sin = calcularNecesidad(celdas('normal', 'normal', 'normal'), { clase: 'no_medido' }, false);
    const con = calcularNecesidad(celdas('normal', 'normal', 'normal'), { clase: 'no_medido' }, true);
    expect(con.necesidad).toBeGreaterThan(sin.necesidad);
    expect(con.aportaciones[0]?.motivo).toMatch(/salvaguarda/);
  });

  it('un dominio bloqueado no aporta ni penaliza al orden', () => {
    const conBloqueo = calcularNecesidad(
      { ...celdas('normal', 'normal', 'normal'), K: { ...celda('K', null), motivoBloqueo: 'sin consentimiento' } },
      { clase: 'sin_permiso', motivo: 'sin consentimiento' },
      false,
    );
    expect(conBloqueo.necesidad).toBe(0);
  });

  it('ordena de mayor a menor necesidad y desempata por nombre', async () => {
    const sujetos = await repositorioSujetos.listar();
    const base = (nombre: string, necesidad: number): FilaTriaje => ({
      sujeto: { ...(sujetos[0] as (typeof sujetos)[number]), id: nombre, nombre },
      celdas: celdas('normal', 'normal', 'normal'),
      psico: { clase: 'no_medido' } as CeldaPsicologica,
      necesidad,
      aportaciones: [],
      salvaguardaActiva: false,
      dominiosSinDato: [],
    });
    const filas = [base('Zoe', 10), base('Ana', 40), base('Beto', 40)];
    expect(ordenar(filas, 'necesidad').map((f) => f.sujeto.nombre)).toEqual(['Ana', 'Beto', 'Zoe']);
    expect(ordenar(filas, 'nombre').map((f) => f.sujeto.nombre)).toEqual(['Ana', 'Beto', 'Zoe']);
  });
});

describe('estado parcial del grupo · RF-TRI-011', () => {
  it('nombra cuántos atletas y qué dominios faltan', async () => {
    const sujetos = await repositorioSujetos.listar();
    const fila = (dominiosSinDato: FilaTriaje['dominiosSinDato']): FilaTriaje => ({
      sujeto: sujetos[0] as (typeof sujetos)[number],
      celdas: celdas('normal', 'normal', 'normal'),
      psico: { clase: 'no_medido' },
      necesidad: 0,
      aportaciones: [],
      salvaguardaActiva: false,
      dominiosSinDato,
    });
    const r = resumirGrupo([fila(['K']), fila(['K', 'P']), fila([])]);
    expect(r.incompletos).toBe(2);
    expect(r.declaracion).toMatch(/2 de 3 atletas/);
    expect(r.declaracion).toMatch(/sin K/);
    expect(r.declaracion).toMatch(/sin decirlo/);
  });
});

describe('columna psicológica · RF-TRI-003', () => {
  it('la celda solo admite el derivado, la ausencia o el bloqueo', async () => {
    const sujetos = await repositorioSujetos.listar();
    const filas = await construirTriaje(sujetos, 'entrenador', [sumarDias(HOY_DEMO, -60), HOY_DEMO], HOY_DEMO);
    for (const f of filas) {
      expect(['derivado', 'no_medido', 'sin_permiso']).toContain(f.psico.clase);
      if (f.psico.clase === 'derivado') {
        expect(['verde', 'ambar', 'rojo']).toContain(f.psico.nivel);
        // El tipo no expone ninguna puntuación numérica.
        expect(Object.keys(f.psico)).not.toContain('puntuacion');
      }
    }
  });

  it('la atleta que revocó el consentimiento aparece bloqueada, no ausente', async () => {
    const sujetos = await repositorioSujetos.listar();
    const filas = await construirTriaje(sujetos, 'entrenador', [sumarDias(HOY_DEMO, -60), HOY_DEMO], HOY_DEMO);
    const quiroz = filas.find((f) => f.sujeto.id === 'atl-007');
    expect(quiroz?.psico.clase).toBe('sin_permiso');
  });
});

describe('pantalla de triaje · RF-TRI-002, RF-TRI-004, RF-TRI-008 y RF-TRI-010', () => {
  it('presenta una columna por dominio con su glifo', async () => {
    render(<PaginaTriaje />);
    const tabla = await screen.findByRole('table');
    const cabeceras = within(tabla).getAllByRole('columnheader').map((n) => n.textContent);
    expect(cabeceras.join(' ')).toMatch(/Composición/);
    expect(cabeceras.join(' ')).toMatch(/Rendimiento/);
    expect(cabeceras.join(' ')).toMatch(/Clínica/);
    expect(cabeceras.join(' ')).toMatch(/Psicología/);
  });

  it('el contador de la selección está siempre visible · RF-TRI-006', async () => {
    const { container: c } = render(<PaginaTriaje />);
    await waitFor(() => {
      expect(c.querySelector('[data-componente="contador-seleccion"]')).not.toBeNull();
    });
    expect(c.querySelector('[data-componente="contador-seleccion"]')?.textContent).toMatch(/de 8 atletas/);
  });

  it('filtrar reduce la selección y lo dice', async () => {
    const usuario = userEvent.setup();
    const { container: c } = render(<PaginaTriaje />);
    await screen.findByRole('table');
    await usuario.selectOptions(screen.getByLabelText(/categoría/i), 'Élite');
    await waitFor(() => {
      expect(c.querySelector('[data-componente="contador-seleccion"]')?.textContent).not.toMatch(/8 de 8/);
    });
  });

  it('la fila con salvaguarda activa no muestra ninguna cifra de composición · RF-TRI-007', async () => {
    const { container: c } = render(<PaginaTriaje />);
    await waitFor(() => {
      expect(c.querySelector('[data-fila="atl-001"]')).not.toBeNull();
    });
    const fila = c.querySelector('[data-fila="atl-001"]') as HTMLElement;
    expect(fila.getAttribute('data-salvaguarda')).toBe('true');
    const celdaC = fila.querySelector('[data-columna="C"]') as HTMLElement;
    expect(celdaC.textContent).toMatch(/cifras retiradas/);
    expect(celdaC.querySelector('[data-dato="valor"]')).toBeNull();
  });

  it('el porqué de la disponibilidad está a un clic, con chips navegables · RF-TRI-005', async () => {
    const usuario = userEvent.setup();
    const { container: c } = render(<PaginaTriaje />);
    await screen.findByRole('table');
    const boton = within(c.querySelector('[data-fila="atl-001"]') as HTMLElement).getByRole('button', {
      name: /disponibilidad/i,
    });
    await usuario.click(boton);
    await waitFor(() => {
      expect(c.querySelector('[data-componente="desglose"]')).not.toBeNull();
    });
    const desglose = c.querySelector('[data-componente="desglose"]') as HTMLElement;
    expect(within(desglose).getAllByRole('link').length).toBeGreaterThan(0);
  });

  it('seleccionar un atleta lleva a la vista integrada conservando el cursor · RF-TRI-009', async () => {
    const usuario = userEvent.setup();
    useCursorTemporal.getState().setFecha(sumarDias(HOY_DEMO, -12));
    render(<PaginaTriaje />);
    await screen.findByRole('table');
    await usuario.click(screen.getByRole('button', { name: /Valentina Ruiz-Tagle/ }));
    expect(window.location.pathname).toBe('/firma');
    expect(new URLSearchParams(window.location.search).get('t')).toBe(sumarDias(HOY_DEMO, -12));
    expect(new URLSearchParams(window.location.search).get('sujeto')).toBe('atl-001');
  });

  it('no presenta ningún ranking motivacional ni puntuación única · anti-requisitos', async () => {
    const { container: c } = render(<PaginaTriaje />);
    await screen.findByRole('table');
    // No hay columna de posición ordinal ni nota compuesta: la columna de
    // orden muestra el RECUENTO de señales, y el desglose está a un clic.
    const cabeceras = [...c.querySelectorAll('th[scope="col"]')].map((n) => n.textContent ?? '');
    expect(cabeceras.some((h) => /posición en el grupo|puesto|nº|ranking/i.test(h))).toBe(false);
    const celda = c.querySelector('[data-columna="necesidad"]');
    expect(celda?.textContent).toMatch(/señal/);
    expect(celda?.textContent).not.toMatch(/^\s*\d+\s*$/);
    // Ningún texto felicita ni compara atletas entre sí.
    expect(c.textContent).not.toMatch(/mejor atleta|peor atleta|felicidades|enhorabuena|nota global/i);
  });
});
