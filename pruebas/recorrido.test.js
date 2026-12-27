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

test("un recorrido con familias no lleva estructura para resaltar", () => {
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

    assert.equal(lineas[0].recorrido, undefined);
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
