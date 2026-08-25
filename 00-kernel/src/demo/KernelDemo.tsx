import { useState } from 'react';
import {
  DOMINIOS,
  ESTADOS_DATO,
  ESTADOS_SEMANTICOS,
  type EstadoDato,
  type Medicion,
} from '../tipos';
import { HOY_DEMO } from '../constantes';
import { t } from '../i18n';
import { METODOS } from '../datos/instrumentos';
import { construirSerie, huecos } from '../dominio/series';
import { rangoDias, sumarDias } from '../dominio/fechas';
import { Glifo } from '../componentes/Glifo';
import { ValorMedido } from '../componentes/ValorMedido';
import { DeltaSeguro } from '../componentes/DeltaSeguro';
import { RegionDato } from '../componentes/RegionDato';
import { ChipEvidencia } from '../componentes/ChipEvidencia';
import { AfirmacionIA } from '../componentes/AfirmacionIA';
import { Grafico, type TablaFigura } from '../componentes/grafico/Grafico';
import {
  BandaIC,
  EjeTiempo,
  EjeValor,
  EtiquetaDirecta,
  MarcaPunto,
  MarcaTramada,
  SerieBarras,
  SerieLinea,
  UmbralDeclarado,
} from '../componentes/grafico/primitivas';
import {
  Boton,
  EncabezadoSeccion,
  Pastilla,
  Pila,
  Segmentado,
  Tarjeta,
} from '../componentes/primitivos';
import css from './KernelDemo.module.css';

/**
 * `/kernel-demo` — catalogo vivo de las primitivas del kernel.
 *
 * Criterio de aceptacion del bloque 00: cada primitiva mostrada en los diez
 * estados del dato. Esta pagina NO copia ningun componente: importa el real.
 */

const med = (valor: number | null, extra: Partial<Medicion> = {}): Medicion => ({
  id: valor === null ? 'demo-sin-medicion' : `demo-${valor}`,
  sujetoId: 'atl-001',
  dominio: 'K',
  variable: 'ferritina',
  valor,
  unidad: 'ng/mL',
  metodo: METODOS.laboratorio,
  instrumentoId: 'lab-central',
  origen: 'manual',
  confianza: 'alta',
  autorId: 'med-001',
  fechaMedicion: `${sumarDias(HOY_DEMO, -14)}T08:00:00Z`,
  fechaRegistro: `${sumarDias(HOY_DEMO, -14)}T09:00:00Z`,
  versionEsquema: '1.0.0',
  incertidumbre: { ic95: [41, 51], etm: 2.2, fuenteEtm: 'CV analítico del laboratorio' },
  ...extra,
});

const RANGO = { min: 30, max: 150, fuente: 'PENDIENTE_VERIFICAR', poblacion: 'general' as const };

/* ---- Serie de demostracion con hueco, baja confianza y ausencia ---- */
const FECHAS = rangoDias(sumarDias(HOY_DEMO, -13), HOY_DEMO);
const VALORES: (number | null)[] = [52, 49, 47, null, null, 44, 43, 41, null, 39, 38, 37, 35, 34];

const MEDICIONES = FECHAS.flatMap((f, i) => {
  const v = VALORES[i];
  if (v === undefined || v === null) return [];
  return [
    med(v, {
      id: `s-${f}`,
      fechaMedicion: `${f}T08:00:00Z`,
      fechaRegistro: `${f}T08:30:00Z`,
      incertidumbre: { ic95: [v - 4, v + 4], etm: 2.2, fuenteEtm: 'CV analítico del laboratorio' },
      confianza: i === 9 ? 'baja' : 'alta',
    }),
  ];
});

const { serie: SERIE, bajaConfianza: BAJA } = construirSerie(MEDICIONES, {
  fechas: FECHAS,
  pregunta: '¿Cómo ha evolucionado la ferritina en las dos últimas semanas?',
});

const TABLA: TablaFigura = {
  columnas: [
    { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
    { clave: 'valor', titulo: t('Ferritina'), tituloEn: 'Ferritin', numerica: true },
    { clave: 'estado', titulo: t('Estado'), tituloEn: 'Status' },
    { clave: 'metodo', titulo: t('Método'), tituloEn: 'Method' },
  ],
  filas: SERIE.puntos.map((p) => ({
    fecha: p.t,
    valor: p.medicion?.valor ?? null,
    estado: p.medicion === null ? t('estado.no_medido') : t('sem.normal'),
    metodo: METODOS.laboratorio.nombre,
  })),
};

/* ------------------------------------------------------------------ */

function CatalogoGlifos() {
  return (
    <Tarjeta
      titulo={t('Glifos')}
      subtitulo={t(
        'Cada dominio y cada estado tiene forma propia. El color acompaña; nunca informa solo. RF-KRN-002.',
      )}
    >
      <div className={css.muestraGlifos}>
        {DOMINIOS.map((d) => (
          <span key={d} className={css.glifoItem}>
            <Glifo dominio={d} tamano={22} />
            <span className={css.glifoNombre}>{t(`dominio.${d}.corto`)}</span>
          </span>
        ))}
      </div>
      <div className={css.muestraGlifos}>
        {ESTADOS_SEMANTICOS.map((e) => (
          <span key={e} className={css.glifoItem}>
            <Glifo estado={e} tamano={22} />
            <span className={css.glifoNombre}>{t(`sem.${e}`)}</span>
          </span>
        ))}
      </div>
    </Tarjeta>
  );
}

function CatalogoValores() {
  return (
    <Tarjeta
      titulo={t('Valor medido')}
      subtitulo={t(
        'Nunca un número desnudo: valor, unidad, intervalo, ETM, glifo, método e instrumento. RF-KRN-007.',
      )}
    >
      <div className={css.filaValores}>
        <ValorMedido medicion={med(46)} rango={RANGO} etiqueta={t('medido y normal')} hoy={HOY_DEMO} umbralCaducidadDias={90} />
        <ValorMedido medicion={med(18)} rango={RANGO} etiqueta={t('fuera de rango')} hoy={HOY_DEMO} umbralCaducidadDias={90} />
        <ValorMedido medicion={med(12)} rango={RANGO} estado="esperable" etiqueta={t('esperable en este deporte')} hoy={HOY_DEMO} umbralCaducidadDias={90} />
        <ValorMedido medicion={med(46, { confianza: 'baja' })} rango={RANGO} etiqueta={t('baja confianza')} hoy={HOY_DEMO} umbralCaducidadDias={90} />
        <ValorMedido medicion={med(null)} etiqueta={t('no medido')} />
        <ValorMedido
          medicion={med(null, { ausenciaDeclarada: { motivo: t('sesión en piscina: sin carga externa medible') } })}
          etiqueta={t('ausencia declarada')}
        />
        <ValorMedido medicion={med(46)} rango={RANGO} etiqueta={t('caducado')} hoy={HOY_DEMO} umbralCaducidadDias={7} />
      </div>

      <div className={css.contraste}>
        <div className={css.contrasteCaja}>
          <span className={css.clave}>{t('no medido')}</span>
          <ValorMedido medicion={med(null)} tamano="lg" />
          <p className={css.glifoNombre}>{t('estado.no_medido.desc')}</p>
        </div>
        <div className={css.contrasteCaja}>
          <span className={css.clave}>{t('medido y normal')}</span>
          <ValorMedido medicion={med(46)} rango={RANGO} tamano="lg" />
          <p className={css.glifoNombre}>
            {t('hay medición y está dentro del rango de referencia declarado')}
          </p>
        </div>
      </div>
    </Tarjeta>
  );
}

function CatalogoDeltas() {
  return (
    <Tarjeta
      titulo={t('Delta seguro')}
      subtitulo={t(
        'Una diferencia por debajo del ETM no es un cambio; dos métodos distintos no se restan. RF-KRN-008.',
      )}
    >
      <Pila>
        <div className={css.celda}>
          <span className={css.clave}>{t('diferencia por debajo del ETM')}</span>
          <DeltaSeguro antes={med(46)} despues={med(47)} />
        </div>
        <div className={css.celda}>
          <span className={css.clave}>{t('diferencia por encima del ETM')}</span>
          <DeltaSeguro antes={med(46)} despues={med(58)} />
        </div>
        <div className={css.celda}>
          <span className={css.clave}>{t('métodos distintos')}</span>
          <DeltaSeguro
            antes={med(42.8, { variable: 'ffm', unidad: 'kg', metodo: METODOS.dxa })}
            despues={med(43.7, { variable: 'ffm', unidad: 'kg', metodo: METODOS.bia })}
          />
        </div>
        <div className={css.celda}>
          <span className={css.clave}>{t('falta una de las dos mediciones')}</span>
          <DeltaSeguro antes={med(46)} despues={med(null)} />
        </div>
      </Pila>
    </Tarjeta>
  );
}

const TITULO_ESTADO: Record<EstadoDato, string> = {
  vacio: 'Ferritina',
  primera_vez: 'Somatotipo',
  cargando: 'Panel analítico',
  parcial: 'Composición corporal',
  error: 'Carga externa',
  sin_permiso: 'Disponibilidad psicológica',
  caducado: 'Reconocimiento pre-participación',
  baja_confianza: 'Bioimpedancia',
  no_medido: 'Ferritina de julio',
  sin_conexion: 'Registro de hoy',
};

function CatalogoRegiones() {
  return (
    <Tarjeta
      titulo={t('Región de dato · los diez estados')}
      subtitulo={t(
        'Toda región de datos resuelve explícitamente uno de estos diez estados. No hay estado por defecto implícito. RF-KRN-011.',
      )}
    >
      <div className={css.malla}>
        {ESTADOS_DATO.map((estado) => (
          <div key={estado} className={css.celda}>
            <span className={css.clave}>{estado}</span>
            <RegionDato
              estado={estado}
              titulo={t(TITULO_ESTADO[estado])}
              faltan={[t('DXA de junio'), t('pliegues de agosto')]}
              motivo={
                estado === 'error'
                  ? t('la consulta no llegó al repositorio de mediciones')
                  : estado === 'sin_permiso'
                    ? t(
                        'el titular no ha concedido a tu rol el acceso a los datos psicológicos. El dato crudo no es concedible a tu rol en ningún caso.',
                      )
                    : undefined
              }
              remedio={estado === 'error' ? t('comprueba la conexión y vuelve a consultar') : undefined}
              onReintentar={estado === 'error' ? () => {} : undefined}
              bloqueoEstructural={estado === 'sin_permiso'}
              rutaSolicitud={estado === 'sin_permiso' ? '/consent?dominio=P&rol=entrenador' : undefined}
              queSeMide={
                estado === 'primera_vez'
                  ? t(
                      'el somatotipo describe la forma corporal en tres componentes: endomorfia, mesomorfia y ectomorfia.',
                    )
                  : undefined
              }
              paraQue={
                estado === 'primera_vez'
                  ? [
                      t('situar la morfología frente a la referencia del propio deporte'),
                      t('seguir la trayectoria a lo largo de la temporada'),
                    ]
                  : undefined
              }
              accion={
                estado === 'vacio' || estado === 'primera_vez'
                  ? { texto: t('Registrar la primera medición'), ruta: '/registro' }
                  : undefined
              }
              fechaDato={sumarDias(HOY_DEMO, -410)}
              hoy={HOY_DEMO}
              enCola={2}
              filas={2}
            >
              <ValorMedido medicion={med(46)} rango={RANGO} hoy={HOY_DEMO} umbralCaducidadDias={90} />
            </RegionDato>
          </div>
        ))}
      </div>
    </Tarjeta>
  );
}

function CatalogoGrafico() {
  const [conBanda, setConBanda] = useState<'si' | 'no'>('si');
  return (
    <Tarjeta
      titulo={t('Primitivas de gráfico')}
      subtitulo={t(
        'Ejes no truncados, escala declarada, huecos tramados, intervalo de confianza como parte del gráfico y alternativa tabular obligatoria. RF-KRN-009 y RF-KRN-010.',
      )}
      acciones={
        <Segmentado<'si' | 'no'>
          etiquetaGrupo={t('Intervalo de confianza')}
          valor={conBanda}
          onCambio={setConBanda}
          opciones={[
            { valor: 'si', etiqueta: t('con IC 95 %') },
            { valor: 'no', etiqueta: t('sin IC 95 %') },
          ]}
        />
      }
    >
      <Grafico
        pregunta={SERIE.pregunta}
        preguntaEn="How has ferritin changed over the last two weeks?"
        unidad="ng/mL"
        dominio="K"
        metodo={METODOS.laboratorio}
        nombreInstrumento="Roche cobas 8000"
        dominioX={[FECHAS[0] as string, FECHAS[FECHAS.length - 1] as string]}
        dominioY={[25, 60]}
        alto={220}
        tabla={TABLA}
        notaEscala={t('lineal, 25–60 ng/mL, sin truncar')}
        supuestos={[
          t('todas las extracciones proceden del mismo laboratorio y del mismo método'),
          t('el punto de baja confianza queda fuera del trazo y se dibuja anillado'),
        ]}
        nombreArchivo="ah-demo-ferritina"
      >
        {(g) => (
          <>
            <EjeValor unidad="ng/mL" />
            <EjeTiempo />
            <UmbralDeclarado
              valor={30}
              etiqueta={t('umbral operativo declarado · 30 ng/mL')}
              etiquetaEn="declared operational threshold · 30 ng/mL"
            />
            <MarcaTramada huecos={huecos(SERIE.puntos)} />
            {conBanda === 'si' && <BandaIC puntos={SERIE.puntos} />}
            <SerieLinea puntos={SERIE.puntos} variableColor="--dom-K" forma="rombo" />
            {/* El punto de baja confianza se ve, pero NO forma parte del trazo. */}
            {BAJA.map((b) => (
              <MarcaPunto
                key={b.id}
                x={g.x(b.fechaMedicion.slice(0, 10))}
                y={g.y(b.valor ?? g.dominioY[0])}
                forma="anillo"
                r={4}
                variableColor="--sem-insuficiente"
                hueca
              />
            ))}
            <EtiquetaDirecta
              x={g.x(FECHAS[FECHAS.length - 1] as string)}
              y={g.y(34)}
              texto="34 ng/mL"
              textoEn="34 ng/mL"
              variableColor="--dom-K"
              anclaje="end"
            />
          </>
        )}
      </Grafico>

      <Grafico
        pregunta={t('¿Cuánta carga externa acumuló cada día de las dos últimas semanas?')}
        preguntaEn="How much external load was accumulated each day over the last two weeks?"
        unidad="ua"
        dominio="R"
        metodo={METODOS.gps}
        dominioX={[FECHAS[0] as string, FECHAS[FECHAS.length - 1] as string]}
        dominioY={[0, 600]}
        alto={160}
        banda
        tabla={{
          columnas: [
            { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
            { clave: 'valor', titulo: t('Carga externa'), tituloEn: 'External load', numerica: true },
          ],
          filas: FECHAS.map((f, i) => ({ fecha: f, valor: i % 5 === 3 ? null : 240 + ((i * 37) % 260) })),
        }}
        notaEscala={t('lineal, 0–600 u.a.')}
      >
        {() => (
          <>
            <EjeValor unidad="ua" />
            <EjeTiempo />
            <SerieBarras
              puntos={FECHAS.map((f, i) => ({
                t: f,
                medicion:
                  i % 5 === 3
                    ? null
                    : med(240 + ((i * 37) % 260), {
                        id: `c-${f}`,
                        variable: 'carga_externa',
                        unidad: 'ua',
                        dominio: 'R',
                        metodo: METODOS.gps,
                        fechaMedicion: `${f}T18:30:00Z`,
                      }),
                interpolado: false as const,
              }))}
              variableColor="--dom-R"
            />
            <MarcaTramada
              huecos={FECHAS.filter((_, i) => i % 5 === 3).map((f) => ({ desde: f, hasta: f, n: 1 }))}
              etiquetar={false}
            />
          </>
        )}
      </Grafico>
    </Tarjeta>
  );
}

function CatalogoAfirmaciones() {
  return (
    <Tarjeta
      titulo={t('Evidencia y afirmaciones')}
      subtitulo={t(
        'Sin fuente visible, no hay afirmación: el componente se niega a renderizar una afirmación sin chips o sin supuestos. RF-KRN-012 y RF-KRN-013.',
      )}
    >
      <Pila>
        <AfirmacionIA
          afirmacion={{
            texto: t(
              'la ferritina desciende de forma sostenida en las tres últimas extracciones; el descenso supera el error analítico del laboratorio.',
            ),
            chips: [
              { etiqueta: t('ferritina · laboratorio central'), ruta: '/clin?v=ferritina', dominio: 'K' },
              { etiqueta: t('disponibilidad energética'), ruta: '/comp?v=disponibilidad_energetica', dominio: 'C' },
            ],
            supuestos: [
              t('las tres extracciones proceden del mismo laboratorio y del mismo método'),
              t('no consta proceso inflamatorio intercurrente que eleve la ferritina'),
            ],
            rango: [28, 34],
            unidadRango: 'ng/mL',
            confianza: 'media',
            procedencia: 'generado',
            calibracionId: 'cal-tendencia-analitica',
          }}
          onVerCalibracion={() => {}}
          acciones={<Boton variante="sutil" tamano="sm">{t('Insertar en informe')}</Boton>}
        />
        <AfirmacionIA
          afirmacion={{
            texto: t('la disponibilidad psicológica se mantiene en verde en las cuatro últimas semanas.'),
            chips: [{ etiqueta: t('derivado consentido'), ruta: '/psi?v=derivado', dominio: 'P' }],
            supuestos: [t('el derivado procede de un cribado respondido en las cuatro semanas')],
            confianza: 'alta',
            procedencia: 'validado',
            validadoPor: { autorId: 'psi-001', fecha: sumarDias(HOY_DEMO, -2) },
          }}
        />
        <div className={css.celda}>
          <span className={css.clave}>{t('afirmación sin evidencia: rechazada')}</span>
          <AfirmacionIA
            afirmacion={
              {
                texto: t('el rendimiento probablemente mejore el mes que viene.'),
                chips: [],
                supuestos: [],
                confianza: 'baja',
                procedencia: 'generado',
              } as never
            }
          />
        </div>
        <div className={css.celda}>
          <span className={css.clave}>{t('chips de evidencia')}</span>
          <div style={{ display: 'flex', gap: 'var(--e2)', flexWrap: 'wrap' }}>
            <ChipEvidencia chip={{ etiqueta: t('DXA · 19 ago'), ruta: '/comp?metodo=dxa', dominio: 'C' }} />
            <ChipEvidencia chip={{ etiqueta: t('carga externa · semana 34'), ruta: '/rend', dominio: 'R' }} />
            <ChipEvidencia
              chip={{
                etiqueta: t('umbral de disponibilidad energética'),
                ruta: '/comp?panel=ea',
                referencia: 'PENDIENTE_VERIFICAR',
                dominio: 'C',
              }}
            />
          </div>
        </div>
      </Pila>
    </Tarjeta>
  );
}

export function KernelDemo() {
  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Demostración del kernel')}
        descripcion={t(
          'Catálogo vivo de las primitivas de @ah/kernel. Cada ejemplo importa el componente real: esta página es el contrato del sistema, no una maqueta.',
        )}
        acciones={<Pastilla estado="insuficiente">{t('app.datos.demo')}</Pastilla>}
      />
      <CatalogoGlifos />
      <CatalogoValores />
      <CatalogoDeltas />
      <CatalogoRegiones />
      <CatalogoGrafico />
      <CatalogoAfirmaciones />
    </div>
  );
}
