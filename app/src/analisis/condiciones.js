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
 * Funciones trigonométricas cuyos ceros se repiten en familia (`k π`).
 */
const TRIGONOMETRICAS_PERIODICAS = new Set(["sin", "cos", "tan"]);

/**
 * Ecuación que resuelve una exclusión: `≠ 0` → `= 0`, `≠ 1` → `= 1`.
 */
const ECUACION_EXCLUSION = Object.freeze({
    "distinto-de-cero": "= 0",
    "distinto-de-uno": "= 1"
});

/**
 * Indica si la subexpresión de la restricción depende de la variable x.
 */
export function dependeDeLaVariable(ast) {
    return simbolosDeAST(ast).includes(VARIABLE);
}

/**
 * Indica si la x de la subexpresión aparece **solo** dentro de funciones
 * trigonométricas periódicas (`sin`, `cos`, `tan`); los parámetros sueltos no
 * cuentan.
 *
 * Esas subexpresiones tienen los ceros en familia (`sin(x) = 0` → `x = k π`),
 * y el CAS resuelve su inecuación dentro de un solo periodo
 * (`Solve(tan(x) ≠ 0, x)` → `{π / 2 > x, x > π / 2}`, README § 6.3). Por eso
 * sus restricciones «distinto de» se preguntan por la ecuación, como el coseno
 * de la tangente, y no por la inecuación.
 *
 * `1 + sin(x)` o `sin(x) * cos(x)` sí; `x + sin(x)` no (la x está también
 * fuera de la trigonométrica y sus ceros no son una familia de ese tipo).
 */
export function soloTrigonometrica(nodo) {
    if (!nodo || typeof nodo !== "object") {
        return false;
    }

    switch (nodo.tipo) {
        case "numero":
            return true;

        case "simbolo":
            return nodo.nombre !== VARIABLE;

        case "operacion":
            return Array.isArray(nodo.operandos)
                && nodo.operandos.every(soloTrigonometrica);

        case "funcion":
            return TRIGONOMETRICAS_PERIODICAS.has(nodo.nombre)
                || (Array.isArray(nodo.argumentos)
                    && nodo.argumentos.every(soloTrigonometrica));

        default:
            return false;
    }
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

    // Un denominador trigonométrico (`1/tan(x)`, `x/sen(x)`): sus ceros son
    // una familia (`k π`) y la inecuación `≠ 0` se acota a un periodo, así que
    // se pregunta por la ecuación, igual que el coseno de la tangente.
    const ecuacion = ECUACION_EXCLUSION[restriccion.condicion];

    if (ecuacion && soloTrigonometrica(restriccion.subexpresion)) {
        return { clase: "exclusion", condiciones: [`(${texto}) ${ecuacion}`] };
    }

    const condiciones = inecuaciones(restriccion.condicion, texto);

    if (!condiciones) {
        return { clase: "desconocida", condiciones: [] };
    }

    // Las inecuaciones trigonométricas las resuelve el CAS dentro de un solo
    // periodo (README § 6.3): el dominio es la repetición de esa vuelta. Se
    // marca para que el dominio lo sepa.
    return {
        clase: "inclusion",
        condiciones,
        ...(soloTrigonometrica(restriccion.subexpresion) ? { periodica: true } : {})
    };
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
