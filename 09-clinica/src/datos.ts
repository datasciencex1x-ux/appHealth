import { HOY_DEMO, PENDIENTE, crearDado, rangoDias, sumarDias } from '@ah/kernel';
import type {
  Alergia,
  AutorizacionUsoTerapeutico,
  Escalado,
  Lesion,
  Medicamento,
  ProcesoRtp,
  ReconocimientoPreparticipacion,
  RegistroCiclo,
  RepositorioClinico,
  Vacuna,
} from './tipos';

/**
 * Expediente clinico sintetico, semilla 42. Ningun componente lo toca:
 * todo pasa por `repositorioClinico`.
 */

const dado = crearDado(42);

const FUENTE_ECG = `${PENDIENTE} · criterios internacionales de interpretación del ECG en el deportista; confirmar edición vigente`;
const FUENTE_OSTRC = `${PENDIENTE} · OSTRC-H2 y declaración de consenso del COI sobre registro de lesiones y enfermedades; confirmar edición`;

function reconocimientoDe(sujetoId: string): ReconocimientoPreparticipacion {
  const fecha = sumarDias(HOY_DEMO, sujetoId === 'atl-006' ? -400 : -120);
  const conCondiciones = sujetoId === 'atl-001' || sujetoId === 'atl-006';
  return {
    id: `rec-${sujetoId}`,
    sujetoId,
    fecha,
    caduca: sumarDias(fecha, 365),
    dictamen: conCondiciones ? 'apto_con_condiciones' : 'apto',
    condiciones: conCondiciones
      ? [
          'seguimiento analítico trimestral del metabolismo del hierro',
          'reevaluación de la disponibilidad energética antes de aumentar el volumen de carrera',
        ]
      : [],
    firmadoPor: { nombre: 'Dra. I. Sepúlveda', colegiado: 'RUT 13.442.907-K', especialidad: 'Medicina del deporte' },
    anamnesis: [
      { pregunta: '¿Ha tenido síncope o mareo durante el ejercicio?', respuesta: 'no', relevante: false },
      { pregunta: '¿Existe historia familiar de muerte súbita antes de los 50 años?', respuesta: 'no', relevante: false },
      { pregunta: '¿Ha notado palpitaciones en reposo?', respuesta: 'no', relevante: false },
      { pregunta: '¿Toma alguna medicación de forma habitual?', respuesta: conCondiciones ? 'sí, suplemento de hierro oral' : 'no', relevante: conCondiciones },
      { pregunta: '¿Ha perdido peso de forma no intencionada en los últimos seis meses?', respuesta: conCondiciones ? 'sí' : 'no', relevante: conCondiciones },
    ],
    exploracion: [
      { hallazgo: 'auscultación cardiaca sin soplos', normal: true },
      { hallazgo: 'pulsos periféricos simétricos', normal: true },
      { hallazgo: 'exploración musculoesquelética sin dolor a la palpación', normal: true },
      { hallazgo: 'tensión arterial 112/68 mmHg', normal: true },
    ],
    ecg: {
      criterios: 'criterios internacionales de interpretación del ECG en el deportista',
      version: '2017',
      fuente: FUENTE_ECG,
      hallazgos: [
        { descripcion: 'bradicardia sinusal 48 lpm', categoria: 'normal' },
        { descripcion: 'repolarización precoz en derivaciones inferiores', categoria: 'normal' },
        { descripcion: 'criterios de voltaje aislados de hipertrofia ventricular izquierda', categoria: 'normal' },
      ],
    },
    ecocardiografia: [
      { parametro: 'diámetro telediastólico del ventrículo izquierdo', valor: 49, unidad: 'mm', referencia: `${PENDIENTE} · referencia de laboratorio de imagen` },
      { parametro: 'grosor septal', valor: 9.5, unidad: 'mm', referencia: `${PENDIENTE}` },
      { parametro: 'fracción de eyección', valor: 62, unidad: '%', referencia: `${PENDIENTE}` },
    ],
    espirometria: [
      { parametro: 'FVC', valor: 4.42, unidad: 'L', porcentajePredicho: 104 },
      { parametro: 'FEV1', valor: 3.71, unidad: 'L', porcentajePredicho: 101 },
      { parametro: 'FEV1/FVC', valor: 84, unidad: '%', porcentajePredicho: 99 },
    ],
  };
}

function lesionesDe(sujetoId: string): Lesion[] {
  const base: Lesion[] = [
    {
      id: `les-${sujetoId}-1`,
      sujetoId,
      fechaInicio: sumarDias(HOY_DEMO, -210),
      fechaAlta: sumarDias(HOY_DEMO, -178),
      region: 'isquiotibiales',
      lado: 'derecho',
      mecanismo: 'traumatico_agudo',
      tejido: 'muscular',
      gravedad: 'moderada',
      diasPerdidos: 32,
      recidivaDe: null,
      codificacion: { sistema: 'OSTRC-H2', version: '2020', codigo: 'MUS-THIGH-POST-R', fuente: FUENTE_OSTRC },
      descripcion: 'lesión muscular del bíceps femoral en esprint máximo',
    },
    {
      id: `les-${sujetoId}-2`,
      sujetoId,
      fechaInicio: sumarDias(HOY_DEMO, -74),
      fechaAlta: sumarDias(HOY_DEMO, -47),
      region: 'tendón de Aquiles',
      lado: 'izquierdo',
      mecanismo: 'sobreuso_gradual',
      tejido: 'tendinoso',
      gravedad: 'leve',
      diasPerdidos: 12,
      recidivaDe: null,
      codificacion: { sistema: 'OSTRC-H2', version: '2020', codigo: 'TEN-ANKLE-ACH-L', fuente: FUENTE_OSTRC },
      descripcion: 'tendinopatía aquílea de porción media, instauración gradual',
    },
  ];
  if (sujetoId === 'atl-002') {
    base.push({
      id: `les-${sujetoId}-3`,
      sujetoId,
      fechaInicio: sumarDias(HOY_DEMO, -21),
      fechaAlta: null,
      region: 'isquiotibiales',
      lado: 'derecho',
      mecanismo: 'recidiva',
      tejido: 'muscular',
      gravedad: 'moderada',
      diasPerdidos: null,
      recidivaDe: `les-${sujetoId}-1`,
      codificacion: { sistema: 'OSTRC-H2', version: '2020', codigo: 'MUS-THIGH-POST-R', fuente: FUENTE_OSTRC },
      descripcion: 'recidiva de la lesión del bíceps femoral, misma localización',
    });
  }
  return base;
}

function rtpDe(sujetoId: string): ProcesoRtp | null {
  const lesiones = lesionesDe(sujetoId);
  const activa = lesiones.find((l) => l.fechaAlta === null);
  if (!activa) return null;
  return {
    id: `rtp-${sujetoId}`,
    lesionId: activa.id,
    fases: [
      {
        id: 'f1',
        nombre: 'Protección y carga controlada',
        objetivo: 'permitir la cicatrización sin perder capacidad',
        estado: 'completada',
        desde: activa.fechaInicio,
        hasta: sumarDias(activa.fechaInicio, 8),
        criterios: [
          { id: 'c1', descripcion: 'marcha sin dolor ni cojera', cumplido: true, fechaEvaluacion: sumarDias(activa.fechaInicio, 6) },
          { id: 'c2', descripcion: 'dolor a la palpación ≤ 2/10', cumplido: true, fechaEvaluacion: sumarDias(activa.fechaInicio, 8) },
        ],
      },
      {
        id: 'f2',
        nombre: 'Recuperación de la fuerza',
        objetivo: 'restablecer fuerza y control excéntrico',
        estado: 'en_curso',
        desde: sumarDias(activa.fechaInicio, 9),
        hasta: null,
        criterios: [
          {
            id: 'c3',
            descripcion: 'asimetría de fuerza isométrica de isquiotibiales por debajo del error del test',
            cumplido: false,
            fechaEvaluacion: sumarDias(HOY_DEMO, -4),
            evidencia: { etiqueta: 'asimetría bilateral', ruta: '/rend?panel=asimetria', dominio: 'R' },
          },
          {
            id: 'c4',
            descripcion: 'altura de CMJ dentro de la banda individual del atleta',
            cumplido: null,
            fechaEvaluacion: null,
            evidencia: { etiqueta: 'altura de salto', ruta: '/rend?v=cmj_altura', dominio: 'R' },
          },
        ],
      },
      {
        id: 'f3',
        nombre: 'Reintroducción del esprint',
        objetivo: 'exponer el tejido a velocidad máxima de forma progresiva',
        estado: 'pendiente',
        desde: null,
        hasta: null,
        criterios: [
          { id: 'c5', descripcion: 'tres sesiones de esprint progresivo sin dolor', cumplido: null, fechaEvaluacion: null },
          {
            id: 'c6',
            descripcion: 'velocidad máxima al 95 % de la referencia individual',
            cumplido: null,
            fechaEvaluacion: null,
            evidencia: { etiqueta: 'velocidad máxima', ruta: '/rend?v=velocidad_max', dominio: 'R' },
          },
        ],
      },
    ],
    decisiones: [
      {
        id: 'd1',
        fecha: sumarDias(HOY_DEMO, -4),
        decision: 'mantener al atleta en la fase 2 una semana más antes de reintroducir el esprint',
        participantes: [
          { nombre: 'Dra. I. Sepúlveda', rol: 'médico', postura: 'de_acuerdo' },
          { nombre: 'C. Bravo', rol: 'fisioterapeuta', postura: 'de_acuerdo' },
          { nombre: 'R. Tapia', rol: 'entrenador', postura: 'en_desacuerdo' },
          { nombre: 'M. Cárcamo', rol: 'atleta', postura: 'de_acuerdo' },
        ],
        desacuerdosRegistrados: [
          {
            quien: 'R. Tapia (entrenador)',
            motivo:
              'considera que el calendario de competición justifica adelantar la reintroducción del esprint; queda constancia de que la decisión final no siguió su criterio.',
          },
        ],
        documentadoPor: 'Dra. I. Sepúlveda',
      },
    ],
  };
}

const MEDICACION: Record<string, Medicamento[]> = {};
const medicacionDe = (sujetoId: string): Medicamento[] => {
  if (!MEDICACION[sujetoId]) {
    MEDICACION[sujetoId] = [
      {
        id: `med-${sujetoId}-1`,
        nombre: 'Sulfato ferroso 105 mg',
        principioActivo: 'hierro (II) sulfato',
        posologia: '1 comprimido en ayunas, días alternos',
        desde: sumarDias(HOY_DEMO, -84),
        hasta: null,
        prescritoPor: 'Dra. I. Sepúlveda',
        requiereAut: false,
      },
      {
        id: `med-${sujetoId}-2`,
        nombre: 'Salbutamol inhalado',
        principioActivo: 'salbutamol',
        posologia: '2 inhalaciones antes del esfuerzo, si precisa',
        desde: sumarDias(HOY_DEMO, -300),
        hasta: null,
        prescritoPor: 'Dr. F. Molina',
        requiereAut: true,
      },
    ];
  }
  return MEDICACION[sujetoId] as Medicamento[];
};

const alergiasDe = (sujetoId: string): Alergia[] => [
  {
    id: `alg-${sujetoId}-1`,
    agente: 'amoxicilina',
    reaccion: 'exantema maculopapular',
    gravedad: 'moderada',
    confirmadaPor: 'Servicio de alergología',
    fecha: sumarDias(HOY_DEMO, -1200),
  },
];

const vacunasDe = (sujetoId: string): Vacuna[] => [
  { id: `vac-${sujetoId}-1`, nombre: 'Tétanos-difteria', dosis: 'refuerzo', fecha: sumarDias(HOY_DEMO, -900), proximaDosis: sumarDias(HOY_DEMO, 2750), lote: 'TD-2024-118' },
  { id: `vac-${sujetoId}-2`, nombre: 'Gripe estacional', dosis: 'anual', fecha: sumarDias(HOY_DEMO, -290), proximaDosis: sumarDias(HOY_DEMO, 75), lote: 'GR-2026-042' },
  { id: `vac-${sujetoId}-3`, nombre: 'Hepatitis B', dosis: '3.ª', fecha: sumarDias(HOY_DEMO, -1500), proximaDosis: null, lote: 'HB-2022-301' },
];

const autorizacionesDe = (sujetoId: string): AutorizacionUsoTerapeutico[] => [
  {
    id: `aut-${sujetoId}-1`,
    sustancia: 'salbutamol inhalado por encima del umbral permitido',
    motivo: 'asma inducida por el ejercicio documentada con prueba de provocación',
    desde: sumarDias(HOY_DEMO, -300),
    hasta: sumarDias(HOY_DEMO, 65),
    organismo: 'Comisión Nacional de Control de Dopaje',
    estado: 'vigente',
  },
];

function cicloDe(sujetoId: string, desde: string, hasta: string): RegistroCiclo[] {
  const d = crearDado(42 + sujetoId.length);
  return rangoDias(desde, hasta).map((fecha, i) => {
    if (d.suerte(0.18)) {
      return { fecha, fase: 'no_registrado', sintomas: [], intensidadSintomas: null };
    }
    const dia = i % 28;
    const fase =
      dia < 5 ? 'menstrual' : dia < 13 ? 'folicular' : dia < 16 ? 'ovulatoria' : ('lutea' as const);
    const sintomas =
      fase === 'menstrual'
        ? d.suerte(0.6)
          ? ['dolor pélvico']
          : []
        : fase === 'lutea' && d.suerte(0.35)
          ? ['cansancio']
          : [];
    return {
      fecha,
      fase,
      sintomas,
      intensidadSintomas: sintomas.length === 0 ? null : d.entero(2, 7),
    };
  });
}

const ESCALADOS = new Map<string, Escalado[]>();

function escaladosDe(sujetoId: string): Escalado[] {
  if (!ESCALADOS.has(sujetoId)) {
    ESCALADOS.set(
      sujetoId,
      sujetoId === 'atl-001'
        ? [
            {
              id: `esc-${sujetoId}-1`,
              medicionId: 'med-ferritina-critica',
              variable: 'ferritina',
              valor: 9,
              unidad: 'ng/mL',
              umbralCritico: 12,
              fuenteUmbral: `${PENDIENTE} · umbral crítico local del laboratorio emisor`,
              canal: 'sms',
              destinatario: { nombre: 'Dra. I. Sepúlveda', rol: 'médico responsable' },
              enviadoEn: `${sumarDias(HOY_DEMO, -3)}T08:22:00Z`,
              acuse: null,
            },
          ]
        : [],
    );
  }
  return ESCALADOS.get(sujetoId) as Escalado[];
}

/* ------------------------------------------------------------------ */

export const repositorioClinico: RepositorioClinico = {
  async reconocimiento(sujetoId) {
    return reconocimientoDe(sujetoId);
  },
  async lesiones(sujetoId) {
    return lesionesDe(sujetoId);
  },
  async rtp(sujetoId) {
    return rtpDe(sujetoId);
  },
  async medicacion(sujetoId) {
    return medicacionDe(sujetoId);
  },
  async alergias(sujetoId) {
    return alergiasDe(sujetoId);
  },
  async vacunas(sujetoId) {
    return vacunasDe(sujetoId);
  },
  async autorizaciones(sujetoId) {
    return autorizacionesDe(sujetoId);
  },
  async ciclo(sujetoId, desde, hasta) {
    return cicloDe(sujetoId, desde, hasta);
  },
  async anticoncepcion(sujetoId) {
    if (sujetoId !== 'atl-005') return null;
    return {
      tipo: 'anticonceptivo oral combinado',
      desde: sumarDias(HOY_DEMO, -640),
      hasta: null,
      nota:
        'con anticoncepción hormonal combinada, el sangrado por deprivación no equivale a una menstruación fisiológica: la ausencia de amenorrea NO descarta baja disponibilidad energética.',
    };
  },
  async escalados(sujetoId) {
    return escaladosDe(sujetoId);
  },
  async registrarAcuse(escaladoId, por, fecha) {
    // El identificador lleva dentro el titular: `esc-<sujetoId>-<n>`. Se
    // materializa su lista si aun no se habia consultado.
    const sujetoId = escaladoId.replace(/^esc-/, '').replace(/-\d+$/, '');
    escaladosDe(sujetoId);
    for (const lista of ESCALADOS.values()) {
      const e = lista.find((x) => x.id === escaladoId);
      if (e) {
        e.acuse = { por, fecha };
        return e;
      }
    }
    throw new Error(`no existe el escalado ${escaladoId}`);
  },
};

export function reiniciarClinica(): void {
  ESCALADOS.clear();
  for (const k of Object.keys(MEDICACION)) delete MEDICACION[k];
}

export const FUENTES = { ecg: FUENTE_ECG, ostrc: FUENTE_OSTRC };
export { dado as dadoClinico };
