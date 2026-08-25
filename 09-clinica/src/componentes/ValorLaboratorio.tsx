import {
  DeltaSeguro,
  Detalle,
  Glifo,
  ListaDatos,
  ValorMedido,
  clasificar,
  instrumentoPorId,
  notaDe,
  rangoDe,
  soloDia,
  t,
  unidadLegible,
  type EstadoSemantico,
  type Medicion,
  type RangoReferencia,
} from '@ah/kernel';
import css from './Clinica.module.css';

/**
 * RF-CLI-004 · Patron de valor de laboratorio.
 *
 * Componente reutilizable que reune, en una sola linea legible: valor,
 * unidades, rango de referencia CON SU FUENTE, delta respecto al previo,
 * estado con glifo y trazabilidad completa a un clic.
 *
 * RF-CLI-005 · `esperable` es una categoria propia: fuera de rango pero
 * clinicamente esperable en este deporte. Se distingue visualmente de riesgo.
 */
export interface PropsValorLaboratorio {
  actual: Medicion | null;
  previa: Medicion | null;
  sexo?: 'femenino' | 'masculino';
  /** Marca el patron como esperable en este deporte, con su justificacion. */
  esperable?: { motivo: string };
  laboratorio?: string;
  onVerHistorial?(medicionId: string): void;
}

export function ValorLaboratorio({
  actual,
  previa,
  sexo,
  esperable,
  laboratorio = 'Laboratorio clínico central',
  onVerHistorial,
}: PropsValorLaboratorio) {
  if (actual === null) {
    return (
      <div className={css.laboratorio} data-componente="valor-laboratorio">
        <span className={css.nombreLab}>
          <span className={css.variableLab}>{t('estado.no_medido')}</span>
        </span>
        <ValorMedido medicion={null} mostrarMetodo={false} mostrarIncertidumbre={false} />
        <span />
        <span />
      </div>
    );
  }

  const general = rangoDe(actual.variable, { sexo });
  const deportiva = rangoDe(actual.variable, { sexo, preferirDeportiva: true });
  const rangoAplicado: RangoReferencia | undefined = deportiva ?? general;

  const estado: EstadoSemantico = esperable
    ? 'esperable'
    : clasificar(actual.valor, rangoAplicado, { confianza: actual.confianza });

  const instrumento = actual.instrumentoId ? instrumentoPorId(actual.instrumentoId) : undefined;

  return (
    <div
      className={css.laboratorio}
      data-componente="valor-laboratorio"
      data-variable={actual.variable}
      data-estado={estado}
    >
      <span className={css.nombreLab}>
        <span className={css.variableLab}>
          <Glifo estado={estado} tamano={10} /> {t(`lab.${actual.variable}`)}
        </span>
        <span className={css.fuenteLab}>
          {laboratorio} · {soloDia(actual.fechaMedicion)}
        </span>
      </span>

      <ValorMedido
        medicion={actual}
        rango={rangoAplicado}
        estado={estado}
        tamano="md"
        mostrarMetodo={false}
        nombreInstrumento={instrumento?.nombre}
      />

      <span className={css.rangoLab} data-dato="rango">
        {rangoAplicado ? (
          <>
            {t('rango de referencia')} {rangoAplicado.min}–{rangoAplicado.max}{' '}
            {unidadLegible(actual.unidad)}{' '}
            {rangoAplicado.especificoDeporte && (
              <span className={css.marcaDeportiva}>
                <Glifo dominio="R" tamano={8} decorativo /> {t('población deportiva')}
              </span>
            )}
            <span className={css.fuenteLab} data-dato="fuente-rango">
              {t('fuente')}: {rangoAplicado.fuente}
            </span>
          </>
        ) : (
          /* Ningún valor de laboratorio sin fuente de su rango (anti-requisito) */
          <span className={css.fuenteLab} data-dato="sin-rango">
            <Glifo estado="insuficiente" tamano={9} decorativo />{' '}
            {t('sin rango de referencia declarado: el valor no se clasifica')}
          </span>
        )}
      </span>

      <span>
        <DeltaSeguro antes={previa} despues={actual} mostrarNota={false} />
      </span>

      {esperable && (
        <p className={css.fuenteLab} style={{ gridColumn: '1 / -1' }} data-dato="esperable">
          <Glifo estado="esperable" tamano={10} />{' '}
          {t('fuera de rango, clínicamente esperable en este deporte')}: {esperable.motivo}
        </p>
      )}

      {notaDe(actual.variable) && (
        <p className={css.fuenteLab} style={{ gridColumn: '1 / -1' }}>
          {notaDe(actual.variable)}
        </p>
      )}

      <div style={{ gridColumn: '1 / -1' }}>
        <Detalle resumen={t('trazabilidad completa de este valor')}>
          <ListaDatos
            items={[
              { termino: t('laboratorio'), valor: laboratorio },
              { termino: t('med.instrumento'), valor: instrumento?.nombre ?? t('estado.no_medido') },
              { termino: t('med.metodo'), valor: `${actual.metodo.nombre}${actual.metodo.version ? ` · ${actual.metodo.version}` : ''}` },
              { termino: t('autor'), valor: actual.autorId },
              { termino: t('fecha de medición'), valor: soloDia(actual.fechaMedicion) },
              { termino: t('fecha de registro'), valor: soloDia(actual.fechaRegistro) },
              { termino: t('versión de esquema'), valor: actual.versionEsquema },
              {
                termino: t('med.enmienda'),
                valor: actual.enmiendaDe
                  ? t('este valor enmienda a {id}: {motivo}', { id: actual.enmiendaDe, motivo: actual.notas ?? '' })
                  : t('sin enmiendas'),
              },
            ]}
          />
          {onVerHistorial && (
            <button
              type="button"
              onClick={() => onVerHistorial(actual.id)}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                color: 'var(--acento-texto)',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: 'var(--texto-2xs)',
              }}
            >
              {t('ver el historial de enmiendas de este valor')}
            </button>
          )}
        </Detalle>
      </div>
    </div>
  );
}
