import type { ReactNode } from 'react';
import type { EstadoDato } from '../tipos';
import { t } from '../i18n';
import { antiguedad } from '../dominio/fechas';
import { navegar } from '../hooks/useRuta';
import { Glifo } from './Glifo';
import css from './RegionDato.module.css';

/**
 * RF-KRN-011 · RegionDato.
 *
 * Recibe uno de los DIEZ estados del dato y renderiza su patron. No hay
 * estado por defecto implicito: si el modulo no decide, este componente
 * obliga a decidir. Nunca `if (!data) return null`.
 *
 * Reglas de comportamiento (§3 del preambulo):
 *  - `vacio`        invita a la primera medicion. No se disculpa.
 *  - `primera_vez`  explica que se mide y para que ANTES de pedir el dato.
 *  - `cargando`     esqueleto por region; el dato clinico se pinta antes que
 *                   la decoracion; nunca un spinner bloqueante.
 *  - `parcial`      muestra lo que hay y NOMBRA lo que falta.
 *  - `error`        dice que paso y como se arregla. Sin disculpas.
 *  - `sin_permiso`  DECLARA el bloqueo en lugar de esconder la seccion.
 *  - `caducado`     la antiguedad es parte del dato.
 *  - `baja_confianza` valor visible pero marcado, fuera de la serie.
 *  - `no_medido`    tramado. Nunca en blanco, nunca en cero.
 *  - `sin_conexion` cola local; conserva la hora original de la medicion.
 */
export interface PropsRegionDato {
  estado: EstadoDato;
  titulo?: string;
  children?: ReactNode;

  /** `parcial`: nombres concretos de lo que falta. */
  faltan?: string[];
  /** `error` / `sin_permiso`: que pasa y por que. */
  motivo?: string;
  /** `error`: como se arregla. */
  remedio?: string;
  onReintentar?(): void;

  /** `sin_permiso`: ruta para solicitar acceso al titular. */
  rutaSolicitud?: string;
  /** `sin_permiso`: `true` si el bloqueo es estructural y no concedible. */
  bloqueoEstructural?: boolean;

  /** `primera_vez`: que se va a medir y para que sirve. */
  queSeMide?: string;
  paraQue?: string[];

  /** `vacio` / `primera_vez`: accion que abre el registro. */
  accion?: { texto: string; ruta?: string; onClick?(): void };

  /** `cargando`: numero de barras del esqueleto. */
  filas?: number;

  /** `caducado`: fecha del ultimo dato y fecha de referencia. */
  fechaDato?: string;
  hoy?: string;

  /** `sin_conexion`: elementos pendientes en la cola. */
  enCola?: number;

  className?: string;
}

function Accion({ accion }: { accion: NonNullable<PropsRegionDato['accion']> }) {
  if (accion.ruta) {
    return (
      <a
        className={css.boton}
        href={accion.ruta}
        onClick={(e) => {
          e.preventDefault();
          navegar(accion.ruta as string);
        }}
      >
        {accion.texto}
      </a>
    );
  }
  return (
    <button type="button" className={css.boton} onClick={accion.onClick}>
      {accion.texto}
    </button>
  );
}

export function RegionDato(props: PropsRegionDato) {
  const { estado, titulo, children, className } = props;
  const clase = [css.raiz, className].filter(Boolean).join(' ');

  switch (estado) {
    /* ---------------------------------------------------------------- */
    case 'vacio':
      return (
        <section className={clase} data-estado="vacio" data-componente="region-dato">
          <div className={`${css.panel} ${css.invitacion}`}>
            <p className={css.encabezadoEstado}>{t('estado.vacio')}</p>
            {titulo && <h3 className={css.titulo}>{titulo}</h3>}
            <p className={css.cuerpo}>{props.motivo ?? t('estado.vacio.desc')}</p>
            {props.accion && (
              <div className={css.acciones}>
                <Accion accion={props.accion} />
              </div>
            )}
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'primera_vez':
      return (
        <section className={clase} data-estado="primera_vez" data-componente="region-dato">
          <div className={`${css.panel} ${css.invitacion}`}>
            <p className={css.encabezadoEstado}>{t('estado.primera_vez')}</p>
            {titulo && <h3 className={css.titulo}>{titulo}</h3>}
            <p className={css.cuerpo}>{props.queSeMide ?? t('estado.primera_vez.desc')}</p>
            {props.paraQue && props.paraQue.length > 0 && (
              <>
                <p className={css.encabezadoEstado}>{t('para qué sirve')}</p>
                <ul className={css.lista}>
                  {props.paraQue.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </>
            )}
            {props.accion && (
              <div className={css.acciones}>
                <Accion accion={props.accion} />
              </div>
            )}
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'cargando': {
      const n = props.filas ?? 3;
      return (
        <section
          className={clase}
          data-estado="cargando"
          data-componente="region-dato"
          aria-busy="true"
        >
          <div className={css.panel}>
            {titulo && <h3 className={css.titulo}>{titulo}</h3>}
            <div className={css.esqueleto} aria-hidden="true">
              {/* La primera barra representa el dato clinico: se pinta ya,
                  sin animacion, para que se lea antes que la decoracion. */}
              <div className={css.barraEsqueleto} data-clinico="true" style={{ width: '46%', height: 20 }} />
              {Array.from({ length: n }, (_, i) => (
                <div
                  key={i}
                  className={css.barraEsqueleto}
                  style={{ width: `${88 - i * 11}%` }}
                />
              ))}
            </div>
            <p className="solo-lector">{t('estado.cargando')}</p>
          </div>
        </section>
      );
    }

    /* ---------------------------------------------------------------- */
    case 'parcial':
      return (
        <section className={clase} data-estado="parcial" data-componente="region-dato">
          <div className={css.conAviso}>
            <div className={css.aviso} data-tono="atencion" role="note">
              <Glifo estado="insuficiente" tamano={13} decorativo />
              <span className={css.avisoTexto}>
                <span className={css.avisoTitulo}>{t('estado.parcial')}</span>
                <span>
                  {props.faltan && props.faltan.length > 0
                    ? t('falta: {lista}. El hueco no se rellena con un promedio.', {
                        lista: props.faltan.join(', '),
                      })
                    : t('estado.parcial.desc')}
                </span>
              </span>
            </div>
            <div className={css.contenido}>{children}</div>
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'error':
      return (
        <section className={clase} data-estado="error" data-componente="region-dato" role="alert">
          <div className={css.panel}>
            <p className={css.encabezadoEstado}>{t('estado.error')}</p>
            {titulo && <h3 className={css.titulo}>{titulo}</h3>}
            {/* Dice que paso y como se arregla. No pide disculpas. */}
            <p className={css.cuerpo}>{props.motivo ?? t('estado.error.desc')}</p>
            {props.remedio && <p className={css.cuerpo}>{props.remedio}</p>}
            {props.onReintentar && (
              <div className={css.acciones}>
                <button type="button" className={css.boton} onClick={props.onReintentar}>
                  {t('accion.reintentar')}
                </button>
              </div>
            )}
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'sin_permiso':
      return (
        <section className={clase} data-estado="sin_permiso" data-componente="region-dato">
          <div className={css.bloqueado}>
            <p className={css.encabezadoEstado}>
              <Glifo dominio="P" tamano={11} decorativo /> {t('estado.sin_permiso')}
            </p>
            {titulo && <h3 className={css.titulo}>{titulo}</h3>}
            <p className={css.cuerpo}>{props.motivo ?? t('estado.sin_permiso.desc')}</p>
            {props.bloqueoEstructural && (
              <div className={css.aviso} data-tono="bloqueo">
                <Glifo dominio="P" tamano={13} decorativo />
                <span className={css.avisoTexto}>
                  <span className={css.avisoTitulo}>{t('bloqueo estructural')}</span>
                  <span>{t('psi.bloqueo.estructural')}</span>
                </span>
              </div>
            )}
            {props.rutaSolicitud && (
              <div className={css.acciones}>
                <a
                  className={css.botonSecundario}
                  href={props.rutaSolicitud}
                  onClick={(e) => {
                    e.preventDefault();
                    navegar(props.rutaSolicitud as string);
                  }}
                >
                  {t('accion.solicitar.acceso')}
                </a>
              </div>
            )}
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'caducado':
      return (
        <section className={clase} data-estado="caducado" data-componente="region-dato">
          <div className={css.conAviso}>
            <div className={css.aviso} data-tono="atencion" role="note">
              <Glifo estado="insuficiente" tamano={13} decorativo />
              <span className={css.avisoTexto}>
                <span className={css.avisoTitulo}>{t('estado.caducado')}</span>
                <span>
                  {props.fechaDato && props.hoy
                    ? t('última medición {cuando}. La antigüedad forma parte del dato.', {
                        cuando: antiguedad(props.fechaDato, props.hoy),
                      })
                    : t('estado.caducado.desc')}
                </span>
              </span>
            </div>
            <div className={css.contenido}>{children}</div>
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'baja_confianza':
      return (
        <section className={clase} data-estado="baja_confianza" data-componente="region-dato">
          <div className={css.conAviso}>
            <div className={css.aviso} data-tono="atencion" role="note">
              <Glifo estado="insuficiente" tamano={13} decorativo />
              <span className={css.avisoTexto}>
                <span className={css.avisoTitulo}>{t('estado.baja_confianza')}</span>
                <span>{props.motivo ?? t('estado.baja_confianza.desc')}</span>
              </span>
            </div>
            <div className={css.contenido}>{children}</div>
          </div>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'no_medido':
      return (
        <section className={clase} data-estado="no_medido" data-componente="region-dato">
          <p className={css.noMedido}>
            <Glifo estado="no_medido" tamano={13} />
            {props.motivo ?? t('estado.no_medido.desc')}
          </p>
        </section>
      );

    /* ---------------------------------------------------------------- */
    case 'sin_conexion':
      return (
        <section className={clase} data-estado="sin_conexion" data-componente="region-dato">
          <div className={css.conAviso}>
            <div className={css.aviso} data-tono="neutro" role="status">
              <Glifo estado="insuficiente" tamano={13} decorativo />
              <span className={css.avisoTexto}>
                <span className={css.avisoTitulo}>{t('estado.sin_conexion')}</span>
                <span>
                  {props.enCola !== undefined
                    ? t(
                        '{n} registro(s) en cola local. Se envían al recuperar red conservando su hora original.',
                        { n: props.enCola },
                      )
                    : t('estado.sin_conexion.desc')}
                </span>
              </span>
            </div>
            <div className={css.contenido}>{children}</div>
          </div>
        </section>
      );

    default: {
      const nunca: never = estado;
      throw new Error(`Estado del dato no contemplado: ${String(nunca)}`);
    }
  }
}
