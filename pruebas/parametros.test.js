import test from "node:test";
import assert from "node:assert/strict";

import {
    analizarExpresion,
    ErrorExpresion,
    TIPOS_ERROR
} from "../app/src/matematicas/index.js";

function errorDe(texto, opciones) {
    try {
        analizarExpresion(texto, opciones);
    } catch (error) {
        assert.ok(error instanceof ErrorExpresion, error?.message);
        return error;
    }

    assert.fail("Se esperaba un error de configuración de parámetros.");
}

test("detecta los parámetros en orden de aparición", () => {
    const expresion = analizarExpresion("a*x^2 + b");

    assert.deepEqual(
        expresion.parametros.map(parametro => parametro.nombre),
        ["a", "b"]
    );

    assert.deepEqual(expresion.parametros[0], {
        nombre: "a",
        valor: 1,
        minimo: -5,
        maximo: 5,
        paso: 0.1
    });
});

test("no considera parámetros la variable, las constantes ni las funciones", () => {
    const expresion = analizarExpresion("pi * e * x + sin(x)");

    assert.deepEqual(expresion.parametros, []);
    assert.deepEqual(expresion.constantes, ["pi", "e"]);
});

test("no repite un parámetro que aparece varias veces", () => {
    const expresion = analizarExpresion("a*x + a*x^2 + a");

    assert.deepEqual(expresion.parametros.map(parametro => parametro.nombre), ["a"]);
});

test("permite configurar valor, rango y paso", () => {
    const expresion = analizarExpresion("a*x", {
        parametros: {
            a: { valor: 2, minimo: 0, maximo: 10, paso: 0.5 }
        }
    });

    assert.deepEqual(expresion.parametros[0], {
        nombre: "a",
        valor: 2,
        minimo: 0,
        maximo: 10,
        paso: 0.5
    });
});

test("permite configurar solo algunos campos", () => {
    const expresion = analizarExpresion("a*x", {
        parametros: { a: { valor: 3 } }
    });

    assert.deepEqual(expresion.parametros[0], {
        nombre: "a",
        valor: 3,
        minimo: -5,
        maximo: 5,
        paso: 0.1
    });
});

test("distingue mayúsculas y minúsculas", () => {
    const expresion = analizarExpresion("a*x + A");

    assert.deepEqual(
        expresion.parametros.map(parametro => parametro.nombre),
        ["a", "A"]
    );
});

test("rechaza configuraciones inválidas", () => {
    assert.equal(
        errorDe("a*x", { parametros: { b: {} } }).tipo,
        TIPOS_ERROR.PARAMETROS
    );

    assert.equal(
        errorDe("a*x", { parametros: { a: { minimo: 5, maximo: 5 } } }).tipo,
        TIPOS_ERROR.PARAMETROS
    );

    assert.equal(
        errorDe("a*x", { parametros: { a: { valor: 20 } } }).tipo,
        TIPOS_ERROR.PARAMETROS
    );

    assert.equal(
        errorDe("a*x", { parametros: { a: { paso: 0 } } }).tipo,
        TIPOS_ERROR.PARAMETROS
    );

    assert.equal(
        errorDe("a*x", { parametros: { a: { valor: "dos" } } }).tipo,
        TIPOS_ERROR.PARAMETROS
    );

    assert.equal(
        errorDe("a*x", { parametros: 5 }).tipo,
        TIPOS_ERROR.PARAMETROS
    );
});

test("no permite configurar la variable x como parámetro", () => {
    assert.equal(
        errorDe("x", { parametros: { x: {} } }).tipo,
        TIPOS_ERROR.PARAMETROS
    );
});
