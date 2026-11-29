import { EJES } from '../data/ejercicios.js';
import { useAuth } from '../context/AuthContext.jsx';
import Cuadritos from './Cuadritos.jsx';

export default function Inicio({
  ejercicios,
  dominados,
  onElegirEje,
  onPracticaMixta,
  onIrDocente,
  onIrLogin,
}) {
  const { sesion, estaAutenticado, esDocente, cerrarSesion } = useAuth();
  return (
    <main className="pagina inicio">
      <header className="inicio__encabezado">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <p className="marca">OH Simce <span>Matemática 4° básico</span></p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            {estaAutenticado ? (
              <>
                <span style={{ fontSize: '0.9rem', opacity: 0.85 }}>
                  Hola, <strong>{sesion.nombre}</strong>
                </span>
                {esDocente && (
                  <button type="button" className="boton boton--principal" onClick={onIrDocente}>
                    Panel Docente
                  </button>
                )}
                <button type="button" className="boton boton--texto" onClick={cerrarSesion}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <button type="button" className="boton boton--texto" onClick={onIrLogin}>
                  Iniciar sesión
                </button>
                <button type="button" className="boton boton--suave" onClick={onIrDocente}>
                  Acceso Docente
                </button>
              </>
            )}
          </div>
        </div>

        <h1>¿Qué quieres practicar hoy?</h1>
        <p className="inicio__intro">
          Elige un tema y responde con calma. Si te equivocas, te mostramos dónde
          estuvo el error para que lo intentes otra vez.
        </p>
      </header>

      <ul className="indice">
        {EJES.map((eje) => {
          const delEje = ejercicios.filter((e) => e.eje === eje.id);
          const logrados = delEje.filter((e) => dominados[e.id]).length;
          return (
            <li key={eje.id}>
              <button
                type="button"
                className="indice__fila"
                style={{ '--eje': `var(--eje-${eje.id})` }}
                onClick={() => onElegirEje(eje.id)}
                disabled={delEje.length === 0}
              >
                <span className="indice__papel" aria-hidden="true" />
                <span className="indice__texto">
                  <span className="indice__nombre">{eje.nombre}</span>
                  <span className="indice__desc">{eje.descripcion}</span>
                </span>
                <span className="indice__progreso">
                  <Cuadritos
                    estados={delEje.map((_, i) => (i < logrados ? 'pintado' : 'vacio'))}
                    etiqueta={`${logrados} de ${delEje.length} ejercicios logrados`}
                  />
                  <span className="indice__cuenta">
                    {logrados} de {delEje.length}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section className="mixta">
        <div>
          <h2>Práctica mixta</h2>
          <p>
            Preguntas de todos los temas mezclados, como en el SIMCE. Mezclar temas
            te ayuda a recordar mejor.
          </p>
        </div>
        <button
          type="button"
          className="boton boton--principal"
          onClick={onPracticaMixta}
          disabled={ejercicios.length === 0}
        >
          Empezar práctica mixta
        </button>
      </section>
    </main>
  );
}