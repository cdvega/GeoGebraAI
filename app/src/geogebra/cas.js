/**
 * Puente con el CAS de GeoGebra.
 *
 * Comportamientos comprobados en el applet (README § 6.3):
 *
 *   · evalCommandCAS devuelve "?" mientras la vista CAS no exista.
 *   · api.setPerspective("C") enciende la vista y el motor del CAS; el
 *     comando SetPerspective(...) ejecutado con evalCommand, no.
 *   · Al volver a "G", el CAS sigue respondiendo.
 *
 * Este módulo sabe cómo preguntar y cómo leer la respuesta. No decide qué
 * preguntar: eso corresponde a la capa de análisis.
 */

const PRUEBA = "1 + 1";
const RESPUESTA_ESPERADA = "2";

let casActivado = false;
let activacionEnCurso = null;

/**
 * Indica si el applet ofrece los métodos necesarios para usar el CAS.
 */
export function tieneCAS(api) {
    return Boolean(api)
        && typeof api.setPerspective === "function"
        && typeof api.evalCommandCAS === "function";
}

/**
 * Pasa una expresión al CAS y clasifica su respuesta.
 *
 * Devuelve { estado, valor } con uno de estos estados:
 *
 *   · ok            → el CAS ha calculado algo; valor contiene el texto.
 *   · indeterminado → el CAS no ha podido calcularlo ("?", "{?}" o cadena vacía).
 *   · no-disponible → el applet no ofrece el CAS.
 *   · error         → la llamada ha lanzado una excepción.
 */
export function consultarCAS(api, entrada) {
    if (!tieneCAS(api)) {
        return { estado: "no-disponible", valor: null };
    }

    let salida;

    try {
        salida = api.evalCommandCAS(entrada);
    } catch (error) {
        return { estado: "error", valor: null, mensaje: error.message };
    }

    const texto = typeof salida === "string" ? salida.trim() : "";

    // El applet usa "?" y la cadena vacía para lo que no puede calcular; un
    // `Solve`/`NSolve` que no resuelve la ecuación devuelve `{?}`.
    if (texto === "" || texto === "?" || texto === "{?}") {
        return { estado: "indeterminado", valor: null };
    }

    return { estado: "ok", valor: texto };
}

/**
 * Pide al CAS que simplifique una expresión (`Simplify`) y devuelve el texto
 * simplificado, o null si el CAS no responde o no lo calcula.
 */
export function simplificarTexto(api, texto) {
    const respuesta = consultarCAS(api, `Simplify(${texto})`);

    if (respuesta.estado !== "ok") {
        return null;
    }

    const valor = String(respuesta.valor ?? "").trim();

    return valor === "" || valor === "?" ? null : valor;
}

async function encenderCAS(api, { intentos = 50, espera = 100 } = {}) {
    if (!tieneCAS(api)) {
        return false;
    }

    if (casActivado) {
        return true;
    }

    api.setPerspective("C");

    try {
        for (let intento = 0; intento < intentos; intento += 1) {
            const prueba = consultarCAS(api, PRUEBA);

            if (prueba.estado === "ok" && prueba.valor === RESPUESTA_ESPERADA) {
                casActivado = true;
                break;
            }

            await new Promise(resolver => setTimeout(resolver, espera));
        }
    } finally {
        // Nunca se deja el applet en la vista CAS.
        api.setPerspective("G");
    }

    return casActivado;
}

/**
 * Enciende el CAS una sola vez y deja el applet en la vista gráfica.
 *
 * La vista CAS puede tardar en arrancar, así que la prueba se repite hasta
 * obtener un resultado conocido (5 s como máximo). El resultado se guarda para
 * no repetir el proceso en cada reconstrucción y, si el encendido ya está en
 * curso, las llamadas concurrentes esperan al mismo intento en lugar de
 * competir por la vista CAS.
 */
export function activarCAS(api, opciones = {}) {
    if (!tieneCAS(api)) {
        return Promise.resolve(false);
    }

    if (casActivado) {
        return Promise.resolve(true);
    }

    if (activacionEnCurso !== null) {
        return activacionEnCurso;
    }

    activacionEnCurso = encenderCAS(api, opciones).finally(() => {
        activacionEnCurso = null;
    });

    return activacionEnCurso;
}
