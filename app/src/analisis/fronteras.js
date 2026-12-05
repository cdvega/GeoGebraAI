/**
 * Límites laterales y discontinuidades en las fronteras interiores de los
 * tramos de una función a trozos.
 *
 * El cálculo se delega en el CAS de GeoGebra: aquí solo se decide qué
 * preguntar (los límites de las expresiones de cada lado y el valor de la
 * función en la frontera) y cómo clasificar la respuesta. Nunca se inventa un
 * valor: si el CAS no responde, la frontera queda indeterminada.
 */

import { consultarCAS } from "../geogebra/cas.js";
import { textoGeoGebra } from "../geogebra/textoGeoGebra.js";
import { RADIANES } from "../geogebra/unidadAngular.js";
import { TOLERANCIA, interpretarResultado, mismoResultado } from "./limites.js";

/**
 * Fronteras interiores compartidas por dos tramos consecutivos.
 */
export function fronterasDe(modelo) {
    if (!modelo || modelo.tipo !== "trozos") {
        return [];
    }

    const tramos = Array.isArray(modelo.tramos) ? modelo.tramos : [];
    const fronteras = [];

    for (let indice = 0; indice < tramos.length - 1; indice += 1) {
        const izquierdo = tramos[indice].intervalo.superior;
        const derecho = tramos[indice + 1].intervalo.inferior;

        if (!izquierdo || !derecho || izquierdo.infinito || derecho.infinito) {
            continue;
        }

        if (Math.abs(izquierdo.valor - derecho.valor) > TOLERANCIA) {
            continue;
        }

        fronteras.push({
            valor: izquierdo.valor,
            texto: izquierdo.texto || derecho.texto || String(izquierdo.valor),
            ast: izquierdo.ast ?? derecho.ast ?? null,
            izquierdo: tramos[indice],
            derecho: tramos[indice + 1],
            incluidoIzquierdo: Boolean(izquierdo.incluido),
            incluidoDerecho: Boolean(derecho.incluido)
        });
    }

    return fronteras;
}

function clasificar(abajo, arriba, valor, estadoValor) {
    if (abajo.tipo === "infinito" || arriba.tipo === "infinito") {
        return "infinita";
    }

    if (abajo.tipo === "indeterminado" || arriba.tipo === "indeterminado") {
        return "indeterminada";
    }

    if (!mismoResultado(abajo, arriba)) {
        return "salto";
    }

    if (estadoValor === "error" || estadoValor === "no-disponible") {
        return "indeterminada";
    }

    if (estadoValor !== "ok") {
        // El CAS no puede dar f(x0): el punto no está definido, pero los dos
        // límites coinciden, así que la discontinuidad es evitable.
        return "evitable";
    }

    const enPunto = interpretarResultado(valor);

    if (enPunto.tipo === "indeterminado") {
        return "evitable";
    }

    return mismoResultado(abajo, enPunto) ? "continua" : "evitable";
}

function nombreDeFuncion(id) {
    return `f_${id}`;
}

/**
 * Analiza las fronteras interiores de un modelo a trozos.
 *
 * Devuelve un informe con una entrada por frontera y su clasificación:
 *
 *   · salto       → los dos límites laterales son distintos;
 *   · evitable    → los dos límites coinciden, pero f(x0) no existe o no coincide;
 *   · infinita    → algún límite lateral es ±∞ (asíntota vertical);
 *   · indeterminada → el CAS no ha podido calcular o clasificar la frontera;
 *   · continua    → los dos límites y f(x0) coinciden (no se muestra en el panel).
 */
export function analizarFronteras(api, modelo, {
    unidadAngular = RADIANES,
    id = 1
} = {}) {
    const fronteras = fronterasDe(modelo);
    const informe = {
        estado: fronteras.length === 0 ? "sin-fronteras" : "ok",
        fronteras: [],
        advertencias: []
    };

    fronteras.forEach(frontera => {
        const xTexto = frontera.ast
            ? textoGeoGebra(frontera.ast, { unidadAngular })
            : String(frontera.texto).replace("−", "-");
        const izquierda = textoGeoGebra(
            frontera.izquierdo.expresion.ast,
            { unidadAngular }
        );
        const derecha = textoGeoGebra(
            frontera.derecho.expresion.ast,
            { unidadAngular }
        );

        const comandoAbajo = `LimitBelow(${izquierda}, ${xTexto})`;
        const comandoArriba = `LimitAbove(${derecha}, ${xTexto})`;
        const abajo = consultarCAS(api, comandoAbajo);
        const arriba = consultarCAS(api, comandoArriba);

        const resultado = {
            x: xTexto,
            texto: frontera.texto,
            abajo: abajo.estado === "ok" ? abajo.valor : null,
            arriba: arriba.estado === "ok" ? arriba.valor : null,
            valor: null,
            clasificacion: "indeterminada",
            diferencia: null
        };

        if (abajo.estado !== "ok" || arriba.estado !== "ok") {
            informe.advertencias.push({
                mensaje: `No se han podido calcular los límites laterales en x = ${frontera.texto}.`
            });
            informe.fronteras.push(resultado);
            return;
        }

        const respuestaValor = consultarCAS(
            api,
            `${nombreDeFuncion(id)}(${xTexto})`
        );

        resultado.valor = respuestaValor.estado === "ok"
            ? respuestaValor.valor
            : null;

        const limiteAbajo = interpretarResultado(abajo.valor);
        const limiteArriba = interpretarResultado(arriba.valor);

        resultado.clasificacion = clasificar(
            limiteAbajo,
            limiteArriba,
            resultado.valor,
            respuestaValor.estado
        );

        if (limiteAbajo.tipo === "numero" && limiteArriba.tipo === "numero") {
            resultado.diferencia = Math.abs(
                limiteArriba.valor - limiteAbajo.valor
            );
        }

        if (resultado.clasificacion === "indeterminada") {
            informe.advertencias.push({
                mensaje: `Los límites laterales en x = ${frontera.texto} no se han podido clasificar.`
            });
        }

        informe.fronteras.push(resultado);
    });

    if (informe.fronteras.some(frontera => frontera.clasificacion === "indeterminada")) {
        informe.estado = "parcial";
    }

    return informe;
}
