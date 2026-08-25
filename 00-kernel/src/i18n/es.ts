/**
 * Diccionario `es` — fuente de la interfaz (RF-KRN-016).
 *
 * Estrategia de claves: la clave ES el texto fuente en espanol (patron gettext).
 * `es` contiene (a) los terminos compartidos del sistema, que deben decirse
 * igual en toda la plataforma, y (b) cualquier reescritura de un texto fuente.
 * Una clave ausente devuelve la clave: el texto nunca desaparece de pantalla.
 * Ver DECISIONES.md (D-KRN-04) para el porque de esta eleccion.
 *
 * Copy: voz activa, minuscula tras la inicial, verbos claros.
 * Los errores explican que paso y como se arregla. Sin disculpas.
 */
export const es: Record<string, string> = {
  /* --- Producto ------------------------------------------------------ */
  'app.nombre': 'A-Health',
  'app.lema': 'Salud y rendimiento humano',
  'app.aviso': 'Producto de apoyo a la decisión. No es un dispositivo diagnóstico.',
  'app.aviso.detalle':
    'Los valores y las hipótesis que aquí se muestran acompañan el juicio profesional; no lo sustituyen. Ningún resultado de esta plataforma constituye diagnóstico ni prescripción.',
  'app.datos.demo': 'Datos de demostración',
  'app.datos.demo.detalle':
    'Todo lo que ves procede de un generador sintético con semilla fija 42. Ningún dato corresponde a una persona real.',

  /* --- Dominios ------------------------------------------------------ */
  'dominio.C': 'Composición y nutrición',
  'dominio.R': 'Rendimiento y carga',
  'dominio.K': 'Valoración clínica',
  'dominio.P': 'Psicología',
  'dominio.C.corto': 'Composición',
  'dominio.R.corto': 'Rendimiento',
  'dominio.K.corto': 'Clínica',
  'dominio.P.corto': 'Psicología',

  /* --- Escala semantica ---------------------------------------------- */
  'sem.normal': 'normal',
  'sem.atencion': 'atención',
  'sem.riesgo': 'riesgo',
  'sem.esperable': 'fuera de rango, clínicamente esperable',
  'sem.insuficiente': 'dato insuficiente',
  'sem.no_medido': 'no medido',

  /* --- Estados del dato ---------------------------------------------- */
  'estado.vacio': 'sin mediciones',
  'estado.primera_vez': 'primera medición',
  'estado.cargando': 'cargando',
  'estado.parcial': 'datos parciales',
  'estado.error': 'no se pudo cargar',
  'estado.sin_permiso': 'acceso no concedido',
  'estado.caducado': 'dato caducado',
  'estado.baja_confianza': 'baja confianza',
  'estado.no_medido': 'no medido',
  'estado.sin_conexion': 'sin conexión',

  'estado.vacio.desc': 'Aún no hay mediciones de esta variable. La primera define la línea base.',
  'estado.primera_vez.desc':
    'Antes de pedir el dato conviene saber qué se mide y para qué sirve.',
  'estado.parcial.desc': 'Se muestra lo disponible. Lo que falta se nombra, no se rellena.',
  'estado.error.desc': 'La consulta no llegó al repositorio.',
  'estado.sin_permiso.desc':
    'El titular no ha concedido acceso a este dominio para tu rol. La sección se declara, no se esconde.',
  'estado.caducado.desc': 'La antigüedad forma parte del dato.',
  'estado.baja_confianza.desc':
    'El valor se muestra marcado y queda fuera de la serie longitudinal.',
  'estado.no_medido.desc': 'No hay medición en esta fecha. El hueco se dibuja como hueco.',
  'estado.sin_conexion.desc':
    'El registro queda en cola local con su hora original y se envía al recuperar red.',

  /* --- Disponibilidad ------------------------------------------------ */
  'disponibilidad.disponible': 'disponible',
  'disponibilidad.limitada': 'disponibilidad limitada',
  'disponibilidad.no_disponible': 'no disponible',
  'disponibilidad.sin_datos': 'sin datos para determinarla',

  /* --- Roles ---------------------------------------------------------- */
  'rol.atleta': 'atleta',
  'rol.entrenador': 'entrenador',
  'rol.nutricionista': 'nutricionista',
  'rol.medico': 'médico',
  'rol.psicologo': 'psicólogo',
  'rol.admin': 'dirección técnica',

  /* --- Medicion ------------------------------------------------------ */
  'med.metodo': 'método',
  'med.instrumento': 'instrumento',
  'med.evaluador': 'evaluador',
  'med.ic95': 'IC 95 %',
  'med.etm': 'ETM',
  'med.etm.largo': 'error técnico de medida',
  'med.sin.cambio': 'sin cambio detectable por encima del error de medida',
  'med.incomparable': 'métodos distintos: la diferencia no se calcula',
  'med.origen.manual': 'entrada manual',
  'med.origen.dispositivo': 'dispositivo',
  'med.origen.agregador': 'agregador',
  'med.enmienda': 'enmienda',
  'med.valor.anterior': 'valor anterior',
  'med.ausencia': 'ausencia declarada',

  /* --- Acciones ------------------------------------------------------ */
  'accion.guardar': 'Guardar medición',
  'accion.guardado': 'Medición guardada',
  'accion.cancelar': 'Cancelar',
  'accion.deshacer': 'Deshacer',
  'accion.exportar': 'Exportar',
  'accion.ver.tabla': 'Ver como tabla',
  'accion.ver.grafico': 'Ver como gráfico',
  'accion.solicitar.acceso': 'Solicitar acceso al titular',
  'accion.reintentar': 'Reintentar',
  'accion.ver.fuente': 'Ver el dato que lo sostiene',

  /* --- Salvaguarda --------------------------------------------------- */
  'salv.activa': 'Salvaguarda activa',
  'salv.detalle':
    'Los objetivos numéricos de peso, grasa e ingesta permanecen ocultos en toda la plataforma mientras esta salvaguarda esté activa.',
  'salv.derivacion': 'Vía de derivación',

  /* --- Confidencialidad ---------------------------------------------- */
  'psi.visibilidad': 'Quién verá este registro',
  'psi.bloqueo.estructural':
    'El acceso al dato psicológico crudo no es concedible a este rol. No es una opción desactivada: no existe.',
  'psi.derivado': 'disponibilidad psicológica',
  'psi.derivado.verde': 'verde',
  'psi.derivado.ambar': 'ámbar',
  'psi.derivado.rojo': 'rojo',

  /* --- Graficos ------------------------------------------------------ */
  'graf.escala': 'escala',
  'graf.tabla.alternativa': 'Tabla de datos de la figura',
  'graf.sin.datos': 'No hay datos en la ventana temporal seleccionada.',
  'graf.leyenda.tramado': 'tramado = no medido',
};
