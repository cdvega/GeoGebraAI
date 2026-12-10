/**
 * Utilidades de las líneas del panel de análisis.
 *
 * `mostrarAnalisis` (app.js) pinta un párrafo por línea y entiende tres formas:
 * texto plano, `{ latex, texto }` y `{ html }`. `conSangria` marca una línea como
 * hija de la cabecera anterior (`Monotonía en (0, 2π):`, `Concavidad en (0, 2π):`)
 * y el panel la indenta con la clase `analysis-line--sangria`.
 */

/**
 * Marca una línea como indentada, sin cambiar su contenido.
 */
export function conSangria(linea) {
    if (typeof linea === "string") {
        return { texto: linea, sangria: true };
    }

    if (!linea || typeof linea !== "object") {
        return linea;
    }

    return { ...linea, sangria: true };
}
