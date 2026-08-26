import { GraficoXY, Glifo, t, useGraficoXY, type TablaFigura } from '@ah/kernel';
import { coordenadasSomatocarta, type Somatotipo } from '../dominio';
import css from './Composicion.module.css';

/**
 * RF-CMP-005 · Somatocarta de Heath-Carter con trayectoria longitudinal.
 * Los puntos MEDIDOS se distinguen: no hay ningun punto interpolado entre dos
 * valoraciones, y los de baja confianza se dibujan anillados y fuera del trazo.
 */

const REGIONES: { etiqueta: string; etiquetaEn: string; endo: number; meso: number; ecto: number }[] = [
  { etiqueta: 'endomorfo', etiquetaEn: 'endomorph', endo: 7, meso: 1.5, ecto: 1 },
  { etiqueta: 'mesomorfo', etiquetaEn: 'mesomorph', endo: 1.5, meso: 7, ecto: 1.5 },
  { etiqueta: 'ectomorfo', etiquetaEn: 'ectomorph', endo: 1, meso: 1.5, ecto: 7 },
  { etiqueta: 'central', etiquetaEn: 'central', endo: 3, meso: 3, ecto: 3 },
];

function Trazado({ puntos }: { puntos: Somatotipo[] }) {
  const g = useGraficoXY();
  const altos = puntos.filter((p) => p.confianza === 'alta');
  const bajos = puntos.filter((p) => p.confianza === 'baja');
  const d = altos.map((p, i) => `${i === 0 ? 'M' : 'L'} ${g.x(p.x)} ${g.y(p.y)}`).join(' ');

  return (
    <g data-primitiva="somatocarta">
      {/* Vértices de referencia de los tres componentes */}
      {REGIONES.map((r) => {
        const c = coordenadasSomatocarta(r.endo, r.meso, r.ecto);
        return (
          <g key={r.etiqueta}>
            <circle
              className={css.regionSomato}
              cx={g.x(c.x)}
              cy={g.y(c.y)}
              r={9}
              style={{ stroke: 'var(--linea-fuerte)' }}
            />
            <text
              className={css.etiquetaSomato}
              x={g.x(c.x)}
              y={g.y(c.y) - 13}
              textAnchor="middle"
              data-fig-en={r.etiquetaEn}
            >
              {r.etiqueta}
            </text>
          </g>
        );
      })}

      {altos.length > 1 && (
        <path className={css.trayectoria} d={d} style={{ stroke: 'var(--dom-C)' }} />
      )}

      {altos.map((p, i) => (
        <g key={p.fecha}>
          <circle
            cx={g.x(p.x)}
            cy={g.y(p.y)}
            r={i === altos.length - 1 ? 5.4 : 3.4}
            style={{
              fill: i === altos.length - 1 ? 'var(--dom-C)' : 'var(--superficie-0)',
              stroke: 'var(--dom-C)',
              strokeWidth: 1.8,
            }}
          />
          <title>{`${p.fecha}: ${p.endomorfia}-${p.mesomorfia}-${p.ectomorfia}`}</title>
        </g>
      ))}

      {/* Baja confianza: visible, anillado y FUERA del trazo */}
      {bajos.map((p) => (
        <g key={`b-${p.fecha}`}>
          <circle
            cx={g.x(p.x)}
            cy={g.y(p.y)}
            r={4.4}
            style={{ fill: 'var(--superficie-0)', stroke: 'var(--sem-insuficiente)', strokeWidth: 1.8 }}
          />
          <title>{`${p.fecha}: ${t('estado.baja_confianza')}`}</title>
        </g>
      ))}
    </g>
  );
}

export function Somatocarta({ puntos }: { puntos: Somatotipo[] }) {
  const tabla: TablaFigura = {
    columnas: [
      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
      { clave: 'endo', titulo: t('Endomorfia'), tituloEn: 'Endomorphy', numerica: true },
      { clave: 'meso', titulo: t('Mesomorfia'), tituloEn: 'Mesomorphy', numerica: true },
      { clave: 'ecto', titulo: t('Ectomorfia'), tituloEn: 'Ectomorphy', numerica: true },
      { clave: 'x', titulo: 'X', tituloEn: 'X', numerica: true },
      { clave: 'y', titulo: 'Y', tituloEn: 'Y', numerica: true },
      { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
    ],
    filas: puntos.map((p) => ({
      fecha: p.fecha,
      endo: p.endomorfia,
      meso: p.mesomorfia,
      ecto: p.ectomorfia,
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
      estado: p.confianza === 'baja' ? t('estado.baja_confianza') : t('med.origen.manual'),
    })),
  };

  const ultimo = puntos.filter((p) => p.confianza === 'alta').at(-1);

  return (
    <div className={css.somatocarta}>
      <GraficoXY
        pregunta={t('¿Hacia dónde se ha desplazado el somatotipo a lo largo de la temporada?')}
        preguntaEn="How has the somatotype moved over the season?"
        unidad="puntos"
        dominio="C"
        dominioX={[-8, 8]}
        dominioY={[-8, 14]}
        etiquetaX={t('ectomorfia − endomorfia')}
        etiquetaXEn="ectomorphy − endomorphy"
        etiquetaY={t('2 · mesomorfia − (endomorfia + ectomorfia)')}
        etiquetaYEn="2 · mesomorphy − (endomorphy + ectomorphy)"
        alto={340}
        tabla={tabla}
        notaEscala={t('proyección canónica de la somatocarta de Heath-Carter')}
        supuestos={[
          t('los tres componentes proceden del perfil ISAK restringido del mismo evaluador'),
          t('la trayectoria une solo valoraciones medidas; entre dos puntos no hay dato'),
          t('los puntos de baja confianza se dibujan anillados y quedan fuera de la trayectoria'),
        ]}
        nombreArchivo="ah-somatocarta"
      >
        {() => <Trazado puntos={puntos} />}
      </GraficoXY>
      {ultimo && (
        <p className={css.leyenda}>
          <span className={css.leyendaItem}>
            <Glifo dominio="C" tamano={10} decorativo />
            {t('somatotipo más reciente: {e}–{m}–{c} ({f})', {
              e: ultimo.endomorfia,
              m: ultimo.mesomorfia,
              c: ultimo.ectomorfia,
              f: ultimo.fecha,
            })}
          </span>
        </p>
      )}
    </div>
  );
}
