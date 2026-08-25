import type { EstadoDato } from '@ah/kernel';

/**
 * RF-EST-001 · Contrato vivo de los diez estados del dato.
 * Cada entrada declara: comportamiento exigido, componente del kernel que lo
 * implementa y test que lo verifica. Es la fuente de verdad de los patrones.
 */
export interface EntradaCatalogo {
  estado: EstadoDato;
  nombre: string;
  comportamiento: string;
  componente: string;
  /** Ruta del test que verifica el patron, relativa a la raiz del repositorio. */
  test: string;
  /** Requisito funcional que lo origina. */
  rf: string;
}

export const CATALOGO: EntradaCatalogo[] = [
  {
    estado: 'vacio',
    nombre: 'vacío',
    comportamiento:
      'Invita a la primera medición. No se disculpa: la ausencia de historial no es un fallo del sistema ni del atleta.',
    componente: '<RegionDato estado="vacio">',
    test: '00-kernel/tests/componentes.test.tsx',
    rf: 'RF-KRN-011',
  },
  {
    estado: 'primera_vez',
    nombre: 'primera vez',
    comportamiento:
      'Explica qué se va a medir y para qué ANTES de pedir el dato. Nadie entrega una medición sin saber a qué la destina.',
    componente: '<RegionDato estado="primera_vez">',
    test: '00-kernel/tests/componentes.test.tsx',
    rf: 'RF-KRN-011',
  },
  {
    estado: 'cargando',
    nombre: 'cargando',
    comportamiento:
      'Esqueleto por región. El dato clínico se pinta antes que la decoración. Nunca un spinner que bloquee la pantalla entera.',
    componente: '<RegionDato estado="cargando">',
    test: '00-kernel/tests/componentes.test.tsx',
    rf: 'RF-KRN-011',
  },
  {
    estado: 'parcial',
    nombre: 'parcial',
    comportamiento:
      'Muestra lo que hay y NOMBRA lo que falta. El hueco no se rellena con un promedio ni se omite del recuento.',
    componente: '<RegionDato estado="parcial" faltan={[…]}>',
    test: '00-kernel/tests/componentes.test.tsx',
    rf: 'RF-KRN-011',
  },
  {
    estado: 'error',
    nombre: 'error',
    comportamiento:
      'Dice qué pasó y cómo se arregla. No pide disculpas y no esconde el fallo tras una frase amable.',
    componente: '<RegionDato estado="error" motivo remedio>',
    test: '00-kernel/tests/componentes.test.tsx',
    rf: 'RF-KRN-011',
  },
  {
    estado: 'sin_permiso',
    nombre: 'sin permiso',
    comportamiento:
      'DECLARA el bloqueo en lugar de esconder la sección, y distingue el bloqueo estructural del que el titular puede levantar.',
    componente: '<RegionDato estado="sin_permiso" bloqueoEstructural>',
    test: '00-kernel/tests/estado-global.test.ts',
    rf: 'RF-KRN-005, RF-CON-002',
  },
  {
    estado: 'caducado',
    nombre: 'caducado',
    comportamiento:
      'La antigüedad es parte del dato, no un detalle de la ficha. El umbral de caducidad se declara por dominio.',
    componente: '<ValorMedido hoy umbralCaducidadDias>',
    test: '01-shell/tests/shell.test.tsx',
    rf: 'RF-SHL-004',
  },
  {
    estado: 'baja_confianza',
    nombre: 'baja confianza',
    comportamiento:
      'Valor visible pero marcado. NO entra en la serie longitudinal: se dibuja anillado, fuera del trazo.',
    componente: 'construirSerie() → { bajaConfianza }',
    test: '00-kernel/tests/series.test.ts',
    rf: 'RF-CMP-009',
  },
  {
    estado: 'no_medido',
    nombre: 'no medido',
    comportamiento:
      'Tramado. Nunca en blanco, nunca en cero. Distinguible de «medido y normal» sin ninguna ambigüedad.',
    componente: '<MarcaTramada> · <ValorMedido medicion={null}>',
    test: '00-kernel/tests/componentes.test.tsx',
    rf: 'RF-KRN-007, RF-KRN-009',
  },
  {
    estado: 'sin_conexion',
    nombre: 'sin conexión',
    comportamiento:
      'Registro local en cola. CONSERVA la hora original de la medición aunque se sincronice horas más tarde.',
    componente: 'useConexion().encolar()',
    test: '00-kernel/tests/estado-global.test.ts',
    rf: 'RF-KRN-014',
  },
];
