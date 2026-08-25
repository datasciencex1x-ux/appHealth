import type { DerivadoPsicologico } from '@ah/kernel';
import type { Exportable, Instrumento, PuntuacionCruda, Resultado } from './tipos';

/**
 * RF-PSI-008 · Guardas de salida del dominio psicologico.
 *
 * `derivarConsentido` es la UNICA puerta por la que el dominio psicologico
 * emite algo hacia fuera, y solo emite `verde | ambar | rojo`. Una puntuacion
 * cruda no es asignable a `Exportable`: la restriccion es de tipos, no un
 * condicional que alguien pueda olvidar.
 */
export type SalidaDerivada =
  | { tipo: 'derivado'; nivel: Exportable; vigenteHasta: string }
  | { tipo: 'sin_consentimiento'; motivo: string }
  | { tipo: 'sin_dato'; motivo: string };

export interface ConsentimientoDerivado {
  concedido: boolean;
  vigenteHasta: string | null;
}

export function derivarConsentido(
  resultados: readonly Resultado[],
  instrumentos: readonly Instrumento[],
  consentimiento: ConsentimientoDerivado,
  hoy: string,
): SalidaDerivada {
  if (!consentimiento.concedido) {
    return {
      tipo: 'sin_consentimiento',
      motivo:
        'el titular no ha concedido la salida del derivado. Fuera de este dominio no se emite ningún valor, ni siquiera el semáforo.',
    };
  }
  if (consentimiento.vigenteHasta !== null && consentimiento.vigenteHasta < hoy) {
    return {
      tipo: 'sin_consentimiento',
      motivo: `el consentimiento para emitir el derivado caducó el ${consentimiento.vigenteHasta} y no se ha renovado.`,
    };
  }

  const conValor = resultados.filter((r) => r.puntuacion !== null);
  if (conValor.length === 0) {
    return {
      tipo: 'sin_dato',
      motivo: 'no hay ningún cribado respondido en la ventana: no hay derivado que emitir.',
    };
  }

  // El nivel se calcula sobre la posicion relativa a los cortes DECLARADOS de
  // cada instrumento, no sobre una media de puntuaciones heterogeneas.
  let peor: DerivadoPsicologico = 'verde';
  for (const r of conValor) {
    const instrumento = instrumentos.find((i) => i.id === r.instrumentoId);
    if (!instrumento) continue;
    const nivel = nivelDe(r.puntuacion as PuntuacionCruda, instrumento);
    if (nivel === 'rojo') peor = 'rojo';
    else if (nivel === 'ambar' && peor !== 'rojo') peor = 'ambar';
  }

  return {
    tipo: 'derivado',
    nivel: peor,
    vigenteHasta: consentimiento.vigenteHasta ?? 'sin fecha de caducidad',
  };
}

/** Traduce una puntuacion a los tres niveles usando los cortes del instrumento. */
export function nivelDe(puntuacion: PuntuacionCruda, instrumento: Instrumento): DerivadoPsicologico {
  const cortes = [...instrumento.cortes].sort((a, b) => b.desde - a.desde);
  const alcanzado = cortes.findIndex((c) => (puntuacion as number) >= c.desde);
  if (alcanzado === -1) return 'verde';
  const proporcion = (cortes.length - alcanzado) / cortes.length;
  if (proporcion >= 0.75) return 'rojo';
  if (proporcion >= 0.4) return 'ambar';
  return 'verde';
}

/** Etiqueta del corte alcanzado, para mostrarla JUNTO a la puntuacion. */
export function etiquetaCorte(puntuacion: PuntuacionCruda | null, instrumento: Instrumento): string {
  if (puntuacion === null) return 'no respondido';
  const cortes = [...instrumento.cortes].sort((a, b) => b.desde - a.desde);
  return cortes.find((c) => (puntuacion as number) >= c.desde)?.etiqueta ?? (cortes.at(-1)?.etiqueta ?? '');
}

/* ------------------------------------------------------------------ */
/* Deteccion de la via de riesgo (RF-PSI-002)                          */
/* ------------------------------------------------------------------ */

export interface DeteccionRiesgo {
  hayRiesgo: boolean;
  instrumentoId: string | null;
  itemCentinela: string | null;
  fecha: string | null;
}

/**
 * Detecta si algun item centinela supera su umbral. Es deliberadamente
 * conservadora: ante la duda, activa la via.
 */
export function detectarRiesgo(
  resultados: readonly Resultado[],
  instrumentos: readonly Instrumento[],
): DeteccionRiesgo {
  const ordenados = [...resultados].sort((a, b) => b.fecha.localeCompare(a.fecha));
  for (const r of ordenados) {
    const instrumento = instrumentos.find((i) => i.id === r.instrumentoId);
    if (!instrumento?.itemsCentinela) continue;
    for (const item of instrumento.itemsCentinela) {
      const respuesta = r.centinelas.find((c) => c.indice === item.indice);
      if (respuesta?.valor !== null && respuesta !== undefined && respuesta.valor >= item.umbral) {
        return {
          hayRiesgo: true,
          instrumentoId: instrumento.id,
          itemCentinela: item.texto,
          fecha: r.fecha,
        };
      }
    }
  }
  return { hayRiesgo: false, instrumentoId: null, itemCentinela: null, fecha: null };
}

/* ------------------------------------------------------------------ */
/* Tono (RF-PSI-005, RF-PSI-006)                                       */
/* ------------------------------------------------------------------ */

/**
 * Lexico prohibido en este modulo. No es una guia de estilo: es una guarda
 * verificada en test. Sentirse bien no se premia, y el animo no se mide en
 * lenguaje de rendimiento.
 */
export const LEXICO_PROHIBIDO: RegExp[] = [
  /\bracha\b/i,
  /\bdías seguidos\b/i,
  /\benhorabuena\b/i,
  /\bfelicidades\b/i,
  /\bfelicitaciones\b/i,
  /\bmejor semana\b/i,
  /\bpeor semana\b/i,
  /\brécord\b/i,
  /\bobjetivo de ánimo\b/i,
  /\bpuntos ganados\b/i,
  /\binsignia\b/i,
  /\bnivel desbloqueado\b/i,
  /[\u{1F600}-\u{1F64F}]/u,
];

export function violaTono(texto: string): RegExp | null {
  return LEXICO_PROHIBIDO.find((r) => r.test(texto)) ?? null;
}

/* ------------------------------------------------------------------ */
/* Recordatorio de visibilidad (RF-PSI-007)                            */
/* ------------------------------------------------------------------ */

export interface LineaVisibilidad {
  rol: string;
  que: string;
  puede: boolean;
}

/** Se muestra en CADA registro, no una sola vez en el alta. */
export function visibilidadDe(consentimiento: ConsentimientoDerivado): LineaVisibilidad[] {
  return [
    { rol: 'tú, como titular', que: 'todo: respuestas, puntuaciones y notas de sesión', puede: true },
    { rol: 'tu psicóloga o psicólogo', que: 'todo: respuestas, puntuaciones y notas de sesión', puede: true },
    {
      rol: 'tu médica o médico del deporte',
      que: consentimiento.concedido
        ? 'solo el semáforo de tres niveles: verde, ámbar o rojo'
        : 'nada de este dominio',
      puede: consentimiento.concedido,
    },
    {
      rol: 'tu entrenador o entrenadora',
      que: consentimiento.concedido
        ? 'solo el semáforo de tres niveles: verde, ámbar o rojo'
        : 'nada de este dominio',
      puede: consentimiento.concedido,
    },
    { rol: 'la dirección técnica', que: 'nunca las respuestas ni las puntuaciones', puede: false },
  ];
}
