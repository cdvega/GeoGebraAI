/**
 * Modelo de una expresión analizada.
 *
 * Reúne toda la información estructural que Descartes no debe perder:
 *
 *   · el texto original, tal y como lo escribió el usuario;
 *   · el AST, sin simplificar;
 *   · la variable independiente y los parámetros con sus rangos;
 *   · las restricciones de dominio, sin resolver.
 *
 * La resolución del dominio y el resto del análisis se delegará en
 * GeoGebra (etapa de integración).
 */

import { interpretarExpresion } from "./analizadorSintactico.js";
import { simbolosDeAST, textoDeAST } from "./ast.js";
import { esConstante } from "./catalogo.js";
import { detectarParametros, VARIABLE } from "./parametros.js";
import { extraerRestricciones } from "./restricciones.js";

export { VARIABLE };

function advertenciasDeRestricciones(restricciones) {
    return restricciones
        .filter(restriccion => restriccion.imposible)
        .map(restriccion => ({
            tipo: "restriccion-imposible",
            mensaje: `${restriccion.mensaje} La condición «${restriccion.texto}» no se cumple nunca.`,
            posicion: restriccion.posicion
        }));
}

/**
 * Interpreta una expresión y devuelve su modelo estructural.
 *
 * @param {string} texto     Expresión escrita por el usuario.
 * @param {object} opciones  { parametros: { nombre: { valor, minimo, ... } } }
 */
export function analizarExpresion(texto, opciones = {}) {
    const ast = interpretarExpresion(texto);
    const restricciones = extraerRestricciones(ast);

    return {
        textoOriginal: texto,
        textoCanonico: textoDeAST(ast),
        ast,
        variable: VARIABLE,
        parametros: detectarParametros(ast, opciones.parametros),
        constantes: simbolosDeAST(ast).filter(esConstante),
        restricciones,
        advertencias: advertenciasDeRestricciones(restricciones)
    };
}
