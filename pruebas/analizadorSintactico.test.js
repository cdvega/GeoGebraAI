import test from "node:test";
import assert from "node:assert/strict";

import {
    ErrorExpresion,
    TIPOS_ERROR,
    interpretarExpresion,
    textoDeAST,
    tokenizar
} from "../app/src/matematicas/index.js";

function texto(expresion) {
    return textoDeAST(interpretarExpresion(expresion));
}

function errorDe(expresion) {
    try {
        interpretarExpresion(expresion);
    } catch (error) {
        assert.ok(error instanceof ErrorExpresion, "Se esperaba un ErrorExpresion.");
        return error;
    }

    assert.fail(`Se esperaba un error al interpretar «${expresion}».`);
}

test("respeta la precedencia de los operadores", () => {
    const ast = interpretarExpresion("1 + 2 * 3");

    assert.equal(ast.tipo, "operacion");
    assert.equal(ast.operador, "+");
    assert.equal(ast.operandos[1].operador, "*");
    assert.equal(texto("1 + 2 * 3"), "1 + 2 * 3");
});

test("el menos unario se aplica después de la potencia", () => {
    const ast = interpretarExpresion("-x^2");

    assert.equal(ast.operador, "-");
    assert.equal(ast.operandos.length, 1);
    assert.equal(ast.operandos[0].operador, "^");

    assert.equal(texto("-x^2"), "-x ^ 2");
    assert.equal(texto("(-x)^2"), "(-x) ^ 2");
    assert.equal(texto("2^-1"), "2 ^ (-1)");
});

test("la potencia es asociativa por la derecha", () => {
    const ast = interpretarExpresion("x^2^3");

    assert.equal(ast.operandos[0].nombre, "x");
    assert.equal(ast.operandos[1].operador, "^");
    assert.equal(texto("x^2^3"), "x ^ 2 ^ 3");
});

test("admite multiplicación implícita", () => {
    assert.equal(texto("2x"), "2 * x");
    assert.equal(texto("2(x + 1)"), "2 * (x + 1)");
    assert.equal(texto("(x + 1)(x - 1)"), "(x + 1) * (x - 1)");
    assert.equal(texto("2sin(x)"), "2 * sin(x)");
    assert.equal(texto("x(x + 1)"), "x * (x + 1)");
});

test("conserva los paréntesis necesarios y elimina los superfluos", () => {
    assert.equal(texto("x / (y * z)"), "x / (y * z)");
    assert.equal(texto("x - (y - z)"), "x - (y - z)");
    assert.equal(texto("(x - y) - z"), "x - y - z");
    assert.equal(texto("(x * y) / z"), "x * y / z");
    assert.equal(texto("((((x))))"), "x");
});

test("interpreta funciones con distintos números de argumentos", () => {
    const decimal = interpretarExpresion("log(x)");

    assert.equal(decimal.tipo, "funcion");
    assert.equal(decimal.nombre, "log");
    assert.equal(decimal.argumentos.length, 1);

    const enBase = interpretarExpresion("log(2, x)");

    assert.equal(enBase.argumentos.length, 2);
    assert.equal(texto("log(2, x)"), "log(2, x)");
});

test("admite las constantes pi y π", () => {
    assert.equal(interpretarExpresion("pi").nombre, "pi");
    assert.equal(interpretarExpresion("π").nombre, "π");
    assert.equal(texto("2π"), "2 * π");
});

test("admite el signo menos tipográfico al pegar", () => {
    assert.equal(texto("−x"), "-x");
});

test("registra la posición de los nodos", () => {
    const ast = interpretarExpresion("x + 1");

    assert.equal(ast.operandos[0].posicion, 0);
    assert.equal(ast.operandos[1].posicion, 4);
    assert.equal(ast.operandos[1].texto, "1");
});

test("genera tokens con su posición", () => {
    const tokens = tokenizar("2x + 1");

    assert.deepEqual(tokens.map(token => token.tipo), [
        "numero",
        "identificador",
        "operador",
        "numero",
        "fin"
    ]);
    assert.deepEqual(tokens.map(token => token.posicion), [0, 1, 3, 5, 6]);
});

test("rechaza expresiones vacías", () => {
    const error = errorDe("   ");

    assert.equal(error.tipo, TIPOS_ERROR.SINTACTICO);
    assert.equal(error.posicion, 0);
});

test("rechaza expresiones incompletas", () => {
    assert.equal(errorDe("x +").tipo, TIPOS_ERROR.SINTACTICO);
    assert.equal(errorDe("sin(").tipo, TIPOS_ERROR.SINTACTICO);
    assert.equal(errorDe("(x + 1").tipo, TIPOS_ERROR.SINTACTICO);
});

test("rechaza números mal formados", () => {
    const doblePunto = errorDe("2..3");

    assert.equal(doblePunto.tipo, TIPOS_ERROR.LEXICO);
    assert.equal(doblePunto.posicion, 2);

    assert.equal(errorDe("2.").tipo, TIPOS_ERROR.LEXICO);
});

test("rechaza funciones desconocidas", () => {
    const error = errorDe("seno(x)");

    assert.equal(error.tipo, TIPOS_ERROR.FUNCION_DESCONOCIDA);
    assert.match(error.message, /seno/);
});

test("rechaza un número incorrecto de argumentos", () => {
    assert.equal(errorDe("log(1, 2, 3)").tipo, TIPOS_ERROR.ARGUMENTOS);
    assert.equal(errorDe("sqrt()").tipo, TIPOS_ERROR.ARGUMENTOS);
    assert.equal(errorDe("sin").tipo, TIPOS_ERROR.ARGUMENTOS);
});

test("rechaza el símbolo de infinito dentro de una expresión", () => {
    assert.equal(errorDe("x + ∞").tipo, TIPOS_ERROR.LEXICO);
});

test("rechaza tokens sobrantes", () => {
    assert.equal(errorDe("2 3").tipo, TIPOS_ERROR.SINTACTICO);
    assert.equal(errorDe("x, y").tipo, TIPOS_ERROR.SINTACTICO);
});

test("admite los nombres de funciones en castellano", () => {
    assert.equal(interpretarExpresion("sen(x)").nombre, "sin");
    assert.equal(interpretarExpresion("tg(x)").nombre, "tan");
    assert.equal(interpretarExpresion("arcsen(x)").nombre, "asin");
    assert.equal(interpretarExpresion("arccos(x)").nombre, "acos");
    assert.equal(interpretarExpresion("arctg(x)").nombre, "atan");
    assert.equal(interpretarExpresion("raíz(3, x)").nombre, "raiz");
});

test("los alias producen el nombre canónico", () => {
    assert.equal(texto("sen(2x)"), "sin(2 * x)");
    assert.equal(texto("arcsen(x)"), "asin(x)");
});

test("un alias sin paréntesis sigue necesitando argumentos", () => {
    assert.equal(errorDe("sen").tipo, TIPOS_ERROR.ARGUMENTOS);
});

test("interpreta raíces de cualquier índice", () => {
    const raiz = interpretarExpresion("raiz(3, x)");

    assert.equal(raiz.tipo, "funcion");
    assert.equal(raiz.nombre, "raiz");
    assert.equal(raiz.argumentos.length, 2);
    assert.equal(texto("raiz(3, 8)"), "raiz(3, 8)");
});

test("una raíz con un solo argumento es la raíz cuadrada", () => {
    const raiz = interpretarExpresion("raiz(3)");

    assert.equal(raiz.tipo, "funcion");
    assert.equal(raiz.nombre, "sqrt");
    assert.equal(raiz.argumentos.length, 1);
    assert.equal(texto("raiz(3)"), "sqrt(3)");
    assert.equal(interpretarExpresion("raíz(x)").nombre, "sqrt");
});
