/**
 * Evaluación numérica de contraste.
 *
 * IMPORTANTE: este módulo no decide propiedades matemáticas del análisis.
 * El dominio resuelto, los límites, las discontinuidades y las asíntotas
 * se delegarán en los motores de GeoGebra y su CAS (etapa de integración).
 * Aquí solo se evalúa la expresión para:
 *
 *   · comprobar que el AST conserva fielmente lo escrito;
 *   · contrastar más adelante los resultados que devuelva GeoGebra.
 *
 * Convenios:
 *   · Ángulos en radianes.
 *   · Se devuelve undefined cuando la expresión no está definida en el
 *     punto (división por cero, logaritmo no positivo, raíz par de un
 *     número negativo, tangente en un polo...).
 *   · Los desbordamientos de coma flotante (por ejemplo exp(1000)) no son
 *     una indefinición matemática: se devuelve Infinity.
 */

import { CONSTANTES, FUNCIONES, esConstante } from "./catalogo.js";
import { ErrorExpresion, TIPOS_ERROR } from "./errores.js";
import { potenciaReal } from "./numeros.js";

function valorDeSimbolo(nodo, ambito) {
    if (esConstante(nodo.nombre)) {
        return CONSTANTES[nodo.nombre];
    }

    if (Object.hasOwn(ambito, nodo.nombre)) {
        const valor = ambito[nodo.nombre];

        if (typeof valor !== "number" || Number.isNaN(valor)) {
            throw new ErrorExpresion(
                TIPOS_ERROR.SIMBOLO,
                `El valor asignado a «${nodo.nombre}» no es un número.`,
                nodo.posicion
            );
        }

        return valor;
    }

    throw new ErrorExpresion(
        TIPOS_ERROR.SIMBOLO,
        `No hay ningún valor asignado a «${nodo.nombre}».`,
        nodo.posicion
    );
}

function evaluarOperacion(nodo, ambito) {
    const valores = nodo.operandos.map(operando => evaluarAST(operando, ambito));

    if (nodo.operandos.length === 1) {
        if (valores[0] === undefined) {
            return undefined;
        }

        if (nodo.operador === "-") {
            return -valores[0];
        }

        if (nodo.operador === "+") {
            return valores[0];
        }

        return undefined;
    }

    const [izquierdo, derecho] = valores;

    if (izquierdo === undefined || derecho === undefined) {
        return undefined;
    }

    switch (nodo.operador) {
        case "+":
            return izquierdo + derecho;
        case "-":
            return izquierdo - derecho;
        case "*":
            return izquierdo * derecho;
        case "/":
            return derecho === 0 ? undefined : izquierdo / derecho;
        case "^":
            return potenciaReal(izquierdo, derecho);
        default:
            throw new ErrorExpresion(
                TIPOS_ERROR.SINTACTICO,
                `Operador desconocido: «${nodo.operador}».`,
                nodo.posicion
            );
    }
}

function evaluarFuncion(nodo, ambito) {
    const argumentos = nodo.argumentos.map(argumento => evaluarAST(argumento, ambito));

    if (argumentos.some(argumento => argumento === undefined)) {
        return undefined;
    }

    const definicion = FUNCIONES[nodo.nombre];

    if (!definicion) {
        throw new ErrorExpresion(
            TIPOS_ERROR.FUNCION_DESCONOCIDA,
            `La función «${nodo.nombre}» no está admitida.`,
            nodo.posicion
        );
    }

    return definicion.evaluar(argumentos);
}

/**
 * Evalúa el AST con los valores indicados en el ámbito.
 *
 * @param {object} nodo   Raíz del AST.
 * @param {object} ambito Valores de la variable y de los parámetros.
 * @returns {number|undefined}
 */
export function evaluarAST(nodo, ambito = {}) {
    switch (nodo.tipo) {
        case "numero":
            return nodo.valor;

        case "simbolo":
            return valorDeSimbolo(nodo, ambito);

        case "operacion":
            return evaluarOperacion(nodo, ambito);

        case "funcion":
            return evaluarFuncion(nodo, ambito);

        default:
            throw new ErrorExpresion(
                TIPOS_ERROR.SINTACTICO,
                `No se puede evaluar un nodo de tipo «${nodo.tipo}».`,
                nodo.posicion ?? null
            );
    }
}
