/**
 * Utilidades numéricas compartidas por la evaluación y el catálogo.
 *
 * Se separaron del evaluador para que la potencia (^) y la raíz de índice n
 * usen exactamente el mismo criterio de valor real, sin duplicar lógica ni
 * arriesgar divergencias.
 */

/**
 * Aproxima un número real por una fracción p/q con denominador acotado
 * mediante fracciones continuas. Devuelve null si la aproximación no es
 * exacta dentro de la tolerancia, para no confundir un irracional con
 * una fracción (pi no debe tratarse como 355/113).
 */
export function aproximarRacional(valor, denominadorMaximo = 1000) {
    if (!Number.isFinite(valor) || Number.isNaN(valor)) {
        return null;
    }

    const signo = valor < 0 ? -1 : 1;
    let resto = Math.abs(valor);

    // h_{-2}, h_{-1} y k_{-2}, k_{-1} del algoritmo de fracciones continuas.
    let numeradorAnterior = 0;
    let numerador = 1;
    let denominadorAnterior = 1;
    let denominador = 0;

    for (let paso = 0; paso < 64; paso += 1) {
        const entero = Math.floor(resto);
        const siguienteNumerador = entero * numerador + numeradorAnterior;
        const siguienteDenominador = entero * denominador + denominadorAnterior;

        if (siguienteDenominador > denominadorMaximo) {
            break;
        }

        numeradorAnterior = numerador;
        numerador = siguienteNumerador;

        denominadorAnterior = denominador;
        denominador = siguienteDenominador;

        const fraccion = resto - entero;

        if (fraccion < 1e-15) {
            break;
        }

        resto = 1 / fraccion;
    }

    if (denominador === 0) {
        return null;
    }

    const aproximado = (signo * numerador) / denominador;

    if (Math.abs(aproximado - valor) > 1e-12) {
        return null;
    }

    return { numerador: signo * numerador, denominador };
}

/**
 * Potencia real: permite raíces de índice impar de números negativos
 * ((-8)^(1/3) = -2) y rechaza los casos que no tienen valor real
 * ((-8)^(1/2), (-2)^pi).
 */
export function potenciaReal(base, exponente) {
    if (Number.isNaN(base) || Number.isNaN(exponente)) {
        return undefined;
    }

    if (base === 0 && exponente < 0) {
        return undefined;
    }

    if (base >= 0 || Number.isInteger(exponente)) {
        return Math.pow(base, exponente);
    }

    const racional = aproximarRacional(exponente);

    if (racional === null || racional.denominador % 2 === 0) {
        return undefined;
    }

    const signo = racional.numerador % 2 === 0 ? 1 : -1;

    return signo * Math.pow(-base, racional.numerador / racional.denominador);
}
