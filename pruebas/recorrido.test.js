import test from "node:test";
import assert from "node:assert/strict";

import {
    crearFuncionATrozos,
    crearFuncionNormal
} from "../app/src/matematicas/index.js";
import { analizarRecorrido } from "../app/src/analisis/recorrido.js";
import { lineasDeRecorrido } from "../app/src/presentacion/recorrido.js";

/** API falsa: responde a las consultas indicadas; el resto, "?". */
function apiQueResponde(respuestas) {
    return {
        setPerspective() {},
        evalCommandCAS: entrada => respuestas[entrada] ?? "?"
    };
}

function dominio({
    condiciones = [],
    exclusiones = [],
    condicionesExcluidas = [],
    estado = "resuelto"
} = {}) {
    return {
        estado,
        condiciones,
        exclusiones,
        condicionesExcluidas,
        conjunto: null,
        sinResolver: []
    };
}

function extremos(lista) {
    return { extremos: lista };
}

test("x^2: recorrido [0, +∞)", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "∞",
        "Limit(f_1, ∞)": "∞"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("x^2"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([{ x: "0", y: "0", tipo: "minimo" }])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[0, +∞)");
    assert.deepEqual(lineasDeRecorrido(informe), [{
        latex: "\\text{Recorrido: } \\left[0, \\infty\\right)",
        texto: "Recorrido: [0, +∞)",
        recorrido: informe.estructura
    }]);
});

test("1/x: recorrido ℝ − {0}", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "0",
        "LimitBelow(f_1, 0)": "-∞",
        "LimitAbove(f_1, 0)": "∞",
        "Limit(f_1, ∞)": "0"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("1/x"), {
        informeDominio: dominio({ condiciones: ["x < 0", "x > 0"] }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.estructura.tipo, "rectaMenosPuntos");
    assert.equal(informe.conjunto, "ℝ - {0}");
});

test("x^3/3 - x: recorrido ℝ", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "-∞",
        "Limit(f_1, ∞)": "∞"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("x^3/3 - x"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([
            { x: "-1", y: "2 / 3", tipo: "maximo" },
            { x: "1", y: "-2 / 3", tipo: "minimo" }
        ])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.estructura.tipo, "recta");
    assert.equal(informe.conjunto, "ℝ");
});

test("sqrt(x): recorrido [0, +∞) con el 0 alcanzado", () => {
    const api = apiQueResponde({
        "LimitAbove(f_1, 0)": "0",
        "Limit(f_1, ∞)": "∞",
        "f_1(0)": "0"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sqrt(x)"), {
        informeDominio: dominio({ condiciones: ["x ≥ 0"] }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[0, +∞)");
});

test("ln(x): recorrido ℝ", () => {
    const api = apiQueResponde({
        "LimitAbove(f_1, 0)": "-∞",
        "Limit(f_1, ∞)": "∞"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("ln(x)"), {
        informeDominio: dominio({ condiciones: ["x > 0"] }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "ℝ");
});

test("una función a trozos queda indeterminada por ahora", () => {
    const informe = analizarRecorrido(apiQueResponde({}), { tipo: "trozos" }, {});

    assert.equal(informe.estado, "indeterminado");
    assert.deepEqual(lineasDeRecorrido(informe), ["Recorrido: indeterminado."]);
});

test("si un límite no se puede usar, el recorrido es parcial", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "∞",
        "Limit(f_1, ∞)": "?"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("x^2"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([{ x: "0", y: "0", tipo: "minimo" }])
    });

    assert.equal(informe.estado, "indeterminado");
});

test("sin CAS disponible no se consulta nada", () => {
    const informe = analizarRecorrido({}, crearFuncionNormal("x^2"), {
        informeDominio: dominio({ estado: "sin-restricciones" })
    });

    assert.equal(informe.estado, "no-disponible");
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: sin datos (el CAS no está disponible)."
    ]);
});

test("una función periódica (sin límite en ±∞) indica recorrido no calculable", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "?",
        "Limit(f_1, ∞)": "?"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(x)"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "periodica");
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (función periódica u oscilante)."
    ]);
});

function periodo(periodoFundamental) {
    return { estado: "ok", periodo: periodoFundamental, advertencias: [] };
}

test("sen(x) con periodo 2π: recorrido [−1, 1]", () => {
    const api = apiQueResponde({
        "Extremum(f_1, 0, (2 π))": "{(π / 2, 1), (3π / 2, -1)}",
        "f_1(0)": "0",
        "Min(f_1, 0, (2 π))": "(3π / 2, -1)",
        "Max(f_1, 0, (2 π))": "(π / 2, 1)",
        "Min({1, -1, 0})": "-1",
        "Max({1, -1, 0})": "1"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(x)"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.estructura.tipo, "intervalos");
    assert.equal(informe.conjunto, "[-1, 1]");
    assert.deepEqual(lineasDeRecorrido(informe), [{
        latex: "\\text{Recorrido: } \\left[-1, 1\\right]",
        texto: "Recorrido: [-1, 1]",
        recorrido: informe.estructura
    }]);
});

test("2·sen(x) + 1 con periodo 2π: recorrido [−1, 3]", () => {
    const api = apiQueResponde({
        "Extremum(f_1, 0, (2 π))": "{(π / 2, 3), (3π / 2, -1)}",
        "f_1(0)": "1",
        "Min(f_1, 0, (2 π))": "(3π / 2, -1)",
        "Max(f_1, 0, (2 π))": "(π / 2, 3)",
        "Min({3, -1, 1})": "-1",
        "Max({3, -1, 1})": "3"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("2*sen(x) + 1"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[-1, 3]");
});

test("sen(x)^2 con periodo π: el máximo del borde entra por f(0)", () => {
    const api = apiQueResponde({
        "Extremum(f_1, 0, (π))": "{(1 / 2 π, 1)}",
        "f_1(0)": "0",
        "Min(f_1, 0, (π))": "(0, 0)",
        "Max(f_1, 0, (π))": "(1 / 2 π, 1)",
        "Min({1, 0})": "0",
        "Max({1, 0})": "1"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sen(x)^2"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[0, 1]");
});

test("las cotas simbólicas se ordenan en el CAS y se escriben exactas", () => {
    const api = apiQueResponde({
        "Extremum(f_1, 0, (2 π))": "{(π / 2, sqrt(3)), (3π / 2, -sqrt(3))}",
        "f_1(0)": "0",
        "Min({sqrt(3), -sqrt(3), 0})": "-sqrt(3)",
        "Max({sqrt(3), -sqrt(3), 0})": "sqrt(3)"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(x)"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[-sqrt(3), sqrt(3)]");
    assert.deepEqual(lineasDeRecorrido(informe), [{
        latex: "\\text{Recorrido: } \\left[-\\sqrt{3}, \\sqrt{3}\\right]",
        texto: "Recorrido: [-sqrt(3), sqrt(3)]",
        recorrido: informe.estructura
    }]);
});

test("si Extremum viene vacío se usan las cotas de intervalo y queda parcial", () => {
    const api = apiQueResponde({
        "Extremum(f_1, 0, (2 π))": "{}",
        "Assume(0 < x < (2 π), Extremum(f_1))": "{}",
        "f_1(0)": "0",
        "Min(f_1, 0, (2 π))": "(3π / 2, -1)",
        "Max(f_1, 0, (2 π))": "(π / 2, 1)",
        "Min({0, -1, 1})": "-1",
        "Max({0, -1, 1})": "1"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(x)"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "parcial");
    assert.equal(informe.conjunto, "[-1, 1]");
});

test("con periodo pero sin datos del CAS el recorrido sigue sin ser calculable", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "?",
        "Limit(f_1, ∞)": "?"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(x)"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "periodica");
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (función periódica u oscilante)."
    ]);
});

test("una periódica con discontinuidades y sin polos localizables sigue sin ser calculable", () => {
    const api = apiQueResponde({});

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(x)"), {
        informeDominio: dominio({ exclusiones: ["k_{1} π + 1 / 2 π"] }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "periodica");
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (función periódica u oscilante)."
    ]);
});

/** Respuestas del CAS para `tan(x)` sobre la vuelta `[0, π]` con el polo π/2. */
function respuestasDeTangente(limitePorLaDerecha) {
    return {
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "Solve((0 ≤ x ≤ π) ∧ (x = 1 / 2 π), x)": "{x = 1 / 2 π}",
        "LimitAbove(f_1, 0)": "0",
        "f_1(0)": "0",
        "LimitBelow(f_1, 1 / 2 π)": "∞",
        "Extremum(f_1, (0), (1 / 2 π))": "{}",
        "LimitAbove(f_1, 1 / 2 π)": limitePorLaDerecha,
        "LimitBelow(f_1, π)": "0",
        "f_1(π)": "0",
        "Extremum(f_1, (1 / 2 π), (π))": "{}"
    };
}

function dominioDeTangente() {
    return dominio({
        exclusiones: ["k_{1} π + 1 / 2 π"],
        condicionesExcluidas: ["cos(x) = 0"]
    });
}

test("tan(x): recorrido ℝ (los dos trozos de la vuelta se unen)", () => {
    const api = apiQueResponde(respuestasDeTangente("-∞"));

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(x)"), {
        informeDominio: dominioDeTangente(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.estructura.tipo, "recta");
    assert.equal(informe.conjunto, "ℝ");
    assert.deepEqual(lineasDeRecorrido(informe), [{
        latex: "\\text{Recorrido: } \\mathbb{R}",
        texto: "Recorrido: ℝ",
        recorrido: informe.estructura
    }]);
});

test("un recorrido con familias en las cotas no lleva estructura para resaltar", () => {
    const lineas = lineasDeRecorrido({
        estado: "ok",
        estructura: {
            tipo: "intervalos",
            intervalos: [{
                punto: null,
                inferior: { valor: "k_{1} π", incluido: true },
                superior: { valor: "2", incluido: false }
            }],
            exclusiones: []
        },
        conjunto: "[k_{1} π, 2)"
    });

    assert.equal(lineas[0].recorrido, undefined);
    assert.equal(lineas[0].texto, "Recorrido: [k_{1} π, 2)");
});

test("un recorrido con una exclusión en familia sí se puede resaltar", () => {
    const lineas = lineasDeRecorrido({
        estado: "ok",
        estructura: {
            tipo: "recta",
            intervalos: [],
            puntos: [],
            exclusiones: ["k_{1} π"]
        },
        conjunto: "ℝ - {k_{1} π}"
    });

    assert.equal(lineas[0].recorrido.tipo, "recta");
    assert.equal(lineas[0].texto, "Recorrido: ℝ - {k_{1} π}");
});

test("tan(x)^2: recorrido [0, +∞)", () => {
    const api = apiQueResponde(respuestasDeTangente("∞"));

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(x)^2"), {
        informeDominio: dominioDeTangente(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[0, +∞)");
});

test("con varios polos la vuelta se parte en tres trozos, en orden", () => {
    const api = apiQueResponde({
        "Solve((cos(2 * x) = 0) ∧ (0 < x < π), x)": "{x = 3 / 4 π, x = 1 / 4 π}",
        "Solve((0 ≤ x ≤ π) ∧ (x = 3 / 4 π), x)": "{x = 3 / 4 π}",
        "Solve((0 ≤ x < 3 / 4 π) ∧ (x = 1 / 4 π), x)": "{x = 1 / 4 π}",
        "Solve((3 / 4 π < x ≤ π) ∧ (x = 1 / 4 π), x)": "{}",
        "LimitAbove(f_1, 0)": "-∞",
        "f_1(0)": "0",
        "LimitBelow(f_1, 1 / 4 π)": "0",
        "Extremum(f_1, (0), (1 / 4 π))": "{}",
        "LimitAbove(f_1, 1 / 4 π)": "1",
        "LimitBelow(f_1, 3 / 4 π)": "2",
        "Extremum(f_1, (1 / 4 π), (3 / 4 π))": "{}",
        "LimitAbove(f_1, 3 / 4 π)": "3",
        "LimitBelow(f_1, π)": "∞",
        "Extremum(f_1, (3 / 4 π), (π))": "{}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(2x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π / 2 + 1 / 4 π"],
            condicionesExcluidas: ["cos(2 * x) = 0"]
        }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "(-∞, 0) ∪ (1, 2) ∪ (3, +∞)");
});

test("si el polo llega como familia no se trocea la vuelta", () => {
    const api = apiQueResponde({
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = k_{1} π + 1 / 2 π}",
        "Solve((cos(x) = 0) ∧ (0 < x < (π)), x)": "{x = k_{1} π + 1 / 2 π}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(x)"), {
        informeDominio: dominioDeTangente(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "periodica");
});

test("un extremo simbólico dentro de un trozo deja el recorrido parcial", () => {
    const api = apiQueResponde({
        ...respuestasDeTangente("-∞"),
        "Extremum(f_1, (0), (1 / 2 π))": "{(1 / 4 π, sqrt(3))}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(x)"), {
        informeDominio: dominioDeTangente(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "parcial");
    assert.equal(informe.conjunto, "ℝ");
});

/** Dominio de una función con polos en kπ (1/sen(x), cos(x)/sen(x)). */
function dominioDeSeno() {
    return dominio({ condiciones: ["x < 0", "0 < x < π", "x > π"] });
}

test("1/sen(x): la vuelta recortada da (-∞, -1] ∪ [1, +∞)", () => {
    const api = apiQueResponde({
        "Solve((x < 0) ∧ (0 ≤ x ≤ 2 π), x)": "{}",
        "Solve((0 < x < π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 < x < π}",
        "Solve((x > π) ∧ (0 ≤ x ≤ 2 π), x)": "{π < x ≤ 2 π}",
        "LimitAbove(f_1, 0)": "∞",
        "LimitBelow(f_1, π)": "∞",
        "Extremum(f_1, (0), (π))": "{(1 / 2 π, 1)}",
        "LimitAbove(f_1, π)": "-∞",
        "LimitBelow(f_1, 2 π)": "-∞",
        "Extremum(f_1, (π), (2 π))": "{(3 / 2 π, -1)}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("1/sen(x)"), {
        informeDominio: dominioDeSeno(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "(-∞, -1] ∪ [1, +∞)");
});

test("1/sen(x) con el dominio en familia (ℝ - {k π}): la vuelta da (-∞, -1] ∪ [1, +∞)", () => {
    // Dominio nuevo (Etapa 1): sin condiciones, con la exclusión en familia y
    // su ecuación en `condicionesExcluidas`; el polo de la vuelta sale de ella.
    const api = apiQueResponde({
        "Solve(((sin(x)) = 0) ∧ (0 < x < 2 π), x)": "{x = π}",
        "Solve((0 ≤ x ≤ 2 π) ∧ (x = π), x)": "{x = π}",
        "LimitAbove(f_1, 0)": "∞",
        "LimitBelow(f_1, π)": "∞",
        "Extremum(f_1, (0), (π))": "{(1 / 2 π, 1)}",
        "LimitAbove(f_1, π)": "-∞",
        "LimitBelow(f_1, 2 π)": "-∞",
        "Extremum(f_1, (π), (2 π))": "{(3 / 2 π, -1)}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("1/sen(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "(-∞, -1] ∪ [1, +∞)");
});

test("cos(x)/sen(x): la vuelta recortada da ℝ", () => {
    const api = apiQueResponde({
        "Solve((x < 0) ∧ (0 ≤ x ≤ 2 π), x)": "{}",
        "Solve((0 < x < π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 < x < π}",
        "Solve((x > π) ∧ (0 ≤ x ≤ 2 π), x)": "{π < x ≤ 2 π}",
        "LimitAbove(f_1, 0)": "∞",
        "LimitBelow(f_1, π)": "-∞",
        "Extremum(f_1, (0), (π))": "{}",
        "LimitAbove(f_1, π)": "∞",
        "LimitBelow(f_1, 2 π)": "-∞",
        "Extremum(f_1, (π), (2 π))": "{}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("cos(x)/sen(x)"), {
        informeDominio: dominioDeSeno(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "ℝ");
});

test("sqrt(sen(x)): recorrido [0, 1] (antes [0, 0])", () => {
    const api = apiQueResponde({
        "Solve((0 ≤ x ≤ π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 ≤ x ≤ π}",
        "LimitAbove(f_1, 0)": "0",
        "f_1(0)": "0",
        "LimitBelow(f_1, π)": "0",
        "f_1(π)": "0",
        "Extremum(f_1, (0), (π))": "{(1 / 2 π, 1)}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sqrt(sen(x))"), {
        informeDominio: dominio({ condiciones: ["0 ≤ x ≤ π"] }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("2 π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[0, 1]");
});

test("1/tan(x): la vuelta con el polo se parte y da ℝ - {0}", () => {
    const api = apiQueResponde({
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "Solve((x < 0) ∧ (0 ≤ x ≤ π), x)": "{}",
        "Solve((0 < x < π) ∧ (0 ≤ x ≤ π), x)": "{0 < x < π}",
        "Solve((0 < x < π) ∧ (x = 1 / 2 π), x)": "{x = 1 / 2 π}",
        "Solve((x > π) ∧ (0 ≤ x ≤ π), x)": "{}",
        "LimitAbove(f_1, 0)": "∞",
        "LimitBelow(f_1, 1 / 2 π)": "0",
        "Extremum(f_1, (0), (1 / 2 π))": "{}",
        "LimitAbove(f_1, 1 / 2 π)": "0",
        "LimitBelow(f_1, π)": "-∞",
        "Extremum(f_1, (1 / 2 π), (π))": "{}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("1/tan(x)"), {
        informeDominio: dominio({
            condiciones: ["x < 0", "0 < x < π", "x > π"],
            exclusiones: ["1 / 2 π + k_{1} π"],
            condicionesExcluidas: ["cos(x) = 0"]
        }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "ℝ - {0}");
});

test("no se resta el polo con ≠ dentro de Solve (Giac pierde el trozo izquierdo)", () => {
    // Comprobado en el applet: `Solve((0 ≤ x ≤ π) ∧ (x ≠ 1 / 2 π), x)` devuelve
    // solo `{π / 2 < x ≤ π}` (pierde `0 ≤ x < π / 2`). El mock responde con esa
    // rareza: si el código volviera a preguntar con `≠`, el recorrido perdería
    // el primer trozo y no sería ℝ.
    const api = apiQueResponde({
        ...respuestasDeTangente("-∞"),
        "Solve((0 ≤ x ≤ π) ∧ (x ≠ 1 / 2 π), x)": "{π / 2 < x ≤ π}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("tan(x)"), {
        informeDominio: dominioDeTangente(),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "ℝ");
});

test("1/tan(x) con un dominio de condiciones acotadas a un periodo (cota escrita π / 2)", () => {
    // El CAS resuelve `Solve(((tan(x)) ≠ 0), x)` como `{π / 2 > x, x > π / 2}`:
    // esa forma ya no llega del dominio (desde la Etapa 1 la restricción se
    // pregunta con la ecuación), pero las condiciones trigonométricas acotadas
    // a un periodo siguen escribiendo la cota como `π / 2`, que es el mismo
    // número que el polo `1 / 2 π`. Se comprueba que la cota se reconoce
    // (Simplify = 0) y que el límite se pide con la forma del polo, ya
    // verificada en el applet.
    const api = apiQueResponde({
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "Solve((x < π / 2) ∧ (0 ≤ x ≤ π), x)": "{0 ≤ x < π / 2}",
        "Solve((x > π / 2) ∧ (0 ≤ x ≤ π), x)": "{π / 2 < x ≤ π}",
        "Solve((0 ≤ x < π / 2) ∧ (x = 1 / 2 π), x)": "{x = 1 / 2 π}",
        "Solve((π / 2 < x ≤ π) ∧ (x = 1 / 2 π), x)": "{x = 1 / 2 π}",
        "Simplify((1 / 2 π) - (π / 2))": "0",
        "LimitAbove(f_1, 0)": "∞",
        "LimitBelow(f_1, 1 / 2 π)": "0",
        "LimitAbove(f_1, 1 / 2 π)": "0",
        "LimitBelow(f_1, π)": "-∞"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("1/tan(x)"), {
        informeDominio: dominio({
            condiciones: ["π / 2 > x", "x > π / 2"],
            exclusiones: ["1 / 2 π + k_{1} π"],
            condicionesExcluidas: ["cos(x) = 0"]
        }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "ℝ - {0}");
});

test("1/tan(x) con el dominio en familias (kπ y π/2 + kπ): la vuelta da ℝ - {0}", () => {
    const api = apiQueResponde({
        "Solve(((tan(x)) = 0) ∧ (0 < x < π), x)": "{}",
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "Solve((0 ≤ x ≤ π) ∧ (x = 1 / 2 π), x)": "{x = 1 / 2 π}",
        "LimitAbove(f_1, 0)": "∞",
        "LimitBelow(f_1, 1 / 2 π)": "0",
        "Extremum(f_1, (0), (1 / 2 π))": "{}",
        "LimitAbove(f_1, 1 / 2 π)": "0",
        "LimitBelow(f_1, π)": "-∞",
        "Extremum(f_1, (1 / 2 π), (π))": "{}"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("1/tan(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π", "1 / 2 π + k_{1} π"],
            condicionesExcluidas: ["(tan(x)) = 0", "cos(x) = 0"]
        }),
        informeExtremos: extremos([]),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "ℝ - {0}");
});

test("atan(x): recorrido (-π/2, π/2) con cotas simbólicas abiertas", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "-1 / 2 π",
        "Limit(f_1, ∞)": "1 / 2 π",
        "Min({-1 / 2 π, 1 / 2 π})": "-1 / 2 π",
        "Max({-1 / 2 π, 1 / 2 π})": "1 / 2 π"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("atan(x)"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "(-1 / 2 π, 1 / 2 π)");
    assert.deepEqual(informe.estructura.intervalos, [{
        punto: null,
        inferior: { valor: "-1 / 2 π", incluido: false },
        superior: { valor: "1 / 2 π", incluido: false }
    }]);
    assert.deepEqual(lineasDeRecorrido(informe), [{
        latex: "\\text{Recorrido: } \\left(\\frac{-1}{2}\\,\\pi, \\frac{1}{2}\\,\\pi\\right)",
        texto: "Recorrido: (-1 / 2 π, 1 / 2 π)",
        recorrido: informe.estructura
    }]);
});

test("asin(x): recorrido [-π/2, π/2] con los extremos alcanzados", () => {
    const api = apiQueResponde({
        "LimitAbove(f_1, -1)": "-1 / 2 π",
        "LimitBelow(f_1, 1)": "1 / 2 π",
        "f_1(-1)": "-1 / 2 π",
        "f_1(1)": "1 / 2 π",
        "Min({-1 / 2 π, 1 / 2 π})": "-1 / 2 π",
        "Max({-1 / 2 π, 1 / 2 π})": "1 / 2 π"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("asin(x)"), {
        informeDominio: dominio({ condiciones: ["-1 ≤ x ≤ 1"] }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[-1 / 2 π, 1 / 2 π]");
    assert.deepEqual(informe.estructura.intervalos, [{
        punto: null,
        inferior: { valor: "-1 / 2 π", incluido: true },
        superior: { valor: "1 / 2 π", incluido: true }
    }]);
});


test("una constante tiene recorrido de un solo valor: {2}", () => {
    const api = apiQueResponde({ "Simplify(2)": "2" });

    const informe = analizarRecorrido(api, crearFuncionNormal("2"), {
        informeDominio: dominio({ estado: "sin-restricciones" }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "{2}");
    assert.deepEqual(informe.estructura.intervalos, [
        { punto: "2", inferior: null, superior: null }
    ]);
    assert.deepEqual(lineasDeRecorrido(informe), [{
        latex: "\\text{Recorrido: } \\left\\{2\\right\\}",
        texto: "Recorrido: {2}",
        recorrido: informe.estructura
    }]);
});

test("a trozos: escalón con salto, recorrido {−1} ∪ {1}", () => {
    const api = apiQueResponde({
        "Simplify(-1)": "-1",
        "Simplify(1)": "1"
    });
    const modelo = crearFuncionATrozos([
        { expresion: "-1", inferior: "", superior: "0", superiorIncluido: false },
        { expresion: "1", inferior: "0", superior: "", inferiorIncluido: true }
    ]);

    const informe = analizarRecorrido(api, modelo, {
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "{-1} ∪ {1}");
    assert.deepEqual(
        informe.estructura.intervalos.map(intervalo => intervalo.punto),
        ["-1", "1"]
    );
});

test("a trozos: x^2 a la izquierda y x a la derecha dan [0, +∞)", () => {
    const api = apiQueResponde({
        "Limit(x ^ 2, -∞)": "∞",
        "LimitBelow(x ^ 2, 0)": "0",
        "LimitAbove(x, 0)": "0",
        "Limit(x, ∞)": "∞"
    });
    const modelo = crearFuncionATrozos([
        { expresion: "x^2", inferior: "", superior: "0", superiorIncluido: false },
        { expresion: "x", inferior: "0", superior: "", inferiorIncluido: true }
    ]);

    const informe = analizarRecorrido(api, modelo, {
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[0, +∞)");
});

test("a trozos: las restricciones del tramo recortan su intervalo", () => {
    const api = apiQueResponde({
        "Solve((x ≥ -1) ∧ (x ≤ 1) ∧ ((x) ≠ 0), x)": "{-1 ≤ x < 0, 0 < x ≤ 1}",
        "LimitAbove(1 / x, -1)": "-1",
        "LimitBelow(1 / x, 0)": "-∞",
        "LimitAbove(1 / x, 0)": "∞",
        "LimitBelow(1 / x, 1)": "1"
    });
    const modelo = crearFuncionATrozos([{
        expresion: "1/x",
        inferior: "-1",
        superior: "1",
        inferiorIncluido: true,
        superiorIncluido: true
    }]);

    const informe = analizarRecorrido(api, modelo, {
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "(-∞, -1] ∪ [1, +∞)");
});

test("a trozos: un tramo con restricciones de tangente deja el recorrido parcial", () => {
    const api = apiQueResponde({
        "Limit(x, -∞)": "-∞",
        "LimitBelow(x, 0)": "0"
    });
    const modelo = crearFuncionATrozos([
        { expresion: "x", inferior: "", superior: "0", superiorIncluido: false },
        { expresion: "tan(x)", inferior: "0", superior: "1" }
    ]);

    const informe = analizarRecorrido(api, modelo, {
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "parcial");
    assert.equal(informe.conjunto, "(-∞, 0)");
    assert.deepEqual(informe.sinResolver, ["restricciones del tramo 2"]);
});

/** API falsa que además responde a `NSolve` con una función. */
function apiConNsolve(respuestas, critico) {
    return {
        setPerspective() {},
        evalCommandCAS(entrada) {
            if (entrada.startsWith("NSolve(")) {
                return critico(entrada);
            }

            return respuestas[entrada] ?? "?";
        }
    };
}

/**
 * API falsa para `x/sin(x)` que además evalúa numéricamente `f_1'` y `f_1`,
 * como hace el CAS: sirve para probar la búsqueda del crítico por bisección.
 */
function apiXSenoSobreSeno(respuestas, { conDerivada = true, simbolica = false } = {}) {
    return {
        setPerspective() {},
        evalCommandCAS(entrada) {
            // `N(<expresión>)` responde siempre con el número.
            const numerica = /^N\((.+)\)$/.exec(entrada);
            const expresion = numerica ? numerica[1] : entrada;
            const exacta = simbolica && !numerica;

            const derivada = /^f_1'\((-?[\d.eE+-]+)\)$/.exec(expresion);

            if (derivada) {
                if (!conDerivada) {
                    return "?";
                }

                const x = Number(derivada[1]);

                return exacta
                    ? `sin(${x}) - ${x} * cos(${x}) / sin(${x})^2`
                    : String(
                        (Math.sin(x) - x * Math.cos(x)) / (Math.sin(x) ** 2)
                    );
            }

            const valor = /^f_1\((-?[\d.eE+-]+)\)$/.exec(expresion);

            if (valor) {
                const x = Number(valor[1]);

                return exacta ? `${x} / sin(${x})` : String(x / Math.sin(x));
            }

            return respuestas[entrada] ?? "?";
        }
    };
}

test("sin(1/x): el recorrido [-1, 1] sale de los puntos críticos (en 0 no hay límite lateral)", () => {
    // El límite lateral en 0 no existe (oscilación esencial): la vía por
    // intervalos falla y se recurre a los críticos `Solve(f_1'(x) = 0, x)`,
    // que dan la familia `2 / (2 k π + π)`. Con k = 0 y k = 1 se obtienen 1 y -1.
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "0",
        "Limit(f_1, ∞)": "0",
        "LimitBelow(f_1, 0)": "?",
        "LimitAbove(f_1, 0)": "?",
        "Solve(f_1'(x) = 0, x)": "{x = 2 / (2 k_{1} π + π)}",
        "Simplify(2 / (2 (0) π + π))": "2 / π",
        "Simplify(2 / (2 (1) π + π))": "2 / (3 π)",
        "f_1(2 / π)": "1",
        "f_1(2 / (3 π))": "-1"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(1/x)"), {
        informeDominio: dominio({ condiciones: ["x < 0", "x > 0"] }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "ok");
    assert.equal(informe.conjunto, "[-1, 1]");
    assert.deepEqual(informe.sinResolver, []);

    const lineas = lineasDeRecorrido(informe);

    assert.equal(lineas.length, 1);
    assert.equal(lineas[0].texto, "Recorrido: [-1, 1]");
    assert.equal(lineas[0].recorrido, informe.estructura);
});

test("sin(1/x) sin puntos críticos: indeterminado con el motivo (límite lateral inexistente)", () => {
    const api = apiQueResponde({
        "Limit(f_1, -∞)": "0",
        "Limit(f_1, ∞)": "0",
        "LimitBelow(f_1, 0)": "?",
        "LimitAbove(f_1, 0)": "?"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("sin(1/x)"), {
        informeDominio: dominio({ condiciones: ["x < 0", "x > 0"] }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "oscilante");
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (el límite lateral no existe en un punto del dominio)."
    ]);
});

/** Respuestas de `x/sin(x)` en los trozos entre -π, 0, π y 2π. */
const RESPUESTAS_X_SENO = {
    // Puntos excluidos: textos exactos de la familia.
    "Simplify((-1) π)": "-π",
    "Simplify((0) π)": "0",
    "Simplify((1) π)": "π",
    "Simplify((2) π)": "2 π",
    // Límites laterales en los polos exactos.
    "LimitAbove(f_1, -π)": "∞",
    "LimitBelow(f_1, 0)": "1",
    "LimitAbove(f_1, 0)": "1",
    "LimitBelow(f_1, π)": "∞",
    "LimitAbove(f_1, π)": "-∞",
    "LimitBelow(f_1, 2 π)": "-∞",
    // Semillas exactas de los tres trozos: (2a + b)/3, (a + b)/2, (a + 2b)/3.
    "Simplify((2 (-π) + (0)) / 3)": "-2 / 3 π",
    "Simplify(((-π) + (0)) / 2)": "-1 / 2 π",
    "Simplify(((-π) + 2 (0)) / 3)": "-1 / 3 π",
    "Simplify((2 (0) + (π)) / 3)": "1 / 3 π",
    "Simplify(((0) + (π)) / 2)": "1 / 2 π",
    "Simplify(((0) + 2 (π)) / 3)": "2 / 3 π",
    "Simplify((2 (π) + (2 π)) / 3)": "4 / 3 π",
    "Simplify(((π) + (2 π)) / 2)": "3 / 2 π",
    "Simplify(((π) + 2 (2 π)) / 3)": "5 / 3 π",
    "f_1(4.4934094579)": "-4.6033388"
};

/**
 * `NSolve(f_1'(x) = 0, x = semilla)`: solo hay crítico en el trozo (π, 2π),
 * cerca de 3π/2 (`tan x = x` → 4.4934…). Responde por la semilla exacta
 * `3 / 2 π` o, si se reintenta, por su número.
 */
function criticoDeXSenoSobreSeno(entrada) {
    if (entrada.includes("3 / 2 π")) {
        return "{x = 4.4934094579}";
    }

    const numero = /x = (-?[\d.]+)\)$/.exec(entrada);

    return numero && Math.abs(Number(numero[1]) - 4.712389) < 0.01
        ? "{x = 4.4934094579}"
        : "?";
}

test("x/sin(x): recorrido aproximado (-∞, -4.60334] ∪ (1, +∞) por trozos entre los ceros del seno", () => {
    // El crítico de (π, 2π) (`tan x = x` → 4.4934…) se localiza por bisección:
    // el CAS no resuelve `f_1'(x) = 0` ni con `NSolve` (`{?}`), pero sí evalúa
    // `f_1'` en puntos numéricos.
    const api = apiXSenoSobreSeno(RESPUESTAS_X_SENO);

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.aproximado, true);
    assert.equal(informe.conjunto, "(-∞, -4.60334] ∪ (1, +∞)");

    const lineas = lineasDeRecorrido(informe);

    assert.equal(lineas.length, 1);
    assert.equal(lineas[0].texto, "Recorrido: (-∞, -4.60334] ∪ (1, +∞) (aprox.)");
    assert.match(lineas[0].latex, /\\text\{ \(aprox\.\)\}$/);
    // Aproximado, pero con cotas numéricas: se puede resaltar sobre el eje Y.
    assert.equal(lineas[0].recorrido.tipo, "intervalos");
});

test("x/sin(x): si el CAS no evalúa `f_1'` en un punto, la derivada se aproxima por diferencias centrales", () => {
    const api = apiXSenoSobreSeno(RESPUESTAS_X_SENO, { conDerivada: false });

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.aproximado, true);
    assert.equal(informe.conjunto, "(-∞, -4.60334] ∪ (1, +∞)");
});

test("x/sin(x): si el CAS deja la evaluación exacta (`4.4 / sin(4.4)`), se pide el número con `N(...)`", () => {
    // Comprobado en el navegador: `f_1(4.4)` y `f_1'(4.4)` no devuelven un
    // decimal, sino la expresión exacta; `N(...)` sí da el número.
    const api = apiXSenoSobreSeno(RESPUESTAS_X_SENO, { simbolica: true });

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.aproximado, true);
    assert.equal(informe.conjunto, "(-∞, -4.60334] ∪ (1, +∞)");
});

test("x/sin(x): si NSolve devuelve varias raíces se prueba la que cae en el trozo", () => {
    const api = apiConNsolve(RESPUESTAS_X_SENO, entrada => {
        if (entrada.includes("3 / 2 π")) {
            // Una raíz fuera del trozo (π, 2π) y la buena.
            return "{x = 1.047, x = 4.4934094579}";
        }

        return "?";
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.aproximado, true);
    assert.equal(informe.conjunto, "(-∞, -4.60334] ∪ (1, +∞)");
});

test("x/sin(x): si un trozo no se concluye no se da un recorrido aproximado a medias", () => {
    // Caso visto en el navegador: sin el crítico de (π, 2π) salía solo
    // «(1, +∞) (aprox.)», comiéndose la parte (-∞, -4.60334]. Ahora la vía
    // entera se descarta y el panel dice por qué no es calculable.
    const api = apiConNsolve(RESPUESTAS_X_SENO, () => "?");

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "familia");
    assert.equal(informe.conjunto, null);
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (el dominio excluye infinitos puntos)."
    ]);
});

test("x/sin(x) sin límites ni críticos: indeterminado con el motivo (dominio con infinitos puntos excluidos)", () => {
    // Solo los puntos excluidos: ni límites laterales ni críticos.
    const api = apiQueResponde({
        "Simplify((-1) π)": "-π",
        "Simplify((0) π)": "0",
        "Simplify((1) π)": "π",
        "Simplify((2) π)": "2 π"
    });

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "familia");
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (el dominio excluye infinitos puntos)."
    ]);
});

test("x/sin(x): un límite lateral numéricamente absurdo se descarta y no se inventa el recorrido", () => {
    // Síntoma de un polo tomado por un punto cercano: `LimitAbove(f_1, -π)`
    // devolviendo ~1e15 en vez de ∞. Ese número no es una cota: sin los dos
    // límites, el trozo no es concluyente y el recorrido queda sin calcular.
    const api = apiConNsolve({
        ...RESPUESTAS_X_SENO,
        "LimitAbove(f_1, -π)": "8e14",
        "LimitBelow(f_1, 0)": "8e14",
        "LimitAbove(f_1, 0)": "8e14",
        "LimitBelow(f_1, π)": "8e14",
        "LimitAbove(f_1, π)": "-8e14",
        "LimitBelow(f_1, 2 π)": "-8e14"
    }, criticoDeXSenoSobreSeno);

    const informe = analizarRecorrido(api, crearFuncionNormal("x/sin(x)"), {
        informeDominio: dominio({
            exclusiones: ["k_{1} π"],
            condicionesExcluidas: ["(sin(x)) = 0"]
        }),
        informeExtremos: extremos([])
    });

    assert.equal(informe.estado, "indeterminado");
    assert.equal(informe.detalle, "familia");
    assert.equal(informe.conjunto, null);
    assert.deepEqual(lineasDeRecorrido(informe), [
        "Recorrido: no calculable (el dominio excluye infinitos puntos)."
    ]);
});
