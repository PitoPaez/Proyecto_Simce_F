describe('OH Simce - Pruebas Unitarias Frontend (Jasmine + Karma)', function () {

  // --- FE-01: Validación de vigencia de JWT (AuthContext.jsx) ---
  function decodificarJwt(token) {
    try {
      const partePayload = token.split('.')[1];
      if (!partePayload) return null;
      const base64 = partePayload.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }

  function tokenVigente(token) {
    const payload = decodificarJwt(token);
    if (!payload || !payload.exp) return false;
    return payload.exp * 1000 > Date.now() + 10000;
  }

  function crearJwtPrueba(expSegundos) {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = btoa(JSON.stringify({ sub: 'docente', rol: 'ROLE_DOCENTE', exp: expSegundos }));
    return `${header}.${payload}.firma-demo`;
  }

  it('FE-01a: reconoce como vigente un token JWT con expiración futura', function () {
    const futuro = Math.floor(Date.now() / 1000) + 3600;
    const token = crearJwtPrueba(futuro);
    expect(decodificarJwt(token).rol).toBe('ROLE_DOCENTE');
    expect(tokenVigente(token)).toBeTrue();
  });

  it('FE-01b: detecta como vencido un token JWT expirado', function () {
    const pasado = Math.floor(Date.now() / 1000) - 60;
    const token = crearJwtPrueba(pasado);
    expect(tokenVigente(token)).toBeFalse();
  });

  // --- FE-02: Transformación de ejercicios con JSON polimórfico (api.js) ---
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

  it('FE-02: normaliza y vuelve a empaquetar correctamente un ejercicio con visual SVG', function () {
    const crudo = {
      id: 'num-fraccion',
      eje: 'numeros',
      tema: 'fracciones',
      tipo: 'alternativas',
      orden: 4,
      contenido: {
        enunciado: 'Que fraccion esta pintada?',
        visual: { tipo: 'fraccion', partes: 8, pintadas: 3 },
        opciones: [{ texto: '3/8', correcta: true }],
        pistas: ['Cuenta el total de partes.'],
        solucion: '3 de 8 partes equivalen a 3/8.',
      },
    };

    const normalizado = normalizarEjercicio(crudo);
    expect(normalizado.enunciado).toBe('Que fraccion esta pintada?');
    expect(normalizado.visual.tipo).toBe('fraccion');

    const reempaquetado = empaquetarEjercicio(normalizado);
    expect(reempaquetado.contenido.solucion).toBe('3 de 8 partes equivalen a 3/8.');
    expect(reempaquetado.contenido.visual.partes).toBe(8);
  });

  // --- FE-03: Validación del formulario de preguntas (FormularioPregunta.jsx) ---
  function validarFormularioPregunta({ enunciado, solucion, opciones, pistas, visualJson }) {
    if (!enunciado.trim() || !solucion.trim()) return 'Enunciado y solución obligatorios';
    if (opciones.some((o) => !o.texto.trim())) return 'Faltan alternativas';
    if (opciones.some((o) => !o.correcta && !o.feedback.trim())) return 'Falta feedback en distractor';
    if (visualJson && visualJson.trim()) {
      try {
        JSON.parse(visualJson);
      } catch {
        return 'JSON visual inválido';
      }
    }
    if (pistas.map((p) => p.trim()).filter(Boolean).length === 0) return 'Falta pista';
    return null;
  }

  it('FE-03a: rechaza una pregunta si un distractor no tiene retroalimentación', function () {
    const error = validarFormularioPregunta({
      enunciado: 'Cuanto es 6 x 8?',
      solucion: '6 x 8 = 48',
      opciones: [
        { texto: '48', correcta: true, feedback: '' },
        { texto: '14', correcta: false, feedback: '' },
        { texto: '42', correcta: false, feedback: 'Es 6 x 7' },
        { texto: '54', correcta: false, feedback: 'Es 6 x 9' },
      ],
      pistas: ['Suma 8 seis veces'],
      visualJson: '{"tipo":"arreglo","filas":6,"columnas":8}',
    });
    expect(error).toBe('Falta feedback en distractor');
  });

  it('FE-03b: rechaza una pregunta si el JSON del apoyo visual tiene error de sintaxis', function () {
    const error = validarFormularioPregunta({
      enunciado: 'Cuanto es 6 x 8?',
      solucion: '6 x 8 = 48',
      opciones: [
        { texto: '48', correcta: true, feedback: '' },
        { texto: '14', correcta: false, feedback: 'Sumaste' },
        { texto: '42', correcta: false, feedback: 'Es 6 x 7' },
        { texto: '54', correcta: false, feedback: 'Es 6 x 9' },
      ],
      pistas: ['Suma 8 seis veces'],
      visualJson: '{tipo: arreglo}', // JSON inválido sin comillas
    });
    expect(error).toBe('JSON visual inválido');
  });

  it('FE-03c: aprueba una pregunta válida con 4 alternativas, pistas y JSON visual correcto', function () {
    const error = validarFormularioPregunta({
      enunciado: 'Cuanto es 6 x 8?',
      solucion: '6 x 8 = 48',
      opciones: [
        { texto: '48', correcta: true, feedback: '' },
        { texto: '14', correcta: false, feedback: 'Sumaste' },
        { texto: '42', correcta: false, feedback: 'Es 6 x 7' },
        { texto: '54', correcta: false, feedback: 'Es 6 x 9' },
      ],
      pistas: ['Suma 8 seis veces'],
      visualJson: '{"tipo":"arreglo","filas":6,"columnas":8}',
    });
    expect(error).toBeNull();
  });
});