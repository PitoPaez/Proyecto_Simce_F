const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

/**
 * Convierte el DTO de Spring Boot:
 *   { id, eje, tema, tipo, orden, contenido: { enunciado, visual, opciones, pistas, solucion } }
 * Al formato plano que consumen Practica.jsx y Visual.jsx:
 *   { id, eje, tema, tipo, orden, enunciado, visual, opciones, pistas, solucion }
 */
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

/**
 * Empaqueta el formato plano del formulario docente hacia la entidad Ejercicio de Spring Boot.
 */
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
  const res = await fetch(`${API_URL}/ejercicios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(empaquetarEjercicio(datos)),
  });
  if (!res.ok) throw new Error(`Error al crear ejercicio (${res.status})`);
  return normalizarEjercicio(await res.json());
}

export async function actualizarEjercicio(id, datos) {
  const res = await fetch(`${API_URL}/ejercicios/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(empaquetarEjercicio({ ...datos, id })),
  });
  if (!res.ok) throw new Error(`Error al actualizar ejercicio (${res.status})`);
  return normalizarEjercicio(await res.json());
}

export async function eliminarEjercicio(id) {
  const res = await fetch(`${API_URL}/ejercicios/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(`Error al eliminar ejercicio (${res.status})`);
}

/**
 * Registra el resultado de una pregunta respondida en Practica.jsx.
 * Tolerante a fallos mientras implementamos el endpoint /intentos en el backend.
 */
export async function registrarIntento(intento) {
  try {
    await fetch(`${API_URL}/intentos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(intento),
    });
  } catch {
    // No interrumpimos la experiencia del niño si el endpoint aún no está activo.
  }
}

export async function obtenerEstadisticas() {
  const res = await fetch(`${API_URL}/intentos/estadisticas`);
  if (!res.ok) throw new Error(`Error al cargar estadísticas (${res.status})`);
  return res.json();
}