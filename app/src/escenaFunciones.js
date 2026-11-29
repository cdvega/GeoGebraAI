/**
 * Construcción de la escena de funciones en GeoGebra.
 *
 * Recibe los modelos del motor matemático y los representa:
 *
 *   1. Mide la unidad angular real del applet.
 *   2. Crea los deslizadores de los parámetros.
 *   3. Crea una función de GeoGebra por cada modelo: f_1, f_2, ...
 *   4. La colorea y la etiqueta junto a la gráfica como f_1(x).
 *   5. Añade la leyenda de la esquina superior izquierda con el nombre, la
 *      forma simbólica (con parámetros) y el color de cada función.
 *
 * Los modelos ya vienen validados: aquí no se interpreta sintaxis nueva, solo
 * se traduce y se ejecutan comandos comprobando cada resultado.
 */

import { colorear, ejecutar, mostrarNombre } from "./geogebra/comandos.js";
import { crearDeslizadores } from "./geogebra/deslizadores.js";
import { colorFuncion, crearLeyenda } from "./geogebra/leyenda.js";
import { textoFuncion } from "./geogebra/textoGeoGebra.js";
import { detectarUnidadAngular } from "./geogebra/unidadAngular.js";

function parametrosDe(modelo) {
    if (modelo.tipo === "normal") {
        return modelo.expresion.parametros;
    }

    return modelo.tramos.flatMap(tramo => tramo.expresion.parametros);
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

    const parametros = funciones.flatMap(({ modelo }) => parametrosDe(modelo));
    const deslizadores = crearDeslizadores(api, parametros);

    const advertencias = [...deslizadores.advertencias];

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

    const leyenda = crearLeyenda(api, funciones);
    advertencias.push(...leyenda.advertencias);

    return {
        unidadAngular,
        etiquetas,
        parametros: deslizadores.nombres,
        leyenda: leyenda.etiquetas,
        advertencias
    };
}

