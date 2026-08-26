import { KernelDemo } from '@ah/kernel/demo';
import { RegionDato, t, useCamino, usePermisos } from '@ah/kernel';
import { Shell, entradaDeRol, rutaPorCamino } from '@ah/shell';
import { PaginaEstados } from '@ah/estados';
import { PaginaFirma } from '@ah/firma';
import { PaginaComposicion } from '@ah/composicion';
import { PaginaPlan } from '@ah/plan';
import { PaginaTriaje } from '@ah/triaje';
import { PaginaRendimiento } from '@ah/rendimiento';
import { PaginaClinica } from '@ah/clinica';
import { PaginaPsicologia } from '@ah/psicologia';
import { PaginaAtleta } from '@ah/atleta';
import { PaginaRegistro } from '@ah/registro';
import { PaginaDispositivos } from '@ah/dispositivos';
import { PaginaConsentimiento } from '@ah/consentimiento';
import { PaginaInforme } from '@ah/informe';
import { PanelIA } from '@ah/ia';

/**
 * Composicion de la aplicacion: la shell mas el modulo que corresponde a la
 * ruta activa. La shell no conoce los modulos; los modulos no conocen la shell.
 */
function Contenido() {
  const camino = useCamino();
  const { rolActivo } = usePermisos();

  if (camino === '/kernel-demo') return <KernelDemo />;
  if (camino === '/estados') return <PaginaEstados />;
  if (camino === '/firma') return <PaginaFirma />;
  if (camino === '/comp') return <PaginaComposicion />;
  if (camino === '/plan') return <PaginaPlan />;
  if (camino === '/triaje') return <PaginaTriaje />;
  if (camino === '/rend') return <PaginaRendimiento />;
  if (camino === '/clin') return <PaginaClinica />;
  if (camino === '/psi') return <PaginaPsicologia />;
  if (camino === '/atleta') return <PaginaAtleta />;
  if (camino === '/registro') return <PaginaRegistro />;
  if (camino === '/disp') return <PaginaDispositivos />;
  if (camino === '/consent') return <PaginaConsentimiento />;
  if (camino === '/informe') return <PaginaInforme />;

  const definicion = rutaPorCamino(camino);
  if (!definicion) {
    return (
      <RegionDato
        estado="vacio"
        titulo={t('Esta ruta no existe')}
        motivo={t('La dirección no corresponde a ninguna vista de la plataforma.')}
        accion={{ texto: t('Ir a mi vista de entrada'), ruta: entradaDeRol(rolActivo) }}
      />
    );
  }

  return (
    <RegionDato
      estado="vacio"
      titulo={t(definicion.etiqueta)}
      motivo={t(definicion.descripcion)}
    />
  );
}

export function App() {
  return (
    <Shell panelIA={(contexto) => <PanelIA contexto={contexto} />}>
      <Contenido />
    </Shell>
  );
}
