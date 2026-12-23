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
 *
 * Las rectas dibujadas se registran con su rótulo (`rotulo → etiqueta`) para
 * poder destacarlas al pulsar su línea del panel: `destacarAsintotas` las hace
 * más gruesas y de un granate más vivo, y `quitarDestacadoDeAsintotas` restaura
 * su estilo.
 */

import {
    etiquetaHorizontal,
    etiquetaOblicua,
    etiquetaVertical
} from "../presentacion/asintotas.js";
import { interpretarTextoCAS } from "../presentacion/casTexto.js";
import { simplificarTexto } from "./cas.js";
import {
    colorear,
    ejecutarConEtiquetas,
    eliminar,
    mostrarNombre
} from "./comandos.js";
import { sustituirK, valorNumerico } from "./expresiones.js";
import { textoGeoGebra } from "./textoGeoGebra.js";
import { ventanaVisible } from "./ventana.js";

const COLOR_ASINTOTA = Object.freeze({ rojo: 128, verde: 0, azul: 32 });
const ESTILO_DISCONTINUO = 1;
const GROSOR = 2;
const CAPA = 2;

// Destacado al pulsar la línea del panel: más gruesa y con un granate más vivo.
const COLOR_DESTACADO = Object.freeze({ rojo: 200, verde: 0, azul: 60 });
const GROSOR_DESTACADO = 6;

// Familias verticales (`x = 1 / 2 π + k π`): cuántas se dibujan como máximo.
const TOLERANCIA_VENTANA = 1e-9;
const MAXIMO_VERTICALES = 60;

// Rectas dibujadas (`{ etiqueta, rotulo, familia }`) y etiquetas destacadas
// ahora mismo. `familia` es el texto del CAS de la familia que la generó (null
// si la asíntota es una recta suelta).
let rectasDibujadas = [];
let destacadas = [];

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
function crearRecta(api, comando, caption, advertencias, familia = null) {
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

    rectasDibujadas.push({ etiqueta, rotulo: caption, familia });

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
 * limpiado, los nombres ya no existen y no se intenta borrarlos. El destacado
 * se olvida: las rectas nuevas nacen con el estilo normal.
 */
export function borrarAsintotasDibujadas(api) {
    const rectas = rectasDibujadas;

    rectasDibujadas = [];
    destacadas = [];

    if (!api || rectas.length === 0) {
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

    rectas.forEach(({ etiqueta }) => {
        if (existentes === null || existentes.has(etiqueta)) {
            eliminar(api, etiqueta);
        }
    });
}

/**
 * Indica si el texto del CAS es una familia (`1 / 2 π + k_{1} π`).
 */
function esFamilia(valor) {
    return String(valor ?? "").includes("k_");
}

/**
 * Dibuja las asíntotas verticales de una familia (`x = 1 / 2 π + k π`) que
 * caen en la **ventana visible**: se sustituye `k` por los enteros que entran
 * y cada recta se crea con su abscisa exacta (`Simplify`, con la sustitución
 * como respaldo) y su rótulo (`x = π/2`). Si la ventana no se puede medir o
 * salen demasiadas, no se dibuja ninguna y se advierte.
 */
function dibujarFamiliaVertical(api, valor, advertencias) {
    const base = valorNumerico(sustituirK(valor, "(0)"));
    const siguiente = valorNumerico(sustituirK(valor, "(1)"));

    if (base === null || siguiente === null || siguiente === base) {
        advertir(advertencias, `No se puede situar la familia de asíntotas x = ${valor}.`);

        return;
    }

    const paso = siguiente - base;
    const ventana = ventanaVisible(api);

    if (ventana === null) {
        advertir(advertencias, `No se pudo medir la ventana visible para dibujar las asíntotas x = ${valor}.`);

        return;
    }

    const a = (ventana.xMinimo - base) / paso;
    const b = (ventana.xMaximo - base) / paso;
    const kMinimo = Math.ceil(Math.min(a, b) - TOLERANCIA_VENTANA);
    const kMaximo = Math.floor(Math.max(a, b) + TOLERANCIA_VENTANA);
    const total = kMaximo - kMinimo + 1;

    if (total <= 0) {
        return;
    }

    if (total > MAXIMO_VERTICALES) {
        advertir(advertencias, `Hay ${total} asíntotas de la familia x = ${valor} en la ventana visible (más de ${MAXIMO_VERTICALES}); no se dibujan.`);

        return;
    }

    for (let k = kMinimo; k <= kMaximo; k += 1) {
        const sustitucion = sustituirK(valor, `(${k})`);
        const exacta = simplificarTexto(api, sustitucion) ?? sustitucion;
        const expresion = expresionDe(exacta) ?? expresionDe(sustitucion);

        if (expresion === null) {
            advertir(advertencias, `No se pudo dibujar la asíntota x = ${exacta}.`);
            continue;
        }

        crearRecta(
            api,
            `x = ${expresion}`,
            etiquetaVertical(exacta),
            advertencias,
            valor
        );
    }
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
        if (esFamilia(vertical.valor)) {
            dibujarFamiliaVertical(api, vertical.valor, advertencias);
            return;
        }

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

    return { etiquetas: rectasDibujadas.map(recta => recta.etiqueta), advertencias };
}

/**
 * Engrosa y recolorea las rectas indicadas y las anota como destacadas.
 */
function aplicarDestacado(api, encontradas, advertencias) {
    encontradas.forEach(({ etiqueta }) => {
        destacadas.push(etiqueta);

        try {
            colorear(api, etiqueta, COLOR_DESTACADO);
        } catch (error) {
            advertir(advertencias, `No se pudo destacar «${etiqueta}»: ${error.message}`);
        }

        try {
            api.setLineThickness(etiqueta, GROSOR_DESTACADO);
        } catch (error) {
            advertir(advertencias, `No se pudo engrosar «${etiqueta}»: ${error.message}`);
        }
    });

    return { etiquetas: [...destacadas], advertencias };
}

/**
 * Destaca las asíntotas dibujadas cuyos rótulos se indican (los rótulos que
 * lleva la línea del panel): las hace más visibles, con más grosor y un
 * granate más vivo. Antes restaura el destacado anterior. Devuelve
 * `{ etiquetas, advertencias }`.
 */
export function destacarAsintotas(api, rotulos = []) {
    const advertencias = [];
    const buscados = new Set(Array.isArray(rotulos) ? rotulos : []);

    quitarDestacadoDeAsintotas(api);

    if (!api || buscados.size === 0) {
        return { etiquetas: [], advertencias };
    }

    const encontradas = rectasDibujadas.filter(recta => buscados.has(recta.rotulo));

    if (encontradas.length === 0) {
        advertir(
            advertencias,
            `No se ha encontrado ninguna asíntota dibujada con el rótulo ${[...buscados].join(", ")}.`
        );

        return { etiquetas: [], advertencias };
    }

    return aplicarDestacado(api, encontradas, advertencias);
}

/**
 * Destaca todas las asíntotas dibujadas que salen de una familia (el `valor`
 * del CAS que lleva la línea del panel: `1 / 2 π + k_{1} π`). Antes restaura
 * el destacado anterior. Devuelve `{ etiquetas, advertencias }`.
 */
export function destacarFamiliaDeAsintotas(api, familia = "") {
    const advertencias = [];
    const clave = String(familia ?? "");

    quitarDestacadoDeAsintotas(api);

    if (!api || clave === "") {
        return { etiquetas: [], advertencias };
    }

    const encontradas = rectasDibujadas.filter(recta => recta.familia === clave);

    if (encontradas.length === 0) {
        advertir(
            advertencias,
            `No hay ninguna asíntota dibujada de la familia x = ${clave} en la ventana visible.`
        );

        return { etiquetas: [], advertencias };
    }

    return aplicarDestacado(api, encontradas, advertencias);
}

/**
 * Restaura el estilo normal de las asíntotas destacadas. Si las rectas ya no
 * existen (construcción limpiada o redibujada), no se intenta nada.
 */
export function quitarDestacadoDeAsintotas(api) {
    const etiquetas = destacadas;

    destacadas = [];

    if (!api || etiquetas.length === 0) {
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

    etiquetas.forEach(etiqueta => {
        if (existentes !== null && !existentes.has(etiqueta)) {
            return;
        }

        try {
            colorear(api, etiqueta, COLOR_ASINTOTA);
        } catch (error) {
            console.warn(`No se pudo restaurar el color de «${etiqueta}».`, error);
        }

        try {
            api.setLineThickness(etiqueta, GROSOR);
        } catch (error) {
            console.warn(`No se pudo restaurar el grosor de «${etiqueta}».`, error);
        }
    });
}

