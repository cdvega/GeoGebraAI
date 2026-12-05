/**
 * Presentación de las asíntotas en el panel.
 *
 * Solo formatea el informe de `analisis/asintotas.js`: no calcula límites ni
 * decide propiedades. Los valores exactos del CAS se muestran tal cual
 * (`1 / 2 π` se escribe `π/2`); nunca se redondean.
 */

import { latexDeValorCAS } from "./latexConjunto.js";

export function formatearValor(valor) {
    const limpio = String(valor ?? "").trim().replace(/−/g, "-");
    const piMedio = /^(-?)1\s*\/\s*2\s*π$/.exec(limpio);

    if (piMedio) {
        return `${piMedio[1] ? "−" : ""}π/2`;
    }

    return limpio.replace(/-/g, "−");
}

function formatearLado(lado) {
    switch (lado) {
        case "∞":
            return "x → +∞";
        case "-∞":
            return "x → −∞";
        default:
            return "x → ±∞";
    }
}

export function textoRecta(pendiente, ordenada) {
    const m = formatearValor(pendiente);
    const b = formatearValor(ordenada);

    let base;

    if (m === "1") {
        base = "x";
    } else if (m === "−1") {
        base = "−x";
    } else if (/^[−-]?\d+$/.test(m)) {
        base = `${m}x`;
    } else {
        base = `(${m}) x`;
    }

    if (b === "0" || b === "") {
        return base;
    }

    const negativa = b.startsWith("−");
    const valor = negativa ? b.slice(1) : b;

    return `${base} ${negativa ? "−" : "+"} ${valor}`;
}

/**
 * Rótulos de las asíntotas. Los usan el panel y el dibujo de la escena para
 * que la etiqueta de la recta y la línea del panel digan exactamente lo mismo.
 */
export function etiquetaVertical(valor) {
    return `x = ${formatearValor(valor)}`;
}

export function etiquetaHorizontal(valor) {
    return `y = ${formatearValor(valor)}`;
}

export function etiquetaOblicua(oblicua) {
    return `y = ${textoRecta(oblicua.pendiente, oblicua.ordenada)}`;
}

/**
 * Las familias de verticales (`x = k_{1} π + 1/2 π`) se presentan con KaTeX,
 * igual que el dominio: `x = kπ + π/2, k ∈ ℤ`. Las verticales finitas siguen
 * siendo texto plano.
 */
function lineaVertical(vertical) {
    const texto = `Asíntota vertical: ${etiquetaVertical(vertical.valor)}.`;

    if (!String(vertical.valor).includes("k_")) {
        return texto;
    }

    return {
        latex: `\\text{Asíntota vertical: } x = ${latexDeValorCAS(vertical.valor, {
            conParametros: true
        })}`,
        texto
    };
}

function ladoDe(item) {
    return item.lado === "ambos" ? "" : ` (${formatearLado(item.lado)})`;
}

function lineasHorizontales(horizontales) {
    if (horizontales.length === 0) {
        return [];
    }

    if (horizontales.length === 1) {
        const [horizontal] = horizontales;

        return [
            `Asíntota horizontal: ${etiquetaHorizontal(horizontal.valor)}${ladoDe(horizontal)}.`
        ];
    }

    const partes = horizontales.map(
        horizontal => `${etiquetaHorizontal(horizontal.valor)} (${formatearLado(horizontal.lado)})`
    );

    return [`Asíntotas horizontales: ${partes.join("; ")}.`];
}

function lineasOblicuas(oblicuas) {
    if (oblicuas.length === 0) {
        return [];
    }

    if (oblicuas.length === 1) {
        const [oblicua] = oblicuas;

        return [
            `Asíntota oblicua: ${etiquetaOblicua(oblicua)}${ladoDe(oblicua)}.`
        ];
    }

    const partes = oblicuas.map(
        oblicua => `${etiquetaOblicua(oblicua)} (${formatearLado(oblicua.lado)})`
    );

    return [`Asíntotas oblicuas: ${partes.join("; ")}.`];
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeAsintotas(informe) {
    if (!informe) {
        return ["Asíntotas: sin datos."];
    }

    const lineas = [];
    const verticales = Array.isArray(informe.verticales)
        ? informe.verticales
        : [];
    const horizontales = Array.isArray(informe.horizontales)
        ? informe.horizontales
        : [];
    const oblicuas = Array.isArray(informe.oblicuas)
        ? informe.oblicuas
        : [];

    verticales.forEach(vertical => {
        lineas.push(lineaVertical(vertical));
    });

    lineas.push(...lineasHorizontales(horizontales));
    lineas.push(...lineasOblicuas(oblicuas));

    if (lineas.length === 0) {
        switch (informe.estado) {
            case "sin-asintotas":
                lineas.push("Sin asíntotas verticales, horizontales ni oblicuas.");
                break;

            case "error":
                lineas.push("Asíntotas: no se han podido analizar.");
                break;

            default:
                break;
        }
    }

    if (Array.isArray(informe.advertencias) && informe.advertencias.length > 0) {
        lineas.push("Asíntotas: algunos límites no se han podido calcular.");
    }

    return lineas;
}
