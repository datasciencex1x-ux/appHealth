import { HOY_DEMO, crearDado, sumarDias } from '@ah/kernel';
import type {
  Macros,
  Platillo,
  PlantillaPlan,
  RepositorioCatalogo,
  Suplemento,
} from './tipos';
import { DIAS_SEMANA, TIEMPOS } from './tipos';

/**
 * Catalogo del modulo. Datos SINTETICOS, con semilla 42.
 * Ningun componente los toca directamente: solo a traves de
 * `repositorioCatalogo`.
 */

const T = {
  nacional: (version: string) =>
    ({ tipo: 'tabla_nacional', nombre: 'Tabla de composición de alimentos chilenos', version }) as const,
  usda: (codigo: string) => ({ tipo: 'usda', codigo, version: 'SR Legacy' }) as const,
  etiqueta: (fabricante: string) => ({ tipo: 'etiqueta', fabricante }) as const,
};

const p = (
  id: string,
  nombre: string,
  porcion: string,
  porcionGramos: number,
  macros: Macros,
  fuente: Platillo['fuente'],
  tiempos: Platillo['tiemposSugeridos'],
  ingredientes: Platillo['ingredientes'],
  etiquetas: string[] = [],
): Platillo => ({
  id,
  nombre,
  porcion,
  porcionGramos,
  macros,
  fuente,
  editadoLocalmente: false,
  ingredientes,
  tiemposSugeridos: tiempos,
  etiquetas,
});

const CATALOGO_BASE: Platillo[] = [
  p('pl-001', 'Avena con leche y plátano', '1 tazón', 380, { kcal: 462, proteina: 18, carbohidrato: 74, grasa: 10 }, T.nacional('2024'), ['desayuno'], [
    { nombre: 'avena', cantidad: 80, unidad: 'g' },
    { nombre: 'leche semidescremada', cantidad: 250, unidad: 'mL' },
    { nombre: 'plátano', cantidad: 120, unidad: 'g' },
  ], ['hidrato alto']),
  p('pl-002', 'Huevos revueltos con pan integral', '2 huevos + 2 rebanadas', 240, { kcal: 398, proteina: 24, carbohidrato: 34, grasa: 17 }, T.nacional('2024'), ['desayuno'], [
    { nombre: 'huevo', cantidad: 2, unidad: 'unidad' },
    { nombre: 'pan integral', cantidad: 70, unidad: 'g' },
    { nombre: 'aceite de oliva', cantidad: 5, unidad: 'mL' },
  ], ['proteína alta']),
  p('pl-003', 'Yogur natural con frutos rojos', '1 pote', 220, { kcal: 186, proteina: 13, carbohidrato: 22, grasa: 5 }, T.etiqueta('Soprole'), ['media_manana'], [
    { nombre: 'yogur natural', cantidad: 170, unidad: 'g' },
    { nombre: 'frutos rojos', cantidad: 60, unidad: 'g' },
  ], []),
  p('pl-004', 'Sándwich de pavo y palta', '1 unidad', 260, { kcal: 412, proteina: 26, carbohidrato: 40, grasa: 16 }, T.nacional('2024'), ['media_manana', 'almuerzo'], [
    { nombre: 'pan de molde integral', cantidad: 80, unidad: 'g' },
    { nombre: 'pechuga de pavo', cantidad: 90, unidad: 'g' },
    { nombre: 'palta', cantidad: 60, unidad: 'g' },
  ], []),
  p('pl-005', 'Bebida deportiva 6 %', '500 mL', 500, { kcal: 120, proteina: 0, carbohidrato: 30, grasa: 0 }, T.etiqueta('Gatorade'), ['pre_post_entreno'], [
    { nombre: 'bebida deportiva', cantidad: 500, unidad: 'mL' },
  ], ['pre entreno']),
  p('pl-006', 'Batido de proteína y avena', '400 mL', 400, { kcal: 356, proteina: 30, carbohidrato: 42, grasa: 6 }, T.etiqueta('Optimum Nutrition'), ['pre_post_entreno'], [
    { nombre: 'proteína de suero', cantidad: 30, unidad: 'g' },
    { nombre: 'avena', cantidad: 40, unidad: 'g' },
    { nombre: 'leche descremada', cantidad: 300, unidad: 'mL' },
  ], ['post entreno']),
  p('pl-007', 'Arroz con pollo y verduras', '1 plato', 450, { kcal: 620, proteina: 42, carbohidrato: 78, grasa: 12 }, T.nacional('2024'), ['almuerzo'], [
    { nombre: 'arroz', cantidad: 110, unidad: 'g' },
    { nombre: 'pechuga de pollo', cantidad: 150, unidad: 'g' },
    { nombre: 'zapallo italiano', cantidad: 100, unidad: 'g' },
    { nombre: 'aceite de oliva', cantidad: 8, unidad: 'mL' },
  ], ['hidrato alto', 'proteína alta']),
  p('pl-008', 'Salmón con quinoa y ensalada', '1 plato', 430, { kcal: 588, proteina: 40, carbohidrato: 52, grasa: 22 }, T.usda('15076'), ['almuerzo', 'cena'], [
    { nombre: 'salmón', cantidad: 150, unidad: 'g' },
    { nombre: 'quinoa', cantidad: 80, unidad: 'g' },
    { nombre: 'hoja verde', cantidad: 80, unidad: 'g' },
  ], ['omega-3']),
  p('pl-009', 'Legumbres guisadas con arroz', '1 plato', 480, { kcal: 574, proteina: 26, carbohidrato: 92, grasa: 10 }, T.nacional('2024'), ['almuerzo'], [
    { nombre: 'porotos', cantidad: 120, unidad: 'g' },
    { nombre: 'arroz', cantidad: 90, unidad: 'g' },
    { nombre: 'cebolla', cantidad: 60, unidad: 'g' },
  ], ['hidrato alto']),
  p('pl-010', 'Tortilla de papas y ensalada', '1 porción', 340, { kcal: 448, proteina: 18, carbohidrato: 46, grasa: 20 }, T.nacional('2024'), ['cena'], [
    { nombre: 'papa', cantidad: 200, unidad: 'g' },
    { nombre: 'huevo', cantidad: 2, unidad: 'unidad' },
    { nombre: 'aceite de oliva', cantidad: 10, unidad: 'mL' },
  ], []),
  p('pl-011', 'Pescado al horno con puré', '1 plato', 400, { kcal: 496, proteina: 38, carbohidrato: 48, grasa: 14 }, T.nacional('2024'), ['cena'], [
    { nombre: 'merluza', cantidad: 160, unidad: 'g' },
    { nombre: 'papa', cantidad: 180, unidad: 'g' },
    { nombre: 'leche descremada', cantidad: 60, unidad: 'mL' },
  ], []),
  p('pl-012', 'Pasta con atún y tomate', '1 plato', 420, { kcal: 606, proteina: 34, carbohidrato: 88, grasa: 12 }, T.nacional('2024'), ['almuerzo', 'cena'], [
    { nombre: 'pasta', cantidad: 120, unidad: 'g' },
    { nombre: 'atún en agua', cantidad: 120, unidad: 'g' },
    { nombre: 'tomate', cantidad: 120, unidad: 'g' },
  ], ['hidrato alto']),
  p('pl-013', 'Fruta y frutos secos', '1 porción', 150, { kcal: 262, proteina: 6, carbohidrato: 28, grasa: 15 }, T.usda('12061'), ['media_manana'], [
    { nombre: 'manzana', cantidad: 150, unidad: 'g' },
    { nombre: 'almendras', cantidad: 25, unidad: 'g' },
  ], []),
  p('pl-014', 'Sémola con leche', '1 tazón', 320, { kcal: 344, proteina: 14, carbohidrato: 58, grasa: 6 }, T.nacional('2024'), ['desayuno', 'pre_post_entreno'], [
    { nombre: 'sémola', cantidad: 60, unidad: 'g' },
    { nombre: 'leche semidescremada', cantidad: 250, unidad: 'mL' },
  ], ['hidrato alto']),
  p('pl-015', 'Ensalada de garbanzos y huevo', '1 plato', 360, { kcal: 468, proteina: 24, carbohidrato: 52, grasa: 16 }, T.nacional('2024'), ['almuerzo', 'cena'], [
    { nombre: 'garbanzos', cantidad: 130, unidad: 'g' },
    { nombre: 'huevo', cantidad: 1, unidad: 'unidad' },
    { nombre: 'aceite de oliva', cantidad: 10, unidad: 'mL' },
  ], []),
];

const SUPLEMENTOS: Suplemento[] = [
  {
    id: 'sup-001',
    nombre: 'Creatina monohidrato',
    nivel: 'A',
    evidencia: 'respaldo consistente en esfuerzos repetidos de alta intensidad y en ganancia de masa magra.',
    usoPropuesto: 'carga y mantenimiento en bloques de fuerza',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR (confirmar edición vigente)',
  },
  {
    id: 'sup-002',
    nombre: 'Cafeína',
    nivel: 'A',
    evidencia: 'respaldo consistente sobre rendimiento en resistencia y en tareas de atención sostenida.',
    usoPropuesto: 'competición, dosis individualizada',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-003',
    nombre: 'Bicarbonato sódico',
    nivel: 'A',
    evidencia: 'respaldo en esfuerzos de 1 a 7 minutos con alta demanda glucolítica.',
    usoPropuesto: 'protocolo de competición con prueba previa en entrenamiento',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-004',
    nombre: 'Hierro oral',
    nivel: 'A',
    evidencia: 'indicado ante depleción documentada; requiere control analítico y prescripción médica.',
    usoPropuesto: 'corrección de ferropenia documentada',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-005',
    nombre: 'Curcumina',
    nivel: 'B',
    evidencia: 'evidencia emergente sobre marcadores de daño muscular; resultados heterogéneos.',
    usoPropuesto: 'ensayo individual con seguimiento declarado',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-006',
    nombre: 'Colágeno con vitamina C',
    nivel: 'B',
    evidencia: 'evidencia emergente en tejido conectivo; protocolos de dosis aún no establecidos.',
    usoPropuesto: 'ensayo individual junto a carga tendinosa',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-007',
    nombre: 'Cetonas exógenas',
    nivel: 'C',
    evidencia:
      'NO hay evidencia suficiente de beneficio sobre el rendimiento; los estudios disponibles son escasos y de diseño heterogéneo.',
    usoPropuesto: 'no procede fuera de investigación',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-008',
    nombre: 'Tribulus terrestris',
    nivel: 'C',
    evidencia: 'NO hay evidencia de beneficio sobre testosterona ni sobre rendimiento en deportistas.',
    usoPropuesto: 'no procede',
    bloqueado: false,
    fuente: 'AIS Sports Supplement Framework · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-009',
    nombre: 'DHEA',
    nivel: 'D',
    evidencia:
      'NO procede su uso: sustancia incluida en la lista de prohibiciones. No hay evidencia que compense el riesgo.',
    usoPropuesto: 'ninguno',
    bloqueado: true,
    alertaAntidopaje:
      'sustancia prohibida en competición y fuera de competición. Su asignación está bloqueada en la plataforma.',
    fuente: 'AIS Sports Supplement Framework y lista de prohibiciones vigente · PENDIENTE_VERIFICAR',
  },
  {
    id: 'sup-010',
    nombre: 'Efedrina',
    nivel: 'D',
    evidencia: 'NO procede su uso: estimulante prohibido en competición, con riesgo cardiovascular documentado.',
    usoPropuesto: 'ninguno',
    bloqueado: true,
    alertaAntidopaje:
      'estimulante prohibido en competición. Su asignación está bloqueada en la plataforma.',
    fuente: 'AIS Sports Supplement Framework y lista de prohibiciones vigente · PENDIENTE_VERIFICAR',
  },
];

/* ------------------------------------------------------------------ */

const dado = crearDado(42);

const plantillaDe = (id: string, nombre: string, perfil: string, notas: string): PlantillaPlan => ({
  id,
  nombre,
  perfil,
  autorId: 'nut-001',
  fecha: sumarDias(HOY_DEMO, -90),
  notas,
  celdas: DIAS_SEMANA.flatMap((dia) =>
    TIEMPOS.map((tiempo) => ({
      dia,
      tiempo,
      platilloId:
        dado.suerte(0.88)
          ? (CATALOGO_BASE.filter((p) => p.tiemposSugeridos.includes(tiempo))[0]?.id ?? null)
          : null,
    })),
  ),
});

const PLANTILLAS: PlantillaPlan[] = [
  plantillaDe(
    'plt-001',
    'Resistencia, semana de carga alta',
    'atletismo de medio fondo · fase de carga',
    'reparte el hidrato hacia el pre y el post entreno; deja la cena más ligera.',
  ),
  plantillaDe(
    'plt-002',
    'Deporte de equipo, semana de competición',
    'fútbol y hockey · semana con partido',
    'aumenta el hidrato el día previo al partido y mantiene la proteína constante.',
  ),
  plantillaDe(
    'plt-003',
    'Fuerza, bloque de hipertrofia',
    'rugby · bloque de fuerza',
    'proteína repartida en cinco tomas; el hidrato acompaña la sesión de fuerza.',
  ),
];

/* ------------------------------------------------------------------ */

const platillosVivos = new Map<string, Platillo>(CATALOGO_BASE.map((p) => [p.id, p]));
const plantillasVivas = [...PLANTILLAS];

export const repositorioCatalogo: RepositorioCatalogo = {
  async platillos() {
    return [...platillosVivos.values()];
  },
  async plantillas() {
    return [...plantillasVivas];
  },
  async suplementos() {
    return SUPLEMENTOS;
  },
  /**
   * RF-NUT-015 · Un platillo editado DEJA de heredar la tabla de composición
   * y queda marcado como local de forma permanente y visible.
   */
  async editarPlatillo(id, macros, autorId, fecha) {
    const previo = platillosVivos.get(id);
    if (!previo) throw new Error(`no existe el platillo ${id}`);
    const nuevo: Platillo = {
      ...previo,
      macros,
      editadoLocalmente: true,
      fuente: {
        tipo: 'local',
        editadoPor: autorId,
        fecha,
        derivadoDe:
          previo.fuente.tipo === 'local'
            ? previo.fuente.derivadoDe
            : previo.fuente.tipo === 'tabla_nacional'
              ? `${previo.fuente.nombre} ${previo.fuente.version}`
              : previo.fuente.tipo === 'usda'
                ? `USDA ${previo.fuente.codigo}`
                : `etiqueta de ${previo.fuente.fabricante}`,
      },
    };
    platillosVivos.set(id, nuevo);
    return nuevo;
  },
  async guardarPlantilla(p) {
    plantillasVivas.push(p);
  },
};

/** Solo para tests: restaura el catálogo a su estado inicial. */
export function reiniciarCatalogo(): void {
  platillosVivos.clear();
  for (const p of CATALOGO_BASE) platillosVivos.set(p.id, { ...p });
  plantillasVivas.length = 0;
  plantillasVivas.push(...PLANTILLAS);
}

export const etiquetaFuente = (f: Platillo['fuente']): string => {
  switch (f.tipo) {
    case 'tabla_nacional':
      return `${f.nombre} · ${f.version}`;
    case 'usda':
      return `USDA ${f.codigo} · ${f.version}`;
    case 'etiqueta':
      return `etiqueta del fabricante · ${f.fabricante}`;
    case 'local':
      return `editado localmente por ${f.editadoPor} el ${f.fecha} · derivado de ${f.derivadoDe}`;
    default:
      return '';
  }
};
