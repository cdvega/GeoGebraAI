/**
 * Construcción de la escena de funciones en GeoGebra.
 *
 * Recibe los modelos del motor matemático y los representa:
 *
 *   1. Mide la unidad angular real del applet.
 *   2. Crea los deslizadores de los parámetros.
 *   3. Crea una función de GeoGebra por cada modelo: f_1, f_2, ...
 *   4. La colorea y la etiqueta junto a la gráfica como f_1(x).
 *   5. Marca los extremos de los tramos como punto relleno o círculo hueco.
 *   6. Añade la leyenda de la esquina superior izquierda con el nombre, la
 *      forma simbólica (con parámetros) y el color de cada función.
 *
 * Los modelos ya vienen validados: aquí no se interpreta sintaxis nueva, solo
 * se traduce y se ejecutan comandos comprobando cada resultado.
 */

import { colorear, ejecutar, mostrarNombre } from "./geogebra/comandos.js";
import { crearDeslizadores } from "./geogebra/deslizadores.js";
import { crearExtremos } from "./geogebra/extremos.js";
import {
    colorFuncion,
    colorFuncionAtenuada,
    crearLeyenda
} from "./geogebra/leyenda.js";
import { textoFuncion } from "./geogebra/textoGeoGebra.js";
import { detectarUnidadAngular } from "./geogebra/unidadAngular.js";

// Grosor de la curva analizada (un punto más que las atenuadas, con margen
// amplio respecto al 9 con el que se engrosa un tramo al pulsar su línea del
// panel) y grosor normal de las atenuadas.
export const GROSOR_ANALIZADA = 6;
export const GROSOR_ATENUADA = 5;

export function parametrosDeModelo(modelo) {
    if (modelo.tipo === "normal") {
        return modelo.expresion.parametros;
    }

    return modelo.tramos.flatMap(tramo => tramo.expresion.parametros);
}

/**
 * Recoge las advertencias del modelo (huecos entre tramos, restricciones
 * imposibles...) y las asocia a su número de función.
 */
function advertenciasDeModelos(funciones) {
    return funciones.flatMap(({ id, modelo }) => modelo.advertencias.map(
        advertencia => ({
            ...advertencia,
            mensaje: `Función ${id}: ${advertencia.mensaje}`
        })
    ));
}

/**
 * Representa las funciones indicadas.
 *
 * @param {object} api       API de GeoGebra.
 * @param {Array}  funciones Lista de { id, modelo }.
 */
export function construirFunciones(api, funciones) {
    if (!Array.isArray(funciones) || funciones.length === 0) {
        throw new Error("No hay ninguna función que representar.");
    }

    const unidadAngular = detectarUnidadAngular(api);

    const parametros = funciones.flatMap(({ modelo }) => parametrosDeModelo(modelo));
    const deslizadores = crearDeslizadores(api, parametros);

    const advertencias = [
        ...advertenciasDeModelos(funciones),
        ...deslizadores.advertencias
    ];

    const etiquetas = funciones.map(({ id, modelo }, indice) => {
        const etiqueta = `f_${id}`;

        ejecutar(
            api,
            `${etiqueta}(x) = ${textoFuncion(modelo, { unidadAngular })}`,
            `función ${id}`
        );

        colorear(api, etiqueta, colorFuncion(indice));
        mostrarNombre(api, etiqueta, `f_${id}(x)`);

        return etiqueta;
    });

    const extremos = crearExtremos(api, funciones, { unidadAngular });
    advertencias.push(...extremos.advertencias);

    const leyenda = crearLeyenda(api, funciones);
    advertencias.push(...leyenda.advertencias);

    return {
        unidadAngular,
        etiquetas,
        parametros: deslizadores.nombres,
        extremos: extremos.etiquetas,
        leyenda: leyenda.etiquetas,
        advertencias
    };
}

/**
 * Atenúa las funciones que no se analizan en el panel y realza la analizada.
 *
 * La analizada conserva su color de la paleta y pasa a `GROSOR_ANALIZADA`; las
 * demás se aclaran (`colorFuncionAtenuada`) y vuelven a `GROSOR_ATENUADA`. Con
 * una sola función no hay nada que atenuar. Se puede llamar al cambiar de
 * función sin reconstruir la escena. Un fallo de estilo se devuelve como
 * advertencia y no interrumpe el resto.
 *
 * @param {object} api        API de GeoGebra.
 * @param {Array}  funciones  Lista de { id, modelo }, en el orden de la paleta.
 * @param {number} idAnalizada Id de la función analizada.
 */
export function atenuarFunciones(api, funciones, idAnalizada) {
    const advertencias = [];
    const lista = Array.isArray(funciones) ? funciones : [];

    lista.forEach(({ id }, indice) => {
        const etiqueta = `f_${id}`;
        const analizada = id === idAnalizada;

        try {
            colorear(
                api,
                etiqueta,
                analizada ? colorFuncion(indice) : colorFuncionAtenuada(indice)
            );
        } catch (error) {
            advertencias.push({ tipo: "funciones", mensaje: error.message });
        }

        try {
            api.setLineThickness(
                etiqueta,
                analizada ? GROSOR_ANALIZADA : GROSOR_ATENUADA
            );
        } catch (error) {
            advertencias.push({
                tipo: "funciones",
                mensaje: `No se pudo ajustar el grosor de «${etiqueta}»: ${error.message}`
            });
        }
    });

    return { advertencias };
}

