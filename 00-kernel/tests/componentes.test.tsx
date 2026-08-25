import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  AfirmacionIA,
  ChipEvidencia,
  DefinicionesGlifo,
  DeltaSeguro,
  EjeTiempo,
  EjeValor,
  Glifo,
  Grafico,
  MarcaTramada,
  RegionDato,
  SerieLinea,
  ValorMedido,
  construirSerie,
  huecos,
  METODOS,
  type Afirmacion,
  type Medicion,
  type TablaFigura,
} from '@ah/kernel';

const medicion = (valor: number | null, extra: Partial<Medicion> = {}): Medicion => ({
  id: 'm-1',
  sujetoId: 'atl-001',
  dominio: 'K',
  variable: 'ferritina',
  valor,
  unidad: 'ng/mL',
  metodo: METODOS.laboratorio,
  origen: 'manual',
  confianza: 'alta',
  autorId: 'med-001',
  fechaMedicion: '2026-06-02T08:00:00Z',
  fechaRegistro: '2026-06-02T09:00:00Z',
  versionEsquema: '1.0.0',
  ...extra,
});

/* ================================================================== */
describe('Glifo · RF-KRN-002 y RF-KRN-016', () => {
  it('es SVG con etiqueta textual, no una fuente de iconos', () => {
    render(<Glifo estado="riesgo" />);
    const g = screen.getByRole('img', { name: /riesgo/i });
    expect(g.tagName.toLowerCase()).toBe('svg');
  });

  it('cada dominio tiene una forma distinta', () => {
    const { container: c } = render(
      <>
        <Glifo dominio="C" /> <Glifo dominio="R" /> <Glifo dominio="K" /> <Glifo dominio="P" />
      </>,
    );
    const formas = [...c.querySelectorAll('svg')].map((s) => s.children[1]?.outerHTML);
    expect(new Set(formas).size).toBe(4);
  });

  it('cada estado semántico tiene una forma distinta: el color no va solo', () => {
    const { container: c } = render(
      <>
        <Glifo estado="normal" />
        <Glifo estado="atencion" />
        <Glifo estado="riesgo" />
        <Glifo estado="esperable" />
        <Glifo estado="insuficiente" />
        <Glifo estado="no_medido" />
      </>,
    );
    const formas = [...c.querySelectorAll('svg')].map((s) => s.children[1]?.outerHTML);
    expect(new Set(formas).size).toBe(6);
  });

  it('el glifo decorativo se oculta al lector de pantalla', () => {
    const { container: c } = render(<Glifo estado="normal" decorativo />);
    expect(c.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});

/* ================================================================== */
describe('ValorMedido · RF-KRN-007', () => {
  it('renderiza valor, unidad, IC, ETM, glifo y método', () => {
    render(
      <ValorMedido
        medicion={medicion(46, {
          incertidumbre: { ic95: [41, 51], etm: 2.2, fuenteEtm: 'CV del laboratorio' },
        })}
        rango={{ min: 30, max: 150, fuente: 'lab', poblacion: 'general' }}
      />,
    );
    expect(screen.getByText('46')).toBeInTheDocument();
    expect(document.querySelector('[data-dato="unidad"]')?.textContent).toBe('ng/mL');
    expect(document.querySelector('[data-dato="ic95"]')?.textContent).toMatch(/IC 95 % 41–51 ng\/mL/);
    expect(document.querySelector('[data-dato="etm"]')?.textContent).toMatch(/ETM ±2,2/);
    expect(document.querySelector('[data-dato="metodo"]')?.textContent).toMatch(/Analítica de laboratorio/);
  });

  it('con valor null dibuja el patrón «no medido», nunca un cero ni un blanco', () => {
    const { container: c } = render(<ValorMedido medicion={medicion(null)} />);
    expect(c.querySelector('[data-estado="no_medido"]')).not.toBeNull();
    expect(c.textContent).not.toMatch(/\b0\b/);
    expect(c.textContent).toMatch(/no medido/i);
  });

  it('sin medición alguna también dibuja «no medido»', () => {
    const { container: c } = render(<ValorMedido medicion={null} />);
    expect(c.querySelector('[data-estado="no_medido"]')).not.toBeNull();
  });

  it('«no medido» y «medido y normal» son distinguibles · RF-EST-003', () => {
    const { container: sinDato } = render(<ValorMedido medicion={medicion(null)} />);
    const { container: conDato } = render(
      <ValorMedido
        medicion={medicion(46)}
        rango={{ min: 30, max: 150, fuente: 'lab', poblacion: 'general' }}
      />,
    );
    expect(sinDato.querySelector('[data-semantico]')?.getAttribute('data-semantico')).toBe('no_medido');
    expect(conDato.querySelector('[data-semantico]')?.getAttribute('data-semantico')).toBe('normal');
    expect(sinDato.textContent).not.toBe(conDato.textContent);
  });

  it('una ausencia declarada se muestra como tal, no como cero', () => {
    render(
      <ValorMedido medicion={medicion(null, { ausenciaDeclarada: { motivo: 'sesión en piscina' } })} />,
    );
    expect(screen.getByText(/sesión en piscina/)).toBeInTheDocument();
  });

  it('marca visualmente la baja confianza', () => {
    const { container: c } = render(<ValorMedido medicion={medicion(46, { confianza: 'baja' })} />);
    expect(c.querySelector('[data-marcado="true"]')).not.toBeNull();
  });
});

/* ================================================================== */
describe('DeltaSeguro · RF-KRN-008', () => {
  const conEtm = (v: number) => medicion(v, { incertidumbre: { etm: 2.2, fuenteEtm: 'ETM' } });

  it('por debajo del ETM dice «sin cambio detectable» y no colorea', () => {
    const { container: c } = render(<DeltaSeguro antes={conEtm(46)} despues={conEtm(47)} />);
    expect(screen.getByText(/sin cambio detectable/i)).toBeInTheDocument();
    expect(c.querySelector('[data-tipo="sin_cambio_detectable"]')).not.toBeNull();
    expect(c.querySelector('[data-direccion]')).toBeNull();
  });

  it('por encima del ETM sí presenta el cambio con dirección', () => {
    const { container: c } = render(<DeltaSeguro antes={conEtm(46)} despues={conEtm(58)} />);
    expect(c.querySelector('[data-direccion="sube"]')).not.toBeNull();
  });

  it('con métodos distintos advierte y no calcula delta', () => {
    const { container: c } = render(
      <DeltaSeguro
        antes={medicion(46, { metodo: METODOS.dxa })}
        despues={medicion(48, { metodo: METODOS.bia })}
      />,
    );
    expect(c.querySelector('[data-tipo="incomparable"]')).not.toBeNull();
    expect(c.querySelector('[data-dato="delta"]')).toBeNull();
    expect(screen.getByText(/bloqueada/i)).toBeInTheDocument();
  });
});

/* ================================================================== */
describe('RegionDato · RF-KRN-011', () => {
  const estados = [
    'vacio', 'primera_vez', 'cargando', 'parcial', 'error',
    'sin_permiso', 'caducado', 'baja_confianza', 'no_medido', 'sin_conexion',
  ] as const;

  it('resuelve los diez estados sin caer en un render vacío', () => {
    for (const estado of estados) {
      const { container: c, unmount } = render(
        <RegionDato estado={estado} titulo="Ferritina">
          <p>contenido</p>
        </RegionDato>,
      );
      expect(c.querySelector(`[data-estado="${estado}"]`)).not.toBeNull();
      expect(c.textContent?.trim().length ?? 0).toBeGreaterThan(0);
      unmount();
    }
  });

  it('«cargando» usa esqueleto por región, no un spinner bloqueante', () => {
    const { container: c } = render(<RegionDato estado="cargando" titulo="Ferritina" />);
    expect(c.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(c.querySelector('[role="progressbar"]')).toBeNull();
  });

  it('«parcial» nombra lo que falta en lugar de promediarlo', () => {
    render(
      <RegionDato estado="parcial" faltan={['ferritina de marzo', 'DXA de junio']}>
        <p>algo</p>
      </RegionDato>,
    );
    expect(screen.getByText(/ferritina de marzo/)).toBeInTheDocument();
    expect(screen.getByText(/no se rellena con un promedio/i)).toBeInTheDocument();
  });

  it('«sin_permiso» declara el bloqueo y no esconde la sección', () => {
    render(
      <RegionDato
        estado="sin_permiso"
        titulo="Disponibilidad psicológica"
        bloqueoEstructural
        rutaSolicitud="/consent?dominio=P"
      />,
    );
    expect(screen.getByText('Disponibilidad psicológica')).toBeInTheDocument();
    expect(screen.getByText(/no existe/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /solicitar acceso/i })).toBeInTheDocument();
  });

  it('«error» explica el remedio y no se disculpa', () => {
    render(
      <RegionDato
        estado="error"
        motivo="la consulta no llegó al repositorio"
        remedio="comprueba la conexión y vuelve a intentarlo"
      />,
    );
    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toMatch(/comprueba la conexión/);
    expect(alerta.textContent?.toLowerCase()).not.toMatch(/lo sentimos|disculpa|perdón/);
  });
});

/* ================================================================== */
describe('ChipEvidencia · RF-KRN-012', () => {
  it('navega a la ruta del dato original', async () => {
    const usuario = userEvent.setup();
    const espia = vi.fn();
    render(
      <ChipEvidencia
        chip={{ etiqueta: 'ferritina 2 jun', ruta: '/clin?v=ferritina', dominio: 'K' }}
        onNavegar={espia}
      />,
    );
    await usuario.click(screen.getByRole('link', { name: /ferritina 2 jun/ }));
    expect(espia).toHaveBeenCalledOnce();
    expect(window.location.pathname).toBe('/clin');
  });
});

/* ================================================================== */
describe('AfirmacionIA · RF-KRN-013', () => {
  const base: Afirmacion = {
    texto: 'la ferritina desciende en las tres últimas extracciones',
    chips: [{ etiqueta: 'ferritina · laboratorio', ruta: '/clin?v=ferritina', dominio: 'K' }],
    supuestos: ['todas las extracciones proceden del mismo laboratorio'],
    confianza: 'media',
    procedencia: 'generado',
  };

  it('renderiza chips y supuestos', () => {
    render(<AfirmacionIA afirmacion={base} />);
    expect(screen.getByRole('link', { name: /ferritina/ })).toBeInTheDocument();
    expect(screen.getByText(/mismo laboratorio/)).toBeInTheDocument();
  });

  it('rechaza en ejecución una afirmación sin chips, y lo declara', () => {
    const sinChips = { ...base, chips: [] } as unknown as Afirmacion;
    render(<AfirmacionIA afirmacion={sinChips} />);
    expect(screen.getByRole('alert').textContent).toMatch(/no declara el dato/i);
  });

  it('rechaza una afirmación sin supuestos', () => {
    const sinSupuestos = { ...base, supuestos: [] } as unknown as Afirmacion;
    render(<AfirmacionIA afirmacion={sinSupuestos} />);
    expect(screen.getByRole('alert').textContent).toMatch(/no declara sus supuestos/i);
  });

  it('distingue estructuralmente generado de validado', () => {
    const { container: gen } = render(<AfirmacionIA afirmacion={base} />);
    const { container: val } = render(
      <AfirmacionIA
        afirmacion={{
          ...base,
          procedencia: 'validado',
          validadoPor: { autorId: 'med-001', fecha: '2026-08-20' },
        }}
      />,
    );
    expect(gen.querySelector('[data-procedencia="generado"]')).not.toBeNull();
    expect(val.querySelector('[data-procedencia="validado"]')).not.toBeNull();
    expect(val.textContent).toMatch(/validado por med-001/);
  });

  it('una estimación con rango muestra su intervalo, no una cifra desnuda', () => {
    render(<AfirmacionIA afirmacion={{ ...base, rango: [28, 34], unidadRango: 'kcal/kg FFM' }} />);
    expect(document.querySelector('[data-dato="rango"]')?.textContent).toBe('28 – 34');
    expect(screen.getByText('kcal/kg FFM')).toBeInTheDocument();
  });
});

/* ================================================================== */
describe('Grafico · RF-KRN-009 y RF-KRN-010', () => {
  const mediciones: Medicion[] = [
    medicion(52, { id: 'a', fechaMedicion: '2026-01-01T08:00:00Z' }),
    medicion(48, { id: 'b', fechaMedicion: '2026-01-02T08:00:00Z' }),
    // 2026-01-03 y 2026-01-04 sin medición: hueco deliberado
    medicion(39, { id: 'c', fechaMedicion: '2026-01-05T08:00:00Z' }),
    medicion(35, { id: 'd', fechaMedicion: '2026-01-06T08:00:00Z' }),
  ];
  const { serie } = construirSerie(mediciones, {
    fechas: ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05', '2026-01-06'],
    pregunta: '¿cómo evoluciona la ferritina?',
  });
  const tabla: TablaFigura = {
    columnas: [
      { clave: 'fecha', titulo: 'Fecha', tituloEn: 'Date' },
      { clave: 'valor', titulo: 'Ferritina', tituloEn: 'Ferritin', numerica: true },
    ],
    filas: serie.puntos.map((p) => ({ fecha: p.t, valor: p.medicion?.valor ?? null })),
  };

  const montar = () =>
    render(
      <>
        <DefinicionesGlifo />
        <Grafico
          pregunta="¿Cómo ha evolucionado la ferritina en estos seis días?"
          preguntaEn="How has ferritin changed over these six days?"
          unidad="ng/mL"
          dominioX={['2026-01-01', '2026-01-06']}
          dominioY={[30, 60]}
          metodo={METODOS.laboratorio}
          dominio="K"
          tabla={tabla}
          notaEscala="lineal, 30–60 ng/mL"
        >
          {() => (
            <>
              <EjeValor unidad="ng/mL" />
              <EjeTiempo />
              <MarcaTramada huecos={huecos(serie.puntos)} />
              <SerieLinea puntos={serie.puntos} variableColor="--dom-K" forma="rombo" />
            </>
          )}
        </Grafico>
      </>,
    );

  it('ACEPTACIÓN · un null intermedio produce DOS <path> y no uno', () => {
    const { container: c } = montar();
    const trazos = c.querySelectorAll('[data-primitiva="serie-linea"] path[data-tramo]');
    expect(trazos).toHaveLength(2);
  });

  it('el hueco se dibuja tramado, no interpolado', () => {
    const { container: c } = montar();
    const trama = c.querySelector('[data-primitiva="marca-tramada"]');
    expect(trama?.getAttribute('data-huecos')).toBe('1');
    expect(c.querySelector('[data-hueco-desde="2026-01-03"]')).not.toBeNull();
  });

  it('inyecta la alternativa tabular en el DOM aunque se vea el gráfico', () => {
    const { container: c } = montar();
    const contenedor = c.querySelector('[data-alternativa-tabular="true"]');
    expect(contenedor).not.toBeNull();
    const tablaDom = within(contenedor as HTMLElement).getByRole('table');
    expect(within(tablaDom).getAllByRole('row').length).toBe(7); // cabecera + 6 días
  });

  it('exige pregunta en lenguaje natural y declara la escala', () => {
    const { container: c } = montar();
    // La pregunta encabeza la figura Y titula la tabla anexa: ambas cosas.
    expect(c.querySelector('figcaption')?.textContent).toMatch(/¿Cómo ha evolucionado la ferritina/);
    expect(c.querySelector('caption')?.textContent).toMatch(/¿Cómo ha evolucionado la ferritina/);
    expect(c.querySelector('[data-dato="escala"]')?.textContent).toMatch(/lineal, 30–60/);
  });

  it('conmuta entre gráfico y tabla', async () => {
    const usuario = userEvent.setup();
    const { container: c } = montar();
    await usuario.click(screen.getByRole('button', { name: /ver como tabla/i }));
    expect(c.querySelector('[data-componente="grafico"]')?.getAttribute('data-vista')).toBe('tabla');
  });

  it('las celdas sin dato dicen «no medido», no cero', () => {
    const { container: c } = montar();
    const celdas = [...(c.querySelectorAll('[data-alternativa-tabular="true"] tbody td') ?? [])];
    const textos = celdas.map((x) => x.textContent);
    expect(textos).toContain('no medido');
    expect(textos.filter((x) => x === '0')).toHaveLength(0);
  });
});
