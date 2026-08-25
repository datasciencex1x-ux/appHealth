import { HOY_DEMO, PENDIENTE, crearDado, rangoDias, sumarDias } from '@ah/kernel';
import { derivarConsentido } from './dominio';
import { cruda } from './tipos';
import type {
  ContextoCarrera,
  HabilidadPsicologica,
  Instrumento,
  Intervencion,
  NotaSesion,
  RepositorioPsicologia,
  Resultado,
  ViaRiesgo,
} from './tipos';

/**
 * Expediente psicologico sintetico, semilla 42.
 *
 * Sujeto con VIA DE RIESGO ABIERTA: `atl-003`. Es el caso que la plataforma
 * debe saber manejar, y por eso esta en la fixture.
 */

export const SUJETO_VIA_RIESGO = 'atl-003';

const FUENTE = (nombre: string) =>
  `${PENDIENTE} · ${nombre}: confirmar versión validada en español de Chile y sus puntos de corte`;

/**
 * RF-PSI-001 · cribado con herramientas validadas: SMHAT-1, PHQ-9, GAD-7, ABQ,
 * RESTQ-Sport, POMS y escalas de sueno, cada una con su instrumento, su version
 * y sus puntos de corte con fuente declarada.
 */
export const INSTRUMENTOS: Instrumento[] = [
  {
    id: 'smhat-1',
    nombre: 'SMHAT-1',
    version: '2020',
    descripcion: 'herramienta de cribado de salud mental en el deportista, con paso 1 de triaje y pasos siguientes por dominio.',
    rango: [0, 30],
    cortes: [
      { desde: 0, etiqueta: 'sin indicación de continuar el cribado' },
      { desde: 17, etiqueta: 'indicación de continuar con los cuestionarios específicos' },
    ],
    fuente: FUENTE('SMHAT-1'),
    duracionMedia: '3 min',
  },
  {
    id: 'phq-9',
    nombre: 'PHQ-9',
    version: 'es-CL 1.0',
    descripcion: 'nueve ítems sobre síntomas depresivos en las dos últimas semanas.',
    rango: [0, 27],
    cortes: [
      { desde: 0, etiqueta: 'sintomatología mínima' },
      { desde: 5, etiqueta: 'sintomatología leve' },
      { desde: 10, etiqueta: 'sintomatología moderada' },
      { desde: 15, etiqueta: 'sintomatología moderada-grave' },
      { desde: 20, etiqueta: 'sintomatología grave' },
    ],
    fuente: FUENTE('PHQ-9'),
    itemsCentinela: [
      {
        indice: 9,
        texto: 'ítem 9: pensamientos de que estaría mejor muerta o de hacerse daño',
        umbral: 1,
      },
    ],
    duracionMedia: '2 min',
  },
  {
    id: 'gad-7',
    nombre: 'GAD-7',
    version: 'es-CL 1.0',
    descripcion: 'siete ítems sobre síntomas de ansiedad generalizada en las dos últimas semanas.',
    rango: [0, 21],
    cortes: [
      { desde: 0, etiqueta: 'sintomatología mínima' },
      { desde: 5, etiqueta: 'sintomatología leve' },
      { desde: 10, etiqueta: 'sintomatología moderada' },
      { desde: 15, etiqueta: 'sintomatología grave' },
    ],
    fuente: FUENTE('GAD-7'),
    duracionMedia: '2 min',
  },
  {
    id: 'abq',
    nombre: 'ABQ',
    version: '2001',
    descripcion: 'cuestionario de burnout en el deportista: agotamiento, devaluación y reducción de la sensación de logro.',
    rango: [15, 75],
    cortes: [
      { desde: 15, etiqueta: 'sin indicación de agotamiento' },
      { desde: 38, etiqueta: 'indicación moderada' },
      { desde: 52, etiqueta: 'indicación alta' },
    ],
    fuente: FUENTE('ABQ'),
    duracionMedia: '4 min',
  },
  {
    id: 'restq-sport',
    nombre: 'RESTQ-Sport',
    version: '76',
    descripcion: 'balance entre estrés y recuperación en las tres últimas noches y días.',
    rango: [0, 6],
    cortes: [
      { desde: 0, etiqueta: 'balance favorable a la recuperación' },
      { desde: 3, etiqueta: 'balance equilibrado' },
      { desde: 4.2, etiqueta: 'balance desfavorable' },
    ],
    fuente: FUENTE('RESTQ-Sport'),
    duracionMedia: '10 min',
  },
  {
    id: 'poms',
    nombre: 'POMS',
    version: 'forma abreviada',
    descripcion: 'perfil de estados de ánimo en la última semana.',
    rango: [0, 100],
    cortes: [
      { desde: 0, etiqueta: 'perfil sin alteración destacable' },
      { desde: 45, etiqueta: 'perfil con alteración moderada' },
      { desde: 65, etiqueta: 'perfil con alteración marcada' },
    ],
    fuente: FUENTE('POMS'),
    duracionMedia: '5 min',
  },
  {
    id: 'psqi',
    nombre: 'Índice de calidad del sueño de Pittsburgh',
    version: 'es 1.0',
    descripcion: 'calidad del sueño en el último mes.',
    rango: [0, 21],
    cortes: [
      { desde: 0, etiqueta: 'calidad del sueño adecuada' },
      { desde: 6, etiqueta: 'calidad del sueño deficiente' },
    ],
    fuente: FUENTE('PSQI'),
    duracionMedia: '5 min',
  },
];

/* ------------------------------------------------------------------ */

const RESULTADOS = new Map<string, Resultado[]>();

function generarResultados(sujetoId: string): Resultado[] {
  const d = crearDado(42 + sujetoId.length * 7);
  const conRiesgo = sujetoId === SUJETO_VIA_RIESGO;
  const salida: Resultado[] = [];
  let n = 0;

  for (let i = 330; i >= 0; i -= 61) {
    const fecha = sumarDias(HOY_DEMO, -i);
    for (const instrumento of INSTRUMENTOS) {
      n += 1;
      // Un cuestionario no respondido es `no_medido`: nunca cero, nunca «normal».
      const respondido = d.suerte(0.82);
      const [min, max] = instrumento.rango;
      const bruto = min + d.entre(0, 1) ** 2 * (max - min) * 0.55;
      const esUltimoPhq = conRiesgo && instrumento.id === 'phq-9' && i === 3;
      salida.push({
        id: `res-${sujetoId}-${n}`,
        sujetoId,
        instrumentoId: instrumento.id,
        fecha,
        puntuacion: respondido ? cruda(Number(bruto.toFixed(instrumento.id === 'restq-sport' ? 1 : 0))) : null,
        centinelas:
          instrumento.itemsCentinela?.map((item) => ({
            indice: item.indice,
            valor: respondido ? (esUltimoPhq ? 2 : 0) : null,
          })) ?? [],
        notas: null,
        autorId: sujetoId,
      });
    }
  }

  if (conRiesgo) {
    // Cribado reciente que activa la via de riesgo.
    const fecha = sumarDias(HOY_DEMO, -3);
    salida.push({
      id: `res-${sujetoId}-riesgo`,
      sujetoId,
      instrumentoId: 'phq-9',
      fecha,
      puntuacion: cruda(16),
      centinelas: [{ indice: 9, valor: 2 }],
      notas: null,
      autorId: sujetoId,
    });
  }
  return salida.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

const resultadosDe = (sujetoId: string): Resultado[] => {
  if (!RESULTADOS.has(sujetoId)) RESULTADOS.set(sujetoId, generarResultados(sujetoId));
  return RESULTADOS.get(sujetoId) as Resultado[];
};

/* ------------------------------------------------------------------ */

const VIAS = new Map<string, ViaRiesgo | null>();

function viaDe(sujetoId: string): ViaRiesgo | null {
  if (!VIAS.has(sujetoId)) {
    VIAS.set(
      sujetoId,
      sujetoId === SUJETO_VIA_RIESGO
        ? {
            id: `via-${sujetoId}`,
            sujetoId,
            detectadoEn: sumarDias(HOY_DEMO, -3),
            instrumentoId: 'phq-9',
            itemCentinela: 'ítem 9: pensamientos de que estaría mejor muerta o de hacerse daño',
            escaladoA: {
              nombre: 'Ps. M. Larraín',
              rol: 'psicóloga clínica responsable',
              colegiado: 'Reg. 8.912/CL',
              telefono: '+56 2 2345 6789',
              disponibilidad: 'lunes a viernes de 08:00 a 20:00; fuera de ese horario, línea de urgencia',
            },
            escaladoEn: `${sumarDias(HOY_DEMO, -3)}T09:14:00Z`,
            contactoConfianza: {
              nombre: 'Rosa Millalén',
              relacion: 'madre',
              telefono: '+56 9 8877 6655',
              registradoPor: sujetoId,
              fecha: sumarDias(HOY_DEMO, -210),
            },
            resueltaPor: null,
          }
        : null,
    );
  }
  return VIAS.get(sujetoId) ?? null;
}

/* ------------------------------------------------------------------ */

const NOTAS = new Map<string, NotaSesion[]>();
const notasDe = (sujetoId: string): NotaSesion[] => {
  if (!NOTAS.has(sujetoId)) {
    NOTAS.set(sujetoId, [
      {
        id: `nota-${sujetoId}-1`,
        sujetoId,
        fecha: sumarDias(HOY_DEMO, -18),
        texto:
          'Trabajamos la anticipación de la competición y la respiración diafragmática antes de la salida. Refiere dificultad para desconectar por la noche los días previos a viajar.',
        autorId: 'psi-001',
        visibilidad: 'psicologo_y_titular',
      },
      {
        id: `nota-${sujetoId}-2`,
        sujetoId,
        fecha: sumarDias(HOY_DEMO, -46),
        texto:
          'Primera sesión de seguimiento tras el cambio de club. Contexto de mudanza y de nuevo grupo de entrenamiento.',
        autorId: 'psi-001',
        visibilidad: 'psicologo_y_titular',
      },
    ]);
  }
  return NOTAS.get(sujetoId) as NotaSesion[];
};

const habilidadesDe = (sujetoId: string): HabilidadPsicologica[] => {
  const d = crearDado(42 + sujetoId.length);
  const practicas = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      fecha: sumarDias(HOY_DEMO, -i * 5 - 1),
      minutos: d.entero(5, 20),
      nota: d.suerte(0.3) ? 'sesión breve antes de entrenar' : null,
    }));
  return [
    {
      id: 'hab-respiracion',
      nombre: 'Respiración diafragmática',
      descripcion: 'regulación de la activación previa a la competición.',
      practicas: practicas(6),
    },
    {
      id: 'hab-atencion',
      nombre: 'Atención plena a la tarea',
      descripcion: 'reorientación de la atención a claves de la propia ejecución.',
      practicas: practicas(4),
    },
    {
      id: 'hab-imagineria',
      nombre: 'Imaginería',
      descripcion: 'ensayo mental de la secuencia técnica en primera persona.',
      practicas: practicas(3),
    },
  ];
};

const intervencionesDe = (sujetoId: string): Intervencion[] => [
  {
    id: `int-${sujetoId}-1`,
    sujetoId,
    objetivo: 'reducir la activación previa a la competición y mejorar la conciliación del sueño en viaje',
    desde: sumarDias(HOY_DEMO, -60),
    hasta: null,
    estado: 'en_curso',
    sesiones: [
      { fecha: sumarDias(HOY_DEMO, -46), asistio: true, foco: 'evaluación y formulación conjunta' },
      { fecha: sumarDias(HOY_DEMO, -32), asistio: true, foco: 'respiración y rutina precompetitiva' },
      { fecha: sumarDias(HOY_DEMO, -18), asistio: true, foco: 'higiene del sueño en desplazamientos' },
      { fecha: sumarDias(HOY_DEMO, -4), asistio: false, foco: 'sesión no realizada por viaje del equipo' },
    ],
  },
];

const carreraDe = (): ContextoCarrera => ({
  hitos: [
    { fecha: sumarDias(HOY_DEMO, -720), descripcion: 'entrada en el programa de alto rendimiento', tipo: 'transicion' },
    { fecha: sumarDias(HOY_DEMO, -400), descripcion: 'primera convocatoria con la selección nacional', tipo: 'seleccion' },
    { fecha: sumarDias(HOY_DEMO, -210), descripcion: 'lesión de isquiotibiales con 32 días de baja', tipo: 'lesion' },
    { fecha: sumarDias(HOY_DEMO, -120), descripcion: 'inicio del último año de carrera universitaria', tipo: 'estudios' },
    { fecha: sumarDias(HOY_DEMO, -60), descripcion: 'cambio de club y de ciudad de residencia', tipo: 'personal' },
  ],
  notas:
    'el contexto de carrera se registra porque explica parte de la variación del estado psicológico y no debería leerse como rendimiento.',
});

/* ------------------------------------------------------------------ */

const DIARIOS = new Map<string, Map<string, { animo: number; energia: number; nota: string | null }>>();

function diarioDe(sujetoId: string): Map<string, { animo: number; energia: number; nota: string | null }> {
  if (!DIARIOS.has(sujetoId)) {
    const d = crearDado(42 + sujetoId.length * 3);
    const mapa = new Map<string, { animo: number; energia: number; nota: string | null }>();
    for (let i = 120; i >= 0; i -= 1) {
      const fecha = sumarDias(HOY_DEMO, -i);
      // El titular no registra todos los días: los huecos son reales.
      if (!d.suerte(0.72)) continue;
      mapa.set(fecha, {
        animo: Math.max(1, Math.min(7, Math.round(d.normal(4.6, 1.2)))),
        energia: Math.max(1, Math.min(7, Math.round(d.normal(4.4, 1.1)))),
        nota: null,
      });
    }
    DIARIOS.set(sujetoId, mapa);
  }
  return DIARIOS.get(sujetoId) as Map<string, { animo: number; energia: number; nota: string | null }>;
}

/* ------------------------------------------------------------------ */

export const repositorioPsicologia: RepositorioPsicologia = {
  async instrumentos() {
    return INSTRUMENTOS;
  },
  async resultados(sujetoId) {
    return resultadosDe(sujetoId);
  },
  async notas(sujetoId) {
    return notasDe(sujetoId);
  },
  async habilidades(sujetoId) {
    return habilidadesDe(sujetoId);
  },
  async intervenciones(sujetoId) {
    return intervencionesDe(sujetoId);
  },
  async carrera() {
    return carreraDe();
  },
  async viaRiesgoAbierta(sujetoId) {
    const via = viaDe(sujetoId);
    return via === null || via.resueltaPor !== null ? null : via;
  },
  async viaRegistrada(sujetoId) {
    return viaDe(sujetoId);
  },
  async derivado(sujetoId, consentido, hoy) {
    // El crudo se consulta AQUI DENTRO y no se devuelve.
    return derivarConsentido(resultadosDe(sujetoId), INSTRUMENTOS, { concedido: consentido, vigenteHasta: null }, hoy);
  },
  async resolverVia(id, por, fecha, nota) {
    for (const [clave, via] of VIAS.entries()) {
      if (via?.id === id) {
        const resuelta: ViaRiesgo = { ...via, resueltaPor: { nombre: por, fecha, nota } };
        VIAS.set(clave, resuelta);
        return resuelta;
      }
    }
    throw new Error(`no existe la vía de riesgo ${id}`);
  },
  async registrarDiario(sujetoId, fecha, animo, energia, nota) {
    diarioDe(sujetoId).set(fecha, { animo, energia, nota });
  },
  async diario(sujetoId, desde, hasta) {
    const mapa = diarioDe(sujetoId);
    return rangoDias(desde, hasta).map((fecha) => {
      const r = mapa.get(fecha);
      return { fecha, animo: r?.animo ?? null, energia: r?.energia ?? null };
    });
  },
  async eliminarTodo(sujetoId) {
    RESULTADOS.delete(sujetoId);
    RESULTADOS.set(sujetoId, []);
    NOTAS.set(sujetoId, []);
    DIARIOS.set(sujetoId, new Map());
    VIAS.set(sujetoId, null);
  },
};

export function reiniciarPsicologia(): void {
  RESULTADOS.clear();
  NOTAS.clear();
  DIARIOS.clear();
  VIAS.clear();
}
