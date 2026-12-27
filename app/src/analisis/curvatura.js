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
 *
 * Funciones periódicas: con el periodo `T` las concavidades se recortan a la
 * vuelta `(0, T)` (el CAS las resuelve dentro de un periodo y escribe los
 * trozos que tocan los extremos como semirrectas), igual que la monotonía.
 * Los puntos de inflexión se dejan como los devuelve el CAS.
 */

import { VARIABLE } from "../matematicas/index.js";
import { consultarCAS } from "../geogebra/cas.js";
import { intersecarConElDominio, normalizarConjunto } from "./dominio.js";
import { normalizarPuntos } from "./puntos.js";
import { ordenarFamilia, recortarALaVuelta, valorDeSolucion } from "./conjuntos.js";
import { interpretarResultado } from "./limites.js";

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

/**
 * Indica si la segunda derivada es idénticamente nula (rectas y constantes):
 * en ese caso no hay concavidad ni puntos de inflexión y el CAS puede dejar
 * `Solve(0 > 0, x)` en `?`.
 */
function segundaDerivadaNula(api, nombre) {
    const respuesta = consultarCAS(api, `Simplify(${nombre}''(x))`);

    return respuesta.estado === "ok" && respuesta.valor.trim() === "0";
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

    return {
        estado: "ok",
        puntos: puntos.map(punto => (punto.crudo === undefined
            ? normalizarPuntoDeInflexion(api, punto)
            : punto))
    };
}

/** Devuelve el valor numérico de un texto del CAS, o null si es simbólico. */
function aNumero(texto) {
    const resultado = interpretarResultado(texto);

    return resultado.tipo === "numero" ? resultado.valor : null;
}

/**
 * Ordenada de una familia reducida por el CAS: `tan(k π)` → `0`. Si no se
 * reduce a un número, devuelve null: nunca se muestra una expresión a medio
 * simplificar.
 */
function ordenadaSimplificada(api, ordenada) {
    const respuesta = consultarCAS(api, `Simplify(${ordenada})`);

    if (respuesta.estado !== "ok" || aNumero(respuesta.valor) === null) {
        return null;
    }

    return respuesta.valor.trim();
}

/**
 * Punto de `InflectionPoint` listo para el informe.
 *
 * Con las dos coordenadas numéricas es un punto normal. Si alguna es
 * simbólica es una familia (`tan(x)` devuelve `(k π, tan(k π))`): la abscisa
 * se ordena con `ordenarFamilia` y la ordenada se simplifica con el CAS.
 */
function normalizarPuntoDeInflexion(api, punto) {
    if (aNumero(punto.x) !== null && aNumero(punto.y) !== null) {
        return { x: punto.x, y: punto.y };
    }

    return {
        familia: true,
        x: ordenarFamilia(punto.x),
        y: ordenadaSimplificada(api, punto.y)
    };
}

/**
 * Respaldo de los puntos de inflexión cuando `InflectionPoint` no devuelve
 * ninguno (funciones no polinómicas, como sen(x)).
 *
 * Se buscan las raíces de la segunda derivada: `Solve` resuelve la ecuación
 * con el parámetro entero (`{x = k_{1} π}`). Solo se aceptan las que llevan `k`:
 * un cero numérico de f'' puede no ser punto de inflexión (`x^4`), así que esos
 * se dejan para `InflectionPoint`. La ordenada queda sin calcular, como en las
 * familias de los extremos.
 */
function agregarPuntosFamiliares(api, nombre, informe) {
    const respuesta = consultarCAS(api, `Solve(${nombre}''(x) = 0, ${VARIABLE})`);

    if (respuesta.estado !== "ok") {
        return;
    }

    const conjunto = normalizarConjunto(respuesta.valor);

    if (conjunto === null) {
        return;
    }

    conjunto.forEach(condicion => {
        if (!/^x\s*=/.test(condicion)) {
            return;
        }

        const valorX = valorDeSolucion(condicion);

        // Un cero numérico de f'' puede no ser punto de inflexión (`x^4`) y una
        // tautología (`x = x`, de `0 = 0` en rectas y constantes) no lo es.
        if (valorX === "" || aNumero(valorX) !== null || /\bx\b/.test(valorX)) {
            return;
        }

        informe.inflexion.puntos.push({ familia: true, x: valorX, y: null });
    });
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
 *   · periodico  → true si las concavidades se han recortado a una vuelta
 *   · vuelta     → periodo de la vuelta (solo si es periódica)
 *   · advertencias
 */
export function analizarCurvatura(api, modelo, {
    id = 1,
    informePeriodo = null,
    informeDominio = null
} = {}) {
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

    // La derivada puede existir fuera del dominio (`ln(x)`): se recorta a él.
    if (informe.arriba.estado === "ok") {
        informe.arriba.condiciones = intersecarConElDominio(
            api,
            informe.arriba.condiciones,
            informeDominio
        );
    }

    if (informe.abajo.estado === "ok") {
        informe.abajo.condiciones = intersecarConElDominio(
            api,
            informe.abajo.condiciones,
            informeDominio
        );
    }

    // Rectas y constantes: con `f'' ≡ 0` el CAS puede dejar las inecuaciones en
    // `?` (`Solve(0 > 0, x)`); se reconoce con `Simplify(f_1''(x)) = 0`.
    const indeterminadas = [informe.arriba, informe.abajo, informe.inflexion]
        .filter(parte => parte.estado === "indeterminado");

    if (indeterminadas.length > 0 && segundaDerivadaNula(api, nombre)) {
        indeterminadas.forEach(parte => {
            parte.estado = "ok";
        });
    }

    // `InflectionPoint` no resuelve las funciones no polinómicas: si no devuelve
    // puntos, se buscan las raíces de f'' en familia.
    if (informe.inflexion.estado === "ok" && informe.inflexion.puntos.length === 0) {
        agregarPuntosFamiliares(api, nombre, informe);
    }

    informe.estado = estadoGlobal(informe.arriba, informe.abajo, informe.inflexion);

    const vuelta = informePeriodo?.estado === "ok" ? informePeriodo.periodo : null;

    if (vuelta !== null && informe.arriba.estado === "ok"
        && informe.abajo.estado === "ok") {
        const arriba = recortarALaVuelta(informe.arriba.condiciones, vuelta);
        const abajo = recortarALaVuelta(informe.abajo.condiciones, vuelta);

        if (arriba !== null && abajo !== null) {
            informe.periodico = true;
            informe.vuelta = vuelta;
            informe.arriba.condiciones = arriba;
            informe.abajo.condiciones = abajo;
        }
    }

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
