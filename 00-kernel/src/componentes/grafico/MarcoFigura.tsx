import { useCallback, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Dominio, Metodo } from '../../tipos';
import { t, tFig } from '../../i18n';
import { unidadLegible } from '../../dominio/formato';
import { useAncho } from '../../hooks/useAncho';
import { Glifo } from '../Glifo';
import { descargarCsv, descargarPng, descargarSvg } from './exportar';
import css from './Grafico.module.css';

/* ------------------------------------------------------------------ */
/* Alternativa tabular: no es opcional                                 */
/* ------------------------------------------------------------------ */

export interface ColumnaFigura {
  clave: string;
  titulo: string;
  /** Titulo en ingles para la exportacion. */
  tituloEn: string;
  numerica?: boolean;
}

export interface TablaFigura {
  columnas: ColumnaFigura[];
  filas: Record<string, string | number | null>[];
  /** Frase que explica que contiene la tabla. Se usa como <caption>. */
  resumen?: string;
}

/**
 * Chrome comun de toda figura: pregunta en lenguaje natural, metodo, escala
 * declarada, conmutador grafico/tabla, exportacion y alternativa tabular
 * SIEMPRE presente en el DOM. Lo comparten `<Grafico>` (eje temporal) y
 * `<GraficoXY>` (dos ejes numericos) para que ninguna figura del sistema
 * pueda existir sin este contrato.
 */
export interface PropsMarcoFigura {
  pregunta: string;
  preguntaEn: string;
  unidad: string;
  tabla: TablaFigura;
  alto: number;
  /** Recibe el ancho medido y devuelve el contenido del SVG. */
  children(ancho: number): ReactNode;
  metodo?: Metodo;
  dominio?: Dominio;
  nombreInstrumento?: string;
  notaEscala?: string;
  supuestos?: string[];
  acciones?: ReactNode;
  nombreArchivo?: string;
  vacio?: ReactNode;
  className?: string;
  descripcion?: string;
  /** Atributos extra en el <svg>, para declarar alineacion entre figuras. */
  atributosSvg?: Record<string, string | number>;
  /** `false` para no dibujar el SVG (por ejemplo, sin datos). */
  hayDatos?: boolean;
  refSvg?: RefObject<SVGSVGElement>;
}

export function MarcoFigura({
  pregunta,
  preguntaEn,
  unidad,
  tabla,
  alto,
  children,
  metodo,
  dominio,
  nombreInstrumento,
  notaEscala,
  supuestos,
  acciones,
  nombreArchivo,
  vacio,
  className,
  descripcion,
  atributosSvg,
  hayDatos,
  refSvg,
}: PropsMarcoFigura) {
  const [ref, ancho] = useAncho<HTMLDivElement>(680);
  const propio = useRef<SVGSVGElement>(null);
  const svgRef = refSvg ?? propio;
  const [vista, setVista] = useState<'grafico' | 'tabla'>('grafico');
  const idBase = useId().replace(/:/g, '');
  const idTitulo = `${idBase}-titulo`;
  const idDesc = `${idBase}-desc`;

  const pieExportacion = useMemo(() => {
    const lineas: string[] = [];
    lineas.push(
      `${tFig('Unidad')}: ${unidadLegible(unidad)}${metodo ? ` · ${tFig('Método')}: ${metodo.nombre}` : ''}${
        metodo?.sitio ? ` (${metodo.sitio})` : ''
      }${nombreInstrumento ? ` · ${tFig('Instrumento')}: ${nombreInstrumento}` : ''}`,
    );
    if (notaEscala) lineas.push(`${tFig('escala')}: ${notaEscala}`);
    for (const s of supuestos ?? []) lineas.push(`${tFig('supuesto')}: ${s}`);
    lineas.push(
      `${tFig('no medido')} = hatched · ${tFig('baja confianza')} = ringed, excluded from the trace`,
    );
    return lineas;
  }, [unidad, metodo, nombreInstrumento, notaEscala, supuestos]);

  const nombre = nombreArchivo ?? `ah-figura-${idBase}`;

  const exportarSvg = useCallback(() => {
    if (svgRef.current) descargarSvg(svgRef.current, nombre, { titulo: preguntaEn, pie: pieExportacion });
  }, [nombre, preguntaEn, pieExportacion, svgRef]);

  const exportarPng = useCallback(() => {
    if (svgRef.current) {
      void descargarPng(svgRef.current, nombre, { titulo: preguntaEn, pie: pieExportacion, ppp: 600 });
    }
  }, [nombre, preguntaEn, pieExportacion, svgRef]);

  const exportarCsv = useCallback(() => {
    descargarCsv(nombre, tabla.columnas, tabla.filas);
  }, [nombre, tabla]);

  const conDatos = hayDatos ?? tabla.filas.length > 0;

  const caption =
    tabla.resumen ??
    t('Datos de la figura «{pregunta}». Unidad: {unidad}.', {
      pregunta,
      unidad: unidadLegible(unidad),
    });

  return (
    <figure
      className={[css.figura, className].filter(Boolean).join(' ')}
      data-componente="grafico"
      data-vista={vista}
    >
      <div className={css.cabecera}>
        <div className={css.tituloBloque}>
          <figcaption className={css.pregunta} id={idTitulo}>
            {dominio && <Glifo dominio={dominio} tamano={11} decorativo />} {pregunta}
          </figcaption>
          <div className={css.meta}>
            <span data-dato="unidad">{unidadLegible(unidad)}</span>
            {metodo && (
              <>
                <span className={css.sep} aria-hidden="true">·</span>
                <span data-dato="metodo">
                  {t('med.metodo')} {metodo.nombre}
                  {metodo.sitio ? ` · ${metodo.sitio}` : ''}
                </span>
              </>
            )}
            {nombreInstrumento && (
              <>
                <span className={css.sep} aria-hidden="true">·</span>
                <span data-dato="instrumento">{nombreInstrumento}</span>
              </>
            )}
            {notaEscala && (
              <>
                <span className={css.sep} aria-hidden="true">·</span>
                <span className={css.escala} data-dato="escala">
                  {t('graf.escala')} {notaEscala}
                </span>
              </>
            )}
          </div>
        </div>

        <div className={css.acciones}>
          {acciones}
          <div className={css.conmutador} role="group" aria-label={t('Forma de ver la figura')}>
            <button type="button" aria-pressed={vista === 'grafico'} onClick={() => setVista('grafico')}>
              {t('accion.ver.grafico')}
            </button>
            <button type="button" aria-pressed={vista === 'tabla'} onClick={() => setVista('tabla')}>
              {t('accion.ver.tabla')}
            </button>
          </div>
          <div className={css.conmutador} role="group" aria-label={t('accion.exportar')}>
            <button type="button" onClick={exportarSvg} title={t('Figura vectorial, fondo blanco, etiquetas en inglés')}>
              SVG
            </button>
            <button type="button" onClick={exportarPng} title={t('Imagen a 600 ppp, fondo blanco, etiquetas en inglés')}>
              PNG
            </button>
            <button type="button" onClick={exportarCsv} title={t('Tabla de datos de la figura')}>
              CSV
            </button>
          </div>
        </div>
      </div>

      <div className={css.lienzo} ref={ref} hidden={vista !== 'grafico'}>
        {conDatos ? (
          <svg
            ref={svgRef}
            className={css.svg}
            width={ancho}
            height={alto}
            viewBox={`0 0 ${ancho} ${alto}`}
            role="img"
            aria-labelledby={idTitulo}
            aria-describedby={idDesc}
            {...atributosSvg}
          >
            {children(ancho)}
          </svg>
        ) : (
          (vacio ?? (
            <p className={css.vacio}>
              <Glifo estado="no_medido" tamano={12} /> {t('graf.sin.datos')}
            </p>
          ))
        )}
        <p className="solo-lector" id={idDesc}>
          {descripcion ??
            t('Figura. Los mismos datos están disponibles en la tabla que sigue, con su estado y su método.')}
        </p>
      </div>

      {/* La tabla vive SIEMPRE en el DOM: en vista de gráfico queda accesible
          al lector de pantalla, nunca con display:none. */}
      <div
        className={vista === 'tabla' ? css.tablaEnvoltorio : 'solo-lector'}
        data-alternativa-tabular="true"
      >
        <table className={css.tabla}>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {tabla.columnas.map((c) => (
                <th key={c.clave} scope="col" data-numerico={c.numerica ? 'true' : undefined}>
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tabla.filas.map((f, i) => (
              <tr key={String(f[tabla.columnas[0]?.clave ?? 'i'] ?? i)}>
                {tabla.columnas.map((c, j) => {
                  const v = f[c.clave];
                  const contenido = v === null || v === undefined ? t('estado.no_medido') : String(v);
                  return j === 0 ? (
                    <th key={c.clave} scope="row" data-numerico={c.numerica ? 'true' : undefined}>
                      {contenido}
                    </th>
                  ) : (
                    <td key={c.clave} data-numerico={c.numerica ? 'true' : undefined}>
                      {contenido}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {supuestos && supuestos.length > 0 && (
        <p className={css.pie}>
          <strong>{t('supuestos')}:</strong> {supuestos.join(' · ')}
        </p>
      )}
    </figure>
  );
}
