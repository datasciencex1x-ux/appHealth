import { VERSION_ESQUEMA, type Medicion, type Metodo, METODOS } from '@ah/kernel';

/**
 * Escalas del registro rapido.
 *
 * RF-REG-003 · cada campo declara su instrumento y la VERSION de la escala.
 * Sin esa declaracion, dos registros del mismo nombre pueden no significar
 * lo mismo y la serie longitudinal deja de ser comparable.
 */
export interface EscalaRegistro {
  clave: string;
  etiqueta: string;
  instrumento: string;
  version: string;
  min: number;
  max: number;
  paso: number;
  unidad: string;
  ayuda: string;
  metodo: Metodo;
  dominio: 'C' | 'R' | 'K' | 'P';
  /** Se oculta cuando la salvaguarda esta activa (RF-REG-009). */
  ocultarConSalvaguarda?: boolean;
}

export const ESCALAS_SESION: EscalaRegistro[] = [
  {
    clave: 'rpe',
    etiqueta: 'Esfuerzo percibido',
    instrumento: 'Escala CR-10 de Borg, uso de Foster para sRPE',
    version: 'CR-10',
    min: 1,
    max: 10,
    paso: 1,
    unidad: 'puntos',
    ayuda: '1 muy suave · 10 máximo esfuerzo. Piensa en la sesión completa, no en el peor momento.',
    metodo: METODOS.srpe,
    dominio: 'R',
  },
  {
    clave: 'duracion',
    etiqueta: 'Duración de la sesión',
    instrumento: 'reloj del propio atleta',
    version: '1.0',
    min: 0,
    max: 300,
    paso: 5,
    unidad: 'min',
    ayuda: 'tiempo total de trabajo, sin contar desplazamientos.',
    metodo: METODOS.srpe,
    dominio: 'R',
  },
  {
    clave: 'bienestar',
    etiqueta: 'Bienestar general',
    instrumento: 'cuestionario breve de bienestar del centro',
    version: '2026.1',
    min: 5,
    max: 25,
    paso: 1,
    unidad: 'puntos',
    ayuda: 'suma de fatiga, sueño, dolor muscular, estrés y ánimo. Más alto es mejor.',
    metodo: METODOS.cuestionario,
    dominio: 'R',
  },
  {
    clave: 'sueno',
    etiqueta: 'Horas de sueño',
    instrumento: 'autorreporte',
    version: '1.0',
    min: 0,
    max: 14,
    paso: 0.5,
    unidad: 'h',
    ayuda: 'horas dormidas la noche anterior, aproximadas.',
    metodo: METODOS.cuestionario,
    dominio: 'R',
  },
];

export const ESCALA_DOLOR: EscalaRegistro = {
  clave: 'dolor',
  etiqueta: 'Dolor o molestia',
  instrumento: 'escala numérica de dolor',
  version: 'EN 0-10',
  min: 0,
  max: 10,
  paso: 1,
  unidad: 'puntos',
  ayuda: '0 sin dolor · 10 el peor dolor imaginable.',
  metodo: METODOS.cuestionario,
  dominio: 'K',
};

export const ESCALAS_PSICOLOGICAS: EscalaRegistro[] = [
  {
    clave: 'animo',
    etiqueta: 'Estado de ánimo',
    instrumento: 'escala breve del centro',
    version: '2026.1',
    min: 1,
    max: 7,
    paso: 1,
    unidad: 'puntos',
    ayuda: '1 muy bajo · 7 muy alto. No hay valor correcto.',
    metodo: METODOS.cuestionario,
    dominio: 'P',
  },
  {
    clave: 'energia',
    etiqueta: 'Energía',
    instrumento: 'escala breve del centro',
    version: '2026.1',
    min: 1,
    max: 7,
    paso: 1,
    unidad: 'puntos',
    ayuda: '1 sin energía · 7 con mucha energía.',
    metodo: METODOS.cuestionario,
    dominio: 'P',
  },
];

/** Localizaciones del dolor. Se registra el sitio, no solo la intensidad. */
export const LOCALIZACIONES = [
  'tobillo izquierdo', 'tobillo derecho', 'rodilla izquierda', 'rodilla derecha',
  'muslo anterior izquierdo', 'muslo anterior derecho', 'muslo posterior izquierdo',
  'muslo posterior derecho', 'cadera izquierda', 'cadera derecha', 'zona lumbar',
  'zona dorsal', 'hombro izquierdo', 'hombro derecho', 'otra',
] as const;

/** Motivos de ausencia declarada, como opcion de PRIMERA CLASE (RF-REG-005). */
export const MOTIVOS_AUSENCIA = [
  'hoy piscina: sin carga externa medible',
  'sesión de gimnasio sin GPS',
  'día de descanso programado',
  'sesión en bicicleta estática sin registro',
  'enfermedad',
  'viaje',
] as const;

/* ------------------------------------------------------------------ */

export interface BorradorSesion {
  rpe: number | null;
  duracion: number | null;
  bienestar: number | null;
  sueno: number | null;
  dolor: number | null;
  localizacionDolor: string | null;
  ausencia: string | null;
}

export const BORRADOR_VACIO: BorradorSesion = {
  rpe: null,
  duracion: null,
  bienestar: null,
  sueno: null,
  dolor: null,
  localizacionDolor: null,
  ausencia: null,
};

export interface ResultadoValidacion {
  valido: boolean;
  /** Errores por campo, en voz activa y explicando cómo se arregla. */
  errores: Record<string, string>;
}

export function validarSesion(b: BorradorSesion): ResultadoValidacion {
  const errores: Record<string, string> = {};

  if (b.ausencia !== null) {
    // Una ausencia declarada NO exige sRPE ni duración: es una ausencia.
    return { valido: true, errores };
  }
  if (b.rpe === null) {
    errores['rpe'] = 'falta el esfuerzo percibido: elige un valor entre 1 y 10.';
  }
  if (b.duracion === null || b.duracion <= 0) {
    errores['duracion'] = 'falta la duración: escribe los minutos de trabajo de la sesión.';
  }
  if (b.dolor !== null && b.dolor > 0 && b.localizacionDolor === null) {
    errores['localizacionDolor'] = 'has marcado dolor: indica dónde para que quede registrado.';
  }
  return { valido: Object.keys(errores).length === 0, errores };
}

/* ------------------------------------------------------------------ */

let contador = 0;

/**
 * RF-REG-010 · Toda entrada manual queda marcada `origen: 'manual'`.
 * El dato de dispositivo NO la sobrescribe: conviven, marcados por origen.
 */
export function medicionesDeSesion(
  b: BorradorSesion,
  sujetoId: string,
  fecha: string,
  horaLocal: string,
): Medicion[] {
  const salida: Medicion[] = [];
  const nueva = (
    escala: EscalaRegistro,
    valor: number | null,
    extra: Partial<Medicion> = {},
  ): Medicion => {
    contador += 1;
    return {
      id: `reg-${fecha}-${escala.clave}-${contador}`,
      sujetoId,
      dominio: escala.dominio,
      variable: escala.clave,
      valor,
      unidad: escala.unidad,
      metodo: { ...escala.metodo, version: escala.version },
      instrumentoId: 'cuestionario-digital',
      origen: 'manual',
      confianza: 'alta',
      autorId: sujetoId,
      // La hora ORIGINAL de la medicion, no la de sincronizacion.
      fechaMedicion: `${fecha}T${horaLocal}:00Z`,
      fechaRegistro: `${fecha}T${horaLocal}:00Z`,
      versionEsquema: VERSION_ESQUEMA,
      ...extra,
    };
  };

  if (b.ausencia !== null) {
    const carga = ESCALAS_SESION[0] as EscalaRegistro;
    salida.push(
      nueva({ ...carga, clave: 'carga_externa', unidad: 'ua', metodo: METODOS.gps }, null, {
        ausenciaDeclarada: { motivo: b.ausencia },
      }),
    );
    return salida;
  }

  const srpe = b.rpe !== null && b.duracion !== null ? b.rpe * b.duracion : null;
  salida.push(nueva({ ...(ESCALAS_SESION[0] as EscalaRegistro), clave: 'srpe', unidad: 'ua' }, srpe));
  salida.push(nueva(ESCALAS_SESION[2] as EscalaRegistro, b.bienestar));
  salida.push(nueva(ESCALAS_SESION[3] as EscalaRegistro, b.sueno));
  if (b.dolor !== null) {
    salida.push(
      nueva(ESCALA_DOLOR, b.dolor, {
        notas: b.localizacionDolor ? `localización: ${b.localizacionDolor}` : undefined,
      }),
    );
  }
  return salida;
}

export function medicionesPsicologicas(
  animo: number,
  energia: number,
  sujetoId: string,
  fecha: string,
  horaLocal: string,
): Medicion[] {
  return ESCALAS_PSICOLOGICAS.map((escala, i) => {
    contador += 1;
    return {
      id: `reg-psi-${fecha}-${escala.clave}-${contador}`,
      sujetoId,
      dominio: 'P' as const,
      variable: escala.clave,
      valor: i === 0 ? animo : energia,
      unidad: escala.unidad,
      metodo: { ...escala.metodo, version: escala.version },
      instrumentoId: 'cuestionario-digital',
      origen: 'manual' as const,
      confianza: 'alta' as const,
      autorId: sujetoId,
      fechaMedicion: `${fecha}T${horaLocal}:00Z`,
      fechaRegistro: `${fecha}T${horaLocal}:00Z`,
      versionEsquema: VERSION_ESQUEMA,
    };
  });
}
