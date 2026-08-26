import { HOY_DEMO, METODOS, SUJETO_PISCINA, sumarDias } from '@ah/kernel';
import { CANALES, type Conflicto, type Mapeo, type ResolucionConflicto } from './dominio';
import type { AusenciaDeclarada, RepositorioDispositivos, Sincronizacion } from './tipos';

/**
 * Estado sintetico del parque de instrumentos, semilla 42. Ningun componente
 * lee estas constantes: todo pasa por `repositorioDispositivos`.
 */

const esperar = <T>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(v), 0));

const VARIABLE_DE: Record<string, { variable: string; unidad: string; metodo: Mapeo['metodo']; factor: number }> = {
  'h10-rmssd': { variable: 'rmssd', unidad: 'ms', metodo: METODOS.hrvNocturna, factor: 1 },
  'h10-fc': { variable: 'fc', unidad: 'lpm', metodo: METODOS.hrvNocturna, factor: 1 },
  'moxy-smo2': { variable: 'smo2', unidad: '%', metodo: METODOS.nirsVlDistal, factor: 1 },
  'inbody-r': { variable: 'resistencia', unidad: 'ohm', metodo: METODOS.bia, factor: 1 },
  'inbody-xc': { variable: 'reactancia', unidad: 'ohm', metodo: METODOS.bia, factor: 1 },
  'dxa-ffm': { variable: 'masa_magra', unidad: 'kg', metodo: METODOS.dxa, factor: 0.001 },
  'dxa-dmo': { variable: 'dmo', unidad: 'g/cm2', metodo: METODOS.dxa, factor: 1 },
  'catapult-distancia': { variable: 'distancia_total', unidad: 'm', metodo: METODOS.gps, factor: 1 },
  'catapult-alta-velocidad': { variable: 'distancia_alta_velocidad', unidad: 'm', metodo: METODOS.gps, factor: 1 },
  'vald-cmj': { variable: 'cmj_altura', unidad: 'cm', metodo: METODOS.cmj, factor: 1 },
  'vald-asimetria': { variable: 'cmj_asimetria', unidad: '%', metodo: METODOS.cmj, factor: 1 },
};

const mapeoInicial = (): Mapeo[] =>
  CANALES.map((c) => {
    const d = VARIABLE_DE[c.id];
    if (!d) {
      return {
        canalId: c.id,
        variable: null,
        unidadDestino: null,
        factor: 1,
        metodo: null,
        declaradoPor: null,
        fecha: null,
      };
    }
    return {
      canalId: c.id,
      variable: d.variable,
      unidadDestino: d.unidad,
      factor: d.factor,
      metodo: d.metodo,
      declaradoPor: 'M. Rivas · fisiología',
      fecha: sumarDias(HOY_DEMO, -96),
    };
  });

const sincronizacionesIniciales = (): Sincronizacion[] => [
  {
    id: 'sync-0001',
    instrumentoId: 'polar-h10',
    fecha: `${HOY_DEMO}T08:12:00Z`,
    cubreDesde: `${sumarDias(HOY_DEMO, -1)}T23:40:00Z`,
    cubreHasta: `${HOY_DEMO}T06:05:00Z`,
    registros: 1,
    resultado: 'completa',
    detalle: 'ventana nocturna completa; RMSSD derivado de 22 340 intervalos RR.',
    actorId: 'atl-001',
  },
  {
    id: 'sync-0002',
    instrumentoId: 'catapult-vector-s7',
    fecha: `${sumarDias(HOY_DEMO, -1)}T19:44:00Z`,
    cubreDesde: `${sumarDias(HOY_DEMO, -1)}T17:30:00Z`,
    cubreHasta: `${sumarDias(HOY_DEMO, -1)}T19:02:00Z`,
    registros: 3,
    resultado: 'completa',
    detalle: 'sesión de campo de tres bloques.',
    actorId: 'J. Contreras · preparación física',
  },
  {
    id: 'sync-0003',
    instrumentoId: 'moxy-5',
    fecha: `${sumarDias(HOY_DEMO, -2)}T11:20:00Z`,
    cubreDesde: `${sumarDias(HOY_DEMO, -2)}T10:15:00Z`,
    cubreHasta: `${sumarDias(HOY_DEMO, -2)}T11:10:00Z`,
    registros: 0,
    resultado: 'fallida',
    detalle:
      'la entrega se rechazó: la calibración del instrumento estaba vencida en la fecha de medición. Los datos quedan retenidos, no descartados.',
    actorId: 'M. Rivas · fisiología',
  },
  {
    id: 'sync-0004',
    instrumentoId: 'apple-health',
    fecha: `${sumarDias(HOY_DEMO, -1)}T22:03:00Z`,
    cubreDesde: `${sumarDias(HOY_DEMO, -8)}T00:00:00Z`,
    cubreHasta: `${sumarDias(HOY_DEMO, -1)}T23:59:00Z`,
    registros: 8,
    resultado: 'parcial',
    detalle:
      'agregador no trazable: los datos entran marcados como contexto y no forman serie de expediente ni entran en informe.',
    actorId: 'atl-001',
  },
  {
    id: 'sync-0005',
    instrumentoId: 'vald-forcedecks',
    fecha: `${sumarDias(HOY_DEMO, -4)}T09:58:00Z`,
    cubreDesde: `${sumarDias(HOY_DEMO, -4)}T09:30:00Z`,
    cubreHasta: `${sumarDias(HOY_DEMO, -4)}T09:52:00Z`,
    registros: 6,
    resultado: 'completa',
    detalle: 'seis saltos válidos, dos descartados por despegue con flexión.',
    actorId: 'J. Contreras · preparación física',
  },
];

const conflictosIniciales = (): Conflicto[] => [
  {
    id: 'conf-0001',
    fecha: sumarDias(HOY_DEMO, -1),
    variable: 'fc_reposo',
    a: { instrumentoId: 'polar-h10', valor: 46, unidad: 'lpm', metodo: METODOS.hrvNocturna },
    b: { instrumentoId: 'polar-vantage-v3', valor: 51, unidad: 'lpm', metodo: METODOS.hrvOrtostatica },
    preferidaPorProtocolo: 'polar-h10',
    resolucion: null,
  },
  {
    id: 'conf-0002',
    fecha: sumarDias(HOY_DEMO, -12),
    variable: 'masa_magra',
    a: { instrumentoId: 'hologic-horizon-a', valor: 52.4, unidad: 'kg', metodo: METODOS.dxa },
    b: { instrumentoId: 'inbody-770', valor: 55.1, unidad: 'kg', metodo: METODOS.bia },
    preferidaPorProtocolo: 'hologic-horizon-a',
    resolucion: null,
  },
];

const ausenciasIniciales = (): AusenciaDeclarada[] =>
  [2, 5, 9, 12].map((d) => ({
    sujetoId: SUJETO_PISCINA,
    fecha: sumarDias(HOY_DEMO, -d),
    variable: 'distancia_total',
    motivo:
      'sesión en piscina: el GPS no mide distancia bajo el agua. No hay carga externa medible ese día; el valor no es cero, no existe.',
    declaradoPor: 'J. Contreras · preparación física',
  }));

let mapeos = mapeoInicial();
let sincronizaciones = sincronizacionesIniciales();
let conflictos = conflictosIniciales();
let ausencias = ausenciasIniciales();

export function reiniciarDispositivos(): void {
  mapeos = mapeoInicial();
  sincronizaciones = sincronizacionesIniciales();
  conflictos = conflictosIniciales();
  ausencias = ausenciasIniciales();
}

export const repositorioDispositivos: RepositorioDispositivos = {
  mapeos: () => esperar([...mapeos]),

  guardarMapeo(m, actorId, fecha) {
    mapeos = mapeos.map((x) => (x.canalId === m.canalId ? { ...m, declaradoPor: actorId, fecha } : x));
    return esperar([...mapeos]);
  },

  sincronizaciones: () => esperar([...sincronizaciones].sort((a, b) => b.fecha.localeCompare(a.fecha))),

  registrarSincronizacion(s) {
    sincronizaciones = [...sincronizaciones, s];
    return esperar([...sincronizaciones].sort((a, b) => b.fecha.localeCompare(a.fecha)));
  },

  conflictos: (_sujetoId: string) => esperar([...conflictos]),

  resolverConflicto(id, r: ResolucionConflicto) {
    conflictos = conflictos.map((c) => (c.id === id ? { ...c, resolucion: r } : c));
    return esperar([...conflictos]);
  },

  ausencias: (sujetoId) => esperar(ausencias.filter((a) => a.sujetoId === sujetoId)),

  paresDeMetodos: () =>
    esperar([
      { a: METODOS.nirsVlDistal, b: METODOS.nirsVlProximal },
      { a: METODOS.dxa, b: METODOS.bia },
      { a: METODOS.hrvNocturna, b: METODOS.hrvNocturna },
    ]),
};
