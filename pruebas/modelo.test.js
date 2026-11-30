import test from "node:test";
import assert from "node:assert/strict";

import {
    crearFuncionATrozos,
    crearFuncionNormal,
    ErrorExpresion,
    evaluarFuncion,
    interpretarLimite,
    textoDeAST,
    TIPOS_ERROR
} from "../app/src/matematicas/index.js";

function errorDe(accion) {
    try {
        accion();
    } catch (error) {
        assert.ok(error instanceof ErrorExpresion, error?.message);
        return error;
    }

    assert.fail("Se esperaba un ErrorExpresion.");
}

function aproximadamente(valor, esperado, tolerancia = 1e-12) {
    assert.ok(
        typeof valor === "number" && Math.abs(valor - esperado) <= tolerancia,
        `Se esperaba aproximadamente ${esperado} y se obtuvo ${valor}.`
    );
}

const TRAMOS = [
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
];

test("una función normal conserva su expresión y sus restricciones", () => {
    const funcion = crearFuncionNormal("(x^2 - 1)/(x - 1)");

    assert.equal(funcion.tipo, "normal");
    assert.equal(funcion.expresion.textoOriginal, "(x^2 - 1)/(x - 1)");
    assert.equal(funcion.dominio.tipo, "restringido");
    assert.equal(funcion.dominio.restricciones.length, 1);
    assert.equal(funcion.dominio.restricciones[0].texto, "x - 1");

    assert.equal(evaluarFuncion(funcion, 3), 4);
    assert.equal(evaluarFuncion(funcion, 1), undefined);
    assert.equal(evaluarFuncion(funcion, 0), 1);
});

test("una función normal puede tener parámetros", () => {
    const funcion = crearFuncionNormal("a*x + b");

    assert.deepEqual(
        funcion.expresion.parametros.map(parametro => parametro.nombre),
        ["a", "b"]
    );

    assert.equal(evaluarFuncion(funcion, 2, { a: 3, b: 1 }), 7);
});

test("una función a trozos evalúa cada tramo y respeta las fronteras", () => {
    const funcion = crearFuncionATrozos(TRAMOS);

    assert.equal(funcion.tipo, "trozos");
    assert.equal(funcion.tramos.length, 2);
    assert.equal(funcion.dominio.tipo, "declarado");
    assert.equal(funcion.dominio.intervalos.length, 2);
    assert.deepEqual(funcion.advertencias, []);

    assert.equal(evaluarFuncion(funcion, -2), 5);
    assert.equal(evaluarFuncion(funcion, -1), 2);
    assert.equal(evaluarFuncion(funcion, -2.0001), undefined);
    assert.equal(evaluarFuncion(funcion, 0), -1);
    assert.equal(evaluarFuncion(funcion, 2), 1);
    assert.equal(evaluarFuncion(funcion, 2.5), undefined);
    assert.equal(evaluarFuncion(funcion, Infinity), undefined);
});

test("admite límites infinitos y expresiones constantes", () => {
    const funcion = crearFuncionATrozos([
        {
            expresion: "1/x",
            inferior: "−∞",
            superior: "0",
            superiorIncluido: false,
            inferiorIncluido: true
        },
        {
            expresion: "sqrt(x)",
            inferior: "0",
            superior: ""
        }
    ]);

    assert.equal(funcion.tramos[0].intervalo.inferior.valor, -Infinity);
    assert.equal(funcion.tramos[0].intervalo.inferior.incluido, false);
    assert.equal(funcion.tramos[1].intervalo.superior.valor, Infinity);
    assert.equal(funcion.tramos[1].intervalo.superior.incluido, false);
    assert.deepEqual(funcion.advertencias, []);

    assert.equal(evaluarFuncion(funcion, -2), -0.5);
    assert.equal(evaluarFuncion(funcion, 4), 2);
    assert.equal(evaluarFuncion(funcion, 0), 0);

    const acotada = crearFuncionATrozos([
        { expresion: "sin(x)", inferior: "0", superior: "pi/2" }
    ]);

    aproximadamente(acotada.tramos[0].intervalo.superior.valor, Math.PI / 2);
    aproximadamente(evaluarFuncion(acotada, Math.PI / 2), 1);
});

test("conserva las restricciones de cada tramo con su número de tramo", () => {
    const funcion = crearFuncionATrozos([
        {
            expresion: "(x^2 - 1)/(x - 1)",
            inferior: "0",
            superior: "2"
        }
    ]);

    assert.equal(funcion.dominio.restricciones.length, 1);
    assert.equal(funcion.dominio.restricciones[0].tramo, 1);
    assert.equal(funcion.dominio.restricciones[0].texto, "x - 1");
});

test("rechaza tramos solapados", () => {
    const error = errorDe(() => crearFuncionATrozos([
        { expresion: "x", inferior: "0", superior: "2" },
        { expresion: "x + 1", inferior: "1", superior: "3" }
    ]));

    assert.equal(error.tipo, TIPOS_ERROR.INTERVALO);
    assert.match(error.message, /se solapan/);
});

test("rechaza una frontera incluida en dos tramos", () => {
    const error = errorDe(() => crearFuncionATrozos([
        { expresion: "x", inferior: "0", superior: "1" },
        { expresion: "x + 100", inferior: "1", superior: "2" }
    ]));

    assert.equal(error.tipo, TIPOS_ERROR.INTERVALO);
    assert.match(error.message, /solo puede pertenecer a uno/);
});

test("avisa de los huecos entre tramos", () => {
    const conHueco = crearFuncionATrozos([
        { expresion: "x", inferior: "0", superior: "1" },
        { expresion: "x + 1", inferior: "2", superior: "3" }
    ]);

    assert.deepEqual(
        conHueco.advertencias.map(advertencia => advertencia.tipo),
        ["hueco-entre-tramos"]
    );
});

test("acepta una frontera incluida solo en un tramo", () => {
    const funcion = crearFuncionATrozos([
        { expresion: "x", inferior: "0", superior: "1" },
        {
            expresion: "x + 100",
            inferior: "1",
            superior: "2",
            inferiorIncluido: false
        }
    ]);

    assert.deepEqual(funcion.advertencias, []);
    assert.equal(evaluarFuncion(funcion, 1), 1);
    assert.equal(evaluarFuncion(funcion, 1.5), 101.5);
});

test("propaga las advertencias de las expresiones de cada tramo", () => {
    const funcion = crearFuncionATrozos([
        { expresion: "sqrt(-1)", inferior: "0", superior: "1" }
    ]);

    assert.equal(funcion.advertencias.length, 1);
    assert.equal(funcion.advertencias[0].tramo, 1);
});

test("rechaza intervalos vacíos o invertidos", () => {
    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "2", superior: "1" }
        ])).tipo,
        TIPOS_ERROR.INTERVALO
    );

    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "2", superior: "2" }
        ])).tipo,
        TIPOS_ERROR.INTERVALO
    );

    assert.equal(
        errorDe(() => crearFuncionATrozos([])).tipo,
        TIPOS_ERROR.INTERVALO
    );
});

test("rechaza +∞ abajo y −∞ arriba", () => {
    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "+∞", superior: "" }
        ])).tipo,
        TIPOS_ERROR.LIMITE
    );

    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "", superior: "−∞" }
        ])).tipo,
        TIPOS_ERROR.LIMITE
    );
});

test("rechaza tramos sin expresión", () => {
    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { inferior: "0", superior: "1" }
        ])).tipo,
        TIPOS_ERROR.INTERVALO
    );
});

test("rechaza límites que no son constantes", () => {
    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "x", superior: "1" }
        ])).tipo,
        TIPOS_ERROR.LIMITE
    );

    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "a", superior: "1" }
        ])).tipo,
        TIPOS_ERROR.LIMITE
    );

    assert.equal(
        errorDe(() => crearFuncionATrozos([
            { expresion: "x", inferior: "(", superior: "1" }
        ])).tipo,
        TIPOS_ERROR.LIMITE
    );
});

test("interpretarLimite acepta las formas habituales de infinito", () => {
    assert.equal(interpretarLimite("∞", "superior").valor, Infinity);
    assert.equal(interpretarLimite("+inf", "superior").valor, Infinity);
    assert.equal(interpretarLimite("-∞", "inferior").valor, -Infinity);
    assert.equal(interpretarLimite("−∞", "inferior").valor, -Infinity);
    assert.equal(interpretarLimite("-inf", "inferior").valor, -Infinity);
    assert.equal(interpretarLimite("", "inferior").valor, -Infinity);
    assert.equal(interpretarLimite("", "superior").valor, Infinity);
    assert.equal(interpretarLimite("  -2  ", "inferior").valor, -2);
    aproximadamente(interpretarLimite("pi/2", "superior").valor, Math.PI / 2);
});

test("rechaza +∞ como límite inferior y −∞ como límite superior", () => {
    const inferior = errorDe(() => interpretarLimite("+∞", "inferior"));

    assert.equal(inferior.tipo, TIPOS_ERROR.LIMITE);
    assert.ok(inferior.message.includes("inferior"));
    assert.ok(inferior.message.includes("+∞"));

    const superior = errorDe(() => interpretarLimite("−∞", "superior"));

    assert.equal(superior.tipo, TIPOS_ERROR.LIMITE);
    assert.ok(superior.message.includes("superior"));
    assert.ok(superior.message.includes("−∞"));
});

test("los límites finitos conservan su AST", () => {
    const modelo = crearFuncionATrozos([
        { expresion: "x^2", inferior: "pi/2", superior: "2" }
    ]);

    const { inferior, superior } = modelo.tramos[0].intervalo;

    assert.ok(inferior.ast);
    assert.equal(textoDeAST(inferior.ast), "pi / 2");
    assert.equal(superior.ast.texto, "2");
    assert.equal(interpretarLimite("", "inferior").ast, null);
});
