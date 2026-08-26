import {
  useEffect,
  useId,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import type { Dominio, EstadoSemantico } from '../../tipos';
import { t } from '../../i18n';
import { navegar } from '../../hooks/useRuta';
import { Glifo } from '../Glifo';
import css from './primitivos.module.css';

/* ============================= Tarjeta ============================= */

export interface PropsTarjeta {
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  acciones?: ReactNode;
  dominio?: Dominio;
  tono?: 'normal' | 'hundida' | 'plana';
  compacta?: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
  nivelTitulo?: 2 | 3 | 4;
}

export function Tarjeta({
  titulo,
  subtitulo,
  acciones,
  dominio,
  tono = 'normal',
  compacta = false,
  children,
  className,
  id,
  nivelTitulo = 3,
}: PropsTarjeta) {
  const H = `h${nivelTitulo}` as 'h2' | 'h3' | 'h4';
  return (
    <section
      className={[css.tarjeta, className].filter(Boolean).join(' ')}
      data-tono={tono}
      data-dominio={dominio}
      data-compacta={compacta ? 'true' : undefined}
      id={id}
    >
      {(titulo || acciones) && (
        <header className={css.tarjetaCabecera}>
          <div className={css.tarjetaTitulos}>
            {titulo && (
              <H className={css.tarjetaTitulo}>
                {dominio && <Glifo dominio={dominio} tamano={11} decorativo />}
                {titulo}
              </H>
            )}
            {subtitulo && <p className={css.tarjetaSubtitulo}>{subtitulo}</p>}
          </div>
          {acciones && <div className={css.tarjetaAcciones}>{acciones}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/* ============================= Boton ============================= */

export type VarianteBoton = 'primario' | 'acento' | 'secundario' | 'sutil' | 'peligro';

export interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
  tamano?: 'sm' | 'md' | 'lg';
  ancho?: boolean;
  icono?: ReactNode;
}

export function Boton({
  variante = 'secundario',
  tamano = 'md',
  ancho = false,
  icono,
  children,
  className,
  type = 'button',
  ...resto
}: PropsBoton) {
  return (
    <button
      {...resto}
      type={type}
      className={[css.boton, className].filter(Boolean).join(' ')}
      data-variante={variante}
      data-tamano={tamano}
      data-ancho={ancho ? 'true' : undefined}
    >
      {icono}
      {children}
    </button>
  );
}

export interface PropsEnlaceBoton extends AnchorHTMLAttributes<HTMLAnchorElement> {
  ruta: string;
  variante?: VarianteBoton;
  tamano?: 'sm' | 'md' | 'lg';
  ancho?: boolean;
  icono?: ReactNode;
}

export function EnlaceBoton({
  ruta,
  variante = 'secundario',
  tamano = 'md',
  ancho = false,
  icono,
  children,
  className,
  onClick,
  ...resto
}: PropsEnlaceBoton) {
  return (
    <a
      {...resto}
      href={ruta}
      className={[css.boton, className].filter(Boolean).join(' ')}
      data-variante={variante}
      data-tamano={tamano}
      data-ancho={ancho ? 'true' : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          e.preventDefault();
          navegar(ruta);
        }
      }}
    >
      {icono}
      {children}
    </a>
  );
}

/* ============================= Pastilla ============================= */

export function Pastilla({
  children,
  estado,
  dominio,
  glifo = true,
  titulo,
  className,
}: {
  children: ReactNode;
  estado?: EstadoSemantico;
  dominio?: Dominio;
  glifo?: boolean;
  titulo?: string;
  className?: string;
}) {
  return (
    <span
      className={[css.pastilla, className].filter(Boolean).join(' ')}
      data-sem={estado}
      data-dominio={dominio}
      title={titulo}
    >
      {glifo && estado && <Glifo estado={estado} tamano={9} decorativo />}
      {glifo && dominio && !estado && <Glifo dominio={dominio} tamano={9} decorativo />}
      {children}
    </span>
  );
}

/* ======================= Conmutador segmentado ======================= */

export interface OpcionSegmento<T extends string> {
  valor: T;
  etiqueta: ReactNode;
  titulo?: string;
}

export function Segmentado<T extends string>({
  opciones,
  valor,
  onCambio,
  etiquetaGrupo,
  className,
}: {
  opciones: readonly OpcionSegmento<T>[];
  valor: T;
  onCambio(v: T): void;
  etiquetaGrupo: string;
  className?: string;
}) {
  return (
    <div
      className={[css.segmentado, className].filter(Boolean).join(' ')}
      role="group"
      aria-label={etiquetaGrupo}
    >
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={o.valor === valor}
          title={o.titulo}
          onClick={() => onCambio(o.valor)}
        >
          {o.etiqueta}
        </button>
      ))}
    </div>
  );
}

/* ============================= Interruptor ============================= */

export function Interruptor({
  etiqueta,
  activo,
  onCambio,
  descripcion,
}: {
  etiqueta: ReactNode;
  activo: boolean;
  onCambio(v: boolean): void;
  descripcion?: string;
}) {
  const id = useId();
  return (
    <label className={css.interruptor} htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={activo}
        aria-describedby={descripcion ? `${id}-d` : undefined}
        onChange={(e) => onCambio(e.target.checked)}
      />
      <span className={css.interruptorCaja} aria-hidden="true" />
      <span>
        {etiqueta}
        {descripcion && (
          <span className={css.campoPista} id={`${id}-d`}>
            {' '}
            {descripcion}
          </span>
        )}
      </span>
    </label>
  );
}

/* ============================= Campo ============================= */

export interface PropsCampoBase {
  etiqueta: string;
  /** Instrumento y version de escala junto al campo (RF-REG-003). */
  instrumento?: string;
  pista?: string;
  error?: string;
  sufijo?: string;
  requerido?: boolean;
  className?: string;
}

export function Campo({
  etiqueta,
  instrumento,
  pista,
  error,
  sufijo,
  requerido,
  className,
  ...resto
}: PropsCampoBase & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const idPista = `${id}-p`;
  const idError = `${id}-e`;
  const control = (
    <input
      {...resto}
      id={id}
      required={requerido}
      className={css.campoControl}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={[pista ? idPista : null, error ? idError : null].filter(Boolean).join(' ') || undefined}
    />
  );
  return (
    <div className={[css.campo, className].filter(Boolean).join(' ')}>
      <label className={css.campoEtiqueta} htmlFor={id}>
        {etiqueta}
        {instrumento && <span className={css.campoInstrumento}>{instrumento}</span>}
      </label>
      {sufijo ? (
        <span className={css.campoConSufijo}>
          {control}
          <span className={css.sufijo}>{sufijo}</span>
        </span>
      ) : (
        control
      )}
      {pista && (
        <span className={css.campoPista} id={idPista}>
          {pista}
        </span>
      )}
      {error && (
        <span className={css.campoError} id={idError} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export function CampoSelector({
  etiqueta,
  instrumento,
  pista,
  error,
  requerido,
  className,
  children,
  ...resto
}: PropsCampoBase & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  const idPista = `${id}-p`;
  return (
    <div className={[css.campo, className].filter(Boolean).join(' ')}>
      <label className={css.campoEtiqueta} htmlFor={id}>
        {etiqueta}
        {instrumento && <span className={css.campoInstrumento}>{instrumento}</span>}
      </label>
      <select
        {...resto}
        id={id}
        required={requerido}
        className={css.campoControl}
        aria-describedby={pista ? idPista : undefined}
        aria-invalid={error ? 'true' : undefined}
      >
        {children}
      </select>
      {pista && (
        <span className={css.campoPista} id={idPista}>
          {pista}
        </span>
      )}
      {error && (
        <span className={css.campoError} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export function CampoTexto({
  etiqueta,
  instrumento,
  pista,
  error,
  className,
  ...resto
}: PropsCampoBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const idPista = `${id}-p`;
  return (
    <div className={[css.campo, className].filter(Boolean).join(' ')}>
      <label className={css.campoEtiqueta} htmlFor={id}>
        {etiqueta}
        {instrumento && <span className={css.campoInstrumento}>{instrumento}</span>}
      </label>
      <textarea
        {...resto}
        id={id}
        className={css.campoControl}
        aria-describedby={pista ? idPista : undefined}
      />
      {pista && (
        <span className={css.campoPista} id={idPista}>
          {pista}
        </span>
      )}
      {error && (
        <span className={css.campoError} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/* ============================= Pestanas ============================= */

export interface PropsPestanas<T extends string> {
  pestanas: readonly { id: T; etiqueta: ReactNode; dominio?: Dominio }[];
  activa: T;
  onCambio(id: T): void;
  etiquetaGrupo: string;
  children: ReactNode;
}

export function Pestanas<T extends string>({
  pestanas,
  activa,
  onCambio,
  etiquetaGrupo,
  children,
}: PropsPestanas<T>) {
  const idBase = useId().replace(/:/g, '');
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const alTeclado = (e: React.KeyboardEvent) => {
    const i = pestanas.findIndex((p) => p.id === activa);
    let destino = -1;
    if (e.key === 'ArrowRight') destino = (i + 1) % pestanas.length;
    else if (e.key === 'ArrowLeft') destino = (i - 1 + pestanas.length) % pestanas.length;
    else if (e.key === 'Home') destino = 0;
    else if (e.key === 'End') destino = pestanas.length - 1;
    if (destino >= 0) {
      e.preventDefault();
      const p = pestanas[destino];
      if (p) {
        onCambio(p.id);
        refs.current[p.id]?.focus();
      }
    }
  };

  return (
    <>
      <div className={css.pestanas} role="tablist" aria-label={etiquetaGrupo} onKeyDown={alTeclado}>
        {pestanas.map((p) => (
          <button
            key={p.id}
            ref={(n) => {
              refs.current[p.id] = n;
            }}
            type="button"
            role="tab"
            id={`${idBase}-t-${p.id}`}
            aria-selected={p.id === activa}
            aria-controls={`${idBase}-p-${p.id}`}
            tabIndex={p.id === activa ? 0 : -1}
            className={css.pestana}
            onClick={() => onCambio(p.id)}
          >
            {p.dominio && <Glifo dominio={p.dominio} tamano={9} decorativo />}
            {p.etiqueta}
          </button>
        ))}
      </div>
      <div
        className={css.panelPestana}
        role="tabpanel"
        id={`${idBase}-p-${activa}`}
        aria-labelledby={`${idBase}-t-${activa}`}
        tabIndex={0}
      >
        {children}
      </div>
    </>
  );
}

/* ====================== Detalle: "a un clic" ====================== */

/**
 * Formula, supuestos y entradas de un derivado, a un clic (RF-CMP-006,
 * RF-REN-008). Incluye siempre el recuento de entradas faltantes.
 */
export function Detalle({
  resumen,
  children,
  abierto,
  className,
}: {
  resumen: ReactNode;
  children: ReactNode;
  abierto?: boolean;
  className?: string;
}) {
  return (
    <details className={[css.detalle, className].filter(Boolean).join(' ')} open={abierto}>
      <summary className={css.detalleResumen}>{resumen}</summary>
      <div className={css.detalleCuerpo}>{children}</div>
    </details>
  );
}

export function Formula({ children }: { children: ReactNode }) {
  return <pre className={css.formula}>{children}</pre>;
}

/* ====================== Lista de definiciones ====================== */

export function ListaDatos({ items }: { items: readonly { termino: ReactNode; valor: ReactNode }[] }) {
  return (
    <dl className={css.listaDatos}>
      {items.map((i, n) => (
        <div key={n} style={{ display: 'contents' }}>
          <dt>{i.termino}</dt>
          <dd>{i.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ============================= Tabla ============================= */

/**
 * Envoltorio con desplazamiento horizontal. Es enfocable: una region que se
 * desplaza y no se alcanza con el teclado deja fuera a quien no usa raton
 * (WCAG 2.1.1). El `<caption>` de la tabla la nombra.
 */
export function EnvoltorioTabla({
  children,
  className,
  etiqueta,
}: {
  children: ReactNode;
  className?: string;
  etiqueta?: string;
}) {
  return (
    <div
      className={[css.envoltorioTabla, className].filter(Boolean).join(' ')}
      tabIndex={0}
      role="group"
      aria-label={etiqueta ?? t('Tabla de datos, desplazable en horizontal')}
    >
      {children}
    </div>
  );
}

export function Tabla({ children, className }: { children: ReactNode; className?: string }) {
  return <table className={[css.tabla, className].filter(Boolean).join(' ')}>{children}</table>;
}

export const claseFilaSeleccionable = css.filaSeleccionable;

/* ============================= Banda ============================= */

export function Banda({
  tono = 'neutro',
  children,
  acciones,
  rol = 'note',
  className,
}: {
  tono?: 'neutro' | 'aviso' | 'salvaguarda' | 'sintetico';
  children: ReactNode;
  acciones?: ReactNode;
  rol?: 'note' | 'status' | 'alert';
  className?: string;
}) {
  return (
    <div
      className={[css.banda, className].filter(Boolean).join(' ')}
      data-tono={tono}
      role={rol}
      data-componente="banda"
    >
      <span className={css.bandaTexto}>{children}</span>
      {acciones && <span className={css.bandaAcciones}>{acciones}</span>}
    </div>
  );
}

/* ============================= Cajon ============================= */

export function Cajon({
  abierto,
  onCerrar,
  titulo,
  children,
  pie,
  etiqueta,
}: {
  abierto: boolean;
  onCerrar(): void;
  titulo: ReactNode;
  children: ReactNode;
  pie?: ReactNode;
  etiqueta: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const previo = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
      if (e.key !== 'Tab' || !ref.current) return;
      const focos = ref.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focos.length === 0) return;
      const primero = focos[0] as HTMLElement;
      const ultimo = focos[focos.length - 1] as HTMLElement;
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener('keydown', alTecla);
    return () => {
      document.removeEventListener('keydown', alTecla);
      previo?.focus?.();
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;
  return (
    <>
      <div className={css.velo} onClick={onCerrar} aria-hidden="true" />
      <div
        className={css.cajon}
        role="dialog"
        aria-modal="true"
        aria-label={etiqueta}
        tabIndex={-1}
        ref={ref}
      >
        <header className={css.cajonCabecera}>
          {titulo}
          <Boton variante="sutil" onClick={onCerrar} aria-label={t('Cerrar')}>
            ✕
          </Boton>
        </header>
        <div className={css.cajonCuerpo}>{children}</div>
        {pie && <div className={css.cajonPie}>{pie}</div>}
      </div>
    </>
  );
}

/* ============================= Dialogo ============================= */

export function Dialogo({
  abierto,
  onCerrar,
  titulo,
  children,
  acciones,
}: {
  abierto: boolean;
  onCerrar(): void;
  titulo: string;
  children: ReactNode;
  acciones?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    ref.current?.focus();
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    document.addEventListener('keydown', alTecla);
    return () => document.removeEventListener('keydown', alTecla);
  }, [abierto, onCerrar]);

  if (!abierto) return null;
  const id = 'dlg-titulo';
  return (
    <>
      <div className={css.velo} onClick={onCerrar} aria-hidden="true" />
      <div className={css.dialogo} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref}>
        <h2 className={css.tituloSeccion} id={id}>
          {titulo}
        </h2>
        {children}
        {acciones && <div className={css.fila}>{acciones}</div>}
      </div>
    </>
  );
}

/* ====================== Encabezado de seccion ====================== */

export function EncabezadoSeccion({
  titulo,
  descripcion,
  acciones,
  nivel = 1,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
  nivel?: 1 | 2 | 3;
}) {
  const H = `h${nivel}` as 'h1' | 'h2' | 'h3';
  return (
    <div className={css.pila}>
      <div className={css.encabezadoSeccion}>
        <H className={css.tituloSeccion}>{titulo}</H>
        {acciones && <div className={css.fila}>{acciones}</div>}
      </div>
      {descripcion && <p className={css.descripcionSeccion}>{descripcion}</p>}
    </div>
  );
}

/* ============================= Disposicion ============================= */

export function Pila({
  children,
  gap,
  className,
}: {
  children: ReactNode;
  gap?: string;
  className?: string;
}) {
  return (
    <div className={[css.pila, className].filter(Boolean).join(' ')} style={gap ? { gap } : undefined}>
      {children}
    </div>
  );
}

export function Fila({
  children,
  className,
  alinear,
}: {
  children: ReactNode;
  className?: string;
  alinear?: 'inicio' | 'centro' | 'fin' | 'linea-base';
}) {
  const mapa = { inicio: 'flex-start', centro: 'center', fin: 'flex-end', 'linea-base': 'baseline' };
  return (
    <div
      className={[css.fila, className].filter(Boolean).join(' ')}
      style={alinear ? { alignItems: mapa[alinear] } : undefined}
    >
      {children}
    </div>
  );
}

export function Rejilla({
  children,
  columnas = 'repeat(auto-fit, minmax(280px, 1fr))',
  gap,
  className,
}: {
  children: ReactNode;
  columnas?: string;
  gap?: string;
  className?: string;
}) {
  return (
    <div
      className={[css.rejilla, className].filter(Boolean).join(' ')}
      style={{ gridTemplateColumns: columnas, ...(gap ? { gap } : {}) }}
    >
      {children}
    </div>
  );
}

export const claseSeparadorFlexible = css.separadorFlexible;

/** Hook de anuncio en `aria-live` reutilizable. */
export function useAnuncio(): [string, (m: string) => void] {
  const [mensaje, setMensaje] = useState('');
  return [mensaje, setMensaje];
}

export function RegionAnuncio({ mensaje }: { mensaje: string }) {
  return (
    <p className="solo-lector" role="status" aria-live="polite">
      {mensaje}
    </p>
  );
}
