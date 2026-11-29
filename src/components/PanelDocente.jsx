import { useCallback, useEffect, useState } from 'react';
import { EJES } from '../data/ejercicios.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  actualizarEjercicio,
  crearEjercicio,
  eliminarEjercicio,
  obtenerEstadisticas,
} from '../services/api.js';
import FormularioPregunta from './FormularioPregunta.jsx';

export default function PanelDocente({ ejercicios, onRecargar, onVolverInicio }) {
  const [tab, setTab] = useState('preguntas'); // 'preguntas' | 'estadisticas'
  const [filtroEje, setFiltroEje] = useState('todos');
  const [editando, setEditando] = useState(undefined); // undefined = cerrado, null = nueva, obj = editar
  const [mensaje, setMensaje] = useState(null);

  // Estado para estadísticas
  const [estadisticas, setEstadisticas] = useState([]);
  const [cargandoStats, setCargandoStats] = useState(false);
  const [errorStats, setErrorStats] = useState(null);
  const [ordenStats, setOrdenStats] = useState('intentos'); // 'intentos' | 'menor-exito' | 'errores'

  const { sesion, cerrarSesion } = useAuth();
  
  const cargarEstadisticas = useCallback(async () => {
    setCargandoStats(true);
    setErrorStats(null);
    try {
      const datos = await obtenerEstadisticas();
      setEstadisticas(datos);
    } catch (err) {
      setErrorStats(err.message || 'No se pudieron cargar las estadísticas.');
    } finally {
      setCargandoStats(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'estadisticas') {
      cargarEstadisticas();
    }
  }, [tab, cargarEstadisticas]);

  const ejerciciosFiltrados =
    filtroEje === 'todos'
      ? ejercicios
      : ejercicios.filter((e) => e.eje === filtroEje);

  const siguienteOrden =
    ejercicios.reduce((max, e) => Math.max(max, e.orden ?? 0), 0) + 1;

  async function manejarGuardar(datos, esEdicion) {
    if (esEdicion) {
      await actualizarEjercicio(datos.id, datos);
      setMensaje(`Pregunta "${datos.id}" actualizada correctamente.`);
    } else {
      await crearEjercicio(datos);
      setMensaje(`Pregunta "${datos.id}" creada correctamente.`);
    }
    setEditando(undefined);
    await onRecargar();
  }

  async function manejarEliminar(ejercicio) {
    const confirmado = window.confirm(
      `¿Seguro que deseas eliminar la pregunta "${ejercicio.enunciado}"?`,
    );
    if (!confirmado) return;

    try {
      await eliminarEjercicio(ejercicio.id);
      setMensaje(`Pregunta "${ejercicio.id}" eliminada.`);
      await onRecargar();
    } catch (err) {
      setMensaje(`Error al eliminar: ${err.message}`);
    }
  }

  // Cálculos agregados para las tarjetas de resumen
  const totalIntentosGlobal = estadisticas.reduce((acc, s) => acc + s.totalIntentos, 0);
  const totalAciertosPrimera = estadisticas.reduce((acc, s) => acc + s.aciertosPrimerIntento, 0);
  const totalErroresGlobal = estadisticas.reduce((acc, s) => acc + s.totalErrores, 0);
  const tasaGlobal =
    totalIntentosGlobal > 0
      ? Math.round((totalAciertosPrimera * 1000) / totalIntentosGlobal) / 10
      : 0;

  const estadisticasOrdenadas = [...estadisticas].sort((a, b) => {
    if (ordenStats === 'menor-exito') {
      if (a.totalIntentos === 0 && b.totalIntentos === 0) return 0;
      if (a.totalIntentos === 0) return 1;
      if (b.totalIntentos === 0) return -1;
      return a.tasaAciertoPrimera - b.tasaAciertoPrimera;
    }
    if (ordenStats === 'errores') {
      return b.totalErrores - a.totalErrores;
    }
    return b.totalIntentos - a.totalIntentos;
  });

  return (
    <main className="pagina docente">
      <header className="docente__encabezado">
        <div>
          <p className="marca">
            OH Simce <span>Panel Docente</span>
          </p>
          <h1>Gestión de ensayo SIMCE 4° básico</h1>
          {sesion && (
            <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
              Sesión activa: <strong>{sesion.nombre}</strong> ({sesion.username})
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="boton boton--suave" onClick={onVolverInicio}>
            Ver como estudiante
          </button>
          <button
            type="button"
            className="boton boton--peligro"
            onClick={() => {
              cerrarSesion();
              onVolverInicio();
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <nav className="docente__tabs" aria-label="Secciones del panel docente">
        <button
          type="button"
          className={`boton ${tab === 'preguntas' ? 'boton--principal' : 'boton--suave'}`}
          onClick={() => {
            setTab('preguntas');
            setEditando(undefined);
          }}
        >
          Banco de preguntas ({ejercicios.length})
        </button>
        <button
          type="button"
          className={`boton ${tab === 'estadisticas' ? 'boton--principal' : 'boton--suave'}`}
          onClick={() => {
            setTab('estadisticas');
            setEditando(undefined);
          }}
        >
          Estadísticas de intentos
        </button>
      </nav>

      {mensaje && (
        <div className="panel panel--logrado docente__alerta">
          <p>{mensaje}</p>
          <button type="button" className="boton boton--texto" onClick={() => setMensaje(null)}>
            Cerrar
          </button>
        </div>
      )}

      {tab === 'preguntas' && editando !== undefined && (
        <FormularioPregunta
          ejercicioInicial={editando}
          siguienteOrden={siguienteOrden}
          onGuardar={manejarGuardar}
          onCancelar={() => setEditando(undefined)}
        />
      )}

      {tab === 'preguntas' && editando === undefined && (
        <section className="docente__banco">
          <div className="docente__barra-acciones">
            <label className="docente-filtro">
              <span>Filtrar por eje:</span>
              <select value={filtroEje} onChange={(e) => setFiltroEje(e.target.value)}>
                <option value="todos">Todos los ejes ({ejercicios.length})</option>
                {EJES.map((eje) => (
                  <option key={eje.id} value={eje.id}>
                    {eje.nombre} ({ejercicios.filter((e) => e.eje === eje.id).length})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="boton boton--principal"
              onClick={() => setEditando(null)}
            >
              + Nueva pregunta
            </button>
          </div>

          {ejerciciosFiltrados.length === 0 ? (
            <p className="docente__vacio">No hay preguntas registradas en este eje.</p>
          ) : (
            <div className="docente__tabla-wrap">
              <table className="docente__tabla">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>Eje</th>
                    <th>Enunciado</th>
                    <th>Respuesta correcta</th>
                    <th>Visual</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {ejerciciosFiltrados.map((ej) => {
                    const ejeObj = EJES.find((item) => item.id === ej.eje);
                    const correcta = ej.opciones?.find((o) => o.correcta)?.texto || '—';
                    return (
                      <tr key={ej.id}>
                        <td>{ej.orden}</td>
                        <td>{ejeObj ? ejeObj.nombre : ej.eje}</td>
                        <td>{ej.enunciado}</td>
                        <td>
                          <strong>{correcta}</strong>
                        </td>
                        <td>{ej.visual?.tipo || 'Ninguno'}</td>
                        <td className="docente__acciones-celda">
                          <button
                            type="button"
                            className="boton boton--suave"
                            onClick={() => setEditando(ej)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="boton boton--peligro"
                            onClick={() => manejarEliminar(ej)}
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'estadisticas' && (
        <section className="docente__stats">
          <div className="docente__barra-acciones">
            <h2>Rendimiento de los estudiantes</h2>
            <button
              type="button"
              className="boton boton--suave"
              onClick={cargarEstadisticas}
              disabled={cargandoStats}
            >
              {cargandoStats ? 'Actualizando...' : 'Actualizar datos'}
            </button>
          </div>

          {errorStats && (
            <div className="panel panel--revisar">
              <p>{errorStats}</p>
            </div>
          )}

          {!cargandoStats && !errorStats && (
            <>
              <div className="stats-kpis">
                <article className="stats-kpi">
                  <span className="stats-kpi__valor">{totalIntentosGlobal}</span>
                  <span className="stats-kpi__etq">Respuestas registradas</span>
                </article>
                <article className="stats-kpi">
                  <span className="stats-kpi__valor">{tasaGlobal}%</span>
                  <span className="stats-kpi__etq">Logro al primer intento</span>
                </article>
                <article className="stats-kpi">
                  <span className="stats-kpi__valor">{totalErroresGlobal}</span>
                  <span className="stats-kpi__etq">Errores cometidos</span>
                </article>
              </div>

              <div className="stats-ejes">
                <h3>Logro por eje temático</h3>
                {EJES.map((eje) => {
                  const delEje = estadisticas.filter((s) => s.eje === eje.id);
                  const intentosEje = delEje.reduce((a, b) => a + b.totalIntentos, 0);
                  const aciertosEje = delEje.reduce((a, b) => a + b.aciertosPrimerIntento, 0);
                  const pct = intentosEje > 0 ? Math.round((aciertosEje * 100) / intentosEje) : 0;

                  return (
                    <div key={eje.id} className="stats-eje-fila">
                      <div className="stats-eje-fila__info">
                        <strong>{eje.nombre}</strong>
                        <span>
                          {intentosEje > 0
                            ? `${pct}% (${aciertosEje}/${intentosEje} a la primera)`
                            : 'Sin intentos aún'}
                        </span>
                      </div>
                      <div className="stats-barra-fondo">
                        <div className="stats-barra-relleno" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="docente__barra-acciones" style={{ marginTop: '1.5rem' }}>
                <h3>Detalle por pregunta</h3>
                <label className="docente-filtro">
                  <span>Ordenar por:</span>
                  <select value={ordenStats} onChange={(e) => setOrdenStats(e.target.value)}>
                    <option value="intentos">Más respondidas</option>
                    <option value="menor-exito">Menor tasa de acierto (más difíciles)</option>
                    <option value="errores">Mayor cantidad de errores</option>
                  </select>
                </label>
              </div>

              <div className="docente__tabla-wrap">
                <table className="docente__tabla">
                  <thead>
                    <tr>
                      <th>Eje</th>
                      <th>Pregunta</th>
                      <th>Intentos</th>
                      <th>1er Intento</th>
                      <th>Errores</th>
                      <th>Vio solución</th>
                      <th>Tasa de éxito</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estadisticasOrdenadas.map((st) => {
                      const ejeObj = EJES.find((e) => e.id === st.eje);
                      return (
                        <tr key={st.ejercicioId}>
                          <td>{ejeObj ? ejeObj.nombre : st.eje}</td>
                          <td>{st.enunciado}</td>
                          <td>{st.totalIntentos}</td>
                          <td>{st.aciertosPrimerIntento}</td>
                          <td>{st.totalErrores}</td>
                          <td>{st.vecesMostroSolucion}</td>
                          <td>
                            {st.totalIntentos === 0 ? (
                              <span>Sin datos</span>
                            ) : (
                              <div className="stats-celda-tasa">
                                <strong>{st.tasaAciertoPrimera}%</strong>
                                <div className="stats-barra-fondo stats-barra-fondo--chica">
                                  <div
                                    className="stats-barra-relleno"
                                    style={{ width: `${st.tasaAciertoPrimera}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </main>
  );
}