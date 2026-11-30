/**
 * Conversión de un AST a LaTeX para la leyenda de la vista gráfica.
 *
 * Se usa para mostrar la forma simbólica de cada función, con los nombres de
 * los parámetros (nunca sus valores):
 *
 *   a*x^2 + b            →  a\,x^{2}+b
 *   (x^2 - 1)/(x - 1)    →  \frac{x^{2}-1}{x-1}
 *   sqrt(x)              →  \sqrt{x}
 *   log(2, x)            →  \log_{2}\left(x\right)
 *
 * Solo se emplean construcciones LaTeX básicas, admitidas por el
 * renderizador de GeoGebra.
 */

import { interpretarExpresion } from "../matematicas/index.js";

const PRECEDENCIA_OPERADOR = Object.freeze({
    "+": 1,
    "-": 1,
    "*": 2,
    "/": 2,
    "^": 4
});

const PRECEDENCIA_UNARIA = 3;
const PRECEDENCIA_ATOMO = 5;

const NOMBRES_TRIGONOMETRICOS = Object.freeze({
    sin: "\\sin",
    cos: "\\cos",
    tan: "\\tan",
    asin: "\\arcsin",
    acos: "\\arccos",
    atan: "\\arctan",
    ln: "\\ln",
    log: "\\log"
});

function precedenciaDe(nodo) {
    if (nodo.tipo !== "operacion") {
        return PRECEDENCIA_ATOMO;
    }

    return nodo.operandos.length === 1
        ? PRECEDENCIA_UNARIA
        : PRECEDENCIA_OPERADOR[nodo.operador];
}

function necesitaParentesis(nodo, precedenciaPadre, lado) {
    const precedencia = precedenciaDe(nodo);

    if (precedencia < precedenciaPadre) return true;
    if (precedencia > precedenciaPadre) return false;

    const potencia = PRECEDENCIA_OPERADOR["^"];

    return lado === "izquierda"
        ? precedenciaPadre === potencia
        : precedenciaPadre !== potencia;
}

function envolver(nodo, precedenciaPadre, lado) {
    const texto = componer(nodo);

    return necesitaParentesis(nodo, precedenciaPadre, lado)
        ? `\\left(${texto}\\right)`
        : texto;
}

function componerFuncion(nodo) {
    const [primero, segundo] = nodo.argumentos;

    switch (nodo.nombre) {
        case "sqrt":
            return `\\sqrt{${componer(primero)}}`;

        case "abs":
            return `\\left|${componer(primero)}\\right|`;

        case "raiz":
            return `\\sqrt[${componer(primero)}]{${componer(segundo)}}`;

        case "exp":
            return `e^{${componer(primero)}}`;

        case "log":
            return nodo.argumentos.length === 1
                ? `\\log\\left(${componer(primero)}\\right)`
                : `\\log_{${componer(primero)}}\\left(${componer(segundo)}\\right)`;

        default: {
            const nombre = NOMBRES_TRIGONOMETRICOS[nodo.nombre];

            if (!nombre) {
                throw new Error(`No se puede convertir «${nodo.nombre}» a LaTeX.`);
            }

            const argumentos = nodo.argumentos.map(componer).join(", ");

            return `${nombre}\\left(${argumentos}\\right)`;
        }
    }
}

function componer(nodo) {
    switch (nodo.tipo) {
        case "numero":
            return nodo.texto;

        case "simbolo":
            return nodo.nombre === "π" || nodo.nombre === "pi"
                ? "\\pi"
                : nodo.nombre;

        case "funcion":
            return componerFuncion(nodo);

        case "operacion":
            return componerOperacion(nodo);

        default:
            throw new Error(`No se puede convertir un nodo de tipo «${nodo.tipo}» a LaTeX.`);
    }
}

function componerOperacion(nodo) {
    if (nodo.operandos.length === 1) {
        return `${nodo.operador}${envolver(nodo.operandos[0], PRECEDENCIA_UNARIA, "derecha")}`;
    }

    const [izquierdo, derecho] = nodo.operandos;

    switch (nodo.operador) {
        case "/":
            return `\\frac{${componer(izquierdo)}}{${componer(derecho)}}`;

        case "*":
            return `${envolver(izquierdo, 2, "izquierda")}\\,${envolver(derecho, 2, "derecha")}`;

        case "^":
            return `${envolver(izquierdo, 4, "izquierda")}^{${componer(derecho)}}`;

        case "+":
        case "-": {
            const precedencia = PRECEDENCIA_OPERADOR[nodo.operador];

            return `${envolver(izquierdo, precedencia, "izquierda")} ${nodo.operador} ${envolver(derecho, precedencia, "derecha")}`;
        }

        default:
            throw new Error(`No se puede convertir el operador «${nodo.operador}» a LaTeX.`);
    }
}

/**
 * Convierte un AST en una expresión LaTeX.
 */
export function latexDeAST(ast) {
    return componer(ast);
}

function cotaLatex(limite) {
    if (limite.infinito) {
        return null;
    }

    const texto = (limite.texto ?? "").trim();

    if (texto === "") {
        return null;
    }

    try {
        return latexDeAST(interpretarExpresion(texto));
    } catch (error) {
        return texto.split("−").join("-").split("π").join("\\pi");
    }
}

/**
 * Condición LaTeX de un intervalo, o null si cubre toda la recta real.
 */
export function latexDeIntervalo(intervalo) {
    const { inferior, superior } = intervalo;
    const izquierda = cotaLatex(inferior);
    const derecha = cotaLatex(superior);

    const operadorInferior = inferior.incluido ? "\\le" : "<";
    const operadorSuperior = superior.incluido ? "\\le" : "<";
    const operadorInvertido = inferior.incluido ? "\\ge" : ">";

    if (izquierda === null && derecha === null) {
        return null;
    }

    if (izquierda === null) {
        return `x ${operadorSuperior} ${derecha}`;
    }

    if (derecha === null) {
        return `x ${operadorInvertido} ${izquierda}`;
    }

    return `${izquierda} ${operadorInferior} x ${operadorSuperior} ${derecha}`;
}

/**
 * Texto de la leyenda de una función: su nombre y su forma simbólica.
 *
 * Las funciones a trozos se escriben con llaves, en varias filas:
 *
 *   f_2(x) = \begin{cases}
 *     x^{2}+1 & \text{si } -2 \le x < 0 \\
 *     x-1     & \text{si } 0 \le x \le 2
 *   \end{cases}
 */
export function textoLeyenda(funcion, id) {
    const nombre = `f_${id}(x)`;

    if (funcion.tipo === "normal") {
        return `${nombre} = ${latexDeAST(funcion.expresion.ast)}`;
    }

    if (funcion.tramos.length === 1
        && latexDeIntervalo(funcion.tramos[0].intervalo) === null) {
        return `${nombre} = ${latexDeAST(funcion.tramos[0].expresion.ast)}`;
    }

    const filas = funcion.tramos.map(tramo => {
        const expresion = latexDeAST(tramo.expresion.ast);
        const condicion = latexDeIntervalo(tramo.intervalo);

        return condicion === null
            ? expresion
            : `${expresion} & \\text{si } ${condicion}`;
    });

    return `${nombre} = \\begin{cases} ${filas.join(" \\\\ ")} \\end{cases}`;
}

/**
 * Número de filas que ocupa la leyenda de una función. Se usa para separar
 * unas entradas de otras.
 */
export function filasDe(funcion) {
    return funcion.tipo === "trozos"
        ? Math.max(1, funcion.tramos.length)
        : 1;
}

/**
 * Forma alternativa de la leyenda, en una sola línea. Se usa solo si el
 * renderizador rechazara las llaves.
 */
export function textoLeyendaEnLinea(funcion, id) {
    const nombre = `f_${id}(x)`;

    if (funcion.tipo === "normal") {
        return `${nombre} = ${latexDeAST(funcion.expresion.ast)}`;
    }

    const tramos = funcion.tramos.map(tramo => {
        const expresion = latexDeAST(tramo.expresion.ast);
        const condicion = latexDeIntervalo(tramo.intervalo);

        return condicion === null
            ? expresion
            : `${expresion}\\;\\text{si}\\; ${condicion}`;
    });

    return `${nombre} = ${tramos.join(";\\; ")}`;
}
