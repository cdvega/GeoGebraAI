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
 * Las funciones a trozos no se tratan aquí: sus huecos ya los marca
 * `geogebra/extremos.js` con los extremos no incluidos.
 */

import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { estructurarConjunto } from "./conjuntos.js";
import { interpretarResultado, mismoResultado } from "./limites.js";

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
 * Analiza los agujeros de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado       → ok | sin-agujeros | parcial | indeterminado |
 *                    no-disponible | error
 *   · agujeros     → [{ x, y }]  (texto exacto del CAS)
 *   · advertencias / sinResolver
 */
export function analizarAgujeros(api, modelo, { id = 1, informeDominio = null } = {}) {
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

    const nombre = nombreDeFuncion(id);
    let fallo = false;

    candidatos.forEach(x0 => {
        const x = String(x0).replace(/−/g, "-");
        const abajo = consultarCAS(api, `LimitBelow(${nombre}, ${x})`);
        const arriba = consultarCAS(api, `LimitAbove(${nombre}, ${x})`);

        if (abajo.estado !== "ok" || arriba.estado !== "ok") {
            fallo = true;
            informe.sinResolver.push(`límites en x = ${x0}`);
            return;
        }

        const limiteAbajo = interpretarResultado(abajo.valor);
        const limiteArriba = interpretarResultado(arriba.valor);

        // Asíntota vertical: límite infinito, no hay agujero.
        if (limiteAbajo.tipo === "infinito" || limiteArriba.tipo === "infinito") {
            return;
        }

        if (limiteAbajo.tipo === "indeterminado" || limiteArriba.tipo === "indeterminado") {
            fallo = true;
            informe.sinResolver.push(`límites en x = ${x0}`);
            return;
        }

        // Salto: los laterales no coinciden, no es evitable.
        if (!mismoResultado(limiteAbajo, limiteArriba)) {
            return;
        }

        informe.agujeros.push({ x: x0, y: abajo.valor });
    });

    if (informe.agujeros.length === 0) {
        informe.estado = fallo ? "indeterminado" : "sin-agujeros";
    } else if (fallo || informe.sinResolver.length > 0) {
        informe.estado = "parcial";
    }

    return informe;
}
