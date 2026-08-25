import {
  UMBRAL_CADUCIDAD,
  bandaIndividual,
  clasificar,
  clasificarContraBanda,
  estaCaducado,
  rangoDe,
  repositorioMediciones,
  repositorioPermisos,
  resolverPermiso,
  soloDia,
  ultimaConValor,
  type DerivadoPsicologico,
  type Dominio,
  type EstadoSemantico,
  type Medicion,
  type Rol,
  type Sujeto,
} from '@ah/kernel';
import {
  calcularNecesidad,
  diasDesde,
  type CeldaDominio,
  type CeldaPsicologica,
  type FilaTriaje,
} from './criterio';

/**
 * Construccion de una fila de triaje.
 *
 * El acceso a los datos pasa por los repositorios del kernel; este modulo no
 * conoce ninguna fixture. La resolucion de permisos se hace POR SUJETO, porque
 * el consentimiento es del titular y puede diferir entre atletas.
 */

/**
 * Variable que representa a cada dominio en el triaje.
 *
 * Se eligen las que TIENEN un criterio de clasificacion declarado: un rango de
 * referencia con fuente (C y K) o una banda derivada del propio sujeto (R).
 * Clasificar una variable sin criterio marcaria a todo el grupo como «dato
 * insuficiente» y convertiria una carencia de la plataforma en una senal
 * clinica falsa.
 */
const VARIABLE_PRINCIPAL: Record<'C' | 'R' | 'K', string> = {
  C: 'disponibilidad_energetica',
  R: 'rmssd',
  K: 'ferritina',
};

const NIVEL_A_DERIVADO: Record<number, DerivadoPsicologico> = { 1: 'verde', 2: 'ambar', 3: 'rojo' };

export async function construirFila(
  sujeto: Sujeto,
  rol: Rol,
  rango: [string, string],
  hoy: string,
): Promise<FilaTriaje> {
  const permisos = await repositorioPermisos.listar(sujeto.id);

  const celdas = {} as Record<'C' | 'R' | 'K', CeldaDominio>;
  const dominiosSinDato: Dominio[] = [];

  for (const d of ['C', 'R', 'K'] as const) {
    const resolucion = resolverPermiso(permisos, d, rol, sujeto.id);
    if (resolucion.nivel === 'ninguno') {
      celdas[d] = {
        dominio: d,
        estado: null,
        ultima: null,
        diasDesde: null,
        caducado: false,
        motivoBloqueo: resolucion.motivo,
      };
      continue;
    }
    const mediciones = await repositorioMediciones.consultar({
      sujetoId: sujeto.id,
      dominio: d,
      variable: VARIABLE_PRINCIPAL[d],
      desde: rango[0],
      hasta: rango[1],
    });
    const utiles = mediciones.filter((m) => m.origen !== 'agregador');
    const ultima = ultimaConValor(utiles);
    if (ultima === null) dominiosSinDato.push(d);

    celdas[d] = {
      dominio: d,
      estado: await estadoDe(d, ultima, sujeto, utiles, hoy),
      ultima,
      diasDesde: diasDesde(ultima?.fechaMedicion ?? null, hoy),
      caducado: ultima !== null && estaCaducado(ultima.fechaMedicion, hoy, UMBRAL_CADUCIDAD[d]),
    };
  }

  const psico = await construirCeldaPsicologica(sujeto, rol, rango, hoy, permisos);
  if (psico.clase === 'no_medido') dominiosSinDato.push('P');

  const salvaguardaActiva = sujeto.alertas.some((a) => a.texto.includes('salvaguarda'));
  const { necesidad, aportaciones } = calcularNecesidad(celdas, psico, salvaguardaActiva);

  return { sujeto, celdas, psico, necesidad, aportaciones, salvaguardaActiva, dominiosSinDato };
}

async function estadoDe(
  d: 'C' | 'R' | 'K',
  ultima: Medicion | null,
  sujeto: Sujeto,
  serie: readonly Medicion[],
  hoy: string,
): Promise<EstadoSemantico> {
  if (ultima === null || ultima.valor === null) return 'no_medido';
  if (ultima.confianza === 'baja') return 'insuficiente';

  if (d === 'R') {
    // RF-REN-005 · la referencia del RMSSD es el histórico del PROPIO sujeto,
    // no una población. La banda declara cuántos días la sostienen.
    const puntos = serie
      .slice()
      .sort((a, b) => a.fechaMedicion.localeCompare(b.fechaMedicion))
      .map((m) => ({ t: soloDia(m.fechaMedicion), medicion: m, interpolado: false as const }));
    const banda = bandaIndividual(puntos, { ventanaDias: 30, k: 1 });
    return clasificarContraBanda(ultima.valor, banda, hoy);
  }

  const rango = rangoDe(ultima.variable, { sexo: sujeto.sexo, preferirDeportiva: true });
  // Sin criterio declarado no se afirma normalidad NI se marca como sospechoso.
  if (!rango) return 'insuficiente';
  return clasificar(ultima.valor, rango, { confianza: ultima.confianza });
}

async function construirCeldaPsicologica(
  sujeto: Sujeto,
  rol: Rol,
  rango: [string, string],
  hoy: string,
  permisos: Awaited<ReturnType<typeof repositorioPermisos.listar>>,
): Promise<CeldaPsicologica> {
  const resolucion = resolverPermiso(permisos, 'P', rol, sujeto.id);
  if (resolucion.nivel === 'ninguno') {
    return { clase: 'sin_permiso', motivo: resolucion.motivo, rutaSolicitud: resolucion.rutaSolicitud };
  }

  const mediciones = await repositorioMediciones.consultar({
    sujetoId: sujeto.id,
    dominio: 'P',
    // Solo el derivado consentido. Ni siquiera se consultan los items crudos.
    variable: 'disponibilidad_psicologica',
    desde: rango[0],
    hasta: rango[1],
  });
  const ultima = ultimaConValor(mediciones);
  if (ultima === null || ultima.valor === null) return { clase: 'no_medido' };

  const nivel = NIVEL_A_DERIVADO[ultima.valor];
  if (!nivel) return { clase: 'no_medido' };

  return {
    clase: 'derivado',
    nivel,
    diasDesde: diasDesde(ultima.fechaMedicion, hoy) ?? 0,
    caducado: estaCaducado(ultima.fechaMedicion, hoy, UMBRAL_CADUCIDAD.P),
  };
}

export async function construirTriaje(
  sujetos: readonly Sujeto[],
  rol: Rol,
  rango: [string, string],
  hoy: string,
): Promise<FilaTriaje[]> {
  return Promise.all(sujetos.map((s) => construirFila(s, rol, rango, hoy)));
}
