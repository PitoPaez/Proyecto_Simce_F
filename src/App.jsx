import { useCallback, useEffect, useState } from 'react';
import './App.css';
import { EJES } from './data/ejercicios.js';
import { obtenerEjercicios, registrarIntento } from './services/api.js';
import Inicio from './components/Inicio.jsx';
import Practica from './components/Practica.jsx';
import Resumen from './components/Resumen.jsx';
import PanelDocente from './components/PanelDocente.jsx';

const CLAVE_PROGRESO = 'oh-simce-progreso';
const PREGUNTAS_MIXTA = 6;

function leerProgreso() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_PROGRESO)) ?? {};
  } catch {
    return {};
  }
}

function guardarProgreso(progreso) {
  try {
    localStorage.setItem(CLAVE_PROGRESO, JSON.stringify(progreso));
  } catch {
    // Sin almacenamiento (modo privado): el progreso dura solo esta visita.
  }
}

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function crearSesion(ejeId, ejerciciosDisponibles) {
  if (ejeId) {
    const eje = EJES.find((e) => e.id === ejeId);
    return {
      ejeId,
      titulo: eje.nombre,
      ejercicios: ejerciciosDisponibles.filter((e) => e.eje === ejeId),
      clave: Date.now(),
    };
  }
  return {
    ejeId: null,
    titulo: 'Práctica mixta',
    ejercicios: mezclar(ejerciciosDisponibles).slice(0, PREGUNTAS_MIXTA),
    clave: Date.now(),
  };
}

function App() {
  const esRutaDocenteInicial =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/docente');

  const [pantalla, setPantalla] = useState(esRutaDocenteInicial ? 'docente' : 'inicio');
  const [ejercicios, setEjercicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(null);

  const [sesion, setSesion] = useState(null);
  const [resultados, setResultados] = useState([]);
  const [dominados, setDominados] = useState(leerProgreso);

  const cargarEjercicios = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);
    try {
      const datos = await obtenerEjercicios();
      setEjercicios(datos);
    } catch (err) {
      setErrorCarga(err.message || 'No se pudo conectar con el servidor.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarEjercicios();
  }, [cargarEjercicios]);

  function irA(nuevaPantalla, ruta = '/') {
    setPantalla(nuevaPantalla);
    if (typeof window !== 'undefined' && window.location.pathname !== ruta) {
      window.history.pushState({}, '', ruta);
    }
    window.scrollTo({ top: 0 });
  }

  function empezar(ejeId) {
    const nuevaSesion = crearSesion(ejeId, ejercicios);
    if (nuevaSesion.ejercicios.length === 0) return;
    setSesion(nuevaSesion);
    irA('practica', '/');
  }

  function terminar(nuevos) {
    const progreso = { ...dominados };
    nuevos.forEach((r) => {
      if (r.primerIntento) progreso[r.id] = true;
      registrarIntento({
        ejercicioId: r.id,
        primerIntento: r.primerIntento,
        erroresCometidos: r.erroresCometidos ?? 0,
        pistasUsadas: r.pistasUsadas ?? 0,
        mostroSolucion: Boolean(r.mostroSolucion),
      });
    });
    setDominados(progreso);
    guardarProgreso(progreso);
    setResultados(nuevos);
    irA('resumen', '/');
  }

  if (pantalla === 'docente') {
    return (
      <PanelDocente
        ejercicios={ejercicios}
        onRecargar={cargarEjercicios}
        onVolverInicio={() => irA('inicio', '/')}
      />
    );
  }

  if (cargando) {
    return (
      <main className="pagina inicio">
        <p>Cargando ejercicios...</p>
      </main>
    );
  }

  if (errorCarga) {
    return (
      <main className="pagina inicio">
        <h1>No pudimos cargar las preguntas</h1>
        <p>{errorCarga}</p>
        <button type="button" className="boton boton--principal" onClick={cargarEjercicios}>
          Reintentar
        </button>
      </main>
    );
  }

  if (pantalla === 'practica') {
    return (
      <Practica
        sesion={sesion}
        onTerminar={terminar}
        onSalir={() => irA('inicio', '/')}
      />
    );
  }

  if (pantalla === 'resumen') {
    return (
      <Resumen
        sesion={sesion}
        ejercicios={ejercicios}
        resultados={resultados}
        onRepetir={() => empezar(sesion.ejeId)}
        onInicio={() => irA('inicio', '/')}
      />
    );
  }

  return (
    <Inicio
      ejercicios={ejercicios}
      dominados={dominados}
      onElegirEje={empezar}
      onPracticaMixta={() => empezar(null)}
      onIrDocente={() => irA('docente', '/docente')}
    />
  );
}

export default App;