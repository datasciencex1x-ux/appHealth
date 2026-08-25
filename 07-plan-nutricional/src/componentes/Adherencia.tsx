import { useMemo } from 'react';
import {
  EjeTiempo,
  EjeValor,
  Glifo,
  Grafico,
  MarcaTramada,
  METODOS,
  RegionDato,
  SerieBarras,
  Tarjeta,
  construirSerie,
  num,
  t,
  type Medicion,
  type TablaFigura,
} from '@ah/kernel';
import { resumirAdherencia, type DiaAdherencia } from '../dominio';
import css from './Plan.module.css';

/**
 * 07 · e · Adherencia (RF-NUT-019, RF-NUT-020).
 *
 * La interfaz DECLARA que registrado no es lo mismo que ingerido, los dias sin
 * registro se dibujan tramados y NO entran en el promedio salvo que se declare
 * explicitamente sobre cuantos dias se calcula.
 *
 * Anti-requisito respetado: no hay racha, no hay cuenta atras de kilocalorias
 * restantes y no hay felicitacion por cumplir.
 */
export function Adherencia({
  dias,
  sujetoId,
  rango,
}: {
  dias: DiaAdherencia[];
  sujetoId: string;
  rango: [string, string];
}) {
  const resumen = useMemo(() => resumirAdherencia(dias), [dias]);

  const serie = useMemo(() => {
    const mediciones: Medicion[] = dias
      .filter((d) => d.porcentaje !== null)
      .map((d) => ({
        id: `adh-${d.fecha}`,
        sujetoId,
        dominio: 'C' as const,
        variable: 'adherencia',
        valor: d.porcentaje,
        unidad: '%',
        metodo: METODOS.registroIngesta,
        origen: 'manual' as const,
        confianza: 'alta' as const,
        autorId: sujetoId,
        fechaMedicion: `${d.fecha}T21:30:00Z`,
        fechaRegistro: `${d.fecha}T21:30:00Z`,
        versionEsquema: '1.0.0',
      }));
    if (mediciones.length === 0) return null;
    return construirSerie(mediciones, {
      fechas: dias.map((d) => d.fecha),
      pregunta: t('¿Qué proporción del plan quedó registrada cada día?'),
    }).serie;
  }, [dias, sujetoId]);

  const tabla: TablaFigura = {
    columnas: [
      { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
      { clave: 'porcentaje', titulo: t('Plan registrado'), tituloEn: 'Plan recorded', numerica: true },
      { clave: 'planificados', titulo: t('Platillos planificados'), tituloEn: 'Planned dishes', numerica: true },
      { clave: 'registrados', titulo: t('Platillos registrados'), tituloEn: 'Recorded dishes', numerica: true },
    ],
    filas: dias.map((d) => ({
      fecha: d.fecha,
      porcentaje: d.porcentaje,
      planificados: d.platillosPlanificados,
      registrados: d.platillosRegistrados,
    })),
  };

  if (!serie) {
    return (
      <RegionDato
        estado="vacio"
        titulo={t('Adherencia')}
        motivo={t('no hay ningún día con registro de ingesta en la ventana seleccionada.')}
        accion={{ texto: t('Ir al registro rápido'), ruta: '/registro' }}
      />
    );
  }

  const huecosSerie = serie.puntos
    .filter((p) => p.medicion === null)
    .map((p) => ({ desde: p.t, hasta: p.t, n: 1 }));

  return (
    <div className={css.seccion}>
      <p className={css.avisoGet} role="note" data-componente="registrado-no-ingerido">
        <Glifo estado="atencion" tamano={13} decorativo />
        <span>
          <strong>{t('registrado ≠ ingerido.')}</strong>{' '}
          {t(
            'Esta barra mide qué parte del plan quedó anotada, no qué comió el atleta. Un día sin anotar no es un día sin comer.',
          )}
        </span>
      </p>

      <Tarjeta titulo={t('Adherencia al plan')} dominio="C" nivelTitulo={3}>
        <Grafico
          pregunta={serie.pregunta}
          preguntaEn="What proportion of the plan was recorded each day?"
          unidad="%"
          dominio="C"
          metodo={METODOS.registroIngesta}
          dominioX={rango}
          dominioY={[0, 100]}
          alto={180}
          banda
          tabla={tabla}
          notaEscala={t('lineal, 0–100 %')}
          supuestos={[
            t('la barra mide el porcentaje del plan REGISTRADO, no el ingerido'),
            t('los días sin registro se dibujan tramados y quedan fuera del promedio'),
          ]}
          nombreArchivo="ah-adherencia"
        >
          {() => (
            <>
              <EjeValor unidad="%" />
              <EjeTiempo />
              <SerieBarras puntos={serie.puntos} variableColor="--dom-C" />
              <MarcaTramada huecos={huecosSerie} etiquetar={false} altura="banda" />
            </>
          )}
        </Grafico>

        {/* RF-NUT-020 · la media declara sobre cuántos días se calcula */}
        <p className={css.declaracion} data-componente="media-declarada">
          <Glifo estado="insuficiente" tamano={10} decorativo />{' '}
          {resumen.media === null
            ? t('no hay ningún día con registro: no se calcula promedio')
            : t(
                'promedio de {media} % calculado sobre {n} de {total} días. Los {sin} días sin registro quedan fuera del promedio y no cuentan como cero.',
                {
                  media: num(resumen.media, 0),
                  n: resumen.n,
                  total: resumen.deTotal,
                  sin: resumen.diasSinRegistro,
                },
              )}
        </p>
      </Tarjeta>
    </div>
  );
}
