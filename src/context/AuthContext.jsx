import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loginUsuario, renovarToken } from '../services/api.js';

const CLAVE_SESION = 'oh-simce-sesion-jwt';
const AuthContext = createContext(null);

/**
 * Decodifica el payload de un JWT (Base64Url) sin librerías externas
 * para inspeccionar su fecha de expiración (exp).
 */
function decodificarJwt(token) {
  try {
    const partePayload = token.split('.')[1];
    if (!partePayload) return null;
    const base64 = partePayload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function tokenVigente(token) {
  const payload = decodificarJwt(token);
  if (!payload || !payload.exp) return false;
  // Margen de 10 segundos antes de expirar
  return payload.exp * 1000 > Date.now() + 10_000;
}

function leerSesionGuardada() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesionGuardada);
  const [verificando, setVerificando] = useState(true);

  const guardarSesion = useCallback((datos) => {
    setSesion(datos);
    try {
      if (datos) {
        localStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
      } else {
        localStorage.removeItem(CLAVE_SESION);
      }
    } catch {
      // Ignorar errores de almacenamiento privado
    }
  }, []);

  const cerrarSesion = useCallback(() => {
    guardarSesion(null);
  }, [guardarSesion]);

  // Al cargar o recargar la página (F5), valida el token guardado y lo renueva si expiró
  useEffect(() => {
    let activo = true;

    async function verificarPersistencia() {
      const guardada = leerSesionGuardada();
      if (!guardada?.token) {
        if (activo) setVerificando(false);
        return;
      }

      if (tokenVigente(guardada.token)) {
        if (activo) {
          setSesion(guardada);
          setVerificando(false);
        }
        return;
      }

      // Si el access token expiró pero hay refreshToken vigente, lo renovamos
      if (guardada.refreshToken && tokenVigente(guardada.refreshToken)) {
        try {
          const renovada = await renovarToken(guardada.refreshToken);
          const nuevaSesion = { ...guardada, ...renovada };
          if (activo) guardarSesion(nuevaSesion);
        } catch {
          if (activo) guardarSesion(null);
        }
      } else {
        if (activo) guardarSesion(null);
      }

      if (activo) setVerificando(false);
    }

    verificarPersistencia();
    return () => {
      activo = false;
    };
  }, [guardarSesion]);

  async function iniciarSesion(username, password) {
    const datos = await loginUsuario(username, password);
    guardarSesion(datos);
    return datos;
  }

  const valor = {
    sesion,
    verificando,
    estaAutenticado: Boolean(sesion?.token),
    esDocente: sesion?.rol === 'ROLE_DOCENTE',
    esEstudiante: sesion?.rol === 'ROLE_ESTUDIANTE',
    iniciarSesion,
    cerrarSesion,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}