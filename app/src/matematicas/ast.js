/**
 * Representación interna de una expresión matemática.
 *
 * El árbol sintáctico abstracto (AST) es propio de Descartes: no depende
 * de GeoGebra ni de ninguna librería externa. Es deliberadamente fiel a lo
 * escrito por el usuario:
 *
 *   · No se simplifica nunca.
 *   · No se cancelan factores.
 *   · No se eliminan nodos.
 *
 * Por eso (x^2 - 1)/(x - 1) conserva la división por (x - 1) y, con ella,
 * la discontinuidad evitable en x = 1.
 *
 * Tipos de nodo:
 *
 *   { tipo: "numero",    valor, texto, posicion }
 *   { tipo: "simbolo",   nombre, posicion }
 *   { tipo: "operacion", operador, operandos, posicion }
 *   { tipo: "funcion",   nombre, argumentos, posicion }
 */

import { esConstante } from "./catalogo.js";

export function crearNumero(valor, texto, posicion = null) {
    return { tipo: "numero", valor, texto, posicion };
}

export function crearSimbolo(nombre, posicion = null) {
    return { tipo: "simbolo", nombre, posicion };
}

export function crearOperacion(operador, operandos, posicion = null) {
    return { tipo: "operacion", operador, operandos, posicion };
}

export function crearFuncion(nombre, argumentos, posicion = null) {
    return { tipo: "funcion", nombre, argumentos, posicion };
}

/**
 * Devuelve un AST con las apariciones de un símbolo sustituidas por otro
 * árbol. Se usa para evaluar una expresión en un extremo concreto dentro del
 * propio GeoGebra, de modo que los marcadores dependan de los parámetros.
 */
export function sustituirSimbolo(nodo, nombre, reemplazo) {
    switch (nodo.tipo) {
        case "numero":
            return nodo;

        case "simbolo":
            return nodo.nombre === nombre ? reemplazo : nodo;

        case "operacion":
            return crearOperacion(
                nodo.operador,
                nodo.operandos.map(hijo => sustituirSimbolo(hijo, nombre, reemplazo)),
                nodo.posicion
            );

        case "funcion":
            return crearFuncion(
                nodo.nombre,
                nodo.argumentos.map(hijo => sustituirSimbolo(hijo, nombre, reemplazo)),
                nodo.posicion
            );

        default:
            throw new Error(`No se puede sustituir en un nodo de tipo «${nodo.tipo}».`);
    }
}

/**
 * Nombres de símbolo que aparecen en la expresión, sin repeticiones y en
 * orden de primera aparición. Incluye la variable y las constantes; quien
 * necesite separarlas debe filtrar.
 */
export function simbolosDeAST(nodo) {
    const nombres = [];

    const visitar = (actual) => {
        if (actual.tipo === "simbolo") {
            if (!nombres.includes(actual.nombre)) {
                nombres.push(actual.nombre);
            }
            return;
        }

        if (actual.tipo === "operacion") {
            actual.operandos.forEach(visitar);
            return;
        }

        if (actual.tipo === "funcion") {
            actual.argumentos.forEach(visitar);
        }
    };

    visitar(nodo);

    return nombres;
}

/**
 * Indica si la expresión no depende de ninguna variable ni parámetro, es
 * decir, si solo contiene números y constantes (pi, e).
 */
export function esConstanteAST(nodo) {
    return simbolosDeAST(nodo).every(esConstante);
}

// Precedencia usada al reconstruir el texto de la expresión.
const PRECEDENCIA_OPERADOR = Object.freeze({
    "+": 1,
    "-": 1,
    "*": 2,
    "/": 2,
    "^": 4
});

const PRECEDENCIA_UNARIA = 3;
const PRECEDENCIA_ATOMO = 5;

function precedenciaDe(nodo) {
    if (nodo.tipo !== "operacion") {
        return PRECEDENCIA_ATOMO;
    }

    return nodo.operandos.length === 1
        ? PRECEDENCIA_UNARIA
        : PRECEDENCIA_OPERADOR[nodo.operador];
}

/**
 * Decide si un nodo hijo necesita paréntesis dentro del texto del padre.
 * Solo la potencia es asociativa por la derecha; el resto de operadores
 * binarios son asociativos por la izquierda.
 */
function necesitaParentesis(nodo, precedenciaPadre, lado) {
    const precedencia = precedenciaDe(nodo);

    if (precedencia < precedenciaPadre) return true;
    if (precedencia > precedenciaPadre) return false;

    const precedenciaPotencia = PRECEDENCIA_OPERADOR["^"];

    return lado === "izquierda"
        ? precedenciaPadre === precedenciaPotencia
        : precedenciaPadre !== precedenciaPotencia;
}

function componente(nodo, precedenciaPadre, lado) {
    const texto = componerTexto(nodo);

    return necesitaParentesis(nodo, precedenciaPadre, lado)
        ? `(${texto})`
        : texto;
}

function componerTexto(nodo) {
    switch (nodo.tipo) {
        case "numero":
            return nodo.texto;

        case "simbolo":
            return nodo.nombre;

        case "funcion":
            return `${nodo.nombre}(${nodo.argumentos.map(componerTexto).join(", ")})`;

        case "operacion": {
            if (nodo.operandos.length === 1) {
                return `${nodo.operador}${componente(
                    nodo.operandos[0],
                    PRECEDENCIA_UNARIA,
                    "derecha"
                )}`;
            }

            const [izquierdo, derecho] = nodo.operandos;
            const precedencia = PRECEDENCIA_OPERADOR[nodo.operador];

            return `${componente(izquierdo, precedencia, "izquierda")} ${nodo.operador} ${componente(derecho, precedencia, "derecha")}`;
        }

        default:
            throw new Error(`Tipo de nodo desconocido: ${nodo.tipo}`);
    }
}

/**
 * Reconstruye un texto equivalente a partir del AST, con los paréntesis
 * mínimos necesarios. Se usa para diagnósticos y para mostrar la expresión
 * interpretada, nunca para sustituir al texto original.
 */
export function textoDeAST(nodo) {
    return componerTexto(nodo);
}
