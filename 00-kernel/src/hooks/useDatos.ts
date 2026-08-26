import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type {
  Dominio,
  EstadoDato,
  Medicion,
  Metodo,
  NivelAcceso,
  RangoReferencia,
  Serie,
} from '../tipos';
import { claveMetodo } from '../tipos';
import { UMBRAL_CADUCIDAD, estaCaducado, inicioSemana, rangoDias, soloDia } from '../dominio/fechas';
import { construirSerie, resumir, type ResumenSerie } from '../dominio/series';
import { repositorioMediciones } from '../datos/repositorios';
import { usePermisos } from './usePermisos';
import { useCursorTemporal } from './useCursorTemporal';
import { t } from '../i18n';

/**
 * Capa de consulta compartida.
 *
 * Existe aqui, y no en cada modulo, porque la RESOLUCION DE LOS DIEZ ESTADOS
 * es una regla del sistema, no una decision de cada pantalla. Un modulo que
 * resolviese los estados por su cuenta acabaria inventando un onceavo.
 *
 * `completo` no es un estado del dato del §3: es la ausencia de los otros diez.
 * Se distingue para que `<RegionDato>` no tenga que envolver una region sana.
 * Ver DECISIONES.md · D-KRN-08.
 */
export type EstadoDatoResuelto = EstadoDato | 'completo';

export interface ParamsSerie {
  sujetoId: string | null;
  dominio: Dominio;
  variable: string;
  metodo: Metodo;
  /** Titulo del grafico en lenguaje natural. Obligatorio. */
  pregunta: string;
  /** Rejilla temporal sobre la que se emiten los huecos. */
  rejilla?: 'dia' | 'semana';
  /** Nivel minimo exigido para ver el dato crudo de este dominio. */
  nivelRequerido?: Exclude<NivelAcceso, 'ninguno'>;
  rangoReferencia?: RangoReferencia;
  habilitada?: boolean;
  /** Umbral de caducidad en dias. Por defecto, el del dominio. */
  umbralCaducidadDias?: number;
}

export interface ResultadoSerie {
  estado: EstadoDatoResuelto;
  serie: Serie | null;
  /** Mediciones visibles pero EXCLUIDAS de la serie longitudinal. */
  bajaConfianza: Medicion[];
  resumen: ResumenSerie | null;
  /** Nombres concretos de lo que falta, para el estado `parcial`. */
  faltan: string[];
  motivo?: string;
  remedio?: string;
  rutaSolicitud?: string;
  bloqueoEstructural?: boolean;
  ultima: Medicion | null;
  recargar(): void;
}

const rejillaSemanal = (desde: string, hasta: string): string[] => {
  const salida: string[] = [];
  let s = inicioSemana(desde);
  while (s <= hasta) {
    salida.push(s);
    const d = new Date(`${s}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7);
    s = d.toISOString().slice(0, 10);
  }
  return salida;
};

export function useSerie(p: ParamsSerie): ResultadoSerie {
  const rango = useCursorTemporal((s) => s.rango);
  const fecha = useCursorTemporal((s) => s.fecha);
  const { nivel } = usePermisos();

  const resolucion = nivel(p.dominio);
  const nivelRequerido = p.nivelRequerido ?? 'crudo';
  const permitido =
    resolucion.nivel === 'crudo' ||
    (resolucion.nivel === 'derivado' && nivelRequerido === 'derivado');

  const habilitada = (p.habilitada ?? true) && p.sujetoId !== null && permitido;

  const consulta = useQuery({
    queryKey: [
      'serie',
      p.sujetoId,
      p.dominio,
      p.variable,
      claveMetodo(p.metodo),
      rango[0],
      rango[1],
      p.rejilla ?? 'dia',
    ],
    enabled: habilitada,
    queryFn: async () => {
      const mediciones = await repositorioMediciones.consultar({
        sujetoId: p.sujetoId as string,
        dominio: p.dominio,
        variable: p.variable,
        desde: rango[0],
        hasta: rango[1],
      });
      return mediciones.filter((m) => claveMetodo(m.metodo) === claveMetodo(p.metodo));
    },
  });

  const recargar = useCallback(() => {
    void consulta.refetch();
  }, [consulta]);

  return useMemo<ResultadoSerie>(() => {
    if (!permitido) {
      return {
        estado: 'sin_permiso',
        serie: null,
        bajaConfianza: [],
        resumen: null,
        faltan: [],
        motivo: resolucion.motivo,
        rutaSolicitud: resolucion.rutaSolicitud,
        bloqueoEstructural: resolucion.estructural,
        ultima: null,
        recargar,
      };
    }
    if (p.sujetoId === null) {
      return {
        estado: 'vacio',
        serie: null,
        bajaConfianza: [],
        resumen: null,
        faltan: [],
        motivo: t('selecciona un atleta para consultar esta serie'),
        ultima: null,
        recargar,
      };
    }
    if (consulta.isPending) {
      return { estado: 'cargando', serie: null, bajaConfianza: [], resumen: null, faltan: [], ultima: null, recargar };
    }
    if (consulta.isError) {
      return {
        estado: 'error',
        serie: null,
        bajaConfianza: [],
        resumen: null,
        faltan: [],
        motivo: t('la consulta de {v} no llegó al repositorio de mediciones', { v: p.variable }),
        remedio: t('comprueba la conexión y vuelve a consultar'),
        ultima: null,
        recargar,
      };
    }

    const mediciones = consulta.data ?? [];
    if (mediciones.length === 0) {
      return {
        estado: 'vacio',
        serie: null,
        bajaConfianza: [],
        resumen: null,
        faltan: [],
        motivo: t('no hay mediciones de {v} con este método en la ventana seleccionada', {
          v: p.variable,
        }),
        ultima: null,
        recargar,
      };
    }

    const fechas =
      (p.rejilla ?? 'dia') === 'semana'
        ? rejillaSemanal(rango[0], rango[1])
        : rangoDias(rango[0], rango[1]);

    const { serie, bajaConfianza } = construirSerie(mediciones, {
      fechas,
      pregunta: p.pregunta,
      agrupacion: (p.rejilla ?? 'dia') === 'semana' ? 'semana' : 'dia',
    });
    if (p.rangoReferencia) serie.rangoReferencia = p.rangoReferencia;

    const resumen = resumir(serie, bajaConfianza);
    const conValor = mediciones.filter((m) => m.valor !== null);
    const ultima = conValor.reduce<Medicion | null>(
      (mejor, m) => (mejor === null || m.fechaMedicion > mejor.fechaMedicion ? m : mejor),
      null,
    );

    if (resumen.medidos === 0) {
      return {
        estado: 'no_medido',
        serie,
        bajaConfianza,
        resumen,
        faltan: [p.variable],
        motivo: t('ninguna de las fechas de la ventana tiene medición de {v}', { v: p.variable }),
        ultima: null,
        recargar,
      };
    }

    const umbral = p.umbralCaducidadDias ?? UMBRAL_CADUCIDAD[p.dominio];
    if (ultima && estaCaducado(ultima.fechaMedicion, fecha, umbral)) {
      return {
        estado: 'caducado',
        serie,
        bajaConfianza,
        resumen,
        faltan: [],
        ultima,
        recargar,
      };
    }

    if (bajaConfianza.length > 0) {
      return {
        estado: 'baja_confianza',
        serie,
        bajaConfianza,
        resumen,
        faltan: [],
        motivo: t(
          '{n} medición(es) marcadas de baja confianza: se muestran aparte y quedan fuera de la serie longitudinal',
          { n: bajaConfianza.length },
        ),
        ultima,
        recargar,
      };
    }

    // Una serie clinica tiene huecos por naturaleza. Solo se declara `parcial`
    // cuando la cobertura queda por debajo de lo que el propio protocolo espera.
    const faltan =
      resumen.huecos - resumen.ausenciasDeclaradas > 0
        ? [
            t('{n} fecha(s) sin medición de {v}', {
              n: resumen.huecos - resumen.ausenciasDeclaradas,
              v: p.variable,
            }),
          ]
        : [];

    return {
      estado: faltan.length > 0 ? 'parcial' : 'completo',
      serie,
      bajaConfianza,
      resumen,
      faltan,
      ultima,
      recargar,
    };
  }, [
    permitido,
    resolucion.motivo,
    resolucion.rutaSolicitud,
    resolucion.estructural,
    p.sujetoId,
    p.variable,
    p.pregunta,
    p.rejilla,
    p.rangoReferencia,
    p.dominio,
    p.umbralCaducidadDias,
    consulta.isPending,
    consulta.isError,
    consulta.data,
    rango,
    fecha,
    recargar,
  ]);
}

/* ------------------------------------------------------------------ */

export interface ResultadoMediciones {
  estado: EstadoDatoResuelto;
  mediciones: Medicion[];
  motivo?: string;
  rutaSolicitud?: string;
  bloqueoEstructural?: boolean;
  recargar(): void;
}

/** Consulta cruda, para modulos que no dibujan una serie temporal. */
export function useMediciones(p: {
  sujetoId: string | null;
  dominio: Dominio;
  variable?: string;
  nivelRequerido?: Exclude<NivelAcceso, 'ninguno'>;
  /** `true` para ignorar la ventana del cursor y traer todo el historico. */
  todoElHistorico?: boolean;
  habilitada?: boolean;
}): ResultadoMediciones {
  const rango = useCursorTemporal((s) => s.rango);
  const { nivel } = usePermisos();
  const resolucion = nivel(p.dominio);
  const nivelRequerido = p.nivelRequerido ?? 'crudo';
  const permitido =
    resolucion.nivel === 'crudo' ||
    (resolucion.nivel === 'derivado' && nivelRequerido === 'derivado');

  const consulta = useQuery({
    queryKey: [
      'mediciones',
      p.sujetoId,
      p.dominio,
      p.variable ?? '*',
      p.todoElHistorico ? 'todo' : rango[0],
      p.todoElHistorico ? 'todo' : rango[1],
    ],
    enabled: (p.habilitada ?? true) && p.sujetoId !== null && permitido,
    queryFn: () =>
      repositorioMediciones.consultar({
        sujetoId: p.sujetoId as string,
        dominio: p.dominio,
        variable: p.variable,
        desde: p.todoElHistorico ? undefined : rango[0],
        hasta: p.todoElHistorico ? undefined : rango[1],
      }),
  });

  const recargar = useCallback(() => {
    void consulta.refetch();
  }, [consulta]);

  if (!permitido) {
    return {
      estado: 'sin_permiso',
      mediciones: [],
      motivo: resolucion.motivo,
      rutaSolicitud: resolucion.rutaSolicitud,
      bloqueoEstructural: resolucion.estructural,
      recargar,
    };
  }
  if (p.sujetoId === null) return { estado: 'vacio', mediciones: [], recargar };
  if (consulta.isPending) return { estado: 'cargando', mediciones: [], recargar };
  if (consulta.isError) {
    return {
      estado: 'error',
      mediciones: [],
      motivo: t('la consulta no llegó al repositorio de mediciones'),
      remedio: undefined,
      recargar,
    } as ResultadoMediciones;
  }
  const mediciones = consulta.data ?? [];
  return {
    estado: mediciones.length === 0 ? 'vacio' : 'completo',
    mediciones,
    recargar,
  };
}

/** Ultima medicion con valor de una variable, en la ventana del cursor. */
export function ultimaConValor(mediciones: readonly Medicion[]): Medicion | null {
  return mediciones
    .filter((m) => m.valor !== null)
    .reduce<Medicion | null>(
      (mejor, m) => (mejor === null || m.fechaMedicion > mejor.fechaMedicion ? m : mejor),
      null,
    );
}

/** Medicion vigente en una fecha concreta del cursor (la del dia, si existe). */
export function enFecha(mediciones: readonly Medicion[], fecha: string): Medicion | null {
  return mediciones.find((m) => soloDia(m.fechaMedicion) === soloDia(fecha)) ?? null;
}

/** Ultima medicion en la fecha o antes de ella. */
export function vigenteEn(mediciones: readonly Medicion[], fecha: string): Medicion | null {
  return mediciones
    .filter((m) => m.valor !== null && soloDia(m.fechaMedicion) <= soloDia(fecha))
    .reduce<Medicion | null>(
      (mejor, m) => (mejor === null || m.fechaMedicion > mejor.fechaMedicion ? m : mejor),
      null,
    );
}
