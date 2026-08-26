import { useEffect, useMemo, useState } from 'react';
import {
  Banda,
  Boton,
  Campo,
  CampoSelector,
  Detalle,
  EjeTiempo,
  EjeValor,
  EncabezadoSeccion,
  EnvoltorioTabla,
  Glifo,
  Grafico,
  ListaDatos,
  MarcaTramada,
  Pastilla,
  Pila,
  RegionDato,
  SerieLinea,
  Tabla,
  Tarjeta,
  claveMetodo,
  construirSerie,
  fechaLegible,
  huecos,
  num,
  rangoDias,
  registrarAuditoria,
  repositorioMediciones,
  repositorioPermisos,
  t,
  useCursorTemporal,
  usePermisos,
  useSujeto,
  type Dominio,
  type Medicion,
  type PermisoRegistrado,
  type Rol,
} from '@ah/kernel';
import {
  ETIQUETA_IA,
  ETIQUETA_IA_SIN_VALIDAR,
  PLANTILLAS,
  PPP_INFORME,
  admisibles,
  aValorInforme,
  componer,
  pieDe,
  puedeIncluirseComoValidado,
  validar,
  type ContenidoIA,
  type Destinatario,
} from '../dominio';
import css from './Informe.module.css';

/**
 * Bloque 13 · Informe exportable.
 *
 * El documento se ve tal cual saldra. Lo que no puede salir tampoco se
 * insinua: un dominio sin consentimiento aparece como AUSENCIA DECLARADA,
 * con su motivo, dentro del propio informe.
 */

const DOMINIOS_INFORME: Dominio[] = ['C', 'R', 'K', 'P'];

/** Rol con el que se evalua el permiso segun a quien va dirigido el informe. */
const ROL_DESTINATARIO: Record<Destinatario, Rol> = {
  federacion: 'admin',
  medico_externo: 'medico',
  atleta: 'atleta',
};

const PROTOCOLOS = [
  'ISAK 2019 · perfil restringido y completo',
  'sRPE (Foster, CR-10)',
  'CMJ en plataforma de fuerza · impulso-momento',
  'Analítica de laboratorio · rangos con fuente declarada',
];

const BORRADOR_IA: ContenidoIA = {
  id: 'ia-0001',
  texto:
    'La masa libre de grasa se mantiene estable dentro del error técnico de medida en la ventana analizada, mientras la ferritina desciende de forma sostenida. Las dos observaciones no están relacionadas por ningún dato de esta plataforma.',
  apoyos: [
    'serie de masa libre de grasa por DXA, tres estudios en la ventana',
    'serie de ferritina, laboratorio central, dos determinaciones',
  ],
  validacion: null,
};

/* ------------------------------------------------------------------ */

export function PaginaInforme() {
  const sujeto = useSujeto((s) => s.sujeto);
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const { rolActivo } = usePermisos();

  const [destinatario, setDestinatario] = useState<Destinatario>('medico_externo');
  const [dominios, setDominios] = useState<Dominio[]>([...PLANTILLAS.medico_externo.dominios]);
  const [permisos, setPermisos] = useState<PermisoRegistrado[]>([]);
  const [mediciones, setMediciones] = useState<Medicion[]>([]);
  const [ia, setIa] = useState<ContenidoIA>(BORRADOR_IA);
  const [incluirIa, setIncluirIa] = useState(false);
  const [validador, setValidador] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    if (!sujetoId) return;
    setCargando(true);
    void Promise.all([
      repositorioPermisos.listar(sujetoId),
      repositorioMediciones.consultar({ sujetoId, desde: rango[0], hasta: rango[1] }),
    ]).then(([p, m]) => {
      setPermisos(p);
      setMediciones(m);
      setCargando(false);
    });
  }, [sujetoId, rango]);

  const composicion = useMemo(
    () => componer(destinatario, dominios, permisos, ROL_DESTINATARIO[destinatario], sujetoId ?? ''),
    [destinatario, dominios, permisos, sujetoId],
  );

  const reparto = useMemo(() => admisibles(mediciones), [mediciones]);

  const pie = pieDe(PROTOCOLOS);

  const elegirPlantilla = (d: Destinatario) => {
    setDestinatario(d);
    setDominios([...PLANTILLAS[d].dominios]);
  };

  if (!sujeto) {
    return (
      <RegionDato
        estado="vacio"
        titulo={t('Informe exportable')}
        motivo={t('selecciona una persona para componer su informe.')}
      />
    );
  }

  if (cargando) return <RegionDato estado="cargando" titulo={t('Informe exportable')} filas={5} />;

  /* ---- Figura del informe: siempre con su tabla anexa (RF-INF-008) --- */
  const medicionesDominio = (d: Dominio) => reparto.admitidas.filter((m) => m.dominio === d);

  // Una figura del informe declara SU metodo y no mezcla: la masa libre de
  // grasa medida por DXA, por bioimpedancia y por antropometria son tres
  // series distintas. Se elige la que mas mediciones aporta en la ventana y se
  // nombra en la propia figura.
  const serieFigura = (() => {
    const deFfm = medicionesDominio('C').filter((m) => m.variable === 'ffm');
    if (deFfm.length === 0) return null;
    const porMetodo = new Map<string, Medicion[]>();
    for (const m of deFfm) {
      const clave = claveMetodo(m.metodo);
      porMetodo.set(clave, [...(porMetodo.get(clave) ?? []), m]);
    }
    const elegidas = [...porMetodo.values()].sort((a, b) => b.length - a.length)[0];
    if (elegidas === undefined || elegidas.length === 0) return null;
    const metodo = (elegidas[0] as Medicion).metodo;
    return {
      metodo,
      serie: construirSerie(elegidas, {
        fechas: rangoDias(rango[0], rango[1]),
        pregunta: t('¿Cómo evoluciona la masa libre de grasa medida por {m} en esta ventana?', {
          m: metodo.nombre,
        }),
      }).serie,
    };
  })();

  return (
    <div className={css.pagina}>
      <EncabezadoSeccion
        titulo={t('Informe exportable')}
        descripcion={t(
          'El documento que ves es el que sale. Lo que no puede salir se declara dentro del informe: nada se omite en silencio.',
        )}
      />

      {mensaje && (
        <Banda tono="neutro" rol="status">
          {mensaje}
        </Banda>
      )}

      <div className={css.disposicion}>
        {/* ---------------- RF-INF-001 · compositor ---------------- */}
        <div className={css.opciones}>
          <Tarjeta titulo={t('Destinatario')} nivelTitulo={2} compacta>
            <CampoSelector
              etiqueta={t('Plantilla')}
              value={destinatario}
              onChange={(e) => elegirPlantilla(e.target.value as Destinatario)}
              pista={PLANTILLAS[destinatario].descripcion}
            >
              {Object.values(PLANTILLAS).map((p) => (
                <option value={p.id} key={p.id}>
                  {p.nombre}
                </option>
              ))}
            </CampoSelector>
            <p className={css.metaNota}>{PLANTILLAS[destinatario].nota}</p>
            <p className={css.metaNota}>
              {t(
                'Las tres plantillas cambian el grado de detalle. La trazabilidad de cada valor es la misma en todas.',
              )}
            </p>
          </Tarjeta>

          <Tarjeta titulo={t('Secciones')} nivelTitulo={2} compacta>
            <div className={css.grupoOpciones}>
              <span className={css.tituloGrupo}>{t('Dominios')}</span>
              {DOMINIOS_INFORME.map((d) => (
                <label className={css.casilla} key={d}>
                  <input
                    type="checkbox"
                    checked={dominios.includes(d)}
                    onChange={(e) =>
                      setDominios(
                        e.target.checked ? [...dominios, d] : dominios.filter((x) => x !== d),
                      )
                    }
                  />
                  <Glifo dominio={d} tamano={10} decorativo /> {t(`dominio.${d}`)}
                </label>
              ))}
            </div>
            <p className={css.metaNota}>
              {t(
                'La ventana temporal la hereda del cursor global: {a} a {b}. No hay un selector de fechas propio del informe.',
                { a: fechaLegible(rango[0]), b: fechaLegible(rango[1]) },
              )}
            </p>
          </Tarjeta>

          <Tarjeta titulo={t('Salida')} nivelTitulo={2} compacta>
            <Pila>
              <Boton
                variante="primario"
                onClick={() => {
                  registrarAuditoria({
                    titularId: sujetoId ?? '',
                    actorId: `usuario-${rolActivo}`,
                    actorRol: rolActivo,
                    // RF-INF-009 · cada exportacion queda en el registro de
                    // auditoria del titular, con lo que salio y lo que no.
                    tipo: 'exportacion',
                    detalle: t(
                      'informe para {d} · {n} secciones · {o} dominios declarados como ausentes',
                      {
                        d: PLANTILLAS[destinatario].nombre,
                        n: composicion.secciones.length,
                        o: composicion.omitidos.length,
                      },
                    ),
                    fecha,
                  });
                  setMensaje(
                    t('Exportación registrada en el registro de auditoría de la persona titular.'),
                  );
                  if (typeof window !== 'undefined' && typeof window.print === 'function') {
                    window.print();
                  }
                }}
              >
                {t('Imprimir o guardar en PDF')}
              </Boton>
              <span className={css.metaNota}>
                {t(
                  'Las figuras se exportan con fondo blanco, etiquetas en inglés y a {p} ppp. Cada figura lleva su tabla de datos anexa y ninguna se corta entre páginas.',
                  { p: PPP_INFORME },
                )}
              </span>
            </Pila>
          </Tarjeta>
        </div>

        {/* ---------------- El documento ---------------- */}
        <div className={css.documento} data-componente="documento">
          <header className={css.portada}>
            <span className={css.tituloInforme}>
              {t('Informe de seguimiento · {n}', { n: sujeto.nombre })}
            </span>
            <span className={css.subtituloInforme}>
              {t('Destinatario: {d} · ventana de {a} a {b} · emitido el {f}', {
                d: PLANTILLAS[destinatario].nombre,
                a: fechaLegible(rango[0]),
                b: fechaLegible(rango[1]),
                f: fechaLegible(fecha),
              })}
            </span>
            <span className={css.metaNota}>
              {t('{dep} · {cat} · datos sintéticos de demostración', {
                dep: sujeto.deporte,
                cat: sujeto.categoria,
              })}
            </span>
          </header>

          {/* ---------------- RF-INF-002 · ausencias declaradas ---------------- */}
          {composicion.omitidos.map((o) => (
            <div className={css.omitido} key={o.dominio} data-omitido={o.dominio}>
              <span className={css.tituloOmitido}>
                <Glifo estado="no_medido" tamano={11} /> {t(`dominio.${o.dominio}`)}
              </span>
              <span className={css.texto}>
                {t('Esta sección no se incluye en el informe.')} {o.motivo}
              </span>
              <span className={css.metaNota}>
                {o.estructural
                  ? t(
                      'La omisión no es una decisión del titular: la combinación no existe en el modelo de datos de la plataforma.',
                    )
                  : t(
                      'La persona titular no ha concedido este acceso al destinatario. Puede concederlo en cualquier momento.',
                    )}
              </span>
            </div>
          ))}

          {/* ---------------- Secciones concedidas ---------------- */}
          {composicion.secciones.length === 0 ? (
            <RegionDato
              estado="vacio"
              motivo={t('ninguna de las secciones pedidas puede exportarse a este destinatario.')}
            />
          ) : (
            composicion.secciones.map((s) => {
              const ms = medicionesDominio(s.dominio);
              return (
                <section className={css.seccion} key={s.dominio} data-seccion={s.dominio}>
                  <h2 className={css.tituloSeccion}>
                    <Glifo dominio={s.dominio} tamano={12} decorativo /> {t(`dominio.${s.dominio}`)}
                    <Pastilla estado={s.nivel === 'crudo' ? 'normal' : 'esperable'}>
                      {t(`nivel.${s.nivel}`)}
                    </Pastilla>
                  </h2>

                  {s.aviso && <p className={css.avisoSeccion}>{s.aviso}</p>}

                  {s.nivel === 'derivado' ? (
                    <p className={css.texto}>
                      {t(
                        'El destinatario tiene concedido el derivado de este dominio. El informe incluye ese derivado y no los datos que lo sostienen.',
                      )}
                    </p>
                  ) : ms.length === 0 ? (
                    <RegionDato
                      estado="vacio"
                      motivo={t('no hay mediciones trazables de este dominio en la ventana.')}
                    />
                  ) : (
                    <EnvoltorioTabla>
                      <Tabla className={css.tablaValores}>
                        <caption>
                          {t('Valores de {d} con su procedencia completa', {
                            d: t(`dominio.${s.dominio}`),
                          })}
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">{t('Variable')}</th>
                            <th scope="col">{t('Valor')}</th>
                            <th scope="col">{t('Incertidumbre')}</th>
                            <th scope="col">{t('Procedencia')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ms.slice(0, 12).map((m) => {
                            const v = aValorInforme(m);
                            return (
                              <tr key={m.id} data-valor={m.id}>
                                <th scope="row">{v.variable}</th>
                                <td className={css.numero}>
                                  {v.valor === null ? (
                                    <span data-estado="no_medido">
                                      <Glifo estado="no_medido" tamano={9} /> {t('estado.no_medido')}
                                    </span>
                                  ) : (
                                    <>
                                      <span data-dato="valor">{num(v.valor)}</span>{' '}
                                      <span data-dato="unidad">{v.unidad}</span>
                                    </>
                                  )}
                                </td>
                                <td className={css.procedencia}>{v.incertidumbre}</td>
                                <td className={css.procedencia}>
                                  {t('{m} · {i} · {a} · {f}', {
                                    m: v.metodo,
                                    i: v.instrumento,
                                    a: v.autor,
                                    f: fechaLegible(v.fecha),
                                  })}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </Tabla>
                    </EnvoltorioTabla>
                  )}

                  {/* RF-INF-004 y RF-INF-008 · figura con su tabla anexa */}
                  {s.dominio === 'C' && s.nivel === 'crudo' && serieFigura && (
                    <Grafico
                      pregunta={serieFigura.serie.pregunta}
                      preguntaEn="How does measured fat-free mass evolve over this window?"
                      unidad="kg"
                      dominio="C"
                      metodo={serieFigura.metodo}
                      dominioX={rango}
                      dominioY={[45, 60]}
                      alto={190}
                      tabla={{
                        columnas: [
                          { clave: 'fecha', titulo: t('Fecha'), tituloEn: 'Date' },
                          { clave: 'valor', titulo: t('Masa libre de grasa'), tituloEn: 'Fat-free mass', numerica: true },
                          { clave: 'metodo', titulo: t('Método'), tituloEn: 'Method' },
                        ],
                        filas: serieFigura.serie.puntos.map((p) => ({
                          fecha: p.t,
                          valor: p.medicion?.valor ?? null,
                          metodo: p.medicion?.metodo.nombre ?? '',
                        })),
                      }}
                      notaEscala={t('escala declarada, sin truncar')}
                      supuestos={[
                        t('solo mediciones por {m}; DXA, bioimpedancia y antropometría no comparten serie', {
                          m: serieFigura.metodo.nombre,
                        }),
                        t('los días sin medición se dibujan como huecos, no se interpolan'),
                      ]}
                      nombreArchivo="ah-informe-ffm"
                    >
                      {() => (
                        <>
                          <EjeValor unidad="kg" decimales={1} />
                          <EjeTiempo />
                          <MarcaTramada huecos={huecos(serieFigura.serie.puntos)} etiquetar={false} altura="banda" />
                          <SerieLinea puntos={serieFigura.serie.puntos} variableColor="--dom-C" radioMarca={2.5} />
                        </>
                      )}
                    </Grafico>
                  )}
                </section>
              );
            })
          )}

          {/* ---------------- RF-INF-006 · contenido de IA ---------------- */}
          <div className={css.bloqueIa} data-componente="bloque-ia">
            <span className={css.marcaIa}>
              <Glifo estado="esperable" tamano={9} decorativo /> {t('Generado por IA')}
            </span>
            <p className={css.texto}>{ia.texto}</p>
            <ListaDatos
              items={ia.apoyos.map((a, i) => ({ termino: t('Apoyo {n}', { n: i + 1 }), valor: a }))}
            />
            <span className={css.metaNota}>{ETIQUETA_IA}</span>

            {puedeIncluirseComoValidado(ia) ? (
              <>
                <span className={css.validacion} data-validado="true">
                  {t('Validado por {q} ({r}) el {f}', {
                    q: ia.validacion?.por ?? '',
                    r: t(`rol.${ia.validacion?.rol ?? rolActivo}`),
                    f: fechaLegible(ia.validacion?.fecha ?? fecha),
                  })}
                </span>
                <label className={css.casilla}>
                  <input
                    type="checkbox"
                    checked={incluirIa}
                    onChange={(e) => setIncluirIa(e.target.checked)}
                  />
                  {t('incluir este texto en el informe')}
                </label>
              </>
            ) : (
              <div className={`${css.acciones} ${css.noImprimir}`}>
                <Campo
                  etiqueta={t('Quién valida')}
                  value={validador}
                  onChange={(e) => setValidador(e.target.value)}
                  pista={t('nombre y apellidos de la persona que asume el texto')}
                />
                <Boton
                  variante="primario"
                  disabled={validador.trim().length < 4}
                  onClick={() => {
                    setIa(validar(ia, validador.trim(), rolActivo, fecha));
                    setMensaje(t('Texto validado. Solo ahora puede incluirse en el informe.'));
                  }}
                >
                  {t('Validar este texto')}
                </Boton>
                <span className={css.metaNota} data-validado="false">
                  {ETIQUETA_IA_SIN_VALIDAR}
                </span>
              </div>
            )}
          </div>

          {/* ---------------- RF-INF-003 · fuentes excluidas ---------------- */}
          {reparto.excluidas.length > 0 && (
            <Detalle resumen={t('{n} mediciones quedaron fuera del informe', { n: reparto.excluidas.length })}>
              <p className={css.texto}>
                {t(
                  'Ninguna sección de este informe puede sostenerse en una fuente no trazable. Estas mediciones existen en la plataforma y son visibles en su módulo, pero no entran aquí.',
                )}
              </p>
              <Pila>
                {reparto.excluidas.slice(0, 8).map((e) => (
                  <div className={css.excluida} key={e.medicion.id}>
                    <span className={css.numero}>
                      {e.medicion.variable} · {fechaLegible(e.medicion.fechaMedicion)}
                    </span>
                    <span className={css.metaNota}>{e.motivo}</span>
                  </div>
                ))}
              </Pila>
            </Detalle>
          )}

          {/* ---------------- RF-INF-007 · pie permanente ---------------- */}
          <footer className={css.pieInforme} data-componente="pie-informe">
            <span>{pie.naturaleza}</span>
            <span>
              {t('Plataforma {p} · esquema de datos {e}', {
                p: pie.versionPlataforma,
                e: pie.versionEsquema,
              })}
            </span>
            <span>{t('Protocolos aplicados: {l}', { l: pie.protocolos.join(' · ') })}</span>
            <span>
              {t(
                'Datos sintéticos de demostración, generados con semilla fija. No corresponden a ninguna persona real.',
              )}
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
