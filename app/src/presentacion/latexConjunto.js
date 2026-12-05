/**
 * Representación en LaTeX de un conjunto de números.
 *
 * El CAS ya devuelve el dominio resuelto; aquí solo se escribe en LaTeX para
 * que KaTeX lo dibuje. Los valores del CAS se interpretan con `casTexto.js` y
 * se convierten con `latexDeAST`; si algo no se entiende, se escribe como
 * texto para no inventar notación.
 */

import { latexDeAST } from "../geogebra/latex.js";
import {
    interpretarTextoCAS,
    parametrosDeAST,
    renombrarSimbolos
} from "./casTexto.js";

const CARACTERES_LATEX = /[\\{}$%#&_^~]/g;

function escaparLatex(texto) {
    return String(texto).replace(CARACTERES_LATEX, caracter => `\\${caracter}`);
}

/**
 * Valor del CAS en LaTeX. Si no se entiende, se escribe como texto.
 */
function valorLatex(texto) {
    const ast = interpretarTextoCAS(texto);

    return ast ? latexDeAST(ast) : `\\text{${escaparLatex(texto)}}`;
}

/** "k_1" → "k_{1}" (LaTeX admite las dos formas; esta es la explícita). */
function nombreDeParametro(nombre) {
    return /^k_\d+$/.test(nombre) ? nombre.replace(/^k_(\d+)$/, "k_{$1}") : nombre;
}

/**
 * Renderiza las exclusiones de forma conjunta.
 *
 * El parámetro entero interno del CAS (k_{1}, k_{2}…) se escribe como k y se
 * añade «k ∈ ℤ» solo cuando hay un único parámetro en todo el conjunto; si hay
 * varios, se conservan los subíndices para no confundirlos.
 */
function renderizarExclusiones(textos) {
    const arboles = textos.map(texto => interpretarTextoCAS(texto));
    const parametros = [...new Set(
        arboles.flatMap(ast => (ast ? parametrosDeAST(ast) : []))
    )].sort();

    const cambios = parametros.length === 1
        ? { [parametros[0]]: "k" }
        : Object.fromEntries(
            parametros.map(nombre => [nombre, nombreDeParametro(nombre)])
        );

    const valores = arboles.map((ast, indice) => (
        ast
            ? latexDeAST(renombrarSimbolos(ast, cambios))
            : `\\text{${escaparLatex(textos[indice])}}`
    ));

    const condicion = parametros.length === 0
        ? null
        : parametros.length === 1
            ? "k"
            : parametros.map(nombre => nombreDeParametro(nombre)).join(", ");

    return { valores, condicion };
}

function llaves(valores, condicion) {
    const partes = [...valores];

    if (condicion !== null) {
        partes.push(`${condicion} \\in \\mathbb{Z}`);
    }

    return `\\left\\{${partes.join(", ")}\\right\\}`;
}

function intervaloLatex(intervalo) {
    if (intervalo.punto) {
        return `\\left\\{${valorLatex(intervalo.punto)}\\right\\}`;
    }

    const izquierda = intervalo.inferior === null
        ? "\\left(-\\infty"
        : `\\left${intervalo.inferior.incluido ? "[" : "("}${valorLatex(intervalo.inferior.valor)}`;

    const derecha = intervalo.superior === null
        ? "\\infty\\right)"
        : `${valorLatex(intervalo.superior.valor)}\\right${intervalo.superior.incluido ? "]" : ")"}`;

    return `${izquierda}, ${derecha}`;
}

/**
 * Valor del CAS en LaTeX.
 *
 * Con `conParametros: true` añade la condición de los parámetros enteros
 * internos (`k_{1} π + 1 / 2 π` → `k \pi + \frac{1}{2}\pi, k \in \mathbb{Z}`),
 * igual que hace el dominio. Los parámetros de la función (`a`, `b`…) no se
 * consideran enteros y no reciben esa condición.
 */
export function latexDeValorCAS(texto, { conParametros = false } = {}) {
    const { valores, condicion } = renderizarExclusiones([texto]);

    if (!conParametros || condicion === null) {
        return valores[0];
    }

    return `${valores[0]}, ${condicion} \\in \\mathbb{Z}`;
}

/**
 * Escribe la estructura de un conjunto en LaTeX.
 *
 *   { tipo: "recta" }                           → ℝ
 *   { tipo: "rectaMenosPuntos", puntos: ["1"] } → ℝ ∖ {1}
 *   { tipo: "intervalos", intervalos: [...] }   → [0, 1) ∪ (1, +∞)
 */
export function latexDeConjunto(estructura) {
    if (!estructura) {
        return null;
    }

    const { valores, condicion } = renderizarExclusiones(
        estructura.exclusiones ?? []
    );

    const conjunto = valores.length > 0 ? llaves(valores, condicion) : null;

    if (estructura.tipo === "recta") {
        return conjunto === null
            ? "\\mathbb{R}"
            : `\\mathbb{R} \\setminus ${conjunto}`;
    }

    if (estructura.tipo === "rectaMenosPuntos") {
        const puntos = estructura.puntos.map(punto => valorLatex(punto));

        return `\\mathbb{R} \\setminus ${llaves([...puntos, ...valores], condicion)}`;
    }

    const base = estructura.intervalos.map(intervaloLatex).join(" \\cup ");

    return conjunto === null ? base : `${base} \\setminus ${conjunto}`;
}