/**
 * @ah/kernel — superficie publica.
 *
 * Todo modulo importa de aqui y solo de aqui. Ningun modulo alcanza rutas
 * internas del kernel ni las fixtures directamente.
 */

/* ---- Estilos: se cargan una sola vez, al importar el kernel ------- */
import './estilos/tokens.css';
import './estilos/base.css';

/* ---- Contrato de tipos ------------------------------------------- */
export type {
  Afirmacion,
  Alerta,
  BandaReferenciaIndividual as TipoBandaReferenciaIndividual,
  ClaseInstrumento,
  Confianza,
  ConsultaMediciones,
  CursorTemporal,
  DerivadoPsicologico,
  Disponibilidad,
  Dominio,
  ElementoCola,
  EstadoDato,
  EstadoSalvaguarda,
  EstadoSemantico,
  EventoAuditoria,
  EvidenciaChip,
  Incertidumbre,
  Instrumento,
  IsoFecha,
  Medicion,
  Metodo,
  NivelAcceso,
  NivelConfianzaAfirmacion,
  NivelPermitido,
  NivelPsicoRestringido,
  NoVacio,
  Origen,
  Permiso,
  PermisoRegistrado,
  Procedencia,
  PuntoSerie,
  RangoReferencia,
  RepositorioAuditoria,
  RepositorioInstrumentos,
  RepositorioMediciones,
  RepositorioPermisos,
  RepositorioSujetos,
  ResolucionPermiso,
  Rol,
  RolSinCrudoPsico,
  SenalDisponibilidad,
  Serie,
  Sujeto,
  TipoEventoAuditoria,
  ViaDerivacion,
} from './tipos';

export {
  claveMetodo,
  DOMINIOS,
  ESTADOS_DATO,
  ESTADOS_SEMANTICOS,
  isoFecha,
  mismosMetodos,
  prohibeCrudoPsico,
  ROLES,
  ROLES_SIN_CRUDO_PSICO,
} from './tipos';

/* ---- Constantes --------------------------------------------------- */
export {
  HOY_DEMO,
  VENTANA_DEFECTO_DIAS,
  VERSION_ESQUEMA,
  VERSION_PLATAFORMA,
  VIAS_DERIVACION,
  type CodigoPais,
} from './constantes';

/* ---- Dominio ------------------------------------------------------ */
export {
  aFecha,
  antiguedad,
  deFecha,
  diasEntre,
  enRango,
  estaCaducado,
  fechaLegible,
  horaLegible,
  inicioSemana,
  numeroSemanaIso,
  rangoDias,
  soloDia,
  sumarDias,
  UMBRAL_CADUCIDAD,
} from './dominio/fechas';

export {
  conSigno,
  decimalesPorMagnitud,
  intervalo,
  num,
  numEn,
  porcentaje,
  unidadLegible,
} from './dominio/formato';

export {
  clasificar,
  DESCRIPTOR_DOMINIO,
  DESCRIPTOR_SEMANTICO,
  SEMANTICO_DE_ESTADO,
  type DescriptorDominio,
  type DescriptorSemantico,
  type FormaGlifo,
} from './dominio/semantica';

export {
  compararMediciones,
  dividir,
  escalar,
  ic95,
  lineal,
  multiplicar,
  sumar,
  umbralDeteccion,
  type Magnitud,
  type ResultadoDelta,
} from './dominio/incertidumbre';

export {
  bandaIndividual,
  clasificarContraBanda,
  construirSerie,
  extension,
  extensionConMargen,
  huecos,
  mediaDeclarada,
  MetodosMezcladosError,
  resumir,
  segmentos,
  valorDe,
  valoresDe,
  type OpcionesBandaIndividual,
  type ResumenSerie,
} from './dominio/series';

/* ---- i18n --------------------------------------------------------- */
export { clavesFiguraSinTraduccion, es, figEn, t, tFig } from './i18n';

/* ---- Hooks y almacenes -------------------------------------------- */
export {
  almacenCursor,
  suscribirHistorial,
  useCursorPlano,
  useCursorTemporal,
  useDiasVentana,
  type EstadoCursor,
} from './hooks/useCursorTemporal';

export {
  almacenPermisos,
  resolverPermiso,
  usePermisos,
  type EstadoPermisos,
  type SolicitudAcceso,
} from './hooks/usePermisos';

export {
  almacenSalvaguarda,
  objetivoNumerico,
  useObjetivoNumerico,
  useSalvaguarda,
  type AlmacenSalvaguarda,
} from './hooks/useSalvaguarda';

export { almacenConexion, suscribirConexion, useConexion, type EstadoConexion } from './hooks/useConexion';

export {
  almacenAuditoria,
  registrarAuditoria,
  useAuditoria,
  type EstadoAuditoria,
} from './hooks/useAuditoria';

export {
  almacenPreferencias,
  useAplicarPreferencias,
  useDensidad,
  usePreferencias,
  useTema,
  usaMovimientoReducido,
  type Densidad,
  type Tema,
} from './hooks/usePreferencias';

export { almacenSujeto, useSujeto, type EstadoSujeto } from './hooks/useSujeto';
export {
  enFecha,
  ultimaConValor,
  useMediciones,
  useSerie,
  vigenteEn,
  type EstadoDatoResuelto,
  type ParamsSerie,
  type ResultadoMediciones,
  type ResultadoSerie,
} from './hooks/useDatos';
export { useAncho } from './hooks/useAncho';
export {
  navegar,
  setParametro,
  useCamino,
  useFocoTrasNavegar,
  useNavegar,
  useParametro,
  useRuta,
} from './hooks/useRuta';

/* ---- Componentes -------------------------------------------------- */
export { DefinicionesGlifo, Glifo, ID_TRAMA_GLIFO, type PropsGlifo } from './componentes/Glifo';
export { ValorMedido, type PropsValorMedido } from './componentes/ValorMedido';
export { contenidoDelta, DeltaSeguro, type PropsDeltaSeguro } from './componentes/DeltaSeguro';
export { RegionDato, type PropsRegionDato } from './componentes/RegionDato';
export { ChipEvidencia, GrupoChips, type PropsChipEvidencia } from './componentes/ChipEvidencia';
export {
  AfirmacionIA,
  AfirmacionInvalidaError,
  validarAfirmacion,
  type PropsAfirmacionIA,
} from './componentes/AfirmacionIA';

export * from './componentes/primitivos';

/* ---- Grafico ------------------------------------------------------ */
export { Grafico, type PropsGrafico } from './componentes/grafico/Grafico';
export { MarcoFigura, type ColumnaFigura, type PropsMarcoFigura, type TablaFigura } from './componentes/grafico/MarcoFigura';
export { GraficoXY, useGraficoXY, type GeometriaXY, type PropsGraficoXY } from './componentes/grafico/GraficoXY';
export { crearGeometria, MARGEN_DEFECTO, type Geometria, type Margen } from './componentes/grafico/escalas';
export { CtxEjeCompartido, useEjeCompartido, useGrafico, type ContextoEjeCompartido } from './componentes/grafico/contexto';
export {
  BandaIC,
  BandaReferenciaIndividual,
  BarrasIC,
  CursorGrafico,
  EjeTiempo,
  EjeValor,
  EtiquetaDirecta,
  FondoTrazado,
  MarcaPunto,
  MarcaTramada,
  SerieBarras,
  SerieLinea,
  UmbralDeclarado,
} from './componentes/grafico/primitivas';
export {
  descargarCsv,
  descargarPng,
  descargarSvg,
  prepararSvgCompuesto,
  prepararSvgExportable,
  resolverVariables,
  serializarSvg,
  TOKENS_EXPORTACION,
} from './componentes/grafico/exportar';

/* ---- Datos: SOLO a traves de repositorios ------------------------- */
export {
  instrumentosConCalibracionVencida,
  reiniciarRepositorios,
  repositorioAuditoria,
  repositorioInstrumentos,
  repositorioMediciones,
  repositorioPermisos,
  repositorioSujetos,
} from './datos/repositorios';

export { INSTRUMENTOS, instrumentoPorId, METODOS, nombreInstrumento } from './datos/instrumentos';
export {
  notaDe,
  PENDIENTE,
  rangoDe,
  REFERENCIAS,
  UMBRAL_DISPONIBILIDAD_ENERGETICA,
  type EntradaReferencia,
} from './datos/referencias';
export { crearAleatorio, crearDado, SEMILLA, type Dado } from './datos/aleatorio';
export {
  SUJETO_BAJA_CONFIANZA,
  SUJETO_ENMIENDA,
  SUJETO_MENOR,
  SUJETO_PISCINA,
  SUJETO_SALVAGUARDA,
  SUJETO_SIN_CONSENTIMIENTO_PSICO,
} from './datos/fixtures';
