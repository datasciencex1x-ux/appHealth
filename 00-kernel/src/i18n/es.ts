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
  'accion.editar': 'Editar',
  'accion.aplicar': 'Aplicar',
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

  /* --- Variables de laboratorio -------------------------------------- */
  'lab.ferritina': 'Ferritina',
  'lab.hemoglobina': 'Hemoglobina',
  'lab.vitamina_d': 'Vitamina D (25-OH)',
  'lab.ck': 'Creatina cinasa',
  'lab.ffm': 'Masa libre de grasa',
  'lab.dmo': 'Densidad mineral ósea',

  /* --- Clinica -------------------------------------------------------- */
  'lado.izquierdo': 'izquierdo',
  'lado.derecho': 'derecho',
  'lado.bilateral': 'bilateral',
  'lado.axial': 'axial',
  'mecanismo.traumatico_agudo': 'traumático agudo',
  'mecanismo.sobreuso_gradual': 'sobreuso de instauración gradual',
  'mecanismo.sobreuso_agudo': 'sobreuso de instauración aguda',
  'mecanismo.recidiva': 'recidiva',
  'mecanismo.no_especificado': 'mecanismo no especificado',
  'tejido.muscular': 'tejido muscular',
  'tejido.tendinoso': 'tejido tendinoso',
  'tejido.ligamentoso': 'tejido ligamentoso',
  'tejido.oseo': 'tejido óseo',
  'tejido.articular': 'articulación',
  'tejido.nervioso': 'tejido nervioso',
  'tejido.otro': 'otro tejido',
  'gravedad.leve': 'leve',
  'gravedad.moderada': 'moderada',
  'gravedad.grave': 'grave',
  'gravedad.muy_grave': 'muy grave',
  'fase.completada': 'completada',
  'fase.en_curso': 'en curso',
  'fase.pendiente': 'pendiente',
  'postura.de_acuerdo': 'de acuerdo',
  'postura.en_desacuerdo': 'en desacuerdo',
  'postura.se_abstiene': 'se abstiene',
  'ciclo.menstrual': 'menstrual',
  'ciclo.folicular': 'folicular',
  'ciclo.ovulatoria': 'ovulatoria',
  'ciclo.lutea': 'lútea',
  'ciclo.sin_ciclo': 'sin ciclo',
  'ciclo.no_registrado': 'no registrado',

  'hito.transicion': 'transición',
  'hito.lesion': 'lesión',
  'hito.seleccion': 'selección',
  'hito.estudios': 'estudios',
  'hito.personal': 'personal',

  /* --- Consentimiento -------------------------------------------------- */
  'nivel.ninguno': 'nada',
  'nivel.derivado': 'derivado',
  'nivel.crudo': 'dato completo',
  'aud.consulta': 'consulta',
  'aud.exportacion': 'exportación',
  'aud.cambio_permiso': 'cambio de permiso',
  'aud.enmienda': 'enmienda',
  'aud.escalado': 'escalado',
  'aud.solicitud_acceso': 'solicitud de acceso',
  'aud.sincronizacion': 'sincronización',
  'aud.resolucion_conflicto': 'resolución de conflicto',
  'aud.eliminacion': 'eliminación',
  'sol.pendiente': 'pendiente',
  'sol.concedida': 'concedida',
  'sol.rechazada': 'rechazada',
  'todos': 'todos',

  /* --- Dispositivos e instrumentos ------------------------------------ */
  'clase.fc': 'frecuencia cardiaca',
  'clase.nirs': 'espectroscopia de infrarrojo cercano',
  'clase.bia': 'bioimpedancia',
  'clase.dxa': 'absorciometría de rayos X de doble energía',
  'clase.gps': 'posicionamiento y acelerometría',
  'clase.plataforma': 'plataforma de fuerza',
  'clase.antropometria': 'antropometría',
  'clase.laboratorio': 'laboratorio clínico',
  'clase.cuestionario': 'cuestionario',
  'clase.agregador': 'agregador de wearables',

  'dis.canal.activo': 'entra al expediente',
  'dis.canal.sin_mapear': 'sin mapear',
  'dis.canal.bloqueado': 'bloqueado por calibración',
  'dis.canal.no_trazable': 'no trazable',
  'dis.no_trazable.corto': 'fuente no trazable: contexto, no evidencia',
  'dis.comparables': 'misma serie',
  'dis.no_comparables': 'series distintas',
  'dis.en_linea': 'en línea',
  'dis.sync.completa': 'completa',
  'dis.sync.parcial': 'parcial',
  'dis.sync.fallida': 'rechazada',

  /* --- Graficos ------------------------------------------------------ */
  'graf.escala': 'escala',
  'graf.tabla.alternativa': 'Tabla de datos de la figura',
  'graf.sin.datos': 'No hay datos en la ventana temporal seleccionada.',
  'graf.leyenda.tramado': 'tramado = no medido',
};
