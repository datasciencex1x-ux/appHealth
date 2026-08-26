import { assertType, describe, expectTypeOf, it } from 'vitest';
import type {
  Afirmacion,
  EvidenciaChip,
  NivelAcceso,
  NivelPsicoRestringido,
  Permiso,
  PermisoRegistrado,
  PuntoSerie,
} from '@ah/kernel';

/**
 * RF-KRN-003 · La restriccion de permisos psicologicos se verifica EN TIEMPO
 * DE COMPILACION. Cada `@ts-expect-error` de este archivo es una asercion:
 * si alguien relajase el tipo, la directiva quedaria sin error que suprimir y
 * `vitest --typecheck` fallaria.
 */
describe('contrato de tipos del kernel', () => {
  it('el nivel psicologico del entrenador y de admin no admite «crudo»', () => {
    expectTypeOf<Permiso<'P', 'entrenador'>['nivel']>().toEqualTypeOf<NivelPsicoRestringido>();
    expectTypeOf<Permiso<'P', 'admin'>['nivel']>().toEqualTypeOf<NivelPsicoRestringido>();
  });

  it('el psicologo y el titular si pueden tener el crudo psicologico', () => {
    expectTypeOf<Permiso<'P', 'psicologo'>['nivel']>().toEqualTypeOf<NivelAcceso>();
    expectTypeOf<Permiso<'P', 'atleta'>['nivel']>().toEqualTypeOf<NivelAcceso>();
  });

  it('los demas dominios no estan restringidos', () => {
    expectTypeOf<Permiso<'C', 'entrenador'>['nivel']>().toEqualTypeOf<NivelAcceso>();
    expectTypeOf<Permiso<'R', 'entrenador'>['nivel']>().toEqualTypeOf<NivelAcceso>();
    expectTypeOf<Permiso<'K', 'admin'>['nivel']>().toEqualTypeOf<NivelAcceso>();
  });

  it('«Permiso<P> con nivel crudo y rol entrenador» NO COMPILA', () => {
    const prohibido: Permiso<'P', 'entrenador'> = {
      titularId: 'atl-001',
      dominio: 'P',
      rol: 'entrenador',
      // @ts-expect-error — el crudo psicologico no es concedible al entrenador.
      nivel: 'crudo',
      concedidoEn: '2026-01-01',
      revocable: true,
    };
    void prohibido;

    const prohibidoAdmin: Permiso<'P', 'admin'> = {
      titularId: 'atl-001',
      dominio: 'P',
      rol: 'admin',
      // @ts-expect-error — tampoco a la direccion tecnica / admin.
      nivel: 'crudo',
      concedidoEn: '2026-01-01',
      revocable: true,
    };
    void prohibidoAdmin;
  });

  it('la combinacion ilegal tampoco cabe dentro de una lista de permisos', () => {
    const lista: PermisoRegistrado[] = [];
    // @ts-expect-error — la union distribuida excluye la combinacion (P, entrenador, crudo).
    lista.push({
      titularId: 'atl-001',
      dominio: 'P',
      rol: 'entrenador',
      nivel: 'crudo',
      concedidoEn: '2026-01-01',
      revocable: true,
    });
  });

  it('el derivado si es representable para el entrenador', () => {
    assertType<Permiso<'P', 'entrenador'>>({
      titularId: 'atl-001',
      dominio: 'P',
      rol: 'entrenador',
      nivel: 'derivado',
      concedidoEn: '2026-01-01',
      revocable: true,
    });
    assertType<Permiso<'P', 'psicologo'>>({
      titularId: 'atl-001',
      dominio: 'P',
      rol: 'psicologo',
      nivel: 'crudo',
      concedidoEn: '2026-01-01',
      revocable: true,
    });
  });

  it('un punto de serie no puede declararse interpolado', () => {
    expectTypeOf<PuntoSerie['interpolado']>().toEqualTypeOf<false>();
    const p: PuntoSerie = {
      t: '2026-01-01',
      medicion: null,
      // @ts-expect-error — no existe el punto interpolado en el modelo. invariante-ok: es la asercion del test.
      interpolado: true,
    };
    void p;
  });

  it('una afirmacion sin chips ni supuestos no compila', () => {
    const chip: EvidenciaChip = { etiqueta: 'ferritina', ruta: '/clin' };

    const sinChips: Afirmacion = {
      texto: 'la ferritina desciende',
      // @ts-expect-error — `chips` exige al menos un elemento.
      chips: [],
      supuestos: ['analítica del mismo laboratorio'],
      confianza: 'media',
      procedencia: 'generado',
    };
    void sinChips;

    const sinSupuestos: Afirmacion = {
      texto: 'la ferritina desciende',
      chips: [chip],
      // @ts-expect-error — `supuestos` exige al menos un elemento.
      supuestos: [],
      confianza: 'media',
      procedencia: 'generado',
    };
    void sinSupuestos;

    assertType<Afirmacion>({
      texto: 'la ferritina desciende',
      chips: [chip],
      supuestos: ['analítica del mismo laboratorio'],
      confianza: 'media',
      procedencia: 'generado',
    });
  });
});
