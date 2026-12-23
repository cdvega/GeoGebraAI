/**
 * Utilidades de las líneas del panel de análisis.
 *
 * `mostrarAnalisis` (app.js) pinta un párrafo por línea y entiende tres formas:
 * texto plano, `{ latex, texto }` y `{ html }`. `conSangria` marca una línea como
 * hija de la cabecera anterior (`Monotonía en (0, 2π):`, `Concavidad en (0, 2π):`)
 * y el panel la indenta con la clase `analysis-line--sangria`.
 *
 * `tramosDeEstructura` y `conTramos` preparan el resaltado de intervalos: una
 * línea con `tramos` es pulsable y, al pulsarla, se señala esa parte de la
 * curva en la gráfica (`geogebra/tramos.js`).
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

/**
 * Tramos de una estructura de conjunto (`estructurarConjunto`) para
 * resaltarlos en la gráfica:
 *
 *   · `intervalos` → un tramo por intervalo, con las cotas tal cual llegan del
 *     CAS (`{ valor, incluido }`) o `null` si no hay cota;
 *   · `recta` o `rectaMenosPuntos` → un único tramo sin cotas (toda la recta);
 *   · los intervalos que son un punto no son un tramo.
 *
 * Devuelve `[]` si la estructura no es interpretable.
 */
export function tramosDeEstructura(estructura) {
    if (!estructura || typeof estructura !== "object") {
        return [];
    }

    if (estructura.tipo === "recta" || estructura.tipo === "rectaMenosPuntos") {
        return [{ inferior: null, superior: null }];
    }

    if (estructura.tipo !== "intervalos") {
        return [];
    }

    const intervalos = Array.isArray(estructura.intervalos)
        ? estructura.intervalos
        : [];

    return intervalos
        .filter(intervalo => intervalo && !intervalo.punto)
        .map(intervalo => ({
            inferior: intervalo.inferior ?? null,
            superior: intervalo.superior ?? null
        }));
}

/**
 * Añade los tramos a una línea del panel para que se pueda resaltar al
 * pulsarla. Sin tramos devuelve la línea tal cual (no es pulsable).
 */
export function conTramos(linea, tramos) {
    if (!linea || typeof linea !== "object") {
        return linea;
    }

    if (!Array.isArray(tramos) || tramos.length === 0) {
        return linea;
    }

    return { ...linea, tramos };
}
