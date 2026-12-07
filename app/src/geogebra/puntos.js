/**
 * Dibujo de los puntos del análisis en la vista gráfica.
 *
 * Marca como puntos nativos de GeoGebra los resultados de la etapa 4:
 *
 *   · extremos (máximo/mínimo local),
 *   · puntos de inflexión,
 *   · cortes con los ejes (raíces en x y corte con y).
 *
 * Cada punto se crea con nombre propio (`P_extremo_1`, `P_inflexion_1`,
 * `P_corte_1`…), inicial mayúscula para que GeoGebra lo trate como punto.
 * Los valores exactos del CAS se traducen con `interpretarTextoCAS` +
 * `textoGeoGebra`; si un valor no se puede traducir (familias con `k`,
 * «?», infinito…) NO se dibuja: nunca se inventa una coordenada.
 *
 * Antes de cada redibujado se eliminan los puntos anteriores para no acumular
 * objetos. Un fallo al crear un punto se registra como advertencia y no impide
 * dibujar los demás.
 */

import { interpretarTextoCAS } from "../presentacion/casTexto.js";
import { colorear, ejecutar, eliminar } from "./comandos.js";
import { textoGeoGebra } from "./textoGeoGebra.js";

const ESTILO_RELLENO = 0;
const TAMANO_PUNTO = 4;

const COLOR_EXTREMO = Object.freeze({ rojo: 192, verde: 0, azul: 0 });
const COLOR_INFLEXION = Object.freeze({ rojo: 0, verde: 102, azul: 204 });
const COLOR_CORTE = Object.freeze({ rojo: 0, verde: 137, azul: 61 });

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "puntos", mensaje });
}

/**
 * Convierte un valor del CAS en una expresión de GeoGebra.
 *
 * Devuelve null si no es dibujable: vacío, indeterminado, infinito o una
 * familia con el parámetro interno `k_`.
 */
function expresionDe(valor) {
    const texto = String(valor ?? "").trim();

    if (texto === "" || texto === "?"
        || texto.includes("∞") || texto.includes("k_")) {
        return null;
    }

    const ast = interpretarTextoCAS(texto);

    if (ast === null) {
        return null;
    }

    try {
        return textoGeoGebra(ast);
    } catch (error) {
        return null;
    }
}

function aplicarComando(api, comando, etiqueta, advertencias) {
    try {
        // Los comandos de estilo pueden devolver false aunque se apliquen.
        api.evalCommand(comando);
    } catch (error) {
        advertir(
            advertencias,
            `No se pudo aplicar «${comando}» a «${etiqueta}»: ${error.message}`
        );
    }
}

function crearPunto(api, etiqueta, x, y, color, advertencias) {
    try {
        ejecutar(api, `${etiqueta} = (${x}, ${y})`, "punto del análisis");
    } catch (error) {
        advertir(advertencias, error.message);
        return;
    }

    nombresDibujados.push(etiqueta);

    try {
        colorear(api, etiqueta, color);
    } catch (error) {
        advertir(advertencias, error.message);
    }

    try {
        api.setLabelVisible(etiqueta, false);
    } catch (error) {
        advertir(advertencias, `No se pudo ocultar el rótulo de «${etiqueta}».`);
    }

    try {
        api.setFixed(etiqueta, true, false);
    } catch (error) {
        advertir(advertencias, `No se pudo fijar «${etiqueta}».`);
    }

    aplicarComando(api, `SetPointStyle(${etiqueta}, ${ESTILO_RELLENO})`, etiqueta, advertencias);
    aplicarComando(api, `SetPointSize(${etiqueta}, ${TAMANO_PUNTO})`, etiqueta, advertencias);
}

function dibujarTipo(api, puntos, color, prefijo, advertencias) {
    let indice = 0;

    puntos.forEach(punto => {
        const x = expresionDe(punto.x);
        const y = expresionDe(punto.y);

        if (x === null || y === null) {
            return;
        }

        indice += 1;
        crearPunto(api, `${prefijo}_${indice}`, x, y, color, advertencias);
    });
}

function puntosDeExtremos(informe) {
    const extremos = Array.isArray(informe?.extremos) ? informe.extremos : [];

    return extremos.filter(punto => punto.crudo === undefined);
}

function puntosDeInflexion(informe) {
    const puntos = Array.isArray(informe?.inflexion?.puntos)
        ? informe.inflexion.puntos
        : [];

    return puntos.filter(punto => punto.crudo === undefined);
}

function puntosDeCortes(informe) {
    const puntos = [];
    const cortesX = Array.isArray(informe?.cortesX) ? informe.cortesX : [];

    cortesX.forEach(x => puntos.push({ x, y: "0" }));

    if (informe && informe.corteY !== null && informe.corteY !== undefined) {
        puntos.push({ x: "0", y: informe.corteY });
    }

    return puntos;
}

/**
 * Elimina los puntos de la ejecución anterior. Si la construcción se ha
 * limpiado, los nombres ya no existen y no se intenta borrarlos.
 */
export function borrarPuntosDibujados(api) {
    const nombres = nombresDibujados;

    nombresDibujados = [];

    if (!api || nombres.length === 0) {
        return;
    }

    let existentes = null;

    try {
        if (typeof api.getAllObjectNames === "function") {
            existentes = new Set(api.getAllObjectNames());
        }
    } catch (error) {
        existentes = null;
    }

    nombres.forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

/**
 * Dibuja los puntos del análisis a partir de los informes de cortes, extremos
 * y curvatura. Se llama tras cada análisis completo, también al mover un
 * deslizador. Primero elimina los puntos anteriores.
 */
export function dibujarPuntos(api, informes = {}) {
    const advertencias = [];

    borrarPuntosDibujados(api);

    if (!api || !informes) {
        return { etiquetas: [], advertencias };
    }

    dibujarTipo(
        api,
        puntosDeExtremos(informes.extremos),
        COLOR_EXTREMO,
        "P_extremo",
        advertencias
    );
    dibujarTipo(
        api,
        puntosDeInflexion(informes.curvatura),
        COLOR_INFLEXION,
        "P_inflexion",
        advertencias
    );
    dibujarTipo(
        api,
        puntosDeCortes(informes.cortes),
        COLOR_CORTE,
        "P_corte",
        advertencias
    );

    return { etiquetas: [...nombresDibujados], advertencias };
}
