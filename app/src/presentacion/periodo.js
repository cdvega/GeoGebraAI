/**
 * Presentación del periodo en el panel.
 *
 * Solo formatea el informe de `analisis/periodo.js`: no calcula. No muestra
 * nada si no se ha hallado un periodo (para no llenar el panel de las
 * funciones no periódicas). Se escribe como texto plano (la tipografía ya es
 * la del panel) para no depender de KaTeX.
 */

function formatearValor(valor) {
    return String(valor ?? "").trim().replace(/−/g, "-").replace(/-/g, "−");
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDePeriodo(informe) {
    if (!informe || informe.estado !== "ok" || !informe.periodo) {
        return [];
    }

    return [`Periodo: ${formatearValor(informe.periodo)}.`];
}

