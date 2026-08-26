import { useMemo, useState } from 'react';
import {
  Boton,
  ChipEvidencia,
  Glifo,
  Pastilla,
  RegionDato,
  Tarjeta,
  fechaLegible,
  horaLegible,
  navegar,
  soloDia,
  t,
  ultimaConValor,
  useConexion,
  useCursorTemporal,
  useMediciones,
  useSalvaguarda,
  useSujeto,
} from '@ah/kernel';
import { RecordatorioVisibilidad } from '@ah/psicologia';
import css from './Atleta.module.css';

/**
 * Bloque 04 · Inicio del atleta.
 *
 * Movil primero, baja densidad, una sola columna. Lo que toca hoy y nada mas.
 *
 * RF-ATL-009 y ANTI-REQUISITOS respetados: sin rachas, sin insignias, sin felicitaciones
 * por buen animo, sin emojis de humor y sin ninguna puntuacion compuesta que
 * resuma a la persona en un numero.
 */

interface Comida {
  id: string;
  nombre: string;
  momento: string;
  detalle: string;
}

const COMIDAS: Comida[] = [
  { id: 'c1', nombre: 'Desayuno', momento: '07:30', detalle: 'avena con leche y plátano' },
  { id: 'c2', nombre: 'Media mañana', momento: '11:00', detalle: 'yogur natural con frutos rojos' },
  { id: 'c3', nombre: 'Antes de entrenar', momento: '16:30', detalle: 'sémola con leche' },
  { id: 'c4', nombre: 'Después de entrenar', momento: '19:15', detalle: 'batido de proteína y avena' },
  { id: 'c5', nombre: 'Cena', momento: '21:00', detalle: 'pescado al horno con puré' },
];

export function PaginaAtleta() {
  const sujeto = useSujeto((s) => s.sujeto);
  const sujetoId = useSujeto((s) => s.sujetoId);
  const fecha = useCursorTemporal((s) => s.fecha);
  const salvaguardaActiva = useSalvaguarda((s) => s.activa);
  const via = useSalvaguarda((s) => s.via);
  const cola = useConexion((s) => s.cola);
  const enLinea = useConexion((s) => s.enLinea);

  const [hechas, setHechas] = useState<Set<string>>(new Set());
  const [avisoPsico, setAvisoPsico] = useState(false);

  const registros = useMediciones({ sujetoId, dominio: 'R', nivelRequerido: 'derivado' });

  const deHoy = useMemo(
    () => registros.mediciones.filter((m) => soloDia(m.fechaMedicion) === soloDia(fecha)),
    [registros.mediciones, fecha],
  );

  const srpeHoy = ultimaConValor(deHoy.filter((m) => m.variable === 'srpe'));
  const bienestarHoy = ultimaConValor(deHoy.filter((m) => m.variable === 'bienestar'));
  const cargaHoy = deHoy.find((m) => m.variable === 'carga_externa');

  const sinRegistrarNada = srpeHoy === null && bienestarHoy === null && cola.length === 0;
  const primeraVez = registros.mediciones.length === 0;

  if (!sujeto) {
    return <RegionDato estado="vacio" titulo={t('Inicio del atleta')} motivo={t('selecciona un atleta.')} />;
  }

  /* RF-ATL-010 · primera vez: se explica antes de pedir nada */
  if (primeraVez) {
    return (
      <div className={css.pagina}>
        <RegionDato
          estado="primera_vez"
          titulo={t('Antes de empezar')}
          queSeMide={t(
            'Cada día se registran cuatro cosas: cuánto te costó la sesión, cuánto duró, cómo dormiste y cómo te encuentras. Nada más.',
          )}
          paraQue={[
            t('que quien te entrena vea la carga real, y no la que estaba planificada'),
            t('que un cambio en tu descanso se vea antes de que se convierta en un problema'),
            t('que tú puedas mirar tu propio histórico cuando quieras'),
          ]}
          accion={{ texto: t('Empezar el primer registro'), ruta: '/registro' }}
        />
      </div>
    );
  }

  return (
    <div className={css.pagina}>
      <div className={css.saludo}>
        <h1 className={css.titulo}>{t('Hoy')}</h1>
        <span className={css.fecha}>{fechaLegible(fecha)}</span>
      </div>

      {/* RF-ATL-004 · con salvaguarda activa: ni un objetivo numérico */}
      {salvaguardaActiva && (
        <section className={css.salvaguarda} data-componente="salvaguarda-atleta">
          <span className={css.tituloSalvaguarda}>
            <Glifo dominio="P" tamano={13} decorativo /> {t('Sin objetivos numéricos por ahora')}
          </span>
          <p className={css.texto}>
            {t(
              'Esta aplicación no te va a mostrar objetivos de peso, de grasa corporal ni de calorías. Sigue registrando lo de cada día si quieres; las metas numéricas no están.',
            )}
          </p>
          <p className={css.texto}>
            {t('Si quieres hablar con alguien')}: <strong>{via.titulo}</strong>
          </p>
          <span className={css.telefono}>{via.telefono}</span>
          <span className={css.estadoDetalle}>
            {via.entidad} · {via.horario}
          </span>
        </section>
      )}

      {/* RF-ATL-002 · estado propio en lenguaje llano, sin puntuación compuesta */}
      <section className={css.estado} data-componente="estado-propio">
        <p className={css.estadoTexto}>
          {srpeHoy === null && cargaHoy === undefined
            ? t('Todavía no has registrado la sesión de hoy.')
            : cargaHoy?.ausenciaDeclarada
              ? t('Hoy quedó registrado como día sin carga externa medible: {m}.', {
                  m: cargaHoy.ausenciaDeclarada.motivo,
                })
              : t('Hoy tienes la sesión registrada.')}
        </p>
        <p className={css.estadoDetalle}>
          {bienestarHoy === null
            ? t('Falta el bienestar de esta mañana.')
            : t('Registraste tu bienestar a las {h}.', { h: horaLegible(bienestarHoy.fechaMedicion) })}
        </p>
        {/*
          No hay nota global, ni semáforo del propio atleta, ni comparación con
          otras personas. El estado se cuenta con frases, no con un número.
        */}
      </section>

      {/* RF-ATL-001 · qué toca hoy */}
      <section className={css.bloque} data-componente="hoy">
        <h2 className={css.tituloBloque}>
          <Glifo dominio="R" tamano={11} decorativo /> {t('Tu sesión')}
        </h2>
        <p className={css.texto}>
          {t('Series de 400 m a ritmo de competición, con recuperación completa. Calentamiento de 20 min.')}
        </p>
        <a
          className={css.enlaceGrande}
          data-principal="true"
          href="/registro"
          onClick={(e) => {
            e.preventDefault();
            navegar('/registro');
          }}
        >
          {t('Registrar la sesión')}
          <span aria-hidden="true">→</span>
        </a>
      </section>

      {/* RF-ATL-003 · comidas marcables y pauta de hidratación */}
      <section className={css.bloque} data-componente="comidas">
        <h2 className={css.tituloBloque}>
          <Glifo dominio="C" tamano={11} decorativo /> {t('Tus comidas de hoy')}
        </h2>
        {COMIDAS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={css.tarea}
            data-hecha={hechas.has(c.id) ? 'true' : 'false'}
            data-comida={c.id}
            aria-pressed={hechas.has(c.id)}
            onClick={() =>
              setHechas((prev) => {
                const s = new Set(prev);
                if (s.has(c.id)) s.delete(c.id);
                else s.add(c.id);
                return s;
              })
            }
          >
            <span className={css.casilla} aria-hidden="true">
              {hechas.has(c.id) ? '✓' : ''}
            </span>
            <span>
              <span className={css.nombreTarea}>
                {c.nombre} · {c.momento}
              </span>
              <span className={css.detalleTarea}>{c.detalle}</span>
            </span>
          </button>
        ))}
        {/* Con salvaguarda activa NO se muestra ninguna cifra de kcal ni macros */}
        {!salvaguardaActiva && (
          <p className={css.estadoDetalle}>
            {t('El plan de hoy lo preparó tu nutricionista. Si algo no encaja, díselo.')}
          </p>
        )}

        <div className={css.hidratacion} data-componente="hidratacion">
          <strong>{t('Hidratación')}</strong>
          <span>
            {t(
              '500 mL en la hora previa a entrenar y 150 a 250 mL cada 20 min durante la sesión. Después, bebe según sed a lo largo de la tarde.',
            )}
          </span>
        </div>
      </section>

      {/* RF-ATL-007 · recordatorio de visibilidad ANTES del registro psicológico */}
      <section className={css.bloque} data-componente="psicologico">
        <h2 className={css.tituloBloque}>
          <Glifo dominio="P" tamano={11} decorativo /> {t('Cómo estás')}
        </h2>
        {avisoPsico ? (
          <>
            <RecordatorioVisibilidad consentimiento={{ concedido: true, vigenteHasta: null }} />
            <a
              className={css.enlaceGrande}
              data-principal="true"
              href="/registro"
              onClick={(e) => {
                e.preventDefault();
                navegar('/registro?modo=psicologico');
              }}
            >
              {t('Entendido, continuar')}
              <span aria-hidden="true">→</span>
            </a>
          </>
        ) : (
          <>
            <p className={css.texto}>
              {t('Dos escalas y ya está. Menos de treinta segundos.')}
            </p>
            <Boton variante="secundario" tamano="lg" ancho onClick={() => setAvisoPsico(true)}>
              {t('Registrar cómo estoy')}
            </Boton>
          </>
        )}
      </section>

      {/* RF-ATL-008 · lo registrado sin conexión, visible para el atleta */}
      {(cola.length > 0 || !enLinea) && (
        <section className={css.cola} data-componente="cola-atleta">
          <strong>
            <Glifo estado="insuficiente" tamano={10} decorativo />{' '}
            {t('{n} registro(s) esperando conexión', { n: cola.length })}
          </strong>
          {cola.map((e) => (
            <span key={e.id}>
              {e.medicion.variable} · {t('lo registraste a las {h}', { h: horaLegible(e.medicion.fechaMedicion) })}
            </span>
          ))}
          <span>{t('Se enviarán con esa misma hora en cuanto vuelva la red.')}</span>
        </section>
      )}

      {sinRegistrarNada && (
        <RegionDato
          estado="vacio"
          motivo={t('Hoy todavía no hay nada registrado. Cuando quieras.')}
          accion={{ texto: t('Registrar ahora'), ruta: '/registro' }}
        />
      )}

      {/* RF-ATL-006 · acceso propio a auditoría y consentimiento */}
      <Tarjeta titulo={t('Tus datos')} nivelTitulo={2} tono="hundida">
        <div className={css.acciones}>
          <a
            className={css.enlaceGrande}
            href="/consent"
            onClick={(e) => {
              e.preventDefault();
              navegar('/consent');
            }}
          >
            {t('Quién puede ver qué')}
            <span aria-hidden="true">→</span>
          </a>
          <a
            className={css.enlaceGrande}
            href="/consent?panel=auditoria"
            onClick={(e) => {
              e.preventDefault();
              navegar('/consent?panel=auditoria');
            }}
          >
            {t('Quién ha mirado tus datos')}
            <span aria-hidden="true">→</span>
          </a>
        </div>
        <div style={{ display: 'flex', gap: 'var(--e2)', flexWrap: 'wrap' }}>
          <Pastilla estado="normal">{t('puedes revocar cualquier permiso en un clic')}</Pastilla>
          <ChipEvidencia chip={{ etiqueta: t('mi histórico completo'), ruta: '/firma' }} />
        </div>
      </Tarjeta>
    </div>
  );
}
