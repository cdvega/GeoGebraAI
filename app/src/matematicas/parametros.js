/**
 * Detección y configuración de los parámetros de una expresión.
 *
 * Todo símbolo distinto de la variable y de las constantes (pi, π, e) es un
 * parámetro. Se devuelven en orden de aparición junto con los datos que
 * necesitará el deslizador de GeoGebra: valor inicial, mínimo, máximo y paso.
 *
 * Los valores por defecto se pueden sobrescribir de forma parcial:
 *
 *   analizarExpresion("a*x", { parametros: { a: { valor: 2, maximo: 10 } } })
 */

import { simbolosDeAST } from "./ast.js";
import { esConstante } from "./catalogo.js";
import { ErrorExpresion, TIPOS_ERROR } from "./errores.js";

export const VARIABLE = "x";

export const PARAMETRO_POR_DEFECTO = Object.freeze({
    valor: 1,
    minimo: -5,
    maximo: 5,
    paso: 0.1
});

function comprobarNumeroFinito(nombre, campo, valor) {
    if (typeof valor !== "number" || !Number.isFinite(valor)) {
        throw new ErrorExpresion(
            TIPOS_ERROR.PARAMETROS,
            `El campo «${campo}» del parámetro «${nombre}» debe ser un número finito.`
        );
    }
}

function normalizarParametro(nombre, configuracion) {
    const parametro = {
        ...PARAMETRO_POR_DEFECTO,
        ...(configuracion ?? {})
    };

    comprobarNumeroFinito(nombre, "valor", parametro.valor);
    comprobarNumeroFinito(nombre, "minimo", parametro.minimo);
    comprobarNumeroFinito(nombre, "maximo", parametro.maximo);
    comprobarNumeroFinito(nombre, "paso", parametro.paso);

    if (parametro.minimo >= parametro.maximo) {
        throw new ErrorExpresion(
            TIPOS_ERROR.PARAMETROS,
            `El rango del parámetro «${nombre}» debe cumplir mínimo < máximo.`
        );
    }

    if (parametro.paso <= 0) {
        throw new ErrorExpresion(
            TIPOS_ERROR.PARAMETROS,
            `El paso del parámetro «${nombre}» debe ser mayor que cero.`
        );
    }

    if (parametro.valor < parametro.minimo || parametro.valor > parametro.maximo) {
        throw new ErrorExpresion(
            TIPOS_ERROR.PARAMETROS,
            `El valor inicial del parámetro «${nombre}» debe estar dentro de su rango.`
        );
    }

    return {
        nombre,
        valor: parametro.valor,
        minimo: parametro.minimo,
        maximo: parametro.maximo,
        paso: parametro.paso
    };
}

function validarConfiguracion(nombres, configuracion) {
    if (configuracion === null
        || typeof configuracion !== "object"
        || Array.isArray(configuracion)) {
        throw new ErrorExpresion(
            TIPOS_ERROR.PARAMETROS,
            "La configuración de parámetros debe ser un objeto."
        );
    }

    Object.keys(configuracion).forEach(nombre => {
        if (nombre === VARIABLE) {
            throw new ErrorExpresion(
                TIPOS_ERROR.PARAMETROS,
                "«x» es la variable de la función y no se puede configurar como parámetro."
            );
        }

        if (!nombres.includes(nombre)) {
            throw new ErrorExpresion(
                TIPOS_ERROR.PARAMETROS,
                `El parámetro «${nombre}» no aparece en la expresión.`
            );
        }
    });
}

/**
 * Devuelve los parámetros de la expresión con sus valores y rangos.
 *
 * @param {object} ast          Raíz del AST.
 * @param {object} configuracion Sobrescrituras parciales por nombre.
 */
export function detectarParametros(ast, configuracion = {}) {
    const nombres = simbolosDeAST(ast).filter(
        nombre => nombre !== VARIABLE && !esConstante(nombre)
    );

    validarConfiguracion(nombres, configuracion);

    return nombres.map(nombre => normalizarParametro(nombre, configuracion[nombre]));
}
