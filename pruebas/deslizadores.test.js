import test from "node:test";
import assert from "node:assert/strict";

import { leerValores } from "../app/src/geogebra/deslizadores.js";

test("lee los valores actuales con getValue", () => {
    const { valores, faltantes } = leerValores(
        { getValue: nombre => ({ a: 2, b: -0.5 })[nombre] },
        ["a", "b"]
    );

    assert.deepEqual([...valores], [["a", 2], ["b", -0.5]]);
    assert.deepEqual(faltantes, []);
});

test("recurre al XML si getValue no devuelve un número", () => {
    const api = {
        getValue: () => undefined,
        getXML: nombre => nombre === "a"
            ? '<element><value val="3.5"/></element>'
            : ""
    };

    const { valores, faltantes } = leerValores(api, ["a", "b"]);

    assert.equal(valores.get("a"), 3.5);
    assert.deepEqual(faltantes, ["b"]);
});

test("no inventa valores que no se pueden leer", () => {
    const { valores, faltantes } = leerValores({}, ["a"]);

    assert.equal(valores.size, 0);
    assert.deepEqual(faltantes, ["a"]);
});
