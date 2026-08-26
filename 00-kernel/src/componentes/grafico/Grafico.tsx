import { useMemo, type ReactNode } from 'react';
import type { Dominio, Metodo } from '../../tipos';
import { CtxGrafico } from './contexto';
import { crearGeometria, type Geometria, type Margen } from './escalas';
import { MarcoFigura, type ColumnaFigura, type TablaFigura } from './MarcoFigura';

export type { ColumnaFigura, TablaFigura };

/**
 * RF-KRN-010 · Contenedor de figura sobre eje temporal.
 *
 * Exige `pregunta` en lenguaje natural, inyecta la alternativa tabular en el
 * DOM y expone la exportacion con fondo blanco y etiquetas en ingles. No hay
 * forma de dibujar una serie del sistema sin pasar por aqui.
 */
export interface PropsGrafico {
  pregunta: string;
  preguntaEn: string;
  unidad: string;
  dominioX: [string, string];
  dominioY: [number, number];
  tabla: TablaFigura;
  children(g: Geometria): ReactNode;

  metodo?: Metodo;
  dominio?: Dominio;
  nombreInstrumento?: string;
  alto?: number;
  margen?: Partial<Margen>;
  banda?: boolean;
  notaEscala?: string;
  supuestos?: string[];
  acciones?: ReactNode;
  nombreArchivo?: string;
  /** `true` cuando la plancha comparte eje con otras y no dibuja el suyo. */
  sinEjeX?: boolean;
  vacio?: ReactNode;
  className?: string;
  descripcion?: string;
}

export function Grafico({
  pregunta,
  preguntaEn,
  unidad,
  dominioX,
  dominioY,
  tabla,
  children,
  metodo,
  dominio,
  nombreInstrumento,
  alto = 180,
  margen,
  banda = false,
  notaEscala,
  supuestos,
  acciones,
  nombreArchivo,
  vacio,
  className,
  descripcion,
}: PropsGrafico) {
  return (
    <MarcoFigura
      pregunta={pregunta}
      preguntaEn={preguntaEn}
      unidad={unidad}
      tabla={tabla}
      alto={alto}
      metodo={metodo}
      dominio={dominio}
      nombreInstrumento={nombreInstrumento}
      notaEscala={notaEscala}
      supuestos={supuestos}
      acciones={acciones}
      nombreArchivo={nombreArchivo}
      vacio={vacio}
      className={className}
      descripcion={descripcion}
      atributosSvg={{
        /* Alineacion al pixel entre figuras apiladas: mismo dominio X y mismo
           margen izquierdo => misma escala de tiempo (RF-FIR-001). */
        'data-dominio-x': `${dominioX[0]}_${dominioX[1]}`,
      }}
    >
      {(ancho) => (
        <CuerpoTemporal
          ancho={ancho}
          alto={alto}
          dominioX={dominioX}
          dominioY={dominioY}
          margen={margen}
          banda={banda}
        >
          {children}
        </CuerpoTemporal>
      )}
    </MarcoFigura>
  );
}

function CuerpoTemporal({
  ancho,
  alto,
  dominioX,
  dominioY,
  margen,
  banda,
  children,
}: {
  ancho: number;
  alto: number;
  dominioX: [string, string];
  dominioY: [number, number];
  margen?: Partial<Margen>;
  banda: boolean;
  children(g: Geometria): ReactNode;
}) {
  const geometria = useMemo(
    () => crearGeometria({ ancho, alto, dominioX, dominioY, margen, banda }),
    [ancho, alto, dominioX, dominioY, margen, banda],
  );
  const ctx = useMemo(
    () => ({ geometria, idFigura: `${dominioX[0]}-${dominioY[0]}`, exportando: false }),
    [geometria, dominioX, dominioY],
  );
  return (
    <CtxGrafico.Provider value={ctx}>
      <g data-margen-izquierda={geometria.margen.izquierda}>{children(geometria)}</g>
    </CtxGrafico.Provider>
  );
}
