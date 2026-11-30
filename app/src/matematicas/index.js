/**
 * API pública del motor matemático de Descartes.
 *
 * El resto de la aplicación debe importar desde este único punto, de modo
 * que la estructura interna de los módulos pueda evolucionar sin afectar a
 * quienes los consumen.
 *
 * Este núcleo es independiente de GeoGebra y del DOM: se puede ejecutar en
 * el navegador y en Node (pruebas).
 */

export { ErrorExpresion, TIPOS_ERROR } from "./errores.js";

export { CONSTANTES, FUNCIONES } from "./catalogo.js";

export {
    crearFuncion,
    crearNumero,
    crearOperacion,
    crearSimbolo,
    esConstanteAST,
    simbolosDeAST,
    sustituirSimbolo,
    textoDeAST
} from "./ast.js";

export { interpretarExpresion, tokenizar } from "./analizadorSintactico.js";

export { analizarExpresion, VARIABLE } from "./expresion.js";

export { detectarParametros, PARAMETRO_POR_DEFECTO } from "./parametros.js";

export { extraerRestricciones } from "./restricciones.js";

export { aproximarRacional } from "./numeros.js";
export { evaluarAST } from "./evaluador.js";

export {
    crearFuncionATrozos,
    crearFuncionNormal,
    evaluarFuncion,
    interpretarLimite
} from "./modelo.js";
