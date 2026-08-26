import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  almacenAuditoria,
  almacenConexion,
  almacenCursor,
  almacenPermisos,
  almacenSalvaguarda,
  HOY_DEMO,
  instrumentosConCalibracionVencida,
  METODOS,
  navegar,
  objetivoNumerico,
  registrarAuditoria,
  reiniciarRepositorios,
  repositorioAuditoria,
  repositorioMediciones,
  repositorioPermisos,
  repositorioSujetos,
  resolverPermiso,
  SUJETO_ENMIENDA,
  SUJETO_SALVAGUARDA,
  SUJETO_SIN_CONSENTIMIENTO_PSICO,
  sumarDias,
  type Medicion,
  type PermisoRegistrado,
} from '@ah/kernel';

beforeEach(() => {
  reiniciarRepositorios();
  window.history.replaceState({}, '', '/');
  almacenCursor.getState().reiniciar();
  almacenConexion.setState({ cola: [], enLinea: true });
  almacenAuditoria.setState({ eventos: [] });
  almacenSalvaguarda.getState().desactivar();
});

/* ================================================================== */
describe('cursor temporal · RF-KRN-004', () => {
  it('hay un solo cursor y su fecha se propaga a cualquier lector', () => {
    const leidas: string[] = [];
    const cancelar = almacenCursor.subscribe((s) => leidas.push(s.fecha));
    almacenCursor.getState().setFecha(sumarDias(HOY_DEMO, -10));
    almacenCursor.getState().setFecha(sumarDias(HOY_DEMO, -5));
    cancelar();
    expect(leidas).toEqual([sumarDias(HOY_DEMO, -10), sumarDias(HOY_DEMO, -5)]);
  });

  it('persiste en la URL como ?t=, ?desde= y ?hasta=', () => {
    almacenCursor.getState().setFecha(sumarDias(HOY_DEMO, -30));
    const p = new URLSearchParams(window.location.search);
    expect(p.get('t')).toBe(sumarDias(HOY_DEMO, -30));
    expect(p.get('desde')).toBeTruthy();
    expect(p.get('hasta')).toBeTruthy();
  });

  it('acota la fecha al rango en lugar de salirse de él', () => {
    almacenCursor.getState().setRango([sumarDias(HOY_DEMO, -30), HOY_DEMO]);
    almacenCursor.getState().setFecha(sumarDias(HOY_DEMO, -300));
    expect(almacenCursor.getState().fecha).toBe(sumarDias(HOY_DEMO, -30));
  });

  it('la navegación NO pierde la ventana temporal · RF-TRI-009', () => {
    almacenCursor.getState().setFecha(sumarDias(HOY_DEMO, -12));
    navegar('/firma?sujeto=atl-002');
    const p = new URLSearchParams(window.location.search);
    expect(p.get('t')).toBe(sumarDias(HOY_DEMO, -12));
    expect(p.get('sujeto')).toBe('atl-002');
    expect(window.location.pathname).toBe('/firma');
  });
});

/* ================================================================== */
describe('permisos · RF-KRN-005 y §4', () => {
  const permisos: PermisoRegistrado[] = [
    { titularId: 'atl-001', dominio: 'P', rol: 'entrenador', nivel: 'derivado', concedidoEn: '2026-01-01', revocable: true },
    { titularId: 'atl-001', dominio: 'R', rol: 'entrenador', nivel: 'crudo', concedidoEn: '2026-01-01', revocable: true },
  ];

  it('el entrenador nunca alcanza el crudo psicológico, aunque haya consentimiento', () => {
    const r = resolverPermiso(permisos, 'P', 'entrenador', 'atl-001');
    expect(r.nivel).toBe('derivado');
    expect(r.estructural).toBe(true);
    expect(r.motivo.length).toBeGreaterThan(0);
  });

  it('el bloqueo se declara con un motivo en texto, nunca en silencio', () => {
    const r = resolverPermiso([], 'K', 'entrenador', 'atl-001');
    expect(r.nivel).toBe('ninguno');
    expect(r.motivo).toMatch(/no ha concedido/);
    expect(r.rutaSolicitud).toContain('/consent');
  });

  it('el titular ve siempre su propio dato crudo', () => {
    expect(resolverPermiso([], 'P', 'atleta', 'atl-001').nivel).toBe('crudo');
  });

  it('el psicólogo sí alcanza el crudo si el titular lo concede', () => {
    const conPsico: PermisoRegistrado[] = [
      { titularId: 'atl-001', dominio: 'P', rol: 'psicologo', nivel: 'crudo', concedidoEn: '2026-01-01', revocable: true },
    ];
    expect(resolverPermiso(conPsico, 'P', 'psicologo', 'atl-001').nivel).toBe('crudo');
  });

  it('el almacén rechaza en ejecución la concesión estructuralmente prohibida', () => {
    expect(() =>
      almacenPermisos.getState().conceder({
        titularId: 'atl-001',
        dominio: 'P',
        rol: 'entrenador',
        nivel: 'derivado',
        concedidoEn: '2026-01-01',
        revocable: true,
      } as PermisoRegistrado),
    ).not.toThrow();
    expect(() =>
      almacenPermisos.getState().conceder({
        titularId: 'atl-001',
        dominio: 'P',
        rol: 'entrenador',
        nivel: 'crudo',
        concedidoEn: '2026-01-01',
        revocable: true,
      } as unknown as PermisoRegistrado),
    ).toThrow(/estructural/i);
  });

  it('la fixture del atleta sin consentimiento no concede el derivado al entrenador', async () => {
    const p = await repositorioPermisos.listar(SUJETO_SIN_CONSENTIMIENTO_PSICO);
    expect(p.some((x) => x.dominio === 'P' && x.rol === 'entrenador')).toBe(false);
    expect(resolverPermiso(p, 'P', 'entrenador', SUJETO_SIN_CONSENTIMIENTO_PSICO).nivel).toBe('ninguno');
  });

  it('la revocación tiene efecto inmediato · RF-CON-004', async () => {
    await repositorioPermisos.revocar('atl-002', 'R', 'entrenador');
    const p = await repositorioPermisos.listar('atl-002');
    expect(p.some((x) => x.dominio === 'R' && x.rol === 'entrenador')).toBe(false);
  });
});

/* ================================================================== */
describe('salvaguarda · RF-KRN-006 y §5', () => {
  it('mientras esté activa, todo objetivo numérico devuelve null', () => {
    expect(objetivoNumerico(56.2)).toBe(56.2);
    almacenSalvaguarda.getState().activar('cribado LEA positivo', 'crib-1', HOY_DEMO);
    expect(objetivoNumerico(56.2)).toBeNull();
    expect(objetivoNumerico('2 400 kcal')).toBeNull();
  });

  it('la vía de derivación por defecto es la de Chile', () => {
    expect(almacenSalvaguarda.getState().via.pais).toBe('Chile');
    almacenSalvaguarda.getState().setPais('ES');
    expect(almacenSalvaguarda.getState().via.pais).toBe('España');
    almacenSalvaguarda.getState().setPais('CL');
  });
});

/* ================================================================== */
describe('cola sin conexión · RF-KRN-014', () => {
  const medicion: Medicion = {
    id: 'm-offline',
    sujetoId: 'atl-001',
    dominio: 'R',
    variable: 'srpe',
    valor: 480,
    unidad: 'ua',
    metodo: METODOS.srpe,
    origen: 'manual',
    confianza: 'alta',
    autorId: 'atl-001',
    fechaMedicion: '2026-08-20T07:12:00Z',
    fechaRegistro: '2026-08-20T07:12:00Z',
    versionEsquema: '1.0.0',
  };

  it('conserva la hora ORIGINAL de la medición aunque se sincronice horas después', async () => {
    almacenConexion.getState().setEnLinea(false);
    almacenConexion.getState().encolar(medicion, '2026-08-20T07:12:30Z');
    expect(almacenConexion.getState().cola).toHaveLength(1);

    almacenConexion.getState().setEnLinea(true);
    const enviados = await almacenConexion.getState().sincronizar(async () => {}, '2026-08-20T19:40:00Z');

    expect(enviados).toHaveLength(1);
    expect(enviados[0]?.medicion.fechaMedicion).toBe('2026-08-20T07:12:00Z');
    expect(almacenConexion.getState().cola).toHaveLength(0);
    expect(almacenConexion.getState().ultimaSincronizacion).toBe('2026-08-20T19:40:00Z');
  });

  it('un envío fallido permanece en cola y cuenta el intento', async () => {
    almacenConexion.getState().encolar(medicion, '2026-08-20T07:12:30Z');
    await almacenConexion.getState().sincronizar(async () => {
      throw new Error('sin ruta al servidor');
    }, '2026-08-20T19:40:00Z');
    const cola = almacenConexion.getState().cola;
    expect(cola).toHaveLength(1);
    expect(cola[0]?.intentos).toBe(1);
    expect(cola[0]?.medicion.fechaMedicion).toBe('2026-08-20T07:12:00Z');
  });
});

/* ================================================================== */
describe('auditoría · RF-KRN-015', () => {
  it('registra el evento y lo deja consultable por el titular', async () => {
    registrarAuditoria({
      titularId: 'atl-001',
      actorId: 'ent-002',
      actorRol: 'entrenador',
      tipo: 'consulta',
      dominio: 'R',
      detalle: 'consulta de carga externa',
      fecha: HOY_DEMO,
    });
    expect(almacenAuditoria.getState().del('atl-001')).toHaveLength(1);

    const evento = await repositorioAuditoria.registrar({
      titularId: 'atl-001',
      actorId: 'med-001',
      actorRol: 'medico',
      tipo: 'exportacion',
      detalle: 'exportación de informe federativo',
      fecha: HOY_DEMO,
    });
    const lista = await repositorioAuditoria.listar('atl-001');
    expect(lista.some((e) => e.id === evento.id)).toBe(true);
  });

  it('un escalado admite acuse de recibo · RF-CLI-012', () => {
    const e = registrarAuditoria({
      titularId: 'atl-001',
      actorId: 'sistema',
      actorRol: 'admin',
      tipo: 'escalado',
      detalle: 'valor crítico de hemoglobina',
      fecha: HOY_DEMO,
    });
    almacenAuditoria.getState().acusar(e.id, 'med-001', HOY_DEMO);
    expect(almacenAuditoria.getState().eventos[0]?.acuse?.por).toBe('med-001');
  });
});

/* ================================================================== */
describe('repositorios y fixtures · RF-KRN-017', () => {
  it('la fixture es determinista con semilla 42', async () => {
    const a = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'rmssd' });
    const b = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'rmssd' });
    expect(a.map((m) => m.valor)).toEqual(b.map((m) => m.valor));
  });

  it('marca los datos como sintéticos', async () => {
    const sujetos = await repositorioSujetos.listar();
    expect(sujetos.every((s) => s.sintetico === true)).toBe(true);
  });

  it('contiene huecos deliberados, no una serie completa', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'rmssd' });
    expect(m.some((x) => x.valor === null)).toBe(true);
  });

  it('contiene ausencias declaradas de carga externa, jamás ceros', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: 'atl-004', variable: 'carga_externa' });
    const ausencias = m.filter((x) => x.ausenciaDeclarada !== undefined);
    expect(ausencias.length).toBeGreaterThan(0);
    expect(ausencias.every((x) => x.valor === null)).toBe(true);
    expect(m.filter((x) => x.valor === 0)).toHaveLength(0);
  });

  it('contiene un caso de baja confianza', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: 'atl-006', variable: 'ffm' });
    expect(m.some((x) => x.confianza === 'baja')).toBe(true);
  });

  it('contiene una enmienda cuyo valor anterior sigue siendo consultable', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: SUJETO_ENMIENDA, variable: 'ferritina' });
    const enmienda = m.find((x) => x.enmiendaDe !== undefined);
    expect(enmienda).toBeDefined();
    const historial = await repositorioMediciones.historial(enmienda?.enmiendaDe as string);
    expect(historial.length).toBeGreaterThanOrEqual(2);
  });

  it('enmendar NO sobrescribe: crea un registro nuevo que apunta al anterior', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'ferritina' });
    const original = m[0] as Medicion;
    const valorOriginal = original.valor;
    const enmienda = await repositorioMediciones.enmendar(original.id, 99, 'error de transcripción', 'med-001');
    expect(enmienda.enmiendaDe).toBe(original.id);
    expect(enmienda.fechaMedicion).toBe(original.fechaMedicion);
    const despues = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'ferritina' });
    expect(despues.find((x) => x.id === original.id)?.valor).toBe(valorOriginal);
  });

  it('contiene un instrumento con la calibración vencida a la fecha de hoy', () => {
    const vencidos = instrumentosConCalibracionVencida(HOY_DEMO);
    expect(vencidos.map((i) => i.id)).toContain('moxy-5');
  });

  it('la atleta con salvaguarda tiene el motivo entre sus alertas', async () => {
    const s = await repositorioSujetos.obtener(SUJETO_SALVAGUARDA);
    expect(s?.alertas.some((a) => a.texto.includes('salvaguarda'))).toBe(true);
  });

  it('los agregadores de wearables no son trazables', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'pasos' });
    expect(m.every((x) => x.origen === 'agregador')).toBe(true);
  });

  it('mantiene tres años de dato diario para desplazarse sin recortes · RF-FIR-012', async () => {
    const m = await repositorioMediciones.consultar({ sujetoId: 'atl-002', variable: 'carga_externa' });
    expect(m.length).toBeGreaterThan(1000);
  });
});

/* ================================================================== */
describe('preferencias · RF-KRN-001', () => {
  it('el tema y la densidad se persisten', async () => {
    const { almacenPreferencias } = await import('@ah/kernel');
    almacenPreferencias.getState().setDensidad('compacta');
    expect(localStorage.getItem('ah.densidad')).toBe('compacta');
    almacenPreferencias.getState().setTema('oscuro');
    expect(localStorage.getItem('ah.tema')).toBe('oscuro');
    almacenPreferencias.getState().setDensidad('comoda');
    almacenPreferencias.getState().setTema('claro');
  });
});

/* ================================================================== */
describe('exportación de figura · RF-KRN-010', () => {
  it('resuelve las variables CSS a la paleta clara', async () => {
    const { resolverVariables } = await import('@ah/kernel');
    expect(resolverVariables('fill:var(--dom-C)')).toBe('fill:#c9800c');
    expect(resolverVariables('stroke:var(--texto-1)')).toBe('stroke:#14202e');
  });

  it('la figura exportada lleva fondo blanco y etiquetas en inglés', async () => {
    const { prepararSvgExportable, serializarSvg } = await import('@ah/kernel');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '400');
    svg.setAttribute('height', '200');
    const texto = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    texto.setAttribute('data-fig-en', 'Ferritin');
    texto.textContent = 'Ferritina';
    svg.appendChild(texto);
    document.body.appendChild(svg);

    const salida = serializarSvg(
      prepararSvgExportable(svg, { titulo: 'How has ferritin changed?', pie: ['Unit: ng/mL'] }),
    );
    expect(salida).toContain('fill="#ffffff"');
    expect(salida).toContain('Ferritin');
    expect(salida).not.toContain('>Ferritina<');
    expect(salida).toContain('Not a diagnostic device');
    svg.remove();
  });
});

/* ================================================================== */
describe('serialización determinista de la demo', () => {
  it('el generador con semilla 42 produce siempre la misma secuencia', async () => {
    const { crearDado } = await import('@ah/kernel');
    const a = Array.from({ length: 5 }, () => crearDado(42).entre(0, 1));
    const b = Array.from({ length: 5 }, () => crearDado(42).entre(0, 1));
    expect(a).toEqual(b);
    expect(vi.isMockFunction(Math.random)).toBe(false);
  });
});
