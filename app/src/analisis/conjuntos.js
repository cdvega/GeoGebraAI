/**
 * Representación de un conjunto de números en notación de intervalos.
 *
 * El CAS devuelve el dominio ya resuelto como una lista de condiciones
 * ("x < 1", "0 ≤ x < 1"). Aquí solo se reformatea esa lista a la notación
 * habitual ([-1, 3), ℝ - {1}, ...). No se resuelve nada: las condiciones
 * vienen calculadas por GeoGebra.
 */

import { VARIABLE } from "../matematicas/index.js";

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

const OPERADORES = new Set(["<", ">", "≤", "≥", "="]);

/**
 * Parámetro entero interno que el CAS usa en las familias: `k_{1}`, `k_{2}` o
 * `k` (con `_` el límite de palabra no sirve, porque `_` cuenta como letra).
 */
const PARAMETRO_ENTERO = /k_\{[^}]*\}|\bk\b/;

const INVERTIDOS = Object.freeze({
    "<": ">",
    ">": "<",
    "≤": "≥",
    "≥": "≤",
    "=": "="
});

/**
 * Separa un lado de la condición en operador y expresión.
 * Con desdeInicio = true el operador es el primer token ("< 3");
 * con desdeInicio = false es el último ("-1 ≤").
 */
function partirLado(tokens, desdeInicio) {
    if (tokens.length === 0) {
        return null;
    }

    const operador = desdeInicio ? tokens[0] : tokens[tokens.length - 1];

    if (!OPERADORES.has(operador)) {
        return null;
    }

    const valor = (desdeInicio ? tokens.slice(1) : tokens.slice(0, -1))
        .join(" ")
        .trim();

    return valor === "" ? null : { operador, valor };
}

function conUnLado(operador, valor) {
    switch (operador) {
        case "=":
            return { punto: valor, inferior: null, superior: null };
        case "<":
            return {
                punto: null,
                inferior: null,
                superior: { valor, incluido: false }
            };
        case "≤":
            return {
                punto: null,
                inferior: null,
                superior: { valor, incluido: true }
            };
        case ">":
            return {
                punto: null,
                inferior: { valor, incluido: false },
                superior: null
            };
        default:
            return {
                punto: null,
                inferior: { valor, incluido: true },
                superior: null
            };
    }
}

/**
 * Copia el intervalo con los valores del CAS en el orden de presentación
 * (`ordenarFamilia`): también las cotas pueden ser una familia
 * (`x > k_{1} π + 1 / 2 π`).
 */
function conValoresOrdenados(intervalo) {
    const extremo = cota => (cota === null || cota === undefined
        ? cota
        : { ...cota, valor: ordenarFamilia(cota.valor) });

    return {
        ...intervalo,
        punto: intervalo.punto === null || intervalo.punto === undefined
            ? intervalo.punto
            : ordenarFamilia(intervalo.punto),
        inferior: extremo(intervalo.inferior),
        superior: extremo(intervalo.superior)
    };
}

/**
 * Intervalo que representa toda la recta. `estructurarConjunto` lo reconoce
 * y lo escribe como ℝ.
 */
function todaLaRecta() {
    return { punto: null, inferior: null, superior: null };
}

/**
 * Indica si una condición del CAS se cumple para todo x.
 *
 * El CAS contesta con la tautología `x = x` (o `x ≤ x` / `x ≥ x`) cuando
 * la inecuación no depende de x: `Solve(f_1''(x) > 0, x)` con `x^2`. Significa
 * la recta entera, no el punto x.
 */
function esTautologia(operador, valor) {
    return valor === VARIABLE
        && (operador === "=" || operador === "≤" || operador === "≥");
}

/**
 * Interpreta una condición del CAS como intervalo.
 *
 *   "x < 1"       → (-∞, 1)
 *   "-1 ≤ x < 3"  → [-1, 3)
 *   "π / 2 > x"   → (-∞, π / 2)
 *   "x = 2"       → punto 2
 *   "x = x"       → toda la recta (ℝ)
 *
 * Devuelve null si la condición no tiene la forma esperada.
 */
export function interpretarCondicion(texto) {
    if (typeof texto !== "string") {
        return null;
    }

    const tokens = texto.trim().split(/\s+/).filter(token => token !== "");

    // Una condición que es solo la variable también significa «para todo x».
    if (tokens.length === 1 && tokens[0] === VARIABLE) {
        return todaLaRecta();
    }

    const posicion = tokens.indexOf(VARIABLE);

    if (posicion === -1) {
        return null;
    }

    const izquierda = partirLado(tokens.slice(0, posicion), false);
    const derecha = partirLado(tokens.slice(posicion + 1), true);

    if (izquierda && !derecha) {
        // "expresión operador x": se invierte el operador.
        return conValoresOrdenados(
            conUnLado(INVERTIDOS[izquierda.operador], izquierda.valor)
        );
    }

    if (!izquierda && derecha) {
        if (esTautologia(derecha.operador, derecha.valor)) {
            return todaLaRecta();
        }

        return conValoresOrdenados(conUnLado(derecha.operador, derecha.valor));
    }

    if (izquierda && derecha) {
        if (izquierda.operador !== "<" && izquierda.operador !== "≤") {
            return null;
        }

        return conValoresOrdenados({
            punto: null,
            inferior: {
                valor: izquierda.valor,
                incluido: izquierda.operador === "≤"
            },
            superior: {
                valor: derecha.valor,
                incluido: derecha.operador === "≤"
            }
        });
    }

    return null;
}

/**
 * Términos de una suma del CAS, con su signo y respetando los paréntesis.
 *
 *   "k_{1} π + 1 / 2 π" → [{ +, "k_{1} π" }, { +, "1 / 2 π" }]
 */
function terminosDeSuma(texto) {
    const terminos = [];
    let profundidad = 0;
    let actual = "";
    let signo = "+";

    for (const caracter of texto) {
        if ("{([".includes(caracter)) {
            profundidad += 1;
        }

        if ("})]".includes(caracter)) {
            profundidad -= 1;
        }

        if (profundidad === 0 && (caracter === "+" || caracter === "-")) {
            terminos.push({ signo, texto: actual.trim() });
            signo = caracter;
            actual = "";
            continue;
        }

        actual += caracter;
    }

    terminos.push({ signo, texto: actual.trim() });

    return terminos.filter(termino => termino.texto !== "");
}

/**
 * Escribe el parámetro entero de una familia al final:
 *
 *   "k_{1} π + 1 / 2 π"  → "1 / 2 π + k_{1} π"
 *   "2 k_{1} π - π / 6"  → "-π / 6 + 2 k_{1} π"
 *
 * Es la forma habitual de escribir una familia de soluciones (solución
 * particular + periodo), así que el panel muestra `π/2 + kπ` en lugar de
 * `kπ + π/2`. Solo reordena la suma: no calcula, no simplifica y deja intacto
 * lo que no es una familia (un producto como `π (2 k_{1} + 1)` no se toca).
 */
export function ordenarFamilia(texto) {
    const valor = String(texto ?? "").trim();

    if (!PARAMETRO_ENTERO.test(valor)) {
        return valor;
    }

    const terminos = terminosDeSuma(valor);

    if (terminos.length < 2) {
        return valor;
    }

    const constantes = terminos.filter(termino => !PARAMETRO_ENTERO.test(termino.texto));
    const parametros = terminos.filter(termino => PARAMETRO_ENTERO.test(termino.texto));

    if (constantes.length === 0 || parametros.length === 0) {
        return valor;
    }

    const partes = constantes.map((termino, indice) => {
        if (indice === 0) {
            return `${termino.signo === "-" ? "-" : ""}${termino.texto}`;
        }

        return `${termino.signo} ${termino.texto}`;
    });

    parametros.forEach(termino => {
        partes.push(`${termino.signo} ${termino.texto}`);
    });

    return partes.join(" ");
}

/**
 * Devuelve el valor de una solución de ecuación: "x = k_{1} π" → "k_{1} π".
 * El parámetro entero de una familia se escribe al final (`ordenarFamilia`).
 */
export function valorDeSolucion(condicion) {
    const separador = condicion.indexOf("=");

    const valor = separador === -1
        ? condicion.trim()
        : condicion.slice(separador + 1).trim();

    return ordenarFamilia(valor);
}

function formatearIntervalo(intervalo) {
    if (intervalo.punto) {
        return `{${intervalo.punto}}`;
    }

    const izquierda = intervalo.inferior === null
        ? "(-∞"
        : `${intervalo.inferior.incluido ? "[" : "("}${intervalo.inferior.valor}`;

    const derecha = intervalo.superior === null
        ? "+∞)"
        : `${intervalo.superior.valor}${intervalo.superior.incluido ? "]" : ")"}`;

    return `${izquierda}, ${derecha}`;
}

/**
 * Detecta el patrón "toda la recta menos unos puntos": (-∞, a), (a, b), (b, +∞)
 * con los extremos abiertos. Devuelve la lista de puntos o null.
 */
function huecosDe(intervalos) {
    const primero = intervalos[0];

    if (primero.punto
        || primero.inferior !== null
        || primero.superior === null
        || primero.superior.incluido) {
        return null;
    }

    const huecos = [primero.superior.valor];

    for (let indice = 1; indice < intervalos.length; indice += 1) {
        const anterior = intervalos[indice - 1];
        const actual = intervalos[indice];

        if (actual.punto
            || actual.inferior === null
            || actual.inferior.incluido
            || actual.inferior.valor !== anterior.superior?.valor) {
            return null;
        }

        if (actual.superior === null) {
            return indice === intervalos.length - 1 ? huecos : null;
        }

        if (actual.superior.incluido) {
            return null;
        }

        huecos.push(actual.superior.valor);
    }

    return null;
}

/**
 * Une intervalos contiguos que comparten la cota y en los que al menos uno la
 * incluye: [0, 2) + [2, +∞) → [0, +∞). (-∞, 1) + (1, +∞) no se une.
 */
function fusionarContiguos(intervalos) {
    const fusionados = [];

    intervalos.forEach(intervalo => {
        const anterior = fusionados[fusionados.length - 1];

        const contiguos = anterior
            && !anterior.punto
            && !intervalo.punto
            && anterior.superior !== null
            && intervalo.inferior !== null
            && anterior.superior.valor === intervalo.inferior.valor
            && (anterior.superior.incluido || intervalo.inferior.incluido);

        if (contiguos) {
            fusionados[fusionados.length - 1] = {
                punto: null,
                inferior: anterior.inferior,
                superior: intervalo.superior
            };

            return;
        }

        fusionados.push(intervalo);
    });

    return fusionados;
}

function conExclusiones(base, exclusiones) {
    if (exclusiones.length === 0) {
        return base;
    }

    const conjunto = `{${exclusiones.join(", ")}}`;

    if (base === null || base === "ℝ") {
        return `ℝ - ${conjunto}`;
    }

    if (base.startsWith("ℝ - {")) {
        const interior = base.slice("ℝ - {".length, -1);

        return `ℝ - {${interior}, ${exclusiones.join(", ")}}`;
    }

    return `${base} - ${conjunto}`;
}

/**
 * Escribe una lista de condiciones del CAS como conjunto de números.
 *
 *   ["x < 1", "x > 1"]          → "ℝ - {1}"
 *   ["0 ≤ x < 1", "x > 1"]      → "[0, 1) ∪ (1, +∞)"
 *   [], ["k_{1} π + 1 / 2 π"]    → "ℝ - {k_{1} π + 1 / 2 π}"
 *
 * Devuelve null si alguna condición no se puede interpretar, para que quien
 * lo use muestre el texto original en lugar de inventar una notación.
 */
/**
 * Estructura del conjunto, para poder formatearlo en texto o en HTML.
 *
 *   { tipo: "recta", exclusiones }
 *   { tipo: "rectaMenosPuntos", puntos, exclusiones }
 *   { tipo: "intervalos", intervalos, exclusiones }
 *
 * Devuelve null si alguna condición no se puede interpretar.
 */
export function estructurarConjunto(condiciones, exclusiones = []) {
    const intervalos = [];

    for (const condicion of condiciones) {
        const intervalo = interpretarCondicion(condicion);

        if (!intervalo) {
            return null;
        }

        intervalos.push(intervalo);
    }

    const fusionados = fusionarContiguos(intervalos);
    const copia = [...exclusiones];

    if (fusionados.length === 0) {
        return { tipo: "recta", exclusiones: copia };
    }

    if (fusionados.length === 1
        && fusionados[0].punto === null
        && fusionados[0].inferior === null
        && fusionados[0].superior === null) {
        return { tipo: "recta", exclusiones: copia };
    }

    const huecos = huecosDe(fusionados);

    if (huecos !== null) {
        return { tipo: "rectaMenosPuntos", puntos: huecos, exclusiones: copia };
    }

    return { tipo: "intervalos", intervalos: fusionados, exclusiones: copia };
}

function baseDeConjunto(estructura) {
    switch (estructura.tipo) {
        case "recta":
            return "ℝ";
        case "rectaMenosPuntos":
            return `ℝ - {${estructura.puntos.join(", ")}}`;
        default:
            return estructura.intervalos.map(formatearIntervalo).join(" ∪ ");
    }
}

export function formatearConjunto(condiciones, exclusiones = []) {
    const estructura = estructurarConjunto(condiciones, exclusiones);

    if (estructura === null) {
        return null;
    }

    return conExclusiones(baseDeConjunto(estructura), estructura.exclusiones);
}

/**
 * Condición de un intervalo escrita como la entiende `interpretarCondicion`
 * (`0 < x < 1 / 2 π`, `x < 2 π`…).
 */
export function condicionDeIntervalo(inferior, superior) {
    if (inferior === null) {
        return `x ${superior.incluido ? "≤" : "<"} ${superior.valor}`;
    }

    if (superior === null) {
        return `x ${inferior.incluido ? "≥" : ">"} ${inferior.valor}`;
    }

    return `${inferior.valor} ${inferior.incluido ? "≤" : "<"} x ${superior.incluido ? "≤" : "<"} ${superior.valor}`;
}

export function normalizarCondicion(condicion) {
    const intervalo = interpretarCondicion(condicion);

    if (intervalo === null || intervalo.punto) {
        return condicion;
    }

    if (intervalo.inferior === null && intervalo.superior === null) {
        return condicion;
    }

    return condicionDeIntervalo(intervalo.inferior, intervalo.superior);
}

/**
 * Recorta una condición del CAS a la vuelta `(0, T)`.
 *
 * El CAS resuelve las inecuaciones periódicas dentro de un periodo y escribe
 * los trozos que tocan los extremos como semirrectas: `x < 1 / 2 π` es
 * `(0, 1 / 2 π)` y `x > 3 / 2 π` es `(3 / 2 π, T)`. Se cierran con los extremos
 * de la vuelta, en abierto.
 *
 * Devuelve null si la condición no es un intervalo o es un punto (entonces no
 * se puede presentar como una vuelta).
 */
function recortarCondicion(condicion, vuelta) {
    const intervalo = interpretarCondicion(condicion);

    if (intervalo === null || intervalo.punto) {
        return null;
    }

    const inferior = intervalo.inferior === null
        ? { valor: "0", incluido: false }
        : intervalo.inferior;

    const superior = intervalo.superior === null
        ? { valor: vuelta, incluido: false }
        : intervalo.superior;

    return condicionDeIntervalo(inferior, superior);
}

/**
 * Recorta las condiciones de un lado a una vuelta `(0, T)`. Devuelve null si
 * alguna no se puede recortar, para no presentar una vuelta incompleta.
 *
 * Lo comparten la monotonía y la curvatura de las funciones periódicas.
 */
export function recortarALaVuelta(condiciones, vuelta) {
    if (condiciones.length === 0) {
        return [];
    }

    const recortadas = [];

    for (const condicion of condiciones) {
        const recortada = recortarCondicion(condicion, vuelta);

        if (recortada === null) {
            return null;
        }

        recortadas.push(recortada);
    }

    return recortadas;
}
