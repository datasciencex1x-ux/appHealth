import type { EvidenciaChip } from '../tipos';
import { t } from '../i18n';
import { navegar } from '../hooks/useRuta';
import { Glifo } from './Glifo';
import css from './ChipEvidencia.module.css';

/**
 * RF-KRN-012 · ChipEvidencia.
 *
 * Navega a la ruta del dato original con la fecha ya fijada. Es obligatorio
 * dentro de `<AfirmacionIA>`: sin fuente visible, no hay afirmacion.
 */
export interface PropsChipEvidencia {
  chip: EvidenciaChip;
  /** Se ejecuta ademas de navegar (p. ej. registrar la consulta en auditoria). */
  onNavegar?(chip: EvidenciaChip): void;
  className?: string;
}

export function ChipEvidencia({ chip, onNavegar, className }: PropsChipEvidencia) {
  return (
    <a
      className={[css.chip, className].filter(Boolean).join(' ')}
      href={chip.ruta}
      data-dominio={chip.dominio}
      data-componente="chip-evidencia"
      data-medicion={chip.medicionId}
      title={t('accion.ver.fuente')}
      onClick={(e) => {
        e.preventDefault();
        onNavegar?.(chip);
        navegar(chip.ruta);
      }}
    >
      {chip.dominio && <Glifo dominio={chip.dominio} tamano={9} decorativo />}
      <span className={css.etiqueta}>{chip.etiqueta}</span>
      {chip.referencia && <span className={css.referencia}>{chip.referencia}</span>}
      <svg className={css.flecha} width="9" height="9" viewBox="0 0 9 9" aria-hidden="true" focusable="false">
        <path
          d="M2 7 L7 2 M3.4 2 H7 V5.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="solo-lector"> — {t('accion.ver.fuente')}</span>
    </a>
  );
}

export function GrupoChips({
  chips,
  onNavegar,
}: {
  chips: readonly EvidenciaChip[];
  onNavegar?(chip: EvidenciaChip): void;
}) {
  return (
    <div className={css.grupo}>
      {chips.map((c) => (
        <ChipEvidencia key={`${c.ruta}-${c.etiqueta}`} chip={c} onNavegar={onNavegar} />
      ))}
    </div>
  );
}
