import { useState } from 'react';
import {
  Banda,
  Boton,
  ChipEvidencia,
  Glifo,
  t,
  useConexion,
  useSalvaguarda,
} from '@ah/kernel';

/**
 * RF-SHL-008 · Banda de aviso de producto de apoyo a la decisión.
 * Se puede plegar a una linea minima, pero NO se puede descartar: la
 * naturaleza del producto no es una notificacion, es una condicion.
 *
 * RF-SHL-010 · Marca global de salvaguarda, visible en todos los roles,
 * incluida la vista del atleta.
 *
 * RF-SHL-009 · Indicador de conexion y de cola pendiente, con recuento.
 */

export function BandaAviso() {
  const [ampliada, setAmpliada] = useState(false);
  return (
    <Banda
      tono="aviso"
      acciones={
        <Boton
          variante="sutil"
          tamano="sm"
          aria-expanded={ampliada}
          onClick={() => setAmpliada((v) => !v)}
        >
          {ampliada ? t('plegar') : t('qué significa')}
        </Boton>
      }
    >
      <strong>{t('app.aviso')}</strong>
      {ampliada && <> {t('app.aviso.detalle')}</>}
    </Banda>
  );
}

export function BandaSintetica() {
  const [ampliada, setAmpliada] = useState(false);
  return (
    <Banda
      tono="sintetico"
      acciones={
        <Boton variante="sutil" tamano="sm" aria-expanded={ampliada} onClick={() => setAmpliada((v) => !v)}>
          {ampliada ? t('plegar') : t('de dónde salen')}
        </Boton>
      }
    >
      <Glifo estado="insuficiente" tamano={10} decorativo /> <strong>{t('app.datos.demo')}</strong>
      {ampliada && <> {t('app.datos.demo.detalle')}</>}
    </Banda>
  );
}

export function BandaSalvaguarda() {
  const activa = useSalvaguarda((s) => s.activa);
  const motivo = useSalvaguarda((s) => s.motivo);
  const via = useSalvaguarda((s) => s.via);
  if (!activa) return null;
  return (
    <Banda
      tono="salvaguarda"
      rol="status"
      acciones={
        <ChipEvidencia
          chip={{ etiqueta: t('salv.derivacion'), ruta: '/comp?panel=salvaguarda', dominio: 'C' }}
        />
      }
    >
      <Glifo dominio="P" tamano={10} decorativo /> <strong>{t('salv.activa')}</strong>{' '}
      {motivo ?? ''} {t('salv.detalle')}{' '}
      <strong>
        {via.titulo} · {via.telefono}
      </strong>{' '}
      ({via.entidad}, {via.horario})
    </Banda>
  );
}

export function IndicadorConexion() {
  const enLinea = useConexion((s) => s.enLinea);
  const cola = useConexion((s) => s.cola);
  if (enLinea && cola.length === 0) return null;
  return (
    <Banda tono="neutro" rol="status">
      <Glifo estado={enLinea ? 'normal' : 'insuficiente'} tamano={10} decorativo />{' '}
      {enLinea ? t('conexión restablecida') : t('estado.sin_conexion')}
      {cola.length > 0 && (
        <>
          {' · '}
          <strong>
            {t('{n} registro(s) en cola local', { n: cola.length })}
          </strong>{' '}
          {t('se enviarán conservando su hora original de medición')}
        </>
      )}
    </Banda>
  );
}
