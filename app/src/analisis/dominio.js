/**
 * Dominio resuelto de una función, delegado en el CAS de GeoGebra.
 *
 * El motor matemático aporta las restricciones; este módulo decide qué
 * preguntar y en qué orden (README § 9) y el CAS calcula. Aquí no se resuelve
 * ninguna condición matemática.
 *
 * Funciones normales: una sola consulta con todas las inclusiones unidas por
 * ∧. Funciones a trozos: una consulta por tramo (intervalo declarado ∧ dominio
 * de su expresión) y la unión de los resultados. Las exclusiones de la tangente
 * se consultan aparte, con la ecuación, para obtener la solución general.
 */

import { VARIABLE } from "../matematicas/index.js";
import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { RADIANES } from "../geogebra/unidadAngular.js";
import { condicionesDeIntervalo, traducirRestriccion } from "./condiciones.js";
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

function informeVacio() {
    return {
        estado: "sin-restricciones",
        conjunto: null,
        condiciones: [],
        exclusiones: [],
        condicionesExcluidas: [],
        sinResolver: [],
        notas: [],
        advertencias: []
    };
}

/**
 * Comprueba con el CAS las condiciones que solo dependen de un parámetro
 * (`(a) ≥ 0`, `(a) ≠ 0`…). Como no dependen de x, o se cumplen siempre o no
 * se cumplen nunca: si el CAS responde «false», la función no está definida en
 * ningún punto y el dominio queda vacío. Devuelve true en ese caso.
 */
function evaluarCondicionesDeParametro(api, traducciones, informe) {
    let imposible = false;

    traducciones
        .filter(traduccion => traduccion.clase === "sin-variable")
        .forEach(traduccion => {
            traduccion.condiciones.forEach(condicion => {
                const respuesta = consultarCAS(api, condicion);
                const valor = respuesta.estado === "ok"
                    ? respuesta.valor.trim().toLowerCase()
                    : null;

                if (valor === "false") {
                    imposible = true;
                } else if (valor !== "true") {
                    informe.notas.push({
                        mensaje: `No se ha podido comprobar la condición sobre un parámetro: ${condicion}.`
                    });
                }
            });

            informe.notas.push({
                mensaje: `Condición sobre un parámetro, no sobre x: ${traduccion.condiciones.join(", ")}.`
            });
        });

    return imposible;
}

/**
 * Clasifica las restricciones de una expresión en inclusiones y exclusiones.
 */
function clasificar(restricciones, unidadAngular, informe, api) {
    const traducciones = (restricciones ?? []).map(restriccion =>
        traducirRestriccion(restriccion, { unidadAngular })
    );

    const imposibleParametro = evaluarCondicionesDeParametro(api, traducciones, informe);

    return {
        imposible: traducciones.some(traduccion => traduccion.clase === "imposible")
            || imposibleParametro,
        inclusiones: traducciones
            .filter(traduccion => traduccion.clase === "inclusion")
            .flatMap(traduccion => traduccion.condiciones),
        exclusiones: traducciones
            .filter(traduccion => traduccion.clase === "exclusion")
            .flatMap(traduccion => traduccion.condiciones)
    };
}

/**
 * Resuelve un grupo de inclusiones con una consulta al CAS.
 */
function resolverInclusiones(api, condiciones, informe) {
    const respuesta = consultarCAS(api, consultaInclusiones(condiciones));

    if (respuesta.estado === "error" || respuesta.estado === "no-disponible") {
        informe.advertencias.push({
            mensaje: respuesta.mensaje ?? "El CAS no ha resuelto el dominio."
        });

        return { estado: respuesta.estado, condiciones: null };
    }

    const conjunto = respuesta.estado === "ok"
        ? normalizarConjunto(respuesta.valor)
        : null;

    if (conjunto === null) {
        informe.sinResolver.push(...condiciones);

        return { estado: "indeterminado", condiciones: null };
    }

    return { estado: "ok", condiciones: conjunto };
}

/**
 * Resuelve las exclusiones (tangente) y las guarda como valores excluidos.
 *
 * Conserva además la condición de la que salen (`cos(x) = 0`): el recorrido de
 * una función periódica la necesita para localizar los polos dentro de una
 * vuelta.
 */
function resolverExclusiones(api, condiciones, informe) {
    condiciones.forEach(condicion => {
        const respuesta = consultarCAS(api, `Solve(${condicion}, ${VARIABLE})`);
        const conjunto = respuesta.estado === "ok"
            ? normalizarConjunto(respuesta.valor)
            : null;

        informe.condicionesExcluidas.push(condicion);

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
}

/**
 * Resuelve los grupos de inclusiones (uno por consulta) y las exclusiones,
 * y cierra el informe.
 */
function analizarGrupos(api, grupos, exclusiones, informe) {
    if (grupos.length === 0 && exclusiones.length === 0) {
        informe.estado = "sin-restricciones";
        informe.conjunto = "ℝ";

        return informe;
    }

    const cubreTodo = grupos.some(grupo => grupo.length === 0);

    if (cubreTodo && exclusiones.length === 0) {
        informe.estado = "sin-restricciones";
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
    let resueltos = 0;

    if (!cubreTodo) {
        for (const grupo of grupos) {
            const resultado = resolverInclusiones(api, grupo, informe);

            if (resultado.estado === "error" || resultado.estado === "no-disponible") {
                fallo = resultado.estado;
                break;
            }

            if (resultado.condiciones === null) {
                continue;
            }

            resueltos += 1;
            informe.condiciones.push(...resultado.condiciones);
        }
    }

    resolverExclusiones(api, exclusiones, informe);

    const unionVacia = grupos.length > 0
        && !cubreTodo
        && resueltos === grupos.length
        && informe.condiciones.length === 0;

    if (fallo !== null) {
        informe.estado = fallo;
    } else if (unionVacia) {
        informe.estado = "vacio";
        informe.conjunto = "∅";

        return informe;
    } else if (informe.sinResolver.length === 0) {
        informe.estado = "resuelto";
    } else if (informe.condiciones.length > 0
        || informe.exclusiones.length > 0
        || cubreTodo) {
        informe.estado = "parcial";
    } else {
        informe.estado = "indeterminado";
    }

    informe.conjunto = cubreTodo
        ? formatearConjunto([], informe.exclusiones)
        : formatearConjunto(informe.condiciones, informe.exclusiones);

    return informe;
}

function analizarNormal(api, modelo, unidadAngular) {
    const informe = informeVacio();
    const clasificacion = clasificar(
        modelo.dominio?.restricciones,
        unidadAngular,
        informe,
        api
    );

    if (clasificacion.imposible) {
        informe.estado = "vacio";
        informe.conjunto = "∅";

        return informe;
    }

    const grupos = clasificacion.inclusiones.length > 0
        ? [clasificacion.inclusiones]
        : [];

    return analizarGrupos(api, grupos, clasificacion.exclusiones, informe);
}

function analizarTramos(api, modelo, unidadAngular) {
    const informe = informeVacio();
    const grupos = [];
    const exclusiones = [];
    const tramos = Array.isArray(modelo.tramos) ? modelo.tramos : [];

    tramos.forEach(tramo => {
        const clasificacion = clasificar(
            tramo.expresion?.restricciones,
            unidadAngular,
            informe,
            api
        );

        if (clasificacion.imposible) {
            informe.notas.push({
                mensaje: "Un tramo no está definido en ningún punto y no aporta dominio."
            });

            return;
        }

        grupos.push([
            ...condicionesDeIntervalo(tramo.intervalo),
            ...clasificacion.inclusiones
        ]);

        exclusiones.push(...clasificacion.exclusiones);
    });

    if (grupos.length === 0) {
        informe.estado = "vacio";
        informe.conjunto = "∅";

        return informe;
    }

    return analizarGrupos(api, grupos, exclusiones, informe);
}

/**
 * Analiza el dominio de una función normal o a trozos.
 *
 * Devuelve un informe con:
 *
 *   · estado       → resuelto | parcial | indeterminado | vacio |
 *                    sin-restricciones | no-disponible | error
 *   · conjunto     → notación de intervalos (null si no se pudo formatear)
 *   · condiciones  → unión resuelta por el CAS
 *   · exclusiones  → valores excluidos, sin el «x =» inicial
 *   · condicionesExcluidas → condiciones que produjeron esas exclusiones
 *                    (`cos(x) = 0`), que usa el recorrido de las periódicas
 *   · sinResolver  → condiciones que el CAS no ha resuelto
 *   · notas        → condiciones sobre parámetros y avisos de tramos
 *   · advertencias → fallos concretos de las consultas
 */
export function analizarDominio(api, modelo, { unidadAngular = RADIANES } = {}) {
    if (!modelo) {
        const informe = informeVacio();

        informe.estado = "error";
        informe.advertencias.push({
            mensaje: "No hay ningún modelo que analizar."
        });

        return informe;
    }

    return modelo.tipo === "normal"
        ? analizarNormal(api, modelo, unidadAngular)
        : analizarTramos(api, modelo, unidadAngular);
}

/**
 * Recorta una lista de condiciones al **dominio** de la función.
 *
 * La derivada puede existir fuera del dominio de f (`ln(x)`: `f_1'(x) = 1 / x`
 * vale también para `x < 0`), así que la monotonía y la curvatura se
 * intersecan con el dominio ya resuelto. Cada condición se cruza con cada trozo
 * del dominio, porque el dominio es una **unión** (`1 / x`: `x < 0` ∪ `x > 0`)
 * y unirlos con ∧ daría el conjunto vacío.
 *
 * Devuelve las condiciones originales si el dominio no tiene restricciones, si
 * no hay nada que recortar o si alguna consulta no responde (todo o nada, para
 * no mezclar recortado con sin recortar).
 */
export function intersecarConElDominio(api, condiciones, informeDominio) {
    const dominio = Array.isArray(informeDominio?.condiciones)
        ? informeDominio.condiciones
        : [];

    if (condiciones.length === 0 || dominio.length === 0) {
        return condiciones;
    }

    const recortadas = [];

    for (const condicion of condiciones) {
        for (const trozo of dominio) {
            const respuesta = consultarCAS(
                api,
                `Solve((${condicion}) ∧ (${trozo}), ${VARIABLE})`
            );

            if (respuesta.estado !== "ok") {
                return condiciones;
            }

            const conjunto = normalizarConjunto(respuesta.valor);

            if (conjunto === null) {
                return condiciones;
            }

            recortadas.push(...conjunto);
        }
    }

    return [...new Set(recortadas)];
}
