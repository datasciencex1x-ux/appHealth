import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Boton,
  Cajon,
  DefinicionesGlifo,
  DOMINIOS,
  RegionAnuncio,
  almacenPermisos,
  navegar,
  registrarAuditoria,
  repositorioMediciones,
  repositorioPermisos,
  repositorioSujetos,
  suscribirConexion,
  suscribirHistorial,
  t,
  useAnuncio,
  useAplicarPreferencias,
  useCamino,
  useCursorTemporal,
  useParametro,
  usePermisos,
  useSalvaguarda,
  useSujeto,
  type Dominio,
  type Medicion,
  type Rol,
} from '@ah/kernel';
import { RUTAS, entradaDeRol, rutaPorCamino } from '../rutas';
import { BandaAviso, BandaSalvaguarda, BandaSintetica, IndicadorConexion } from './Bandas';
import { CabeceraSujeto, type FrescuraDominio } from './CabeceraSujeto';
import { BotonPanelIA, ConmutadorRol, ControlesPreferencias } from './Controles';
import { CursorGlobal } from './CursorGlobal';
import { Navegacion } from './Navegacion';
import css from './Shell.module.css';

/**
 * RF-SHL-001..012 · Shell.
 *
 * Contenedor persistente. NO contiene logica de dominio ni fixtures de
 * dominio: solo el contexto que todos los modulos comparten. En particular,
 * NO duplica el estado del cursor: lo lee del kernel y lo escribe en el kernel.
 */

export interface ContextoPanelIA {
  /** Pantalla desde la que se abrio el panel. */
  camino: string;
  sujetoId: string | null;
  rango: [string, string];
  fecha: string;
}

export interface PropsShell {
  children: ReactNode;
  /** Contenido del panel del orquestador. Lo inyecta la aplicacion (modulo 15). */
  /**
   * RF-SHL-006 · panel del orquestador, invocable desde cualquier pantalla,
   * lateral y persistente, con memoria del contexto en que se abrio.
   */
  panelIA?(contexto: ContextoPanelIA): ReactNode;
}

export function Shell({ children, panelIA }: PropsShell) {
  useAplicarPreferencias();

  const camino = useCamino();
  const fecha = useCursorTemporal((s) => s.fecha);
  const rango = useCursorTemporal((s) => s.rango);
  const sujetoId = useSujeto((s) => s.sujetoId);
  const sujeto = useSujeto((s) => s.sujeto);
  const seleccionar = useSujeto((s) => s.seleccionar);
  const setSujetos = useSujeto((s) => s.setSujetos);
  const { rolActivo } = usePermisos();
  const activarSalvaguarda = useSalvaguarda((s) => s.activar);
  const desactivarSalvaguarda = useSalvaguarda((s) => s.desactivar);

  const [navAbierta, setNavAbierta] = useState(false);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [contextoPanel, setContextoPanel] = useState<ContextoPanelIA | null>(null);
  const [frescura, setFrescura] = useState<FrescuraDominio[]>([]);
  const [anuncio, anunciar] = useAnuncio();
  const refPrincipal = useRef<HTMLElement>(null);

  /* ---- Suscripciones globales, montadas una sola vez ---------------- */
  useEffect(() => {
    const a = suscribirHistorial();
    const b = suscribirConexion();
    return () => {
      a();
      b();
    };
  }, []);

  /* ---- El sujeto viaja en la URL: los chips de evidencia y el triaje
         navegan con `?sujeto=`, y la shell lo honra. -------------------- */
  const sujetoEnUrl = useParametro('sujeto');
  useEffect(() => {
    if (sujetoEnUrl && sujetoEnUrl !== sujetoId) seleccionar(sujetoEnUrl);
  }, [sujetoEnUrl, sujetoId, seleccionar]);

  /* ---- Carga del catalogo de sujetos ------------------------------- */
  useEffect(() => {
    let vivo = true;
    void repositorioSujetos.listar().then((s) => {
      if (!vivo) return;
      setSujetos(s);
      if (!sujetoId && s[0]) seleccionar(sujetoEnUrl ?? s[0].id);
    });
    return () => {
      vivo = false;
    };
  }, [setSujetos, seleccionar, sujetoId, sujetoEnUrl]);

  /* ---- Permisos y salvaguarda del sujeto en contexto ---------------- */
  useEffect(() => {
    if (!sujetoId) return;
    almacenPermisos.getState().setTitular(sujetoId);
    void repositorioPermisos.listar(sujetoId).then((p) => almacenPermisos.getState().cargar(p));
  }, [sujetoId]);

  useEffect(() => {
    if (!sujeto) return;
    const alerta = sujeto.alertas.find((a) => a.texto.includes('salvaguarda'));
    if (alerta) activarSalvaguarda(alerta.texto, alerta.id, alerta.desde);
    else desactivarSalvaguarda();
  }, [sujeto, activarSalvaguarda, desactivarSalvaguarda]);

  /* ---- Antiguedad del dato por dominio (RF-SHL-004) ---------------- */
  useEffect(() => {
    if (!sujetoId) {
      setFrescura([]);
      return;
    }
    let vivo = true;
    void Promise.all(
      DOMINIOS.map(async (d): Promise<FrescuraDominio> => {
        const m = await repositorioMediciones.consultar({
          sujetoId,
          dominio: d,
          desde: rango[0],
          hasta: rango[1],
        });
        const conValor = m.filter((x) => x.valor !== null && x.origen !== 'agregador');
        const ultima = conValor.reduce<Medicion | null>(
          (mejor, x) => (mejor === null || x.fechaMedicion > mejor.fechaMedicion ? x : mejor),
          null,
        );
        return { dominio: d as Dominio, ultima };
      }),
    ).then((f) => {
      if (vivo) setFrescura(f);
    });
    return () => {
      vivo = false;
    };
  }, [sujetoId, rango]);

  /* ---- El panel de IA recuerda el contexto en que se abrio ---------- */
  const abrirPanel = useCallback(() => {
    setContextoPanel({ camino, sujetoId, rango, fecha });
    setPanelAbierto(true);
  }, [camino, sujetoId, rango, fecha]);

  /* ---- RF-SHL-011 · atajos de teclado ------------------------------ */
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      const destino = e.target as HTMLElement | null;
      const escribiendo =
        destino !== null &&
        (destino.tagName === 'INPUT' ||
          destino.tagName === 'TEXTAREA' ||
          destino.tagName === 'SELECT' ||
          destino.isContentEditable);
      if (escribiendo || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        abrirPanel();
      }
    };
    document.addEventListener('keydown', alTecla);
    return () => document.removeEventListener('keydown', alTecla);
  }, [abrirPanel]);

  /* ---- Auditoria de consulta por ruta ------------------------------- */
  useEffect(() => {
    if (!sujetoId) return;
    const definicion = rutaPorCamino(camino);
    if (!definicion) return;
    registrarAuditoria({
      titularId: sujetoId,
      actorId: `usuario-${rolActivo}`,
      actorRol: rolActivo,
      tipo: 'consulta',
      dominio: definicion.dominio,
      detalle: t('consulta de {vista}', { vista: t(definicion.etiqueta) }),
      fecha,
    });
  }, [camino, sujetoId, rolActivo, fecha]);

  const tituloRuta = useMemo(() => rutaPorCamino(camino)?.etiqueta ?? '', [camino]);

  useEffect(() => {
    document.title = tituloRuta ? `${t(tituloRuta)} · ${t('app.nombre')}` : t('app.nombre');
  }, [tituloRuta]);

  const cambiarRol = (r: Rol) => {
    almacenPermisos.getState().setRolActivo(r);
    anunciar(t('rol activo: {r}', { r: t(`rol.${r}`) }));
  };

  return (
    <div className={css.marco}>
      <DefinicionesGlifo />
      <a className="salto-contenido" href="#contenido">
        {t('Saltar al contenido')}
      </a>

      <div className={css.bandas}>
        <BandaAviso />
        <BandaSintetica />
        <BandaSalvaguarda />
        <IndicadorConexion />

        <header className={css.cabecera}>
          <div className={css.filaSuperior}>
            <Boton
              className={css.botonNav}
              variante="secundario"
              tamano="sm"
              aria-expanded={navAbierta}
              aria-controls="navegacion-principal"
              onClick={() => setNavAbierta((v) => !v)}
            >
              ☰<span className="solo-lector"> {t('Navegación')}</span>
            </Boton>

            <a
              className={css.marca}
              href={entradaDeRol(rolActivo)}
              onClick={(e) => {
                e.preventDefault();
                navegar(entradaDeRol(rolActivo));
              }}
            >
              <span className={css.marcaPunto} aria-hidden="true" />
              {t('app.nombre')}
              <span className={css.marcaLema}>{t('app.lema')}</span>
            </a>

            <span className={css.crece} />

            <div className={css.controles}>
              <CursorGlobal anunciar={anunciar} />
              <ConmutadorRol onCambio={cambiarRol} />
              <ControlesPreferencias />
              <BotonPanelIA onAbrir={abrirPanel} abierto={panelAbierto} />
            </div>
          </div>

          <CabeceraSujeto frescura={frescura} />
        </header>
      </div>

      <div className={css.cuerpo}>
        <button
          type="button"
          className={css.veloNav}
          data-abierta={navAbierta ? 'true' : 'false'}
          aria-label={t('Cerrar la navegación')}
          onClick={() => setNavAbierta(false)}
        />
        <Navegacion abierta={navAbierta} onNavegar={() => setNavAbierta(false)} />
        <main className={css.principal} id="contenido" ref={refPrincipal} tabIndex={-1}>
          {children}
        </main>
      </div>

      {panelIA && (
        <Cajon
          abierto={panelAbierto}
          onCerrar={() => setPanelAbierto(false)}
          etiqueta={t('Orquestador transversal')}
          titulo={
            <span style={{ fontFamily: 'var(--fuente-display)', fontWeight: 700 }}>
              {t('Orquestador')}
            </span>
          }
        >
          <div id="panel-ia">
            {contextoPanel ? panelIA(contextoPanel) : null}
          </div>
        </Cajon>
      )}

      <RegionAnuncio mensaje={anuncio} />
    </div>
  );
}

export { RUTAS };
