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

    if (estructura.tipo === "recta") {
        return [{ inferior: null, superior: null }];
    }

    if (estructura.tipo === "rectaMenosPuntos") {
        // Con familias (`k π`) las cotas no se pueden dibujar: la recta entera.
        if (contieneFamilias(estructura)) {
            return [{ inferior: null, superior: null }];
        }

        return partirRectaEnPuntos(estructura.puntos);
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
 * Parte la recta en los intervalos abiertos que dejan los puntos excluidos:
 * `["1"]` → `(-∞, 1)` y `(1, +∞)`.
 */
function partirRectaEnPuntos(puntos) {
    const lista = (Array.isArray(puntos) ? puntos : [])
        .filter(punto => punto !== null && punto !== undefined && punto !== "");

    if (lista.length === 0) {
        return [{ inferior: null, superior: null }];
    }

    const tramos = [];
    let inferior = null;

    lista.forEach(punto => {
        tramos.push({
            inferior,
            superior: { valor: String(punto), incluido: false }
        });
        inferior = { valor: String(punto), incluido: false };
    });

    tramos.push({ inferior, superior: null });

    return tramos;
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

/**
 * Indica si una estructura de conjunto contiene familias (`1 / 2 π + k_{1} π`):
 * cotas de intervalo, puntos sueltos o exclusiones con el parámetro entero.
 */
export function contieneFamilias(estructura) {
    if (!estructura || typeof estructura !== "object") {
        return false;
    }

    const valores = [];

    const intervalos = Array.isArray(estructura.intervalos) ? estructura.intervalos : [];

    intervalos.forEach(intervalo => {
        if (!intervalo) {
            return;
        }

        if (intervalo.punto) {
            valores.push(intervalo.punto);
        }

        if (intervalo.inferior) {
            valores.push(intervalo.inferior.valor);
        }

        if (intervalo.superior) {
            valores.push(intervalo.superior.valor);
        }
    });

    (Array.isArray(estructura.puntos) ? estructura.puntos : [])
        .forEach(punto => valores.push(punto));
    (Array.isArray(estructura.exclusiones) ? estructura.exclusiones : [])
        .forEach(exclusion => valores.push(exclusion));

    return valores.some(valor => String(valor ?? "").includes("k_"));
}

/**
 * Indica si la estructura tiene familias **en cotas de intervalo o en puntos
 * sueltos**: esas estructuras no se resaltan sobre los ejes (no se pueden
 * situar). Las familias en **exclusiones** (`ℝ - {kπ}`) sí se saben dibujar:
 * se sustituyen los `k` que caen en la ventana visible.
 */
export function familiasEnCotas(estructura) {
    if (!estructura || typeof estructura !== "object") {
        return false;
    }

    const valores = [];

    const intervalos = Array.isArray(estructura.intervalos) ? estructura.intervalos : [];

    intervalos.forEach(intervalo => {
        if (!intervalo) {
            return;
        }

        if (intervalo.punto) {
            valores.push(intervalo.punto);
        }

        if (intervalo.inferior) {
            valores.push(intervalo.inferior.valor);
        }

        if (intervalo.superior) {
            valores.push(intervalo.superior.valor);
        }
    });

    (Array.isArray(estructura.puntos) ? estructura.puntos : [])
        .forEach(punto => valores.push(punto));

    return valores.some(valor => String(valor ?? "").includes("k_"));
}
