import type { CSSProperties } from 'react';
import type { Dominio, EstadoSemantico } from '../tipos';
import { DESCRIPTOR_DOMINIO, DESCRIPTOR_SEMANTICO, type FormaGlifo } from '../dominio/semantica';
import { t } from '../i18n';
import css from './Glifo.module.css';

/**
 * RF-KRN-002 · Glifo.
 * SVG dibujado, no fuente de iconos: sobrevive a la falta de red, escala sin
 * artefactos y lleva `aria-label` textual. El color NUNCA es el unico canal:
 * cada dominio y cada estado tiene forma propia.
 */

export interface PropsGlifoDominio {
  dominio: Dominio;
  estado?: never;
  tamano?: number;
  etiqueta?: string;
  decorativo?: boolean;
  className?: string;
}
export interface PropsGlifoEstado {
  estado: EstadoSemantico;
  dominio?: never;
  tamano?: number;
  etiqueta?: string;
  decorativo?: boolean;
  className?: string;
}
export type PropsGlifo = PropsGlifoDominio | PropsGlifoEstado;

/** Identificador unico y estable del patron de trama dentro del documento. */
export const ID_TRAMA_GLIFO = 'ah-trama-glifo';

function Forma({ forma, r }: { forma: FormaGlifo; r: number }) {
  const c = r;
  switch (forma) {
    case 'circulo':
      return <circle className={css.forma} cx={c} cy={c} r={r * 0.62} />;
    case 'cuadrado': {
      const l = r * 1.16;
      return <rect className={css.forma} x={c - l / 2} y={c - l / 2} width={l} height={l} rx={1} />;
    }
    case 'rombo': {
      const d = r * 0.76;
      return (
        <polygon className={css.forma} points={`${c},${c - d} ${c + d},${c} ${c},${c + d} ${c - d},${c}`} />
      );
    }
    case 'triangulo': {
      const d = r * 0.82;
      return (
        <polygon
          className={css.forma}
          points={`${c},${c - d} ${c + d * 0.92},${c + d * 0.72} ${c - d * 0.92},${c + d * 0.72}`}
        />
      );
    }
    case 'anillo':
      return <circle className={css.anillo} cx={c} cy={c} r={r * 0.56} />;
    case 'barra':
      return <rect className={css.forma} x={c - r * 0.72} y={c - r * 0.3} width={r * 1.44} height={r * 0.6} rx={1} />;
    case 'trama':
    default: {
      const l = r * 1.24;
      return (
        <rect
          className={css.trama}
          x={c - l / 2}
          y={c - l / 2}
          width={l}
          height={l}
          rx={1}
          style={{ '--relleno-trama': `url(#${ID_TRAMA_GLIFO})` } as CSSProperties}
        />
      );
    }
  }
}

export function Glifo(props: PropsGlifo) {
  const { tamano = 12, etiqueta, decorativo = false, className } = props;
  const descriptor =
    props.dominio !== undefined
      ? DESCRIPTOR_DOMINIO[props.dominio]
      : DESCRIPTOR_SEMANTICO[props.estado];

  const texto = etiqueta ?? t(descriptor.nombre);
  const r = tamano / 2;
  const esInsuficiente = 'ondulado' in descriptor && descriptor.ondulado === true;

  return (
    <svg
      className={[css.glifo, className].filter(Boolean).join(' ')}
      width={tamano}
      height={esInsuficiente ? tamano + 3 : tamano}
      viewBox={`0 0 ${tamano} ${esInsuficiente ? tamano + 3 : tamano}`}
      role={decorativo ? 'presentation' : 'img'}
      aria-label={decorativo ? undefined : texto}
      aria-hidden={decorativo ? true : undefined}
      focusable="false"
      style={{ color: `var(${descriptor.variableColor})` }}
    >
      {!decorativo && <title>{texto}</title>}
      <Forma forma={descriptor.forma} r={r} />
      {esInsuficiente && (
        /* Canal redundante del estado `insuficiente`: subrayado ondulado */
        <path
          className={css.ondulado}
          d={`M0,${tamano + 1.6} q${tamano / 4},-2.2 ${tamano / 2},0 t${tamano / 2},0`}
        />
      )}
    </svg>
  );
}

/**
 * Definiciones SVG compartidas (patrones de trama). Se monta UNA vez en la
 * shell; los glifos y las marcas de grafico la referencian por id.
 */
export function DefinicionesGlifo() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <pattern id={ID_TRAMA_GLIFO} patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="var(--dato-trama)" strokeWidth="1.4" />
        </pattern>
        <pattern id="ah-trama-no-medido" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="transparent" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--dato-trama)" strokeWidth="1.6" />
        </pattern>
        <pattern id="ah-trama-sin-permiso" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
          <rect width="8" height="8" fill="transparent" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="var(--linea-fuerte)" strokeWidth="2.4" />
        </pattern>
        <pattern id="ah-trama-bloqueo-estructural" patternUnits="userSpaceOnUse" width="7" height="7">
          <rect width="7" height="7" fill="transparent" />
          <line x1="0" y1="0" x2="7" y2="7" stroke="var(--linea-fuerte)" strokeWidth="1.5" />
          <line x1="7" y1="0" x2="0" y2="7" stroke="var(--linea-fuerte)" strokeWidth="1.5" />
        </pattern>
        <pattern id="ah-trama-prescrito" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
          <rect width="5" height="5" fill="transparent" />
          <line x1="0" y1="0" x2="0" y2="5" stroke="var(--prescrito)" strokeWidth="1.8" />
        </pattern>
      </defs>
    </svg>
  );
}
