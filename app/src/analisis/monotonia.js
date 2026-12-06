/**
 * Monotonía de f_1: intervalos de crecimiento y decrecimiento.
 *
 * El cálculo se delega en el CAS de GeoGebra. Este módulo decide qué preguntar
 * y cómo leer la respuesta; no calcula derivadas ni resuelve nada por su cuenta:
 *
 *   · crecimiento → `Solve(f_1'(x) > 0, x)`;
 *   · decrecimiento → `Solve(f_1'(x) < 0, x)`.
 *
 * La respuesta tiene el mismo formato que el dominio (`{x < -1, x > 1}`), así
 * que se normaliza con `normalizarConjunto`. Si el CAS no responde, ese lado
 * queda como «sin datos»; nunca se inventa un intervalo.
 */

import { VARIABLE } from "../matematicas/index.js";
import { consultarCAS } from "../geogebra/cas.js";
import { normalizarConjunto } from "./dominio.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

function resolverLado(api, nombre, operador) {
    const respuesta = consultarCAS(
        api,
        `Solve(${nombre}'(x) ${operador} 0, ${VARIABLE})`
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

function estadoGlobal(creciente, decreciente) {
    const estados = [creciente.estado, decreciente.estado];

    if (estados.includes("error")) {
        return "error";
    }

    if (estados.includes("no-disponible")) {
        return "no-disponible";
    }

    if (estados.includes("indeterminado")) {
        return "parcial";
    }

    if (creciente.condiciones.length === 0 && decreciente.condiciones.length === 0) {
        return "sin-monotonia";
    }

    return "ok";
}

/**
 * Analiza la monotonía de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado       → ok | parcial | sin-monotonia | no-disponible | error
 *   · creciente    → { estado, condiciones }  (condiciones del CAS)
 *   · decreciente  → { estado, condiciones }
 *   · advertencias → fallos concretos de las consultas
 */
export function analizarMonotonia(api, modelo, { id = 1 } = {}) {
    const informe = {
        estado: "ok",
        creciente: { estado: "ok", condiciones: [] },
        decreciente: { estado: "ok", condiciones: [] },
        advertencias: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });

        return informe;
    }

    const nombre = nombreDeFuncion(id);

    informe.creciente = resolverLado(api, nombre, ">");
    informe.decreciente = resolverLado(api, nombre, "<");
    informe.estado = estadoGlobal(informe.creciente, informe.decreciente);

    if (informe.creciente.estado !== "ok") {
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto el crecimiento."
        });
    }

    if (informe.decreciente.estado !== "ok") {
        informe.advertencias.push({
            mensaje: "El CAS no ha resuelto el decrecimiento."
        });
    }

    return informe;
}
