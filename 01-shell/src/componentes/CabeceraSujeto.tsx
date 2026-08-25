import { useState } from 'react';
import {
  antiguedad,
  ChipEvidencia,
  DOMINIOS,
  Glifo,
  Pastilla,
  UMBRAL_CADUCIDAD,
  diasEntre,
  estaCaducado,
  navegar,
  soloDia,
  t,
  useCursorTemporal,
  useSujeto,
  type Dominio,
  type Medicion,
} from '@ah/kernel';
import css from './CabeceraSujeto.module.css';

/**
 * RF-SHL-003 / RF-SHL-004 · Cabecera de sujeto.
 *
 * Siempre visible en contexto de atleta. Muestra identidad, deporte, edad,
 * categoria, disponibilidad, alertas activas y —esto es lo que la hace util—
 * la ANTIGUEDAD de la ultima medicion de cada dominio, con su glifo y en
 * estado `caducado` cuando supera el umbral configurado para ese dominio.
 */

export interface FrescuraDominio {
  dominio: Dominio;
  ultima: Medicion | null;
}

const edad = (nacimiento: string, hoy: string): number =>
  Math.floor(diasEntre(nacimiento, hoy) / 365.25);

export function CabeceraSujeto({ frescura }: { frescura: FrescuraDominio[] }) {
  const sujeto = useSujeto((s) => s.sujeto);
  const sujetos = useSujeto((s) => s.sujetos);
  const seleccionar = useSujeto((s) => s.seleccionar);
  const hoy = useCursorTemporal((s) => s.hoy);
  const fecha = useCursorTemporal((s) => s.fecha);
  const [porque, setPorque] = useState(false);

  if (!sujeto) {
    return (
      <div className={css.raiz}>
        <label className={css.identidad}>
          <span className={css.detalle}>{t('sujeto')}</span>
          <select
            className={css.selector}
            value=""
            onChange={(e) => seleccionar(e.target.value || null)}
            aria-label={t('Seleccionar atleta')}
          >
            <option value="">{t('sin atleta en contexto')}</option>
            {sujetos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }

  const iniciales = sujeto.nombre
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('');

  return (
    <div className={css.raiz} data-componente="cabecera-sujeto">
      <div className={css.identidad}>
        <span className={css.inicial} aria-hidden="true">
          {iniciales}
        </span>
        <div className={css.textos}>
          <select
            className={css.nombre}
            style={{ border: 0, background: 'transparent', padding: 0 }}
            value={sujeto.id}
            onChange={(e) => seleccionar(e.target.value)}
            aria-label={t('Atleta en contexto')}
          >
            {sujetos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
          <span className={css.detalle}>
            <span>{sujeto.deporte}</span>
            {sujeto.posicion && (
              <>
                <span className={css.sep} aria-hidden="true">·</span>
                <span>{sujeto.posicion}</span>
              </>
            )}
            <span className={css.sep} aria-hidden="true">·</span>
            <span>{t('{n} años', { n: edad(sujeto.fechaNacimiento, hoy) })}</span>
            <span className={css.sep} aria-hidden="true">·</span>
            <span>{sujeto.categoria}</span>
            {sujeto.representanteLegalId && (
              <>
                <span className={css.sep} aria-hidden="true">·</span>
                <span>{t('titularidad ejercida por representante legal')}</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* RF-SHL-004 · antigüedad por dominio, con glifo y estado caducado */}
      <div className={css.frescura} role="group" aria-label={t('Antigüedad del dato por dominio')}>
        {DOMINIOS.map((d) => {
          const f = frescura.find((x) => x.dominio === d);
          const ultima = f?.ultima ?? null;
          const caducado =
            ultima !== null && estaCaducado(ultima.fechaMedicion, fecha, UMBRAL_CADUCIDAD[d]);
          return (
            <a
              key={d}
              className={css.dominioFrescura}
              href={`/firma?dominio=${d}`}
              data-caducado={caducado ? 'true' : undefined}
              data-sin-dato={ultima === null ? 'true' : undefined}
              data-dominio={d}
              onClick={(e) => {
                e.preventDefault();
                navegar(`/firma?dominio=${d}`);
              }}
              title={
                ultima
                  ? t('{dominio}: última medición el {f}', {
                      dominio: t(`dominio.${d}`),
                      f: soloDia(ultima.fechaMedicion),
                    })
                  : t('{dominio}: sin medición en la ventana', { dominio: t(`dominio.${d}`) })
              }
            >
              <Glifo dominio={d} tamano={10} decorativo />
              <span className={css.claveDominio}>{d}</span>
              {ultima ? (
                <span>{antiguedad(ultima.fechaMedicion, fecha)}</span>
              ) : (
                <span>{t('estado.no_medido')}</span>
              )}
              {caducado && <Glifo estado="insuficiente" tamano={9} decorativo />}
            </a>
          );
        })}
      </div>

      {/* RF-TRI-005 · el porqué de la disponibilidad, a un clic */}
      <button
        type="button"
        className={css.disponibilidad}
        data-estado={sujeto.disponibilidad}
        aria-expanded={porque}
        onClick={() => setPorque((v) => !v)}
      >
        <Glifo
          estado={
            sujeto.disponibilidad === 'disponible'
              ? 'normal'
              : sujeto.disponibilidad === 'limitada'
                ? 'atencion'
                : sujeto.disponibilidad === 'no_disponible'
                  ? 'riesgo'
                  : 'no_medido'
          }
          tamano={9}
          decorativo
        />
        {t(`disponibilidad.${sujeto.disponibilidad}`)}
        <span aria-hidden="true">{porque ? '▴' : '▾'}</span>
      </button>

      {sujeto.alertas.length > 0 && (
        <div className={css.alertas}>
          {sujeto.alertas.map((a) => (
            <Pastilla key={a.id} estado={a.estado} titulo={t('desde {f}', { f: a.desde })}>
              {a.texto}
            </Pastilla>
          ))}
        </div>
      )}

      {porque && (
        <div className={css.porque}>
          <p className={css.detalle}>{t('señales que determinan la disponibilidad')}</p>
          {sujeto.senalesDisponibilidad.map((s) => (
            <span key={s.etiqueta} className={css.senal}>
              <Glifo estado={s.estado} tamano={10} />
              {s.etiqueta}
              <ChipEvidencia chip={s.chip} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
