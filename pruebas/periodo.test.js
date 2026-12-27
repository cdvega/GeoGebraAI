import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarPeriodo } from "../app/src/analisis/periodo.js";
import { lineasDePeriodo } from "../app/src/presentacion/periodo.js";

/** API falsa: responde a las consultas indicadas; el resto, "?". */
function apiQueResponde(respuestas) {
    return {
        setPerspective() {},
        evalCommandCAS: entrada => respuestas[entrada] ?? "?"
    };
}

test("sin(x): periodo 2π a partir de la familia T = 2kπ", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + T) = f_1(x), T)": "{T = 2 k_{1} π}",
        "Simplify((2 (1) π) - (2 (0) π))": "2 π"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "2 π");

    assert.deepEqual(lineasDePeriodo(informe), ["Periodo: 2 π."]);
});

test("tan(x): periodo π a partir de la familia T = kπ", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + T) = f_1(x), T)": "{T = k_{1} π}",
        "Simplify(((1) π) - ((0) π))": "π"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("tan(x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "π");
});

test("x^2 no es periódica (soluciones dependientes de x o triviales)", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + T) = f_1(x), T)": "{T = 0, T = -2 x}"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("x^2"));

    assert.notEqual(informe.estado, "ok");
    assert.equal(informe.periodo, null);
    assert.deepEqual(lineasDePeriodo(informe), []);
});

test("una solución única de periodo se acepta tal cual", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + T) = f_1(x), T)": "{T = 2 π}"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("cos(x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "2 π");
});

test("sin CAS no se consulta y no se muestra periodo", () => {
    const informe = analizarPeriodo({}, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "no-disponible");
    assert.deepEqual(lineasDePeriodo(informe), []);
});

test("respuesta directa (2*pi) se acepta y se normaliza a 2 π", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + T) = f_1(x), T)": "2*pi"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "2 π");

    assert.deepEqual(lineasDePeriodo(informe), ["Periodo: 2 π."]);
});

test("usa la expresión explícita f(x + w) cuando la etiqueta no resuelve", () => {
    const api = apiQueResponde({
        "Solve((sin(x + w)) = (sin(x)), w)": "2*pi"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "2 π");
});

test("con varias familias se toma el menor periodo verificado", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + w) = f_1(x), w)": "{w = 2k_{1} π, w = 2k_{2} π + 2 / 3 π}",
        "Simplify((2(1) π) - (2(0) π))": "2 π",
        "Simplify(2(0) π + 2 / 3 π)": "2 / 3 π",
        "Simplify((2(1) π + 2 / 3 π) - (2(0) π + 2 / 3 π))": "2 π",
        "Simplify((2 / 3 π) / π)": "2/3",
        "Simplify((2 π) / π)": "2",
        "Simplify(f_1(x + (2 / 3 π)) - f_1(x))": "0"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("sin(3x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "2 / 3 π");
});

test("descarta una familia que no es periodo (w = 2kπ + π) y toma 2π", () => {
    const api = apiQueResponde({
        "Solve(f_1(x + w) = f_1(x), w)": "{w = 2k_{1} π + π, w = 2k_{2} π}",
        "Simplify(2(0) π + π)": "π",
        "Simplify(2(0) π)": "0",
        "Simplify((2(1) π + π) - (2(0) π + π))": "2 π",
        "Simplify((2(1) π) - (2(0) π))": "2 π",
        "Simplify((π) / π)": "1",
        "Simplify((2 π) / π)": "2",
        "Simplify(f_1(x + (π)) - f_1(x))": "-2 sin(x)",
        "Simplify(f_1(x + (2 π)) - f_1(x))": "0"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("sin(x)"));

    assert.equal(informe.estado, "ok");
    assert.equal(informe.periodo, "2 π");
});

test("una función constante no tiene periodo y no se consulta al CAS", () => {
    const consultas = [];
    const api = {
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);
            return "?";
        }
    };

    const informe = analizarPeriodo(api, crearFuncionNormal("2"));

    assert.equal(informe.estado, "no-periodica");
    assert.equal(informe.periodo, null);
    assert.deepEqual(consultas, []);
    assert.deepEqual(lineasDePeriodo(informe), []);
});

test("la tautología w = w no se acepta como periodo", () => {
    const api = apiQueResponde({
        "Solve((x + w) = (x), w)": "{w = w}",
        "Solve(f_1(x + T) = f_1(x), T)": "{T = T}"
    });

    const informe = analizarPeriodo(api, crearFuncionNormal("x"));

    assert.notEqual(informe.estado, "ok");
    assert.equal(informe.periodo, null);
    assert.deepEqual(lineasDePeriodo(informe), []);
});
