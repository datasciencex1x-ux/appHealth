import {
  Glifo,
  navegar,
  t,
  usePermisos,
  useCamino,
  type ResolucionPermiso,
} from '@ah/kernel';
import { GRUPOS, RUTAS, type DefinicionRuta } from '../rutas';
import css from './Shell.module.css';

/**
 * RF-SHL-001 · Navegacion persistente, agrupada en
 * Contexto · Dominios · Instrumentos · Gobierno del dato.
 *
 * RF-SHL-012 · Una ruta sin permiso NO se oculta: aparece DECLARADA como
 * bloqueada, con su motivo. Esconderla dejaria al profesional sin saber que
 * el dominio existe, que es exactamente lo que §4 prohibe.
 */

const Candado = () => (
  <svg className={css.candado} width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
    <rect x="2.5" y="5.2" width="7" height="5.3" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M4.2 5.2V3.9a1.8 1.8 0 0 1 3.6 0v1.3" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

function EnlaceRuta({
  ruta,
  activa,
  resolucion,
  onNavegar,
}: {
  ruta: DefinicionRuta;
  activa: boolean;
  resolucion: ResolucionPermiso | null;
  onNavegar?(): void;
}) {
  const bloqueada = resolucion !== null && resolucion.nivel === 'ninguno';
  const parcial = resolucion !== null && resolucion.nivel === 'derivado' && ruta.exige?.nivel === 'crudo';

  return (
    <li>
      <a
        className={css.enlaceNav}
        href={ruta.ruta}
        aria-current={activa ? 'page' : undefined}
        data-dominio={ruta.dominio}
        data-bloqueada={bloqueada ? 'true' : undefined}
        data-ruta={ruta.id}
        title={bloqueada || parcial ? resolucion?.motivo : ruta.descripcion}
        onClick={(e) => {
          e.preventDefault();
          navegar(ruta.ruta);
          onNavegar?.();
        }}
      >
        {ruta.dominio ? <Glifo dominio={ruta.dominio} tamano={10} decorativo /> : <span style={{ width: 10 }} />}
        <span className={css.etiquetaNav}>{t(ruta.etiqueta)}</span>
        {(bloqueada || parcial) && <Candado />}
        {bloqueada && <span className="solo-lector">{t('estado.sin_permiso')}</span>}
        {parcial && <span className="solo-lector">{t('solo el derivado consentido')}</span>}
      </a>
    </li>
  );
}

export function Navegacion({ onNavegar, abierta }: { onNavegar?(): void; abierta: boolean }) {
  const camino = useCamino();
  const { nivel } = usePermisos();

  return (
    <nav
      className={css.navegacion}
      data-abierta={abierta ? 'true' : 'false'}
      aria-label={t('Navegación principal')}
      id="navegacion-principal"
    >
      {GRUPOS.map((grupo) => {
        const rutas = RUTAS.filter((r) => r.grupo === grupo.id);
        if (rutas.length === 0) return null;
        return (
          <div className={css.grupoNav} key={grupo.id}>
            <h2 className={css.grupoTitulo}>{t(grupo.etiqueta)}</h2>
            <ul className={css.listaNav}>
              {rutas.map((r) => (
                <EnlaceRuta
                  key={r.id}
                  ruta={r}
                  activa={camino === r.ruta}
                  resolucion={r.exige ? nivel(r.exige.dominio) : null}
                  onNavegar={onNavegar}
                />
              ))}
            </ul>
          </div>
        );
      })}
      <div className={css.grupoNav}>
        <h2 className={css.grupoTitulo}>{t('Sistema')}</h2>
        <ul className={css.listaNav}>
          <li>
            <a
              className={css.enlaceNav}
              href="/kernel-demo"
              aria-current={camino === '/kernel-demo' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navegar('/kernel-demo');
                onNavegar?.();
              }}
            >
              <span style={{ width: 10 }} />
              <span className={css.etiquetaNav}>{t('Demostración del kernel')}</span>
            </a>
          </li>
        </ul>
      </div>
    </nav>
  );
}
