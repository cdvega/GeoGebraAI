import test from "node:test";
import assert from "node:assert/strict";

import {
    estructurarConjunto,
    formatearConjunto,
    interpretarCondicion,
    ordenarFamilia,
    valorDeSolucion
} from "../app/src/analisis/conjuntos.js";

test("interpreta condiciones con un solo límite", () => {
    assert.deepEqual(interpretarCondicion("x < 1"), {
        punto: null,
        inferior: null,
        superior: { valor: "1", incluido: false }
    });

    assert.deepEqual(interpretarCondicion("x ≥ 0"), {
        punto: null,
        inferior: { valor: "0", incluido: true },
        superior: null
    });

    // Variable a la derecha: el operador se invierte.
    assert.deepEqual(interpretarCondicion("π / 2 > x"), {
        punto: null,
        inferior: null,
        superior: { valor: "π / 2", incluido: false }
    });

    assert.deepEqual(interpretarCondicion("x = 2"), {
        punto: "2",
        inferior: null,
        superior: null
    });
});

test("interpreta condiciones con dos límites", () => {
    assert.deepEqual(interpretarCondicion("-1 ≤ x < 3"), {
        punto: null,
        inferior: { valor: "-1", incluido: true },
        superior: { valor: "3", incluido: false }
    });
});

test("rechaza lo que no entiende", () => {
    assert.equal(interpretarCondicion("cos(x) = 0"), null);
    assert.equal(interpretarCondicion("y < 1"), null);
    assert.equal(interpretarCondicion(""), null);
});

test("una condición que se cumple para todo x es toda la recta", () => {
    const recta = { punto: null, inferior: null, superior: null };

    assert.deepEqual(interpretarCondicion("x = x"), recta);
    assert.deepEqual(interpretarCondicion("x"), recta);
    assert.equal(formatearConjunto(["x = x"]), "ℝ");
    assert.deepEqual(estructurarConjunto(["x = x"]), {
        tipo: "recta",
        exclusiones: []
    });
});

test("extrae el valor de una solución", () => {
    assert.equal(valorDeSolucion("x = k_{1} π + 1 / 2 π"), "1 / 2 π + k_{1} π");
    assert.equal(valorDeSolucion("x = 2"), "2");
    assert.equal(valorDeSolucion("2"), "2");
});

test("escribe el parámetro entero de la familia al final", () => {
    assert.equal(ordenarFamilia("k_{1} π + 1 / 2 π"), "1 / 2 π + k_{1} π");
    assert.equal(ordenarFamilia("k_{1} π"), "k_{1} π");
    assert.equal(ordenarFamilia("2 k_{1} π - π / 6"), "-π / 6 + 2 k_{1} π");
    assert.equal(ordenarFamilia("1 / 2 π + k_{1} π"), "1 / 2 π + k_{1} π");
});

test("ordena familias sin tocar lo que no es una suma", () => {
    // Un producto (o una suma dentro de un producto) se deja tal cual.
    assert.equal(ordenarFamilia("π (2 k_{1} + 1)"), "π (2 k_{1} + 1)");
    // Sin parámetro entero no hay nada que ordenar.
    assert.equal(ordenarFamilia("1 / 2 π"), "1 / 2 π");
    assert.equal(ordenarFamilia("0"), "0");
    // Dos familias: no hay una parte constante que adelantar.
    assert.equal(ordenarFamilia("k_{1} π + k_{2} π"), "k_{1} π + k_{2} π");
    // Solo signos de la parte con parámetro.
    assert.equal(ordenarFamilia("-k_{1} π + 1 / 2 π"), "1 / 2 π - k_{1} π");
});

test("una cota que es familia también se ordena", () => {
    assert.deepEqual(interpretarCondicion("k_{1} π + 1 / 2 π > x"), {
        punto: null,
        inferior: null,
        superior: { valor: "1 / 2 π + k_{1} π", incluido: false }
    });
});

test("formatea intervalos acotados y semirrectas", () => {
    assert.equal(formatearConjunto(["-1 ≤ x < 3"]), "[-1, 3)");
    assert.equal(formatearConjunto(["0 ≤ x ≤ 2"]), "[0, 2]");
    assert.equal(formatearConjunto(["x ≥ 0"]), "[0, +∞)");
    assert.equal(formatearConjunto(["x < 2"]), "(-∞, 2)");
});

test("formatea la recta menos un punto", () => {
    assert.equal(formatearConjunto(["x < 1", "x > 1"]), "ℝ - {1}");
});

test("formatea uniones de intervalos", () => {
    assert.equal(
        formatearConjunto(["0 ≤ x < 1", "x > 1"]),
        "[0, 1) ∪ (1, +∞)"
    );

    assert.equal(
        formatearConjunto(["x ≤ -1", "x ≥ 1"]),
        "(-∞, -1] ∪ [1, +∞)"
    );
});

test("integra las exclusiones en la notación", () => {
    assert.equal(
        formatearConjunto([], ["k_{1} π + 1 / 2 π"]),
        "ℝ - {k_{1} π + 1 / 2 π}"
    );

    assert.equal(
        formatearConjunto(["x > 0"], ["k_{1} π + 1 / 2 π"]),
        "(0, +∞) - {k_{1} π + 1 / 2 π}"
    );

    assert.equal(
        formatearConjunto(["x < 1", "x > 1"], ["2"]),
        "ℝ - {1, 2}"
    );
});

test("devuelve null si una condición no se puede interpretar", () => {
    assert.equal(formatearConjunto(["cos(x) = 0"]), null);
    assert.equal(estructurarConjunto(["cos(x) = 0"]), null);
});

test("un conjunto sin condiciones es la recta real", () => {
    assert.equal(formatearConjunto([]), "ℝ");
    assert.deepEqual(estructurarConjunto([]), {
        tipo: "recta",
        exclusiones: []
    });
});

test("estructura el conjunto para representarlo", () => {
    assert.deepEqual(estructurarConjunto(["x ≥ 0"]), {
        tipo: "intervalos",
        intervalos: [
            {
                punto: null,
                inferior: { valor: "0", incluido: true },
                superior: null
            }
        ],
        exclusiones: []
    });

    assert.deepEqual(estructurarConjunto(["x < 1", "x > 1"]), {
        tipo: "rectaMenosPuntos",
        puntos: ["1"],
        exclusiones: []
    });

    assert.deepEqual(estructurarConjunto(["x ≥ 0"], ["k_{1} π"]), {
        tipo: "intervalos",
        intervalos: [
            {
                punto: null,
                inferior: { valor: "0", incluido: true },
                superior: null
            }
        ],
        exclusiones: ["k_{1} π"]
    });
});

test("fusiona intervalos contiguos", () => {
    assert.equal(formatearConjunto(["0 ≤ x < 2", "x ≥ 2"]), "[0, +∞)");
    assert.equal(formatearConjunto(["x < 1", "x ≥ 1"]), "ℝ");
    assert.equal(
        formatearConjunto(["x < 0", "x ≥ 2"]),
        "(-∞, 0) ∪ [2, +∞)"
    );
});
