/**
 * Presentación de los extremos en el panel.
 *
 * Solo formatea el informe de `analisis/extremos.js`: no calcula ni clasifica.
 * Cada extremo se escribe en su propia línea con sus coordenadas exactas.
 */

/** Signo menos tipográfico, coherente con el resto del panel. */
export function formatearValor(valor) {
    return String(valor ?? "").trim().replace(/−/g, "-").replace(/-/g, "−");
}

function formatearPunto(punto) {
    return `(${formatearValor(punto.x)}, ${formatearValor(punto.y)})`;
}

function lineaDeExtremo(extremo) {
    if (extremo.crudo !== undefined) {
        return `Extremo en ${extremo.crudo}.`;
    }

    const punto = formatearPunto(extremo);

    switch (extremo.tipo) {
        case "maximo":
            return `Máximo en ${punto}.`;
        case "minimo":
            return `Mínimo en ${punto}.`;
        default:
            return `Extremo en ${punto}.`;
    }
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeExtremos(informe) {
    if (!informe) {
        return ["Extremos: sin datos."];
    }

    switch (informe.estado) {
        case "error":
            return ["Extremos: error al consultar el CAS."];
        case "no-disponible":
            return ["Extremos: sin datos (el CAS no está disponible)."];
        case "sin-extremos":
            return ["Sin extremos."];
        default:
            break;
    }

    const extremos = Array.isArray(informe.extremos) ? informe.extremos : [];

    if (extremos.length === 0) {
        return ["Extremos: sin datos."];
    }

    return extremos.map(lineaDeExtremo);
}
