/**
 * Asíntotas verticales, horizontales y oblicuas de f_1.
 *
 * El cálculo se delega en el CAS de GeoGebra. Este módulo decide qué
 * preguntar y cómo clasificar la respuesta:
 *
 *   · verticales  → `Asymptote(<expresión>)` para las funciones normales y
 *                   las exclusiones exactas del dominio para `tan(x)`;
 *   · horizontales → `Limit(f_1, ±∞)`;
 *   · oblicuas     → `Limit(f_1 / x, ±∞)` y `Limit(f_1 - m·x, ±∞)`.
 *
 * Comportamientos comprobados en el applet (README § 6.3):
 *
 *   · `Asymptote(1 / x)` → `{y = 0, x = 0}`;
 *   · `Asymptote(x)` → `{y = x}`: una recta es su propia «asíntota», así que
 *     se descarta con `Simplify(f_1 - recta) = 0`;
 *   · `Asymptote(atan(x))` devuelve `y = 1.57`, redondeado, y `Asymptote(2)`
 *     no es válido; por eso las horizontales se calculan con `Limit`, que es
 *     exacto (`1 / 2 π`);
 *   · `Asymptote(tan(x))` → `{}`: las verticales de la tangente se toman de
 *     las exclusiones que ya resuelve el análisis del dominio.
 */

import { consultarCAS } from "../geogebra/cas.js";
import { textoGeoGebra } from "../geogebra/textoGeoGebra.js";
import { RADIANES } from "../geogebra/unidadAngular.js";
import { normalizarConjunto } from "./dominio.js";
import {
    TOLERANCIA,
    interpretarResultado,
    normalizarTexto
} from "./limites.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

function esCero(resultado) {
    return resultado.tipo === "numero"
        && Math.abs(resultado.valor) <= TOLERANCIA;
}

function esFinito(resultado) {
    return resultado.tipo === "numero" || resultado.tipo === "simbolico";
}

function mismoTexto(a, b) {
    return normalizarTexto(a) === normalizarTexto(b);
}

function advertir(informe, mensaje) {
    informe.advertencias.push({ mensaje });
}

/**
 * Indica si un lado del infinito pertenece al dominio.
 *
 * El informe del dominio ya trae el conjunto resuelto en notación de
 * intervalos. No se resuelve nada aquí: solo se lee si el conjunto llega a
 * −∞ o +∞. Si no hay conjunto (dominio indeterminado), se deja pasar la
 * consulta para no ocultar un posible resultado.
 */
export function ladoEnDominio(informeDominio, lado) {
    const conjunto = informeDominio?.conjunto;

    if (typeof conjunto !== "string" || conjunto.trim() === "") {
        return true;
    }

    const texto = conjunto.replace(/\s+/g, "");

    if (texto.includes("ℝ")) {
        return true;
    }

    if (lado === "-∞") {
        return texto.includes("-∞") || texto.includes("−∞");
    }

    if (lado === "∞") {
        return /(^|[^−-])∞/.test(texto);
    }

    return true;
}

/**
 * Asíntotas verticales que devuelve `Asymptote` para una función normal.
 *
 * La respuesta es un conjunto de ecuaciones: `{y = 0, x = 0}`. Solo interesan
 * las que tienen la forma `x = ...`; las demás se ignoran porque las
 * horizontales y oblicuas se calculan con límites exactos.
 */
function verticalesDeAsymptote(api, modelo, unidadAngular, informe) {
    if (modelo.tipo !== "normal") {
        return [];
    }

    const expresion = textoGeoGebra(modelo.expresion.ast, { unidadAngular });
    const respuesta = consultarCAS(api, `Asymptote(${expresion})`);

    if (respuesta.estado === "no-disponible" || respuesta.estado === "error") {
        advertir(informe, "No se han podido calcular las asíntotas verticales.");
        return [];
    }

    if (respuesta.estado === "indeterminado") {
        advertir(informe, "El CAS no ha calculado las asíntotas verticales.");
        return [];
    }

    const partes = normalizarConjunto(respuesta.valor);

    if (partes === null) {
        advertir(informe, "No se ha entendido la respuesta de Asymptote.");
        return [];
    }

    return partes
        .map(parte => {
            const coincidencia = /^x\s*=\s*(.+)$/.exec(parte.trim());

            return coincidencia ? coincidencia[1].trim() : null;
        })
        .filter(valor => valor !== null);
}

function verticalesDeExclusiones(informeDominio) {
    return Array.isArray(informeDominio?.exclusiones)
        ? informeDominio.exclusiones
        : [];
}

function agregarVerticales(informe, valores) {
    valores.forEach(valor => {
        const texto = String(valor).trim();

        if (texto === "") {
            return;
        }

        const repetida = informe.verticales.some(
            vertical => mismoTexto(vertical.valor, texto)
        );

        if (!repetida) {
            informe.verticales.push({ valor: texto });
        }
    });
}

/**
 * Comprueba si la función coincide con la recta, no solo si se le aproxima.
 *
 * `Simplify(f_1 - recta) = 0` descarta que una función lineal o constante se
 * anuncie a sí misma como asíntota. Si el CAS no puede simplificar, no se
 * descarta: la recta sigue siendo el resultado de los límites.
 */
function esPropiaRecta(api, nombre, expresionRecta) {
    const respuesta = consultarCAS(
        api,
        `Simplify(${nombre} - (${expresionRecta}))`
    );

    if (respuesta.estado !== "ok") {
        return false;
    }

    return esCero(interpretarResultado(respuesta.valor));
}

/**
 * Busca una asíntota oblicua en un lado del infinito.
 *
 * Solo se llama cuando el límite de f_1 es infinito. La pendiente es el
 * límite de f_1 / x; si es finita y no nula, la ordenada es el límite de
 * f_1 - m·x.
 */
function buscarOblicua(api, nombre, lado, informe) {
    const respuestaPendiente = consultarCAS(
        api,
        `Limit(${nombre} / x, ${lado})`
    );

    if (respuestaPendiente.estado === "error"
        || respuestaPendiente.estado === "no-disponible") {
        advertir(informe, `No se ha podido calcular la pendiente en ${lado}.`);
        return null;
    }

    if (respuestaPendiente.estado === "indeterminado") {
        return null;
    }

    const pendiente = interpretarResultado(respuestaPendiente.valor);

    if (pendiente.tipo === "indeterminado") {
        return null;
    }

    if (!esFinito(pendiente) || esCero(pendiente)) {
        return null;
    }

    const respuestaOrdenada = consultarCAS(
        api,
        `Limit(${nombre} - (${respuestaPendiente.valor}) * x, ${lado})`
    );

    if (respuestaOrdenada.estado === "error"
        || respuestaOrdenada.estado === "no-disponible") {
        advertir(informe, `No se ha podido calcular la ordenada en ${lado}.`);
        return null;
    }

    if (respuestaOrdenada.estado === "indeterminado") {
        return null;
    }

    const ordenada = interpretarResultado(respuestaOrdenada.valor);

    if (ordenada.tipo === "indeterminado") {
        return null;
    }

    if (!esFinito(ordenada)) {
        return null;
    }

    const recta = `(${respuestaPendiente.valor}) * x + (${respuestaOrdenada.valor})`;

    if (esPropiaRecta(api, nombre, recta)) {
        return null;
    }

    return {
        pendiente: respuestaPendiente.valor,
        ordenada: respuestaOrdenada.valor
    };
}
function fusionarHorizontales(horizontales) {
    if (horizontales.length !== 2) {
        return horizontales;
    }

    const [primera, segunda] = horizontales;

    if (!mismoTexto(primera.valor, segunda.valor)) {
        return horizontales;
    }

    return [{ valor: primera.valor, lado: "ambos" }];
}

function fusionarOblicuas(oblicuas) {
    if (oblicuas.length !== 2) {
        return oblicuas;
    }

    const [primera, segunda] = oblicuas;

    if (!mismoTexto(primera.pendiente, segunda.pendiente)
        || !mismoTexto(primera.ordenada, segunda.ordenada)) {
        return oblicuas;
    }

    return [{
        pendiente: primera.pendiente,
        ordenada: primera.ordenada,
        lado: "ambos"
    }];
}

/**
 * Analiza las asíntotas de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado       → ok | parcial | sin-asintotas | error
 *   · verticales   → [{ valor }]
 *   · horizontales → [{ valor, lado: "∞" | "-∞" | "ambos" }]
 *   · oblicuas     → [{ pendiente, ordenada, lado }]
 *   · advertencias → fallos reales del CAS
 *
 * Nunca se inventa una asíntota: una respuesta indeterminada se descarta (no
 * hay asíntota) y solo los errores reales del CAS generan una advertencia.
 */
export function analizarAsintotas(api, modelo, {
    unidadAngular = RADIANES,
    id = 1,
    informeDominio = null
} = {}) {
    const informe = {
        estado: "ok",
        verticales: [],
        horizontales: [],
        oblicuas: [],
        advertencias: []
    };

    if (!modelo) {
        informe.estado = "error";
        advertir(informe, "No hay ningún modelo que analizar.");
        return informe;
    }

    const nombre = nombreDeFuncion(id);

    agregarVerticales(
        informe,
        verticalesDeAsymptote(api, modelo, unidadAngular, informe)
    );
    agregarVerticales(informe, verticalesDeExclusiones(informeDominio));

    ["∞", "-∞"].forEach(lado => {
        if (!ladoEnDominio(informeDominio, lado)) {
            return;
        }

        const respuesta = consultarCAS(api, `Limit(${nombre}, ${lado})`);

        if (respuesta.estado === "no-disponible"
            || respuesta.estado === "error") {
            advertir(informe, `No se ha podido calcular el límite en ${lado}.`);
            return;
        }

        // "?" no es un fallo del análisis: significa que no hay límite
        // (ni, por tanto, asíntota horizontal u oblicua) en ese lado.
        if (respuesta.estado === "indeterminado") {
            return;
        }

        const limite = interpretarResultado(respuesta.valor);

        if (limite.tipo === "indeterminado") {
            return;
        }

        if (limite.tipo === "infinito") {
            const oblicua = buscarOblicua(api, nombre, lado, informe);

            if (oblicua !== null) {
                informe.oblicuas.push({ ...oblicua, lado });
            }

            return;
        }

        if (!esFinito(limite)) {
            return;
        }

        if (esPropiaRecta(api, nombre, limite.texto)) {
            return;
        }

        informe.horizontales.push({ valor: limite.texto, lado });
    });

    informe.horizontales = fusionarHorizontales(informe.horizontales);
    informe.oblicuas = fusionarOblicuas(informe.oblicuas);

    if (informe.advertencias.length > 0) {
        informe.estado = "parcial";
    } else if (informe.verticales.length === 0
        && informe.horizontales.length === 0
        && informe.oblicuas.length === 0) {
        informe.estado = "sin-asintotas";
    }

    return informe;
}

