/**
 * Leyenda de las funciones en la esquina superior izquierda de la vista gráfica.
 *
 * Cada función aporta una línea con su nombre, su forma simbólica (con los
 * nombres de los parámetros) y su color. Las líneas se anclan al punto
 * Corner(1, 4) —esquina superior izquierda, invisible— para que se mantengan
 * en su sitio al desplazar la vista.
 *
 * La separación entre líneas se calcula a partir del tamaño real de la vista
 * en píxeles, de modo que la leyenda se vea bien con cualquier zoom inicial.
 * Los errores al crear la leyenda no impiden dibujar las funciones: se
 * devuelven como advertencias.
 */

import {
    ejecutar,
    ejecutarConEtiquetas,
    eliminar,
    formatearNumero
} from "./comandos.js";
import { filasDe, textoLeyenda, textoLeyendaEnLinea } from "./latex.js";

/**
 * Colores de las funciones, en orden. Se aplican tanto a la gráfica como a
 * su línea de la leyenda.
 */
export const PALETA = Object.freeze([
    { rojo: 21, verde: 101, azul: 192 },
    { rojo: 211, verde: 47, azul: 47 },
    { rojo: 46, verde: 125, azul: 50 },
    { rojo: 245, verde: 124, azul: 0 },
    { rojo: 123, verde: 31, azul: 162 }
]);

const MARGEN_X = 14;
const MARGEN_Y = 20;
const SEPARACION = 44;
const ALTURA_FILA = 26;

const UNIDAD_POR_DEFECTO = 0.02;

const PUNTOS_TEMPORALES = Object.freeze([
    "d_corner_1",
    "d_corner_3",
    "d_corner_5"
]);

export function colorFuncion(indice) {
    return PALETA[indice % PALETA.length];
}

/**
 * Redondea los desplazamientos para que los comandos no arrastren ruido de
 * coma flotante (0.35000000000000003).
 */
function redondear(valor) {
    return Number(valor.toFixed(6));
}

function medirUnidades(api) {
    ejecutar(api, "d_corner_1 = Corner(1, 1)", "leyenda");
    ejecutar(api, "d_corner_3 = Corner(1, 3)", "leyenda");
    ejecutar(api, "d_corner_5 = Corner(1, 5)", "leyenda");

    try {
        const xMinimo = api.getXcoord("d_corner_1");
        const yMinimo = api.getYcoord("d_corner_1");
        const xMaximo = api.getXcoord("d_corner_3");
        const yMaximo = api.getYcoord("d_corner_3");
        const anchoPixeles = api.getXcoord("d_corner_5");
        const altoPixeles = api.getYcoord("d_corner_5");

        const unidadX = (xMaximo - xMinimo) / anchoPixeles;
        const unidadY = (yMaximo - yMinimo) / altoPixeles;

        if (Number.isFinite(unidadX) && Number.isFinite(unidadY)
            && unidadX > 0 && unidadY > 0) {
            return { unidadX, unidadY };
        }
    } catch (error) {
        console.warn("No se pudo medir la vista para la leyenda.", error);
    } finally {
        PUNTOS_TEMPORALES.forEach(nombre => eliminar(api, nombre));
    }

    return { unidadX: UNIDAD_POR_DEFECTO, unidadY: UNIDAD_POR_DEFECTO };
}

function intentarTexto(api, contenido, datos) {
    const { desplazamientoX, desplazamientoY, contexto } = datos;

    const ancla = `d_esquina + (${formatearNumero(redondear(desplazamientoX))}, ${formatearNumero(redondear(-desplazamientoY))})`;

    // Alineación (1, -1): el punto es la esquina superior izquierda del
    // texto, que crece hacia la derecha y hacia abajo. Así la primera línea
    // nunca se sale por el borde superior.
    const comando = `Text("${contenido}", ${ancla}, false, true, 1, -1)`;

    const [etiqueta] = ejecutarConEtiquetas(api, comando, contexto);

    return etiqueta;
}

/**
 * Crea una entrada de la leyenda. Si el renderizador rechazara las llaves de
 * las funciones a trozos, se reintenta con la forma en línea.
 */
function crearEntrada(api, datos) {
    const { id, modelo, advertencias } = datos;
    const contexto = `leyenda de f_${id}`;

    try {
        return intentarTexto(api, textoLeyenda(modelo, id), {
            ...datos,
            contexto
        });
    } catch (error) {
        try {
            return intentarTexto(api, textoLeyendaEnLinea(modelo, id), {
                ...datos,
                contexto
            });
        } catch (errorEnLinea) {
            advertencias.push({
                tipo: "leyenda",
                mensaje: `No se pudo crear la leyenda de f_${id}: ${errorEnLinea.message}`
            });

            return null;
        }
    }
}

/**
 * Crea las líneas de la leyenda.
 *
 * @param {object} api       API de GeoGebra.
 * @param {Array}  funciones Lista de { id, modelo }, en el orden de la paleta.
 */
export function crearLeyenda(api, funciones) {
    const etiquetas = [];
    const advertencias = [];

    try {
        ejecutar(api, "d_esquina = Corner(1, 4)", "leyenda");
    } catch (error) {
        return {
            etiquetas,
            advertencias: [{
                tipo: "leyenda",
                mensaje: `No se pudo anclar la leyenda: ${error.message}`
            }]
        };
    }

    const { unidadX, unidadY } = medirUnidades(api);

    let desplazamientoVertical = MARGEN_Y;

    funciones.forEach(({ id, modelo }, indice) => {
        const etiqueta = crearEntrada(api, {
            id,
            modelo,
            desplazamientoX: MARGEN_X * unidadX,
            desplazamientoY: desplazamientoVertical * unidadY,
            advertencias
        });

        if (etiqueta !== null) {
            const color = colorFuncion(indice);

            api.setColor(etiqueta, color.rojo, color.verde, color.azul);
            api.setLabelVisible(etiqueta, false);

            etiquetas.push(etiqueta);
        }

        // Las funciones con varios tramos ocupan varias filas.
        desplazamientoVertical += SEPARACION
            + (filasDe(modelo) - 1) * ALTURA_FILA;
    });

    return { etiquetas, advertencias };
}
