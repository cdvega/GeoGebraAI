import test from "node:test";
import assert from "node:assert/strict";

import {
    interpretarTextoCAS,
    parametrosDeAST,
    renombrarSimbolos
} from "../app/src/presentacion/casTexto.js";

test("interpreta números, símbolos y operaciones", () => {
    assert.deepEqual(interpretarTextoCAS("1"), { tipo: "numero", texto: "1" });
    assert.deepEqual(interpretarTextoCAS("π"), { tipo: "simbolo", nombre: "π" });
    assert.deepEqual(interpretarTextoCAS("x^2"), {
        tipo: "operacion",
        operador: "^",
        operandos: [
            { tipo: "simbolo", nombre: "x" },
            { tipo: "numero", texto: "2" }
        ]
    });
});

test("interpreta la yuxtaposición como producto", () => {
    assert.deepEqual(interpretarTextoCAS("2 π"), {
        tipo: "operacion",
        operador: "*",
        operandos: [
            { tipo: "numero", texto: "2" },
            { tipo: "simbolo", nombre: "π" }
        ]
    });
});

test("interpreta el parámetro entero del CAS", () => {
    const ast = interpretarTextoCAS("k_{1} π + 1 / 2 π");

    assert.equal(ast.tipo, "operacion");
    assert.equal(ast.operador, "+");
    assert.deepEqual(parametrosDeAST(ast), ["k_1"]);

    const segundo = ast.operandos[1];

    assert.equal(segundo.operador, "*");
    assert.equal(segundo.operandos[0].operador, "/");
});

test("detecta varios parámetros", () => {
    assert.deepEqual(
        parametrosDeAST(interpretarTextoCAS("k_{1} π + k_{2}")),
        ["k_1", "k_2"]
    );
});

test("renombra símbolos sin modificar el árbol original", () => {
    const ast = interpretarTextoCAS("k_{1} π");
    const otro = renombrarSimbolos(ast, { k_1: "k" });

    assert.equal(ast.operandos[0].nombre, "k_1");
    assert.equal(otro.operandos[0].nombre, "k");
});

test("devuelve null si no entiende el texto", () => {
    assert.equal(interpretarTextoCAS(""), null);
    assert.equal(interpretarTextoCAS("x = 1"), null);
    assert.equal(interpretarTextoCAS("1 +"), null);
    assert.equal(interpretarTextoCAS("(x"), null);
});

test("interpreta funciones con paréntesis", () => {
    assert.deepEqual(interpretarTextoCAS("sqrt(3)"), {
        tipo: "funcion",
        nombre: "sqrt",
        argumentos: [{ tipo: "numero", texto: "3" }]
    });

    const logaritmo = interpretarTextoCAS("log(2, x)");

    assert.equal(logaritmo.tipo, "funcion");
    assert.equal(logaritmo.nombre, "log");
    assert.equal(logaritmo.argumentos.length, 2);
});

test("interpreta el radical y la función yuxtapuesta", () => {
    assert.deepEqual(interpretarTextoCAS("√3"), {
        tipo: "funcion",
        nombre: "sqrt",
        argumentos: [{ tipo: "numero", texto: "3" }]
    });

    assert.deepEqual(interpretarTextoCAS("sqrt3"), {
        tipo: "funcion",
        nombre: "sqrt",
        argumentos: [{ tipo: "numero", texto: "3" }]
    });

    assert.equal(interpretarTextoCAS("2√3").operador, "*");
});

test("el menos unario envuelve la función", () => {
    const ast = interpretarTextoCAS("-sqrt(3)");

    assert.equal(ast.operador, "-");
    assert.equal(ast.operandos.length, 1);
    assert.equal(ast.operandos[0].nombre, "sqrt");
});

test("los parámetros se detectan y renombran dentro de las funciones", () => {
    const ast = interpretarTextoCAS("sqrt(k_{1})");

    assert.deepEqual(parametrosDeAST(ast), ["k_1"]);

    const otro = renombrarSimbolos(ast, { k_1: "k" });

    assert.equal(otro.argumentos[0].nombre, "k");
});