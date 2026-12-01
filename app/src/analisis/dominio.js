/**
 * Dominio resuelto de una función, delegado en el CAS de GeoGebra.
 *
 * El motor matemático aporta las restricciones; este módulo decide qué
 * preguntar y en qué orden (README § 9) y el CAS calcula. Aquí no se resuelve
 * ninguna condición matemática.
 *
 * Se hace una sola consulta por función: todas las inclusiones se combinan con
 * ∧ y el CAS devuelve el conjunto resuelto (por ejemplo {0 ≤ x < 1, x > 1}).
 * Las exclusiones de la tangente se consultan aparte, con la ecuación, porque
 * así se obtiene la solución general (con k₁ entero).
 */

import { VARIABLE } from "../matematicas/index.js";
import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { RADIANES } from "../geogebra/unidadAngular.js";
import { traducirRestriccion } from "./condiciones.js";
import { formatearConjunto, valorDeSolucion } from "./conjuntos.js";

/**
 * Convierte el conjunto devuelto por el CAS en una lista de condiciones.
 *
 *   "{0 ≤ x < 1, x > 1}" → ["0 ≤ x < 1", "x > 1"]
 *   "{}"                 → []      (conjunto vacío)
 *   "" o "?"             → null    (sin resultado)
 *
 * Solo se quitan las llaves exteriores: k_{1} también usa llaves.
 */
export function normalizarConjunto(texto) {
    if (typeof texto !== "string") {
        return null;
    }

    const limpio = texto.trim();

    if (limpio === "" || limpio === "?") {
        return null;
    }

    const interior = limpio.startsWith("{") && limpio.endsWith("}")
        ? limpio.slice(1, -1).trim()
        : limpio;

    if (interior === "") {
        return [];
    }

    const partes = [];
    let profundidad = 0;
    let actual = "";

    for (const caracter of interior) {
        if ("{([".includes(caracter)) {
            profundidad += 1;
        }

        if ("})]".includes(caracter)) {
            profundidad -= 1;
        }

        if (caracter === "," && profundidad === 0) {
            partes.push(actual.trim());
            actual = "";
            continue;
        }

        actual += caracter;
    }

    partes.push(actual.trim());

    return partes.filter(parte => parte !== "");
}

function consultaInclusiones(condiciones) {
    const unidas = condiciones.map(condicion => `(${condicion})`).join(" ∧ ");

    return `Solve(${unidas}, ${VARIABLE})`;
}

/**
 * Analiza el dominio de una función normal.
 *
 * Devuelve un informe con:
 *
 *   · estado       → resuelto | parcial | indeterminado | vacio |
 *                    sin-restricciones | pendiente | no-disponible | error
 *   · condiciones  → unión resuelta por el CAS
 *   · exclusiones  → valores excluidos, sin el «x =» inicial
 *   · conjunto     → notación de intervalos (null si no se pudo formatear)
 *   · sinResolver  → condiciones que el CAS no ha resuelto
 *   · notas        → condiciones sobre parámetros y avisos de alcance
 *   · advertencias → fallos concretos de las consultas
 */
export function analizarDominio(api, modelo, { unidadAngular = RADIANES } = {}) {
    const informe = {
        estado: "sin-restricciones",
        conjunto: null,
        condiciones: [],
        exclusiones: [],
        sinResolver: [],
        notas: [],
        advertencias: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });
        return informe;
    }

    if (modelo.tipo !== "normal") {
        informe.estado = "pendiente";
        informe.notas.push({
            mensaje: "El dominio de una función a trozos se calculará con las fronteras de los tramos."
        });

        return informe;
    }

    const restricciones = modelo.dominio?.restricciones ?? [];
    const traducciones = restricciones.map(restriccion =>
        traducirRestriccion(restriccion, { unidadAngular })
    );

    if (traducciones.some(traduccion => traduccion.clase === "imposible")) {
        informe.estado = "vacio";
        informe.conjunto = "∅";
        return informe;
    }

    traducciones
        .filter(traduccion => traduccion.clase === "sin-variable")
        .forEach(traduccion => {
            informe.notas.push({
                mensaje: `Condición sobre un parámetro, no sobre x: ${traduccion.condiciones[0]}.`
            });
        });

    const inclusiones = traducciones
        .filter(traduccion => traduccion.clase === "inclusion")
        .flatMap(traduccion => traduccion.condiciones);

    const exclusiones = traducciones
        .filter(traduccion => traduccion.clase === "exclusion")
        .flatMap(traduccion => traduccion.condiciones);

    if (inclusiones.length === 0 && exclusiones.length === 0) {
        informe.conjunto = "ℝ";
        return informe;
    }

    if (!tieneCAS(api)) {
        informe.estado = "no-disponible";
        informe.advertencias.push({
            mensaje: "El CAS de GeoGebra no está disponible."
        });

        return informe;
    }

    let fallo = null;
    let conjuntoVacio = false;

    if (inclusiones.length > 0) {
        const respuesta = consultarCAS(api, consultaInclusiones(inclusiones));
        const conjunto = respuesta.estado === "ok"
            ? normalizarConjunto(respuesta.valor)
            : null;

        if (conjunto === null) {
            informe.sinResolver.push(...inclusiones);

            if (respuesta.estado === "error" || respuesta.estado === "no-disponible") {
                fallo = respuesta.estado;
                informe.advertencias.push({
                    mensaje: respuesta.mensaje ?? "El CAS no ha resuelto el dominio."
                });
            }
        } else {
            conjuntoVacio = conjunto.length === 0;
            informe.condiciones = conjunto;
        }
    }

    exclusiones.forEach(condicion => {
        const respuesta = consultarCAS(api, `Solve(${condicion}, ${VARIABLE})`);
        const conjunto = respuesta.estado === "ok"
            ? normalizarConjunto(respuesta.valor)
            : null;

        if (conjunto === null) {
            informe.sinResolver.push(condicion);
            informe.advertencias.push({
                mensaje: `El CAS no ha resuelto «${condicion}».`
            });

            return;
        }

        conjunto.forEach(solucion => {
            informe.exclusiones.push(valorDeSolucion(solucion));
        });
    });

    if (fallo !== null) {
        informe.estado = fallo;
    } else if (conjuntoVacio) {
        informe.estado = "vacio";
    } else if (informe.sinResolver.length === 0) {
        informe.estado = "resuelto";
    } else {
        const hayResultados = informe.condiciones.length > 0
            || informe.exclusiones.length > 0;

        informe.estado = hayResultados ? "parcial" : "indeterminado";
    }

    informe.conjunto = formatearConjunto(informe.condiciones, informe.exclusiones);

    return informe;
}
