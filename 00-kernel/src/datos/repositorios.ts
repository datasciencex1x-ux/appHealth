import type {
  ConsultaMediciones,
  EventoAuditoria,
  Instrumento,
  Medicion,
  PermisoRegistrado,
  RepositorioAuditoria,
  RepositorioInstrumentos,
  RepositorioMediciones,
  RepositorioPermisos,
  RepositorioSujetos,
  Serie,
  Sujeto,
} from '../tipos';
import { claveMetodo } from '../tipos';
import { VERSION_ESQUEMA } from '../constantes';
import { enRango, rangoDias, soloDia } from '../dominio/fechas';
import { construirSerie } from '../dominio/series';
import { INSTRUMENTOS, instrumentoPorId } from './instrumentos';
import { auditoriaDe, medicionesDe, permisosDe, SUJETOS } from './fixtures';

/**
 * Capa de repositorios.
 *
 * NINGUN componente accede a las fixtures directamente. Toda lectura pasa por
 * estas interfaces, de modo que sustituir la fixture por una API real no
 * obliga a tocar un solo componente (§9 del preambulo).
 *
 * La latencia simulada es deliberada: obliga a los modulos a resolver el
 * estado `cargando` de verdad, con esqueleto por region.
 */

const LATENCIA_MS = 0;

const esperar = <T>(v: T): Promise<T> =>
  LATENCIA_MS === 0 ? Promise.resolve(v) : new Promise((r) => setTimeout(() => r(v), LATENCIA_MS));

/* ------------------------------------------------------------------ */

let secuenciaEnmienda = 0;
/** Mediciones anadidas en esta sesion (registros y enmiendas). */
const anadidas = new Map<string, Medicion[]>();

const todasDe = (sujetoId: string): Medicion[] => [
  ...medicionesDe(sujetoId),
  ...(anadidas.get(sujetoId) ?? []),
];

export const repositorioSujetos: RepositorioSujetos = {
  listar: () => esperar(SUJETOS),
  obtener: (id) => esperar(SUJETOS.find((s) => s.id === id) ?? null),
};

export const repositorioInstrumentos: RepositorioInstrumentos = {
  listar: () => esperar(INSTRUMENTOS),
  obtener: (id) => esperar(instrumentoPorId(id) ?? null),
};

function filtrar(q: ConsultaMediciones): Medicion[] {
  let salida = todasDe(q.sujetoId);
  if (q.dominio) salida = salida.filter((m) => m.dominio === q.dominio);
  if (q.variable) salida = salida.filter((m) => m.variable === q.variable);
  if (q.desde && q.hasta) {
    const rango: [string, string] = [q.desde, q.hasta];
    salida = salida.filter((m) => enRango(m.fechaMedicion, rango));
  }
  return salida;
}

export const repositorioMediciones: RepositorioMediciones = {
  consultar: (q) => esperar(filtrar(q)),

  async serie(q) {
    const mediciones = filtrar(q).filter((m) => claveMetodo(m.metodo) === q.metodoId || m.metodo.id === q.metodoId);
    if (mediciones.length === 0) return esperar<Serie | null>(null);
    const desde = q.desde ?? soloDia(mediciones[0]!.fechaMedicion);
    const hasta = q.hasta ?? soloDia(mediciones[mediciones.length - 1]!.fechaMedicion);
    const { serie } = construirSerie(mediciones, {
      fechas: rangoDias(desde, hasta),
      pregunta: `¿Cómo ha evolucionado ${q.variable}?`,
    });
    return esperar<Serie | null>(serie);
  },

  async guardar(m) {
    const lista = anadidas.get(m.sujetoId) ?? [];
    lista.push(m);
    anadidas.set(m.sujetoId, lista);
    return esperar(m);
  },

  /**
   * Las correcciones NO sobrescriben. Se registra una enmienda que apunta a la
   * medicion previa, y la previa permanece consultable (§2.10).
   */
  async enmendar(medicionId, valor, motivo, autorId) {
    const original = SUJETOS.map((s) => todasDe(s.id))
      .flat()
      .find((m) => m.id === medicionId);
    if (!original) throw new Error(`no existe la medición ${medicionId}`);
    secuenciaEnmienda += 1;
    const enmienda: Medicion = {
      ...original,
      id: `enm-${String(secuenciaEnmienda).padStart(5, '0')}`,
      valor,
      enmiendaDe: original.id,
      autorId,
      // La fecha de MEDICION no cambia: se enmienda el valor, no el momento.
      fechaRegistro: new Date().toISOString(),
      notas: motivo,
      versionEsquema: VERSION_ESQUEMA,
    };
    const lista = anadidas.get(original.sujetoId) ?? [];
    lista.push(enmienda);
    anadidas.set(original.sujetoId, lista);
    return esperar(enmienda);
  },

  /** Cadena completa de enmiendas de una medicion, de la mas antigua a la actual. */
  async historial(medicionId) {
    const todas = SUJETOS.map((s) => todasDe(s.id)).flat();
    const cadena: Medicion[] = [];
    let actual = todas.find((m) => m.id === medicionId);
    while (actual) {
      cadena.unshift(actual);
      const previa: Medicion | undefined = actual.enmiendaDe
        ? todas.find((m) => m.id === actual?.enmiendaDe)
        : undefined;
      actual = previa;
    }
    const posteriores = todas.filter((m) => m.enmiendaDe === medicionId);
    return esperar([...cadena, ...posteriores.filter((p) => !cadena.some((c) => c.id === p.id))]);
  },
};

/* ------------------------------------------------------------------ */

const permisosVivos = new Map<string, PermisoRegistrado[]>();

export const repositorioPermisos: RepositorioPermisos = {
  async listar(titularId) {
    if (!permisosVivos.has(titularId)) permisosVivos.set(titularId, permisosDe(titularId));
    return esperar(permisosVivos.get(titularId) ?? []);
  },
  async conceder(p) {
    const actuales = permisosVivos.get(p.titularId) ?? permisosDe(p.titularId);
    permisosVivos.set(p.titularId, [
      ...actuales.filter((x) => !(x.dominio === p.dominio && x.rol === p.rol)),
      p,
    ]);
    return esperar(undefined);
  },
  async revocar(titularId, dominio, rol) {
    const actuales = permisosVivos.get(titularId) ?? permisosDe(titularId);
    permisosVivos.set(
      titularId,
      actuales.filter((x) => !(x.dominio === dominio && x.rol === rol)),
    );
    return esperar(undefined);
  },
};

/* ------------------------------------------------------------------ */

const auditoriaViva = new Map<string, EventoAuditoria[]>();
let secuenciaAuditoria = 0;

export const repositorioAuditoria: RepositorioAuditoria = {
  async listar(titularId) {
    if (!auditoriaViva.has(titularId)) auditoriaViva.set(titularId, auditoriaDe(titularId));
    return esperar([...(auditoriaViva.get(titularId) ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha)));
  },
  async registrar(e) {
    secuenciaAuditoria += 1;
    const evento: EventoAuditoria = { ...e, id: `aud-viva-${String(secuenciaAuditoria).padStart(5, '0')}` };
    const actuales = auditoriaViva.get(e.titularId) ?? auditoriaDe(e.titularId);
    auditoriaViva.set(e.titularId, [evento, ...actuales]);
    return esperar(evento);
  },
};

/* ------------------------------------------------------------------ */

/** Instrumentos cuya calibracion ha vencido a la fecha dada (RF-DIS-004). */
export function instrumentosConCalibracionVencida(hoy: string): Instrumento[] {
  return INSTRUMENTOS.filter((i) => i.calibracion !== undefined && i.calibracion.vence < hoy);
}

/** Reinicia el estado vivo. Solo para tests. */
export function reiniciarRepositorios(): void {
  anadidas.clear();
  permisosVivos.clear();
  auditoriaViva.clear();
  secuenciaEnmienda = 0;
  secuenciaAuditoria = 0;
}

export type { Sujeto };
