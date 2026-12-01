/**
 * Analizador léxico y sintáctico de expresiones matemáticas.
 *
 * Gramática (por orden de precedencia, de menor a mayor):
 *
 *   suma        := producto (("+" | "-") producto)*
 *   producto    := unario (("*" | "/") unario | factorImplicito)*
 *   unario      := ("+" | "-") unario | potencia
 *   potencia    := primario ("^" unario)?
 *   primario    := numero
 *                | identificador
 *                | identificador "(" argumentos ")"
 *                | "(" suma ")"
 *
 * La potencia es asociativa por la derecha (x^2^3 = x^(2^3)) y se admite
 * multiplicación implícita (2x, 2(x + 1), (x + 1)(x - 1), 2sin(x)).
 */

import { FUNCIONES, esConstante, resolverFuncion } from "./catalogo.js";
import {
    crearFuncion,
    crearNumero,
    crearOperacion,
    crearSimbolo
} from "./ast.js";
import { ErrorExpresion, TIPOS_ERROR } from "./errores.js";

const TIPOS_TOKEN = Object.freeze({
    NUMERO: "numero",
    IDENTIFICADOR: "identificador",
    OPERADOR: "operador",
    PARENTESIS_IZQUIERDO: "parentesis-izquierdo",
    PARENTESIS_DERECHO: "parentesis-derecho",
    COMA: "coma",
    FIN: "fin"
});

const OPERADORES = Object.freeze(["+", "-", "*", "/", "^"]);

// Signo menos tipográfico (U+2212), habitual al pegar texto.
const MENOS_TIPOGRAFICO = "\u2212";

const SIMBOLO_INFINITO = "∞";

// --------------------------------------------------
// ANÁLISIS LÉXICO
// --------------------------------------------------

function esDigito(caracter) {
    return caracter !== undefined && caracter >= "0" && caracter <= "9";
}

function esLetra(caracter) {
    return caracter !== undefined
        && (/[A-Za-záéíóúüñÁÉÍÓÚÜÑ]/.test(caracter) || caracter === "π");
}

function esParteIdentificador(caracter) {
    return esLetra(caracter) || esDigito(caracter);
}

function leerNumero(texto, inicio) {
    let indice = inicio;
    let puntoDecimal = texto[indice] === ".";

    indice += 1;

    while (indice < texto.length) {
        const caracter = texto[indice];

        if (esDigito(caracter)) {
            indice += 1;
            continue;
        }

        if (caracter === ".") {
            if (puntoDecimal) {
                throw new ErrorExpresion(
                    TIPOS_ERROR.LEXICO,
                    "El número tiene más de un punto decimal.",
                    indice
                );
            }

            puntoDecimal = true;
            indice += 1;
            continue;
        }

        break;
    }

    const literal = texto.slice(inicio, indice);

    if (literal.endsWith(".")) {
        throw new ErrorExpresion(
            TIPOS_ERROR.LEXICO,
            `El número «${literal}» está incompleto.`,
            inicio
        );
    }

    return { literal, indice };
}

/**
 * Convierte el texto en una lista de tokens con su posición.
 */
export function tokenizar(texto) {
    const tokens = [];
    let indice = 0;

    while (indice < texto.length) {
        const caracter = texto[indice];

        if (/\s/.test(caracter)) {
            indice += 1;
            continue;
        }

        if (caracter === MENOS_TIPOGRAFICO) {
            tokens.push({
                tipo: TIPOS_TOKEN.OPERADOR,
                valor: "-",
                posicion: indice
            });
            indice += 1;
            continue;
        }

        if (esDigito(caracter) || (caracter === "." && esDigito(texto[indice + 1]))) {
            const { literal, indice: siguiente } = leerNumero(texto, indice);

            tokens.push({
                tipo: TIPOS_TOKEN.NUMERO,
                valor: Number(literal),
                literal,
                posicion: indice
            });

            indice = siguiente;
            continue;
        }

        if (esLetra(caracter)) {
            const inicio = indice;

            indice += 1;

            while (indice < texto.length && esParteIdentificador(texto[indice])) {
                indice += 1;
            }

            tokens.push({
                tipo: TIPOS_TOKEN.IDENTIFICADOR,
                valor: texto.slice(inicio, indice),
                posicion: inicio
            });

            continue;
        }

        if (caracter === "(" || caracter === ")") {
            tokens.push({
                tipo: caracter === "("
                    ? TIPOS_TOKEN.PARENTESIS_IZQUIERDO
                    : TIPOS_TOKEN.PARENTESIS_DERECHO,
                valor: caracter,
                posicion: indice
            });

            indice += 1;
            continue;
        }

        if (caracter === ",") {
            tokens.push({
                tipo: TIPOS_TOKEN.COMA,
                valor: caracter,
                posicion: indice
            });

            indice += 1;
            continue;
        }

        if (OPERADORES.includes(caracter)) {
            tokens.push({
                tipo: TIPOS_TOKEN.OPERADOR,
                valor: caracter,
                posicion: indice
            });

            indice += 1;
            continue;
        }

        if (caracter === SIMBOLO_INFINITO) {
            throw new ErrorExpresion(
                TIPOS_ERROR.LEXICO,
                "El símbolo ∞ solo se admite en los límites de un tramo.",
                indice
            );
        }

        throw new ErrorExpresion(
            TIPOS_ERROR.LEXICO,
            `El carácter «${caracter}» no es válido en una expresión.`,
            indice
        );
    }

    tokens.push({ tipo: TIPOS_TOKEN.FIN, valor: null, posicion: texto.length });

    return tokens;
}

// --------------------------------------------------
// ANÁLISIS SINTÁCTICO
// --------------------------------------------------

function actual(estado) {
    return estado.tokens[estado.indice];
}

function avanzar(estado) {
    const token = actual(estado);

    if (token.tipo !== TIPOS_TOKEN.FIN) {
        estado.indice += 1;
    }

    return token;
}

function esOperador(token, operadores) {
    return token.tipo === TIPOS_TOKEN.OPERADOR && operadores.includes(token.valor);
}

function iniciaFactor(token) {
    return token.tipo === TIPOS_TOKEN.IDENTIFICADOR
        || token.tipo === TIPOS_TOKEN.PARENTESIS_IZQUIERDO;
}

function describirToken(token) {
    switch (token.tipo) {
        case TIPOS_TOKEN.NUMERO:
            return token.literal;
        case TIPOS_TOKEN.IDENTIFICADOR:
            return token.valor;
        case TIPOS_TOKEN.PARENTESIS_IZQUIERDO:
            return "(";
        case TIPOS_TOKEN.PARENTESIS_DERECHO:
            return ")";
        case TIPOS_TOKEN.COMA:
            return ",";
        case TIPOS_TOKEN.FIN:
            return "el final de la expresión";
        default:
            return token.valor;
    }
}

function describirAridad(aridad) {
    if (aridad.length === 1) {
        return aridad[0] === 1 ? "1 argumento" : `${aridad[0]} argumentos`;
    }

    return `${aridad.slice(0, -1).join(", ")} o ${aridad[aridad.length - 1]} argumentos`;
}

function analizarSuma(estado) {
    let izquierdo = analizarProducto(estado);

    while (esOperador(actual(estado), ["+", "-"])) {
        const token = avanzar(estado);
        const derecho = analizarProducto(estado);

        izquierdo = crearOperacion(token.valor, [izquierdo, derecho], token.posicion);
    }

    return izquierdo;
}

function analizarProducto(estado) {
    let izquierdo = analizarUnario(estado);

    for (;;) {
        const token = actual(estado);

        if (esOperador(token, ["*", "/"])) {
            avanzar(estado);

            const derecho = analizarUnario(estado);

            izquierdo = crearOperacion(token.valor, [izquierdo, derecho], token.posicion);
            continue;
        }

        // Multiplicación implícita: 2x, 2(x + 1), (x + 1)(x - 1), 2sin(x).
        if (iniciaFactor(token)) {
            const derecho = analizarUnario(estado);

            izquierdo = crearOperacion("*", [izquierdo, derecho], token.posicion);
            continue;
        }

        return izquierdo;
    }
}

function analizarUnario(estado) {
    const token = actual(estado);

    if (esOperador(token, ["+", "-"])) {
        avanzar(estado);

        return crearOperacion(token.valor, [analizarUnario(estado)], token.posicion);
    }

    return analizarPotencia(estado);
}

function analizarPotencia(estado) {
    const base = analizarPrimario(estado);
    const token = actual(estado);

    if (!esOperador(token, ["^"])) {
        return base;
    }

    avanzar(estado);

    // El exponente admite signo: 2^-1, 2^3^2.
    return crearOperacion("^", [base, analizarUnario(estado)], token.posicion);
}

function analizarLlamadaFuncion(estado, token, nombreCanonico) {
    const nombre = token.valor;
    const definicion = FUNCIONES[nombreCanonico];
    const apertura = actual(estado);

    avanzar(estado); // consume "("

    const argumentos = [];

    if (actual(estado).tipo !== TIPOS_TOKEN.PARENTESIS_DERECHO) {
        for (;;) {
            argumentos.push(analizarSuma(estado));

            if (actual(estado).tipo !== TIPOS_TOKEN.COMA) {
                break;
            }

            avanzar(estado);
        }
    }

    if (actual(estado).tipo !== TIPOS_TOKEN.PARENTESIS_DERECHO) {
        throw new ErrorExpresion(
            TIPOS_ERROR.SINTACTICO,
            `Falta el paréntesis de cierre de «${nombre}(».`,
            apertura.posicion
        );
    }

    avanzar(estado);

    if (!definicion.aridad.includes(argumentos.length)) {
        throw new ErrorExpresion(
            TIPOS_ERROR.ARGUMENTOS,
            `La función «${nombre}» admite ${describirAridad(definicion.aridad)} y ha recibido ${argumentos.length}.`,
            token.posicion
        );
    }

    // raiz(x) es la raíz cuadrada: se normaliza a sqrt para que todo el motor
    // trabaje con una única forma, igual que los alias en castellano.
    if (nombreCanonico === "raiz" && argumentos.length === 1) {
        return crearFuncion("sqrt", argumentos, token.posicion);
    }

    return crearFuncion(nombreCanonico, argumentos, token.posicion);
}

function analizarIdentificador(estado, token) {
    const nombre = token.valor;
    const canonico = resolverFuncion(nombre);
    const seguidoDeParentesis = actual(estado).tipo === TIPOS_TOKEN.PARENTESIS_IZQUIERDO;
    const esFuncionConocida = Object.hasOwn(FUNCIONES, canonico);

    if (esFuncionConocida && seguidoDeParentesis) {
        return analizarLlamadaFuncion(estado, token, canonico);
    }

    if (esFuncionConocida) {
        throw new ErrorExpresion(
            TIPOS_ERROR.ARGUMENTOS,
            `La función «${nombre}» necesita argumentos, por ejemplo «${nombre}(x)».`,
            token.posicion
        );
    }

    // Un nombre largo seguido de paréntesis es casi siempre una función mal
    // escrita (sen, ln2...). Un nombre de una letra es un parámetro y el
    // paréntesis indica multiplicación: x(x + 1) = x * (x + 1).
    if (seguidoDeParentesis && nombre.length > 1 && !esConstante(nombre)) {
        throw new ErrorExpresion(
            TIPOS_ERROR.FUNCION_DESCONOCIDA,
            `La función «${nombre}» no está admitida. Funciones disponibles: ${Object.keys(FUNCIONES).join(", ")}.`,
            token.posicion
        );
    }

    return crearSimbolo(nombre, token.posicion);
}

function analizarPrimario(estado) {
    const token = avanzar(estado);

    switch (token.tipo) {
        case TIPOS_TOKEN.NUMERO:
            return crearNumero(token.valor, token.literal, token.posicion);

        case TIPOS_TOKEN.PARENTESIS_IZQUIERDO: {
            const contenido = analizarSuma(estado);

            if (actual(estado).tipo !== TIPOS_TOKEN.PARENTESIS_DERECHO) {
                throw new ErrorExpresion(
                    TIPOS_ERROR.SINTACTICO,
                    "Falta un paréntesis de cierre.",
                    token.posicion
                );
            }

            avanzar(estado);

            return contenido;
        }

        case TIPOS_TOKEN.IDENTIFICADOR:
            return analizarIdentificador(estado, token);

        case TIPOS_TOKEN.FIN:
            throw new ErrorExpresion(
                TIPOS_ERROR.SINTACTICO,
                "La expresión está incompleta.",
                token.posicion
            );

        default:
            throw new ErrorExpresion(
                TIPOS_ERROR.SINTACTICO,
                `No se esperaba «${describirToken(token)}».`,
                token.posicion
            );
    }
}

/**
 * Interpreta una expresión y devuelve el AST correspondiente.
 *
 * Lanza ErrorExpresion con el tipo y la posición del problema si la
 * expresión no es válida.
 */
export function interpretarExpresion(texto) {
    if (typeof texto !== "string" || texto.trim() === "") {
        throw new ErrorExpresion(
            TIPOS_ERROR.SINTACTICO,
            "La expresión está vacía.",
            0
        );
    }

    const estado = { tokens: tokenizar(texto), indice: 0 };
    const ast = analizarSuma(estado);
    const resto = actual(estado);

    if (resto.tipo !== TIPOS_TOKEN.FIN) {
        throw new ErrorExpresion(
            TIPOS_ERROR.SINTACTICO,
            `Sobra «${describirToken(resto)}» al final de la expresión.`,
            resto.posicion
        );
    }

    return ast;
}
