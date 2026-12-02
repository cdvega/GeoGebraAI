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