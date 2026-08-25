import { create } from 'zustand';
import type {
  Dominio,
  NivelAcceso,
  PermisoRegistrado,
  ResolucionPermiso,
  Rol,
} from '../tipos';
import { prohibeCrudoPsico } from '../tipos';
import { t } from '../i18n';

/**
 * RF-KRN-005 · Permisos.
 *
 * Resuelve `nivel(dominio, rol)` y, cuando bloquea, DECLARA el motivo en texto.
 * Nunca devuelve `undefined` ni esconde la seccion: el bloqueo es informacion.
 *
 * Dos clases de bloqueo, visualmente distintas (RF-CON-002):
 *  - `estructural`: no es concedible. La combinacion no existe en el modelo.
 *  - de consentimiento: el titular puede concederlo; hay ruta de solicitud.
 */

export interface EstadoPermisos {
  /** Rol con el que se esta operando la plataforma. */
  rolActivo: Rol;
  /** Titular cuyos datos se estan consultando. */
  titularId: string;
  permisos: PermisoRegistrado[];
  setRolActivo(r: Rol): void;
  setTitular(id: string): void;
  cargar(p: PermisoRegistrado[]): void;
  conceder(p: PermisoRegistrado): void;
  revocar(dominio: Dominio, rol: Rol): void;
  /** Solicitudes de acceso pendientes (RF-CON-009). */
  solicitudes: SolicitudAcceso[];
  solicitar(s: Omit<SolicitudAcceso, 'id' | 'estado'>): void;
  responderSolicitud(id: string, estado: 'concedida' | 'rechazada'): void;
}

export interface SolicitudAcceso {
  id: string;
  titularId: string;
  solicitanteId: string;
  rol: Rol;
  dominio: Dominio;
  nivel: NivelAcceso;
  motivo: string;
  fecha: string;
  estado: 'pendiente' | 'concedida' | 'rechazada';
}

let contadorSolicitud = 0;

export const almacenPermisos = create<EstadoPermisos>((set, get) => ({
  // El medico es el rol con acceso mas transversal: es el que hace visible la
  // vista integrada completa, con el carril psicologico DECLARADO como bloqueado.
  rolActivo: 'medico',
  titularId: '',
  permisos: [],
  solicitudes: [],
  setRolActivo: (rolActivo) => set({ rolActivo }),
  setTitular: (titularId) => set({ titularId }),
  cargar: (permisos) => set({ permisos }),
  conceder(p) {
    // Guarda en tiempo de ejecucion, redundante con la guarda de tipos.
    if (prohibeCrudoPsico(p.dominio, p.rol) && p.nivel === 'crudo') {
      throw new Error(
        'Bloqueo estructural: el dato psicologico crudo no es concedible a entrenador ni a direccion tecnica.',
      );
    }
    set({
      permisos: [...get().permisos.filter((x) => !(x.dominio === p.dominio && x.rol === p.rol)), p],
    });
  },
  revocar(dominio, rol) {
    set({ permisos: get().permisos.filter((x) => !(x.dominio === dominio && x.rol === rol)) });
  },
  solicitar(s) {
    contadorSolicitud += 1;
    set({
      solicitudes: [
        ...get().solicitudes,
        { ...s, id: `sol-${String(contadorSolicitud).padStart(4, '0')}`, estado: 'pendiente' },
      ],
    });
  },
  responderSolicitud(id, estado) {
    set({ solicitudes: get().solicitudes.map((s) => (s.id === id ? { ...s, estado } : s)) });
  },
}));

/**
 * Resolucion pura. Es la funcion que decide, y esta separada del store para
 * poder verificarla en test sin montar React.
 */
export function resolverPermiso(
  permisos: readonly PermisoRegistrado[],
  dominio: Dominio,
  rol: Rol,
  titularId: string,
): ResolucionPermiso {
  // El titular ve siempre sus propios datos crudos.
  if (rol === 'atleta') {
    return { nivel: 'crudo', motivo: t('eres el titular de estos datos'), estructural: false };
  }
  const p = permisos.find((x) => x.dominio === dominio && x.rol === rol);
  const nivel: NivelAcceso = (p?.nivel as NivelAcceso | undefined) ?? 'ninguno';

  if (dominio === 'P' && prohibeCrudoPsico(dominio, rol)) {
    // El techo es `derivado`, y es un techo estructural: no hay ruta de solicitud
    // para subir de ahi, aunque si la hay para pasar de `ninguno` a `derivado`.
    if (nivel === 'ninguno') {
      return {
        nivel: 'ninguno',
        motivo: t(
          'el titular no ha concedido a tu rol la disponibilidad psicológica derivada. El dato crudo no es concedible a tu rol en ningún caso.',
        ),
        estructural: true,
        rutaSolicitud: `/consent?dominio=P&rol=${rol}&nivel=derivado&titular=${titularId}`,
      };
    }
    return {
      nivel: 'derivado',
      motivo: t('psi.bloqueo.estructural'),
      estructural: true,
    };
  }

  if (nivel === 'ninguno') {
    return {
      nivel: 'ninguno',
      motivo: t('el titular no ha concedido acceso a {dominio} para tu rol', {
        dominio: t(`dominio.${dominio}`),
      }),
      estructural: false,
      rutaSolicitud: `/consent?dominio=${dominio}&rol=${rol}&nivel=crudo&titular=${titularId}`,
    };
  }
  if (nivel === 'derivado') {
    return {
      nivel: 'derivado',
      motivo: t('tu rol tiene acceso al derivado consentido, no al dato crudo'),
      estructural: false,
      rutaSolicitud: `/consent?dominio=${dominio}&rol=${rol}&nivel=crudo&titular=${titularId}`,
    };
  }
  return { nivel: 'crudo', motivo: t('acceso concedido por el titular'), estructural: false };
}

/** Hook de consulta. Devuelve la resolucion completa, no solo un booleano. */
export function usePermisos(): {
  rolActivo: Rol;
  titularId: string;
  permisos: PermisoRegistrado[];
  nivel(dominio: Dominio, rol?: Rol): ResolucionPermiso;
  puedeVerCrudo(dominio: Dominio, rol?: Rol): boolean;
} {
  const rolActivo = almacenPermisos((s) => s.rolActivo);
  const titularId = almacenPermisos((s) => s.titularId);
  const permisos = almacenPermisos((s) => s.permisos);

  const nivel = (dominio: Dominio, rol: Rol = rolActivo): ResolucionPermiso =>
    resolverPermiso(permisos, dominio, rol, titularId);

  return {
    rolActivo,
    titularId,
    permisos,
    nivel,
    puedeVerCrudo: (dominio, rol = rolActivo) => nivel(dominio, rol).nivel === 'crudo',
  };
}
