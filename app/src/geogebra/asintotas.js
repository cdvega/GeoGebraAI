/**
 * Dibujo de las asíntotas de f_1 en la vista gráfica.
 *
 * Cada asíntota finita se convierte en una recta nativa de GeoGebra:
 *
 *   · vertical: `x = ...`;
 *   · horizontal: `y = ...`;
 *   · oblicua: `y = (m) * x + (b)`.
 *
 * Se dibujan en granate oscuro, con trazo discontinuo y con el valor como
 * rótulo. Los
 * valores exactos del CAS se traducen con `casTexto` + `textoGeoGebra` para que
 * `1 / 2 π` se convierta en `1 / 2 * pi` sin ambigüedad. Las familias infinitas
 * (por ejemplo, las verticales de `tan(x)`) no se dibujan: el panel las sigue
 * mostrando como texto.
 */

import {
    etiquetaHorizontal,
    etiquetaOblicua,
    etiquetaVertical
} from "../presentacion/asintotas.js";
import { interpretarTextoCAS } from "../presentacion/casTexto.js";
import {
    colorear,
    ejecutarConEtiquetas,
    eliminar,
    mostrarNombre
} from "./comandos.js";
import { textoGeoGebra } from "./textoGeoGebra.js";

const COLOR_ASINTOTA = Object.freeze({ rojo: 128, verde: 0, azul: 32 });
const ESTILO_DISCONTINUO = 1;
const GROSOR = 2;
const CAPA = 2;

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "asintotas", mensaje });
}

/**
 * Convierte un valor del CAS en una expresión para GeoGebra.
 *
 * Devuelve null si el valor no es dibujable: indeterminado, infinito o una
 * familia con el parámetro interno `k_1`. No se inventa ninguna expresión.
 */
function expresionDe(valor) {
    const texto = String(valor ?? "").trim();

    if (texto === "" || texto === "?"
        || texto.includes("∞") || texto.includes("-∞")
        || texto.includes("k_")) {
        return null;
    }

    const ast = interpretarTextoCAS(texto);

    if (ast === null) {
        return null;
    }

    try {
        return textoGeoGebra(ast);
    } catch (error) {
        return null;
    }
}

/**
 * Crea y estiliza una recta. Si falla la creación, no se añade nada; si falla
 * un comando cosmético, la recta se conserva y se registra el aviso.
 */
function crearRecta(api, comando, caption, advertencias) {
    let etiqueta;

    try {
        [etiqueta] = ejecutarConEtiquetas(api, comando, "asíntota");
    } catch (error) {
        advertir(advertencias, `No se pudo crear «${comando}»: ${error.message}`);
        return null;
    }

    if (!etiqueta) {
        advertir(advertencias, `GeoGebra no creó ninguna recta con «${comando}».`);
        return null;
    }

    nombresDibujados.push(etiqueta);

    try {
        mostrarNombre(api, etiqueta, caption);
    } catch (error) {
        advertir(advertencias, `No se pudo etiquetar «${etiqueta}»: ${error.message}`);
    }

    try {
        colorear(api, etiqueta, COLOR_ASINTOTA);
    } catch (error) {
        advertir(advertencias, `No se pudo colorear «${etiqueta}»: ${error.message}`);
    }

    try {
        api.setLineStyle(etiqueta, ESTILO_DISCONTINUO);
    } catch (error) {
        advertir(advertencias, `No se pudo discontinuar «${etiqueta}»: ${error.message}`);
    }

    try {
        api.setLineThickness(etiqueta, GROSOR);
    } catch (error) {
        advertir(advertencias, `No se pudo ajustar el grosor de «${etiqueta}»: ${error.message}`);
    }

    try {
        api.setLayer(etiqueta, CAPA);
    } catch (error) {
        advertir(advertencias, `No se pudo cambiar la capa de «${etiqueta}»: ${error.message}`);
    }

    try {
        api.setFixed(etiqueta, true, false);
    } catch (error) {
        advertir(advertencias, `No se pudo fijar «${etiqueta}»: ${error.message}`);
    }

    return etiqueta;
}


/**
 * Elimina las rectas de la ejecución anterior. Si la construcción se ha
 * limpiado, los nombres ya no existen y no se intenta borrarlos.
 */
export function borrarAsintotasDibujadas(api) {
    const nombres = nombresDibujados;

    nombresDibujados = [];

    if (!api || nombres.length === 0) {
        return;
    }

    let existentes = null;

    try {
        if (typeof api.getAllObjectNames === "function") {
            existentes = new Set(api.getAllObjectNames());
        }
    } catch (error) {
        existentes = null;
    }

    nombres.forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

/**
 * Dibuja las asíntotas de un informe de `analisis/asintotas.js`.
 *
 * Se llama después de cada análisis completo, también al mover un deslizador.
 * Primero elimina las rectas anteriores para no acumular objetos.
 */
export function dibujarAsintotas(api, informe) {
    const advertencias = [];

    borrarAsintotasDibujadas(api);

    if (!api || !informe) {
        return { etiquetas: [], advertencias };
    }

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
        const expresion = expresionDe(vertical.valor);

        if (expresion === null) {
            return;
        }

        crearRecta(
            api,
            `x = ${expresion}`,
            etiquetaVertical(vertical.valor),
            advertencias
        );
    });

    horizontales.forEach(horizontal => {
        const expresion = expresionDe(horizontal.valor);

        if (expresion === null) {
            return;
        }

        crearRecta(
            api,
            `y = ${expresion}`,
            etiquetaHorizontal(horizontal.valor),
            advertencias
        );
    });

    oblicuas.forEach(oblicua => {
        const pendiente = expresionDe(oblicua.pendiente);
        const ordenada = expresionDe(oblicua.ordenada);

        if (pendiente === null || ordenada === null) {
            return;
        }

        crearRecta(
            api,
            `y = (${pendiente}) * x + (${ordenada})`,
            etiquetaOblicua(oblicua),
            advertencias
        );
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}

