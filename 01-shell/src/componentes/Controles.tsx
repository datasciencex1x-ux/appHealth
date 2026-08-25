import {
  Boton,
  Glifo,
  ROLES,
  Segmentado,
  navegar,
  t,
  usePermisos,
  usePreferencias,
  type Rol,
} from '@ah/kernel';
import { entradaDeRol } from '../rutas';

/**
 * RF-SHL-002 · Selector de rol activo: cambiar de rol lleva a la vista de
 * entrada de ese rol y reevalua todos los permisos.
 * RF-SHL-007 · Densidad y tema, ambos persistidos.
 */

export function ControlesPreferencias() {
  const densidad = usePreferencias((s) => s.densidad);
  const tema = usePreferencias((s) => s.tema);
  const setDensidad = usePreferencias((s) => s.setDensidad);
  const alternarTema = usePreferencias((s) => s.alternarTema);

  return (
    <>
      <Segmentado<'comoda' | 'compacta'>
        etiquetaGrupo={t('Densidad de la interfaz')}
        valor={densidad}
        onCambio={setDensidad}
        opciones={[
          { valor: 'comoda', etiqueta: t('cómoda'), titulo: t('filas y contenedores holgados') },
          { valor: 'compacta', etiqueta: t('compacta'), titulo: t('más datos por pantalla') },
        ]}
      />
      <Boton
        variante="secundario"
        tamano="sm"
        onClick={alternarTema}
        aria-label={t('Cambiar a modo {m}', { m: tema === 'claro' ? t('oscuro') : t('claro') })}
        title={t('la paleta de datos del modo oscuro está calibrada aparte, no invertida')}
      >
        {tema === 'claro' ? '◐' : '◑'}
      </Boton>
    </>
  );
}

export function ConmutadorRol({ onCambio }: { onCambio(r: Rol): void }) {
  const { rolActivo } = usePermisos();
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--e2)' }}>
      <span className="solo-lector">{t('Rol activo')}</span>
      <select
        value={rolActivo}
        onChange={(e) => {
          const r = e.target.value as Rol;
          onCambio(r);
          navegar(entradaDeRol(r));
        }}
        aria-label={t('Rol activo')}
        style={{
          minHeight: 'var(--alto-control)',
          border: '1px solid var(--linea)',
          borderRadius: 'var(--radio-control)',
          background: 'var(--superficie-1)',
          color: 'var(--texto-1)',
          padding: '0 var(--e3)',
          fontSize: 'var(--texto-xs)',
        }}
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {t(`rol.${r}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function BotonPanelIA({ onAbrir, abierto }: { onAbrir(): void; abierto: boolean }) {
  return (
    <Boton
      variante="acento"
      tamano="sm"
      onClick={onAbrir}
      aria-expanded={abierto}
      aria-controls="panel-ia"
      title={t('abrir el orquestador · atajo: tecla i')}
      icono={<Glifo estado="esperable" tamano={10} decorativo />}
    >
      {t('Orquestador')}
    </Boton>
  );
}
