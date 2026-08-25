import type { ReactNode } from 'react';
import type { Afirmacion } from '../tipos';
import { t } from '../i18n';
import { num, unidadLegible } from '../dominio/formato';
import { GrupoChips } from './ChipEvidencia';
import { Glifo } from './Glifo';
import css from './AfirmacionIA.module.css';

/**
 * RF-KRN-013 · AfirmacionIA.
 *
 * Rechaza —en tipos y en tiempo de ejecucion— una afirmacion sin chips de
 * evidencia o sin supuestos. La distincion entre contenido `generado` y
 * contenido `validado por un humano` es estructural: borde, trama de fondo,
 * sello y autoria, no un matiz de color.
 */

export class AfirmacionInvalidaError extends Error {
  constructor(readonly razon: 'sin_chips' | 'sin_supuestos') {
    super(
      razon === 'sin_chips'
        ? 'Una afirmacion sin chip de evidencia no se renderiza: sin fuente visible, no hay afirmacion.'
        : 'Una afirmacion sin supuestos declarados no se renderiza.',
    );
    this.name = 'AfirmacionInvalidaError';
  }
}

/** Guarda de tiempo de ejecucion. Se usa tambien en los tests de las guardas. */
export function validarAfirmacion(a: Afirmacion): void {
  if (!Array.isArray(a.chips) || a.chips.length === 0) {
    throw new AfirmacionInvalidaError('sin_chips');
  }
  if (!Array.isArray(a.supuestos) || a.supuestos.length === 0) {
    throw new AfirmacionInvalidaError('sin_supuestos');
  }
}

const NIVEL_CONFIANZA = { baja: 1, media: 2, alta: 3 } as const;

function BarrasConfianza({ nivel }: { nivel: Afirmacion['confianza'] }) {
  const n = NIVEL_CONFIANZA[nivel];
  return (
    <span className={css.barrasConfianza} aria-hidden="true">
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={css.barraConfianza}
          data-activa={i <= n ? 'true' : 'false'}
          style={{ height: 4 + i * 3 }}
        />
      ))}
    </span>
  );
}

export interface PropsAfirmacionIA {
  afirmacion: Afirmacion;
  /** Acciones del pie: insertar en informe, validar, ver calibracion. */
  acciones?: ReactNode;
  /** Abre el panel de rendimiento historico del modelo (RF-IA-012). */
  onVerCalibracion?(calibracionId: string): void;
  /** Se ejecuta al pulsar un chip: la consulta queda en auditoria. */
  onNavegarChip?(chip: Afirmacion['chips'][number]): void;
  /** Nivel de encabezado semantico del contenedor. */
  className?: string;
}

export function AfirmacionIA({
  afirmacion,
  acciones,
  onVerCalibracion,
  onNavegarChip,
  className,
}: PropsAfirmacionIA) {
  try {
    validarAfirmacion(afirmacion);
  } catch (e) {
    if (e instanceof AfirmacionInvalidaError) {
      // El fallo se declara: no se degrada en silencio a una afirmacion sin fuente.
      return (
        <p className={css.rechazo} role="alert" data-componente="afirmacion-rechazada">
          <Glifo estado="riesgo" tamano={12} />{' '}
          {e.razon === 'sin_chips'
            ? t('esta afirmación no se muestra: no declara el dato que la sostiene')
            : t('esta afirmación no se muestra: no declara sus supuestos')}
        </p>
      );
    }
    throw e;
  }

  const { procedencia, confianza, rango, unidadRango, validadoPor, calibracionId } = afirmacion;

  return (
    <article
      className={[css.raiz, className].filter(Boolean).join(' ')}
      data-procedencia={procedencia}
      data-componente="afirmacion-ia"
      data-confianza={confianza}
    >
      <header className={css.cabecera}>
        <span className={css.sello} data-procedencia={procedencia}>
          {/* RF-IA-004 · generado y validado se distinguen por sello, borde y
              trama, con autoria y fecha; no por un matiz de color. */}
          {procedencia === 'generado' ? (
            <>
              <Glifo estado="insuficiente" tamano={9} decorativo /> {t('generado por IA')}
            </>
          ) : (
            <>
              <Glifo estado="normal" tamano={9} decorativo /> {t('validado por un profesional')}
            </>
          )}
        </span>
        <span className={css.confianza}>
          <BarrasConfianza nivel={confianza} />
          {t('confianza {n}', { n: t(`sem.${confianza === 'media' ? 'atencion' : confianza === 'alta' ? 'normal' : 'insuficiente'}`) })}
          <span className="solo-lector">{confianza}</span>
        </span>
      </header>

      <p className={css.texto}>{afirmacion.texto}</p>

      {/* Nunca una cifra desnuda: si hay estimacion, viaja con su intervalo. */}
      {rango && (
        <p className={css.rango}>
          <span className={css.rangoEtiqueta}>{t('intervalo')}</span>
          <span data-dato="rango">
            {num(rango[0])} – {num(rango[1])}
          </span>
          {unidadRango && <span className={css.rangoEtiqueta}>{unidadLegible(unidadRango)}</span>}
        </p>
      )}

      <div className={css.seccion}>
        <p className={css.seccionTitulo}>{t('evidencia')}</p>
        <GrupoChips chips={afirmacion.chips} onNavegar={onNavegarChip} />
      </div>

      <div className={css.seccion}>
        <p className={css.seccionTitulo}>{t('supuestos')}</p>
        <ul className={css.supuestos}>
          {afirmacion.supuestos.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>

      {validadoPor && (
        <p className={css.validacion}>
          {t('validado por {autor} el {fecha}', { autor: validadoPor.autorId, fecha: validadoPor.fecha })}
        </p>
      )}

      {(acciones || (calibracionId && onVerCalibracion)) && (
        <footer className={css.pie}>
          {calibracionId && onVerCalibracion && (
            <button
              type="button"
              className={css.enlaceCalibracion}
              onClick={() => onVerCalibracion(calibracionId)}
            >
              {t('ver el rendimiento histórico del modelo para este tipo de afirmación')}
            </button>
          )}
          {acciones}
        </footer>
      )}
    </article>
  );
}
