/**
 * Modelo matemático de las funciones configuradas en Descartes.
 *
 * Una función puede ser normal o estar definida a trozos (hasta 4 tramos en
 * la interfaz). El modelo conserva:
 *
 *   · las expresiones originales y sus AST;
 *   · los parámetros con sus rangos;
 *   · las restricciones de dominio de cada expresión, sin resolver;
 *   · los intervalos declarados por el usuario en las funciones a trozos.
 *
 * El modelo no calcula el dominio ni los límites: eso lo hará GeoGebra.
 * Lo único que se resuelve aquí son los límites de los tramos, que son
 * datos declarados por el usuario y no requieren análisis matemático.
 */

import { analizarExpresion } from "./expresion.js";
import { interpretarExpresion } from "./analizadorSintactico.js";
import { simbolosDeAST } from "./ast.js";
import { esConstante } from "./catalogo.js";
import { ErrorExpresion, TIPOS_ERROR } from "./errores.js";
import { evaluarAST } from "./evaluador.js";

const MENOS_TIPOGRAFICO = "\u2212";

const INFINITOS = new Map([
    ["∞", Infinity],
    ["+∞", Infinity],
    ["-∞", -Infinity],
    ["inf", Infinity],
    ["+inf", Infinity],
    ["-inf", -Infinity],
    ["infinito", Infinity],
    ["+infinito", Infinity],
    ["-infinito", -Infinity]
]);

/**
 * Crea el modelo de una función definida por una única expresión.
 */
export function crearFuncionNormal(texto, opciones = {}) {
    const expresion = analizarExpresion(texto, opciones);

    return {
        tipo: "normal",
        expresion,
        dominio: {
            tipo: "restringido",
            restricciones: expresion.restricciones
        },
        advertencias: [...expresion.advertencias]
    };
}

/**
 * Un tramo no puede empezar en +∞ ni terminar en −∞: no describiría ningún
 * intervalo.
 */
function comprobarLado(lado, valor) {
    if (lado === "inferior" && valor === Infinity) {
        throw new ErrorExpresion(
            TIPOS_ERROR.LIMITE,
            "El límite inferior de un tramo no puede ser +∞."
        );
    }

    if (lado === "superior" && valor === -Infinity) {
        throw new ErrorExpresion(
            TIPOS_ERROR.LIMITE,
            "El límite superior de un tramo no puede ser −∞."
        );
    }
}

function limiteInfinito(valor, texto, lado) {
    comprobarLado(lado, valor);

    return { valor, texto, infinito: true, incluido: false, ast: null };
}

/**
 * Interpreta el límite de un tramo.
 *
 * Admite:
 *   · ""            → -∞ si es el límite inferior, +∞ si es el superior
 *   · −∞, -∞, -inf…  → -∞, solo como límite inferior
 *   · ∞, +∞, inf…   → +∞, solo como límite superior
 *   · cualquier expresión constante: -2, pi/2, sqrt(2)...
 *
 * Se rechazan las expresiones que dependen de x o de parámetros.
 */
export function interpretarLimite(texto, lado, contexto = "del intervalo") {
    const original = typeof texto === "string" ? texto.trim() : "";
    const normalizado = original
        .split(MENOS_TIPOGRAFICO).join("-")
        .replace(/\s+/g, "")
        .toLowerCase();

    if (normalizado === "") {
        return limiteInfinito(lado === "inferior" ? -Infinity : Infinity, "", lado);
    }

    if (INFINITOS.has(normalizado)) {
        return limiteInfinito(INFINITOS.get(normalizado), original, lado);
    }

    let ast;

    try {
        ast = interpretarExpresion(original);
    } catch (error) {
        throw new ErrorExpresion(
            TIPOS_ERROR.LIMITE,
            `El límite ${contexto} no es una expresión válida: ${error.message}`,
            error.posicion ?? null
        );
    }

    const libres = simbolosDeAST(ast).filter(nombre => !esConstante(nombre));

    if (libres.length > 0) {
        throw new ErrorExpresion(
            TIPOS_ERROR.LIMITE,
            `El límite ${contexto} debe ser constante: «${original}» contiene ${libres.map(nombre => `«${nombre}»`).join(", ")}.`,
            ast.posicion ?? null
        );
    }

    const valor = evaluarAST(ast, {});

    if (valor === undefined || !Number.isFinite(valor)) {
        throw new ErrorExpresion(
            TIPOS_ERROR.LIMITE,
            `El límite ${contexto} no tiene un valor real: «${original}».`,
            ast.posicion ?? null
        );
    }

    return { valor, texto: original, infinito: false, incluido: true, ast };
}

function resolverInclusion(valorConfigurado, limite) {
    // Un límite infinito no puede estar incluido: se normaliza en silencio.
    if (limite.infinito) {
        return false;
    }

    return valorConfigurado === undefined ? true : Boolean(valorConfigurado);
}

function formatearValor(valor) {
    if (valor === Infinity) return "+∞";
    if (valor === -Infinity) return "−∞";

    return String(valor);
}

function describirLimite(limite) {
    return limite.texto === "" ? formatearValor(limite.valor) : limite.texto;
}

/**
 * Comprueba que los tramos son congruentes:
 *
 *   · no pueden solaparse;
 *   · un punto de frontera no puede pertenecer a dos tramos a la vez;
 *   · los huecos se avisan, porque pueden ser deliberados.
 */
function validarContinuidad(tramos) {
    const advertencias = [];

    for (let indice = 1; indice < tramos.length; indice += 1) {
        const anterior = tramos[indice - 1];
        const siguiente = tramos[indice];
        const fin = anterior.intervalo.superior;
        const inicio = siguiente.intervalo.inferior;

        if (fin.valor > inicio.valor) {
            throw new ErrorExpresion(
                TIPOS_ERROR.INTERVALO,
                `Los tramos ${anterior.numero} y ${siguiente.numero} se solapan: el tramo ${siguiente.numero} empieza en ${formatearValor(inicio.valor)}, antes de que termine el tramo ${anterior.numero} (${formatearValor(fin.valor)}).`
            );
        }

        if (fin.valor === inicio.valor && fin.incluido && inicio.incluido) {
            throw new ErrorExpresion(
                TIPOS_ERROR.INTERVALO,
                `El punto x = ${formatearValor(fin.valor)} está incluido en los tramos ${anterior.numero} y ${siguiente.numero}; solo puede pertenecer a uno.`
            );
        }

        if (fin.valor < inicio.valor) {
            advertencias.push({
                tipo: "hueco-entre-tramos",
                mensaje: `Hay un hueco entre los tramos ${anterior.numero} y ${siguiente.numero}: el intervalo (${formatearValor(fin.valor)}, ${formatearValor(inicio.valor)}) no está cubierto.`,
                posicion: null
            });
        }
    }

    return advertencias;
}

/**
 * Crea el modelo de una función definida a trozos.
 *
 * Cada tramo se declara así:
 *
 *   {
 *     expresion: "x^2 + 1",
 *     inferior: "-2",            // "", "−∞" o una expresión constante
 *     superior: "2",             // "", "+∞" o una expresión constante
 *     inferiorIncluido: true,
 *     superiorIncluido: false
 *   }
 *
 * Los problemas que impiden construir el modelo (intervalo vacío, límite no
 * constante, tramo sin expresión) lanzan ErrorExpresion. Los que solo son
 * sospechosos (solapamientos, huecos, fronteras compartidas) se recogen en
 * advertencias para que la interfaz pueda avisar sin romper nada.
 */
export function crearFuncionATrozos(configuracionTramos, opciones = {}) {
    if (!Array.isArray(configuracionTramos) || configuracionTramos.length === 0) {
        throw new ErrorExpresion(
            TIPOS_ERROR.INTERVALO,
            "Una función a trozos necesita al menos un tramo."
        );
    }

    const advertencias = [];

    const tramos = configuracionTramos.map((configuracion, indice) => {
        const numero = indice + 1;

        if (configuracion === null || typeof configuracion !== "object") {
            throw new ErrorExpresion(
                TIPOS_ERROR.INTERVALO,
                `La configuración del tramo ${numero} no es válida.`
            );
        }

        if (typeof configuracion.expresion !== "string" || configuracion.expresion.trim() === "") {
            throw new ErrorExpresion(
                TIPOS_ERROR.INTERVALO,
                `El tramo ${numero} no tiene ninguna expresión.`
            );
        }

        const expresion = analizarExpresion(configuracion.expresion, opciones);

        const inferior = interpretarLimite(
            configuracion.inferior,
            "inferior",
            `inferior del tramo ${numero}`
        );

        const superior = interpretarLimite(
            configuracion.superior,
            "superior",
            `superior del tramo ${numero}`
        );

        if (inferior.valor >= superior.valor) {
            throw new ErrorExpresion(
                TIPOS_ERROR.INTERVALO,
                `El intervalo del tramo ${numero} está vacío: el límite inferior (${describirLimite(inferior)}) no es menor que el superior (${describirLimite(superior)}).`
            );
        }

        inferior.incluido = resolverInclusion(configuracion.inferiorIncluido, inferior);
        superior.incluido = resolverInclusion(configuracion.superiorIncluido, superior);

        advertencias.push(...expresion.advertencias.map(
            advertencia => ({ ...advertencia, tramo: numero })
        ));

        return { numero, expresion, intervalo: { inferior, superior } };
    });

    advertencias.push(...validarContinuidad(tramos));

    return {
        tipo: "trozos",
        tramos,
        dominio: {
            tipo: "declarado",
            intervalos: tramos.map(tramo => tramo.intervalo),
            restricciones: tramos.flatMap(tramo => tramo.expresion.restricciones.map(
                restriccion => ({ ...restriccion, tramo: tramo.numero })
            ))
        },
        advertencias
    };
}

function contieneX(intervalo, x) {
    const { inferior, superior } = intervalo;

    const cumpleInferior = x > inferior.valor
        || (inferior.incluido && x === inferior.valor);

    const cumpleSuperior = x < superior.valor
        || (superior.incluido && x === superior.valor);

    return cumpleInferior && cumpleSuperior;
}

/**
 * Evaluación numérica de contraste.
 *
 * No se usa para decidir propiedades matemáticas: el dominio, los límites y
 * las discontinuidades los calculará GeoGebra. Sirve para comprobar que el
 * modelo conserva las fronteras y las indefiniciones de la expresión.
 */
export function evaluarFuncion(funcion, x, valores = {}) {
    if (typeof x !== "number" || !Number.isFinite(x)) {
        return undefined;
    }

    if (funcion.tipo === "normal") {
        return evaluarAST(funcion.expresion.ast, { ...valores, x });
    }

    if (funcion.tipo !== "trozos") {
        throw new ErrorExpresion(
            TIPOS_ERROR.INTERVALO,
            `Tipo de función desconocido: «${funcion.tipo}».`
        );
    }

    const tramo = funcion.tramos.find(candidato => contieneX(candidato.intervalo, x));

    if (!tramo) {
        return undefined;
    }

    return evaluarAST(tramo.expresion.ast, { ...valores, x });
}
