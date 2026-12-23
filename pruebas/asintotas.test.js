import test from "node:test";
import assert from "node:assert/strict";

import { analizarExpresion } from "../app/src/matematicas/index.js";
import {
    analizarAsintotas,
    ladoEnDominio
} from "../app/src/analisis/asintotas.js";
import {
    formatearValor,
    lineasDeAsintotas
} from "../app/src/presentacion/asintotas.js";
import { latexDeValorCAS } from "../app/src/presentacion/latexConjunto.js";

function modelo(texto) {
    const expresion = analizarExpresion(texto);

    return {
        tipo: "normal",
        expresion,
        dominio: {
            tipo: "restringido",
            restricciones: expresion.restricciones
        }
    };
}

function apiCon(respuestas) {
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

function informeDe(texto, respuestas, opciones = {}) {
    const api = apiCon(respuestas);
    const informe = analizarAsintotas(api, modelo(texto), opciones);

    return { api, informe };
}

test("1/x: vertical x = 0 y horizontal y = 0", () => {
    const { api, informe } = informeDe("1/x", {
        "Asymptote(1 / x)": "{y = 0, x = 0}",
        "Limit(f_1, ∞)": "0",
        "Limit(f_1, -∞)": "0",
        "Simplify(f_1 - (0))": "1 / x"
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, [{ valor: "0" }]);
    assert.deepEqual(informe.horizontales, [{ valor: "0", lado: "ambos" }]);
    assert.deepEqual(informe.oblicuas, []);
    assert.deepEqual(informe.advertencias, []);
    assert.equal(api.consultas[0], "Asymptote(1 / x)");
    // Además de las asíntotas, se pregunta por el cero del divisor.
    assert.ok(api.consultas.includes("Solve(x = 0, x)"));
    assert.equal(api.consultas.length, 6);
});

test("(x^2 + 1)/x: vertical x = 0 y oblicua y = x", () => {
    const { api, informe } = informeDe("(x^2+1)/x", {
        "Asymptote((x ^ 2 + 1) / x)": "{y = x, x = 0}",
        "Limit(f_1, ∞)": "∞",
        "Limit(f_1, -∞)": "∞",
        "Limit(f_1 / x, ∞)": "1",
        "Limit(f_1 / x, -∞)": "1",
        "Limit(f_1 - (1) * x, ∞)": "0",
        "Limit(f_1 - (1) * x, -∞)": "0",
        "Simplify(f_1 - ((1) * x + (0)))": "1 / x"
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, [{ valor: "0" }]);
    assert.deepEqual(informe.horizontales, []);
    assert.deepEqual(informe.oblicuas, [{
        pendiente: "1",
        ordenada: "0",
        lado: "ambos"
    }]);
    assert.equal(api.consultas.includes("Limit(f_1 / x, ∞)"), true);
});

test("atan(x): horizontales exactas, sin verticales", () => {
    const { informe } = informeDe("atan(x)", {
        "Asymptote(atan(x))": "{y = 1.57, y = -1.57}",
        "Limit(f_1, ∞)": "1 / 2 π",
        "Limit(f_1, -∞)": "-1 / 2 π",
        "Simplify(f_1 - (1 / 2 π))": "-1 / 2 π + atan(x)",
        "Simplify(f_1 - (-1 / 2 π))": "1 / 2 π + atan(x)"
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, []);
    assert.deepEqual(informe.horizontales, [
        { valor: "1 / 2 π", lado: "∞" },
        { valor: "-1 / 2 π", lado: "-∞" }
    ]);
    assert.deepEqual(informe.oblicuas, []);
});

test("x^2 no tiene asíntotas", () => {
    const { api, informe } = informeDe("x^2", {
        "Asymptote(x ^ 2)": "{}",
        "Limit(f_1, ∞)": "∞",
        "Limit(f_1, -∞)": "∞",
        "Limit(f_1 / x, ∞)": "∞",
        "Limit(f_1 / x, -∞)": "-∞"
    });

    assert.equal(informe.estado, "sin-asintotas");
    assert.deepEqual(informe.verticales, []);
    assert.deepEqual(informe.horizontales, []);
    assert.deepEqual(informe.oblicuas, []);
    assert.equal(api.consultas.length, 5);
});

test("una función lineal no es su propia asíntota oblicua", () => {
    const { api, informe } = informeDe("x", {
        "Asymptote(x)": "{y = x}",
        "Limit(f_1, ∞)": "∞",
        "Limit(f_1, -∞)": "-∞",
        "Limit(f_1 / x, ∞)": "1",
        "Limit(f_1 / x, -∞)": "1",
        "Limit(f_1 - (1) * x, ∞)": "0",
        "Limit(f_1 - (1) * x, -∞)": "0",
        "Simplify(f_1 - ((1) * x + (0)))": "0"
    });

    assert.equal(informe.estado, "sin-asintotas");
    assert.deepEqual(informe.oblicuas, []);
    assert.equal(api.consultas.filter(
        consulta => consulta.startsWith("Simplify(")
    ).length, 2);
});

test("una función constante tampoco es su propia asíntota horizontal", () => {
    const { informe } = informeDe("2", {
        "Asymptote(2)": "Algo está fallando.  Se sugiere revisar la entrada.",
        "Limit(f_1, ∞)": "2",
        "Limit(f_1, -∞)": "2",
        "Simplify(f_1 - (2))": "0"
    });

    assert.equal(informe.estado, "sin-asintotas");
    assert.deepEqual(informe.horizontales, []);
    assert.deepEqual(informe.advertencias, []);
});

test("un parámetro se resuelve con su valor vigente", () => {
    const { informe } = informeDe("a/x", {
        "Asymptote(a / x)": "{y = 0, x = 0}",
        "Limit(f_1, ∞)": "0",
        "Limit(f_1, -∞)": "0",
        "Simplify(f_1 - (0))": "a / x"
    });

    assert.deepEqual(informe.verticales, [{ valor: "0" }]);
    assert.deepEqual(informe.horizontales, [{ valor: "0", lado: "ambos" }]);
});

test("para tan(x) usa las exclusiones exactas del dominio", () => {
    const { informe } = informeDe("tan(x)", {
        "Asymptote(tan(x))": "{}",
        "Limit(f_1, ∞)": "?",
        "Limit(f_1, -∞)": "?"
    }, {
        informeDominio: { exclusiones: ["k_{1} π + 1/2 π"] }
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, [{ valor: "k_{1} π + 1/2 π" }]);
    assert.deepEqual(informe.advertencias, []);
});

test("1/tan(x): verticales en kπ (no en los agujeros)", () => {
    const { api, informe } = informeDe("1/tan(x)", {
        "Asymptote(1 / tan(x))": "{x = 0}",
        "Solve(tan(x) = 0, x)": "{x = k_{1} π}",
        "Simplify((0) π)": "0",
        "Simplify(((0) π) - (0))": "0",
        "LimitBelow(f_1, 0)": "-∞",
        "LimitAbove(f_1, 0)": "∞",
        "Simplify(1 / 2 π + (0) π)": "1 / 2 π",
        "LimitBelow(f_1, 1 / 2 π)": "0",
        "LimitAbove(f_1, 1 / 2 π)": "0"
    }, {
        informeDominio: {
            condiciones: ["π / 2 > x", "x > π / 2"],
            exclusiones: ["1 / 2 π + k_{1} π"],
            condicionesExcluidas: ["cos(x) = 0"]
        }
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, [{ valor: "k_{1} π" }]);
    assert.deepEqual(informe.advertencias, []);
    assert.ok(api.consultas.includes("Solve(tan(x) = 0, x)"));
    // La exclusión (agujero) se comprueba con los límites laterales.
    assert.ok(api.consultas.includes("LimitBelow(f_1, 1 / 2 π)"));

    assert.deepEqual(lineasDeAsintotas(informe), [{
        latex: "\\text{Asíntota vertical: } x = k\\,\\pi, k \\in \\mathbb{Z}",
        texto: "Asíntota vertical: x = k_{1} π.",
        asintotasFamilia: "k_{1} π"
    }]);
});

test("tan(x): la familia de exclusiones se confirma con los límites laterales", () => {
    const { api, informe } = informeDe("tan(x)", {
        "Asymptote(tan(x))": "{}",
        "Simplify(1 / 2 π + (0) π)": "1 / 2 π",
        "LimitBelow(f_1, 1 / 2 π)": "∞",
        "LimitAbove(f_1, 1 / 2 π)": "-∞"
    }, {
        informeDominio: { exclusiones: ["1 / 2 π + k_{1} π"] }
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, [{ valor: "1 / 2 π + k_{1} π" }]);
    assert.deepEqual(informe.advertencias, []);
    assert.ok(api.consultas.includes("LimitBelow(f_1, 1 / 2 π)"));
});

test("(x^2 - 1)/(x - 1): el cero del divisor con límites finitos no es vertical", () => {
    const { api, informe } = informeDe("(x^2-1)/(x-1)", {
        "Asymptote((x ^ 2 - 1) / (x - 1))": "{}",
        "Solve(x - 1 = 0, x)": "{x = 1}",
        "LimitBelow(f_1, 1)": "2",
        "LimitAbove(f_1, 1)": "2"
    });

    assert.deepEqual(informe.verticales, []);
    assert.equal(informe.estado, "sin-asintotas");
    assert.deepEqual(informe.advertencias, []);
    assert.ok(api.consultas.includes("Solve(x - 1 = 0, x)"));
});

test("no duplica una vertical que ya viene del dominio", () => {
    const { informe } = informeDe("1/x", {
        "Asymptote(1 / x)": "{y = 0, x = 0}",
        "Limit(f_1, ∞)": "0",
        "Limit(f_1, -∞)": "0",
        "Simplify(f_1 - (0))": "1 / x"
    }, {
        informeDominio: { exclusiones: ["0"] }
    });

    assert.deepEqual(informe.verticales, [{ valor: "0" }]);
});

test("no inventa cuando el CAS no responde", () => {
    const { informe } = informeDe("1/x", {
        "Asymptote(1 / x)": "?",
        "Limit(f_1, ∞)": "?",
        "Limit(f_1, -∞)": "?"
    });

    assert.equal(informe.estado, "parcial");
    assert.deepEqual(informe.verticales, []);
    assert.deepEqual(informe.horizontales, []);
    assert.deepEqual(informe.oblicuas, []);
    assert.equal(informe.advertencias.length, 1);
});

test("ln(x) no consulta -∞ ni avisa si ese lado no está en el dominio", () => {
    const { api, informe } = informeDe("ln(x)", {
        "Asymptote(ln(x))": "{x = 0}",
        "Limit(f_1, ∞)": "∞",
        "Limit(f_1 / x, ∞)": "0"
    }, {
        informeDominio: { conjunto: "(0, +∞)" }
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.verticales, [{ valor: "0" }]);
    assert.deepEqual(informe.advertencias, []);
    assert.equal(api.consultas.includes("Limit(f_1, -∞)"), false);
});

test("un dominio acotado no consulta los límites en ±∞", () => {
    const { api, informe } = informeDe("x", {
        "Asymptote(x)": "{y = x}"
    }, {
        informeDominio: { conjunto: "[-1, 2]" }
    });

    assert.equal(informe.estado, "sin-asintotas");
    assert.deepEqual(informe.advertencias, []);
    assert.equal(api.consultas.some(
        consulta => consulta.startsWith("Limit(")
    ), false);
});

test("ladoEnDominio lee los extremos del conjunto", () => {
    assert.equal(ladoEnDominio({ conjunto: "(0, +∞)" }, "-∞"), false);
    assert.equal(ladoEnDominio({ conjunto: "(0, +∞)" }, "∞"), true);
    assert.equal(ladoEnDominio({ conjunto: "ℝ - {0}" }, "-∞"), true);
    assert.equal(ladoEnDominio({ conjunto: "ℝ - {0}" }, "∞"), true);
    assert.equal(ladoEnDominio({ conjunto: "[-1, 2]" }, "∞"), false);
    assert.equal(ladoEnDominio({ conjunto: "[-1, 2]" }, "-∞"), false);
    assert.equal(ladoEnDominio({ conjunto: "(-∞, 0) ∪ (0, +∞)" }, "-∞"), true);
    assert.equal(ladoEnDominio({ conjunto: "(-∞, 0) ∪ (0, +∞)" }, "∞"), true);
    assert.equal(ladoEnDominio({ conjunto: "∅" }, "∞"), false);
    assert.equal(ladoEnDominio(null, "∞"), true);
});


test("latexDeValorCAS añade k ∈ ℤ solo a parámetros enteros", () => {
    assert.equal(
        latexDeValorCAS("k_{1} π + 1 / 2 π", { conParametros: true }),
        "k\\,\\pi + \\frac{1}{2}\\,\\pi, k \\in \\mathbb{Z}"
    );
    assert.equal(latexDeValorCAS("a", { conParametros: true }), "a");
    assert.equal(latexDeValorCAS("0", { conParametros: true }), "0");
});

test("presenta verticales, horizontales y oblicuas", () => {
    const lineas = lineasDeAsintotas({
        estado: "ok",
        verticales: [{ valor: "0" }],
        horizontales: [{ valor: "0", lado: "ambos" }],
        oblicuas: [{ pendiente: "1", ordenada: "0", lado: "ambos" }],
        advertencias: []
    });

    assert.deepEqual(lineas, [
        { texto: "Asíntota vertical: x = 0.", asintotas: ["x = 0"] },
        { texto: "Asíntota horizontal: y = 0.", asintotas: ["y = 0"] },
        { texto: "Asíntota oblicua: y = x.", asintotas: ["y = x"] }
    ]);
});

test("presenta las horizontales de atan sin redondear", () => {
    const lineas = lineasDeAsintotas({
        estado: "ok",
        verticales: [],
        horizontales: [
            { valor: "1 / 2 π", lado: "∞" },
            { valor: "-1 / 2 π", lado: "-∞" }
        ],
        oblicuas: [],
        advertencias: []
    });

    assert.equal(
        lineas[0].texto,
        "Asíntotas horizontales: y = π/2 (x → +∞); y = −π/2 (x → −∞)."
    );
    // Rótulos de las dos rectas dibujadas: al pulsar la línea se destacan.
    assert.deepEqual(lineas[0].asintotas, ["y = π/2", "y = −π/2"]);
});

test("presenta una oblicua con ordenada distinta de cero", () => {
    const lineas = lineasDeAsintotas({
        estado: "ok",
        verticales: [],
        horizontales: [],
        oblicuas: [{ pendiente: "2", ordenada: "-1", lado: "∞" }],
        advertencias: []
    });

    assert.deepEqual(lineas, [
        {
            texto: "Asíntota oblicua: y = 2x − 1 (x → +∞).",
            asintotas: ["y = 2x − 1"]
        }
    ]);
});

test("las fracciones de π se escriben con π en el numerador", () => {
    assert.equal(formatearValor("1 / 2 π"), "π/2");
    assert.equal(formatearValor("-1 / 2 π"), "−π/2");
    assert.equal(formatearValor("3 / 2 π"), "3π/2");
    assert.equal(formatearValor("-3 / 2 π"), "−3π/2");
    assert.equal(formatearValor("π / 4"), "π / 4");
    assert.equal(formatearValor("2"), "2");
});

test("presenta las verticales exactas de tan y el aviso", () => {
    const lineas = lineasDeAsintotas({
        estado: "parcial",
        verticales: [{ valor: "k_{1} π + 1/2 π" }],
        horizontales: [],
        oblicuas: [],
        advertencias: [{ mensaje: "límite indeterminado" }]
    });

    assert.equal(
        lineas[0].texto,
        "Asíntota vertical: x = k_{1} π + 1/2 π."
    );
    // La familia infinita no se dibuja entera: la línea no lleva rótulos
    // sueltos, sino el texto de la familia para destacar sus verticales.
    assert.equal(lineas[0].asintotas, undefined);
    assert.equal(lineas[0].asintotasFamilia, "k_{1} π + 1/2 π");
    assert.match(
        lineas[0].latex,
        /\\text\{Asíntota vertical: \} x = k\\,\\pi \+ \\frac\{1\}\{2\}\\,\\pi, k \\in \\mathbb\{Z\}/
    );
    assert.equal(lineas[1], "Asíntotas: algunos límites no se han podido calcular.");
});

test("sin asíntotas lo dice explícitamente", () => {
    assert.deepEqual(lineasDeAsintotas({
        estado: "sin-asintotas",
        verticales: [],
        horizontales: [],
        oblicuas: [],
        advertencias: []
    }), ["Sin asíntotas verticales, horizontales ni oblicuas."]);
});

test("sin informe y con error no lanza", () => {
    assert.deepEqual(lineasDeAsintotas(null), ["Asíntotas: sin datos."]);
    assert.deepEqual(lineasDeAsintotas({
        estado: "error",
        verticales: [],
        horizontales: [],
        oblicuas: [],
        advertencias: []
    }), ["Asíntotas: no se han podido analizar."]);
});

