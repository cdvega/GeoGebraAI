/**
 * Determinación de la unidad angular real del applet de GeoGebra.
 *
 * GeoGebra Classic suele interpretar los ángulos en grados, y la API no
 * ofrece un método documentado para cambiarlo. En lugar de suponerlo, se
 * mide: se crea un número auxiliar con sin(1) y se lee su valor.
 *
 *   · En radianes, sin(1) = 0.8414709848...
 *   · En grados,   sin(1) = 0.0174524064...
 *
 * Si no se puede leer el valor, se lanza un error: es preferible no dibujar
 * a dibujar con la unidad equivocada.
 */

import { eliminar, leerValorDeXML } from "./comandos.js";

export const RADIANES = "radianes";
export const GRADOS = "grados";

const VALOR_EN_RADIANES = Math.sin(1);
const VALOR_EN_GRADOS = Math.sin(Math.PI / 180);
const TOLERANCIA = 1e-3;

const ETIQUETA_SONDA = "d_unidad_prueba";

/**
 * Devuelve RADIANES o GRADOS según cómo interprete GeoGebra los ángulos.
 */
export function detectarUnidadAngular(api) {
    let creada;

    try {
        creada = api.evalCommand(`${ETIQUETA_SONDA} = sin(1)`);
    } catch (error) {
        throw new Error(
            `No se pudo medir la unidad angular de GeoGebra: ${error.message}`
        );
    }

    if (!creada) {
        throw new Error(
            "No se pudo medir la unidad angular de GeoGebra: el applet rechazó la sonda sin(1)."
        );
    }

    let valor;

    try {
        valor = leerValorDeXML(api, ETIQUETA_SONDA);
    } finally {
        eliminar(api, ETIQUETA_SONDA);
    }

    if (valor === null) {
        throw new Error(
            "No se pudo leer el valor de la sonda angular. No se representa nada para evitar dibujar en unidades equivocadas."
        );
    }

    if (Math.abs(valor - VALOR_EN_RADIANES) <= TOLERANCIA) {
        return RADIANES;
    }

    if (Math.abs(valor - VALOR_EN_GRADOS) <= TOLERANCIA) {
        return GRADOS;
    }

    throw new Error(
        `Unidad angular desconocida: sin(1) = ${valor}. No se representa nada para evitar resultados incorrectos.`
    );
}
