/**
 * Interpretación de las respuestas del CAS para los límites.
 *
 * El CAS devuelve texto: un número, una fracción, una expresión simbólica,
 * «∞»/«-∞» o «?». Este módulo clasifica ese texto sin calcular nada; lo
 * comparten el análisis de fronteras y el de asíntotas.
 */

export const TOLERANCIA = 1e-9;

export function normalizarTexto(texto) {
    return String(texto).replace(/\s+/g, "");
}

export function numeroDeTexto(texto) {
    const normalizado = String(texto).replace("−", "-");
    const directo = Number(normalizado);

    if (Number.isFinite(directo)) {
        return directo;
    }

    const fraccion = /^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(normalizado);

    if (!fraccion) {
        return null;
    }

    const numerador = Number(fraccion[1]);
    const denominador = Number(fraccion[2]);

    if (!Number.isFinite(numerador) || !Number.isFinite(denominador)
        || denominador === 0) {
        return null;
    }

    return numerador / denominador;
}

/**
 * Clasifica una respuesta del CAS:
 *
 *   · indeterminado → "" o "?"
 *   · infinito      → contiene ∞ (con su signo)
 *   · numero        → número o fracción numérica
 *   · simbolico     → expresión exacta (π/2, kπ…)
 */
export function interpretarResultado(texto) {
    const limpio = typeof texto === "string" ? texto.trim() : "";

    if (limpio === "" || limpio === "?") {
        return { tipo: "indeterminado" };
    }

    if (limpio.includes("∞") || /infinity|infinito|\binf\b/i.test(limpio)) {
        const negativo = limpio.includes("-") || limpio.includes("−");

        return { tipo: "infinito", signo: negativo ? -1 : 1, texto: limpio };
    }

    const numero = numeroDeTexto(limpio);

    if (numero !== null) {
        return { tipo: "numero", valor: numero, texto: limpio };
    }

    return { tipo: "simbolico", texto: limpio };
}

export function mismoResultado(a, b) {
    if (a.tipo === "numero" && b.tipo === "numero") {
        return Math.abs(a.valor - b.valor) <= TOLERANCIA;
    }

    if (a.tipo === "simbolico" && b.tipo === "simbolico") {
        return normalizarTexto(a.texto) === normalizarTexto(b.texto);
    }

    return false;
}
