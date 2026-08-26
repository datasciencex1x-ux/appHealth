import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Boton,
  Detalle,
  EnvoltorioTabla,
  Glifo,
  Pastilla,
  Pila,
  RegionAnuncio,
  Tarjeta,
  num,
  t,
  useAnuncio,
} from '@ah/kernel';
import {
  cotejarConGet,
  generarSemana,
  listaDeCompras,
  totalDelDia,
} from '../dominio';
import { DIAS_SEMANA, TIEMPOS, type CeldaPlan, type DiaSemana, type Platillo, type PlantillaPlan, type Tiempo } from '../tipos';
import { etiquetaFuente } from '../datos';
import css from './Plan.module.css';

/**
 * 07 · b · Plan semanal (RF-NUT-006 a RF-NUT-012).
 *
 * Dos rutas de asignacion, ambas obligatorias:
 * RF-NUT-007 · dos rutas equivalentes para asignar:
 *   1. arrastrar y soltar desde el catalogo;
 *   2. seleccionar la celda destino y pulsar el platillo.
 * La segunda es la alternativa accesible por teclado, y no es un aniadido:
 * es la ruta principal para quien no puede arrastrar.
 */

const NOMBRE_TIEMPO: Record<Tiempo, string> = {
  desayuno: 'Desayuno',
  media_manana: 'Media mañana',
  pre_post_entreno: 'Pre / post entreno',
  almuerzo: 'Almuerzo',
  cena: 'Cena',
};

const NOMBRE_DIA: Record<DiaSemana, string> = {
  lunes: 'Lunes',
  martes: 'Martes',
  miercoles: 'Miércoles',
  jueves: 'Jueves',
  viernes: 'Viernes',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

export interface PropsPlanSemanal {
  platillos: Platillo[];
  plantillas: PlantillaPlan[];
  celdas: CeldaPlan[];
  onCeldas(c: CeldaPlan[]): void;
  getPorDia: Record<DiaSemana, number | null>;
  cargaPorDia: Record<DiaSemana, number | null>;
  /** Con la salvaguarda activa no se muestra ninguna cifra de objetivo. */
  salvaguardaActiva: boolean;
  autorId: string;
  fecha: string;
  onGuardarPlantilla(p: PlantillaPlan): void;
}

export function PlanSemanal({
  platillos,
  plantillas,
  celdas,
  onCeldas,
  getPorDia,
  cargaPorDia,
  salvaguardaActiva,
  autorId,
  fecha,
  onGuardarPlantilla,
}: PropsPlanSemanal) {
  const [seleccion, setSeleccion] = useState<{ dia: DiaSemana; tiempo: Tiempo } | null>(null);
  const [arrastre, setArrastre] = useState<{ dia: DiaSemana; tiempo: Tiempo } | null>(null);
  const [reglaGeneracion, setReglaGeneracion] = useState<string | null>(null);
  const historial = useRef<CeldaPlan[][]>([]);
  const [anuncio, anunciar] = useAnuncio();

  const platilloDe = useCallback(
    (id: string | null) => (id === null ? undefined : platillos.find((p) => p.id === id)),
    [platillos],
  );

  const celdaDe = useCallback(
    (dia: DiaSemana, tiempo: Tiempo) => celdas.find((c) => c.dia === dia && c.tiempo === tiempo),
    [celdas],
  );

  const aplicar = useCallback(
    (siguientes: CeldaPlan[]) => {
      historial.current.push(celdas);
      onCeldas(siguientes);
    },
    [celdas, onCeldas],
  );

  const asignar = useCallback(
    (dia: DiaSemana, tiempo: Tiempo, platilloId: string | null) => {
      const siguientes = celdas.map((c) => (c.dia === dia && c.tiempo === tiempo ? { ...c, platilloId } : c));
      aplicar(siguientes);
      const p = platilloDe(platilloId);
      anunciar(
        platilloId === null
          ? t('{tiempo} del {dia} vaciado', { tiempo: NOMBRE_TIEMPO[tiempo], dia: NOMBRE_DIA[dia] })
          : t('{platillo} asignado a {tiempo} del {dia}', {
              platillo: p?.nombre ?? '',
              tiempo: NOMBRE_TIEMPO[tiempo],
              dia: NOMBRE_DIA[dia],
            }),
      );
    },
    [celdas, aplicar, platilloDe, anunciar],
  );

  const deshacer = useCallback(() => {
    const previo = historial.current.pop();
    if (previo) {
      onCeldas(previo);
      anunciar(t('accion.deshacer'));
    }
  }, [onCeldas, anunciar]);

  const generar = useCallback(() => {
    const r = generarSemana(platillos, TIEMPOS, cargaPorDia, getPorDia);
    aplicar(r.celdas);
    setReglaGeneracion(r.regla);
    anunciar(t('semana generada; puedes deshacerla'));
  }, [platillos, cargaPorDia, getPorDia, aplicar, anunciar]);

  const compras = useMemo(() => listaDeCompras(celdas, platillos), [celdas, platillos]);

  return (
    <div className={css.seccion}>
      <Tarjeta
        titulo={t('Plan semanal')}
        subtitulo={t(
          'Siete días por cinco tiempos. Se asigna arrastrando desde el catálogo o seleccionando la celda y pulsando el platillo: las dos rutas hacen lo mismo.',
        )}
        dominio="C"
        nivelTitulo={3}
        acciones={
          <>
            <Boton variante="secundario" tamano="sm" onClick={generar}>
              {t('Generar la semana')}
            </Boton>
            <Boton
              variante="sutil"
              tamano="sm"
              onClick={deshacer}
              disabled={historial.current.length === 0}
            >
              {t('accion.deshacer')}
            </Boton>
            <Boton
              variante="sutil"
              tamano="sm"
              onClick={() =>
                onGuardarPlantilla({
                  id: `plt-${Date.now().toString(36)}`,
                  nombre: t('Plantilla guardada desde el plan actual'),
                  perfil: t('perfil del atleta en contexto'),
                  autorId,
                  fecha,
                  celdas,
                  notas: t('guardada desde la rejilla semanal'),
                })
              }
            >
              {t('Guardar como plantilla')}
            </Boton>
          </>
        }
      >
        <p className={css.instruccionesTeclado} id="instrucciones-rejilla">
          {t(
            'Con teclado: sitúate en una celda de la rejilla y púlsala para seleccionarla; después pulsa un platillo del catálogo para asignarlo. Pulsa de nuevo una celda ocupada para vaciarla. «Deshacer» revierte el último cambio.',
          )}
        </p>

        {reglaGeneracion && (
          <Detalle resumen={t('regla con la que se generó esta semana')} abierto>
            <p className={css.aviso} data-componente="regla-generacion">
              {reglaGeneracion}
            </p>
          </Detalle>
        )}

        <EnvoltorioTabla className={css.rejillaEnvoltorio}>
          <table className={css.rejilla} aria-describedby="instrucciones-rejilla">
            <caption className="solo-lector">
              {t('Rejilla del plan semanal: siete días por cinco tiempos de comida.')}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('Tiempo')}</th>
                {DIAS_SEMANA.map((d) => (
                  <th key={d} scope="col">
                    {NOMBRE_DIA[d]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIEMPOS.map((tiempo) => (
                <tr key={tiempo}>
                  <th scope="row">{NOMBRE_TIEMPO[tiempo]}</th>
                  {DIAS_SEMANA.map((dia) => {
                    const celda = celdaDe(dia, tiempo);
                    const platillo = platilloDe(celda?.platilloId ?? null);
                    const seleccionada = seleccion?.dia === dia && seleccion.tiempo === tiempo;
                    return (
                      <td key={`${dia}-${tiempo}`}>
                        <button
                          type="button"
                          className={css.celda}
                          aria-pressed={seleccionada}
                          data-vacia={platillo ? undefined : 'true'}
                          data-arrastre={arrastre?.dia === dia && arrastre.tiempo === tiempo ? 'true' : undefined}
                          data-celda={`${dia}-${tiempo}`}
                          aria-label={
                            platillo
                              ? t('{tiempo} del {dia}: {platillo}. Púlsalo para vaciarlo.', {
                                  tiempo: NOMBRE_TIEMPO[tiempo],
                                  dia: NOMBRE_DIA[dia],
                                  platillo: platillo.nombre,
                                })
                              : t('{tiempo} del {dia}: sin platillo. Púlsalo para seleccionarlo.', {
                                  tiempo: NOMBRE_TIEMPO[tiempo],
                                  dia: NOMBRE_DIA[dia],
                                })
                          }
                          onClick={() => {
                            // RF-NUT-008 · retirar un platillo colocado con un clic sobre él
                            if (platillo) asignar(dia, tiempo, null);
                            else setSeleccion(seleccionada ? null : { dia, tiempo });
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setArrastre({ dia, tiempo });
                          }}
                          onDragLeave={() => setArrastre(null)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setArrastre(null);
                            const id = e.dataTransfer.getData('text/plain');
                            if (id) asignar(dia, tiempo, id);
                          }}
                        >
                          {platillo ? (
                            <>
                              <span className={css.nombrePlatillo}>{platillo.nombre}</span>
                              {!salvaguardaActiva && (
                                <span className={css.macroPlatillo}>
                                  {num(platillo.macros.kcal, 0)} kcal · {num(platillo.macros.proteina, 0)} P ·{' '}
                                  {num(platillo.macros.carbohidrato, 0)} C · {num(platillo.macros.grasa, 0)} G
                                </span>
                              )}
                              {platillo.editadoLocalmente && (
                                <span className={css.marcaLocal}>{t('composición local')}</span>
                              )}
                            </>
                          ) : (
                            <span className={css.macroPlatillo}>{t('sin asignar')}</span>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t('Total del día')}</th>
                {DIAS_SEMANA.map((dia) => {
                  const total = totalDelDia(celdas, dia, platillos);
                  const get = getPorDia[dia];
                  const cotejo = cotejarConGet(total.kcal, get, total.platillos);
                  return (
                    <td key={`tot-${dia}`}>
                      <div className={css.pieDia} data-estado={cotejo.estado} data-total-dia={dia}>
                        {salvaguardaActiva ? (
                          <span className={css.textoEstado}>
                            {t('cifras ocultas mientras la salvaguarda esté activa')}
                          </span>
                        ) : (
                          <>
                            <span data-dato="valor">
                              {num(total.kcal, 0)}
                              <span data-dato="unidad"> kcal</span>
                            </span>
                            <span className={css.macroPlatillo}>
                              {num(total.proteina, 0)} P · {num(total.carbohidrato, 0)} C · {num(total.grasa, 0)} G
                            </span>
                          </>
                        )}
                        {/* RF-NUT-009 · el estado va por color Y por texto */}
                        <span className={css.textoEstado}>
                          {cotejo.estado !== 'no_medido' && (
                            <Glifo
                              estado={cotejo.estado === 'normal' ? 'normal' : cotejo.estado === 'atencion' ? 'atencion' : 'riesgo'}
                              tamano={9}
                              decorativo
                            />
                          )}{' '}
                          {cotejo.texto}
                        </span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </EnvoltorioTabla>
      </Tarjeta>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(260px, 340px)', gap: 'var(--e5)' }}>
        <Tarjeta
          titulo={t('Lista de compras derivada del plan')}
          subtitulo={t('Cantidades agregadas por ingrediente a partir de los platillos asignados.')}
          nivelTitulo={3}
          acciones={
            <Boton
              variante="sutil"
              tamano="sm"
              onClick={() => {
                const lineas = [
                  'ingredient,quantity,unit,times used',
                  ...compras.map((c) => `${c.ingrediente},${c.cantidad},${c.unidad},${c.vecesUsado}`),
                ];
                const blob = new Blob([lineas.join('\n')], { type: 'text/csv;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'ah-lista-compras.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              {t('Exportar CSV')}
            </Boton>
          }
        >
          {compras.length === 0 ? (
            <p className={css.aviso}>{t('el plan no tiene ningún platillo asignado todavía.')}</p>
          ) : (
            <div className={css.listaCompras} data-componente="lista-compras">
              {compras.map((c) => (
                <div className={css.lineaCompra} key={`${c.ingrediente}-${c.unidad}`}>
                  <span>{c.ingrediente}</span>
                  <span className={css.cantidadCompra}>
                    {num(c.cantidad, 0)} {c.unidad} · {t('{n} usos', { n: c.vecesUsado })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo={t('Catálogo de platillos')} nivelTitulo={3} tono="hundida">
          {seleccion && (
            <Pastilla estado="atencion">
              {t('celda seleccionada: {tiempo} del {dia}', {
                tiempo: NOMBRE_TIEMPO[seleccion.tiempo],
                dia: NOMBRE_DIA[seleccion.dia],
              })}
            </Pastilla>
          )}
          <div className={css.catalogo} role="list">
            {platillos.map((p) => (
              <button
                key={p.id}
                type="button"
                role="listitem"
                className={css.itemCatalogo}
                draggable
                data-platillo={p.id}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)}
                onClick={() => {
                  if (seleccion) {
                    asignar(seleccion.dia, seleccion.tiempo, p.id);
                    setSeleccion(null);
                  } else {
                    anunciar(t('selecciona antes una celda de la rejilla'));
                  }
                }}
              >
                <span className={css.nombrePlatillo}>{p.nombre}</span>
                {!salvaguardaActiva && (
                  <span className={css.macroPlatillo}>
                    {num(p.macros.kcal, 0)} kcal · {p.porcion}
                  </span>
                )}
                <span className={css.fuenteCatalogo}>{etiquetaFuente(p.fuente)}</span>
              </button>
            ))}
          </div>
        </Tarjeta>
      </div>

      <Tarjeta
        titulo={t('Catálogo de plantillas')}
        subtitulo={t('Planes reutilizables entre atletas del mismo perfil, con su autoría y su fecha.')}
        nivelTitulo={3}
      >
        <Pila>
          {plantillas.map((p) => (
            <div key={p.id} className={css.suplemento} data-plantilla={p.id}>
              <div>
                <p className={css.nombreSuplemento}>{p.nombre}</p>
                <p className={css.evidenciaSuplemento}>{p.notas}</p>
                <p className={css.fuenteCatalogo}>
                  {p.perfil} · {p.autorId} · {p.fecha}
                </p>
              </div>
              <Boton
                variante="secundario"
                tamano="sm"
                onClick={() => {
                  aplicar(p.celdas.map((c) => ({ ...c })));
                  setReglaGeneracion(
                    t('plan cargado desde la plantilla «{n}» de {a}, con fecha {f}', {
                      n: p.nombre,
                      a: p.autorId,
                      f: p.fecha,
                    }),
                  );
                  anunciar(t('plantilla aplicada; puedes deshacerla'));
                }}
              >
                {t('Aplicar')}
              </Boton>
            </div>
          ))}
        </Pila>
      </Tarjeta>

      <RegionAnuncio mensaje={anuncio} />
    </div>
  );
}
