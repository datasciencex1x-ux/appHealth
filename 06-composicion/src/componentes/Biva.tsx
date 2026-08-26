import { GraficoXY, Pastilla, t, useGraficoXY, type TablaFigura } from '@ah/kernel';
import type { PoblacionBiva, PuntoBiva } from '../dominio';
import css from './Composicion.module.css';

/**
 * RF-CMP-002 · Vector BIVA con elipses de tolerancia al 50, 75 y 95 %.
 *
 * La POBLACION DE REFERENCIA se declara junto a la figura, con su fuente. Una
 * elipse sin poblacion declarada no significa nada, y este componente no
 * permite dibujarla: `poblacion` es obligatoria.
 */

const NIVELES = [
  { clave: 'p95' as const, etiqueta: '95 %', opacidad: 0.06 },
  { clave: 'p75' as const, etiqueta: '75 %', opacidad: 0.09 },
  { clave: 'p50' as const, etiqueta: '50 %', opacidad: 0.13 },
];

function Elipses({ poblacion }: { poblacion: PoblacionBiva }) {
  const g = useGraficoXY();
  const cx = g.x(poblacion.centro.rh);
  const cy = g.y(poblacion.centro.xcH);
  // Los semiejes se expresan en unidades de dato y se convierten a pixel.
  const escalaX = Math.abs(g.x(poblacion.centro.rh + 1) - cx);
  const escalaY = Math.abs(g.y(poblacion.centro.xcH + 1) - cy);

  return (
    <g data-primitiva="elipses-biva">
      {NIVELES.map((n) => {
        const [a, b] = poblacion.ejes[n.clave];
        return (
          <g key={n.clave} transform={`rotate(${poblacion.rotacion} ${cx} ${cy})`}>
            <ellipse
              className={css.elipseRelleno}
              cx={cx}
              cy={cy}
              rx={a * escalaX}
              ry={b * escalaY}
              style={{ fill: 'var(--dom-C)', opacity: n.opacidad }}
            />
            <ellipse
              className={css.elipse}
              cx={cx}
              cy={cy}
              rx={a * escalaX}
              ry={b * escalaY}
              style={{ stroke: 'var(--dom-C)', strokeDasharray: n.clave === 'p50' ? 'none' : '4 3' }}
            />
          </g>
        );
      })}
      {NIVELES.map((n) => {
        const [a] = poblacion.ejes[n.clave];
        return (
          <text
            key={`e-${n.clave}`}
            className={css.etiquetaSomato}
            x={cx + a * escalaX + 3}
            y={cy - 3}
            data-fig-en={`${n.etiqueta} tolerance ellipse`}
          >
            {n.etiqueta}
          </text>
        );
      })}
    </g>
  );
}

function Vector({ puntos }: { puntos: PuntoBiva[] }) {
  const g = useGraficoXY();
  const altos = puntos.filter((p) => p.confianza === 'alta');
  const bajos = puntos.filter((p) => p.confianza === 'baja');
  const d = altos.map((p, i) => `${i === 0 ? 'M' : 'L'} ${g.x(p.rh)} ${g.y(p.xcH)}`).join(' ');

  return (
    <g data-primitiva="vector-biva">
      {altos.length > 1 && <path className={css.trayectoria} d={d} style={{ stroke: 'var(--texto-1)' }} />}
      {altos.map((p, i) => (
        <g key={p.fecha}>
          <circle
            cx={g.x(p.rh)}
            cy={g.y(p.xcH)}
            r={i === altos.length - 1 ? 5 : 3}
            style={{
              fill: i === altos.length - 1 ? 'var(--texto-1)' : 'var(--superficie-0)',
              stroke: 'var(--texto-1)',
              strokeWidth: 1.6,
            }}
          />
          <title>{`${p.fecha}: R/H ${p.rh}, Xc/H ${p.xcH}`}</title>
        </g>
      ))}
      {bajos.map((p) => (
        <circle
          key={`b-${p.fecha}`}
          cx={g.x(p.rh)}
          cy={g.y(p.xcH)}
          r={4.2}
          style={{ fill: 'var(--superficie-0)', stroke: 'var(--sem-insuficiente)', strokeWidth: 1.8 }}
        />
      ))}
    </g>
  );
}

export function Biva({ puntos, poblacion }: { puntos: PuntoBiva[]; poblacion: PoblacionBiva }) {
  const rhs = puntos.map((p) => p.rh);
  const xcs = puntos.map((p) => p.xcH);
  const minX = Math.min(poblacion.centro.rh - poblacion.ejes.p95[0] * 1.25, ...rhs) - 10;
  const maxX = Math.max(poblacion.centro.rh + poblacion.ejes.p95[0] * 1.25, ...rhs) + 10;
  const minY = Math.min(poblacion.centro.xcH - poblacion.ejes.p95[1] * 1.4, ...xcs) - 2;
  const maxY = Math.max(poblacion.centro.xcH + poblacion.ejes.p95[1] * 1.4, ...xcs) + 2;

  const tabla: TablaFigura = {
    columnas: [
      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
      { clave: 'rh', titulo: 'R/H (Ω/m)', tituloEn: 'R/H (ohm/m)', numerica: true },
      { clave: 'xc', titulo: 'Xc/H (Ω/m)', tituloEn: 'Xc/H (ohm/m)', numerica: true },
      { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
    ],
    filas: puntos.map((p) => ({
      fecha: p.fecha,
      rh: p.rh,
      xc: p.xcH,
      estado: p.confianza === 'baja' ? t('estado.baja_confianza') : t('sem.normal'),
    })),
  };

  return (
    <div>
      <GraficoXY
        pregunta={t('¿Dónde cae el vector de impedancia frente a su población de referencia?')}
        preguntaEn="Where does the impedance vector fall against its reference population?"
        unidad="ohm"
        dominio="C"
        dominioX={[minX, maxX]}
        dominioY={[minY, maxY]}
        etiquetaX="R/H (Ω/m)"
        etiquetaXEn="R/H (ohm/m)"
        etiquetaY="Xc/H (Ω/m)"
        etiquetaYEn="Xc/H (ohm/m)"
        alto={340}
        tabla={tabla}
        notaEscala={t('elipses de tolerancia al 50, 75 y 95 % de la población declarada')}
        supuestos={[
          t('población de referencia: {p}', { p: poblacion.nombre }),
          t('fuente: {f}', { f: poblacion.fuente }),
          t('el vector no es comparable entre analizadores ni entre frecuencias distintas'),
        ]}
        nombreArchivo="ah-biva"
        decimales={0}
      >
        {() => (
          <>
            <Elipses poblacion={poblacion} />
            <Vector puntos={puntos} />
          </>
        )}
      </GraficoXY>
      <p className={css.leyenda}>
        <Pastilla estado="insuficiente">{t('población de referencia declarada')}</Pastilla>
        <span className={css.leyendaItem}>{poblacion.nombre}</span>
        <span className={css.leyendaItem}>{poblacion.fuente}</span>
      </p>
    </div>
  );
}
