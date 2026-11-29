const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';
const CLAVE_SESION = 'oh-simce-sesion-jwt';

function obtenerSesionLocal() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function loginUsuario(username, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Credenciales inválidas');
  }
  return data;
}

export async function renovarToken(refreshToken) {
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo renovar la sesión');
  }
  return data;
}

/**
 * Envuelve fetch agregando el token Bearer de localStorage.
 * Si el backend responde 401 y existe refreshToken, renueva y reintenta una vez.
 */
async function fetchAutenticado(url, opciones = {}) {
  const sesion = obtenerSesionLocal();
  const headers = {
    ...(opciones.headers || {}),
    ...(sesion?.token ? { Authorization: `Bearer ${sesion.token}` } : {}),
  };

  let res = await fetch(url, { ...opciones, headers });

  if (res.status === 401 && sesion?.refreshToken) {
    try {
      const renovada = await renovarToken(sesion.refreshToken);
      const actualizada = { ...sesion, ...renovada };
      localStorage.setItem(CLAVE_SESION, JSON.stringify(actualizada));

      res = await fetch(url, {
        ...opciones,
        headers: {
          ...headers,
          Authorization: `Bearer ${renovada.token}`,
        },
      });
    } catch {
      localStorage.removeItem(CLAVE_SESION);
      throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
    }
  }

  if (res.status === 403) {
    throw new Error('No tienes permisos de docente para realizar esta acción.');
  }

  return res;
}

function normalizarEjercicio(item) {
  const contenido = item.contenido || {};
  return {
    id: item.id,
    eje: item.eje,
    tema: item.tema || 'general',
    tipo: item.tipo || 'alternativas',
    orden: item.orden ?? 0,
    enunciado: contenido.enunciado || '',
    visual: contenido.visual || null,
    opciones: contenido.opciones || [],
    pistas: contenido.pistas || [],
    solucion: contenido.solucion || '',
  };
}

function empaquetarEjercicio(datos) {
  return {
    id: datos.id,
    eje: datos.eje,
    tema: datos.tema || datos.eje,
    tipo: datos.tipo || 'alternativas',
    orden: Number(datos.orden ?? 0),
    contenido: {
      enunciado: datos.enunciado,
      visual: datos.visual || null,
      opciones: datos.opciones,
      pistas: datos.pistas,
      solucion: datos.solucion,
    },
  };
}

export async function obtenerEjercicios(eje = null) {
  const url = eje
    ? `${API_URL}/ejercicios?eje=${encodeURIComponent(eje)}`
    : `${API_URL}/ejercicios`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Error al cargar ejercicios (${res.status})`);
  const lista = await res.json();

  return lista
    .map(normalizarEjercicio)
    .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
}

export async function crearEjercicio(datos) {
  const res = await fetchAutenticado(`${API_URL}/ejercicios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(empaquetarEjercicio(datos)),
  });
  if (!res.ok) throw new Error(`Error al crear ejercicio (${res.status})`);
  return normalizarEjercicio(await res.json());
}

export async function actualizarEjercicio(id, datos) {
  const res = await fetchAutenticado(`${API_URL}/ejercicios/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(empaquetarEjercicio({ ...datos, id })),
  });
  if (!res.ok) throw new Error(`Error al actualizar ejercicio (${res.status})`);
  return normalizarEjercicio(await res.json());
}

export async function eliminarEjercicio(id) {
  const res = await fetchAutenticado(`${API_URL}/ejercicios/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(`Error al eliminar ejercicio (${res.status})`);
}

export async function registrarIntento(intento) {
  try {
    await fetch(`${API_URL}/intentos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(intento),
    });
  } catch {
    // Tolerante a fallos para no interrumpir la práctica del estudiante
  }
}

export async function obtenerEstadisticas() {
  const res = await fetchAutenticado(`${API_URL}/intentos/estadisticas`);
  if (!res.ok) throw new Error(`Error al cargar estadísticas (${res.status})`);
  return res.json();
}