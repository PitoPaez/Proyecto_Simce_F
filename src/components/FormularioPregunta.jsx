import { useState } from 'react';
import { EJES } from '../data/ejercicios.js';

const PLANTILLAS_VISUAL = {
  ninguno: '',
  barras: JSON.stringify({ tipo: 'barras', total: 324, parte: 158 }, null, 2),
  posicional: JSON.stringify({ tipo: 'posicional', cifras: [4, 0, 7, 2] }, null, 2),
  arreglo: JSON.stringify({ tipo: 'arreglo', filas: 6, columnas: 8 }, null, 2),
  fraccion: JSON.stringify({ tipo: 'fraccion', partes: 8, pintadas: 3 }, null, 2),
  recta: JSON.stringify({ tipo: 'recta', valores: [7, 11, 15, null, 23] }, null, 2),
  balanza: JSON.stringify({ tipo: 'balanza', izquierda: '□ + 25', derecha: '60' }, null, 2),
  cubo: JSON.stringify({ tipo: 'cubo' }, null, 2),
  coordenadas: JSON.stringify({ tipo: 'coordenadas', columna: 'D', fila: 2 }, null, 2),
  area: JSON.stringify({ tipo: 'area', largo: 5, ancho: 3 }, null, 2),
  reloj: JSON.stringify({ tipo: 'reloj', hora: 10, minutos: 15 }, null, 2),
  grafico: JSON.stringify(
    {
      tipo: 'grafico',
      titulo: 'Encuesta del curso',
      datos: [
        { etiqueta: 'Opción A', valor: 8 },
        { etiqueta: 'Opción B', valor: 5 },
      ],
    },
    null,
    2,
  ),
};

function generarId(eje) {
  const prefijo = eje.slice(0, 3);
  const sufijo = Math.random().toString(36).substring(2, 6);
  return `${prefijo}-${sufijo}`;
}

export default function FormularioPregunta({
  ejercicioInicial,
  siguienteOrden,
  onGuardar,
  onCancelar,
}) {
  const esEdicion = Boolean(ejercicioInicial);

  const [eje, setEje] = useState(ejercicioInicial?.eje || 'numeros');
  const [tema, setTema] = useState(ejercicioInicial?.tema || 'general');
  const [orden, setOrden] = useState(ejercicioInicial?.orden ?? siguienteOrden);
  const [enunciado, setEnunciado] = useState(ejercicioInicial?.enunciado || '');
  const [solucion, setSolucion] = useState(ejercicioInicial?.solucion || '');

  const [opciones, setOpciones] = useState(() => {
    if (ejercicioInicial?.opciones?.length === 4) {
      return ejercicioInicial.opciones.map((o) => ({
        texto: o.texto || '',
        correcta: Boolean(o.correcta),
        feedback: o.feedback || '',
      }));
    }
    return [
      { texto: '', correcta: true, feedback: '' },
      { texto: '', correcta: false, feedback: '' },
      { texto: '', correcta: false, feedback: '' },
      { texto: '', correcta: false, feedback: '' },
    ];
  });

  const [pistas, setPistas] = useState(() =>
    ejercicioInicial?.pistas?.length ? [...ejercicioInicial.pistas] : ['', ''],
  );

  const [tipoVisual, setTipoVisual] = useState(
    ejercicioInicial?.visual?.tipo || 'ninguno',
  );
  const [visualJson, setVisualJson] = useState(() =>
    ejercicioInicial?.visual ? JSON.stringify(ejercicioInicial.visual, null, 2) : '',
  );

  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState(null);

  function cambiarTipoVisual(nuevoTipo) {
    setTipoVisual(nuevoTipo);
    setVisualJson(PLANTILLAS_VISUAL[nuevoTipo] || '');
  }

  function actualizarOpcion(index, campo, valor) {
    setOpciones((prev) =>
      prev.map((op, i) => {
        if (campo === 'correcta') {
          return { ...op, correcta: i === index };
        }
        return i === index ? { ...op, [campo]: valor } : op;
      }),
    );
  }

  function actualizarPista(index, valor) {
    setPistas((prev) => prev.map((p, i) => (i === index ? valor : p)));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setErrorForm(null);

    if (!enunciado.trim() || !solucion.trim()) {
      setErrorForm('El enunciado y la solución explicada son obligatorios.');
      return;
    }

    if (opciones.some((o) => !o.texto.trim())) {
      setErrorForm('Debes completar el texto de las 4 alternativas.');
      return;
    }

    if (opciones.some((o) => !o.correcta && !o.feedback.trim())) {
      setErrorForm('Cada alternativa incorrecta debe tener una retroalimentación explicando el error.');
      return;
    }

    let visualParseado = null;
    if (tipoVisual !== 'ninguno' && visualJson.trim()) {
      try {
        visualParseado = JSON.parse(visualJson);
      } catch {
        setErrorForm('El JSON del apoyo visual tiene un error de sintaxis. Revisa llaves y comillas.');
        return;
      }
    }

    const pistasLimpias = pistas.map((p) => p.trim()).filter(Boolean);
    if (pistasLimpias.length === 0) {
      setErrorForm('Agrega al menos una pista para ayudar al estudiante.');
      return;
    }

    const payload = {
      id: esEdicion ? ejercicioInicial.id : generarId(eje),
      eje,
      tema: tema.trim() || eje,
      tipo: 'alternativas',
      orden: Number(orden) || 1,
      enunciado: enunciado.trim(),
      visual: visualParseado,
      opciones: opciones.map((o) =>
        o.correcta
          ? { texto: o.texto.trim(), correcta: true }
          : { texto: o.texto.trim(), feedback: o.feedback.trim() },
      ),
      pistas: pistasLimpias,
      solucion: solucion.trim(),
    };

    try {
      setGuardando(true);
      await onGuardar(payload, esEdicion);
    } catch (err) {
      setErrorForm(err.message || 'Ocurrió un error al guardar la pregunta.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="docente-form" onSubmit={manejarSubmit}>
      <h2>{esEdicion ? `Editar pregunta (${ejercicioInicial.id})` : 'Nueva pregunta SIMCE'}</h2>

      {errorForm && (
        <div className="panel panel--revisar" role="alert">
          <p>{errorForm}</p>
        </div>
      )}

      <div className="docente-grid">
        <label className="docente-campo">
          <span>Eje temático</span>
          <select value={eje} onChange={(e) => setEje(e.target.value)}>
            {EJES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </select>
        </label>

        <label className="docente-campo">
          <span>Subtema</span>
          <input
            type="text"
            value={tema}
            onChange={(e) => setTema(e.target.value)}
            placeholder="ej: fracciones, area, secuencias"
            required
          />
        </label>

        <label className="docente-campo">
          <span>Orden</span>
          <input
            type="number"
            min="1"
            value={orden}
            onChange={(e) => setOrden(e.target.value)}
            required
          />
        </label>
      </div>

      <label className="docente-campo">
        <span>Enunciado de la pregunta</span>
        <textarea
          rows="3"
          value={enunciado}
          onChange={(e) => setEnunciado(e.target.value)}
          placeholder="Escribe la pregunta en lenguaje claro para 4° básico..."
          required
        />
      </label>

      <fieldset className="docente-grupo">
        <legend>Alternativas (marca cuál es la correcta)</legend>
        {opciones.map((op, i) => (
          <div key={i} className={`docente-opcion ${op.correcta ? 'docente-opcion--correcta' : ''}`}>
            <div className="docente-opcion__fila">
              <label className="docente-radio">
                <input
                  type="radio"
                  name="opcionCorrecta"
                  checked={op.correcta}
                  onChange={() => actualizarOpcion(i, 'correcta', true)}
                />
                <span>{op.correcta ? 'Correcta' : `Distractor ${i + 1}`}</span>
              </label>
              <input
                type="text"
                value={op.texto}
                onChange={(e) => actualizarOpcion(i, 'texto', e.target.value)}
                placeholder={`Texto alternativa ${i + 1}`}
                required
              />
            </div>
            {!op.correcta && (
              <input
                type="text"
                value={op.feedback}
                onChange={(e) => actualizarOpcion(i, 'feedback', e.target.value)}
                placeholder="Retroalimentación: explica por qué este resultado es incorrecto..."
                required
              />
            )}
          </div>
        ))}
      </fieldset>

      <fieldset className="docente-grupo">
        <legend>Pistas graduales</legend>
        {pistas.map((pista, i) => (
          <div key={i} className="docente-pista-fila">
            <input
              type="text"
              value={pista}
              onChange={(e) => actualizarPista(i, e.target.value)}
              placeholder={`Pista ${i + 1}`}
            />
            {pistas.length > 1 && (
              <button
                type="button"
                className="boton boton--texto"
                onClick={() => setPistas((prev) => prev.filter((_, idx) => idx !== i))}
              >
                Quitar
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          className="boton boton--suave"
          onClick={() => setPistas((prev) => [...prev, ''])}
        >
          + Agregar pista
        </button>
      </fieldset>

      <label className="docente-campo">
        <span>Solución paso a paso (se muestra al acertar)</span>
        <textarea
          rows="2"
          value={solucion}
          onChange={(e) => setSolucion(e.target.value)}
          placeholder="Ej: 324 − 158 = 166. Comprueba: 166 + 158 = 324."
          required
        />
      </label>

      <fieldset className="docente-grupo">
        <legend>Apoyo visual (opcional)</legend>
        <label className="docente-campo">
          <span>Tipo de gráfico SVG</span>
          <select value={tipoVisual} onChange={(e) => cambiarTipoVisual(e.target.value)}>
            <option value="ninguno">Sin apoyo visual</option>
            <option value="barras">Modelo de barras</option>
            <option value="posicional">Tabla valor posicional</option>
            <option value="arreglo">Arreglo filas/columnas</option>
            <option value="fraccion">Círculo de fracciones</option>
            <option value="recta">Recta numérica</option>
            <option value="balanza">Balanza en equilibrio</option>
            <option value="cubo">Cubo 3D</option>
            <option value="coordenadas">Plano de coordenadas</option>
            <option value="area">Cuadrícula de área</option>
            <option value="reloj">Reloj analógico</option>
            <option value="grafico">Gráfico de barras</option>
          </select>
        </label>

        {tipoVisual !== 'ninguno' && (
          <label className="docente-campo">
            <span>Configuración del visual (JSON)</span>
            <textarea
              rows="5"
              className="docente-code"
              value={visualJson}
              onChange={(e) => setVisualJson(e.target.value)}
            />
          </label>
        )}
      </fieldset>

      <div className="resumen__acciones">
        <button type="submit" className="boton boton--principal" disabled={guardando}>
          {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear pregunta'}
        </button>
        <button type="button" className="boton boton--suave" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>
      </div>
    </form>
  );
}