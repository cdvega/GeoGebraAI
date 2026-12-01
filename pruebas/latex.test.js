import test from "node:test";
import assert from "node:assert/strict";

import {
    analizarExpresion,
    crearFuncionATrozos,
    crearFuncionNormal
} from "../app/src/matematicas/index.js";
import {
    filasDe,
    latexDeAST,
    latexDeIntervalo,
    textoLeyenda,
    textoLeyendaEnLinea
} from "../app/src/geogebra/latex.js";

function latex(expresion) {
    return latexDeAST(analizarExpresion(expresion).ast);
}

test("convierte operaciones básicas a LaTeX", () => {
    assert.equal(latex("x^2 - 1"), "x^{2} - 1");
    assert.equal(latex("(x^2 - 1)/(x - 1)"), "\\frac{x^{2} - 1}{x - 1}");
    assert.equal(latex("1/(x^2 - 1)"), "\\frac{1}{x^{2} - 1}");
    assert.equal(latex("x/(y*z)"), "\\frac{x}{y\\,z}");
    assert.equal(latex("(x + 1)^2"), "\\left(x + 1\\right)^{2}");
    assert.equal(latex("-x^2"), "-x^{2}");
});

test("convierte multiplicación implícita y parámetros", () => {
    assert.equal(latex("a*x^2 + b"), "a\\,x^{2} + b");
    assert.equal(latex("2(x + 1)"), "2\\,\\left(x + 1\\right)");
    assert.equal(latex("sin(2x)"), "\\sin\\left(2\\,x\\right)");
    assert.equal(latex("π*x"), "\\pi\\,x");
    assert.equal(latex("pi*x"), "\\pi\\,x");
});

test("convierte las funciones del catálogo", () => {
    assert.equal(latex("sqrt(x)"), "\\sqrt{x}");
    assert.equal(latex("abs(x - 1)"), "\\left|x - 1\\right|");
    assert.equal(latex("exp(-x^2)"), "e^{-x^{2}}");
    assert.equal(latex("ln(x)"), "\\ln\\left(x\\right)");
    assert.equal(latex("log(2, x)"), "\\log_{2}\\left(x\\right)");
    assert.equal(latex("log(a, x)"), "\\log_{a}\\left(x\\right)");
    assert.equal(latex("tan(x)^2"), "\\tan\\left(x\\right)^{2}");
    assert.equal(latex("x^(1/2)"), "x^{\\frac{1}{2}}");
});

test("construye la leyenda de una función normal con parámetros", () => {
    assert.equal(
        textoLeyenda(crearFuncionNormal("a*x^2 + b"), 1),
        "f_1(x) = a\\,x^{2} + b"
    );
});

test("construye la leyenda de una función a trozos con llaves", () => {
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
        textoLeyenda(modelo, 2),
        "f_2(x) = \\begin{cases} x^{2} + 1 & \\text{si } -2 \\le x < 0 \\\\ x - 1 & \\text{si } 0 \\le x \\le 2 \\end{cases}"
    );

    assert.equal(filasDe(modelo), 2);
});

test("las funciones normales ocupan una sola fila", () => {
    assert.equal(filasDe(crearFuncionNormal("a*x^2 + b")), 1);
});

test("la forma en línea sirve de alternativa a las llaves", () => {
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
        textoLeyendaEnLinea(modelo, 2),
        "f_2(x) = x^{2} + 1\\;\\text{si}\\; -2 \\le x < 0;\\; x - 1\\;\\text{si}\\; 0 \\le x \\le 2"
    );
});

test("convierte las cotas constantes de los tramos", () => {
    const acotada = crearFuncionATrozos([
        { expresion: "sin(x)", inferior: "0", superior: "pi/2" }
    ]);

    assert.equal(
        latexDeIntervalo(acotada.tramos[0].intervalo),
        "0 \\le x \\le \\frac{\\pi}{2}"
    );

    const infinita = crearFuncionATrozos([
        {
            expresion: "1/x",
            inferior: "−∞",
            superior: "0",
            superiorIncluido: false
        }
    ]);

    assert.equal(latexDeIntervalo(infinita.tramos[0].intervalo), "x < 0");
});

test("un tramo que cubre toda la recta no tiene condición", () => {
    const modelo = crearFuncionATrozos([
        { expresion: "x^2", inferior: "", superior: "" }
    ]);

    assert.equal(latexDeIntervalo(modelo.tramos[0].intervalo), null);
    assert.equal(textoLeyenda(modelo, 1), "f_1(x) = x^{2}");
});

test("convierte la raíz de índice n a LaTeX", () => {
    assert.equal(latex("raiz(3, x)"), "\\sqrt[3]{x}");
    assert.equal(latex("raiz(a, x)"), "\\sqrt[a]{x}");
    assert.equal(latex("raiz(3, x^2 + 1)"), "\\sqrt[3]{x^{2} + 1}");
});

test("la leyenda de una raíz usa la llave del índice", () => {
    assert.equal(
        textoLeyenda(crearFuncionNormal("raiz(3, x)"), 1),
        "f_1(x) = \\sqrt[3]{x}"
    );
});

test("convierte raíz(x) a una raíz cuadrada", () => {
    assert.equal(latex("raiz(x)"), "\\sqrt{x}");
    assert.equal(latex("raíz(x^2 + 1)"), "\\sqrt{x^{2} + 1}");
});
