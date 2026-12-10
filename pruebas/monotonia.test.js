import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarMonotonia } from "../app/src/analisis/monotonia.js";
import { lineasDeMonotonia } from "../app/src/presentacion/monotonia.js";

/** API falsa: responde a las consultas indicadas y anota las que recibe. */
function apiQueResponde(respuestas) {
    const consultas = [];

    return {
        consultas,
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);

            return Object.hasOwn(respuestas, entrada)
                ? respuestas[entrada]
                : "?";
        }
    };
}

test("x^3/3 - x: crece a los lados y decrece en el centro", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x < -1, x > 1}",
        "Solve(f_1'(x) < 0, x)": "{-1 < x < 1}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("x^3/3 - x"));

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.creciente.condiciones, ["x < -1", "x > 1"]);
    assert.deepEqual(informe.decreciente.condiciones, ["-1 < x < 1"]);
    assert.deepEqual(api.consultas, [
        "Solve(f_1'(x) > 0, x)",
        "Solve(f_1'(x) < 0, x)"
    ]);

    const [crece, decrece] = lineasDeMonotonia(informe);

    assert.equal(typeof crece, "object");
    assert.match(crece.latex, /\\text\{Creciente en \}/);
    assert.match(crece.latex, /\\cup/);
    assert.equal(crece.texto, "Creciente en (-∞, -1) ∪ (1, +∞).");

    assert.equal(typeof decrece, "object");
    assert.equal(decrece.texto, "Decreciente en (-1, 1).");
});

test("e^x: la tautología {x = x} del CAS es toda la recta", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x = x}",
        "Solve(f_1'(x) < 0, x)": "{}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("e^x"));

    assert.equal(informe.estado, "ok");

    const [crece, decrece] = lineasDeMonotonia(informe);

    assert.deepEqual(crece, {
        latex: "\\text{Creciente en } \\mathbb{R}",
        texto: "Creciente en ℝ."
    });
    assert.equal(decrece, "Sin intervalos de decrecimiento.");
});

test("una función sin crecimiento ni decrecimiento (constante)", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{}",
        "Solve(f_1'(x) < 0, x)": "{}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("3"));

    assert.equal(informe.estado, "sin-monotonia");
    assert.deepEqual(lineasDeMonotonia(informe), [
        "Sin intervalos de crecimiento ni decrecimiento."
    ]);
});

test("un lado indeterminado no vacía el otro", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x > 0}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("x^2"));

    assert.equal(informe.estado, "parcial");
    assert.deepEqual(lineasDeMonotonia(informe), [
        {
            latex: "\\text{Creciente en } \\left(0, \\infty\\right)",
            texto: "Creciente en (0, +∞)."
        },
        "Decrecimiento: sin datos."
    ]);
});

test("un CAS mudo deja ambos lados sin datos", () => {
    const api = apiQueResponde({});

    const informe = analizarMonotonia(api, crearFuncionNormal("x^3"));

    assert.equal(informe.estado, "parcial");
    assert.deepEqual(lineasDeMonotonia(informe), [
        "Crecimiento: sin datos.",
        "Decrecimiento: sin datos."
    ]);
});

test("sin CAS disponible no se consulta nada", () => {
    const informe = analizarMonotonia({}, crearFuncionNormal("x^3"));

    assert.equal(informe.estado, "no-disponible");
    assert.deepEqual(lineasDeMonotonia(informe), [
        "Monotonía: sin datos (el CAS no está disponible)."
    ]);
});
