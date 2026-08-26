import type { RangoReferencia } from '../tipos';

/**
 * Rangos de referencia.
 *
 * REGLA DURA: ningun rango sin `fuente`. Cuando no se dispone de la referencia
 * verificada, la fuente es literalmente `PENDIENTE_VERIFICAR` y el caso queda
 * anotado en DECISIONES.md (§13 del preambulo: no se inventan referencias).
 *
 * Los rangos marcados `especificoDeporte` se muestran en la interfaz COMO
 * TALES, distinguidos del rango de poblacion general (RF-CLI-003).
 */

export const PENDIENTE = 'PENDIENTE_VERIFICAR';

export interface EntradaReferencia {
  variable: string;
  unidad: string;
  rangos: RangoReferencia[];
  /** Nota metodologica visible junto al rango. */
  nota?: string;
}

export const REFERENCIAS: EntradaReferencia[] = [
  {
    variable: 'ferritina',
    unidad: 'ng/mL',
    rangos: [
      {
        min: 15,
        max: 150,
        fuente: `${PENDIENTE} · rango de laboratorio para mujer adulta; confirmar con el laboratorio emisor`,
        poblacion: 'general',
        sexo: 'femenino',
      },
      {
        min: 30,
        max: 400,
        fuente: `${PENDIENTE} · rango de laboratorio para hombre adulto; confirmar con el laboratorio emisor`,
        poblacion: 'general',
        sexo: 'masculino',
      },
      {
        min: 35,
        max: 150,
        fuente: `${PENDIENTE} · umbral operativo en deporte de resistencia; requiere referencia verificada`,
        poblacion: 'deportiva',
        especificoDeporte: true,
        sexo: 'todos',
      },
    ],
    nota: 'La ferritina es reactante de fase aguda: sube con inflamación y puede enmascarar depleción de hierro.',
  },
  {
    variable: 'hemoglobina',
    unidad: 'g/dL',
    rangos: [
      { min: 12, max: 16, fuente: `${PENDIENTE} · rango de laboratorio, mujer adulta`, poblacion: 'general', sexo: 'femenino' },
      { min: 13.5, max: 17.5, fuente: `${PENDIENTE} · rango de laboratorio, hombre adulto`, poblacion: 'general', sexo: 'masculino' },
    ],
    nota: 'En deportistas de resistencia la expansión plasmática puede bajar la concentración sin déficit de masa de hemoglobina («pseudoanemia del deportista»): ese patrón se clasifica como fuera de rango clínicamente esperable.',
  },
  {
    variable: 'vitamina_d',
    unidad: 'ng/mL',
    rangos: [
      { min: 30, max: 80, fuente: `${PENDIENTE} · umbral de suficiencia en discusión entre sociedades científicas`, poblacion: 'general', sexo: 'todos' },
    ],
    nota: 'El punto de corte de suficiencia difiere entre sociedades científicas; el rango mostrado debe confirmarse contra el criterio del laboratorio emisor.',
  },
  {
    variable: 'ck',
    unidad: 'U/L',
    rangos: [
      { min: 30, max: 200, fuente: `${PENDIENTE} · rango de laboratorio de población general`, poblacion: 'general', sexo: 'todos' },
      {
        min: 30,
        max: 1200,
        fuente: `${PENDIENTE} · rango observado en deporte de contacto tras sesión; requiere referencia verificada`,
        poblacion: 'deportiva',
        especificoDeporte: true,
        sexo: 'todos',
      },
    ],
    nota: 'La CK elevada tras carga excéntrica o contacto es esperable y no indica por sí sola daño patológico.',
  },
  {
    variable: 'disponibilidad_energetica',
    unidad: 'kcal/kg FFM',
    rangos: [
      {
        min: 45,
        max: 60,
        fuente: `${PENDIENTE} · zona de disponibilidad energética óptima citada en la literatura de RED-S`,
        poblacion: 'deportiva',
        sexo: 'todos',
        especificoDeporte: true,
      },
    ],
    nota: 'El umbral operativo de 30 kcal/kg FFM/día procede de trabajo experimental en mujeres y se aplica con cautela individual: no es un punto de corte diagnóstico.',
  },
  {
    variable: 'dmo',
    unidad: 'g/cm2',
    rangos: [
      { min: 1.0, max: 1.4, fuente: `${PENDIENTE} · referencia del fabricante del densitómetro; usar Z-score, no valor absoluto`, poblacion: 'general', sexo: 'todos' },
    ],
    nota: 'En menores de 50 años se interpreta con Z-score frente a población de igual edad y sexo, no con T-score.',
  },
  {
    variable: 'angulo_fase',
    unidad: 'grados',
    rangos: [
      { min: 5.5, max: 8.5, fuente: `${PENDIENTE} · rango orientativo en población deportiva; depende del equipo y la frecuencia`, poblacion: 'deportiva', sexo: 'todos', especificoDeporte: true },
    ],
    nota: 'El ángulo de fase depende del equipo y de la frecuencia de medición: no es comparable entre analizadores distintos.',
  },
];

export function rangoDe(
  variable: string,
  o: { sexo?: 'femenino' | 'masculino'; preferirDeportiva?: boolean } = {},
): RangoReferencia | undefined {
  const entrada = REFERENCIAS.find((r) => r.variable === variable);
  if (!entrada) return undefined;
  const candidatos = entrada.rangos.filter(
    (r) => r.sexo === undefined || r.sexo === 'todos' || r.sexo === o.sexo,
  );
  if (o.preferirDeportiva) {
    const deportiva = candidatos.find((r) => r.poblacion === 'deportiva');
    if (deportiva) return deportiva;
  }
  return candidatos[0];
}

export const notaDe = (variable: string): string | undefined =>
  REFERENCIAS.find((r) => r.variable === variable)?.nota;

/** Umbral de disponibilidad energetica con su supuesto SIEMPRE adjunto. */
export const UMBRAL_DISPONIBILIDAD_ENERGETICA = {
  valor: 30,
  unidad: 'kcal/kg FFM',
  etiqueta: 'umbral operativo de baja disponibilidad energética',
  etiquetaEn: 'low energy availability operational threshold',
  supuesto:
    'umbral de 30 kcal/kg FFM/día tomado como referencia operativa, no diagnóstica; derivado de trabajo experimental en mujeres y de aplicabilidad individual discutida',
  supuestoEn:
    '30 kcal/kg FFM/day taken as an operational, non-diagnostic reference; derived from experimental work in women, individual applicability debated',
  fuente: `${PENDIENTE} · confirmar edición vigente de la declaración de consenso sobre RED-S`,
} as const;
