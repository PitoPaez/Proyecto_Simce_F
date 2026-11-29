// Ejes de Matemática 4° básico (Bases Curriculares) que evalúa el SIMCE.
// Cada eje tiene un color de "papel lustre" definido en index.css (--eje-<id>).
export const EJES = [
  {
    id: 'numeros',
    nombre: 'Números y operaciones',
    descripcion: 'Sumar, restar, multiplicar y fracciones',
  },
  {
    id: 'patrones',
    nombre: 'Patrones y álgebra',
    descripcion: 'Secuencias y el número que falta',
  },
  {
    id: 'geometria',
    nombre: 'Geometría',
    descripcion: 'Cuerpos, figuras y ubicación en un mapa',
  },
  {
    id: 'medicion',
    nombre: 'Medición',
    descripcion: 'Área y tiempo',
  },
  {
    id: 'datos',
    nombre: 'Datos y probabilidades',
    descripcion: 'Leer gráficos y tablas',
  },
];

/*
  Formato de un ejercicio:
  - enunciado: la pregunta, en lenguaje simple.
  - visual: representación pictórica (método Concreto-Pictórico-Abstracto).
  - opciones: 4 alternativas como en el SIMCE. Cada distractor tiene una
    retroalimentación que explica el error típico que lo produce.
  - pistas: de la más general a la más concreta (andamiaje gradual).
  - solucion: el ejemplo resuelto que se muestra al acertar.
*/
