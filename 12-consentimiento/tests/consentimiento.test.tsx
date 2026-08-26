import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DOMINIOS,
  HOY_DEMO,
  ROLES,
  almacenAuditoria,
  almacenPermisos,
  almacenSujeto,
  prohibeCrudoPsico,
  reiniciarRepositorios,
  repositorioPermisos,
  repositorioSujetos,
  resolverPermiso,
  useCursorTemporal,
  type Sujeto,
} from '@ah/kernel';
import {
  MINIMIZACION,
  NIVELES,
  PaginaConsentimiento,
  ROLES_CONCEDIBLES,
  TEXTOS,
  claseDeCelda,
  edadEn,
  ejemploDe,
  nivelesDe,
  titularidadDe,
} from '@ah/consentimiento';

const montar = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <PaginaConsentimiento />
    </QueryClientProvider>,
  );

const comoTitular = async (sujetoId = 'atl-001') => {
  almacenSujeto.getState().seleccionar(sujetoId);
  almacenPermisos.getState().setTitular(sujetoId);
  almacenPermisos.getState().setRolActivo('atleta');
  almacenPermisos.getState().cargar(await repositorioPermisos.listar(sujetoId));
};

beforeEach(async () => {
  reiniciarRepositorios();
  almacenAuditoria.setState({ eventos: [] });
  almacenPermisos.setState({ solicitudes: [] });
  window.history.replaceState({}, '', '/consent');
  useCursorTemporal.getState().reiniciar();
  almacenSujeto.getState().setSujetos(await repositorioSujetos.listar());
  await comoTitular();
});

/* ================================================================== */
describe('RF-CON-001 · matriz dominio × rol', () => {
  it('ofrece una celda por cada par concedible, sin incluir al propio titular', () => {
    expect(ROLES_CONCEDIBLES).not.toContain('atleta');
    expect(ROLES_CONCEDIBLES.length).toBe(ROLES.length - 1);
    expect(NIVELES).toEqual(['ninguno', 'derivado', 'crudo']);
  });

  it('la matriz se dibuja con las cuatro filas de dominio', async () => {
    montar();
    const tabla = await screen.findByRole('table', {
      name: /Nivel de acceso concedido a cada rol/,
    });
    for (const d of DOMINIOS) {
      expect(within(tabla).getAllByRole('rowheader').map((h) => h.textContent).join(' ')).toContain(
        d === 'C' ? 'Composición' : d === 'R' ? 'Rendimiento' : d === 'K' ? 'Valoración' : 'Psicología',
      );
    }
  });
});

/* ================================================================== */
describe('RF-CON-002 · el bloqueo estructural no es un «desactivado»', () => {
  it('psicología × entrenador y × dirección técnica no admiten nivel crudo', () => {
    for (const rol of ROLES) {
      const c = claseDeCelda('P', rol, 'crudo');
      expect(c.clase === 'bloqueo_estructural').toBe(prohibeCrudoPsico('P', rol));
    }
  });

  it('esos pares no ofrecen «crudo» entre sus niveles disponibles', () => {
    expect(nivelesDe('P', 'entrenador')).toEqual(['ninguno', 'derivado']);
    expect(nivelesDe('P', 'admin')).toEqual(['ninguno', 'derivado']);
    expect(nivelesDe('P', 'psicologo')).toEqual(['ninguno', 'derivado', 'crudo']);
    expect(nivelesDe('C', 'entrenador')).toEqual(['ninguno', 'derivado', 'crudo']);
  });

  it('el motivo dice que la combinación no existe, no que esté apagada', () => {
    const c = claseDeCelda('P', 'entrenador', 'crudo');
    if (c.clase !== 'bloqueo_estructural') throw new Error('debería estar bloqueada');
    expect(c.motivo).toContain('no existe en el modelo de datos');
    expect(c.techo).toBe('derivado');
  });

  it('la celda bloqueada se dibuja con su propio patrón y no como un botón desactivado', async () => {
    montar();
    await screen.findByRole('table', { name: /Nivel de acceso concedido/ });
    const celda = document.querySelector('[data-celda="P-entrenador"]');
    if (!celda) throw new Error('no se encontró la celda');
    expect(celda.querySelector('[data-bloqueo="estructural"]')).not.toBeNull();
    const botones = within(celda as HTMLElement).getAllByRole('button');
    expect(botones.map((b) => b.textContent)).not.toContain('dato completo');
  });

  it('el almacén rechaza en tiempo de ejecución lo que el tipo ya rechaza al compilar', () => {
    expect(() =>
      almacenPermisos.getState().conceder({
        titularId: 'atl-001',
        dominio: 'P',
        rol: 'entrenador',
        // El cast es deliberado: comprueba la guarda de tiempo de ejecución.
        nivel: 'crudo',
        concedidoEn: HOY_DEMO,
        revocable: true,
      } as never),
    ).toThrow(/estructural/i);
  });
});

/* ================================================================== */
describe('RF-CON-003 · cada celda explica qué verá ese rol, con ejemplo', () => {
  it('hay ejemplo para los tres niveles de los cuatro dominios', () => {
    for (const d of DOMINIOS) {
      for (const n of NIVELES) {
        const e = ejemploDe(d, n);
        expect(e.alcance.length).toBeGreaterThan(20);
        expect(e.muestra.valor).not.toBe('');
      }
    }
  });

  it('el derivado psicológico no enseña puntuaciones', () => {
    const e = ejemploDe('P', 'derivado');
    expect(e.muestra.valor).toBe('ámbar');
    expect(e.alcance).toContain('semáforo');
    expect(e.alcance).toContain('Nada más');
  });

  it('la interfaz renderiza el ejemplo al pedirlo', async () => {
    montar();
    await screen.findByRole('table', { name: /Nivel de acceso concedido/ });
    const celda = document.querySelector('[data-celda="C-nutricionista"]');
    if (!celda) throw new Error('no se encontró la celda');
    await userEvent.click(within(celda as HTMLElement).getByRole('button', { name: /Qué verá/ }));
    expect(await screen.findByText(/dentro de tu banda habitual|52,4|acceso no concedido/)).toBeTruthy();
  });
});

/* ================================================================== */
describe('RF-CON-004 · revocación en un clic', () => {
  it('revocar deja el nivel resuelto en «ninguno» con motivo declarado', async () => {
    almacenPermisos.getState().conceder({
      titularId: 'atl-001',
      dominio: 'C',
      rol: 'nutricionista',
      nivel: 'crudo',
      concedidoEn: HOY_DEMO,
      revocable: true,
    });
    expect(
      resolverPermiso(almacenPermisos.getState().permisos, 'C', 'nutricionista', 'atl-001').nivel,
    ).toBe('crudo');

    almacenPermisos.getState().revocar('C', 'nutricionista');
    const r = resolverPermiso(almacenPermisos.getState().permisos, 'C', 'nutricionista', 'atl-001');
    expect(r.nivel).toBe('ninguno');
    expect(r.motivo).not.toBe('');
    expect(r.rutaSolicitud).toContain('/consent');
  });

  it('un clic en la matriz basta, y queda en la auditoría', async () => {
    montar();
    await screen.findByRole('table', { name: /Nivel de acceso concedido/ });
    const celda = document.querySelector('[data-celda="R-entrenador"]');
    if (!celda) throw new Error('no se encontró la celda');
    await userEvent.click(within(celda as HTMLElement).getByRole('button', { name: 'nada' }));
    await waitFor(() => {
      expect(celda.getAttribute('data-nivel')).toBe('ninguno');
    });
    expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'cambio_permiso')).toBe(true);
  });
});

/* ================================================================== */
describe('RF-CON-005 · el titular ve quién ha mirado', () => {
  it('el registro se filtra por tipo y por dominio', async () => {
    almacenAuditoria.setState({ eventos: [] });
    almacenAuditoria.getState().registrar({
      titularId: 'atl-001',
      actorId: 'usuario-medico',
      actorRol: 'medico',
      tipo: 'consulta',
      dominio: 'K',
      detalle: 'consulta de la analítica',
      fecha: HOY_DEMO,
    });
    almacenAuditoria.getState().registrar({
      titularId: 'atl-001',
      actorId: 'usuario-nutricionista',
      actorRol: 'nutricionista',
      tipo: 'exportacion',
      dominio: 'C',
      detalle: 'exportación del plan',
      fecha: HOY_DEMO,
    });

    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Quién ha mirado/ }));
    expect(await screen.findByText('consulta de la analítica')).toBeTruthy();

    await userEvent.selectOptions(screen.getByLabelText(/Tipo de acceso/), 'exportacion');
    await waitFor(() => {
      expect(screen.queryByText('consulta de la analítica')).toBeNull();
    });
    expect(screen.getByText('exportación del plan')).toBeTruthy();
  });

  it('el registro solo se añade: no hay forma de editarlo desde la interfaz', async () => {
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Quién ha mirado/ }));
    const acciones = screen.queryAllByRole('button', { name: /Borrar|Eliminar|Editar/ });
    expect(acciones).toHaveLength(0);
  });
});

/* ================================================================== */
describe('RF-CON-006 · consentimiento por dominio, con versión del texto', () => {
  it('cada dominio tiene texto versionado y vigencia declarada', () => {
    for (const d of DOMINIOS) {
      expect(TEXTOS[d].version).toMatch(/^\d{4}\.\d+$/);
      expect(TEXTOS[d].vigenciaMeses).toBeGreaterThan(0);
      expect(TEXTOS[d].parrafos.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('el texto psicológico declara el bloqueo estructural y una vigencia más corta', () => {
    expect(TEXTOS.P.vigenciaMeses).toBe(6);
    expect(TEXTOS.P.parrafos.join(' ')).toContain('no existe en la plataforma');
  });

  it('conceder desde la matriz guarda la versión del texto y la vigencia', async () => {
    montar();
    await screen.findByRole('table', { name: /Nivel de acceso concedido/ });
    const celda = document.querySelector('[data-celda="K-medico"]');
    if (!celda) throw new Error('no se encontró la celda');
    await userEvent.click(within(celda as HTMLElement).getByRole('button', { name: 'dato completo' }));
    await waitFor(() => {
      const p = almacenPermisos.getState().permisos.find((x) => x.dominio === 'K' && x.rol === 'medico');
      expect(p?.versionTexto).toBe(TEXTOS.K.version);
      expect(p?.vigenteHasta).not.toBeUndefined();
    });
  });
});

/* ================================================================== */
describe('RF-CON-007 · exportación y revocación total', () => {
  it('revocar todo deja la lista de permisos vacía', async () => {
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Mis derechos/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Revocar todos los accesos/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Sí, revocar todo/ }));
    await waitFor(() => {
      expect(almacenPermisos.getState().permisos).toHaveLength(0);
    });
    expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'cambio_permiso')).toBe(true);
  });

  it('la exportación de permisos deja constancia del ejercicio del derecho', async () => {
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Mis derechos/ }));
    await userEvent.click(
      await screen.findByRole('button', { name: /Exportar mis permisos y consentimientos/ }),
    );
    await waitFor(() => {
      expect(almacenAuditoria.getState().eventos.some((e) => e.tipo === 'exportacion')).toBe(true);
    });
  });
});

/* ================================================================== */
describe('RF-CON-008 · minimización declarada', () => {
  it('cada dominio declara qué recoge, para qué, cuánto y con qué base', () => {
    expect(MINIMIZACION).toHaveLength(DOMINIOS.length);
    for (const l of MINIMIZACION) {
      expect(l.recoge).not.toBe('');
      expect(l.finalidad).not.toBe('');
      expect(l.conservacion).not.toBe('');
      expect(l.baseLegal).not.toBe('');
    }
  });

  it('la base legal nombra la norma chilena junto al RGPD', () => {
    expect(MINIMIZACION.map((l) => l.baseLegal).join(' ')).toContain('21.719');
  });
});

/* ================================================================== */
describe('RF-CON-009 · solicitudes de acceso', () => {
  it('un profesional bloqueado puede solicitar, y el titular rechaza sin justificar', async () => {
    almacenPermisos.getState().solicitar({
      titularId: 'atl-001',
      solicitanteId: 'usuario-entrenador',
      rol: 'entrenador',
      dominio: 'K',
      nivel: 'crudo',
      motivo: 'necesito saber si está disponible para competir',
      fecha: HOY_DEMO,
    });

    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Solicitudes de acceso/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Rechazar' }));

    await waitFor(() => {
      expect(almacenPermisos.getState().solicitudes[0]?.estado).toBe('rechazada');
    });
    expect(
      almacenAuditoria.getState().eventos.some((e) => e.tipo === 'solicitud_acceso'),
    ).toBe(true);
    // Rechazar no concede nada: el nivel que ya tenía sigue igual y no sube.
    expect(
      almacenPermisos.getState().permisos.find((p) => p.dominio === 'K' && p.rol === 'entrenador')?.nivel,
    ).not.toBe('crudo');
  });

  it('conceder desde la solicitud aplica el nivel pedido', async () => {
    almacenPermisos.getState().solicitar({
      titularId: 'atl-001',
      solicitanteId: 'usuario-entrenador',
      rol: 'entrenador',
      dominio: 'P',
      nivel: 'derivado',
      motivo: 'quiero saber si puedo contar con ella esta semana',
      fecha: HOY_DEMO,
    });
    montar();
    await userEvent.click(await screen.findByRole('tab', { name: /Solicitudes de acceso/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Conceder' }));
    await waitFor(() => {
      const p = almacenPermisos.getState().permisos.find((x) => x.dominio === 'P' && x.rol === 'entrenador');
      expect(p?.nivel).toBe('derivado');
    });
  });
});

/* ================================================================== */
describe('RF-CON-010 · menores y representación legal', () => {
  const conEdad = (anios: number, representante?: string): Sujeto => ({
    id: 'atl-x',
    nombre: 'Persona de prueba',
    deporte: 'atletismo',
    categoria: 'sub-18',
    fechaNacimiento: `${2026 - anios}-01-01`,
    sexo: 'femenino',
    representanteLegalId: representante,
    disponibilidad: 'disponible',
    senalesDisponibilidad: [],
    alertas: [],
    sintetico: true,
  });

  it('calcula la edad respecto al cursor, no al reloj del sistema', () => {
    expect(edadEn('2008-06-01', '2026-05-31')).toBe(17);
    expect(edadEn('2008-06-01', '2026-06-01')).toBe(18);
  });

  it('menor de 14: la titularidad la ejerce el representante legal', () => {
    const tit = titularidadDe(conEdad(12, 'rep-001'), HOY_DEMO);
    expect(tit.tipo).toBe('representada');
    if (tit.tipo === 'representada') expect(tit.representanteId).toBe('rep-001');
  });

  it('de 14 a 17: se ejerce de forma compartida, con asentimiento en psicología', () => {
    const tit = titularidadDe(conEdad(16, 'rep-002'), HOY_DEMO);
    expect(tit.tipo).toBe('compartida');
    if (tit.tipo === 'compartida') expect(tit.nota).toContain('asentimiento');
  });

  it('desde 18: titularidad propia', () => {
    expect(titularidadDe(conEdad(22), HOY_DEMO).tipo).toBe('propia');
  });

  it('la pantalla declara la representación cuando la persona es menor', async () => {
    const menor = almacenSujeto.getState().sujetos.find((s) => s.representanteLegalId !== undefined);
    if (!menor) throw new Error('la fixture no incluye ninguna persona menor');
    await comoTitular(menor.id);
    montar();
    expect(await screen.findByText(/representante legal|de forma compartida/)).toBeTruthy();
  });
});

/* ================================================================== */
describe('la matriz solo la opera el titular', () => {
  it('con un rol profesional los botones de nivel están desactivados', async () => {
    almacenPermisos.getState().setRolActivo('entrenador');
    montar();
    await screen.findByRole('table', { name: /Nivel de acceso concedido/ });
    const celda = document.querySelector('[data-celda="C-entrenador"]');
    if (!celda) throw new Error('no se encontró la celda');
    expect(within(celda as HTMLElement).getByRole('button', { name: 'nada' })).toBeDisabled();
  });
});
