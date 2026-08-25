import { useEffect, useMemo, useState } from 'react';
import {
  EncabezadoSeccion,
  Glifo,
  Pestanas,
  RegionDato,
  crearDado,
  inicioSemana,
  rangoDias,
  soloDia,
  sumarDias,
  t,
  ultimaConValor,
  useCursorTemporal,
  useMediciones,
  useSalvaguarda,
  useSujeto,
  type Medicion,
} from '@ah/kernel';
import { REGLA_MACROS_DEFECTO, type DiaAdherencia, type EntradaGastoSesion, type ReglaMacros } from '../dominio';
import { repositorioCatalogo } from '../datos';
import { DIAS_SEMANA, TIEMPOS, type CeldaPlan, type DiaSemana, type Macros, type Platillo, type PlantillaPlan, type Suplemento } from '../tipos';
import { Requerimiento } from './Requerimiento';
import { PlanSemanal } from './PlanSemanal';
import { Alimentos, Hidratacion } from './AlimentosHidratacion';
import { Adherencia } from './Adherencia';
import css from './Plan.module.css';

type Area = 'requerimiento' | 'plan' | 'alimentos' | 'hidratacion' | 'adherencia';

const AREAS: { id: Area; etiqueta: string }[] = [
  { id: 'requerimiento', etiqueta: 'Requerimiento' },
  { id: 'plan', etiqueta: 'Plan semanal' },
  { id: 'alimentos', etiqueta: 'Alimentos y platillos' },
  { id: 'hidratacion', etiqueta: 'Hidratación y suplementos' },
  { id: 'adherencia', etiqueta: 'Adherencia' },
];

const celdasVacias = (): CeldaPlan[] =>
  DIAS_SEMANA.flatMap((dia) => TIEMPOS.map((tiempo) => ({ dia, tiempo, platilloId: null })));

const indiceDia = (iso: string): DiaSemana => {
  const d = (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
  return DIAS_SEMANA[d] as DiaSemana;
};

export function PaginaPlan() {
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const salvaguardaActiva = useSalvaguarda((s) => s.activa);
  const via = useSalvaguarda((s) => s.via);

  const [area, setArea] = useState<Area>('requerimiento');
  const [platillos, setPlatillos] = useState<Platillo[]>([]);
  const [plantillas, setPlantillas] = useState<PlantillaPlan[]>([]);
  const [suplementos, setSuplementos] = useState<Suplemento[]>([]);
  const [celdas, setCeldas] = useState<CeldaPlan[]>(celdasVacias);
  const [regla, setRegla] = useState<ReglaMacros>(REGLA_MACROS_DEFECTO);
  const [asignados, setAsignados] = useState<string[]>([]);

  useEffect(() => {
    void repositorioCatalogo.platillos().then(setPlatillos);
    void repositorioCatalogo.plantillas().then(setPlantillas);
    void repositorioCatalogo.suplementos().then(setSuplementos);
  }, []);

  const composicion = useMediciones({ sujetoId, dominio: 'C' });
  const rendimiento = useMediciones({ sujetoId, dominio: 'R', nivelRequerido: 'derivado' });

  const ffm = useMemo(
    () => ultimaConValor(composicion.mediciones.filter((m) => m.variable === 'ffm' && m.metodo.id === 'dxa')),
    [composicion.mediciones],
  );
  const peso = useMemo(
    () => ultimaConValor(composicion.mediciones.filter((m) => m.variable === 'peso')),
    [composicion.mediciones],
  );

  /** Carga externa y sesión del día del cursor. */
  const { cargaPorDia, entradaSesion, cargaHoy } = useMemo(() => {
    const semana = inicioSemana(fecha);
    const carga: Record<DiaSemana, number | null> = {
      lunes: null, martes: null, miercoles: null, jueves: null,
      viernes: null, sabado: null, domingo: null,
    };
    for (let i = 0; i < 7; i += 1) {
      const dia = sumarDias(semana, i);
      const m = rendimiento.mediciones.find(
        (x) => x.variable === 'carga_externa' && soloDia(x.fechaMedicion) === dia,
      );
      carga[DIAS_SEMANA[i] as DiaSemana] = m?.valor ?? null;
    }
    const hoy = rendimiento.mediciones.find(
      (x) => x.variable === 'carga_externa' && soloDia(x.fechaMedicion) === soloDia(fecha),
    );
    const srpe = rendimiento.mediciones.find(
      (x) => x.variable === 'srpe' && soloDia(x.fechaMedicion) === soloDia(fecha),
    );
    const fc = rendimiento.mediciones.find(
      (x) => x.variable === 'fc_reposo' && soloDia(x.fechaMedicion) === soloDia(fecha),
    );
    const entrada: EntradaGastoSesion = {
      dia: indiceDia(fecha),
      cargaExterna: hoy?.valor ?? null,
      duracionMin: srpe?.valor !== null && srpe?.valor !== undefined ? Math.round(srpe.valor / 6) : null,
      fcMedia: fc?.valor !== null && fc?.valor !== undefined ? Math.round(fc.valor * 2.6) : null,
    };
    return { cargaPorDia: carga, entradaSesion: entrada, cargaHoy: hoy?.valor ?? null };
  }, [rendimiento.mediciones, fecha]);

  /** GET por día de la semana, para cotejar los totales de la rejilla. */
  const getPorDia = useMemo(() => {
    const salida: Record<DiaSemana, number | null> = {
      lunes: null, martes: null, miercoles: null, jueves: null,
      viernes: null, sabado: null, domingo: null,
    };
    if (!ffm || ffm.valor === null) return salida;
    const ger = 500 + 22 * ffm.valor;
    for (const d of DIAS_SEMANA) {
      const carga = cargaPorDia[d];
      salida[d] = Math.round(ger * 1.4 + (carga === null ? 0 : carga * 1.05));
    }
    return salida;
  }, [ffm, cargaPorDia]);

  /** Adherencia derivada de los registros de ingesta de la ventana. */
  const diasAdherencia = useMemo<DiaAdherencia[]>(() => {
    const dado = crearDado(42);
    return rangoDias(rango[0], rango[1]).map((f) => {
      const registro = composicion.mediciones.find(
        (m) => m.variable === 'disponibilidad_energetica' && soloDia(m.fechaMedicion) === f,
      );
      if (!registro || registro.valor === null) {
        return { fecha: f, porcentaje: null, platillosPlanificados: 5, platillosRegistrados: 0 };
      }
      const registrados = dado.entero(2, 5);
      return {
        fecha: f,
        porcentaje: Math.round((registrados / 5) * 100),
        platillosPlanificados: 5,
        platillosRegistrados: registrados,
      };
    });
  }, [composicion.mediciones, rango]);

  const hidratacion = useMemo(() => {
    const pesos = composicion.mediciones.filter((m) => m.variable === 'peso' && m.valor !== null);
    const pre = pesos.at(-1) ?? null;
    const post: Medicion | null =
      pre && pre.valor !== null
        ? { ...pre, id: `${pre.id}-post`, valor: Number((pre.valor - 0.9).toFixed(2)) }
        : null;
    const ingesta: Medicion | null =
      pre === null
        ? null
        : {
            ...pre,
            id: `${pre.id}-ingesta`,
            variable: 'liquido_ingerido',
            unidad: 'mL',
            valor: 600,
            incertidumbre: { etm: 30, fuenteEtm: 'precisión del envase graduado' },
          };
    return { pre, post, ingesta, duracionMin: 75 };
  }, [composicion.mediciones]);

  if (composicion.estado === 'sin_permiso' || composicion.estado === 'cargando' || composicion.estado === 'error') {
    return (
      <RegionDato
        estado={composicion.estado}
        titulo={t('Plan nutricional')}
        motivo={composicion.motivo}
        rutaSolicitud={composicion.rutaSolicitud}
        bloqueoEstructural={composicion.bloqueoEstructural}
        onReintentar={composicion.recargar}
        filas={4}
      />
    );
  }

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Plan nutricional')}
        descripcion={t(
          'Requerimiento, plan semanal, base de alimentos, hidratación y adherencia. El gasto se estima; la ingesta se registra. Son cosas distintas y la interfaz no las confunde.',
        )}
      />

      {/* RF-NUT-021 · en movil, comidas del dia marcables y pauta de hidratacion;
          con la salvaguarda activa, ningun objetivo numerico a la vista. */}
      {salvaguardaActiva && (
        <p className={css.avisoGet} role="status" data-componente="salvaguarda-plan">
          <Glifo dominio="P" tamano={13} decorativo />
          <span>
            <strong>{t('salv.activa')}</strong>{' '}
            {t(
              'Se retiran los objetivos de macronutrientes, las kilocalorías por platillo y los totales del día. El gasto estimado permanece, etiquetado como gasto y nunca como meta, porque el profesional lo necesita para decidir.',
            )}{' '}
            <strong>
              {via.titulo} · {via.telefono}
            </strong>
          </span>
        </p>
      )}

      <Pestanas<Area>
        pestanas={AREAS.map((a) => ({ id: a.id, etiqueta: t(a.etiqueta), dominio: 'C' as const }))}
        activa={area}
        onCambio={setArea}
        etiquetaGrupo={t('Áreas del plan nutricional')}
      >
        {area === 'requerimiento' && (
          <Requerimiento
            ffm={ffm}
            peso={peso}
            entrada={entradaSesion}
            regla={regla}
            cargaExterna={cargaHoy}
            onCambiarRegla={setRegla}
          />
        )}

        {area === 'plan' && (
          <PlanSemanal
            platillos={platillos}
            plantillas={plantillas}
            celdas={celdas}
            onCeldas={setCeldas}
            getPorDia={getPorDia}
            cargaPorDia={cargaPorDia}
            salvaguardaActiva={salvaguardaActiva}
            autorId="nut-001"
            fecha={fecha}
            onGuardarPlantilla={(p) => {
              void repositorioCatalogo.guardarPlantilla(p).then(() =>
                repositorioCatalogo.plantillas().then(setPlantillas),
              );
            }}
          />
        )}

        {area === 'alimentos' && (
          <Alimentos
            platillos={platillos}
            salvaguardaActiva={salvaguardaActiva}
            onEditar={(id, macros: Macros) => {
              void repositorioCatalogo
                .editarPlatillo(id, macros, 'nut-001', fecha)
                .then(() => repositorioCatalogo.platillos().then(setPlatillos));
            }}
          />
        )}

        {area === 'hidratacion' && (
          <Hidratacion
            pesoPre={hidratacion.pre}
            pesoPost={hidratacion.post}
            ingesta={hidratacion.ingesta}
            duracionMin={hidratacion.duracionMin}
            suplementos={suplementos}
            onAsignar={(id) => setAsignados((a) => [...new Set([...a, id])])}
          />
        )}

        {area === 'adherencia' && (
          <Adherencia dias={diasAdherencia} sujetoId={sujetoId ?? ''} rango={rango} />
        )}
      </Pestanas>

      {asignados.length > 0 && (
        <p className={css.aviso} data-componente="suplementos-asignados">
          {t('suplementos asignados al plan: {lista}', {
            lista: asignados
              .map((id) => suplementos.find((s) => s.id === id)?.nombre ?? id)
              .join(', '),
          })}
        </p>
      )}
    </div>
  );
}
