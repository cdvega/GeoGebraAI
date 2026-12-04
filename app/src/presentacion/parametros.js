/**
 * Línea de parámetros del panel de análisis.
 *
 * Convierte el mapa de valores actuales en un texto legible:
 *
 *   a = 2; b = −1
 *
 * Redondea el ruido de coma flotante de los deslizadores y usa el signo menos
 * tipográfico, coherente con el resto del panel. No inventa valores: solo
 * escribe los que recibe.
 */

const DECIMALES = 6;

function formatearValor(valor) {
    const redondeado = Number(valor.toFixed(DECIMALES));

    return String(redondeado).replace("-", "−");
}

/**
 * Devuelve la línea completa, o null si no hay ningún valor que mostrar.
 *
 * @param {Map<string, number>} valores
 */
export function lineaParametros(valores) {
    const entradas = [];

    valores.forEach((valor, nombre) => {
        if (Number.isFinite(valor)) {
            entradas.push(`${nombre} = ${formatearValor(valor)}`);
        }
    });

    return entradas.length === 0
        ? null
        : `Parámetros: ${entradas.join("; ")}`;
}