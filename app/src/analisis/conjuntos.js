/**
 * Representación de un conjunto de números en notación de intervalos.
 *
 * El CAS devuelve el dominio ya resuelto como una lista de condiciones
 * ("x < 1", "0 ≤ x < 1"). Aquí solo se reformatea esa lista a la notación
 * habitual ([-1, 3), ℝ - {1}, ...). No se resuelve nada: las condiciones
 * vienen calculadas por GeoGebra.
 */

import { VARIABLE } from "../matematicas/index.js";

const OPERADORES = new Set(["<", ">", "≤", "≥", "="]);

const INVERTIDOS = Object.freeze({
    "<": ">",
    ">": "<",
    "≤": "≥",
    "≥": "≤",
    "=": "="
});

/**
 * Separa un lado de la condición en operador y expresión.
 * Con desdeInicio = true el operador es el primer token ("< 3");
 * con desdeInicio = false es el último ("-1 ≤").
 */
function partirLado(tokens, desdeInicio) {
    if (tokens.length === 0) {
        return null;
    }

    const operador = desdeInicio ? tokens[0] : tokens[tokens.length - 1];

    if (!OPERADORES.has(operador)) {
        return null;
    }

    const valor = (desdeInicio ? tokens.slice(1) : tokens.slice(0, -1))
        .join(" ")
        .trim();

    return valor === "" ? null : { operador, valor };
}

function conUnLado(operador, valor) {
    switch (operador) {
        case "=":
            return { punto: valor, inferior: null, superior: null };
        case "<":
            return {
                punto: null,
                inferior: null,
                superior: { valor, incluido: false }
            };
        case "≤":
            return {
                punto: null,
                inferior: null,
                superior: { valor, incluido: true }
            };
        case ">":
            return {
                punto: null,
                inferior: { valor, incluido: false },
                superior: null
            };
        default:
            return {
                punto: null,
                inferior: { valor, incluido: true },
                superior: null
            };
    }
}

/**
 * Interpreta una condición del CAS como intervalo.
 *
 *   "x < 1"       → (-∞, 1)
 *   "-1 ≤ x < 3"  → [-1, 3)
 *   "π / 2 > x"   → (-∞, π / 2)
 *   "x = 2"       → punto 2
 *
 * Devuelve null si la condición no tiene la forma esperada.
 */
export function interpretarCondicion(texto) {
    if (typeof texto !== "string") {
        return null;
    }

    const tokens = texto.trim().split(/\s+/).filter(token => token !== "");
    const posicion = tokens.indexOf(VARIABLE);

    if (posicion === -1) {
        return null;
    }

    const izquierda = partirLado(tokens.slice(0, posicion), false);
    const derecha = partirLado(tokens.slice(posicion + 1), true);

    if (izquierda && !derecha) {
        // "expresión operador x": se invierte el operador.
        return conUnLado(INVERTIDOS[izquierda.operador], izquierda.valor);
    }

    if (!izquierda && derecha) {
        return conUnLado(derecha.operador, derecha.valor);
    }

    if (izquierda && derecha) {
        if (izquierda.operador !== "<" && izquierda.operador !== "≤") {
            return null;
        }

        return {
            punto: null,
            inferior: {
                valor: izquierda.valor,
                incluido: izquierda.operador === "≤"
            },
            superior: {
                valor: derecha.valor,
                incluido: derecha.operador === "≤"
            }
        };
    }

    return null;
}

/**
 * Devuelve el valor de una solución de ecuación: "x = k_{1} π" → "k_{1} π".
 */
export function valorDeSolucion(condicion) {
    const separador = condicion.indexOf("=");

    return separador === -1
        ? condicion.trim()
        : condicion.slice(separador + 1).trim();
}

function formatearIntervalo(intervalo) {
    if (intervalo.punto) {
        return `{${intervalo.punto}}`;
    }

    const izquierda = intervalo.inferior === null
        ? "(-∞"
        : `${intervalo.inferior.incluido ? "[" : "("}${intervalo.inferior.valor}`;

    const derecha = intervalo.superior === null
        ? "+∞)"
        : `${intervalo.superior.valor}${intervalo.superior.incluido ? "]" : ")"}`;

    return `${izquierda}, ${derecha}`;
}

/**
 * Detecta el patrón "toda la recta menos unos puntos": (-∞, a), (a, b), (b, +∞)
 * con los extremos abiertos. Devuelve la lista de puntos o null.
 */
function huecosDe(intervalos) {
    const primero = intervalos[0];

    if (primero.punto
        || primero.inferior !== null
        || primero.superior === null
        || primero.superior.incluido) {
        return null;
    }

    const huecos = [primero.superior.valor];

    for (let indice = 1; indice < intervalos.length; indice += 1) {
        const anterior = intervalos[indice - 1];
        const actual = intervalos[indice];

        if (actual.punto
            || actual.inferior === null
            || actual.inferior.incluido
            || actual.inferior.valor !== anterior.superior?.valor) {
            return null;
        }

        if (actual.superior === null) {
            return indice === intervalos.length - 1 ? huecos : null;
        }

        if (actual.superior.incluido) {
            return null;
        }

        huecos.push(actual.superior.valor);
    }

    return null;
}

/**
 * Une intervalos contiguos que comparten la cota y en los que al menos uno la
 * incluye: [0, 2) + [2, +∞) → [0, +∞). (-∞, 1) + (1, +∞) no se une.
 */
function fusionarContiguos(intervalos) {
    const fusionados = [];

    intervalos.forEach(intervalo => {
        const anterior = fusionados[fusionados.length - 1];

        const contiguos = anterior
            && !anterior.punto
            && !intervalo.punto
            && anterior.superior !== null
            && intervalo.inferior !== null
            && anterior.superior.valor === intervalo.inferior.valor
            && (anterior.superior.incluido || intervalo.inferior.incluido);

        if (contiguos) {
            fusionados[fusionados.length - 1] = {
                punto: null,
                inferior: anterior.inferior,
                superior: intervalo.superior
            };

            return;
        }

        fusionados.push(intervalo);
    });

    return fusionados;
}

function conExclusiones(base, exclusiones) {
    if (exclusiones.length === 0) {
        return base;
    }

    const conjunto = `{${exclusiones.join(", ")}}`;

    if (base === null || base === "ℝ") {
        return `ℝ - ${conjunto}`;
    }

    if (base.startsWith("ℝ - {")) {
        const interior = base.slice("ℝ - {".length, -1);

        return `ℝ - {${interior}, ${exclusiones.join(", ")}}`;
    }

    return `${base} - ${conjunto}`;
}

/**
 * Escribe una lista de condiciones del CAS como conjunto de números.
 *
 *   ["x < 1", "x > 1"]          → "ℝ - {1}"
 *   ["0 ≤ x < 1", "x > 1"]      → "[0, 1) ∪ (1, +∞)"
 *   [], ["k_{1} π + 1 / 2 π"]    → "ℝ - {k_{1} π + 1 / 2 π}"
 *
 * Devuelve null si alguna condición no se puede interpretar, para que quien
 * lo use muestre el texto original en lugar de inventar una notación.
 */
/**
 * Estructura del conjunto, para poder formatearlo en texto o en HTML.
 *
 *   { tipo: "recta", exclusiones }
 *   { tipo: "rectaMenosPuntos", puntos, exclusiones }
 *   { tipo: "intervalos", intervalos, exclusiones }
 *
 * Devuelve null si alguna condición no se puede interpretar.
 */
export function estructurarConjunto(condiciones, exclusiones = []) {
    const intervalos = [];

    for (const condicion of condiciones) {
        const intervalo = interpretarCondicion(condicion);

        if (!intervalo) {
            return null;
        }

        intervalos.push(intervalo);
    }

    const fusionados = fusionarContiguos(intervalos);
    const copia = [...exclusiones];

    if (fusionados.length === 0) {
        return { tipo: "recta", exclusiones: copia };
    }

    if (fusionados.length === 1
        && fusionados[0].punto === null
        && fusionados[0].inferior === null
        && fusionados[0].superior === null) {
        return { tipo: "recta", exclusiones: copia };
    }

    const huecos = huecosDe(fusionados);

    if (huecos !== null) {
        return { tipo: "rectaMenosPuntos", puntos: huecos, exclusiones: copia };
    }

    return { tipo: "intervalos", intervalos: fusionados, exclusiones: copia };
}

function baseDeConjunto(estructura) {
    switch (estructura.tipo) {
        case "recta":
            return "ℝ";
        case "rectaMenosPuntos":
            return `ℝ - {${estructura.puntos.join(", ")}}`;
        default:
            return estructura.intervalos.map(formatearIntervalo).join(" ∪ ");
    }
}

export function formatearConjunto(condiciones, exclusiones = []) {
    const estructura = estructurarConjunto(condiciones, exclusiones);

    if (estructura === null) {
        return null;
    }

    return conExclusiones(baseDeConjunto(estructura), estructura.exclusiones);
}
