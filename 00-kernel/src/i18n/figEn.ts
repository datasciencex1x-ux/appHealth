/**
 * Diccionario `figEn` — etiquetas de figura exportable (RF-KRN-016, RF-INF-004).
 *
 * La interfaz va en espanol; TODA figura exportada va etiquetada en ingles.
 * Clave = texto fuente en espanol. Valor = etiqueta inglesa de figura.
 * Una clave ausente se registra como incidencia por `verifica-invariantes`.
 */
export const figEn: Record<string, string> = {
  /* Ejes y unidades */
  Fecha: 'Date',
  Semana: 'Week',
  Día: 'Day',
  Mes: 'Month',
  Valor: 'Value',
  Unidad: 'Unit',
  Método: 'Method',
  Instrumento: 'Instrument',
  Estado: 'Status',
  Evaluador: 'Assessor',
  'IC 95 %': '95 % CI',
  ETM: 'TEM',
  'error técnico de medida': 'technical error of measurement',
  'no medido': 'not measured',
  'baja confianza': 'low confidence',
  'ausencia declarada': 'declared absence',
  interpolado: 'interpolated',
  medido: 'measured',
  'banda de referencia individual': 'individual reference band',
  'rango de referencia': 'reference range',
  umbral: 'threshold',
  supuesto: 'assumption',
  supuestos: 'assumptions',

  /* Dominios */
  'Composición y nutrición': 'Body composition and nutrition',
  'Rendimiento y carga': 'Performance and load',
  'Valoración clínica': 'Clinical assessment',
  Psicología: 'Psychology',

  /* Escala semantica */
  normal: 'normal',
  atención: 'attention',
  riesgo: 'risk',
  'fuera de rango, clínicamente esperable': 'out of range, clinically expected',
  'dato insuficiente': 'insufficient data',

  /* Variables frecuentes */
  'Carga externa': 'External load',
  'Carga interna': 'Internal load',
  'Disponibilidad energética': 'Energy availability',
  Ferritina: 'Ferritin',
  'Disponibilidad psicológica': 'Psychological availability',
  'Masa libre de grasa': 'Fat-free mass',
  'Masa grasa': 'Fat mass',
  'Densidad mineral ósea': 'Bone mineral density',
  RMSSD: 'RMSSD',
  'Frecuencia cardiaca de reposo': 'Resting heart rate',
  Sueño: 'Sleep',
  Bienestar: 'Wellness',
  'Altura de salto': 'Jump height',
  Asimetría: 'Asymmetry',
  Prescrito: 'Prescribed',
  Ejecutado: 'Completed',
  Desviación: 'Deviation',
  Adherencia: 'Adherence',
  Hemoglobina: 'Haemoglobin',
  'Vitamina D': 'Vitamin D',
  'Somatotipo': 'Somatotype',
  'Ángulo de fase': 'Phase angle',
  'Tasa de sudoración': 'Sweat rate',

  /* Pie de figura */
  'Datos de demostración': 'Synthetic demonstration data',
  'Producto de apoyo a la decisión. No es un dispositivo diagnóstico.':
    'Decision-support product. Not a diagnostic device.',
};
