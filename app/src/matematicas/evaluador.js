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

/**
 * Aproxima un número real por una fracción p/q con denominador acotado
 * mediante fracciones continuas. Devuelve null si la aproximación no es
 * exacta dentro de la tolerancia, para no confundir un irracional con
 * una fracción (pi no debe tratarse como 355/113).
 */
export function aproximarRacional(valor, denominadorMaximo = 1000) {
    if (!Number.isFinite(valor) || Number.isNaN(valor)) {
        return null;
    }

    const signo = valor < 0 ? -1 : 1;
    let resto = Math.abs(valor);

    // h_{-2}, h_{-1} y k_{-2}, k_{-1} del algoritmo de fracciones continuas.
    let numeradorAnterior = 0;
    let numerador = 1;
    let denominadorAnterior = 1;
    let denominador = 0;

    for (let paso = 0; paso < 64; paso += 1) {
        const entero = Math.floor(resto);
        const siguienteNumerador = entero * numerador + numeradorAnterior;
        const siguienteDenominador = entero * denominador + denominadorAnterior;

        if (siguienteDenominador > denominadorMaximo) {
            break;
        }

        numeradorAnterior = numerador;
        numerador = siguienteNumerador;

        denominadorAnterior = denominador;
        denominador = siguienteDenominador;

        const fraccion = resto - entero;

        if (fraccion < 1e-15) {
            break;
        }

        resto = 1 / fraccion;
    }

    if (denominador === 0) {
        return null;
    }

    const aproximado = (signo * numerador) / denominador;

    if (Math.abs(aproximado - valor) > 1e-12) {
        return null;
    }

    return { numerador: signo * numerador, denominador };
}

/**
 * Potencia real: permite raíces de índice impar de números negativos
 * ((-8)^(1/3) = -2) y rechaza los casos que no tienen valor real
 * ((-8)^(1/2), (-2)^pi).
 */
function potenciaReal(base, exponente) {
    if (Number.isNaN(base) || Number.isNaN(exponente)) {
        return undefined;
    }

    if (base === 0 && exponente < 0) {
        return undefined;
    }

    if (base >= 0 || Number.isInteger(exponente)) {
        return Math.pow(base, exponente);
    }

    const racional = aproximarRacional(exponente);

    if (racional === null || racional.denominador % 2 === 0) {
        return undefined;
    }

    const signo = racional.numerador % 2 === 0 ? 1 : -1;

    return signo * Math.pow(-base, racional.numerador / racional.denominador);
}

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
