import test from "node:test";
import assert from "node:assert/strict";

import {
    analizarExpresion,
    aproximarRacional,
    ErrorExpresion,
    evaluarAST,
    FUNCIONES,
    TIPOS_ERROR
} from "../app/src/matematicas/index.js";

function evaluar(texto, ambito = {}) {
    return evaluarAST(analizarExpresion(texto).ast, ambito);
}

function aproximadamente(valor, esperado, tolerancia = 1e-12) {
    assert.ok(
        typeof valor === "number" && Math.abs(valor - esperado) <= tolerancia,
        `Se esperaba aproximadamente ${esperado} y se obtuvo ${valor}.`
    );
}

test("evalúa operaciones y precedencia", () => {
    assert.equal(evaluar("1 + 2 * 3"), 7);
    assert.equal(evaluar("2 ^ 3 ^ 2"), 512);
    assert.equal(evaluar("-2 ^ 2"), -4);
    assert.equal(evaluar("2 ^ -1"), 0.5);
    assert.equal(evaluar("2x", { x: 3 }), 6);
});

test("la discontinuidad evitable se evalúa como no definida", () => {
    assert.equal(evaluar("(x^2 - 1)/(x - 1)", { x: 3 }), 4);
    assert.equal(evaluar("(x^2 - 1)/(x - 1)", { x: 0 }), 1);
    assert.equal(evaluar("(x^2 - 1)/(x - 1)", { x: 1 }), undefined);
});

test("evalúa las funciones del catálogo con semántica de GeoGebra", () => {
    assert.equal(evaluar("log(100)"), 2);
    aproximadamente(evaluar("log(2, 8)"), 3);
    assert.equal(evaluar("ln(e)"), 1);
    assert.equal(evaluar("sqrt(9)"), 3);
    assert.equal(evaluar("abs(-3)"), 3);
    assert.equal(evaluar("exp(0)"), 1);
    aproximadamente(evaluar("sin(pi/2)"), 1);
    aproximadamente(evaluar("cos(0)"), 1);
    aproximadamente(evaluar("atan(1)"), Math.PI / 4);
});

test("devuelve undefined cuando la expresión no está definida", () => {
    assert.equal(evaluar("1/0"), undefined);
    assert.equal(evaluar("sqrt(-1)"), undefined);
    assert.equal(evaluar("ln(0)"), undefined);
    assert.equal(evaluar("ln(-1)"), undefined);
    assert.equal(evaluar("asin(2)"), undefined);
    assert.equal(evaluar("acos(-1.5)"), undefined);
    assert.equal(evaluar("log(1, 5)"), undefined);
    assert.equal(evaluar("log(0, 5)"), undefined);
    assert.equal(evaluar("tan(pi/2)"), undefined);
    assert.equal(evaluar("0 ^ -1"), undefined);
    assert.equal(evaluar("sqrt(-1) + 1"), undefined);
});

test("evalúa la potencia real de base negativa", () => {
    aproximadamente(evaluar("x^(1/3)", { x: -8 }), -2);
    aproximadamente(evaluar("x^(2/3)", { x: -8 }), 4);
    assert.equal(evaluar("x^(1/2)", { x: -8 }), undefined);
    assert.equal(evaluar("x^(3/2)", { x: -8 }), undefined);
    assert.equal(evaluar("x^pi", { x: -2 }), undefined);
    assert.equal(evaluar("x^2", { x: -8 }), 64);
});

test("resuelve parámetros y constantes", () => {
    assert.equal(evaluar("a * x + b", { x: 2, a: 3, b: 1 }), 7);
    assert.equal(evaluar("e"), Math.E);
    assert.equal(evaluar("π"), Math.PI);
});

test("falla si falta el valor de un símbolo", () => {
    try {
        evaluar("a * x", { x: 1 });
        assert.fail("Se esperaba un error por símbolo sin valor.");
    } catch (error) {
        assert.ok(error instanceof ErrorExpresion);
        assert.equal(error.tipo, TIPOS_ERROR.SIMBOLO);
        assert.equal(error.posicion, 0);
    }
});

test("aproxima fracciones sencillas y rechaza irracionales", () => {
    assert.deepEqual(aproximarRacional(1 / 3), { numerador: 1, denominador: 3 });
    assert.deepEqual(aproximarRacional(-0.5), { numerador: -1, denominador: 2 });
    assert.equal(aproximarRacional(Math.PI), null);
    assert.equal(aproximarRacional(Infinity), null);
});

test("evalúa los alias en castellano", () => {
    aproximadamente(evaluar("sen(pi/2)"), 1);
    aproximadamente(evaluar("arctg(1)"), Math.PI / 4);
    aproximadamente(evaluar("arccos(0)"), Math.PI / 2);
    aproximadamente(evaluar("arcsen(1)"), Math.PI / 2);
    aproximadamente(evaluar("tg(0)"), 0);
});

test("evalúa raíces de cualquier índice", () => {
    aproximadamente(evaluar("raiz(3, 8)"), 2);
    aproximadamente(evaluar("raiz(2, 16)"), 4);
    aproximadamente(evaluar("raiz(4, 81)"), 3);
    aproximadamente(evaluar("raiz(3, -8)"), -2);
    aproximadamente(evaluar("raiz(-3, -8)"), -0.5);
    aproximadamente(evaluar("raiz(a, 8)", { a: 3 }), 2);
    aproximadamente(evaluar("raíz(3, 8)"), 2);

    assert.equal(evaluar("raiz(2, -4)"), undefined);
    assert.equal(evaluar("raiz(0, 8)"), undefined);
    assert.equal(evaluar("raiz(1.5, -4)"), undefined);
});

test("raiz(x) es la raíz cuadrada", () => {
    aproximadamente(evaluar("raiz(9)"), 3);
    aproximadamente(evaluar("raíz(16)"), 4);
    aproximadamente(evaluar("raiz(a)", { a: 9 }), 3);
    aproximadamente(evaluar("raíz(a^2 + 1)", { a: 2 }), Math.sqrt(5));

    assert.equal(evaluar("raíz(-4)"), undefined);
});

test("el catálogo evalúa raiz con un argumento como raíz cuadrada", () => {
    aproximadamente(FUNCIONES.raiz.evaluar([25]), 5);
    assert.equal(FUNCIONES.raiz.evaluar([-1]), undefined);
});
