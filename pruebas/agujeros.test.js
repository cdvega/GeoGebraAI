import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { analizarAgujeros } from "../app/src/analisis/agujeros.js";
import { lineasDeAgujeros } from "../app/src/presentacion/agujeros.js";
import {
    borrarAgujerosDibujados,
    dibujarAgujeros
} from "../app/src/geogebra/agujeros.js";

/** API de análisis: responde a las consultas indicadas; el resto, "?". */
function apiQueResponde(respuestas) {
    return {
        setPerspective() {},
        evalCommandCAS: entrada => respuestas[entrada] ?? "?"
    };
}

function dominio(condiciones) {
    return { estado: "resuelto", condiciones, exclusiones: [], conjunto: null, sinResolver: [] };
}

test("(x^2 - 1)/(x - 1): agujero en (1, 2)", () => {
    const api = apiQueResponde({
        "LimitBelow(f_1, 1)": "2",
        "LimitAbove(f_1, 1)": "2"
    });

    const informe = analizarAgujeros(api, crearFuncionNormal("(x^2-1)/(x-1)"), {
        informeDominio: dominio(["x < 1", "x > 1"])
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.agujeros, [{ x: "1", y: "2" }]);
    assert.deepEqual(lineasDeAgujeros(informe), [{
        latex: "\\text{Discontinuidad evitable en } x = 1\\text{ (agujero en }"
            + "\\left(1, 2\\right)\\text{)}",
        texto: "Discontinuidad evitable en x = 1 (agujero en (1, 2))."
    }]);
});

test("1/x: el punto 0 es asíntota, no agujero", () => {
    const api = apiQueResponde({
        "LimitBelow(f_1, 0)": "-∞",
        "LimitAbove(f_1, 0)": "∞"
    });

    const informe = analizarAgujeros(api, crearFuncionNormal("1/x"), {
        informeDominio: dominio(["x < 0", "x > 0"])
    });

    assert.equal(informe.estado, "sin-agujeros");
    assert.deepEqual(informe.agujeros, []);
    assert.deepEqual(lineasDeAgujeros(informe), []);
});

test("sin puntos excluidos no hay agujeros", () => {
    const informe = analizarAgujeros(apiQueResponde({}), crearFuncionNormal("x^2"), {
        informeDominio: dominio([])
    });

    assert.equal(informe.estado, "sin-agujeros");
});

test("una función a trozos no se trata aquí", () => {
    const informe = analizarAgujeros(apiQueResponde({}), { tipo: "trozos" }, {});

    assert.equal(informe.estado, "sin-agujeros");
});

/** Dominio de una función con polos en π/2 (tan(x), 1/tan(x)). */
function dominioDeTangenteInversa() {
    return {
        estado: "resuelto",
        condiciones: ["π / 2 > x", "x > π / 2"],
        exclusiones: ["1 / 2 π + k_{1} π"],
        condicionesExcluidas: ["cos(x) = 0"],
        conjunto: null,
        sinResolver: []
    };
}

function periodo(periodoFundamental) {
    return { estado: "ok", periodo: periodoFundamental, advertencias: [] };
}

test("1/tan(x): agujero en familia (x = 1 / 2 π + k π)", () => {
    const api = apiQueResponde({
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "LimitBelow(f_1, 1 / 2 π)": "0",
        "LimitAbove(f_1, 1 / 2 π)": "0"
    });

    const informe = analizarAgujeros(api, crearFuncionNormal("1/tan(x)"), {
        informeDominio: dominioDeTangenteInversa(),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "ok");
    assert.deepEqual(informe.agujeros, [{ x: "1 / 2 π", y: "0", periodo: "π" }]);
    assert.deepEqual(lineasDeAgujeros(informe), [{
        latex: "\\text{Discontinuidad evitable en } x = \\frac{1}{2}\\,\\pi + k\\,\\pi,\\ k \\in \\mathbb{Z}"
            + "\\text{ (agujero en }\\left(\\frac{1}{2}\\,\\pi, 0\\right)\\text{)}",
        texto: "Discontinuidad evitable en x = 1 / 2 π + k π, k ∈ ℤ (agujero en (1 / 2 π, 0))."
    }]);
});

test("tan(x): los polos son asíntotas, no agujeros", () => {
    const api = apiQueResponde({
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "LimitBelow(f_1, 1 / 2 π)": "∞",
        "LimitAbove(f_1, 1 / 2 π)": "-∞"
    });

    const informe = analizarAgujeros(api, crearFuncionNormal("tan(x)"), {
        informeDominio: dominioDeTangenteInversa(),
        informePeriodo: periodo("π")
    });

    assert.equal(informe.estado, "sin-agujeros");
    assert.deepEqual(informe.agujeros, []);
    assert.deepEqual(lineasDeAgujeros(informe), []);
});

/** Ventana visible por defecto de la API de dibujo: x ∈ [−10, 10]. */
const VENTANA_POR_DEFECTO = Object.freeze({
    xMinimo: -10,
    xMaximo: 10,
    yMinimo: -10,
    yMaximo: 10,
    anchoPixeles: 800,
    altoPixeles: 600
});

/**
 * API de dibujo: registra comandos, colores y objetos creados y responde a la
 * medida de la ventana visible (`Corner` + `getXcoord`/`getYcoord`).
 */
function apiDibujo(ventana = VENTANA_POR_DEFECTO) {
    const estado = { comandos: [], colores: [], eliminados: [] };
    const objetos = new Set();
    const coordenadas = {
        P_corner_1: { x: ventana?.xMinimo, y: ventana?.yMinimo },
        P_corner_3: { x: ventana?.xMaximo, y: ventana?.yMaximo },
        P_corner_5: { x: ventana?.anchoPixeles, y: ventana?.altoPixeles }
    };

    const api = {
        evalCommand(comando) {
            estado.comandos.push(comando);
            const creacion = /^(P_agujero_\d+(?:_fondo)?)\s*=\s*\(/.exec(comando);

            if (creacion) {
                objetos.add(creacion[1]);
            }

            return true;
        },
        getXcoord(nombre) {
            return coordenadas[nombre]?.x;
        },
        getYcoord(nombre) {
            return coordenadas[nombre]?.y;
        },
        setColor(nombre, rojo, verde, azul) {
            estado.colores.push({ nombre, rojo, verde, azul });
        },
        setLabelVisible() {},
        setFixed() {},
        getAllObjectNames() {
            return [...objetos];
        },
        deleteObject(nombre) {
            estado.eliminados.push(nombre);
            objetos.delete(nombre);
        }
    };

    return { api, estado };
}

test("dibuja fondo blanco y círculo hueco y los borra después", () => {
    const { api, estado } = apiDibujo();

    const resultado = dibujarAgujeros(api, { agujeros: [{ x: "1", y: "2" }] });

    assert.deepEqual(resultado.etiquetas, ["P_agujero_1_fondo", "P_agujero_1"]);
    assert.ok(estado.comandos.some(c => c.startsWith("P_agujero_1_fondo = (")));
    assert.ok(estado.comandos.some(c => c.startsWith("P_agujero_1 = (")));
    assert.ok(estado.comandos.includes("SetPointStyle(P_agujero_1_fondo, 0)"));
    assert.ok(estado.comandos.includes("SetPointStyle(P_agujero_1, 2)"));

    borrarAgujerosDibujados(api);

    assert.deepEqual(estado.eliminados.sort(), ["P_agujero_1", "P_agujero_1_fondo"].sort());
});

test("los agujeros de la familia se dibujan dentro de la ventana visible", () => {
    const { api, estado } = apiDibujo({
        xMinimo: -4,
        xMaximo: 4,
        yMinimo: -3,
        yMaximo: 3,
        anchoPixeles: 800,
        altoPixeles: 600
    });

    // x = 1 / 2 π + k π en (−4, 4): k = −1 (−1 / 2 π) y k = 0 (1 / 2 π).
    const resultado = dibujarAgujeros(api, {
        agujeros: [{ x: "1 / 2 π", y: "0", periodo: "π" }]
    });

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, [
        "P_agujero_1_fondo", "P_agujero_1",
        "P_agujero_2_fondo", "P_agujero_2"
    ]);
    assert.ok(estado.comandos.includes("P_agujero_1_fondo = ((1 / 2 * pi) + (-1) * (pi), 0)"));
    assert.ok(estado.comandos.includes("P_agujero_2 = ((1 / 2 * pi), 0)"));
    assert.ok(estado.comandos.includes("SetPointStyle(P_agujero_1, 2)"));
});

test("con demasiados agujeros en la ventana no se dibuja la familia", () => {
    const { api } = apiDibujo({
        xMinimo: -1000,
        xMaximo: 1000,
        yMinimo: -3,
        yMaximo: 3,
        anchoPixeles: 800,
        altoPixeles: 600
    });

    const resultado = dibujarAgujeros(api, {
        agujeros: [{ x: "1 / 2 π", y: "0", periodo: "π" }]
    });

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /agujeros en la ventana visible/);
});

test("si la ventana no se puede medir no se dibuja la familia", () => {
    const { api } = apiDibujo(null);

    const resultado = dibujarAgujeros(api, {
        agujeros: [{ x: "1 / 2 π", y: "0", periodo: "π" }]
    });

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /ventana visible/);
});
