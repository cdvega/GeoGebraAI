import test from "node:test";
import assert from "node:assert/strict";

import { crearModelos } from "../app/src/main.js";

test("convierte una función normal", () => {
    const { modelos, errores } = crearModelos([
        { id: 1, type: "normal", expression: "(x^2 - 1)/(x - 1)" }
    ]);

    assert.deepEqual(errores, []);
    assert.equal(modelos.length, 1);
    assert.equal(modelos[0].id, 1);
    assert.equal(modelos[0].modelo.tipo, "normal");
    assert.equal(modelos[0].modelo.dominio.restricciones[0].texto, "x - 1");
});

test("interpreta raíz(x) como raíz cuadrada con su restricción", () => {
    const { modelos, errores } = crearModelos([
        { id: 1, type: "normal", expression: "raíz(x)" }
    ]);

    assert.deepEqual(errores, []);
    assert.equal(modelos.length, 1);
    assert.equal(modelos[0].modelo.tipo, "normal");
    assert.equal(modelos[0].modelo.dominio.restricciones[0].texto, "x");
});

test("convierte una función a trozos con las claves de la interfaz", () => {
    const { modelos, errores } = crearModelos([
        {
            id: 2,
            type: "piecewise",
            pieces: [
                {
                    expression: "x^2",
                    lower: "-2",
                    upper: "0",
                    lowerClosed: true,
                    upperClosed: false
                },
                {
                    expression: "x",
                    lower: "0",
                    upper: "",
                    lowerClosed: true,
                    upperClosed: true
                }
            ]
        }
    ]);

    assert.deepEqual(errores, []);
    assert.equal(modelos[0].modelo.tipo, "trozos");

    const [primero, segundo] = modelos[0].modelo.tramos;

    assert.equal(primero.expresion.textoOriginal, "x^2");
    assert.equal(primero.intervalo.inferior.valor, -2);
    assert.equal(primero.intervalo.superior.incluido, false);
    assert.equal(segundo.intervalo.superior.valor, Infinity);
    assert.equal(segundo.intervalo.superior.incluido, false);
});

test("exige expresión en todas las funciones", () => {
    const { modelos, errores } = crearModelos([
        { id: 1, type: "normal", expression: "   " },
        { id: 2, type: "normal", expression: "x^2" },
        {
            id: 3,
            type: "piecewise",
            pieces: [{ expression: "", lower: "", upper: "" }]
        }
    ]);

    assert.deepEqual(modelos.map(({ id }) => id), [2]);
    assert.deepEqual(errores.map(({ id }) => id), [1, 3]);
    errores.forEach(({ error }) => assert.match(error.message, /expresión/i));
});

test("devuelve errores asociados al número de función", () => {
    const { modelos, errores } = crearModelos([
        { id: 1, type: "normal", expression: "sin(" },
        { id: 2, type: "normal", expression: "x^2" }
    ]);

    assert.equal(modelos.length, 1);
    assert.equal(errores.length, 1);
    assert.equal(errores[0].id, 1);
    assert.match(errores[0].error.message, /incompleta|paréntesis/i);
});

test("numera las funciones sin identificador por su posición", () => {
    const { modelos } = crearModelos([
        { type: "normal", expression: "x" },
        { type: "normal", expression: "x^2" }
    ]);

    assert.deepEqual(modelos.map(({ id }) => id), [1, 2]);
});

test("tolera una configuración vacía o no válida", () => {
    assert.deepEqual(crearModelos([]), { modelos: [], errores: [] });
    assert.deepEqual(crearModelos(undefined), { modelos: [], errores: [] });
});
