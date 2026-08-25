import type { EstadoSemantico, Medicion, RangoReferencia } from '../tipos';
import { clasificar } from '../dominio/semantica';
import { antiguedad, estaCaducado, soloDia } from '../dominio/fechas';
import { num, unidadLegible } from '../dominio/formato';
import { t } from '../i18n';
import { Glifo } from './Glifo';
import css from './ValorMedido.module.css';

/**
 * RF-KRN-007 · ValorMedido.
 *
 * NO ACEPTA UN NUMERO DESNUDO. La unica entrada posible es una `Medicion`
 * (o `null`, que significa "no medido"). Renderiza siempre:
 *   valor + unidad + IC + ETM + glifo de estado + metodo/instrumento.
 *
 * Si `medicion.valor === null` dibuja el patron `no_medido` tramado: nunca un
 * blanco, nunca un cero, nunca un guion silencioso.
 */
export interface PropsValorMedido {
  medicion: Medicion | null;
  /** Se usa para clasificar el valor cuando existe. Su `fuente` es obligatoria. */
  rango?: RangoReferencia;
  /** Fuerza el estado semantico (p. ej. `esperable` en poblacion deportiva). */
  estado?: EstadoSemantico;
  etiqueta?: string;
  tamano?: 'sm' | 'md' | 'lg' | 'xl';
  orientacion?: 'columna' | 'fila';
  decimales?: number;
  mostrarMetodo?: boolean;
  mostrarIncertidumbre?: boolean;
  /** Fecha del cursor, para calcular antiguedad y caducidad. */
  hoy?: string;
  umbralCaducidadDias?: number;
  /** Nombre legible del instrumento (el id no se muestra al usuario). */
  nombreInstrumento?: string;
  className?: string;
}

export function ValorMedido({
  medicion,
  rango,
  estado,
  etiqueta,
  tamano = 'md',
  orientacion = 'columna',
  decimales,
  mostrarMetodo = true,
  mostrarIncertidumbre = true,
  hoy,
  umbralCaducidadDias,
  nombreInstrumento,
  className,
}: PropsValorMedido) {
  const marcado = medicion?.confianza === 'baja';
  const caducado =
    hoy !== undefined &&
    umbralCaducidadDias !== undefined &&
    medicion !== null &&
    estaCaducado(medicion.fechaMedicion, hoy, umbralCaducidadDias);

  /**
   * Un valor medido sin rango de referencia declarado NO se clasifica.
   * Marcarlo como «dato insuficiente» sugeriria desconfianza sobre la
   * medicion, cuando lo que falta es la referencia contra la que juzgarla.
   * Se muestra sin glifo semantico y se DECLARA que falta el rango.
   */
  const sinReferencia =
    estado === undefined &&
    rango === undefined &&
    medicion !== null &&
    medicion.valor !== null &&
    medicion.confianza !== 'baja';

  const semantico: EstadoSemantico =
    estado ??
    clasificar(medicion?.valor ?? null, rango, {
      confianza: medicion?.confianza ?? 'alta',
    });

  const cuerpo = () => {
    if (medicion === null) {
      return (
        <span className={css.noMedido} data-estado="no_medido">
          <Glifo estado="no_medido" tamano={11} />
          {t('estado.no_medido')}
        </span>
      );
    }
    if (medicion.ausenciaDeclarada) {
      return (
        <span className={css.ausencia} data-estado="ausencia_declarada">
          <Glifo estado="no_medido" tamano={11} etiqueta={t('med.ausencia')} />
          {medicion.ausenciaDeclarada.motivo}
        </span>
      );
    }
    if (medicion.valor === null) {
      return (
        <span className={css.noMedido} data-estado="no_medido">
          <Glifo estado="no_medido" tamano={11} />
          {t('estado.no_medido')}
        </span>
      );
    }
    return (
      <span className={css.linea}>
        {!sinReferencia && <Glifo estado={semantico} tamano={tamano === 'xl' ? 14 : 11} />}
        <span className={css.cifra} data-dato="valor">
          {num(medicion.valor, decimales)}
        </span>
        {/* La unidad viaja SIEMPRE con la cifra. Sin unidad no hay valor. */}
        <span className={css.unidad} data-dato="unidad">
          {unidadLegible(medicion.unidad)}
        </span>
      </span>
    );
  };

  const ic = medicion?.incertidumbre?.ic95;
  const etm = medicion?.incertidumbre?.etm;

  return (
    <span
      className={[css.raiz, className].filter(Boolean).join(' ')}
      data-tamano={tamano}
      data-orientacion={orientacion}
      data-marcado={marcado ? 'true' : 'false'}
      data-semantico={sinReferencia ? 'sin_referencia' : semantico}
      data-componente="valor-medido"
    >
      {etiqueta && <span className={css.etiqueta}>{etiqueta}</span>}
      {cuerpo()}

      {mostrarIncertidumbre && medicion?.valor !== null && medicion !== null && (ic || etm !== undefined) && (
        <span className={css.meta}>
          {ic && (
            <span className={css.incertidumbre} data-dato="ic95">
              {t('med.ic95')} {num(ic[0], decimales)}–{num(ic[1], decimales)} {unidadLegible(medicion.unidad)}
            </span>
          )}
          {ic && etm !== undefined && <span className={css.separador} aria-hidden="true">·</span>}
          {etm !== undefined && (
            <span className={css.incertidumbre} data-dato="etm" title={t('med.etm.largo')}>
              {t('med.etm')} ±{num(etm, decimales)} {unidadLegible(medicion.unidad)}
            </span>
          )}
        </span>
      )}

      {mostrarMetodo && medicion && (
        <span className={css.meta}>
          <span data-dato="metodo">{medicion.metodo.nombre}</span>
          {medicion.metodo.sitio && (
            <>
              <span className={css.separador} aria-hidden="true">·</span>
              <span data-dato="sitio">{medicion.metodo.sitio}</span>
            </>
          )}
          {nombreInstrumento && (
            <>
              <span className={css.separador} aria-hidden="true">·</span>
              <span data-dato="instrumento">{nombreInstrumento}</span>
            </>
          )}
          {hoy && (
            <>
              <span className={css.separador} aria-hidden="true">·</span>
              <span className={caducado ? css.caducado : undefined} data-dato="antiguedad">
                {caducado && <Glifo estado="insuficiente" tamano={9} decorativo />}
                {antiguedad(medicion.fechaMedicion, hoy)}
              </span>
            </>
          )}
          {!hoy && (
            <>
              <span className={css.separador} aria-hidden="true">·</span>
              <span data-dato="fecha">{soloDia(medicion.fechaMedicion)}</span>
            </>
          )}
          {medicion.enmiendaDe && (
            <>
              <span className={css.separador} aria-hidden="true">·</span>
              <span data-dato="enmienda">{t('med.enmienda')}</span>
            </>
          )}
          {sinReferencia && medicion.valor !== null && (
            <>
              <span className={css.separador} aria-hidden="true">·</span>
              <span data-dato="sin-referencia">{t('sin rango de referencia declarado')}</span>
            </>
          )}
        </span>
      )}
    </span>
  );
}
