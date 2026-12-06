/**
 * Curvatura de f_1: concavidad y puntos de inflexión.
 *
 * El cálculo se delega en el CAS de GeoGebra. Este módulo decide qué preguntar
 * y cómo leer la respuesta; no calcula derivadas ni resuelve nada por su cuenta:
 *
 *   · cóncava hacia arriba → `Solve(f_1''(x) > 0, x)`;
 *   · cóncava hacia abajo  → `Solve(f_1''(x) < 0, x)`;
 *   · puntos de inflexión  → `InflectionPoint(f_1)`.
 *
 * La concavidad tiene el mismo formato de condiciones que el dominio, así que
 * se normaliza con `normalizarConjunto`; los puntos se interpretan con
 * `normalizarPuntos` (el mismo parser tolerante que el análisis de extremos).
 * Si el CAS no responde, esa parte queda como «sin datos»; nunca se inventa.
 */

import { VARIABLE } from "../matematicas/index.js";
import { consultarCAS } from "../geogebra/cas.js";
import { normalizarConjunto } from "./dominio.js";
import { normalizarPuntos } from "./puntos.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

function resolverLado(api, nombre, operador) {
    const respuesta = consultarCAS(
        api,
        `Solve(${nombre}''(x) ${operador} 0, ${VARIABLE})`
    );

    if (respuesta.estado === "error" || respuesta.estado === "no-disponible") {
        return { estado: respuesta.estado, condiciones: [] };
    }

    if (respuesta.estado === "indeterminado") {
        return { estado: "indeterminado", condiciones: [] };
    }

    const conjunto = normalizarConjunto(respuesta.valor);

    if (conjunto === null) {
        return { estado: "indeterminado", condiciones: [] };
    }

    return { estado: "ok", condiciones: conjunto };
}

function resolverInflexion(api, nombre) {
    const respuesta = consultarCAS(api, `InflectionPoint(${nombre})`);

    if (respuesta.estado === "error" || respuesta.estado === "no-disponible") {
        return { estado: respuesta.estado, puntos: [] };
    }

    if (respuesta.estado === "indeterminado") {
        return { estado: "indeterminado", puntos: [] };
    }

    const puntos = normalizarPuntos(respuesta.valor);

    if (puntos === null) {
        return { estado: "indeterminado", puntos: [] };
    }

    return { estado: "ok", puntos };
}

function estadoGlobal(arriba, abajo, inflexion) {
    const estados = [arriba.estado, abajo.estado, inflexion.estado];

    if (estados.includes("error")) {
        return "error";
    }

    if (estados.includes("no-disponible")) {
        return "no-disponible";
    }

    if (estados.includes("indeterminado")) {
        return "parcial";
    }

    if (arriba.condiciones.length === 0
        && abajo.condiciones.length === 0
        && inflexion.puntos.length === 0) {
        return "sin-curvatura";
    }

    return "ok";
}

/**
 * Analiza la curvatura de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado     → ok | parcial | sin-curvatura | no-disponible | error
 *   · arriba     → { estado, condiciones }   (cóncava hacia arriba)
 *   · abajo      → { estado, condiciones }   (cóncava hacia abajo)
 *   · inflexion  → { estado, puntos }
 *   · advertencias
 */
export function analizarCurvatura(api, modelo, { id = 1 } = {}) {
    const informe = {
        estado: "ok",
        arriba: { estado: "ok", condiciones: [] },
        abajo: { estado: "ok", condiciones: [] },
        inflexion: { estado: "ok", puntos: [] },
        advertencias: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });

        return informe;
    }

    const nombre = nombreDeFuncion(id);

    informe.arriba = resolverLado(api, nombre, ">");
    informe.abajo = resolverLado(api, nombre, "<");
    informe.inflexion = resolverInflexion(api, nombre);
    informe.estado = estadoGlobal(informe.arriba, informe.abajo, informe.inflexion);

    if (informe.arriba.estado !== "ok") {
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto la concavidad hacia arriba."
        });
    }

    if (informe.abajo.estado !== "ok") {
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto la concavidad hacia abajo."
        });
    }

    if (informe.inflexion.estado !== "ok") {
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto los puntos de inflexión."
        });
    }

    return informe;
}
