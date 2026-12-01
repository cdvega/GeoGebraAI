import test from "node:test";
import assert from "node:assert/strict";

import {
    analizarExpresion,
    crearFuncionATrozos,
    crearFuncionNormal
} from "../app/src/matematicas/index.js";
import {
    condicionTramo,
    textoFuncion,
    textoGeoGebra
} from "../app/src/geogebra/textoGeoGebra.js";
import { GRADOS, RADIANES } from "../app/src/geogebra/unidadAngular.js";

function texto(expresion, unidadAngular = RADIANES) {
    return textoGeoGebra(
        analizarExpresion(expresion).ast,
        { unidadAngular }
    );
}

test("traduce la expresión con la sintaxis de GeoGebra", () => {
    assert.equal(texto("(x^2 - 1)/(x - 1)"), "(x ^ 2 - 1) / (x - 1)");
    assert.equal(texto("2x"), "2 * x");
    assert.equal(texto("x / (y * z)"), "x / (y * z)");
    assert.equal(texto("abs(x - 1)"), "abs(x - 1)");
    assert.equal(texto("log(2, x)"), "log(2, x)");
    assert.equal(texto("x^(1/3)"), "x ^ (1 / 3)");
});

test("normaliza el símbolo π a pi", () => {
    assert.equal(texto("π * x"), "pi * x");
    assert.equal(texto("sin(π/2)"), "sin(pi / 2)");
});

test("no toca las funciones trigonométricas en radianes", () => {
    assert.equal(texto("sin(2x)"), "sin(2 * x)");
    assert.equal(texto("asin(x)"), "asin(x)");
});

test("convierte las funciones trigonométricas si GeoGebra usa grados", () => {
    assert.equal(texto("sin(x)", GRADOS), "sin(x * 180 / pi)");
    assert.equal(texto("sin(2x)", GRADOS), "sin(2 * x * 180 / pi)");
    assert.equal(texto("sin(x + 1)", GRADOS), "sin((x + 1) * 180 / pi)");
    assert.equal(texto("tan(x)^2", GRADOS), "tan(x * 180 / pi) ^ 2");
    assert.equal(texto("asin(x)", GRADOS), "asin(x) * pi / 180");
    assert.equal(texto("atan(2x)", GRADOS), "atan(2 * x) * pi / 180");
    assert.equal(texto("ln(x)", GRADOS), "ln(x)");
});

test("construye la condición de un intervalo acotado", () => {
    const modelo = crearFuncionATrozos([
        {
            expresion: "x^2",
            inferior: "-2",
            superior: "0",
            superiorIncluido: false
        }
    ]);

    assert.equal(
        condicionTramo(modelo.tramos[0].intervalo),
        "-2 <= x < 0"
    );
});

test("omite la cota infinita en la condición", () => {
    const inferior = crearFuncionATrozos([
        {
            expresion: "1/x",
            inferior: "−∞",
            superior: "0",
            superiorIncluido: false
        }
    ]);

    assert.equal(condicionTramo(inferior.tramos[0].intervalo), "x < 0");

    const superior = crearFuncionATrozos([
        {
            expresion: "sqrt(x)",
            inferior: "0",
            superior: ""
        }
    ]);

    assert.equal(condicionTramo(superior.tramos[0].intervalo), "x >= 0");
});

test("conserva las cotas escritas como constantes exactas", () => {
    const modelo = crearFuncionATrozos([
        { expresion: "sin(x)", inferior: "0", superior: "pi/2" }
    ]);

    assert.equal(condicionTramo(modelo.tramos[0].intervalo), "0 <= x <= pi/2");
});

test("un tramo que cubre toda la recta no necesita condición", () => {
    const modelo = crearFuncionATrozos([
        { expresion: "x^2", inferior: "", superior: "" }
    ]);

    assert.equal(condicionTramo(modelo.tramos[0].intervalo), null);
});

test("traduce una función normal", () => {
    assert.equal(textoFuncion(crearFuncionNormal("x^2 - 1")), "x ^ 2 - 1");
});

test("traduce una función a trozos con If", () => {
    const modelo = crearFuncionATrozos([
        {
            expresion: "x^2 + 1",
            inferior: "-2",
            superior: "0",
            superiorIncluido: false
        },
        {
            expresion: "x - 1",
            inferior: "0",
            superior: "2"
        }
    ]);

    assert.equal(
        textoFuncion(modelo),
        "If(-2 <= x < 0, x ^ 2 + 1, 0 <= x <= 2, x - 1)"
    );
});

test("una función a trozos con un único tramo total prescinde de If", () => {
    const modelo = crearFuncionATrozos([
        { expresion: "x^2", inferior: "", superior: "" }
    ]);

    assert.equal(textoFuncion(modelo), "x ^ 2");
});

test("aplica la conversión angular dentro de los tramos", () => {
    const modelo = crearFuncionATrozos([
        {
            expresion: "sin(x)",
            inferior: "0",
            superior: "pi"
        }
    ]);

    assert.equal(
        textoFuncion(modelo, { unidadAngular: GRADOS }),
        "If(0 <= x <= pi, sin(x * 180 / pi))"
    );
});

test("traduce la raíz de índice n como potencia racional", () => {
    assert.equal(texto("raiz(3, x)"), "x ^ (1 / 3)");
    assert.equal(texto("raiz(a, x)"), "x ^ (1 / a)");
    assert.equal(texto("raiz(3, x + 1)"), "(x + 1) ^ (1 / 3)");
    assert.equal(texto("sqrt(x)"), "sqrt(x)");
});

test("traduce raiz(x) como la raíz cuadrada", () => {
    assert.equal(texto("raiz(x)"), "sqrt(x)");
    assert.equal(texto("raíz(x)"), "sqrt(x)");
    assert.equal(texto("raíz(x + 1)"), "sqrt(x + 1)");
});
