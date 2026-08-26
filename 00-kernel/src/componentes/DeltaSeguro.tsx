import type { Medicion } from '../tipos';
import { compararMediciones, type ResultadoDelta } from '../dominio/incertidumbre';
import { conSigno, num, unidadLegible } from '../dominio/formato';
import { t } from '../i18n';
import { Glifo } from './Glifo';
import css from './DeltaSeguro.module.css';

/**
 * RF-KRN-008 · DeltaSeguro.
 *
 * Compara dos mediciones y se niega a mentir:
 *  - Si los `metodo.id` difieren: advertencia de incomparabilidad y NO calcula.
 *  - Si |Δ| < ETM: "sin cambio detectable por encima del error de medida",
 *    sin color de cambio, sin flecha de tendencia.
 *  - Solo colorea cuando el cambio supera el umbral de deteccion.
 */
export interface PropsDeltaSeguro {
  antes: Medicion | null;
  despues: Medicion | null;
  decimales?: number;
  /** Muestra la nota metodologica bajo la cifra. */
  mostrarNota?: boolean;
  className?: string;
}

const Flecha = ({ sube }: { sube: boolean }) => (
  <svg className={css.flecha} width="11" height="11" viewBox="0 0 11 11" aria-hidden="true" focusable="false">
    <path
      d={sube ? 'M5.5 9.5 V2 M2 5 L5.5 1.5 L9 5' : 'M5.5 1.5 V9 M2 6 L5.5 9.5 L9 6'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function contenidoDelta(r: ResultadoDelta): { texto: string; coloreado: boolean } {
  switch (r.tipo) {
    case 'incomparable':
      return { texto: t('med.incomparable'), coloreado: false };
    case 'sin_dato':
      return { texto: t('estado.no_medido'), coloreado: false };
    case 'sin_cambio_detectable':
      return { texto: t('med.sin.cambio'), coloreado: false };
    case 'cambio':
      return { texto: conSigno(r.delta), coloreado: true };
    default:
      return { texto: '', coloreado: false };
  }
}

export function DeltaSeguro({
  antes,
  despues,
  decimales,
  mostrarNota = true,
  className,
}: PropsDeltaSeguro) {
  const r = compararMediciones(antes, despues);

  if (r.tipo === 'incomparable') {
    return (
      <span
        className={[css.raiz, className].filter(Boolean).join(' ')}
        data-tipo="incomparable"
        data-componente="delta-seguro"
      >
        <span className={css.aviso} role="note">
          <Glifo estado="riesgo" tamano={12} decorativo />
          <span>
            {t(
              'La comparación entre {a} y {b} está bloqueada: son métodos distintos y sus valores no son intercambiables. Se muestran como series separadas.',
              { a: r.metodoA.nombre, b: r.metodoB.nombre },
            )}
          </span>
        </span>
      </span>
    );
  }

  if (r.tipo === 'sin_dato') {
    const queFalta =
      r.falta === 'ambos'
        ? t('faltan las dos mediciones')
        : r.falta === 'antes'
          ? t('falta la medición previa')
          : t('falta la medición actual');
    return (
      <span
        className={[css.raiz, className].filter(Boolean).join(' ')}
        data-tipo="sin_dato"
        data-componente="delta-seguro"
      >
        <span className={css.sinDato}>
          <Glifo estado="no_medido" tamano={11} />
          {t('sin comparación: {que}', { que: queFalta })}
        </span>
      </span>
    );
  }

  if (r.tipo === 'sin_cambio_detectable') {
    return (
      <span
        className={[css.raiz, className].filter(Boolean).join(' ')}
        data-tipo="sin_cambio_detectable"
        data-componente="delta-seguro"
      >
        <span className={css.linea}>
          <Glifo estado="insuficiente" tamano={11} />
          <span className={css.delta} data-dato="delta">
            {t('med.sin.cambio')}
          </span>
        </span>
        {mostrarNota && (
          <span className={css.nota}>
            {t('diferencia observada {d} {u}, por debajo del {umbral} de ±{v} {u} ({fuente})', {
              d: conSigno(r.delta, decimales),
              u: unidadLegible(r.unidad),
              umbral: t('med.etm'),
              v: num(r.umbral, decimales),
              fuente: r.fuenteUmbral,
            })}
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      className={[css.raiz, className].filter(Boolean).join(' ')}
      data-tipo="cambio"
      data-direccion={r.direccion}
      data-componente="delta-seguro"
    >
      <span className={css.linea}>
        <Flecha sube={r.direccion === 'sube'} />
        <span className={css.delta} data-dato="delta">
          {conSigno(r.delta, decimales)} {unidadLegible(r.unidad)}
        </span>
        {r.deltaPorcentual !== null && (
          <span className={css.nota} data-dato="delta-porcentual">
            ({conSigno(r.deltaPorcentual, 1)} %)
          </span>
        )}
      </span>
      {mostrarNota && (
        <span className={css.nota}>
          {r.umbral !== null
            ? t('supera el {umbral} de ±{v} {u} ({fuente})', {
                umbral: t('med.etm'),
                v: num(r.umbral, decimales),
                u: unidadLegible(r.unidad),
                fuente: r.fuenteUmbral ?? '',
              })
            : t(
                'no consta ETM del evaluador ni CV del instrumento: no puede afirmarse que la diferencia supere el error de medida',
              )}
        </span>
      )}
    </span>
  );
}
