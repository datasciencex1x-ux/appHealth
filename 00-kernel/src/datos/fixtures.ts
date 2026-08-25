import type {
  Alerta,
  Dominio,
  EventoAuditoria,
  Medicion,
  PermisoRegistrado,
  SenalDisponibilidad,
  Sujeto,
} from '../tipos';
import { HOY_DEMO, VERSION_ESQUEMA } from '../constantes';
import { crearDado, SEMILLA } from './aleatorio';
import { diasEntre, inicioSemana, soloDia, sumarDias } from '../dominio/fechas';
import { METODOS } from './instrumentos';

/**
 * RF-KRN-017 · Generador de fixtures, semilla 42.
 *
 * TODO lo que produce este modulo es SINTETICO y esta marcado como tal, en el
 * codigo (`sintetico: true`) y en pantalla (banda de datos de demostracion).
 * Ningun valor corresponde a una persona real.
 *
 * Casos deliberados que la fixture contiene, porque la plataforma debe
 * saber representarlos:
 *   · huecos de medicion de duracion variable, nunca interpolables;
 *   · una medicion de BAJA CONFIANZA, visible pero fuera de la serie;
 *   · una ENMIENDA, con el valor anterior consultable;
 *   · un instrumento con CALIBRACION VENCIDA que bloquea su canal;
 *   · dias de piscina como AUSENCIA DECLARADA, jamas como cero;
 *   · una atleta con SALVAGUARDA ACTIVA por baja disponibilidad energetica;
 *   · una atleta sin consentimiento psicologico concedido al cuerpo tecnico;
 *   · un menor de edad con representacion legal.
 */

const DIAS_HISTORIA = 1096; // tres anios de dato diario (RF-FIR-012)

/* ------------------------------------------------------------------ */
/* Sujetos                                                             */
/* ------------------------------------------------------------------ */

interface SemillaSujeto {
  id: string;
  nombre: string;
  deporte: string;
  posicion?: string;
  categoria: string;
  fechaNacimiento: string;
  sexo: 'femenino' | 'masculino';
  representanteLegalId?: string;
  /** Desplazamiento de la semilla, para que cada sujeto tenga su propia historia. */
  desplazamiento: number;
  /** Perfil fisiologico base. */
  peso: number;
  ffm: number;
  talla: number;
  /** Marcas de caso. */
  salvaguarda?: boolean;
  sinConsentimientoPsico?: boolean;
  piscina?: boolean;
  ferritinaDescendente?: boolean;
}

const SEMILLAS: SemillaSujeto[] = [
  {
    id: 'atl-001',
    nombre: 'Valentina Ruiz-Tagle',
    deporte: 'Atletismo',
    posicion: '800 m',
    categoria: 'Élite',
    fechaNacimiento: '2004-03-12',
    sexo: 'femenino',
    desplazamiento: 0,
    peso: 52.4,
    ffm: 42.8,
    talla: 168,
    salvaguarda: true,
    ferritinaDescendente: true,
  },
  {
    id: 'atl-002',
    nombre: 'Matías Cárcamo',
    deporte: 'Fútbol',
    posicion: 'Mediocampista',
    categoria: 'Primera',
    fechaNacimiento: '2002-07-30',
    sexo: 'masculino',
    desplazamiento: 137,
    peso: 74.1,
    ffm: 63.9,
    talla: 178,
  },
  {
    id: 'atl-003',
    nombre: 'Antonia Millalén',
    deporte: 'Vóleibol',
    posicion: 'Central',
    categoria: 'Sub-21',
    fechaNacimiento: '2007-01-24',
    sexo: 'femenino',
    desplazamiento: 271,
    peso: 68.2,
    ffm: 54.6,
    talla: 186,
  },
  {
    id: 'atl-004',
    nombre: 'Joaquín Peñailillo',
    deporte: 'Natación',
    posicion: '200 m estilos',
    categoria: 'Élite',
    fechaNacimiento: '2005-09-08',
    sexo: 'masculino',
    desplazamiento: 419,
    peso: 78.6,
    ffm: 68.2,
    talla: 187,
    piscina: true,
  },
  {
    id: 'atl-005',
    nombre: 'Camila Vergara',
    deporte: 'Ciclismo',
    posicion: 'Ruta',
    categoria: 'Élite',
    fechaNacimiento: '1999-11-19',
    sexo: 'femenino',
    desplazamiento: 563,
    peso: 57.3,
    ffm: 46.9,
    talla: 171,
  },
  {
    id: 'atl-006',
    nombre: 'Sebastián Ossandón',
    deporte: 'Rugby',
    posicion: 'Pilar',
    categoria: 'Primera',
    fechaNacimiento: '2000-05-02',
    sexo: 'masculino',
    desplazamiento: 701,
    peso: 108.4,
    ffm: 84.1,
    talla: 184,
  },
  {
    id: 'atl-007',
    nombre: 'Fernanda Quiroz',
    deporte: 'Hockey césped',
    posicion: 'Volante',
    categoria: 'Élite',
    fechaNacimiento: '2003-02-27',
    sexo: 'femenino',
    desplazamiento: 857,
    peso: 61.8,
    ffm: 49.7,
    talla: 166,
    sinConsentimientoPsico: true,
  },
  {
    id: 'atl-008',
    nombre: 'Tomás Nahuelpán',
    deporte: 'Atletismo',
    posicion: 'Salto largo',
    categoria: 'Sub-18',
    fechaNacimiento: '2009-06-15',
    sexo: 'masculino',
    representanteLegalId: 'rep-008',
    desplazamiento: 991,
    peso: 66.9,
    ffm: 58.4,
    talla: 179,
  },
];

/* ------------------------------------------------------------------ */
/* Utilidades de construccion                                          */
/* ------------------------------------------------------------------ */

let secuencia = 0;
const nuevoId = (p: string): string => {
  secuencia += 1;
  return `${p}-${String(secuencia).padStart(6, '0')}`;
};

interface Base {
  sujetoId: string;
  dominio: Dominio;
  variable: string;
  unidad: string;
  metodo: Medicion['metodo'];
  instrumentoId?: string;
  origen?: Medicion['origen'];
  autorId?: string;
}

function medir(
  base: Base,
  fecha: string,
  valor: number | null,
  extra: Partial<Medicion> = {},
): Medicion {
  return {
    id: nuevoId('med'),
    sujetoId: base.sujetoId,
    dominio: base.dominio,
    variable: base.variable,
    valor,
    unidad: base.unidad,
    metodo: base.metodo,
    instrumentoId: base.instrumentoId,
    origen: base.origen ?? 'dispositivo',
    confianza: 'alta',
    autorId: base.autorId ?? 'sys-fixture',
    fechaMedicion: fecha,
    fechaRegistro: fecha,
    versionEsquema: VERSION_ESQUEMA,
    ...extra,
  };
}

/** Hora de medicion estable por variable: el eje temporal no baila. */
const conHora = (dia: string, hhmm: string): string => `${dia}T${hhmm}:00Z`;

/* ------------------------------------------------------------------ */
/* Generacion por sujeto (perezosa y memoizada)                        */
/* ------------------------------------------------------------------ */

const cache = new Map<string, Medicion[]>();

function generarMediciones(s: SemillaSujeto): Medicion[] {
  const d = crearDado(SEMILLA + s.desplazamiento);
  const m: Medicion[] = [];
  const dias = Array.from({ length: DIAS_HISTORIA }, (_, i) =>
    sumarDias(HOY_DEMO, -(DIAS_HISTORIA - 1 - i)),
  );

  /* ---------------- R · carga externa (GPS) --------------------- */
  const baseCarga: Base = {
    sujetoId: s.id,
    dominio: 'R',
    variable: 'carga_externa',
    unidad: 'ua',
    metodo: METODOS.gps,
    instrumentoId: 'catapult-vector-s7',
  };
  // Un hueco largo deliberado: el chaleco GPS estuvo en reparacion.
  const huecoGpsDesde = sumarDias(HOY_DEMO, -47);
  const huecoGpsHasta = sumarDias(HOY_DEMO, -33);

  for (const dia of dias) {
    const diaSemana = new Date(`${dia}T00:00:00Z`).getUTCDay();
    const descanso = diaSemana === 0;
    const enHueco = dia >= huecoGpsDesde && dia <= huecoGpsHasta;

    if (enHueco) {
      m.push(medir(baseCarga, conHora(dia, '18:30'), null));
      continue;
    }
    if (s.piscina && (diaSemana === 2 || diaSemana === 4 || diaSemana === 6)) {
      // Ausencia DECLARADA: en piscina no hay carga externa medible. No es cero.
      m.push(
        medir(baseCarga, conHora(dia, '07:15'), null, {
          origen: 'manual',
          autorId: 'ent-002',
          ausenciaDeclarada: { motivo: 'sesión en piscina: sin carga externa medible' },
        }),
      );
      continue;
    }
    if (descanso) {
      m.push(
        medir(baseCarga, conHora(dia, '10:00'), null, {
          origen: 'manual',
          autorId: 'ent-002',
          ausenciaDeclarada: { motivo: 'día de descanso programado' },
        }),
      );
      continue;
    }
    const estacional = 1 + 0.22 * Math.sin((diasEntre(dias[0] as string, dia) / 365) * 2 * Math.PI);
    const pico = diaSemana === 3 || diaSemana === 5 ? 1.28 : 1;
    const bruto = d.normal(360 * estacional * pico, 78);
    m.push(medir(baseCarga, conHora(dia, '18:30'), Math.max(40, Math.round(bruto)), {
      incertidumbre: { cvPorcentual: 3.2 },
    }));
  }

  /* ---------------- R · sRPE (carga interna, manual) ------------- */
  const baseSrpe: Base = {
    sujetoId: s.id,
    dominio: 'R',
    variable: 'srpe',
    unidad: 'ua',
    metodo: METODOS.srpe,
    instrumentoId: 'cuestionario-digital',
    origen: 'manual',
    autorId: s.id,
  };
  for (const dia of dias) {
    const diaSemana = new Date(`${dia}T00:00:00Z`).getUTCDay();
    if (diaSemana === 0) {
      m.push(medir(baseSrpe, conHora(dia, '20:00'), null, { ausenciaDeclarada: { motivo: 'día de descanso' } }));
      continue;
    }
    // Adherencia imperfecta: el atleta no siempre registra.
    if (d.suerte(0.14)) {
      m.push(medir(baseSrpe, conHora(dia, '20:00'), null));
      continue;
    }
    const duracion = d.entero(45, 110);
    const rpe = Math.max(1, Math.min(10, Math.round(d.normal(6.1, 1.5))));
    m.push(medir(baseSrpe, conHora(dia, '20:00'), duracion * rpe, { confianza: 'alta' }));
  }

  /* ---------------- R · RMSSD nocturno --------------------------- */
  const baseHrv: Base = {
    sujetoId: s.id,
    dominio: 'R',
    variable: 'rmssd',
    unidad: 'ms',
    metodo: METODOS.hrvNocturna,
    instrumentoId: 'polar-h10',
  };
  const rmssdBase = s.sexo === 'femenino' ? 62 : 55;
  const paseoHrv = d.paseo(rmssdBase, dias.length, 5.4, 0.1);
  const huecoHrvDesde = sumarDias(HOY_DEMO, -118);
  const huecoHrvHasta = sumarDias(HOY_DEMO, -97);
  dias.forEach((dia, i) => {
    if (dia >= huecoHrvDesde && dia <= huecoHrvHasta) {
      m.push(medir(baseHrv, conHora(dia, '05:40'), null));
      return;
    }
    if (d.suerte(0.09)) {
      m.push(medir(baseHrv, conHora(dia, '05:40'), null));
      return;
    }
    const v = Math.max(12, paseoHrv[i] ?? rmssdBase);
    m.push(
      medir(baseHrv, conHora(dia, '05:40'), Number(v.toFixed(1)), {
        incertidumbre: { cvPorcentual: 6.8, etm: 3.4, fuenteEtm: 'CV intraindividual del propio sujeto, 30 d' },
      }),
    );
  });

  /* ---------------- R · FC reposo, sueno, bienestar -------------- */
  const baseFc: Base = { sujetoId: s.id, dominio: 'R', variable: 'fc_reposo', unidad: 'lpm', metodo: METODOS.hrvNocturna, instrumentoId: 'polar-h10' };
  const baseSueno: Base = { sujetoId: s.id, dominio: 'R', variable: 'sueno', unidad: 'h', metodo: METODOS.cuestionario, instrumentoId: 'polar-vantage-v3' };
  const baseBienestar: Base = { sujetoId: s.id, dominio: 'R', variable: 'bienestar', unidad: 'puntos', metodo: METODOS.cuestionario, instrumentoId: 'cuestionario-digital', origen: 'manual', autorId: s.id };
  const paseoFc = d.paseo(s.sexo === 'femenino' ? 50 : 47, dias.length, 1.6, 0.14);
  dias.forEach((dia, i) => {
    if (d.suerte(0.1)) m.push(medir(baseFc, conHora(dia, '05:40'), null));
    else m.push(medir(baseFc, conHora(dia, '05:40'), Math.round(paseoFc[i] ?? 48), { incertidumbre: { etm: 1.5, fuenteEtm: 'variabilidad noche a noche del propio sujeto' } }));

    if (d.suerte(0.12)) m.push(medir(baseSueno, conHora(dia, '07:00'), null));
    else m.push(medir(baseSueno, conHora(dia, '07:00'), Number(Math.max(3.6, d.normal(7.4, 0.9)).toFixed(1))));

    if (d.suerte(0.16)) m.push(medir(baseBienestar, conHora(dia, '07:05'), null));
    else m.push(medir(baseBienestar, conHora(dia, '07:05'), Math.max(5, Math.min(25, Math.round(d.normal(18.4, 2.7))))));
  });

  /* ---------------- R · CMJ y asimetria (semanal) ---------------- */
  const baseCmj: Base = { sujetoId: s.id, dominio: 'R', variable: 'cmj_altura', unidad: 'cm', metodo: METODOS.cmj, instrumentoId: 'vald-forcedecks' };
  const baseAsim: Base = { sujetoId: s.id, dominio: 'R', variable: 'asimetria_cmj', unidad: '%', metodo: METODOS.cmj, instrumentoId: 'vald-forcedecks' };
  const cmjBase = s.sexo === 'femenino' ? 33.2 : 41.6;
  let semana = inicioSemana(dias[0] as string);
  const paseoCmj = d.paseo(cmjBase, Math.ceil(dias.length / 7) + 2, 0.9, 0.16);
  let k = 0;
  while (semana <= HOY_DEMO) {
    const dia = sumarDias(semana, 2); // martes
    if (dia <= HOY_DEMO) {
      if (d.suerte(0.18)) {
        m.push(medir(baseCmj, conHora(dia, '11:00'), null));
        m.push(medir(baseAsim, conHora(dia, '11:00'), null));
      } else {
        const v = paseoCmj[k] ?? cmjBase;
        m.push(
          medir(baseCmj, conHora(dia, '11:00'), Number(v.toFixed(1)), {
            incertidumbre: { etm: 1.1, fuenteEtm: 'ETM del evaluador en CMJ, 20 pares', ic95: [Number((v - 2.2).toFixed(1)), Number((v + 2.2).toFixed(1))] },
          }),
        );
        // La asimetria se acompana SIEMPRE del error del test (RF-REN-007).
        m.push(
          medir(baseAsim, conHora(dia, '11:00'), Number(Math.abs(d.normal(4.1, 2.6)).toFixed(1)), {
            incertidumbre: { etm: 3.2, fuenteEtm: 'ETM del test de asimetría bilateral, 20 pares' },
          }),
        );
      }
    }
    semana = sumarDias(semana, 7);
    k += 1;
  }

  /* ---------------- C · composicion corporal --------------------- */
  // Tres metodos, TRES SERIES SEPARADAS. Jamas se funden (RF-CMP-007).
  const baseFfmDxa: Base = { sujetoId: s.id, dominio: 'C', variable: 'ffm', unidad: 'kg', metodo: METODOS.dxa, instrumentoId: 'hologic-horizon-a' };
  const baseFfmBia: Base = { sujetoId: s.id, dominio: 'C', variable: 'ffm', unidad: 'kg', metodo: METODOS.bia, instrumentoId: 'inbody-770' };
  const baseFfmIsak: Base = { sujetoId: s.id, dominio: 'C', variable: 'ffm', unidad: 'kg', metodo: METODOS.isakRestringido, instrumentoId: 'cineantropometria-isak', origen: 'manual', autorId: 'nut-001' };
  const basePeso: Base = { sujetoId: s.id, dominio: 'C', variable: 'peso', unidad: 'kg', metodo: METODOS.isakRestringido, instrumentoId: 'cineantropometria-isak', origen: 'manual', autorId: 'nut-001' };
  const baseGrasa: Base = { sujetoId: s.id, dominio: 'C', variable: 'masa_grasa_pct', unidad: '%', metodo: METODOS.dxa, instrumentoId: 'hologic-horizon-a' };
  const baseDmo: Base = { sujetoId: s.id, dominio: 'C', variable: 'dmo', unidad: 'g/cm2', metodo: METODOS.dxa, instrumentoId: 'hologic-horizon-a' };
  const baseAnguloFase: Base = { sujetoId: s.id, dominio: 'C', variable: 'angulo_fase', unidad: 'grados', metodo: METODOS.bia, instrumentoId: 'inbody-770' };
  const baseSum6: Base = { sujetoId: s.id, dominio: 'C', variable: 'sum6_pliegues', unidad: 'mm', metodo: METODOS.isakRestringido, instrumentoId: 'cineantropometria-isak', origen: 'manual', autorId: 'nut-001' };

  // DXA: cada ~5 meses. BIA: mensual. ISAK: cada 6 semanas.
  const tendenciaFfm = s.salvaguarda ? -0.0031 : 0.0006; // kg/dia
  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 152) {
    const dia = sumarDias(HOY_DEMO, -i);
    const ffm = s.ffm + tendenciaFfm * (DIAS_HISTORIA - i) + d.normal(0, 0.35);
    m.push(
      medir(baseFfmDxa, conHora(dia, '09:20'), Number(ffm.toFixed(2)), {
        incertidumbre: { etm: 0.32, fuenteEtm: 'ETM in vivo del equipo, 12 dobles medidas', ic95: [Number((ffm - 0.63).toFixed(2)), Number((ffm + 0.63).toFixed(2))] },
      }),
    );
    const grasa = (s.sexo === 'femenino' ? 19.4 : 12.8) + (s.salvaguarda ? -0.0022 * (DIAS_HISTORIA - i) : 0) + d.normal(0, 0.5);
    m.push(medir(baseGrasa, conHora(dia, '09:20'), Number(Math.max(4.5, grasa).toFixed(1)), { incertidumbre: { etm: 0.5, fuenteEtm: 'ETM in vivo del equipo' } }));
    const dmo = (s.sexo === 'femenino' ? 1.148 : 1.216) + (s.salvaguarda ? -0.00004 * (DIAS_HISTORIA - i) : 0) + d.normal(0, 0.007);
    m.push(medir(baseDmo, conHora(dia, '09:20'), Number(dmo.toFixed(3)), { incertidumbre: { etm: 0.012, fuenteEtm: 'precisión in vivo del densitómetro' } }));
  }
  const medicionesBia: Medicion[] = [];
  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 31) {
    const dia = sumarDias(HOY_DEMO, -i);
    const ffm = s.ffm + tendenciaFfm * (DIAS_HISTORIA - i) + 0.9 + d.normal(0, 0.6); // la BIA sesga alto
    medicionesBia.push(
      medir(baseFfmBia, conHora(dia, '08:05'), Number(ffm.toFixed(2)), {
        incertidumbre: { etm: 0.78, fuenteEtm: 'ETM del protocolo BIA del centro', cvPorcentual: 1.4 },
      }),
    );
    m.push(medir(baseAnguloFase, conHora(dia, '08:05'), Number(d.normal(s.sexo === 'femenino' ? 5.9 : 6.7, 0.28).toFixed(2)), { incertidumbre: { cvPorcentual: 2.1 } }));
  }
  // Caso deliberado de BAJA CONFIANZA: la penultima BIA se tomo sin ayuno ni
  // reposo previo. Queda visible y marcada, pero FUERA de la serie longitudinal.
  const sospechosa = medicionesBia[medicionesBia.length - 2];
  if (s.id === 'atl-006' && sospechosa) {
    sospechosa.confianza = 'baja';
    sospechosa.notas = 'medición tomada sin ayuno de 4 h ni reposo previo: no entra en la serie longitudinal';
  }
  m.push(...medicionesBia);

  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 42) {
    const dia = sumarDias(HOY_DEMO, -i);
    const peso = s.peso + (s.salvaguarda ? -0.0035 * (DIAS_HISTORIA - i) : 0.0004 * (DIAS_HISTORIA - i)) + d.normal(0, 0.4);
    m.push(medir(basePeso, conHora(dia, '08:00'), Number(peso.toFixed(1)), { incertidumbre: { etm: 0.1, fuenteEtm: 'ETM del evaluador ISAK nivel 3' } }));
    const ffmIsak = s.ffm + tendenciaFfm * (DIAS_HISTORIA - i) - 0.6 + d.normal(0, 0.55);
    m.push(medir(baseFfmIsak, conHora(dia, '08:00'), Number(ffmIsak.toFixed(2)), { incertidumbre: { etm: 0.62, fuenteEtm: 'ETM intraevaluador ISAK nivel 3, 20 dobles medidas' } }));
    const sum6 = (s.sexo === 'femenino' ? 58 : 42) + (s.salvaguarda ? -0.012 * (DIAS_HISTORIA - i) : 0) + d.normal(0, 2.4);
    m.push(medir(baseSum6, conHora(dia, '08:00'), Number(Math.max(22, sum6).toFixed(1)), { incertidumbre: { etm: 1.9, fuenteEtm: 'ETM intraevaluador ISAK nivel 3, suma de 6 pliegues' } }));
  }

  /* -------- C · antropometria ISAK ampliada y somatotipo ---------- */
  // Perfil restringido: se registran talla, pliegues, dos perimetros y dos
  // diametros. Kerr-Ross exige 25 medidas: la fixture deja el resto SIN medir
  // a proposito, para que el modulo tenga que declarar que no puede calcular.
  const isak = (variable: string, unidad: string): Base => ({
    sujetoId: s.id,
    dominio: 'C',
    variable,
    unidad,
    metodo: METODOS.isakRestringido,
    instrumentoId: 'cineantropometria-isak',
    origen: 'manual',
    autorId: 'nut-001',
  });
  const baseTalla = isak('talla', 'cm');
  const baseEndo = isak('endomorfia', 'puntos');
  const baseMeso = isak('mesomorfia', 'puntos');
  const baseEcto = isak('ectomorfia', 'puntos');
  const basePerimetroBrazo = isak('perimetro_brazo_flexionado', 'cm');
  const basePerimetroPantorrilla = isak('perimetro_pantorrilla', 'cm');
  const baseDiametroHumeral = isak('diametro_humeral', 'cm');
  const baseDiametroFemoral = isak('diametro_femoral', 'cm');

  const endo0 = s.sexo === 'femenino' ? 3.4 : 2.4;
  const meso0 = s.deporte === 'Rugby' ? 6.2 : s.deporte === 'Natación' ? 4.6 : 4.1;
  const ecto0 = s.deporte === 'Rugby' ? 1.2 : s.deporte === 'Atletismo' ? 3.4 : 2.6;

  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 42) {
    const dia = sumarDias(HOY_DEMO, -i);
    const avance = DIAS_HISTORIA - i;
    m.push(medir(baseTalla, conHora(dia, '08:00'), Number((s.talla + d.normal(0, 0.25)).toFixed(1)), {
      incertidumbre: { etm: 0.2, fuenteEtm: 'ETM intraevaluador ISAK nivel 3, estatura' },
    }));
    const endo = Math.max(1, endo0 + (s.salvaguarda ? -0.0009 * avance : 0) + d.normal(0, 0.18));
    const meso = Math.max(1, meso0 + d.normal(0, 0.16));
    const ecto = Math.max(0.5, ecto0 + (s.salvaguarda ? 0.0008 * avance : 0) + d.normal(0, 0.15));
    m.push(medir(baseEndo, conHora(dia, '08:00'), Number(endo.toFixed(2)), { incertidumbre: { etm: 0.21, fuenteEtm: 'ETM del evaluador en endomorfia' } }));
    m.push(medir(baseMeso, conHora(dia, '08:00'), Number(meso.toFixed(2)), { incertidumbre: { etm: 0.18, fuenteEtm: 'ETM del evaluador en mesomorfia' } }));
    m.push(medir(baseEcto, conHora(dia, '08:00'), Number(ecto.toFixed(2)), { incertidumbre: { etm: 0.16, fuenteEtm: 'ETM del evaluador en ectomorfia' } }));
    m.push(medir(basePerimetroBrazo, conHora(dia, '08:00'), Number(d.normal(s.sexo === 'femenino' ? 29.4 : 34.8, 0.6).toFixed(1)), { incertidumbre: { etm: 0.3, fuenteEtm: 'ETM intraevaluador ISAK nivel 3' } }));
    m.push(medir(basePerimetroPantorrilla, conHora(dia, '08:00'), Number(d.normal(s.sexo === 'femenino' ? 35.1 : 38.4, 0.7).toFixed(1)), { incertidumbre: { etm: 0.3, fuenteEtm: 'ETM intraevaluador ISAK nivel 3' } }));
    m.push(medir(baseDiametroHumeral, conHora(dia, '08:00'), Number(d.normal(s.sexo === 'femenino' ? 6.3 : 7.1, 0.12).toFixed(2)), { incertidumbre: { etm: 0.08, fuenteEtm: 'ETM intraevaluador ISAK nivel 3' } }));
    m.push(medir(baseDiametroFemoral, conHora(dia, '08:00'), Number(d.normal(s.sexo === 'femenino' ? 9.1 : 9.8, 0.14).toFixed(2)), { incertidumbre: { etm: 0.08, fuenteEtm: 'ETM intraevaluador ISAK nivel 3' } }));
  }

  /* -------- C · vector BIVA y Z-score de DMO ---------------------- */
  const baseRh: Base = { sujetoId: s.id, dominio: 'C', variable: 'r_h', unidad: 'ohm/m', metodo: METODOS.bia, instrumentoId: 'inbody-770' };
  const baseXcH: Base = { sujetoId: s.id, dominio: 'C', variable: 'xc_h', unidad: 'ohm/m', metodo: METODOS.bia, instrumentoId: 'inbody-770' };
  const rh0 = s.sexo === 'femenino' ? 330 : 268;
  const xc0 = s.sexo === 'femenino' ? 34 : 31;
  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 31) {
    const dia = sumarDias(HOY_DEMO, -i);
    m.push(medir(baseRh, conHora(dia, '08:05'), Number(d.normal(rh0 + (s.salvaguarda ? 0.012 * (DIAS_HISTORIA - i) : 0), 12).toFixed(1)), { incertidumbre: { cvPorcentual: 1.8 } }));
    m.push(medir(baseXcH, conHora(dia, '08:05'), Number(d.normal(xc0, 1.6).toFixed(1)), { incertidumbre: { cvPorcentual: 2.4 } }));
  }
  const baseZDmo: Base = { sujetoId: s.id, dominio: 'C', variable: 'dmo_zscore', unidad: 'Z', metodo: METODOS.dxa, instrumentoId: 'hologic-horizon-a' };
  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 152) {
    const dia = sumarDias(HOY_DEMO, -i);
    m.push(medir(baseZDmo, conHora(dia, '09:20'), Number(d.normal(s.salvaguarda ? -1.1 : 0.7, 0.3).toFixed(2)), { incertidumbre: { etm: 0.15, fuenteEtm: 'precisión in vivo del densitómetro' } }));
  }

  /* ---------------- C · disponibilidad energetica ---------------- */
  const baseEa: Base = {
    sujetoId: s.id,
    dominio: 'C',
    variable: 'disponibilidad_energetica',
    unidad: 'kcal/kg FFM',
    metodo: METODOS.registroIngesta,
    instrumentoId: 'cuestionario-digital',
    origen: 'manual',
    autorId: s.id,
  };
  const eaBase = s.salvaguarda ? 36 : 44;
  const paseoEa = d.paseo(eaBase, dias.length, 2.6, 0.08);
  dias.forEach((dia, i) => {
    // La ingesta solo se registra algunos dias: los huecos son la norma.
    if (!d.suerte(0.34)) {
      m.push(medir(baseEa, conHora(dia, '21:30'), null));
      return;
    }
    const deriva = s.salvaguarda ? -0.006 * i : 0;
    const v = Math.max(9, (paseoEa[i] ?? eaBase) + deriva);
    m.push(
      medir(baseEa, conHora(dia, '21:30'), Number(v.toFixed(1)), {
        incertidumbre: {
          ic95: [Number((v * 0.86).toFixed(1)), Number((v * 1.14).toFixed(1))],
          fuenteEtm: 'propagación del error de la FFM medida y del gasto de sesión',
        },
      }),
    );
  });

  /* ---------------- K · analitica -------------------------------- */
  const baseFerritina: Base = { sujetoId: s.id, dominio: 'K', variable: 'ferritina', unidad: 'ng/mL', metodo: METODOS.laboratorio, instrumentoId: 'lab-central', origen: 'manual', autorId: 'med-001' };
  const baseHb: Base = { sujetoId: s.id, dominio: 'K', variable: 'hemoglobina', unidad: 'g/dL', metodo: METODOS.laboratorio, instrumentoId: 'lab-central', origen: 'manual', autorId: 'med-001' };
  const baseVitD: Base = { sujetoId: s.id, dominio: 'K', variable: 'vitamina_d', unidad: 'ng/mL', metodo: METODOS.laboratorio, instrumentoId: 'lab-central', origen: 'manual', autorId: 'med-001' };
  const baseCk: Base = { sujetoId: s.id, dominio: 'K', variable: 'ck', unidad: 'U/L', metodo: METODOS.laboratorio, instrumentoId: 'lab-central', origen: 'manual', autorId: 'med-001' };

  const ferritinaInicio = s.sexo === 'femenino' ? 46 : 92;
  const medicionesFerritina: Medicion[] = [];
  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 96) {
    const dia = sumarDias(HOY_DEMO, -i);
    const caida = s.ferritinaDescendente ? -0.021 * (DIAS_HISTORIA - i) : 0;
    const v = Math.max(6, ferritinaInicio + caida + d.normal(0, 5.5));
    medicionesFerritina.push(
      medir(baseFerritina, conHora(dia, '08:10'), Number(v.toFixed(0)), {
        incertidumbre: { cvPorcentual: 4.8, ic95: [Number((v * 0.9).toFixed(0)), Number((v * 1.1).toFixed(0))] },
      }),
    );
    m.push(medir(baseHb, conHora(dia, '08:10'), Number(d.normal(s.sexo === 'femenino' ? 13.4 : 15.1, 0.6).toFixed(1)), { incertidumbre: { cvPorcentual: 1.6 } }));
    m.push(medir(baseVitD, conHora(dia, '08:10'), Number(d.normal(29, 7.5).toFixed(0)), { incertidumbre: { cvPorcentual: 7.2 } }));
    m.push(medir(baseCk, conHora(dia, '08:10'), Number(Math.max(60, d.normal(s.sexo === 'femenino' ? 190 : 320, 120)).toFixed(0)), { incertidumbre: { cvPorcentual: 5.1 } }));
  }
  m.push(...medicionesFerritina);

  /* Caso deliberado de ENMIENDA: error de transcripcion corregido.
     El valor anterior NO se sobrescribe; permanece consultable. */
  if (s.id === 'atl-005' && medicionesFerritina.length >= 2) {
    const original = medicionesFerritina[medicionesFerritina.length - 2] as Medicion;
    m.push({
      ...original,
      id: nuevoId('med'),
      valor: original.valor === null ? null : Number((original.valor * 1.0).toFixed(0)) + 23,
      enmiendaDe: original.id,
      fechaRegistro: sumarDias(soloDia(original.fechaMedicion), 3),
      autorId: 'med-001',
      notas: 'enmienda: error de transcripción del informe de laboratorio (se leyó 61 donde el informe decía 84)',
    });
  }

  /* ---------------- P · derivado consentido ---------------------- */
  const baseDerivado: Base = {
    sujetoId: s.id,
    dominio: 'P',
    variable: 'disponibilidad_psicologica',
    unidad: 'nivel',
    metodo: METODOS.derivadoPsico,
    instrumentoId: 'cuestionario-digital',
    origen: 'manual',
    autorId: 'psi-001',
  };
  let semanaP = inicioSemana(sumarDias(HOY_DEMO, -DIAS_HISTORIA + 1));
  const paseoP = d.paseo(1.4, Math.ceil(DIAS_HISTORIA / 7) + 2, 0.32, 0.24);
  let j = 0;
  while (semanaP <= HOY_DEMO) {
    const dia = sumarDias(semanaP, 1);
    if (dia <= HOY_DEMO) {
      // Un cuestionario no respondido es `no_medido`, jamas cero ni "normal".
      if (d.suerte(0.19)) m.push(medir(baseDerivado, conHora(dia, '09:00'), null));
      else {
        const p = paseoP[j] ?? 1.4;
        const nivel = p < 1.35 ? 1 : p < 2.1 ? 2 : 3; // 1 verde · 2 ambar · 3 rojo
        m.push(medir(baseDerivado, conHora(dia, '09:00'), nivel));
      }
    }
    semanaP = sumarDias(semanaP, 7);
    j += 1;
  }

  /* ---------------- P · crudo (solo psicologo y titular) --------- */
  const basePhq: Base = { sujetoId: s.id, dominio: 'P', variable: 'phq9', unidad: 'puntos', metodo: { ...METODOS.cuestionario, nombre: 'PHQ-9', version: 'es-CL 1.0' }, instrumentoId: 'cuestionario-digital', origen: 'manual', autorId: s.id };
  const baseGad: Base = { sujetoId: s.id, dominio: 'P', variable: 'gad7', unidad: 'puntos', metodo: { ...METODOS.cuestionario, nombre: 'GAD-7', version: 'es-CL 1.0' }, instrumentoId: 'cuestionario-digital', origen: 'manual', autorId: s.id };
  const baseAbq: Base = { sujetoId: s.id, dominio: 'P', variable: 'abq', unidad: 'puntos', metodo: { ...METODOS.cuestionario, nombre: 'ABQ', version: '2001' }, instrumentoId: 'cuestionario-digital', origen: 'manual', autorId: s.id };
  for (let i = DIAS_HISTORIA - 1; i >= 0; i -= 61) {
    const dia = sumarDias(HOY_DEMO, -i);
    if (d.suerte(0.15)) {
      m.push(medir(basePhq, conHora(dia, '09:10'), null));
      m.push(medir(baseGad, conHora(dia, '09:10'), null));
      continue;
    }
    m.push(medir(basePhq, conHora(dia, '09:10'), Math.max(0, Math.round(d.normal(s.salvaguarda ? 9.5 : 4.1, 3.1)))));
    m.push(medir(baseGad, conHora(dia, '09:10'), Math.max(0, Math.round(d.normal(s.salvaguarda ? 8.2 : 3.6, 2.8)))));
    m.push(medir(baseAbq, conHora(dia, '09:10'), Math.max(15, Math.round(d.normal(38, 7)))));
  }

  /* ---------------- Agregador no trazable ------------------------ */
  const basePasos: Base = {
    sujetoId: s.id,
    dominio: 'R',
    variable: 'pasos',
    unidad: 'pasos',
    metodo: METODOS.agregador,
    instrumentoId: 'apple-health',
    origen: 'agregador',
    autorId: 'agregador',
  };
  for (let i = 60; i >= 0; i -= 1) {
    const dia = sumarDias(HOY_DEMO, -i);
    m.push(medir(basePasos, conHora(dia, '23:59'), Math.round(d.normal(11800, 2600)), { confianza: 'baja' }));
  }

  return m;
}

/* ------------------------------------------------------------------ */
/* Superficie publica de la fixture                                    */
/* ------------------------------------------------------------------ */

export function medicionesDe(sujetoId: string): Medicion[] {
  const cacheada = cache.get(sujetoId);
  if (cacheada) return cacheada;
  const s = SEMILLAS.find((x) => x.id === sujetoId);
  if (!s) return [];
  const generadas = generarMediciones(s);
  cache.set(sujetoId, generadas);
  return generadas;
}

function senales(s: SemillaSujeto): SenalDisponibilidad[] {
  const base: SenalDisponibilidad[] = [
    {
      etiqueta: 'carga externa de la semana dentro de lo planificado',
      estado: 'normal',
      dominio: 'R',
      chip: { etiqueta: 'carga externa · GPS', ruta: `/rend?sujeto=${s.id}&v=carga_externa`, dominio: 'R' },
    },
    {
      etiqueta: 'RMSSD dentro de la banda individual del propio sujeto',
      estado: 'normal',
      dominio: 'R',
      chip: { etiqueta: 'RMSSD nocturno · Polar H10', ruta: `/rend?sujeto=${s.id}&v=rmssd`, dominio: 'R' },
    },
  ];
  if (s.ferritinaDescendente) {
    base.push({
      etiqueta: 'ferritina en descenso sostenido en las tres últimas extracciones',
      estado: 'riesgo',
      dominio: 'K',
      chip: { etiqueta: 'ferritina · laboratorio central', ruta: `/clin?sujeto=${s.id}&v=ferritina`, dominio: 'K' },
    });
  }
  if (s.salvaguarda) {
    base.push({
      etiqueta: 'disponibilidad energética estimada por debajo del umbral declarado',
      estado: 'riesgo',
      dominio: 'C',
      chip: { etiqueta: 'disponibilidad energética', ruta: `/comp?sujeto=${s.id}&v=disponibilidad_energetica`, dominio: 'C' },
    });
  }
  if (s.sinConsentimientoPsico) {
    base.push({
      etiqueta: 'disponibilidad psicológica no consultable: el titular no ha concedido acceso a tu rol',
      estado: 'insuficiente',
      dominio: 'P',
      chip: { etiqueta: 'matriz de consentimiento', ruta: `/consent?sujeto=${s.id}`, dominio: 'P' },
    });
  }
  return base;
}

function alertas(s: SemillaSujeto): Alerta[] {
  const salida: Alerta[] = [];
  if (s.salvaguarda) {
    salida.push({
      id: `alr-${s.id}-lea`,
      dominio: 'C',
      estado: 'riesgo',
      texto: 'salvaguarda activa por baja disponibilidad energética',
      desde: sumarDias(HOY_DEMO, -22),
      chip: { etiqueta: 'cribado LEA', ruta: `/comp?sujeto=${s.id}&panel=salvaguarda`, dominio: 'C' },
    });
  }
  if (s.ferritinaDescendente) {
    salida.push({
      id: `alr-${s.id}-fe`,
      dominio: 'K',
      estado: 'atencion',
      texto: 'ferritina descendente en tres extracciones consecutivas',
      desde: sumarDias(HOY_DEMO, -96),
      chip: { etiqueta: 'ferritina', ruta: `/clin?sujeto=${s.id}&v=ferritina`, dominio: 'K' },
    });
  }
  if (s.id === 'atl-006') {
    salida.push({
      id: `alr-${s.id}-bia`,
      dominio: 'C',
      estado: 'insuficiente',
      texto: 'última BIA marcada de baja confianza: sin ayuno ni reposo previo',
      desde: sumarDias(HOY_DEMO, -62),
      chip: { etiqueta: 'BIA InBody 770', ruta: `/comp?sujeto=${s.id}&metodo=bia-inbody770`, dominio: 'C' },
    });
  }
  return salida;
}

export const SUJETOS: Sujeto[] = SEMILLAS.map((s) => ({
  id: s.id,
  nombre: s.nombre,
  deporte: s.deporte,
  posicion: s.posicion,
  categoria: s.categoria,
  fechaNacimiento: s.fechaNacimiento,
  sexo: s.sexo,
  representanteLegalId: s.representanteLegalId,
  disponibilidad: s.salvaguarda ? 'limitada' : s.id === 'atl-006' ? 'limitada' : 'disponible',
  senalesDisponibilidad: senales(s),
  alertas: alertas(s),
  sintetico: true,
}));

export const semillaDe = (id: string): SemillaSujeto | undefined => SEMILLAS.find((s) => s.id === id);

/* ------------------------------------------------------------------ */
/* Permisos por sujeto                                                 */
/* ------------------------------------------------------------------ */

export function permisosDe(sujetoId: string): PermisoRegistrado[] {
  const s = SEMILLAS.find((x) => x.id === sujetoId);
  if (!s) return [];
  const base = sumarDias(HOY_DEMO, -300);
  const p: PermisoRegistrado[] = [
    { titularId: sujetoId, dominio: 'C', rol: 'nutricionista', nivel: 'crudo', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'C', rol: 'medico', nivel: 'crudo', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'C', rol: 'entrenador', nivel: 'derivado', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'R', rol: 'entrenador', nivel: 'crudo', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'R', rol: 'medico', nivel: 'crudo', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'R', rol: 'nutricionista', nivel: 'derivado', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'K', rol: 'medico', nivel: 'crudo', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'K', rol: 'entrenador', nivel: 'derivado', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    { titularId: sujetoId, dominio: 'P', rol: 'psicologo', nivel: 'crudo', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
    // El medico recibe el DERIVADO, no el crudo: el cortafuegos es graduado,
    // no binario. Solo el psicologo y el titular alcanzan el dato crudo.
    { titularId: sujetoId, dominio: 'P', rol: 'medico', nivel: 'derivado', concedidoEn: base, revocable: true, versionTexto: 'v2.1' },
  ];
  // El techo del entrenador en P es `derivado`, y solo si el titular lo concede.
  if (!s.sinConsentimientoPsico) {
    p.push({ titularId: sujetoId, dominio: 'P', rol: 'entrenador', nivel: 'derivado', concedidoEn: base, revocable: true, versionTexto: 'v2.1' });
  }
  return p;
}

/* ------------------------------------------------------------------ */
/* Auditoria inicial                                                   */
/* ------------------------------------------------------------------ */

export function auditoriaDe(sujetoId: string): EventoAuditoria[] {
  const s = SEMILLAS.find((x) => x.id === sujetoId);
  if (!s) return [];
  const eventos: Omit<EventoAuditoria, 'id'>[] = [
    { titularId: sujetoId, actorId: 'med-001', actorRol: 'medico', tipo: 'consulta', dominio: 'K', detalle: 'consulta del panel analítico completo', fecha: sumarDias(HOY_DEMO, -3) },
    { titularId: sujetoId, actorId: 'ent-002', actorRol: 'entrenador', tipo: 'consulta', dominio: 'R', detalle: 'consulta de carga externa del microciclo', fecha: sumarDias(HOY_DEMO, -1) },
    { titularId: sujetoId, actorId: 'nut-001', actorRol: 'nutricionista', tipo: 'consulta', dominio: 'C', detalle: 'consulta de composición corporal', fecha: sumarDias(HOY_DEMO, -8) },
    { titularId: sujetoId, actorId: sujetoId, actorRol: 'atleta', tipo: 'cambio_permiso', dominio: 'P', detalle: 'concesión del derivado de disponibilidad psicológica al rol entrenador', fecha: sumarDias(HOY_DEMO, -300) },
  ];
  if (s.sinConsentimientoPsico) {
    eventos.push({
      titularId: sujetoId,
      actorId: sujetoId,
      actorRol: 'atleta',
      tipo: 'cambio_permiso',
      dominio: 'P',
      detalle: 'revocación del derivado de disponibilidad psicológica para el rol entrenador',
      fecha: sumarDias(HOY_DEMO, -41),
    });
  }
  if (s.id === 'atl-005') {
    eventos.push({
      titularId: sujetoId,
      actorId: 'med-001',
      actorRol: 'medico',
      tipo: 'enmienda',
      dominio: 'K',
      detalle: 'enmienda de ferritina por error de transcripción; el valor anterior permanece consultable',
      fecha: sumarDias(HOY_DEMO, -190),
    });
  }
  return eventos.map((e, i) => ({ ...e, id: `aud-${sujetoId}-${String(i + 1).padStart(3, '0')}` }));
}

/** Sujeto con la salvaguarda activa en la fixture. */
export const SUJETO_SALVAGUARDA = 'atl-001';
export const SUJETO_SIN_CONSENTIMIENTO_PSICO = 'atl-007';
export const SUJETO_ENMIENDA = 'atl-005';
export const SUJETO_BAJA_CONFIANZA = 'atl-006';
export const SUJETO_PISCINA = 'atl-004';
export const SUJETO_MENOR = 'atl-008';
