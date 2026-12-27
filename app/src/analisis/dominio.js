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
import {
    condicionDeIntervalo,
    estructurarConjunto,
    formatearConjunto,
    interpretarCondicion,
    normalizarConjunto,
    recortarALaVuelta,
    valorDeSolucion
} from "./conjuntos.js";
import { numeroDeTexto } from "./limites.js";
import { condicionesDeLaVuelta } from "./vuelta.js";

// `normalizarConjunto` vive en `conjuntos.js`; se reexporta para no romper a
// quien la importaba de aquí.
export { normalizarConjunto };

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
    const inclusiones = traducciones.filter(traduccion => traduccion.clase === "inclusion");

    return {
        imposible: traducciones.some(traduccion => traduccion.clase === "imposible")
            || imposibleParametro,
        inclusiones: inclusiones.flatMap(traduccion => traduccion.condiciones),
        exclusiones: traducciones
            .filter(traduccion => traduccion.clase === "exclusion")
            .flatMap(traduccion => traduccion.condiciones),
        // Todas las inclusiones vienen de inecuaciones trigonométricas, que el
        // CAS resuelve dentro de un solo periodo: el dominio es una vuelta.
        periodica: inclusiones.length > 0
            && inclusiones.every(traduccion => traduccion.periodica === true)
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

/**
 * ¿Pertenece el punto al dominio? Cumple **todas** las inclusiones originales
 * (`Solve((<cond1>) ∧ (<cond2>) … ∧ (x = punto), x)` no vacío) y no lo anula
 * ninguna exclusión (`Solve((<exclusión>) ∧ (x = punto), x)` vacío).
 *
 * Devuelve true o false y null si el CAS no responde a alguna consulta.
 */
function puntoEnElDominio(api, inclusiones, exclusiones, punto) {
    const conjuncion = inclusiones.map(condicion => `(${condicion})`).join(" ∧ ");
    const dentro = consultarCAS(api, `Solve(${conjuncion} ∧ (x = ${punto}), x)`);
    const conjuntoDentro = dentro.estado === "ok"
        ? normalizarConjunto(dentro.valor)
        : null;

    if (conjuntoDentro === null) {
        return null;
    }

    if (conjuntoDentro.length === 0) {
        return false;
    }

    for (const exclusion of exclusiones) {
        const fuera = consultarCAS(api, `Solve((${exclusion}) ∧ (x = ${punto}), x)`);
        const conjuntoFuera = fuera.estado === "ok"
            ? normalizarConjunto(fuera.valor)
            : null;

        if (conjuntoFuera === null) {
            return null;
        }

        if (conjuntoFuera.length > 0) {
            return false;
        }
    }

    return true;
}

/**
 * Ajusta la inclusión de las cotas de las piezas de la vuelta preguntando al
 * CAS si cada cota pertenece al dominio (`puntoEnElDominio`).
 *
 * El CAS escribe las inecuaciones acotadas a un periodo con desigualdades
 * estrictas (`sin(x) ≥ 0` → `{x < π}`), así que sus cotas no dicen si el punto
 * entra: `sqrt(sen(x))` está definida en 0 y en π, y `ln(sen(x))` no está en
 * ninguno de los dos. La consulta con las condiciones originales lo decide;
 * si el CAS no responde, la cota se queda como está.
 */
function ajustarCotas(api, piezas, inclusiones, exclusiones) {
    const membresia = new Map();

    const enElDominio = valor => {
        if (!membresia.has(valor)) {
            membresia.set(
                valor,
                puntoEnElDominio(api, inclusiones, exclusiones, valor)
            );
        }

        return membresia.get(valor);
    };

    const ajustar = cota => {
        if (cota === null) {
            return null;
        }

        const dentro = enElDominio(cota.valor);

        return dentro === null ? cota : { ...cota, incluido: dentro };
    };

    return piezas.map(pieza => {
        const intervalo = interpretarCondicion(pieza);

        if (intervalo === null
            || intervalo.punto
            || (intervalo.inferior === null && intervalo.superior === null)) {
            return pieza;
        }

        return condicionDeIntervalo(
            ajustar(intervalo.inferior),
            ajustar(intervalo.superior)
        );
    });
}

/**
 * Anota la vuelta del dominio de una función periódica cuyas inclusiones son
 * inecuaciones trigonométricas: el CAS las resuelve **dentro de un solo
 * periodo**, así que las condiciones son las de la vuelta `[0, T]`.
 *
 * Con el periodo verificado se trocean con `condicionesDeLaVuelta` (que corta
 * en los polos en familia), se ajustan las cotas con las condiciones originales
 * (`ajustarCotas`) y se guarda `informe.vuelta` para que el panel la presente
 * como tal. Si no hay periodo, o el dominio es toda la recta, o el troceo
 * falla, no se anota nada: el dominio se presenta como llega y nunca se
 * inventa una vuelta.
 */
function anotarVuelta(api, informe, informePeriodo, inclusiones) {
    const periodo = informePeriodo?.estado === "ok" ? informePeriodo.periodo : null;

    if (periodo === null || informe.condiciones.length === 0) {
        return;
    }

    // Toda la recta (una inecuación tautológica, como `asin(sen(x))`) no
    // necesita vuelta: ℝ es ℝ.
    const estructura = estructurarConjunto(informe.condiciones, informe.exclusiones);

    if (estructura !== null
        && estructura.tipo === "recta"
        && estructura.exclusiones.length === 0) {
        return;
    }

    // Las semirrectas del CAS (`x < π` en un periodo) son los trozos que tocan
    // el borde de la vuelta: se recortan con 0 y T en abierto
    // (`recortarALaVuelta`), como la monotonía y la curvatura. La inclusión de
    // cada cota la decide después `ajustarCotas`.
    const recortadas = recortarALaVuelta(informe.condiciones, periodo);

    if (recortadas === null) {
        return;
    }

    const auxiliar = { advertencias: [], sinResolver: [] };
    const piezas = condicionesDeLaVuelta(
        api,
        { ...informe, condiciones: recortadas },
        periodo,
        auxiliar
    );

    if (piezas === null || piezas.length === 0) {
        return;
    }

    const condiciones = ajustarCotas(
        api,
        piezas,
        inclusiones,
        informe.condicionesExcluidas ?? []
    );
    const deVuelta = estructurarConjunto(condiciones);

    if (deVuelta === null) {
        return;
    }

    informe.vuelta = { periodo, condiciones, estructura: deVuelta };
}

function analizarNormal(api, modelo, unidadAngular, informePeriodo) {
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
    const resultado = analizarGrupos(api, grupos, clasificacion.exclusiones, informe);

    if (clasificacion.periodica) {
        resultado.periodica = true;
        anotarVuelta(api, resultado, informePeriodo, clasificacion.inclusiones);
    }

    return resultado;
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
 *   · periodica    → true si todas las inclusiones son inecuaciones
 *                    trigonométricas (el CAS las resuelve dentro de un periodo)
 *   · vuelta       → { periodo, condiciones, estructura } de la vuelta `(0, T)`
 *                    cuando el dominio es periódico y hay periodo verificado
 *   · sinResolver  → condiciones que el CAS no ha resuelto
 *   · notas        → condiciones sobre parámetros y avisos de tramos
 *   · advertencias → fallos concretos de las consultas
 *
 * El periodo (`informePeriodo`) solo se usa para anotar la vuelta del dominio
 * periódico; no cambia las condiciones, que siguen siendo las del CAS.
 */
export function analizarDominio(api, modelo, {
    unidadAngular = RADIANES,
    informePeriodo = null
} = {}) {
    if (!modelo) {
        const informe = informeVacio();

        informe.estado = "error";
        informe.advertencias.push({
            mensaje: "No hay ningún modelo que analizar."
        });

        return informe;
    }

    return modelo.tipo === "normal"
        ? analizarNormal(api, modelo, unidadAngular, informePeriodo)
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
 * Si alguna consulta no responde se conservan las condiciones sin cruzar (todo
 * o nada, para no mezclar recortado con sin recortar), pero las exclusiones
 * explícitas del dominio (`ℝ - {1}`) se descuentan siempre.
 */
export function intersecarConElDominio(api, condiciones, informeDominio) {
    if (!Array.isArray(condiciones) || condiciones.length === 0) {
        return condiciones;
    }

    const dominio = Array.isArray(informeDominio?.condiciones)
        ? informeDominio.condiciones
        : [];
    const exclusiones = Array.isArray(informeDominio?.exclusiones)
        ? informeDominio.exclusiones
        : [];

    if (dominio.length === 0) {
        return descontarExclusiones(condiciones, exclusiones);
    }

    const recortadas = [];

    for (const condicion of condiciones) {
        // Tautología (`x = x`, como `Solve(2 > 0, x)`): su cruce con el dominio
        // es el dominio mismo, sin una consulta que el CAS puede no resolver
        // (`x^3/x`: `(x = x) ∧ (x < 0)`).
        if (esTodaLaRecta(condicion)) {
            recortadas.push(...dominio);
            continue;
        }

        for (const trozo of dominio) {
            const respuesta = consultarCAS(
                api,
                `Solve((${condicion}) ∧ (${trozo}), ${VARIABLE})`
            );

            if (respuesta.estado !== "ok") {
                return descontarExclusiones(condiciones, exclusiones);
            }

            const conjunto = normalizarConjunto(respuesta.valor);

            if (conjunto === null) {
                return descontarExclusiones(condiciones, exclusiones);
            }

            recortadas.push(...conjunto);
        }
    }

    return descontarExclusiones([...new Set(recortadas)], exclusiones);
}

/** Indica si una condición es toda la recta (`x`, `x = x`, tautología del CAS). */
function esTodaLaRecta(condicion) {
    const intervalo = interpretarCondicion(condicion);

    return intervalo !== null
        && (intervalo.punto === null || intervalo.punto === undefined)
        && intervalo.inferior === null
        && intervalo.superior === null;
}

const EPSILON_COTAS = 1e-9;

/** Cota de un intervalo como número (null si es infinita o simbólica). */
function cotaNumerica(cota) {
    if (cota === null || cota === undefined) {
        return null;
    }

    return numeroDeTexto(cota.valor);
}

/**
 * Parte un intervalo por un punto excluido `{ texto, valor }`.
 *
 *   [a, b] con a < p < b → [a, p) y (p, b]
 *   [a, +∞) con p = a    → (a, +∞)
 *   (-∞, +∞)             → (-∞, p) y (p, +∞)
 *
 * Si la cota es simbólica (no numérica), el punto cae fuera o la cota ya está
 * abierta, el intervalo se devuelve tal cual. Devuelve una lista de intervalos.
 */
function partirPorPunto(intervalo, punto) {
    if (intervalo.punto !== null && intervalo.punto !== undefined) {
        return [intervalo];
    }

    const inferior = cotaNumerica(intervalo.inferior);
    const superior = cotaNumerica(intervalo.superior);

    if ((intervalo.inferior !== null && inferior === null)
        || (intervalo.superior !== null && superior === null)) {
        return [intervalo];
    }

    const porEncimaDelInferior = inferior === null
        || punto.valor > inferior + EPSILON_COTAS;
    const porDebajoDelSuperior = superior === null
        || punto.valor < superior - EPSILON_COTAS;

    if (porEncimaDelInferior && porDebajoDelSuperior) {
        const abierto = { valor: punto.texto, incluido: false };

        return [
            { punto: null, inferior: intervalo.inferior, superior: abierto },
            { punto: null, inferior: abierto, superior: intervalo.superior }
        ];
    }

    if (inferior !== null && Math.abs(punto.valor - inferior) <= EPSILON_COTAS) {
        return intervalo.inferior.incluido
            ? [{ ...intervalo, inferior: { ...intervalo.inferior, incluido: false } }]
            : [intervalo];
    }

    if (superior !== null && Math.abs(punto.valor - superior) <= EPSILON_COTAS) {
        return intervalo.superior.incluido
            ? [{ ...intervalo, superior: { ...intervalo.superior, incluido: false } }]
            : [intervalo];
    }

    return [intervalo];
}

/**
 * Descuenta los puntos excluidos del dominio (`ℝ - {1}`) de una lista de
 * condiciones: cada condición se parte en los intervalos que dejan las
 * exclusiones numéricas. Las simbólicas o en familia (`k π`) se ignoran, y las
 * condiciones que no se interpretan se dejan tal cual.
 */
export function descontarExclusiones(condiciones, exclusiones) {
    if (!Array.isArray(condiciones) || condiciones.length === 0) {
        return condiciones;
    }

    const puntos = (Array.isArray(exclusiones) ? exclusiones : [])
        .map(texto => ({
            texto: String(texto).trim(),
            valor: numeroDeTexto(texto)
        }))
        .filter(punto => punto.texto !== "" && punto.valor !== null);

    if (puntos.length === 0) {
        return condiciones;
    }

    const resultado = [];

    condiciones.forEach(condicion => {
        const intervalo = interpretarCondicion(condicion);

        if (intervalo === null
            || (intervalo.punto !== null && intervalo.punto !== undefined)) {
            resultado.push(condicion);
            return;
        }

        let partes = [intervalo];

        puntos.forEach(punto => {
            partes = partes.flatMap(parte => partirPorPunto(parte, punto));
        });

        partes.forEach(parte => {
            if (parte.inferior === null && parte.superior === null) {
                resultado.push(condicion);
                return;
            }

            resultado.push(condicionDeIntervalo(parte.inferior, parte.superior));
        });
    });

    return [...new Set(resultado)];
}
