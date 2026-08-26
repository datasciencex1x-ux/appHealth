import { useEffect, useRef } from 'react';
import {
  Segmentado,
  fechaLegible,
  sumarDias,
  t,
  useCursorTemporal,
} from '@ah/kernel';
import css from './CursorGlobal.module.css';

/**
 * RF-SHL-005 · Cursor temporal global.
 *
 * Es el UNICO selector de fecha de la plataforma. Su valor no es una copia:
 * es el estado del kernel. Cambiarlo aqui reposiciona todos los modulos.
 *
 * RF-SHL-011 · Teclado: flechas mueven un dia, mayusculas+flechas una semana,
 * Inicio/Fin saltan a los extremos de la ventana.
 */
export function CursorGlobal({ anunciar }: { anunciar?(mensaje: string): void }) {
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const hoy = useCursorTemporal((s) => s.hoy);
  const setFecha = useCursorTemporal((s) => s.setFecha);
  const setVentana = useCursorTemporal((s) => s.setVentana);
  const desplazar = useCursorTemporal((s) => s.desplazar);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    anunciar?.(t('cursor temporal en {f}', { f: fechaLegible(fecha) }));
  }, [fecha, anunciar]);

  const alTeclado = (e: React.KeyboardEvent) => {
    const paso = e.shiftKey ? 7 : 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      desplazar(-paso);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      desplazar(paso);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFecha(rango[0]);
    } else if (e.key === 'End') {
      e.preventDefault();
      setFecha(rango[1]);
    }
  };

  const ventanaActual: '30' | '90' | '182' | '365' | '1095' | 'otra' = (() => {
    const dias = Math.round(
      (new Date(`${rango[1]}T00:00:00Z`).getTime() - new Date(`${rango[0]}T00:00:00Z`).getTime()) /
        86_400_000,
    );
    if (dias === 30) return '30';
    if (dias === 90) return '90';
    if (dias === 182) return '182';
    if (dias === 365) return '365';
    if (dias === 1095) return '1095';
    return 'otra';
  })();

  return (
    <div className={css.raiz} data-componente="cursor-global">
      <span className={css.etiqueta} id="cursor-etiqueta">
        {t('fecha')}
      </span>

      <div className={css.flechas}>
        <button
          type="button"
          className={css.flecha}
          onClick={() => desplazar(-1)}
          aria-label={t('retroceder un día')}
        >
          ‹
        </button>
        <button
          type="button"
          className={css.flecha}
          onClick={() => desplazar(1)}
          aria-label={t('avanzar un día')}
        >
          ›
        </button>
      </div>

      <input
        ref={ref}
        className={css.fecha}
        type="date"
        value={fecha}
        min={rango[0]}
        max={rango[1]}
        aria-labelledby="cursor-etiqueta"
        aria-describedby="cursor-pista"
        onChange={(e) => setFecha(e.target.value)}
        onKeyDown={alTeclado}
        data-dato="cursor-fecha"
      />

      <span className={css.separador} aria-hidden="true" />

      <div className={css.ventana}>
        <span className={css.etiqueta}>{t('ventana')}</span>
        <Segmentado<'30' | '90' | '182' | '365' | '1095' | 'otra'>
          etiquetaGrupo={t('Ventana temporal')}
          valor={ventanaActual}
          onCambio={(v) => {
            if (v !== 'otra') setVentana(Number(v));
          }}
          opciones={[
            { valor: '30', etiqueta: t('30 d'), titulo: t('últimos 30 días') },
            { valor: '90', etiqueta: t('90 d'), titulo: t('últimos 90 días') },
            { valor: '182', etiqueta: t('6 m'), titulo: t('últimos seis meses') },
            { valor: '365', etiqueta: t('1 a'), titulo: t('último año') },
            { valor: '1095', etiqueta: t('3 a'), titulo: t('últimos tres años') },
          ]}
        />
      </div>

      <span className={css.pista} id="cursor-pista">
        {t('{desde} → {hasta}', {
          desde: fechaLegible(rango[0], false),
          hasta: fechaLegible(rango[1], false),
        })}
        {fecha !== hoy && (
          <>
            {' · '}
            <button
              type="button"
              className={css.flecha}
              style={{ minHeight: 22, minWidth: 'auto', padding: '0 6px' }}
              onClick={() => setFecha(hoy > rango[1] ? rango[1] : hoy)}
              title={t('llevar el cursor a hoy')}
            >
              {t('hoy')}
            </button>
          </>
        )}
      </span>
      <span className="solo-lector">
        {t(
          'usa las flechas izquierda y derecha para mover el cursor un día, mayúsculas más flecha para una semana, Inicio y Fin para los extremos de la ventana. La ventana visible va de {desde} a {hasta}.',
          { desde: sumarDias(rango[0], 0), hasta: rango[1] },
        )}
      </span>
    </div>
  );
}
