import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarAnterior,
    insertarTexto
} from "../app/src/presentacion/insercion.js";

test("inserta al final", () => {
    assert.deepEqual(insertarTexto("2x", 2, 2, "^2"), {
        valor: "2x^2",
        cursor: 4
    });
});

test("inserta en medio", () => {
    assert.deepEqual(insertarTexto("sin()", 4, 4, "x"), {
        valor: "sin(x)",
        cursor: 5
    });
});

test("sustituye la selección", () => {
    assert.deepEqual(insertarTexto("sin(x)", 0, 3, "cos"), {
        valor: "cos(x)",
        cursor: 3
    });
});

test("borra el carácter anterior al cursor", () => {
    assert.deepEqual(borrarAnterior("2x^", 3, 3), {
        valor: "2x",
        cursor: 2
    });
});

test("borra la selección", () => {
    assert.deepEqual(borrarAnterior("2x^2", 1, 4), {
        valor: "2",
        cursor: 1
    });
});

test("no borra nada si el cursor está al principio", () => {
    assert.deepEqual(borrarAnterior("2x", 0, 0), {
        valor: "2x",
        cursor: 0
    });
});