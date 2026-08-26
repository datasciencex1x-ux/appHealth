import { useState } from 'react';
import {
  Boton,
  Campo,
  Detalle,
  EnvoltorioTabla,
  Formula,
  Glifo,
  ListaDatos,
  Pastilla,
  Pila,
  RegionDato,
  Tabla,
  Tarjeta,
  ValorMedido,
  intervalo,
  num,
  t,
  unidadLegible,
  type Medicion,
} from '@ah/kernel';
// RF-NUT-017 · el nivel AIS lleva forma y posicion propias, no solo color.
import { FORMA_AIS, calcularTasaSudoracion, puedeAsignarse } from '../dominio';
import type { Macros, NivelAis, Platillo, Suplemento } from '../tipos';
import { etiquetaFuente } from '../datos';
import css from './Plan.module.css';

/* ================================================================== */
/* 07 · c · Alimentos y platillos (RF-NUT-013 a RF-NUT-015)            */
/* ================================================================== */

export function Alimentos({
  platillos,
  onEditar,
  salvaguardaActiva,
}: {
  platillos: Platillo[];
  onEditar(id: string, macros: Macros): void;
  salvaguardaActiva: boolean;
}) {
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Macros>({ kcal: 0, proteina: 0, carbohidrato: 0, grasa: 0 });

  return (
    <Tarjeta
      titulo={t('Alimentos y platillos')}
      subtitulo={t(
        'Cada platillo declara de dónde procede su composición. Editarlo lo desliga de la tabla de origen y lo marca como local de forma permanente.',
      )}
      dominio="C"
      nivelTitulo={3}
    >
      <EnvoltorioTabla>
        <Tabla>
          <caption>
            {t('Base de platillos por porción, con su fuente de composición y su marca de edición local.')}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t('Platillo')}</th>
              <th scope="col">{t('Porción')}</th>
              <th scope="col" data-numerico="true">
                kcal
              </th>
              <th scope="col" data-numerico="true">
                {t('Proteína')} (g)
              </th>
              <th scope="col" data-numerico="true">
                {t('Hidrato')} (g)
              </th>
              <th scope="col" data-numerico="true">
                {t('Grasa')} (g)
              </th>
              <th scope="col">{t('Fuente de composición')}</th>
              <th scope="col">{t('Acción')}</th>
            </tr>
          </thead>
          <tbody>
            {platillos.map((p) => (
              <tr key={p.id} data-platillo-fila={p.id}>
                <th scope="row">
                  {p.nombre}
                  {p.editadoLocalmente && (
                    <>
                      {' '}
                      <Pastilla estado="atencion" titulo={t('ya no hereda la tabla de composición de origen')}>
                        {t('local')}
                      </Pastilla>
                    </>
                  )}
                </th>
                <td>{p.porcion}</td>
                {editando === p.id ? (
                  <>
                    {(['kcal', 'proteina', 'carbohidrato', 'grasa'] as const).map((k) => (
                      <td key={k} data-numerico="true">
                        <Campo
                          etiqueta={k}
                          type="number"
                          value={borrador[k]}
                          onChange={(e) => setBorrador({ ...borrador, [k]: Number(e.target.value) })}
                        />
                      </td>
                    ))}
                  </>
                ) : (
                  <>
                    <td data-numerico="true">{salvaguardaActiva ? '—' : num(p.macros.kcal, 0)}</td>
                    <td data-numerico="true">{num(p.macros.proteina, 0)}</td>
                    <td data-numerico="true">{num(p.macros.carbohidrato, 0)}</td>
                    <td data-numerico="true">{num(p.macros.grasa, 0)}</td>
                  </>
                )}
                <td data-fuente={p.fuente.tipo}>{etiquetaFuente(p.fuente)}</td>
                <td>
                  {editando === p.id ? (
                    <Pila>
                      <Boton
                        variante="acento"
                        tamano="sm"
                        onClick={() => {
                          onEditar(p.id, borrador);
                          setEditando(null);
                        }}
                      >
                        {t('accion.guardar')}
                      </Boton>
                      <Boton variante="sutil" tamano="sm" onClick={() => setEditando(null)}>
                        {t('accion.cancelar')}
                      </Boton>
                    </Pila>
                  ) : (
                    <Boton
                      variante="sutil"
                      tamano="sm"
                      onClick={() => {
                        setEditando(p.id);
                        setBorrador(p.macros);
                      }}
                    >
                      {t('Editar composición')}
                    </Boton>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      </EnvoltorioTabla>

      <p className={css.aviso}>
        <Glifo estado="atencion" tamano={11} decorativo />{' '}
        {t(
          'Un platillo editado localmente deja de reflejar la tabla nacional, USDA o la etiqueta de la que provenía. La marca no se puede retirar: quien lea el plan tiene derecho a saber que ese valor lo introdujo una persona.',
        )}
      </p>
    </Tarjeta>
  );
}

/* ================================================================== */
/* 07 · d · Hidratación y suplementos (RF-NUT-016 a RF-NUT-018)        */
/* ================================================================== */

export function Hidratacion({
  pesoPre,
  pesoPost,
  ingesta,
  duracionMin,
  suplementos,
  onAsignar,
}: {
  pesoPre: Medicion | null;
  pesoPost: Medicion | null;
  ingesta: Medicion | null;
  duracionMin: number | null;
  suplementos: Suplemento[];
  onAsignar(id: string): void;
}) {
  const tasa = calcularTasaSudoracion(pesoPre, pesoPost, ingesta, duracionMin);
  const niveles: NivelAis[] = ['A', 'B', 'C', 'D'];

  return (
    <div className={css.seccion}>
      <Tarjeta
        titulo={t('Tasa de sudoración y reposición')}
        subtitulo={t('Calculada a partir del peso antes y después de la sesión y del líquido ingerido durante ella.')}
        dominio="C"
        nivelTitulo={3}
      >
        {tasa.tipo === 'faltan_entradas' ? (
          <RegionDato
            estado="parcial"
            titulo={t('Tasa de sudoración')}
            faltan={tasa.faltan}
            motivo={t('sin estas entradas la tasa no se calcula ni se estima.')}
          >
            <Formula>{tasa.formula}</Formula>
          </RegionDato>
        ) : (
          <>
            <div className={css.tarjetasRequerimiento}>
              <div className={css.bloqueValor} data-bloque="tasa">
                <span className={css.etiquetaBloque}>{t('tasa de sudoración')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(tasa.tasa.valor, 0)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    {unidadLegible('mL/h')}
                  </span>
                </span>
                <span className={css.intervaloBloque} data-dato="ic95">
                  {t('IC 95 %')}{' '}
                  {intervalo([tasa.tasa.valor - 1.96 * tasa.tasa.u, tasa.tasa.valor + 1.96 * tasa.tasa.u], 0)}
                </span>
              </div>
              <div className={css.bloqueValor} data-bloque="reposicion">
                <span className={css.etiquetaBloque}>{t('porcentaje de reposición')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(tasa.porcentajeReposicion.valor, 0)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    %
                  </span>
                </span>
                <span className={css.intervaloBloque} data-dato="ic95">
                  {t('IC 95 %')}{' '}
                  {intervalo(
                    [
                      tasa.porcentajeReposicion.valor - 1.96 * tasa.porcentajeReposicion.u,
                      tasa.porcentajeReposicion.valor + 1.96 * tasa.porcentajeReposicion.u,
                    ],
                    0,
                  )}
                </span>
              </div>
              <div className={css.bloqueValor} data-bloque="perdida">
                <span className={css.etiquetaBloque}>{t('pérdida estimada')}</span>
                <span className={css.cifraBloque} data-dato="valor">
                  {num(tasa.perdida.valor, 0)}
                  <span className={css.unidadBloque} data-dato="unidad">
                    {unidadLegible('mL')}
                  </span>
                </span>
              </div>
            </div>
            <Detalle resumen={t('fórmula, entradas y supuestos')}>
              <Formula>{tasa.formula}</Formula>
              <ListaDatos
                items={[
                  { termino: t('peso antes'), valor: <ValorMedido medicion={pesoPre} tamano="sm" mostrarMetodo={false} /> },
                  { termino: t('peso después'), valor: <ValorMedido medicion={pesoPost} tamano="sm" mostrarMetodo={false} /> },
                  { termino: t('líquido ingerido'), valor: <ValorMedido medicion={ingesta} tamano="sm" mostrarMetodo={false} /> },
                  { termino: t('duración'), valor: duracionMin === null ? t('estado.no_medido') : `${duracionMin} min` },
                ]}
              />
              <ul>
                {tasa.supuestos.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Detalle>
          </>
        )}
      </Tarjeta>

      <Tarjeta
        titulo={t('Suplementación · marco AIS')}
        subtitulo={t(
          'El nivel tiene forma y posición propias, además de color. Los grupos C y D se muestran con su ausencia de evidencia escrita al lado, no se ocultan.',
        )}
        dominio="C"
        nivelTitulo={3}
      >
        <div className={css.suplementos}>
          {niveles.map((nivel) => {
            const lista = suplementos.filter((s) => s.nivel === nivel);
            if (lista.length === 0) return null;
            return (
              <section className={css.grupoAis} key={nivel} data-grupo-ais={nivel}>
                <header className={css.cabeceraAis}>
                  <span className={css.letraAis} data-nivel={nivel} aria-hidden="true">
                    <span>{nivel}</span>
                  </span>
                  <div>
                    <h4 className={css.nombreSuplemento}>
                      {t('Grupo {n}', { n: nivel })}
                    </h4>
                    <p className={css.evidenciaSuplemento}>{FORMA_AIS[nivel].etiqueta}</p>
                  </div>
                </header>
                {lista.map((s) => (
                  <article className={css.suplemento} key={s.id} data-suplemento={s.id} data-bloqueado={s.bloqueado ? 'true' : 'false'}>
                    <div>
                      <p className={css.nombreSuplemento}>{s.nombre}</p>
                      {/* RF-NUT-018 · la ausencia de evidencia se ESCRIBE al lado */}
                      <p className={css.evidenciaSuplemento}>{s.evidencia}</p>
                      <p className={css.fuenteCatalogo}>{s.fuente}</p>
                      {s.alertaAntidopaje && (
                        <p className={css.alertaDopaje} role="alert">
                          <Glifo estado="riesgo" tamano={11} decorativo /> {s.alertaAntidopaje}
                        </p>
                      )}
                    </div>
                    <Boton
                      variante={s.bloqueado ? 'peligro' : 'secundario'}
                      tamano="sm"
                      disabled={!puedeAsignarse(s.nivel)}
                      aria-disabled={!puedeAsignarse(s.nivel)}
                      onClick={() => onAsignar(s.id)}
                      title={
                        puedeAsignarse(s.nivel)
                          ? t('asignar al plan del atleta')
                          : t('asignación bloqueada: sustancia del grupo D')
                      }
                    >
                      {puedeAsignarse(s.nivel) ? t('Asignar') : t('Bloqueado')}
                    </Boton>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      </Tarjeta>
    </div>
  );
}
