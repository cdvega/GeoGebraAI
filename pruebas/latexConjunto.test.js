import test from "node:test";
import assert from "node:assert/strict";

import {
    latexDeConjunto,
    latexDeValorCAS
} from "../app/src/presentacion/latexConjunto.js";

test("escribe los tres tipos de conjunto", () => {
    assert.equal(latexDeConjunto({ tipo: "recta", exclusiones: [] }), "\\mathbb{R}");

    assert.equal(
        latexDeConjunto({
            tipo: "rectaMenosPuntos",
            puntos: ["1"],
            exclusiones: []
        }),
        "\\mathbb{R} \\setminus \\left\\{1\\right\\}"
    );

    assert.equal(
        latexDeConjunto({
            tipo: "intervalos",
            intervalos: [
                {
                    punto: null,
                    inferior: { valor: "0", incluido: true },
                    superior: { valor: "1", incluido: false }
                },
                {
                    punto: null,
                    inferior: { valor: "1", incluido: false },
                    superior: null
                }
            ],
            exclusiones: []
        }),
        "\\left[0, 1\\right) \\cup \\left(1, \\infty\\right)"
    );
});

test("excluye el parámetro entero con k ∈ ℤ", () => {
    const latex = latexDeConjunto({
        tipo: "recta",
        exclusiones: ["k_{1} π + 1 / 2 π"]
    });

    assert.equal(
        latex,
        "\\mathbb{R} \\setminus \\left\\{k\\,\\pi + \\frac{1}{2}\\,\\pi, k \\in \\mathbb{Z}\\right\\}"
    );
});

test("con la familia ya ordenada, el valor va delante de kπ", () => {
    // Es el texto que produce `analisis/conjuntos.js` (`ordenarFamilia`).
    const latex = latexDeConjunto({
        tipo: "recta",
        exclusiones: ["1 / 2 π + k_{1} π"]
    });

    assert.equal(
        latex,
        "\\mathbb{R} \\setminus \\left\\{\\frac{1}{2}\\,\\pi + k\\,\\pi, k \\in \\mathbb{Z}\\right\\}"
    );

    assert.equal(
        latexDeValorCAS("1 / 2 π + k_{1} π", { conParametros: true }),
        "\\frac{1}{2}\\,\\pi + k\\,\\pi, k \\in \\mathbb{Z}"
    );
});

test("mantiene los subíndices si hay varios parámetros", () => {
    const latex = latexDeConjunto({
        tipo: "recta",
        exclusiones: ["k_{1} π", "k_{2} π"]
    });

    assert.ok(latex.includes("k_{1}\\,\\pi"));
    assert.ok(latex.includes("k_{2}\\,\\pi"));
    assert.ok(latex.includes("k_{1}, k_{2} \\in \\mathbb{Z}"));
});

test("añade las exclusiones a un conjunto de intervalos", () => {
    const latex = latexDeConjunto({
        tipo: "intervalos",
        intervalos: [
            {
                punto: null,
                inferior: { valor: "0", incluido: false },
                superior: null
            }
        ],
        exclusiones: ["k_{1} π"]
    });

    assert.equal(
        latex,
        "\\left(0, \\infty\\right) \\setminus \\left\\{k\\,\\pi, k \\in \\mathbb{Z}\\right\\}"
    );
});

test("un valor no interpretable se escribe como texto", () => {
    assert.equal(
        latexDeConjunto({ tipo: "recta", exclusiones: ["x = ?"] }),
        "\\mathbb{R} \\setminus \\left\\{\\text{x = ?}\\right\\}"
    );
});

test("una semirrecta inferior escribe −∞", () => {
    assert.equal(
        latexDeConjunto({
            tipo: "intervalos",
            intervalos: [
                {
                    punto: null,
                    inferior: null,
                    superior: { valor: "-7", incluido: false }
                }
            ],
            exclusiones: []
        }),
        "\\left(-\\infty, -7\\right)"
    );
});

test("las cuatro combinaciones de cotas nulas están completas", () => {
    const conjunto = intervalo => latexDeConjunto({
        tipo: "intervalos",
        intervalos: [intervalo],
        exclusiones: []
    });

    assert.equal(
        conjunto({
            punto: null,
            inferior: { valor: "0", incluido: true },
            superior: null
        }),
        "\\left[0, \\infty\\right)"
    );

    assert.equal(
        conjunto({
            punto: null,
            inferior: null,
            superior: { valor: "3", incluido: false }
        }),
        "\\left(-\\infty, 3\\right)"
    );

    assert.equal(
        conjunto({ punto: null, inferior: null, superior: null }),
        "\\left(-\\infty, \\infty\\right)"
    );
});

test("resuelve una unión con semirrectas y un punto excluido", () => {
    const latex = latexDeConjunto({
        tipo: "intervalos",
        intervalos: [
            {
                punto: null,
                inferior: null,
                superior: { valor: "-7", incluido: false }
            },
            {
                punto: null,
                inferior: { valor: "-7", incluido: false },
                superior: { valor: "-1", incluido: true }
            },
            {
                punto: null,
                inferior: { valor: "2", incluido: true },
                superior: null
            }
        ],
        exclusiones: []
    });

    assert.equal(
        latex,
        "\\left(-\\infty, -7\\right) \\cup \\left(-7, -1\\right] \\cup \\left[2, \\infty\\right)"
    );
});

test("las raíces se escriben como raíces", () => {
    assert.equal(
        latexDeConjunto({
            tipo: "rectaMenosPuntos",
            puntos: ["-sqrt(3)", "sqrt(3)"],
            exclusiones: []
        }),
        "\\mathbb{R} \\setminus \\left\\{-\\sqrt{3}, \\sqrt{3}\\right\\}"
    );
});

test("sin estructura no hay LaTeX", () => {
    assert.equal(latexDeConjunto(null), null);
});