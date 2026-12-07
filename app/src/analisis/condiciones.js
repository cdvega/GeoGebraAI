/**
 * Traducción de las restricciones de dominio al lenguaje de GeoGebra.
 *
 * El motor matemático registra las restricciones sin resolver (denominador
 * distinto de cero, radicando no negativo...). Este módulo las convierte en
 * condiciones que entiende el CAS, reutilizando textoGeoGebra para que la
 * unidad angular sea la misma que la del dibujo.
 *
 * No se resuelve nada: eso corresponde al CAS.
 */

import { VARIABLE, crearFuncion, simbolosDeAST } from "../matematicas/index.js";
import { RADIANES } from "../geogebra/unidadAngular.js";
import { textoGeoGebra } from "../geogebra/textoGeoGebra.js";

const INECUACIONES = Object.freeze({
    "distinto-de-cero": "≠ 0",
    "distinto-de-uno": "≠ 1",
    "mayor-que-cero": "> 0",
    "mayor-o-igual-que-cero": "≥ 0"
});

/**
 * Indica si la subexpresión de la restricción depende de la variable x.
 */
export function dependeDeLaVariable(ast) {
    return simbolosDeAST(ast).includes(VARIABLE);
}

function inecuaciones(condicion, texto) {
    if (condicion === "en-menos-uno-uno") {
        return [`(${texto}) ≥ -1`, `(${texto}) ≤ 1`];
    }

    const operador = INECUACIONES[condicion];

    return operador ? [`(${texto}) ${operador}`] : null;
}

/**
 * Clasifica una restricción del motor matemático.
 *
 * Devuelve { clase, condiciones } con una de estas clases:
 *
 *   · inclusion    → condición que define el dominio; se combinan con ∧.
 *   · exclusion    → valores que hay que excluir (tangente).
 *   · sin-variable → afecta a un parámetro, no al dominio en x.
 *   · imposible    → el dominio es vacío.
 *   · desconocida  → no hay traducción conocida para esa condición.
 */
export function traducirRestriccion(restriccion, { unidadAngular = RADIANES } = {}) {
    if (restriccion.imposible) {
        return { clase: "imposible", condiciones: [] };
    }

    const texto = textoGeoGebra(restriccion.subexpresion, { unidadAngular });

    if (!dependeDeLaVariable(restriccion.subexpresion)) {
        // Condición sobre un parámetro (no sobre x): se conserva completa
        // ((a) ≥ 0, (a) ≠ 0…) para poder comprobarla con el valor del deslizador
        // y, si no se cumple, dejar el dominio vacío.
        const condicionesParametro = inecuaciones(restriccion.condicion, texto);

        return { clase: "sin-variable", condiciones: condicionesParametro ?? [texto] };
    }

    // La tangente no está definida donde se anula el coseno del ángulo. Se
    // pregunta por la ecuación, no por la inecuación, para obtener la solución
    // general (con k₁ entero) en lugar de un único periodo.
    if (restriccion.condicion === "coseno-distinto-de-cero") {
        const coseno = textoGeoGebra(
            crearFuncion(
                "cos",
                [restriccion.subexpresion],
                restriccion.subexpresion.posicion ?? null
            ),
            { unidadAngular }
        );

        return { clase: "exclusion", condiciones: [`${coseno} = 0`] };
    }

    const condiciones = inecuaciones(restriccion.condicion, texto);

    if (!condiciones) {
        return { clase: "desconocida", condiciones: [] };
    }

    return { clase: "inclusion", condiciones };
}

/**
 * Condiciones que describen el intervalo declarado de un tramo.
 *
 * Los extremos infinitos no generan condición: no limitan el dominio.
 */
export function condicionesDeIntervalo(intervalo) {
    const condiciones = [];
    const inferior = intervalo?.inferior;
    const superior = intervalo?.superior;

    if (inferior && !inferior.infinito) {
        condiciones.push(`x ${inferior.incluido ? "≥" : ">"} ${inferior.texto}`);
    }

    if (superior && !superior.infinito) {
        condiciones.push(`x ${superior.incluido ? "≤" : "<"} ${superior.texto}`);
    }

    return condiciones;
}
