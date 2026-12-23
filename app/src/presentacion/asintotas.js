/**
 * Presentación de las asíntotas en el panel.
 *
 * Solo formatea el informe de `analisis/asintotas.js`: no calcula límites ni
 * decide propiedades. Los valores exactos del CAS se muestran tal cual
 * (`1 / 2 π` se escribe `π/2`); nunca se redondean.
 *
 * Las líneas de asíntotas finitas llevan `asintotas` con los rótulos de las
 * rectas dibujadas (los mismos que usa `geogebra/asintotas.js` como rótulo):
 * al pulsarlas se destacan en la gráfica. Las familias verticales llevan
 * `asintotasFamilia` (el texto del CAS) y la familia se dibuja solo dentro de
 * la ventana visible: al pulsar su línea se destacan las verticales dibujadas.
 */

import { latexDeValorCAS } from "./latexConjunto.js";

/**
 * Fracción exacta de π con numerador y denominador enteros:
 * `1 / 2 π` → `π/2`, `-1 / 2 π` → `−π/2`, `3 / 2 π` → `3π/2`.
 */
export function formatearValor(valor) {
    const limpio = String(valor ?? "").trim().replace(/−/g, "-");
    const fraccion = /^(-?)(\d+)\s*\/\s*(\d+)\s*π$/.exec(limpio);

    if (fraccion) {
        const signo = fraccion[1] ? "−" : "";
        const numerador = fraccion[2] === "1" ? "" : fraccion[2];

        return `${signo}${numerador}π/${fraccion[3]}`;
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
    const rotulo = etiquetaVertical(vertical.valor);
    const texto = `Asíntota vertical: ${rotulo}.`;

    if (!String(vertical.valor).includes("k_")) {
        // Recta finita dibujada: la línea del panel la puede destacar.
        return { texto, asintotas: [rotulo] };
    }

    // Familia infinita: no se dibuja entera, pero sus verticales de la ventana
    // visible sí; la línea las destaca al pulsarla.
    return {
        latex: `\\text{Asíntota vertical: } x = ${latexDeValorCAS(vertical.valor, {
            conParametros: true
        })}`,
        texto,
        asintotasFamilia: vertical.valor
    };
}

function ladoDe(item) {
    return item.lado === "ambos" ? "" : ` (${formatearLado(item.lado)})`;
}

function lineasHorizontales(horizontales) {
    if (horizontales.length === 0) {
        return [];
    }

    // Rótulos de las rectas dibujadas, sin repetir (la misma recta puede
    // aparecer en los dos lados del infinito).
    const rotulos = [...new Set(
        horizontales.map(horizontal => etiquetaHorizontal(horizontal.valor))
    )];

    if (horizontales.length === 1) {
        const [horizontal] = horizontales;

        return [{
            texto: `Asíntota horizontal: ${etiquetaHorizontal(horizontal.valor)}${ladoDe(horizontal)}.`,
            asintotas: rotulos
        }];
    }

    const partes = horizontales.map(
        horizontal => `${etiquetaHorizontal(horizontal.valor)} (${formatearLado(horizontal.lado)})`
    );

    return [{
        texto: `Asíntotas horizontales: ${partes.join("; ")}.`,
        asintotas: rotulos
    }];
}

function lineasOblicuas(oblicuas) {
    if (oblicuas.length === 0) {
        return [];
    }

    const rotulos = [...new Set(oblicuas.map(oblicua => etiquetaOblicua(oblicua)))];

    if (oblicuas.length === 1) {
        const [oblicua] = oblicuas;

        return [{
            texto: `Asíntota oblicua: ${etiquetaOblicua(oblicua)}${ladoDe(oblicua)}.`,
            asintotas: rotulos
        }];
    }

    const partes = oblicuas.map(
        oblicua => `${etiquetaOblicua(oblicua)} (${formatearLado(oblicua.lado)})`
    );

    return [{
        texto: `Asíntotas oblicuas: ${partes.join("; ")}.`,
        asintotas: rotulos
    }];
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
