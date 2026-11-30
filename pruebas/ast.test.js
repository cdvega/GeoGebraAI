import test from "node:test";
import assert from "node:assert/strict";

import {
    analizarExpresion,
    evaluarAST,
    interpretarExpresion,
    sustituirSimbolo,
    textoDeAST
} from "../app/src/matematicas/index.js";

function sustituir(expresion, extremo) {
    return textoDeAST(sustituirSimbolo(
        interpretarExpresion(expresion),
        "x",
        interpretarExpresion(extremo)
    ));
}

test("sustituye la variable por un número", () => {
    assert.equal(sustituir("x^2 + 1", "2"), "2 ^ 2 + 1");
});

test("sustituye por una constante exacta", () => {
    assert.equal(sustituir("sin(x)", "pi/2"), "sin(pi / 2)");
});

test("no toca otros símbolos", () => {
    assert.equal(sustituir("a*x + b", "3"), "a * 3 + b");
});

test("sustituye dentro de funciones anidadas", () => {
    assert.equal(sustituir("sqrt(x) + abs(x - 1)", "4"), "sqrt(4) + abs(4 - 1)");
});

test("el resultado es evaluable", () => {
    const ast = sustituirSimbolo(
        analizarExpresion("(x^2 - 1)/(x - 1)").ast,
        "x",
        interpretarExpresion("3")
    );

    assert.equal(evaluarAST(ast, {}), 4);
});

test("no modifica el árbol original", () => {
    const original = analizarExpresion("x^2");

    sustituirSimbolo(original.ast, "x", interpretarExpresion("5"));

    assert.equal(original.textoCanonico, "x ^ 2");
});
