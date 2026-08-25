import { useState } from 'react';
import {
  Boton,
  CampoTexto,
  Glifo,
  fechaLegible,
  horaLegible,
  registrarAuditoria,
  t,
  useSalvaguarda,
} from '@ah/kernel';
import type { ViaRiesgo } from '../tipos';
import css from './Psicologia.module.css';

/**
 * RF-PSI-002 · Via de riesgo.
 *
 * Pantalla DEDICADA. Se muestra ANTES que cualquier resultado numerico y NO
 * contiene ni una metrica ni un grafico. Lo unico que hay aqui es a quien
 * llamar y quien ya lo sabe.
 *
 * RF-PSI-003 · El asistente de IA NO gestiona esta situacion. La via ya esta
 * escalada a una profesional identificada y ese escalado consta en el
 * registro. Nada de esta pantalla se resuelve automaticamente.
 */
export function ViaDeRiesgo({
  via,
  sujetoId,
  actorId,
  hoy,
  onResolver,
}: {
  via: ViaRiesgo;
  sujetoId: string;
  actorId: string;
  hoy: string;
  onResolver(nota: string): void;
}) {
  const lineaPais = useSalvaguarda((s) => s.via);
  const [nota, setNota] = useState('');

  return (
    <section className={css.viaRiesgo} data-componente="via-riesgo" aria-labelledby="via-titulo">
      <h1 className={css.tituloVia} id="via-titulo">
        {t('Hay algo que conviene atender antes de seguir')}
      </h1>

      <p className={css.parrafoVia}>
        {t(
          'En el último cribado apareció una respuesta que requiere hablar con una persona. No es un dato que se archive: ya se avisó a la profesional responsable, y aquí está su contacto y el de la línea de ayuda.',
        )}
      </p>

      {/* Contacto humano identificado */}
      <div className={css.contacto} data-componente="profesional-responsable">
        <span className={css.detalleContacto}>{t('profesional responsable, ya avisada')}</span>
        <span className={css.nombreContacto}>{via.escaladoA.nombre}</span>
        <span className={css.telefono}>{via.escaladoA.telefono}</span>
        <span className={css.detalleContacto}>
          {via.escaladoA.rol} · {via.escaladoA.colegiado}
        </span>
        <span className={css.detalleContacto}>{via.escaladoA.disponibilidad}</span>
      </div>

      {/* Linea local, configurable por pais */}
      <div className={css.contacto} data-componente="linea-local">
        <span className={css.detalleContacto}>{t('línea de ayuda de {pais}', { pais: lineaPais.pais })}</span>
        <span className={css.nombreContacto}>{lineaPais.titulo}</span>
        <span className={css.telefono}>{lineaPais.telefono}</span>
        <span className={css.detalleContacto}>
          {lineaPais.entidad} · {lineaPais.horario}
        </span>
      </div>

      {/* Contacto de confianza registrado por la propia titular */}
      {via.contactoConfianza && (
        <div className={css.contacto} data-componente="contacto-confianza">
          <span className={css.detalleContacto}>
            {t('contacto de confianza que registraste el {f}', {
              f: fechaLegible(via.contactoConfianza.fecha),
            })}
          </span>
          <span className={css.nombreContacto}>
            {via.contactoConfianza.nombre} · {via.contactoConfianza.relacion}
          </span>
          <span className={css.telefono}>{via.contactoConfianza.telefono}</span>
        </div>
      )}

      <p className={css.constancia} data-componente="constancia-escalado">
        {t(
          'Constancia del escalado: detectado el {detectado} en el {instrumento} ({item}). Escalado a {profesional} el {escalado} a las {hora}. El asistente automático de esta plataforma no interviene en esta situación: no la gestiona, no la interpreta y no la cierra.',
          {
            detectado: fechaLegible(via.detectadoEn),
            instrumento: via.instrumentoId,
            item: via.itemCentinela,
            profesional: via.escaladoA.nombre,
            escalado: fechaLegible(via.escaladoEn),
            hora: horaLegible(via.escaladoEn),
          },
        )}
      </p>

      <div className={css.accionesVia}>
        <Boton
          variante="primario"
          tamano="lg"
          onClick={() => {
            registrarAuditoria({
              titularId: sujetoId,
              actorId,
              actorRol: 'psicologo',
              tipo: 'escalado',
              dominio: 'P',
              detalle: t('contacto realizado desde la vía de riesgo'),
              fecha: hoy,
            });
            window.location.href = `tel:${via.escaladoA.telefono.replace(/\s/g, '')}`;
          }}
        >
          <Glifo dominio="P" tamano={12} decorativo /> {t('Llamar a {n}', { n: via.escaladoA.nombre })}
        </Boton>
      </div>

      {/*
        La via se cierra por una PERSONA, con su nombre y su nota. No hay
        ningun camino automatico que la resuelva ni que devuelva al usuario a
        los resultados numericos sin pasar por aqui.
      */}
      <div className={css.contacto}>
        <span className={css.detalleContacto}>
          {t('cierre de la vía · solo la profesional responsable puede registrarlo')}
        </span>
        <CampoTexto
          etiqueta={t('Qué se hizo y cuándo')}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          pista={t('queda en el registro de auditoría del titular')}
        />
        <Boton
          variante="secundario"
          onClick={() => onResolver(nota)}
          disabled={nota.trim().length < 10}
        >
          {t('Registrar el cierre de la vía')}
        </Boton>
      </div>
    </section>
  );
}
