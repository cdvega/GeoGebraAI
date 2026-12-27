import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarCurvatura } from "../app/src/analisis/curvatura.js";
import { lineasDeCurvatura } from "../app/src/presentacion/curvatura.js";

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

test("x^3/3 - x: concavidad en dos tramos e inflexión en (0, 0)", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x > 0}",
        "Solve(f_1''(x) < 0, x)": "{x < 0}",
        "InflectionPoint(f_1)": "{(0, 0)}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("x^3/3 - x"));

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.arriba.condiciones, ["x > 0"]);
    assert.deepEqual(informe.abajo.condiciones, ["x < 0"]);
    assert.deepEqual(informe.inflexion.puntos, [{ x: "0", y: "0" }]);
    assert.deepEqual(api.consultas, [
        "Solve(f_1''(x) > 0, x)",
        "Solve(f_1''(x) < 0, x)",
        "InflectionPoint(f_1)"
    ]);

    const [arriba, abajo, inflexion] = lineasDeCurvatura(informe);

    assert.equal(typeof arriba, "object");
    assert.match(arriba.latex, /\\text\{Cóncava hacia arriba \} \(\\smile\) /);
    assert.equal(arriba.texto, "Cóncava hacia arriba (⌣) en (0, +∞).");

    assert.equal(typeof abajo, "object");
    assert.equal(abajo.texto, "Cóncava hacia abajo (⌢) en (-∞, 0).");

    // Los tramos acompañan a la línea para poder resaltarlos en la gráfica.
    assert.deepEqual(arriba.tramos, [
        { inferior: { valor: "0", incluido: false }, superior: null }
    ]);
    assert.deepEqual(abajo.tramos, [
        { inferior: null, superior: { valor: "0", incluido: false } }
    ]);

    assert.deepEqual(inflexion, {
        latex: "\\text{Punto de inflexión en }\\left(0, 0\\right)",
        texto: "Punto de inflexión en (0, 0).",
        puntos: [{ x: "0", y: "0" }]
    });
});

test("x^2: la tautología {x = x} del CAS es toda la recta", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x = x}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("x^2"));

    assert.equal(informe.estado, "ok");

    const [arriba, abajo] = lineasDeCurvatura(informe);

    assert.deepEqual(arriba, {
        latex: "\\text{Cóncava hacia arriba } (\\smile) \\text{ en } \\mathbb{R}",
        texto: "Cóncava hacia arriba (⌣) en ℝ.",
        // Toda la recta: un tramo sin cotas que se resalta con trazo grueso.
        tramos: [{ inferior: null, superior: null }]
    });
    assert.equal(abajo, "Sin intervalos de concavidad hacia abajo.");
});

test("una recta no tiene concavidad ni puntos de inflexión", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("2x + 1"));

    assert.equal(informe.estado, "sin-curvatura");
    assert.deepEqual(lineasDeCurvatura(informe), [
        "Sin intervalos de concavidad ni puntos de inflexión."
    ]);
});

test("un lado indeterminado no vacía el resto", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x > 0}",
        "InflectionPoint(f_1)": "{}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("x^2"));

    assert.equal(informe.estado, "parcial");
    assert.deepEqual(lineasDeCurvatura(informe), [
        {
            latex: "\\text{Cóncava hacia arriba } (\\smile) \\text{ en } \\left(0, \\infty\\right)",
            texto: "Cóncava hacia arriba (⌣) en (0, +∞).",
            tramos: [
                { inferior: { valor: "0", incluido: false }, superior: null }
            ]
        },
        "Concavidad hacia abajo: sin datos.",
        "Sin puntos de inflexión."
    ]);
});

test("un punto de inflexión no interpretable se muestra como texto", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x > 0}",
        "Solve(f_1''(x) < 0, x)": "{x < 0}",
        "InflectionPoint(f_1)": "{foo}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("x^3"));

    assert.deepEqual(informe.inflexion.puntos, [{ crudo: "foo" }]);
    assert.equal(lineasDeCurvatura(informe)[2], "Punto de inflexión en foo.");
});

test("un CAS mudo deja toda la curvatura sin datos", () => {
    const api = apiQueResponde({});

    const informe = analizarCurvatura(api, crearFuncionNormal("x^3"));

    assert.equal(informe.estado, "parcial");
    assert.deepEqual(lineasDeCurvatura(informe), [
        "Concavidad hacia arriba: sin datos.",
        "Concavidad hacia abajo: sin datos.",
        "Puntos de inflexión: sin datos."
    ]);
});

test("sin CAS disponible no se consulta nada", () => {
    const informe = analizarCurvatura({}, crearFuncionNormal("x^3"));

    assert.equal(informe.estado, "no-disponible");
    assert.deepEqual(lineasDeCurvatura(informe), [
        "Curvatura: sin datos (el CAS no está disponible)."
    ]);
});

test("sen(x): concavidad recortada a una vuelta, con cabecera e indentada", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x > π}",
        "Solve(f_1''(x) < 0, x)": "{x < π}",
        "InflectionPoint(f_1)": "{(0, 0), (π, 0)}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("sen(x)"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.equal(informe.periodico, true);
    assert.equal(informe.vuelta, "2 π");

    // Las semirrectas del CAS se cierran con los extremos de la vuelta.
    assert.deepEqual(informe.arriba.condiciones, ["π < x < 2 π"]);
    assert.deepEqual(informe.abajo.condiciones, ["0 < x < π"]);

    const [cabecera, arriba, abajo, ...inflexiones] = lineasDeCurvatura(informe);

    assert.deepEqual(cabecera, {
        latex: "\\text{Concavidad en } \\left(0, 2\\,\\pi\\right)\\text{:}",
        texto: "Concavidad en (0, 2 π):"
    });

    assert.equal(arriba.sangria, true);
    assert.equal(arriba.texto, "Cóncava hacia arriba (⌣) en (π, 2 π).");
    assert.deepEqual(arriba.tramos, [
        {
            inferior: { valor: "π", incluido: false },
            superior: { valor: "2 π", incluido: false }
        }
    ]);
    assert.equal(abajo.sangria, true);
    assert.equal(abajo.texto, "Cóncava hacia abajo (⌢) en (0, π).");
    assert.deepEqual(abajo.tramos, [
        {
            inferior: { valor: "0", incluido: false },
            superior: { valor: "π", incluido: false }
        }
    ]);

    // Los puntos de inflexión quedan fuera de la sección.
    assert.equal(inflexiones.length, 2);
    assert.equal(inflexiones[0].sangria, undefined);
});

test("sen(x): sin InflectionPoint, las inflexiones se dan en familia", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x > π}",
        "Solve(f_1''(x) < 0, x)": "{x < π}",
        "InflectionPoint(f_1)": "{}",
        "Solve(f_1''(x) = 0, x)": "{x = k_{1} π}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("sen(x)"));

    assert.deepEqual(informe.inflexion.puntos, [
        { familia: true, x: "k_{1} π", y: null }
    ]);
    assert.ok(api.consultas.includes("Solve(f_1''(x) = 0, x)"));

    assert.deepEqual(lineasDeCurvatura(informe)[2], {
        latex: "\\text{Puntos de inflexión en } x = k\\,\\pi, k \\in \\mathbb{Z}",
        texto: "Puntos de inflexión en x = k_{1} π.",
        // La ordenada se calculará por punto con f_1(x).
        puntos: [{ x: "k_{1} π", y: null, familia: true }]
    });
});

test("un cero numérico de f'' no se añade como punto de inflexión", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x < 0, x > 0}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{}",
        "Solve(f_1''(x) = 0, x)": "{x = 0}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("x^4"));

    assert.deepEqual(informe.inflexion.puntos, []);
    assert.equal(lineasDeCurvatura(informe)[2], "Sin puntos de inflexión.");
});

test("tan(x): la familia de InflectionPoint lleva la ordenada simplificada", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x < 0, x > 0}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{(k_{1} π, tan(k_{1} π))}",
        "Simplify(tan(k_{1} π))": "0"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("tan(x)"));

    assert.deepEqual(informe.inflexion.puntos, [
        { familia: true, x: "k_{1} π", y: "0" }
    ]);

    assert.deepEqual(lineasDeCurvatura(informe)[2], {
        latex: "\\text{Puntos de inflexión en }\\left(k\\,\\pi, 0\\right),\\ k \\in \\mathbb{Z}",
        texto: "Puntos de inflexión en (k_{1} π, 0), k ∈ ℤ.",
        puntos: [{ x: "k_{1} π", y: "0", familia: true }]
    });
});

test("si la ordenada de la familia no se simplifica, se omite", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x < 0, x > 0}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{(k_{1} π, sin(k_{1} π / 2))}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("tan(x)"));

    assert.deepEqual(informe.inflexion.puntos, [
        { familia: true, x: "k_{1} π", y: null }
    ]);
    assert.equal(
        lineasDeCurvatura(informe)[2].texto,
        "Puntos de inflexión en x = k_{1} π."
    );
});

test("ln(x): la concavidad se recorta al dominio", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{}",
        "Solve(f_1''(x) < 0, x)": "{x < 0, x > 0}",
        "InflectionPoint(f_1)": "{}",
        "Solve(f_1''(x) = 0, x)": "{}",
        "Solve((x < 0) ∧ (x > 0), x)": "{}",
        "Solve((x > 0) ∧ (x > 0), x)": "{x > 0}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("ln(x)"), {
        informeDominio: { estado: "resuelto", condiciones: ["x > 0"], exclusiones: [] }
    });

    assert.deepEqual(informe.arriba.condiciones, []);
    assert.deepEqual(informe.abajo.condiciones, ["x > 0"]);

    const [arriba, abajo] = lineasDeCurvatura(informe);

    assert.equal(arriba, "Sin intervalos de concavidad hacia arriba.");
    assert.equal(abajo.texto, "Cóncava hacia abajo (⌢) en (0, +∞).");
});

test("una recta con el CAS mudo en las inecuaciones se reconoce por f'' = 0", () => {
    // El applet puede responder `?` a `Solve(0 > 0, x)` y a `InflectionPoint`.
    const api = apiQueResponde({
        "Simplify(f_1''(x))": "0"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("2x + 1"));

    assert.equal(informe.estado, "sin-curvatura");
    assert.deepEqual(informe.inflexion.puntos, []);
    assert.deepEqual(lineasDeCurvatura(informe), [
        "Sin intervalos de concavidad ni puntos de inflexión."
    ]);
});

test("la tautología x = x de f'' = 0 no inventa puntos de inflexión", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{}",
        "Solve(f_1''(x) = 0, x)": "{x = x}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("2x + 1"));

    assert.equal(informe.estado, "sin-curvatura");
    assert.deepEqual(informe.inflexion.puntos, []);
});

test("con ℝ - {1} de dominio, la concavidad no cubre el punto excluido", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x = x}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{}",
        "Solve(f_1''(x) = 0, x)": "{}"
    });

    const informe = analizarCurvatura(
        api,
        crearFuncionNormal("(x^2 - 1)/(x - 1)"),
        {
            informeDominio: {
                estado: "resuelto",
                condiciones: [],
                exclusiones: ["1"]
            }
        }
    );

    assert.deepEqual(informe.arriba.condiciones, ["x < 1", "x > 1"]);
    assert.equal(informe.estado, "ok");

    const [arriba, abajo] = lineasDeCurvatura(informe);

    assert.equal(arriba.texto, "Cóncava hacia arriba (⌣) en ℝ - {1}.");
    assert.deepEqual(arriba.tramos, [
        { inferior: null, superior: { valor: "1", incluido: false } },
        { inferior: { valor: "1", incluido: false }, superior: null }
    ]);
    assert.equal(abajo, "Sin intervalos de concavidad hacia abajo.");
});

test("x^3/x: la concavidad no cubre el 0 excluido (dominio en intervalos)", () => {
    const api = apiQueResponde({
        "Solve(f_1''(x) > 0, x)": "{x = x}",
        "Solve(f_1''(x) < 0, x)": "{}",
        "InflectionPoint(f_1)": "{}",
        "Solve(f_1''(x) = 0, x)": "{}"
    });

    const informe = analizarCurvatura(api, crearFuncionNormal("x^3/x"), {
        informeDominio: {
            estado: "resuelto",
            condiciones: ["x < 0", "x > 0"],
            exclusiones: []
        }
    });

    assert.deepEqual(informe.arriba.condiciones, ["x < 0", "x > 0"]);
    assert.equal(informe.estado, "ok");

    const [arriba, abajo] = lineasDeCurvatura(informe);

    assert.equal(arriba.texto, "Cóncava hacia arriba (⌣) en ℝ - {0}.");
    assert.deepEqual(arriba.tramos, [
        { inferior: null, superior: { valor: "0", incluido: false } },
        { inferior: { valor: "0", incluido: false }, superior: null }
    ]);
    assert.equal(abajo, "Sin intervalos de concavidad hacia abajo.");
});
