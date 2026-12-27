/**
 * Periodo fundamental de f_1, delegado en el CAS de GeoGebra.
 *
 * No existe un comando de periodo. Se plantea la ecuación funcional
 * `f_1(x + T) = f_1(x)` y se resuelve para `T`. El periodo fundamental es el
 * generador positivo de la familia de soluciones (`T = 2kπ` → `2π`,
 * `T = kπ` → `π`).
 *
 * Degradación segura: si el CAS no la resuelve, si la solución depende de `x`
 * (no es periódica de forma constante) o no se puede extraer el generador, el
 * periodo queda «indeterminado» y el panel no muestra nada. Nunca se inventa.
 */

import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { normalizarConjunto } from "./dominio.js";
import { numeroDeTexto } from "./limites.js";
import {
    crearOperacion,
    crearSimbolo,
    simbolosDeAST,
    sustituirSimbolo,
    VARIABLE
} from "../matematicas/index.js";
import { textoGeoGebra } from "../geogebra/textoGeoGebra.js";
import { RADIANES } from "../geogebra/unidadAngular.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

/** Sustituye el parámetro entero (`k_{1}`, `k`…) por un valor concreto. */
function sustituirK(expresion, valor) {
    return expresion
        .replace(/k_\{[^}]*\}/g, `(${valor})`)
        .replace(/\bk\b/g, `(${valor})`);
}

function periodoValido(texto) {
    const limpio = texto.trim();

    if (limpio === "" || limpio === "0" || limpio === "?") {
        return false;
    }

    // No es un periodo constante si depende de x.
    if (limpio.includes("x")) {
        return false;
    }

    // La propia variable del periodo no es un periodo (tautología `w = w`).
    if (limpio === "w" || limpio === "T") {
        return false;
    }

    // Un periodo es positivo.
    if (/^-/.test(limpio) || /^−/.test(limpio)) {
        return false;
    }

    return true;
}

/**
 * Candidatos a periodo de una familia `A·k + c`: el desplazamiento `c`
 * (`g(0)`) y el paso `g(1) − g(0) = A`. El periodo fundamental es el menor de
 * estos que sea de verdad un periodo (se verifica aparte con `f(x+P)=f(x)`).
 * Devuelve solo los candidatos válidos (positivos, sin x ni k).
 */
function candidatosDeFamilia(api, expresion) {
    const candidatos = [];

    const desplazamiento = consultarCAS(api, `Simplify(${sustituirK(expresion, 0)})`);
    if (desplazamiento.estado === "ok") {
        candidatos.push(desplazamiento.valor.trim());
    }

    const paso = consultarCAS(
        api,
        `Simplify((${sustituirK(expresion, 1)}) - (${sustituirK(expresion, 0)}))`
    );
    if (paso.estado === "ok") {
        candidatos.push(paso.valor.trim());
    }

    return candidatos.filter(periodoValido);
}

/** Texto del periodo listo para mostrar: `2*pi` → `2 π`. */
function normalizarPeriodoTexto(texto) {
    return texto
        .replace(/−/g, "-")
        .replace(/\s*\*\s*/g, " ")
        .replace(/\bpi\b/g, "π")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Extrae TODOS los periodos candidatos de una respuesta del CAS: acepta
 * condiciones `w = …`, `T = …` o valores sueltos como `2*pi`. Devuelve la
 * lista (puede haber varias familias; el periodo fundamental es el menor).
 */
function periodosDeRespuesta(api, valor) {
    const conjunto = normalizarConjunto(valor);

    if (conjunto === null || conjunto.length === 0) {
        return [];
    }

    const periodos = [];

    for (const condicion of conjunto) {
        const texto = condicion.trim();
        const coincidencia = /^[A-Za-z]\s*=\s*(.+)$/.exec(texto);
        const expresion = coincidencia ? coincidencia[1].trim() : texto;

        if (expresion.includes("x")) {
            continue;
        }

        if (expresion.includes("k")) {
            periodos.push(...candidatosDeFamilia(api, expresion));
        } else if (periodoValido(expresion)) {
            periodos.push(expresion);
        }
    }

    return periodos;
}

/** Coeficiente numérico del candidato respecto a π (para ordenar por valor). */
function coeficientePi(api, candidato) {
    const respuesta = consultarCAS(api, `Simplify((${candidato}) / π)`);

    return respuesta.estado === "ok" ? numeroDeTexto(respuesta.valor) : null;
}

/**
 * Elige el periodo fundamental: de los candidatos positivos, el **menor** que
 * sea de verdad un periodo. Se verifica cada uno con
 * `Simplify(f_1(x + P) - f_1(x)) = 0` (descarta las familias extraneous, como
 * `w = 2kπ + π` que no son periodos). Nunca inventa: si ninguno se verifica,
 * devuelve null.
 */
function elegirPeriodo(api, expresionObjetivo, candidatos, { verificarUnico = false } = {}) {
    const validos = [...new Set(candidatos.map(normalizarPeriodoTexto))]
        .filter(periodoValido);

    if (validos.length === 0) {
        return null;
    }

    if (validos.length === 1 && !verificarUnico) {
        return validos[0];
    }

    const porValor = validos
        .map(candidato => ({ candidato, clave: coeficientePi(api, candidato) }))
        .sort((a, b) => (a.clave === null ? Infinity : a.clave)
            - (b.clave === null ? Infinity : b.clave));

    for (const { candidato } of porValor) {
        const verificacion = consultarCAS(
            api,
            `Simplify(${expresionObjetivo(candidato)})`
        );

        const esPeriodo = verificacion.estado === "ok"
            && verificacion.valor.trim() === "0";

        if (esPeriodo) {
            return candidato;
        }
    }

    return null;
}

/**
 * Comandos candidatos para el periodo, del más fiable al más simple: la
 * ecuación funcional con la **expresión explícita** `f(x + w)` (que la API
 * resuelve mejor que la etiqueta `f_1`) y, como respaldo, con la etiqueta.
 */
function comandosDePeriodo(modelo, nombre, unidadAngular) {
    const comandos = [];

    if (modelo && modelo.tipo === "normal" && modelo.expresion && modelo.expresion.ast) {
        try {
            const ast = modelo.expresion.ast;
            const expresion = textoGeoGebra(ast, { unidadAngular });
            const desplazado = crearOperacion("+", [
                crearSimbolo(VARIABLE),
                crearSimbolo("w")
            ]);
            const expresionDesplazada = textoGeoGebra(
                sustituirSimbolo(ast, VARIABLE, desplazado),
                { unidadAngular }
            );

            comandos.push(`Solve((${expresionDesplazada}) = (${expresion}), w)`);
            comandos.push(`Solve(Simplify((${expresionDesplazada}) - (${expresion})) = 0, w)`);
        } catch (error) {
            // Sin expresión explícita; se usan solo las formas con etiqueta.
        }
    }

    comandos.push(`Solve(${nombre}(x + w) = ${nombre}(x), w)`);
    comandos.push(`Solve(${nombre}(x + T) = ${nombre}(x), T)`);

    return comandos;
}

const TRIGONOMETRICAS_PERIODICAS = new Set(["sin", "cos", "tan"]);

function subexpresionesTrigonometricas(ast, resultado = []) {
    if (!ast || typeof ast !== "object") {
        return resultado;
    }

    if (ast.tipo === "funcion"
        && TRIGONOMETRICAS_PERIODICAS.has(ast.nombre)
        && simbolosDeAST(ast).includes(VARIABLE)) {
        resultado.push(ast);
    }

    if (Array.isArray(ast.operandos)) {
        ast.operandos.forEach(op => subexpresionesTrigonometricas(op, resultado));
    }

    if (Array.isArray(ast.argumentos)) {
        ast.argumentos.forEach(arg => subexpresionesTrigonometricas(arg, resultado));
    }

    return resultado;
}

/**
 * Analiza el periodo fundamental de f_1.
 *
 * Devuelve un informe con:
 *
 *   · estado   → ok | no-periodica | indeterminado | no-disponible | error
 *   · periodo  → texto del periodo fundamental (solo si estado ok)
 */
export function analizarPeriodo(api, modelo, { id = 1, unidadAngular = RADIANES } = {}) {
    const informe = { estado: "indeterminado", periodo: null, advertencias: [] };

    if (!modelo) {
        informe.estado = "error";
        return informe;
    }

    if (!tieneCAS(api)) {
        informe.estado = "no-disponible";
        return informe;
    }

    // Una función constante (sin x) no tiene periodo: cualquier w cumple
    // `f(x + w) = f(x)` y el CAS devuelve la tautología `w = w`.
    if (modelo.tipo === "normal"
        && modelo.expresion?.ast
        && !simbolosDeAST(modelo.expresion.ast).includes(VARIABLE)) {
        informe.estado = "no-periodica";
        return informe;
    }

    const nombre = nombreDeFuncion(id);
    const comandos = comandosDePeriodo(modelo, nombre, unidadAngular);
    const candidatos = [];

    for (const comando of comandos) {
        const respuesta = consultarCAS(api, comando);

        if (respuesta.estado !== "ok") {
            continue;
        }

        candidatos.push(...periodosDeRespuesta(api, respuesta.valor));
    }

    const deFuncion = candidato => `${nombre}(x + (${candidato})) - ${nombre}(x)`;
    let periodo = elegirPeriodo(api, deFuncion, candidatos);

    if (periodo === null) {
        const candidatosVerificados = [];

        for (const sub of subexpresionesTrigonometricas(modelo?.expresion?.ast)) {
            let expr;
            let exprDesplazada;

            try {
                const desplazado = crearOperacion("+", [
                    crearSimbolo(VARIABLE),
                    crearSimbolo("w")
                ]);
                expr = textoGeoGebra(sub, { unidadAngular });
                exprDesplazada = textoGeoGebra(
                    sustituirSimbolo(sub, VARIABLE, desplazado),
                    { unidadAngular }
                );
            } catch (error) {
                continue;
            }

            const candidatosSub = [];

            for (const comando of [
                `Solve((${exprDesplazada}) = (${expr}), w)`,
                `Solve(Simplify((${exprDesplazada}) - (${expr})) = 0, w)`
            ]) {
                const respuesta = consultarCAS(api, comando);

                if (respuesta.estado === "ok") {
                    candidatosSub.push(...periodosDeRespuesta(api, respuesta.valor));
                }
            }

            // Verifica primero sobre la subexpresión trigonométrica para no
            // evaluar `f_1` en falsos candidatos (p. ej. `sqrt(sin(x + π))`).
            const deSub = candidato => {
                const p = crearOperacion("+", [
                    crearSimbolo(VARIABLE),
                    crearSimbolo(`(${candidato})`)
                ]);
                const subP = textoGeoGebra(
                    sustituirSimbolo(sub, VARIABLE, p),
                    { unidadAngular }
                );
                return `(${subP}) - (${expr})`;
            };
            const periodoSub = elegirPeriodo(api, deSub, candidatosSub, { verificarUnico: true });

            if (periodoSub !== null) {
                candidatosVerificados.push(periodoSub);
            }
        }

        periodo = elegirPeriodo(api, deFuncion, candidatosVerificados, { verificarUnico: true });
    }

    if (periodo !== null) {
        informe.estado = "ok";
        informe.periodo = normalizarPeriodoTexto(periodo);
    }

    return informe;
}
