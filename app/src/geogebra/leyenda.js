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
    formatearNumero
} from "./comandos.js";
import { filasDe, textoLeyenda, textoLeyendaEnLinea } from "./latex.js";
import { ventanaVisible } from "./ventana.js";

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

export function colorFuncion(indice) {
    return PALETA[indice % PALETA.length];
}

/**
 * Mezcla con blanco de una función atenuada (la que no se analiza en el
 * panel): 0 = color normal, 1 = blanco. «Levermente»: menos de la mitad.
 */
export const MEZCLA_ATENUADA = 0.45;

/** Aclara un color acercando cada canal al blanco (255). */
export function atenuarColor(color, mezcla = MEZCLA_ATENUADA) {
    const aclarar = canal => Math.round(canal + (255 - canal) * mezcla);

    return {
        rojo: aclarar(color.rojo),
        verde: aclarar(color.verde),
        azul: aclarar(color.azul)
    };
}

/** Color atenuado de la función indicada de la paleta. */
export function colorFuncionAtenuada(indice, mezcla = MEZCLA_ATENUADA) {
    return atenuarColor(colorFuncion(indice), mezcla);
}

/**
 * Redondea los desplazamientos para que los comandos no arrastren ruido de
 * coma flotante (0.35000000000000003).
 */
function redondear(valor) {
    return Number(valor.toFixed(6));
}

function medirUnidades(api) {
    const ventana = ventanaVisible(api);

    if (ventana !== null) {
        const unidadX = (ventana.xMaximo - ventana.xMinimo) / ventana.anchoPixeles;
        const unidadY = (ventana.yMaximo - ventana.yMinimo) / ventana.altoPixeles;

        if (Number.isFinite(unidadX) && Number.isFinite(unidadY)
            && unidadX > 0 && unidadY > 0) {
            return { unidadX, unidadY };
        }
    }

    return { unidadX: UNIDAD_POR_DEFECTO, unidadY: UNIDAD_POR_DEFECTO };
}

function intentarTexto(api, contenido, datos) {
    const { desplazamientoX, desplazamientoY, contexto } = datos;

    const ancla = `P_esquina + (${formatearNumero(redondear(desplazamientoX))}, ${formatearNumero(redondear(-desplazamientoY))})`;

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
        ejecutar(api, "P_esquina = Corner(1, 4)", "leyenda");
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
