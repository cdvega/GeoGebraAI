/**
 * Ventana visible de la vista gráfica.
 *
 * Se mide con puntos temporales anclados a las esquinas de la vista:
 * `Corner(1, 1)` (esquina inferior izquierda), `Corner(1, 3)` (esquina superior
 * derecha) y `Corner(1, 5)` (ancho y alto en píxeles). Se leen con
 * `api.getXcoord()` y `api.getYcoord()`, métodos documentados de la API, y los
 * puntos se eliminan siempre al terminar.
 *
 * Es la misma medición que usa la leyenda para colocar sus líneas.
 */

import { ejecutar, eliminar } from "./comandos.js";

const PUNTOS_TEMPORALES = Object.freeze([
    "P_corner_1",
    "P_corner_3",
    "P_corner_5"
]);

/**
 * Devuelve { xMinimo, xMaximo, yMinimo, yMaximo, anchoPixeles, altoPixeles }
 * o null si la vista no se puede medir.
 */
export function ventanaVisible(api) {
    try {
        ejecutar(api, "P_corner_1 = Corner(1, 1)", "ventana");
        ejecutar(api, "P_corner_3 = Corner(1, 3)", "ventana");
        ejecutar(api, "P_corner_5 = Corner(1, 5)", "ventana");

        const ventana = {
            xMinimo: api.getXcoord("P_corner_1"),
            xMaximo: api.getXcoord("P_corner_3"),
            yMinimo: api.getYcoord("P_corner_1"),
            yMaximo: api.getYcoord("P_corner_3"),
            anchoPixeles: api.getXcoord("P_corner_5"),
            altoPixeles: api.getYcoord("P_corner_5")
        };

        const valores = Object.values(ventana);

        if (valores.every(valor => Number.isFinite(valor))
            && ventana.xMaximo > ventana.xMinimo
            && ventana.anchoPixeles > 0
            && ventana.altoPixeles > 0) {
            return ventana;
        }
    } catch (error) {
        console.warn("No se pudo medir la ventana visible.", error);
    } finally {
        PUNTOS_TEMPORALES.forEach(nombre => eliminar(api, nombre));
    }

    return null;
}
