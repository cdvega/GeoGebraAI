/**
 * Presentación de los cortes con los ejes en el panel.
 *
 * Solo formatea el informe de `analisis/cortes.js`: no calcula ni resuelve.
 * Los valores exactos del CAS se muestran tal cual (`π/2` en lugar de `1.57`) y
 * se dibujan con KaTeX (`\sqrt{3}`, `\frac{2}{3}`), igual que el dominio y las
 * asíntotas; las familias añaden `k ∈ ℤ`. El texto queda como reserva.
 */

import { latexDeValorCAS } from "./latexConjunto.js";

/** Signo menos tipográfico, coherente con el resto del panel. */
export function formatearValor(valor) {
    return String(valor ?? "").trim().replace(/−/g, "-").replace(/-/g, "−");
}

function esFamilia(valor) {
    return String(valor ?? "").includes("k_");
}

function lineaCortesX(informe) {
    const cortesX = Array.isArray(informe.cortesX) ? informe.cortesX : [];

    switch (informe.cortesXEstado) {
        case "indeterminado":
            return "Cortes con el eje x: indeterminados.";
        case "no-disponible":
        case "error":
            return "Cortes con el eje x: sin datos.";
        default:
            break;
    }

    if (cortesX.length === 0) {
        return "Sin cortes con el eje x.";
    }

    const etiqueta = cortesX.length === 1
        ? "Corte con el eje x"
        : "Cortes con el eje x";

    // Las raíces se dibujan con KaTeX (una raíz se ve como raíz) y el
    // texto queda como reserva. Solo las familias añaden `k ∈ ℤ`.
    const expresiones = cortesX
        .map(valor => `x = ${latexDeValorCAS(valor, { conParametros: esFamilia(valor) })}`)
        .join(", ");

    const valores = cortesX
        .map(valor => `x = ${formatearValor(valor)}`)
        .join("; ");

    const linea = {
        latex: `\\text{${etiqueta}: } ${expresiones}`,
        texto: `${etiqueta}: ${valores}.`
    };

    // Puntos que se pueden señalar en la gráfica al pulsar la línea: todas las
    // raíces. Las que son familia (`k₁ π`) se marcan como tales: al señalar se
    // dibujan las que caen en la ventana visible.
    const puntos = cortesX.map(valor => (esFamilia(valor)
        ? { x: valor, y: "0", familia: true }
        : { x: valor, y: "0" }));

    return puntos.length > 0 ? { ...linea, puntos } : linea;
}

function lineaCorteY(informe) {
    switch (informe.corteYEstado) {
        case "indeterminado":
            return "Sin corte con el eje y (la función no está definida en x = 0).";
        case "no-disponible":
        case "error":
            return "Corte con el eje y: sin datos.";
        default:
            break;
    }

    if (informe.corteY === null || informe.corteY === undefined) {
        return "Corte con el eje y: sin datos.";
    }

    return {
        latex: `\\text{Corte con el eje y: } \\left(0, ${latexDeValorCAS(informe.corteY)}\\right)`,
        texto: `Corte con el eje y: (0, ${formatearValor(informe.corteY)}).`,
        puntos: [{ x: "0", y: informe.corteY }]
    };
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeCortes(informe) {
    if (!informe) {
        return ["Cortes: sin datos."];
    }

    if (informe.estado === "error") {
        return ["Cortes: error al consultar el CAS."];
    }

    if (informe.estado === "no-disponible") {
        return ["Cortes: sin datos (el CAS no está disponible)."];
    }

    return [lineaCortesX(informe), lineaCorteY(informe)];
}
