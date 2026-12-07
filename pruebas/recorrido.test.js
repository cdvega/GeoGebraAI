import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarRecorrido } from "../app/src/analisis/recorrido.js";
import { lineasDeRecorrido } from "../app/src/presentacion/recorrido.js";

/** API falsa: responde a las consultas indicadas; el resto, "?". */
function apiQueResponde(respuestas) {
    return {
        setPerspective() {},
        evalCommandCAS: entrada => respuestas[entrada] ?? "?"
    };
}

function dominio({ condiciones = [], exclusiones = [], estado = "resuelto" } = {}) {
    return { estado, condiciones, exclusiones, conjunto: null, sinResolver: [] };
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
        texto: "Recorrido: [0, +∞)"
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
