/**
 * Traducción de un modelo matemático de Descartes a texto de GeoGebra.
 *
 * El texto generado usa exclusivamente sintaxis documentada:
 *
 *   · operadores +, -, *, /, ^ y paréntesis
 *   · funciones del catálogo (sqrt, abs, exp, ln, log(b, x), sin...)
 *   · constantes pi y e
 *   · funciones a trozos con If(<condición>, <expresión>, ...)
 *   · desigualdades encadenadas para los intervalos: -2 <= x < 0
 *
 * Si GeoGebra interpreta los ángulos en grados, las funciones
 * trigonométricas se convierten para que el resultado sea el mismo que en
 * radianes:
 *
 *   sin(u)  → sin(u * 180 / pi)
 *   asin(v) → asin(v) * pi / 180
 */

import {
    crearFuncion,
    crearNumero,
    crearOperacion,
    crearSimbolo,
    textoDeAST
} from "../matematicas/index.js";
import { GRADOS, RADIANES } from "./unidadAngular.js";

const FUNCIONES_DIRECTAS = Object.freeze(["sin", "cos", "tan"]);
const FUNCIONES_INVERSAS = Object.freeze(["asin", "acos", "atan"]);

const GRADOS_SEMIRRECTA = 180;

function convertirFuncion(nombre, argumentos, unidadAngular, posicion) {
    if (nombre === "raiz") {
        // raiz(n, x) se escribe como potencia racional: x ^ (1 / n).
        return crearOperacion(
            "^",
            [
                argumentos[1],
                crearOperacion(
                    "/",
                    [crearNumero(1, "1", posicion), argumentos[0]],
                    posicion
                )
            ],
            posicion
        );
    }

    if (unidadAngular !== GRADOS) {
        return crearFuncion(nombre, argumentos, posicion);
    }

    const grados = crearNumero(GRADOS_SEMIRRECTA, String(GRADOS_SEMIRRECTA), posicion);
    const pi = crearSimbolo("pi", posicion);

    if (FUNCIONES_DIRECTAS.includes(nombre)) {
        // El argumento está en radianes: se convierte a grados.
        const argumento = crearOperacion(
            "/",
            [
                crearOperacion("*", [argumentos[0], grados], posicion),
                pi
            ],
            posicion
        );

        return crearFuncion(nombre, [argumento], posicion);
    }

    if (FUNCIONES_INVERSAS.includes(nombre)) {
        // El resultado viene en grados: se convierte a radianes.
        return crearOperacion(
            "/",
            [
                crearOperacion(
                    "*",
                    [crearFuncion(nombre, argumentos, posicion), pi],
                    posicion
                ),
                grados
            ],
            posicion
        );
    }

    return crearFuncion(nombre, argumentos, posicion);
}

function convertir(nodo, unidadAngular) {
    switch (nodo.tipo) {
        case "numero":
            return nodo;

        case "simbolo":
            return nodo.nombre === "π"
                ? crearSimbolo("pi", nodo.posicion)
                : nodo;

        case "operacion":
            return crearOperacion(
                nodo.operador,
                nodo.operandos.map(operando => convertir(operando, unidadAngular)),
                nodo.posicion
            );

        case "funcion":
            return convertirFuncion(
                nodo.nombre,
                nodo.argumentos.map(argumento => convertir(argumento, unidadAngular)),
                unidadAngular,
                nodo.posicion
            );

        default:
            throw new Error(`No se puede traducir un nodo de tipo «${nodo.tipo}».`);
    }
}

/**
 * Convierte un AST en una expresión para GeoGebra.
 */
export function textoGeoGebra(ast, opciones = {}) {
    const unidadAngular = opciones.unidadAngular ?? RADIANES;

    return textoDeAST(convertir(ast, unidadAngular));
}

function normalizarConstante(texto) {
    return texto
        .trim()
        .split("−").join("-")
        .split("π").join("pi")
        .replace(/^\s*\+/, "");
}

function textoCota(limite) {
    if (limite.infinito) {
        return null;
    }

    const texto = normalizarConstante(limite.texto ?? "");

    return texto === "" ? null : texto;
}

/**
 * Condición de GeoGebra para el intervalo de un tramo.
 *
 * Devuelve null si el tramo cubre toda la recta real.
 */
export function condicionTramo(intervalo) {
    const { inferior, superior } = intervalo;
    const cotaInferior = textoCota(inferior);
    const cotaSuperior = textoCota(superior);

    // -2 <= x   y   x <= 2
    const operadorInferior = inferior.incluido ? "<=" : "<";
    const operadorSuperior = superior.incluido ? "<=" : "<";

    // x >= -2  (misma condición que -2 <= x, pero con x a la izquierda)
    const operadorInvertido = inferior.incluido ? ">=" : ">";

    if (cotaInferior === null && cotaSuperior === null) {
        return null;
    }

    if (cotaInferior === null) {
        return `x ${operadorSuperior} ${cotaSuperior}`;
    }

    if (cotaSuperior === null) {
        return `x ${operadorInvertido} ${cotaInferior}`;
    }

    // Desigualdad encadenada, admitida por GeoGebra: -2 <= x < 0
    return `${cotaInferior} ${operadorInferior} x ${operadorSuperior} ${cotaSuperior}`;
}

function textoFuncionATrozos(funcion, unidadAngular) {
    const tramos = funcion.tramos.map(tramo => ({
        condicion: condicionTramo(tramo.intervalo),
        expresion: textoGeoGebra(tramo.expresion.ast, { unidadAngular })
    }));

    if (tramos.length === 1 && tramos[0].condicion === null) {
        return tramos[0].expresion;
    }

    const argumentos = tramos.flatMap(({ condicion, expresion }) => [
        condicion === null ? "true" : condicion,
        expresion
    ]);

    return `If(${argumentos.join(", ")})`;
}

/**
 * Traduce una función completa (normal o a trozos) a una expresión de
 * GeoGebra, sin la parte «f(x) =».
 */
export function textoFuncion(funcion, opciones = {}) {
    const unidadAngular = opciones.unidadAngular ?? RADIANES;

    if (funcion.tipo === "normal") {
        return textoGeoGebra(funcion.expresion.ast, { unidadAngular });
    }

    if (funcion.tipo === "trozos") {
        return textoFuncionATrozos(funcion, unidadAngular);
    }

    throw new Error(`Tipo de función desconocido: «${funcion.tipo}».`);
}
