import {
  DOMINIOS,
  ROLES,
  VERSION_PLATAFORMA,
  prohibeCrudoPsico,
  type Dominio,
  type NivelAcceso,
  type Rol,
  type Sujeto,
} from '@ah/kernel';

/**
 * Bloque 12 · Consentimiento y gobierno del dato.
 *
 * La matriz dominio x rol es la superficie donde el titular decide. Las
 * celdas psicologia x {entrenador, direccion tecnica} en nivel `crudo` no
 * estan «deshabilitadas»: NO SON REPRESENTABLES en el modelo de datos
 * (`NivelPermitido` las excluye en tiempo de compilacion). La interfaz las
 * dibuja con un patron propio, distinto del de una opcion desactivada.
 */

export const NIVELES: readonly NivelAcceso[] = ['ninguno', 'derivado', 'crudo'] as const;

/** Roles que la matriz ofrece: el titular no se concede permiso a si mismo. */
export const ROLES_CONCEDIBLES: readonly Rol[] = ROLES.filter((r) => r !== 'atleta');

export type ClaseCelda =
  | { clase: 'concedible' }
  | { clase: 'bloqueo_estructural'; motivo: string; techo: NivelAcceso };

/**
 * RF-CON-002 · La unica razon por la que una celda no es concedible es que el
 * modelo de datos no la admite. No hay celdas «desactivadas por ahora».
 */
export function claseDeCelda(dominio: Dominio, rol: Rol, nivel: NivelAcceso): ClaseCelda {
  if (nivel === 'crudo' && prohibeCrudoPsico(dominio, rol)) {
    return {
      clase: 'bloqueo_estructural',
      techo: 'derivado',
      motivo:
        'el dato psicológico crudo no es concedible a este rol en ningún caso. No es una opción desactivada que puedas activar: la combinación no existe en el modelo de datos y el compilador la rechaza.',
    };
  }
  return { clase: 'concedible' };
}

/** Niveles que la matriz puede ofrecer para un par (dominio, rol). */
export const nivelesDe = (dominio: Dominio, rol: Rol): readonly NivelAcceso[] =>
  NIVELES.filter((n) => claseDeCelda(dominio, rol, n).clase === 'concedible');

/* ------------------------------------------------------------------ */
/* RF-CON-003 · Que vera exactamente ese rol con ese nivel             */
/* ------------------------------------------------------------------ */

export interface Ejemplo {
  /** Frase que describe el alcance, en segunda persona hacia el titular. */
  alcance: string;
  /**
   * Ejemplo concreto de lo que ese rol veria, renderizado tal cual. `valor` y
   * `unidad` van separados porque en la muestra tambien deben ir separados: un
   * numero sin su unidad al lado no es un valor (invariante 4).
   */
  muestra: { etiqueta: string; valor: string; unidad: string; nota: string };
}

const EJEMPLOS: Record<Dominio, Record<NivelAcceso, Ejemplo>> = {
  C: {
    ninguno: {
      alcance: 'no verá nada de composición y nutrición. La sección le aparecerá bloqueada, con el motivo declarado.',
      muestra: { etiqueta: 'Masa libre de grasa', valor: 'acceso no concedido', unidad: '', nota: 'el bloqueo se ve; el dato, no.' },
    },
    derivado: {
      alcance:
        'verá si tu composición está dentro o fuera de tu propia banda habitual, sin cifras de peso, grasa ni pliegues.',
      muestra: { etiqueta: 'Composición', valor: 'dentro de tu banda habitual', unidad: '', nota: 'sin kilogramos ni porcentajes.' },
    },
    crudo: {
      alcance: 'verá pliegues, perímetros, masa libre de grasa, DXA y toda la serie histórica con sus métodos.',
      muestra: { etiqueta: 'Masa libre de grasa', valor: '52,4', unidad: 'kg · DXA · 12 ago 2026', nota: 'con instrumento, autor y fecha.' },
    },
  },
  R: {
    ninguno: {
      alcance: 'no verá carga, testing ni monitorización.',
      muestra: { etiqueta: 'Carga semanal', valor: 'acceso no concedido', unidad: '', nota: 'el bloqueo se ve; el dato, no.' },
    },
    derivado: {
      alcance: 'verá si tu carga de esta semana es alta, esperable o baja respecto a tus últimas cuatro semanas.',
      muestra: { etiqueta: 'Carga de la semana', valor: 'esperable', unidad: '', nota: 'sin unidades arbitrarias ni ratios.' },
    },
    crudo: {
      alcance: 'verá distancias, sRPE, ACWR, saltos, asimetrías y la serie completa de cada sesión.',
      muestra: { etiqueta: 'Distancia a alta velocidad', valor: '842', unidad: 'm · GPS 10 Hz · 24 ago 2026', nota: 'con instrumento, autor y fecha.' },
    },
  },
  K: {
    ninguno: {
      alcance: 'no verá analítica, lesiones, medicación ni el reconocimiento.',
      muestra: { etiqueta: 'Ferritina', valor: 'acceso no concedido', unidad: '', nota: 'el bloqueo se ve; el dato, no.' },
    },
    derivado: {
      alcance: 'verá únicamente tu situación de disponibilidad deportiva, sin diagnóstico, analítica ni medicación.',
      muestra: { etiqueta: 'Disponibilidad', valor: 'disponible con limitaciones', unidad: '', nota: 'sin causa clínica declarada.' },
    },
    crudo: {
      alcance: 'verá analítica con rangos, historial de lesiones, medicación, alergias y el reconocimiento completo.',
      muestra: { etiqueta: 'Ferritina', valor: '18', unidad: 'ng/mL · laboratorio central · 19 ago 2026', nota: 'con rango de referencia y su fuente.' },
    },
  },
  P: {
    ninguno: {
      alcance: 'no verá nada del dominio psicológico. Ni que has respondido, ni cuándo.',
      muestra: { etiqueta: 'Psicología', valor: 'acceso no concedido', unidad: '', nota: 'ni siquiera consta que exista un registro.' },
    },
    derivado: {
      alcance:
        'verá un semáforo de tres niveles de disponibilidad psicológica. Nada más: ni ítems, ni puntuaciones, ni notas de sesión.',
      muestra: { etiqueta: 'Disponibilidad psicológica', valor: 'ámbar', unidad: '', nota: 'detrás de este chip no hay nada que abrir.' },
    },
    crudo: {
      alcance: 'verá puntuaciones de cribado, respuestas por ítem, notas de sesión y registros diarios.',
      muestra: { etiqueta: 'PHQ-9', valor: '11', unidad: 'de 27 puntos · 21 ago 2026', nota: 'solo para tu psicóloga y para ti.' },
    },
  },
};

export const ejemploDe = (dominio: Dominio, nivel: NivelAcceso): Ejemplo => EJEMPLOS[dominio][nivel];

/* ------------------------------------------------------------------ */
/* RF-CON-006 · Texto consentido, con version                          */
/* ------------------------------------------------------------------ */

export interface TextoConsentimiento {
  dominio: Dominio;
  version: string;
  /** Meses tras los que el consentimiento debe renovarse. */
  vigenciaMeses: number;
  parrafos: readonly string[];
}

export const TEXTOS: Record<Dominio, TextoConsentimiento> = {
  C: {
    dominio: 'C',
    version: '2026.1',
    vigenciaMeses: 12,
    parrafos: [
      'Autorizas que el profesional que designes consulte tus medidas de composición corporal y tu registro nutricional, con la finalidad de ajustar tu plan de alimentación y seguir tu evolución.',
      'Puedes revocar esta autorización en cualquier momento y en un clic. La revocación tiene efecto inmediato en todas las vistas de la plataforma.',
      'La plataforma es una herramienta de apoyo a la decisión. No emite diagnósticos ni sustituye el criterio de un profesional sanitario.',
    ],
  },
  R: {
    dominio: 'R',
    version: '2026.1',
    vigenciaMeses: 12,
    parrafos: [
      'Autorizas que el profesional que designes consulte tu carga de entrenamiento, tus tests de rendimiento y tu monitorización diaria, con la finalidad de planificar y ajustar tu entrenamiento.',
      'Puedes revocar esta autorización en cualquier momento y en un clic.',
      'Los índices de carga que verá tu entrenador no son umbrales de lesión y no predicen lesiones.',
    ],
  },
  K: {
    dominio: 'K',
    version: '2026.2',
    vigenciaMeses: 12,
    parrafos: [
      'Autorizas que el profesional sanitario que designes consulte tu historia clínica deportiva: reconocimiento, analítica, lesiones y medicación, con la finalidad de valorar tu aptitud y tu disponibilidad deportiva.',
      'El acceso queda registrado y tú puedes consultar quién ha visto qué y cuándo.',
      'Puedes revocar esta autorización en cualquier momento. La revocación no borra la constancia de los accesos ya producidos.',
    ],
  },
  P: {
    dominio: 'P',
    version: '2026.3',
    vigenciaMeses: 6,
    parrafos: [
      'Autorizas que tu psicóloga acceda a tus respuestas de cribado, tus registros diarios y las notas de sesión, con la finalidad de acompañarte.',
      'Puedes autorizar, además, que otros roles vean únicamente un semáforo de tres niveles de disponibilidad psicológica. Ese semáforo no lleva puntuaciones, ni ítems, ni notas.',
      'Tus respuestas en bruto no son accesibles a tu entrenador ni a la dirección técnica bajo ninguna autorización: esa combinación no existe en la plataforma.',
      'Este consentimiento se renueva cada seis meses. Si no lo renuevas, caduca y deja de tener efecto.',
    ],
  },
};

/* ------------------------------------------------------------------ */
/* RF-CON-008 · Minimizacion declarada                                 */
/* ------------------------------------------------------------------ */

export interface LineaMinimizacion {
  dominio: Dominio;
  recoge: string;
  finalidad: string;
  conservacion: string;
  baseLegal: string;
}

export const MINIMIZACION: readonly LineaMinimizacion[] = [
  {
    dominio: 'C',
    recoge: 'pliegues, perímetros, diámetros, peso, talla, bioimpedancia, DXA y registro de ingesta.',
    finalidad: 'ajustar el plan nutricional y seguir la evolución de la composición.',
    conservacion: 'mientras dure la relación con el centro, más 5 años por obligación de conservación de historia.',
    baseLegal: 'consentimiento del titular (art. 9.2.a RGPD; Ley 21.719, Chile).',
  },
  {
    dominio: 'R',
    recoge: 'sesiones de entrenamiento, carga externa e interna, tests de rendimiento y monitorización diaria.',
    finalidad: 'planificar y ajustar el entrenamiento.',
    conservacion: 'mientras dure la relación con el centro, más 2 años.',
    baseLegal: 'consentimiento del titular; interés legítimo del centro para la planificación deportiva.',
  },
  {
    dominio: 'K',
    recoge: 'reconocimiento preparticipativo, analítica, lesiones, medicación, alergias y vacunas.',
    finalidad: 'valorar la aptitud deportiva y atender la salud de la persona.',
    conservacion: '15 años desde el último episodio asistencial, por obligación legal de conservación de historia clínica.',
    baseLegal: 'obligación legal y consentimiento informado del titular.',
  },
  {
    dominio: 'P',
    recoge: 'cuestionarios de cribado validados, registros diarios de ánimo y energía, y notas de sesión.',
    finalidad: 'acompañamiento psicológico de la persona.',
    conservacion: '5 años desde la última sesión, o hasta que el titular solicite su eliminación.',
    baseLegal: 'consentimiento explícito del titular, revocable en cualquier momento.',
  },
];

/* ------------------------------------------------------------------ */
/* RF-CON-010 · Titularidad y representacion legal                     */
/* ------------------------------------------------------------------ */

export type Titularidad =
  | { tipo: 'propia'; ejerce: string }
  | { tipo: 'representada'; ejerce: string; representanteId: string; nota: string }
  | { tipo: 'compartida'; ejerce: string; representanteId: string; nota: string };

export function edadEn(fechaNacimiento: string, hoy: string): number {
  const [a, m, d] = fechaNacimiento.split('-').map(Number);
  const [ha, hm, hd] = hoy.split('-').map(Number);
  let edad = (ha ?? 0) - (a ?? 0);
  if ((hm ?? 0) < (m ?? 0) || ((hm ?? 0) === (m ?? 0) && (hd ?? 0) < (d ?? 0))) edad -= 1;
  return edad;
}

/**
 * Menores de 14: la ejerce el representante legal. De 14 a 17: se ejerce de
 * forma compartida y el dominio psicologico requiere ademas el asentimiento de
 * la persona menor. Desde 18: propia.
 */
export function titularidadDe(sujeto: Sujeto, hoy: string): Titularidad {
  const edad = edadEn(sujeto.fechaNacimiento, hoy);
  if (edad >= 18) return { tipo: 'propia', ejerce: sujeto.nombre };
  const representanteId = sujeto.representanteLegalId ?? 'representante-no-declarado';
  if (edad < 14) {
    return {
      tipo: 'representada',
      ejerce: representanteId,
      representanteId,
      nota: 'la persona titular tiene menos de 14 años: los permisos los concede y revoca su representante legal.',
    };
  }
  return {
    tipo: 'compartida',
    ejerce: `${sujeto.nombre} · ${representanteId}`,
    representanteId,
    nota: 'entre 14 y 17 años los permisos se ejercen de forma compartida; el dominio psicológico requiere además el asentimiento de la persona menor, registrado aparte.',
  };
}

/* ------------------------------------------------------------------ */

export const PIE_PLATAFORMA = `A-Health ${VERSION_PLATAFORMA} · producto de apoyo a la decisión, no dispositivo diagnóstico.`;

/** Recorrido completo de la matriz, en el orden en que se dibuja. */
export const celdasMatriz = (): { dominio: Dominio; rol: Rol }[] =>
  DOMINIOS.flatMap((dominio) => ROLES_CONCEDIBLES.map((rol) => ({ dominio, rol })));
