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

    // Los tramos acompañan a la línea para poder resaltarlos en la gráfica.
    assert.deepEqual(crece.tramos, [
        { inferior: null, superior: { valor: "-1", incluido: false } },
        { inferior: { valor: "1", incluido: false }, superior: null }
    ]);
    assert.deepEqual(decrece.tramos, [
        {
            inferior: { valor: "-1", incluido: false },
            superior: { valor: "1", incluido: false }
        }
    ]);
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
        texto: "Creciente en ℝ.",
        // Toda la recta: un tramo sin cotas que se resalta con trazo grueso.
        tramos: [{ inferior: null, superior: null }]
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
            texto: "Creciente en (0, +∞).",
            tramos: [
                { inferior: { valor: "0", incluido: false }, superior: null }
            ]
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

test("sen(x): monotonía recortada a una vuelta, con cabecera", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x < 1 / 2 π, x > 3 / 2 π}",
        "Solve(f_1'(x) < 0, x)": "{1 / 2 π < x < 3 / 2 π}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("sen(x)"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodico, true);
    assert.equal(informe.vuelta, "2 π");

    // Las semirrectas del CAS se cierran con los extremos de la vuelta.
    assert.deepEqual(informe.creciente.condiciones, [
        "0 < x < 1 / 2 π",
        "3 / 2 π < x < 2 π"
    ]);
    assert.deepEqual(informe.decreciente.condiciones, ["1 / 2 π < x < 3 / 2 π"]);

    const [cabecera, crece, decrece] = lineasDeMonotonia(informe);

    assert.deepEqual(cabecera, {
        latex: "\\text{Monotonía en } \\left(0, 2\\,\\pi\\right)\\text{:}",
        texto: "Monotonía en (0, 2 π):"
    });
    assert.equal(crece.texto, "Creciente en (0, 1 / 2 π) ∪ (3 / 2 π, 2 π).");
    assert.equal(crece.sangria, true);
    assert.deepEqual(crece.tramos, [
        {
            inferior: { valor: "0", incluido: false },
            superior: { valor: "1 / 2 π", incluido: false }
        },
        {
            inferior: { valor: "3 / 2 π", incluido: false },
            superior: { valor: "2 π", incluido: false }
        }
    ]);
    assert.equal(decrece.texto, "Decreciente en (1 / 2 π, 3 / 2 π).");
    assert.equal(decrece.sangria, true);
});

test("una vuelta entera ({x = x}) se recorta al periodo", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x = x}",
        "Solve(f_1'(x) < 0, x)": "{}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("x + sen(x)"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.equal(informe.periodico, true);
    assert.deepEqual(informe.creciente.condiciones, ["0 < x < 2 π"]);

    const [cabecera, crece, decrece] = lineasDeMonotonia(informe);

    assert.equal(cabecera.texto, "Monotonía en (0, 2 π):");
    assert.equal(crece.texto, "Creciente en (0, 2 π).");
    assert.equal(crece.sangria, true);
    assert.deepEqual(decrece, {
        texto: "Sin intervalos de decrecimiento.",
        sangria: true
    });
});

test("si una condición no se puede recortar, no se anuncia la vuelta", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x = k_{1} π + 1 / 2 π}",
        "Solve(f_1'(x) < 0, x)": "{1 / 2 π < x < 3 / 2 π}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("sen(x)"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.ok(!informe.periodico);
    assert.equal(informe.vuelta, undefined);
    assert.equal(lineasDeMonotonia(informe).length, 2);
});

test("ln(x): la monotonía se recorta al dominio", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x > 0}",
        "Solve(f_1'(x) < 0, x)": "{x < 0}",
        "Solve((x > 0) ∧ (x > 0), x)": "{x > 0}",
        "Solve((x < 0) ∧ (x > 0), x)": "{}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("ln(x)"), {
        informeDominio: { estado: "resuelto", condiciones: ["x > 0"], exclusiones: [] }
    });

    assert.deepEqual(informe.creciente.condiciones, ["x > 0"]);
    assert.deepEqual(informe.decreciente.condiciones, []);

    const [crece, decrece] = lineasDeMonotonia(informe);

    assert.equal(crece.texto, "Creciente en (0, +∞).");
    assert.equal(decrece, "Sin intervalos de decrecimiento.");
});

test("la intersección se hace con cada trozo del dominio", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{}",
        "Solve(f_1'(x) < 0, x)": "{x < 0, x > 0}",
        "Solve((x < 0) ∧ (x < 0), x)": "{x < 0}",
        "Solve((x < 0) ∧ (x > 0), x)": "{}",
        "Solve((x > 0) ∧ (x < 0), x)": "{}",
        "Solve((x > 0) ∧ (x > 0), x)": "{x > 0}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("1/x"), {
        informeDominio: {
            estado: "resuelto",
            condiciones: ["x < 0", "x > 0"],
            exclusiones: []
        }
    });

    assert.deepEqual(informe.decreciente.condiciones, ["x < 0", "x > 0"]);
});

test("sin restricciones en el dominio no se consulta nada más", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x > 0}",
        "Solve(f_1'(x) < 0, x)": "{x < 0}"
    });

    analizarMonotonia(api, crearFuncionNormal("x^2"), {
        informeDominio: { estado: "sin-restricciones", condiciones: [], exclusiones: [] }
    });

    assert.equal(api.consultas.length, 2);
});

test("si la intersección no responde, se dejan las condiciones originales", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x > 0}",
        "Solve(f_1'(x) < 0, x)": "{x < 0}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("ln(x)"), {
        informeDominio: { estado: "resuelto", condiciones: ["x > 0"], exclusiones: [] }
    });

    assert.deepEqual(informe.decreciente.condiciones, ["x < 0"]);
});

test("con ℝ - {1} de dominio, la monotonía no cubre el punto excluido", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x = x}",
        "Solve(f_1'(x) < 0, x)": "{}"
    });

    const informe = analizarMonotonia(
        api,
        crearFuncionNormal("(x^2 - 1)/(x - 1)"),
        {
            informeDominio: {
                estado: "resuelto",
                condiciones: [],
                exclusiones: ["1"]
            }
        }
    );

    assert.deepEqual(informe.creciente.condiciones, ["x < 1", "x > 1"]);

    const [crece, decrece] = lineasDeMonotonia(informe);

    assert.equal(crece.texto, "Creciente en ℝ - {1}.");
    assert.deepEqual(crece.tramos, [
        { inferior: null, superior: { valor: "1", incluido: false } },
        { inferior: { valor: "1", incluido: false }, superior: null }
    ]);
    assert.equal(decrece, "Sin intervalos de decrecimiento.");
});

test("x^3/x: la monotonía no cubre el 0 excluido (dominio en intervalos)", () => {
    const api = apiQueResponde({
        "Solve(f_1'(x) > 0, x)": "{x = x}",
        "Solve(f_1'(x) < 0, x)": "{}"
    });

    const informe = analizarMonotonia(api, crearFuncionNormal("x^3/x"), {
        informeDominio: {
            estado: "resuelto",
            condiciones: ["x < 0", "x > 0"],
            exclusiones: []
        }
    });

    assert.deepEqual(informe.creciente.condiciones, ["x < 0", "x > 0"]);

    const [crece, decrece] = lineasDeMonotonia(informe);

    assert.equal(crece.texto, "Creciente en ℝ - {0}.");
    assert.deepEqual(crece.tramos, [
        { inferior: null, superior: { valor: "0", incluido: false } },
        { inferior: { valor: "0", incluido: false }, superior: null }
    ]);
    assert.equal(decrece, "Sin intervalos de decrecimiento.");
});
