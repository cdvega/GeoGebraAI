import test from "node:test";
import assert from "node:assert/strict";

import { lineaParametros } from "../app/src/presentacion/parametros.js";

test("escribe los parámetros en orden", () => {
    assert.equal(
        lineaParametros(new Map([["a", 2], ["b", -1]])),
        "Parámetros: a = 2; b = −1"
    );
});

test("redondea el ruido de coma flotante", () => {
    assert.equal(
        lineaParametros(new Map([["a", 1.7000000000000002]])),
        "Parámetros: a = 1.7"
    );
});

test("sin valores no hay línea", () => {
    assert.equal(lineaParametros(new Map()), null);
});

test("ignora valores no finitos", () => {
    assert.equal(
        lineaParametros(new Map([["a", NaN]])),
        null
    );
});
