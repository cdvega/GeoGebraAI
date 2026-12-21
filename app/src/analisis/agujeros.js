/**
 * Discontinuidades evitables (agujeros) de f_1.
 *
 * En una función normal, un agujero es un punto excluido del dominio en el que
 * el límite existe y es finito (los dos límites laterales coinciden). Si el
 * límite es infinito es una asíntota vertical (no un agujero); si los laterales
 * difieren es un salto (no evitable). El cálculo se delega en el CAS:
 *
 *   · candidatos → puntos excluidos aislados del dominio;
 *   · `LimitBelow(f_1, x0)` y `LimitAbove(f_1, x0)` → ¿finitos e iguales?
 *
 * Funciones periódicas con polos (`1/tan(x)`): los puntos excluidos llegan en
 * familia (`1 / 2 π + k₁ π`), así que los candidatos son los polos de **una
 * vuelta** (`polosDeUnaVuelta`, los mismos que usa el recorrido) y el agujero
 * se da en familia: `x = 1 / 2 π + k π`. Esos agujeros no se dibujan (son
 * infinitos); el panel los escribe con `k ∈ ℤ`.
 *
 * Las funciones a trozos no se tratan aquí: sus huecos ya los marca
 * `geogebra/extremos.js` con los extremos no incluidos.
 */

import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { estructurarConjunto } from "./conjuntos.js";
import { interpretarResultado, mismoResultado } from "./limites.js";
import { polosDeUnaVuelta } from "./recorrido.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

function mismoPunto(a, b) {
    return String(a) === String(b) || Number(a) === Number(b);
}

/**
 * Puntos excluidos aislados del dominio (candidatos a agujero).
 * Devuelve null si el dominio no se puede expresar como intervalos finitos.
 */
export function puntosExcluidos(informeDominio) {
    const condiciones = Array.isArray(informeDominio?.condiciones)
        ? informeDominio.condiciones
        : [];
    const exclusiones = Array.isArray(informeDominio?.exclusiones)
        ? informeDominio.exclusiones
        : [];

    // Familias de exclusiones (tan(x)) no se pueden enumerar.
    if (exclusiones.length > 0) {
        return null;
    }

    const estructura = estructurarConjunto(condiciones, []);

    if (estructura === null) {
        return null;
    }

    if (estructura.tipo === "rectaMenosPuntos") {
        return [...estructura.puntos];
    }

    if (estructura.tipo === "intervalos") {
        const intervalos = estructura.intervalos.filter(intervalo => !intervalo.punto);
        const puntos = [];

        for (let indice = 1; indice < intervalos.length; indice += 1) {
            const superior = intervalos[indice - 1].superior;
            const inferior = intervalos[indice].inferior;

            if (superior && inferior
                && !superior.incluido && !inferior.incluido
                && mismoPunto(superior.valor, inferior.valor)) {
                puntos.push(superior.valor);
            }
        }

        return puntos;
    }

    return [];
}

/**
 * Prueba si `x0` es un agujero: `LimitBelow` y `LimitAbove` finitos e iguales.
 *
 * Devuelve { x, y } si lo es, null si no (asíntota vertical o salto) y
 * undefined si el CAS no permite decidirlo.
 */
function probarAgujero(api, nombre, x0, informe) {
    const x = String(x0).replace(/−/g, "-");
    const abajo = consultarCAS(api, `LimitBelow(${nombre}, ${x})`);
    const arriba = consultarCAS(api, `LimitAbove(${nombre}, ${x})`);

    if (abajo.estado !== "ok" || arriba.estado !== "ok") {
        informe.sinResolver.push(`límites en x = ${x0}`);

        return undefined;
    }

    const limiteAbajo = interpretarResultado(abajo.valor);
    const limiteArriba = interpretarResultado(arriba.valor);

    // Asíntota vertical: límite infinito, no hay agujero.
    if (limiteAbajo.tipo === "infinito" || limiteArriba.tipo === "infinito") {
        return null;
    }

    if (limiteAbajo.tipo === "indeterminado" || limiteArriba.tipo === "indeterminado") {
        informe.sinResolver.push(`límites en x = ${x0}`);

        return undefined;
    }

    // Salto: los laterales no coinciden, no es evitable.
    if (!mismoResultado(limiteAbajo, limiteArriba)) {
        return null;
    }

    return { x: x0, y: abajo.valor };
}

/**
 * Agujeros de una función periódica con polos: los polos de una vuelta que
 * tienen los dos límites laterales finitos e iguales. Cada agujero se anota
 * con su periodo (`x = polo + k · periodo`). Devuelve null si algún polo no
 * queda localizado.
 */
function agujerosDePeriodica(api, nombre, informeDominio, periodo, informe) {
    const excluidas = Array.isArray(informeDominio?.condicionesExcluidas)
        ? informeDominio.condicionesExcluidas
        : [];

    const polos = polosDeUnaVuelta(api, excluidas, periodo, informe);

    if (polos === null) {
        return null;
    }

    const agujeros = [];

    polos.forEach(polo => {
        const agujero = probarAgujero(api, nombre, polo, informe);

        if (agujero !== undefined && agujero !== null) {
            agujeros.push({ ...agujero, periodo });
        }
    });

    return agujeros;
}

/**
 * Analiza los agujeros de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado       → ok | sin-agujeros | parcial | indeterminado |
 *                    no-disponible | error
 *   · agujeros     → [{ x, y }] (texto exacto del CAS); los de una función
 *                    periódica con polos llevan además `periodo` y se dan en
 *                    familia: `x = polo + k · periodo`
 *   · advertencias / sinResolver
 */
export function analizarAgujeros(api, modelo, {
    id = 1,
    informeDominio = null,
    informePeriodo = null
} = {}) {
    const informe = {
        estado: "ok",
        agujeros: [],
        advertencias: [],
        sinResolver: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });

        return informe;
    }

    if (modelo.tipo !== "normal") {
        // Los tramos ya marcan sus huecos con los extremos no incluidos.
        informe.estado = "sin-agujeros";

        return informe;
    }

    if (!tieneCAS(api)) {
        informe.estado = "no-disponible";

        return informe;
    }

    const nombre = nombreDeFuncion(id);
    const periodo = informePeriodo?.estado === "ok" ? informePeriodo.periodo : null;
    const excluidas = Array.isArray(informeDominio?.condicionesExcluidas)
        ? informeDominio.condicionesExcluidas
        : [];

    // Periódicas con polos (`1/tan(x)`): el agujero se repite en cada vuelta.
    if (periodo && excluidas.length > 0) {
        const agujeros = agujerosDePeriodica(api, nombre, informeDominio, periodo, informe);

        if (agujeros === null) {
            informe.estado = "indeterminado";

            return informe;
        }

        informe.agujeros.push(...agujeros);

        if (informe.agujeros.length === 0) {
            informe.estado = informe.sinResolver.length > 0 ? "indeterminado" : "sin-agujeros";
        } else if (informe.sinResolver.length > 0) {
            informe.estado = "parcial";
        }

        return informe;
    }

    const candidatos = puntosExcluidos(informeDominio);

    if (candidatos === null) {
        informe.estado = "indeterminado";
        informe.sinResolver.push("dominio no expresable en intervalos");

        return informe;
    }

    if (candidatos.length === 0) {
        informe.estado = "sin-agujeros";

        return informe;
    }

    let fallo = false;

    candidatos.forEach(x0 => {
        const agujero = probarAgujero(api, nombre, x0, informe);

        if (agujero === undefined) {
            fallo = true;
            return;
        }

        if (agujero !== null) {
            informe.agujeros.push(agujero);
        }
    });

    if (informe.agujeros.length === 0) {
        informe.estado = fallo ? "indeterminado" : "sin-agujeros";
    } else if (fallo || informe.sinResolver.length > 0) {
        informe.estado = "parcial";
    }

    return informe;
}
