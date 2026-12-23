import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarDominio } from "../app/src/analisis/dominio.js";
import { lineasDeDominio } from "../app/src/presentacion/dominio.js";

/** API falsa: responde a las consultas indicadas; el resto, "?". */
function apiQueResponde(respuestas) {
    return {
        setPerspective() {},
        evalCommandCAS: entrada => respuestas[entrada] ?? "?"
    };
}

test("sin restricciones: se muestra ℝ en LaTeX", () => {
    const lineas = lineasDeDominio({
        estado: "sin-restricciones",
        condiciones: [],
        exclusiones: [],
        sinResolver: [],
        conjunto: "ℝ"
    });

    assert.deepEqual(lineas, [
        {
            latex: "\\text{Dominio: } \\mathbb{R}",
            texto: "Dominio: ℝ",
            // Toda la recta: el resaltado marca el eje X visible.
            dominio: { tipo: "recta", exclusiones: [] }
        }
    ]);
});

test("dominio vacío: ∅ más un aviso", () => {
    const lineas = lineasDeDominio({
        estado: "vacio",
        condiciones: [],
        exclusiones: [],
        sinResolver: [],
        conjunto: "∅"
    });

    assert.deepEqual(lineas, [
        { latex: "\\text{Dominio: } \\emptyset", texto: "Dominio: ∅" },
        "La función no está definida en ningún punto."
    ]);
});

test("sin CAS disponible y error tienen mensajes propios", () => {
    assert.deepEqual(
        lineasDeDominio({ estado: "no-disponible" }),
        ["Dominio: sin datos (el CAS no está disponible)."]
    );

    assert.deepEqual(
        lineasDeDominio({ estado: "error" }),
        ["Dominio: error al consultar el CAS."]
    );
});

test("dominio indeterminado lista lo que no se pudo resolver", () => {
    const lineas = lineasDeDominio({
        estado: "indeterminado",
        condiciones: [],
        exclusiones: [],
        sinResolver: ["(x) ≥ 0"],
        conjunto: null
    });

    assert.deepEqual(lineas, [
        "Dominio: indeterminado.",
        "Sin resolver: (x) ≥ 0"
    ]);
});

test("dominio resuelto: intervalo en notación y en LaTeX (con la API falsa)", () => {
    const api = apiQueResponde({
        "Solve(((x) ≥ 0), x)": "{x ≥ 0}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(x)"));
    const lineas = lineasDeDominio(informe);

    assert.equal(informe.estado, "resuelto");
    assert.equal(lineas.length, 1);
    assert.equal(lineas[0].texto, "Dominio: [0, +∞)");
    assert.match(lineas[0].latex, /\\text\{Dominio: \} \\left\[0, \\infty\\right\)/);
});

test("el dominio resuelto lleva su estructura para resaltarlo; con familias no", () => {
    const resuelto = lineasDeDominio({
        estado: "resuelto",
        condiciones: ["x > 0"],
        exclusiones: [],
        sinResolver: [],
        conjunto: "(0, +∞)"
    });

    assert.equal(resuelto[0].dominio.tipo, "intervalos");

    const familia = lineasDeDominio({
        estado: "resuelto",
        condiciones: [],
        exclusiones: ["k_{1} π"],
        sinResolver: [],
        conjunto: "ℝ - {k_{1} π}"
    });

    assert.equal(familia[0].dominio, undefined);
});

test("dominio parcial conserva lo resuelto y avisa de lo pendiente", () => {
    const lineas = lineasDeDominio({
        estado: "parcial",
        condiciones: ["x > 0"],
        exclusiones: [],
        sinResolver: ["(x - 3) ≥ 0"],
        conjunto: "(0, +∞)"
    });

    assert.equal(lineas[0].texto, "Dominio: (0, +∞)");
    assert.equal(lineas[1], "Sin resolver: (x - 3) ≥ 0");
});

test("una respuesta sin paréntesis en el conjunto cae a texto plano", () => {
    const lineas = lineasDeDominio({
        estado: "resuelto",
        condiciones: ["x ∈ ℕ"],
        exclusiones: [],
        sinResolver: [],
        conjunto: null
    });

    assert.deepEqual(lineas, ["Dominio: x ∈ ℕ"]);
});
