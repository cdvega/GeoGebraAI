import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarExtremos } from "../app/src/analisis/extremos.js";
import { lineasDeExtremos } from "../app/src/presentacion/extremos.js";
import { interpretarPunto, normalizarPuntos } from "../app/src/analisis/puntos.js";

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

test("interpreta un punto y respeta los paréntesis anidados", () => {
    assert.deepEqual(interpretarPunto("(1, 2)"), { x: "1", y: "2" });
    assert.deepEqual(
        interpretarPunto("((1), (2))"),
        { x: "(1)", y: "(2)" }
    );
    assert.equal(interpretarPunto("1, 2"), null);
    assert.equal(interpretarPunto("(1, 2, 3)"), null);
});

test("normaliza una lista de puntos y conserva los elementos crudos", () => {
    assert.deepEqual(
        normalizarPuntos("{(-1, 2), (1, -2)}"),
        [{ x: "-1", y: "2" }, { x: "1", y: "-2" }]
    );
    assert.deepEqual(normalizarPuntos("{}"), []);
    assert.equal(normalizarPuntos("?"), null);
    assert.deepEqual(normalizarPuntos("{foo}"), [{ crudo: "foo" }]);
});

test("un máximo y un mínimo se clasifican por el signo de f''", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{(-1, 2 / 3), (1, -2 / 3)}",
        "f_1''(-1) > 0": "false",
        "f_1''(-1) < 0": "true",
        "f_1''(1) > 0": "true"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("x^3/3 - x"));

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.extremos, [
        { x: "-1", y: "2 / 3", tipo: "maximo" },
        { x: "1", y: "-2 / 3", tipo: "minimo" }
    ]);
    assert.deepEqual(informe.advertencias, []);
    assert.equal(api.consultas[0], "Extremum(f_1)");
});

test("sin extremos: conjunto vacío", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{}"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("x^2 + 1"));

    assert.equal(informe.estado, "sin-extremos");
    assert.deepEqual(lineasDeExtremos(informe), ["Sin extremos."]);
});

test("si no se puede clasificar, el extremo se muestra sin tipo", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{(2, 4)}"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("x^2 - 4x + 8"));

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.extremos, [{ x: "2", y: "4", tipo: null }]);
    assert.deepEqual(lineasDeExtremos(informe), [{
        latex: "\\text{Extremo en }\\left(2, 4\\right)",
        texto: "Extremo en (2, 4).",
        puntos: [{ x: "2", y: "4" }]
    }]);
});

test("presenta máximo y mínimo con coordenadas exactas", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{(-1, 2 / 3), (1, -2 / 3)}",
        "f_1''(-1) > 0": "false",
        "f_1''(-1) < 0": "true",
        "f_1''(1) > 0": "true"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("x^3/3 - x"));

    assert.deepEqual(lineasDeExtremos(informe), [
        {
            latex: "\\text{Máximo en }\\left(-1, \\frac{2}{3}\\right)",
            texto: "Máximo en (−1, 2 / 3).",
            puntos: [{ x: "-1", y: "2 / 3" }]
        },
        {
            latex: "\\text{Mínimo en }\\left(1, \\frac{-2}{3}\\right)",
            texto: "Mínimo en (1, −2 / 3).",
            puntos: [{ x: "1", y: "-2 / 3" }]
        }
    ]);
});

test("un CAS mudo deja los extremos sin datos", () => {
    const api = apiQueResponde({});

    const informe = analizarExtremos(api, crearFuncionNormal("x^3/3 - x"));

    assert.equal(informe.estado, "parcial");
    assert.deepEqual(informe.extremos, []);
    assert.ok(informe.advertencias.length > 0);
    assert.deepEqual(lineasDeExtremos(informe), ["Extremos: sin datos."]);
});

test("sin CAS disponible no se consulta nada", () => {
    const informe = analizarExtremos({}, crearFuncionNormal("x^2"));

    assert.equal(informe.estado, "no-disponible");
    assert.deepEqual(lineasDeExtremos(informe), [
        "Extremos: sin datos (el CAS no está disponible)."
    ]);
});

test("los extremos periódicos se presentan como familia y no se clasifican", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{(k_{1} π + 1 / 2 π, 1)}"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.extremos, [
        { familia: true, x: "1 / 2 π + k_{1} π", y: "1", tipo: null }
    ]);

    // No se consulta f'' para una familia.
    assert.deepEqual(api.consultas, ["Extremum(f_1)"]);

    const [linea] = lineasDeExtremos(informe);

    assert.equal(typeof linea, "object");
    assert.match(linea.latex, /\\text\{Extremos en \}/);
    assert.match(linea.latex, /k \\in \\mathbb\{Z\}/);
    assert.equal(linea.texto, "Extremos en x = 1 / 2 π + k_{1} π, con f = 1.");
    // La familia se señala en la ventana visible al pulsar la línea.
    assert.deepEqual(linea.puntos, [
        { x: "1 / 2 π + k_{1} π", y: "1", familia: true }
    ]);
});

test("Extremum vacío: se usan los puntos críticos familiares de f'=0", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{}",
        "Solve(f_1'(x) = 0, x)": "{x = k_{1} π + 1 / 2 π}"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "ok");
    // La familia mezcla máximos y mínimos: no tiene una ordenada única.
    assert.deepEqual(informe.extremos, [
        { familia: true, x: "1 / 2 π + k_{1} π", y: null, tipo: null }
    ]);
    assert.ok(api.consultas.includes("Extremum(f_1)"));
    assert.ok(api.consultas.includes("Solve(f_1'(x) = 0, x)"));

    const [linea] = lineasDeExtremos(informe);

    assert.equal(typeof linea, "object");
    assert.match(linea.latex, /\\text\{Extremos en \}/);
    assert.match(linea.latex, /k \\in \\mathbb\{Z\}/);
    assert.equal(linea.texto, "Extremos en x = 1 / 2 π + k_{1} π.");
    // La familia se señala; la ordenada se calculará por punto con f_1(x).
    assert.deepEqual(linea.puntos, [
        { x: "1 / 2 π + k_{1} π", y: null, familia: true }
    ]);
});

test("un punto crítico numérico no se añade como extremo (puede ser inflexión)", () => {
    const api = apiQueResponde({
        "Extremum(f_1)": "{}",
        "Solve(f_1'(x) = 0, x)": "{x = 0}"
    });

    const informe = analizarExtremos(api, crearFuncionNormal("x^3"));

    assert.equal(informe.estado, "sin-extremos");
    assert.deepEqual(informe.extremos, []);
});
