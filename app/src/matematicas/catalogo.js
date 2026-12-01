/**
 * Catálogo de constantes y funciones admitidas por Descartes.
 *
 * La semántica es la de GeoGebra, no la de otras librerías:
 *
 *   · log(x)     → logaritmo decimal
 *   · ln(x)      → logaritmo natural
 *   · log(b, x)  → logaritmo en base b (el primer argumento es la base)
 *   · raiz(x)    → raíz cuadrada (equivalente a sqrt(x))
 *   · raiz(n, x) → raíz de índice n (el índice es el primer argumento)
 *
 * Los alias en castellano (sen, tg, arcsen, arccos, arctg) se resuelven al
 * nombre canónico en el analizador sintáctico.
 *
 * Los ángulos se tratan en radianes. La unidad angular real del applet
 * de GeoGebra se comprobará en la etapa de integración; no se supone.
 *
 * Cada función declara:
 *
 *   · aridad   → número de argumentos admitidos.
 *   · reglas   → restricciones de dominio deducibles de la estructura de
 *                la expresión (se registran, no se resuelven).
 *   · evaluar  → evaluación numérica de contraste. No decide propiedades
 *                matemáticas del análisis: eso corresponde a GeoGebra.
 */

import { potenciaReal } from "./numeros.js";

/**
 * Tolerancia para considerar que el coseno de un ángulo es cero.
 * Evita que tan(pi/2) devuelva un valor enorme por error de coma flotante.
 */
export const TOLERANCIA_COSENO = 1e-12;

export const CONSTANTES = Object.freeze({
    pi: Math.PI,
    "π": Math.PI,
    e: Math.E
});

export function esConstante(nombre) {
    return Object.hasOwn(CONSTANTES, nombre);
}

/**
 * Nombres alternativos de las funciones. El analizador los convierte al
 * nombre canónico antes de crear el nodo, de modo que el resto del motor
 * trabaja siempre con una única forma.
 */
export const ALIAS_FUNCIONES = Object.freeze({
    sen: "sin",
    tg: "tan",
    arcsen: "asin",
    arccos: "acos",
    arctg: "atan",
    "raíz": "raiz"
});

export function resolverFuncion(nombre) {
    return Object.hasOwn(ALIAS_FUNCIONES, nombre)
        ? ALIAS_FUNCIONES[nombre]
        : nombre;
}

export const FUNCIONES = Object.freeze({

    sin: {
        aridad: [1],
        descripcion: "Seno",
        reglas: [],
        evaluar: ([angulo]) => Math.sin(angulo)
    },

    cos: {
        aridad: [1],
        descripcion: "Coseno",
        reglas: [],
        evaluar: ([angulo]) => Math.cos(angulo)
    },

    tan: {
        aridad: [1],
        descripcion: "Tangente",
        reglas: [
            {
                tipo: "tangente",
                condicion: "coseno-distinto-de-cero",
                argumento: 0,
                mensaje: "La tangente no está definida cuando el coseno del ángulo es cero."
            }
        ],
        evaluar: ([angulo]) => (
            Math.abs(Math.cos(angulo)) < TOLERANCIA_COSENO
                ? undefined
                : Math.tan(angulo)
        )
    },

    asin: {
        aridad: [1],
        descripcion: "Arcoseno",
        reglas: [
            {
                tipo: "arco",
                condicion: "en-menos-uno-uno",
                argumento: 0,
                mensaje: "El argumento del arcoseno debe estar entre -1 y 1."
            }
        ],
        evaluar: ([valor]) => (
            valor < -1 || valor > 1 ? undefined : Math.asin(valor)
        )
    },

    acos: {
        aridad: [1],
        descripcion: "Arcocoseno",
        reglas: [
            {
                tipo: "arco",
                condicion: "en-menos-uno-uno",
                argumento: 0,
                mensaje: "El argumento del arcocoseno debe estar entre -1 y 1."
            }
        ],
        evaluar: ([valor]) => (
            valor < -1 || valor > 1 ? undefined : Math.acos(valor)
        )
    },

    atan: {
        aridad: [1],
        descripcion: "Arcotangente",
        reglas: [],
        evaluar: ([valor]) => Math.atan(valor)
    },

    sqrt: {
        aridad: [1],
        descripcion: "Raíz cuadrada",
        reglas: [
            {
                tipo: "radicando",
                condicion: "mayor-o-igual-que-cero",
                argumento: 0,
                mensaje: "El radicando de una raíz cuadrada no puede ser negativo."
            }
        ],
        evaluar: ([valor]) => (valor < 0 ? undefined : Math.sqrt(valor))
    },

    abs: {
        aridad: [1],
        descripcion: "Valor absoluto",
        reglas: [],
        evaluar: ([valor]) => Math.abs(valor)
    },

    exp: {
        aridad: [1],
        descripcion: "Exponencial",
        reglas: [],
        evaluar: ([valor]) => Math.exp(valor)
    },

    ln: {
        aridad: [1],
        descripcion: "Logaritmo natural",
        reglas: [
            {
                tipo: "logaritmo",
                condicion: "mayor-que-cero",
                argumento: 0,
                mensaje: "El argumento del logaritmo debe ser mayor que cero."
            }
        ],
        evaluar: ([valor]) => (valor <= 0 ? undefined : Math.log(valor))
    },

    log: {
        aridad: [1, 2],
        descripcion: "Logaritmo decimal log(x) o en base b: log(b, x)",
        reglas: [
            {
                tipo: "logaritmo",
                condicion: "mayor-que-cero",
                argumento: "ultimo",
                mensaje: "El argumento del logaritmo debe ser mayor que cero."
            },
            {
                tipo: "base-logaritmo",
                condicion: "mayor-que-cero",
                argumento: 0,
                aridad: 2,
                mensaje: "La base del logaritmo debe ser mayor que cero."
            },
            {
                tipo: "base-logaritmo",
                condicion: "distinto-de-uno",
                argumento: 0,
                aridad: 2,
                mensaje: "La base del logaritmo no puede ser 1."
            }
        ],
        evaluar: (argumentos) => {
            if (argumentos.length === 1) {
                const [valor] = argumentos;
                return valor > 0 ? Math.log10(valor) : undefined;
            }

            const [base, valor] = argumentos;

            if (base <= 0 || base === 1 || valor <= 0) {
                return undefined;
            }

            return Math.log(valor) / Math.log(base);
        }
    },

    raiz: {
        // raiz(x) es la raíz cuadrada y el analizador la normaliza a sqrt;
        // raiz(n, x) es la raíz de índice n (el índice va primero).
        aridad: [1, 2],
        descripcion: "Raíz cuadrada raiz(x) o de índice n: raiz(n, x)",
        reglas: [
            {
                tipo: "indice",
                condicion: "distinto-de-cero",
                argumento: 0,
                aridad: 2,
                mensaje: "El índice de una raíz no puede ser cero."
            }
        ],
        evaluar: (argumentos) => {
            if (argumentos.length === 1) {
                const [radicando] = argumentos;

                return radicando < 0 ? undefined : Math.sqrt(radicando);
            }

            const [indice, radicando] = argumentos;

            if (!Number.isFinite(indice) || indice === 0
                || !Number.isFinite(radicando)) {
                return undefined;
            }

            // Índice par o no entero: la raíz real exige un radicando no negativo.
            if (radicando < 0
                && (!Number.isInteger(indice) || Math.abs(indice) % 2 === 0)) {
                return undefined;
            }

            return potenciaReal(radicando, 1 / indice);
        }
    }
});
