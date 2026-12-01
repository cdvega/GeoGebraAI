import test from "node:test";
import assert from "node:assert/strict";

import { analizarExpresion } from "../app/src/matematicas/index.js";

function restriccionesDe(texto) {
    return analizarExpresion(texto).restricciones;
}

function resumen(texto) {
    return restriccionesDe(texto).map(restriccion => [
        restriccion.tipo,
        restriccion.condicion,
        restriccion.texto
    ]);
}

test("conserva la discontinuidad evitable de (x^2 - 1)/(x - 1)", () => {
    const expresion = analizarExpresion("(x^2 - 1)/(x - 1)");

    assert.equal(expresion.restricciones.length, 1);

    const [restriccion] = expresion.restricciones;

    assert.equal(restriccion.tipo, "denominador");
    assert.equal(restriccion.condicion, "distinto-de-cero");
    assert.equal(restriccion.texto, "x - 1");
    assert.equal(restriccion.posicion, 13);
    assert.equal(restriccion.imposible, false);
    assert.ok(restriccion.subexpresion, "La restricción conserva la subexpresión.");

    // El AST mantiene la división original: no se ha simplificado.
    assert.equal(expresion.ast.operador, "/");
});

test("detecta denominadores anidados", () => {
    assert.deepEqual(
        restriccionesDe("1/(x - 1) + 2/(x + 1)").map(restriccion => restriccion.texto),
        ["x - 1", "x + 1"]
    );
});

test("descarta las restricciones constantes que se cumplen siempre", () => {
    assert.deepEqual(restriccionesDe("x/2"), []);
    assert.deepEqual(restriccionesDe("sqrt(4)"), []);
    assert.deepEqual(restriccionesDe("1/(2 + 3)"), []);
});

test("detecta raíces, logaritmos, arcos y tangentes", () => {
    assert.deepEqual(resumen("sqrt(x)"), [["radicando", "mayor-o-igual-que-cero", "x"]]);
    assert.deepEqual(resumen("ln(x)"), [["logaritmo", "mayor-que-cero", "x"]]);
    assert.deepEqual(resumen("asin(x)"), [["arco", "en-menos-uno-uno", "x"]]);
    assert.deepEqual(resumen("acos(x)"), [["arco", "en-menos-uno-uno", "x"]]);
    assert.deepEqual(resumen("tan(x)"), [["tangente", "coseno-distinto-de-cero", "x"]]);
});

test("la base del logaritmo solo se comprueba con dos argumentos", () => {
    assert.deepEqual(
        restriccionesDe("log(2, x)").map(restriccion => restriccion.tipo),
        ["logaritmo"]
    );

    assert.deepEqual(
        restriccionesDe("log(a, x)").map(restriccion => restriccion.tipo),
        ["logaritmo", "base-logaritmo", "base-logaritmo"]
    );
});

test("acumula restricciones anidadas", () => {
    assert.deepEqual(
        restriccionesDe("sqrt(ln(x))").map(restriccion => restriccion.tipo),
        ["radicando", "logaritmo"]
    );
});

test("las potencias de exponente no entero restringen la base", () => {
    assert.deepEqual(
        resumen("x^(1/2)"),
        [["potencia", "mayor-o-igual-que-cero", "x"]]
    );

    assert.deepEqual(
        restriccionesDe("x^(3/2)").map(restriccion => restriccion.tipo),
        ["potencia"]
    );

    assert.deepEqual(
        resumen("x^(-1/2)"),
        [["potencia", "mayor-que-cero", "x"]]
    );

    // Índice impar: la raíz es real también para bases negativas.
    assert.deepEqual(restriccionesDe("x^(1/3)"), []);
    assert.deepEqual(restriccionesDe("x^2"), []);
    assert.deepEqual(restriccionesDe("x^a"), []);
});

test("marca como imposibles las restricciones constantes incumplidas", () => {
    const [raiz] = restriccionesDe("sqrt(-1)");
    assert.equal(raiz.imposible, true);

    const [division] = restriccionesDe("1/0");
    assert.equal(division.tipo, "denominador");
    assert.equal(division.imposible, true);

    const [tangente] = restriccionesDe("tan(pi/2)");
    assert.equal(tangente.imposible, true);
});

test("no inventa restricciones donde no las hay", () => {
    assert.deepEqual(restriccionesDe("sin(x) + abs(x) + exp(x)"), []);
});

test("expone las restricciones imposibles como advertencias", () => {
    const conProblema = analizarExpresion("sqrt(-1)");

    assert.equal(conProblema.advertencias.length, 1);
    assert.equal(conProblema.advertencias[0].tipo, "restriccion-imposible");
    assert.match(conProblema.advertencias[0].mensaje, /no se cumple nunca/);

    assert.equal(analizarExpresion("sqrt(x)").advertencias.length, 0);
});

test("las raíces de índice par restringen el radicando", () => {
    assert.deepEqual(
        resumen("raiz(2, x)"),
        [["radicando", "mayor-o-igual-que-cero", "x"]]
    );

    assert.deepEqual(restriccionesDe("raiz(4, x)").map(r => r.tipo), ["radicando"]);
    assert.deepEqual(restriccionesDe("raiz(1.5, x)").map(r => r.tipo), ["radicando"]);
});

test("las raíces de índice impar no restringen el radicando", () => {
    assert.deepEqual(restriccionesDe("raiz(3, x)"), []);
    assert.deepEqual(restriccionesDe("raiz(-3, x)"), []);
});

test("raiz(x) con un solo argumento restringe el radicando como sqrt", () => {
    assert.deepEqual(
        resumen("raiz(x)"),
        [["radicando", "mayor-o-igual-que-cero", "x"]]
    );

    assert.deepEqual(
        resumen("raíz(x)"),
        [["radicando", "mayor-o-igual-que-cero", "x"]]
    );

    const [restriccion] = restriccionesDe("raíz(-1)");
    assert.equal(restriccion.imposible, true);
});

test("el índice de una raíz no puede ser cero", () => {
    const restricciones = restriccionesDe("raiz(0, x)");

    assert.equal(restricciones.length, 1);
    assert.equal(restricciones[0].tipo, "indice");
    assert.equal(restricciones[0].imposible, true);
});

test("registra la condición de índice no nulo con índice variable", () => {
    assert.deepEqual(
        restriccionesDe("raiz(a, x)").map(r => [r.tipo, r.texto]),
        [["indice", "a"]]
    );
});
