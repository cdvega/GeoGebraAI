import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarCortes } from "../app/src/analisis/cortes.js";
import { lineasDeCortes } from "../app/src/presentacion/cortes.js";

/** API falsa: responde a las consultas indicadas y anota las que recibe. */
function apiQueResponde(respuestas) {
    const consultas = [];

    return {
        consultas,
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);

            return Object.hasOwn(respuestas, entrada)
                ? respuestas[entrada]
                : "?";
        }
    };
}

function informeDe(texto, respuestas) {
    const api = apiQueResponde(respuestas);
    const informe = analizarCortes(api, crearFuncionNormal(texto));

    return { api, informe };
}

test("dos raíces reales y corte con el eje y", () => {
    const { api, informe } = informeDe("x^2 - 1", {
        "Solve(f_1(x) = 0, x)": "{x = -1, x = 1}",
        "f_1(0)": "-1"
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.cortesX, ["-1", "1"]);
    assert.equal(informe.corteY, "-1");
    assert.deepEqual(informe.advertencias, []);
    assert.deepEqual(api.consultas, ["Solve(f_1(x) = 0, x)", "f_1(0)"]);
});

test("una sola raíz se escribe en singular", () => {
    const { informe } = informeDe("x^2", {
        "Solve(f_1(x) = 0, x)": "{x = 0}",
        "f_1(0)": "0"
    });

    assert.deepEqual(informe.cortesX, ["0"]);

    assert.deepEqual(lineasDeCortes(informe), [
        {
            latex: "\\text{Corte con el eje x: } x = 0",
            texto: "Corte con el eje x: x = 0.",
            puntos: [{ x: "0", y: "0" }]
        },
        {
            latex: "\\text{Corte con el eje y: } \\left(0, 0\\right)",
            texto: "Corte con el eje y: (0, 0).",
            puntos: [{ x: "0", y: "0" }]
        }
    ]);
});

test("sin raíces reales: conjunto vacío", () => {
    const { informe } = informeDe("x^2 + 1", {
        "Solve(f_1(x) = 0, x)": "{}",
        "f_1(0)": "1"
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.cortesX, []);
    assert.equal(informe.corteY, "1");
    assert.deepEqual(lineasDeCortes(informe), [
        "Sin cortes con el eje x.",
        {
            latex: "\\text{Corte con el eje y: } \\left(0, 1\\right)",
            texto: "Corte con el eje y: (0, 1).",
            puntos: [{ x: "0", y: "1" }]
        }
    ]);
});

test("una función no definida en 0 no tiene corte con el eje y", () => {
    const { informe } = informeDe("1/x", {
        "Solve(f_1(x) = 0, x)": "{}",
        "f_1(0)": "?"
    });

    assert.equal(informe.corteY, null);
    assert.equal(informe.corteYEstado, "indeterminado");
    assert.deepEqual(lineasDeCortes(informe), [
        "Sin cortes con el eje x.",
        "Sin corte con el eje y (la función no está definida en x = 0)."
    ]);
});

test("ln(x): f_1(0) = -∞ no es un corte con el eje y", () => {
    const { informe } = informeDe("ln(x)", {
        "Solve(f_1(x) = 0, x)": "{x = 1}",
        "f_1(0)": "-∞"
    });

    assert.equal(informe.corteY, null);
    assert.equal(informe.corteYEstado, "indeterminado");
    assert.equal(informe.estado, "parcial");

    const [cortesX, corteY] = lineasDeCortes(informe);

    assert.deepEqual(cortesX, {
        latex: "\\text{Corte con el eje x: } x = 1",
        texto: "Corte con el eje x: x = 1.",
        puntos: [{ x: "1", y: "0" }]
    });
    assert.equal(corteY, "Sin corte con el eje y (la función no está definida en x = 0).");
});

test("1/x^2: f_1(0) = ∞ tampoco es un corte con el eje y", () => {
    const { informe } = informeDe("1/x^2", {
        "Solve(f_1(x) = 0, x)": "{}",
        "f_1(0)": "∞"
    });

    assert.equal(informe.corteY, null);
    assert.equal(informe.corteYEstado, "indeterminado");
    assert.deepEqual(lineasDeCortes(informe), [
        "Sin cortes con el eje x.",
        "Sin corte con el eje y (la función no está definida en x = 0)."
    ]);
});

test("un CAS mudo deja los cortes indeterminados sin inventar valores", () => {
    const { informe } = informeDe("sqrt(x)", {});

    assert.equal(informe.estado, "parcial");
    assert.equal(informe.cortesXEstado, "indeterminado");
    assert.equal(informe.corteYEstado, "indeterminado");
    assert.deepEqual(informe.cortesX, []);
    assert.equal(informe.corteY, null);
    assert.ok(informe.advertencias.length > 0);

    assert.deepEqual(lineasDeCortes(informe), [
        "Cortes con el eje x: indeterminados.",
        "Sin corte con el eje y (la función no está definida en x = 0)."
    ]);
});

test("sin CAS disponible no se consulta nada", () => {
    const informe = analizarCortes({}, crearFuncionNormal("x^2 - 1"));

    assert.equal(informe.estado, "no-disponible");
    assert.deepEqual(lineasDeCortes(informe), [
        "Cortes: sin datos (el CAS no está disponible)."
    ]);
});

test("las raíces irracionales se dibujan como raíces", () => {
    const { informe } = informeDe("x^2 - 3", {
        "Solve(f_1(x) = 0, x)": "{x = -sqrt(3), x = sqrt(3)}",
        "f_1(0)": "-3"
    });

    const [cortesX, corteY] = lineasDeCortes(informe);

    assert.deepEqual(cortesX, {
        latex: "\\text{Cortes con el eje x: } x = -\\sqrt{3}, x = \\sqrt{3}",
        texto: "Cortes con el eje x: x = −sqrt(3); x = sqrt(3).",
        puntos: [{ x: "-sqrt(3)", y: "0" }, { x: "sqrt(3)", y: "0" }]
    });
    assert.deepEqual(corteY, {
        latex: "\\text{Corte con el eje y: } \\left(0, -3\\right)",
        texto: "Corte con el eje y: (0, −3).",
        puntos: [{ x: "0", y: "-3" }]
    });
});

test("las familias con k se presentan en LaTeX", () => {
    const { informe } = informeDe("tan(x)", {
        "Solve(f_1(x) = 0, x)": "{x = k_{1} π}",
        "f_1(0)": "0"
    });

    const [linea] = lineasDeCortes(informe);

    assert.equal(typeof linea, "object");
    assert.match(linea.latex, /k \\in \\mathbb\{Z\}/);
    assert.equal(linea.texto, "Corte con el eje x: x = k_{1} π.");
    // La familia se señala en la ventana visible al pulsar la línea.
    assert.deepEqual(linea.puntos, [{ x: "k_{1} π", y: "0", familia: true }]);
});
