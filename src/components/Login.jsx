import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login({ onExito, onVolver }) {
  const { iniciarSesion } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      const sesion = await iniciarSesion(username.trim(), password);
      onExito(sesion);
    } catch (err) {
      setError(err.message || 'Usuario o contraseña incorrectos.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="pagina login-pagina">
      <div className="login-caja">
        <p className="marca">
          OH Simce <span>Acceso al Sistema</span>
        </p>
        <h1>Iniciar sesión</h1>
        <p className="inicio__intro">
          Ingresa con tu cuenta de docente para administrar preguntas y revisar estadísticas, o con tu
          cuenta de estudiante.
        </p>

        {error && (
          <div className="panel panel--revisar" role="alert">
            <p>{error}</p>
          </div>
        )}

        <form className="login-form" onSubmit={manejarSubmit}>
          <label className="docente-campo">
            <span>Usuario</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej: docente"
              autoComplete="username"
              required
            />
          </label>

          <label className="docente-campo">
            <span>Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </label>

          <div className="resumen__acciones">
            <button type="submit" className="boton boton--principal" disabled={cargando}>
              {cargando ? 'Ingresando...' : 'Ingresar'}
            </button>
            <button type="button" className="boton boton--suave" onClick={onVolver}>
              Volver al inicio
            </button>
          </div>
        </form>

        <div className="login-atajos">
          <p>Cuentas de prueba:</p>
          <div className="login-atajos__botones">
            <button
              type="button"
              className="boton boton--texto"
              onClick={() => {
                setUsername('docente');
                setPassword('docente123');
              }}
            >
              Rellenar Docente
            </button>
            <button
              type="button"
              className="boton boton--texto"
              onClick={() => {
                setUsername('estudiante');
                setPassword('estudiante123');
              }}
            >
              Rellenar Estudiante
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}