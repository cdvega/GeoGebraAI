import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarAsintotasDibujadas,
    destacarAsintotas,
    destacarFamiliaDeAsintotas,
    dibujarAsintotas,
    quitarDestacadoDeAsintotas
} from "../app/src/geogebra/asintotas.js";
import {
    borrarResaltado,
    resaltarAsintotas,
    resaltarAsintotasEnFamilia
} from "../app/src/geogebra/resaltado.js";
import {
    etiquetaHorizontal,
    etiquetaOblicua,
    etiquetaVertical
} from "../app/src/presentacion/asintotas.js";

/** Ventana visible por defecto: x ∈ [−4, 4]. */
const VENTANA_POR_DEFECTO = Object.freeze({
    xMinimo: -4,
    xMaximo: 4,
    yMinimo: -3,
    yMaximo: 3,
    anchoPixeles: 800,
    altoPixeles: 600
});

function apiFalsa({
    fallarLineStyle = false,
    ventana = VENTANA_POR_DEFECTO,
    respuestas = {}
} = {}) {
    const estado = {
        comandos: [],
        captions: [],
        estilos: [],
        eliminados: [],
        etiquetas: []
    };
    const objetos = new Set();
    let contador = 0;

    const api = {
        setPerspective() {},
        evalCommand() {
            return true;
        },
        evalCommandCAS(entrada) {
            return Object.hasOwn(respuestas, entrada)
                ? respuestas[entrada]
                : "?";
        },
        getXcoord(nombre) {
            if (!ventana) {
                return undefined;
            }

            return {
                P_corner_1: ventana.xMinimo,
                P_corner_3: ventana.xMaximo,
                P_corner_5: ventana.anchoPixeles
            }[nombre];
        },
        getYcoord(nombre) {
            if (!ventana) {
                return undefined;
            }

            return {
                P_corner_1: ventana.yMinimo,
                P_corner_3: ventana.yMaximo,
                P_corner_5: ventana.altoPixeles
            }[nombre];
        },
        evalCommandGetLabels(comando) {
            estado.comandos.push(comando);
            const etiqueta = `as_${++contador}`;
            objetos.add(etiqueta);
            estado.etiquetas.push(etiqueta);

            return etiqueta;
        },
        getAllObjectNames() {
            return [...objetos];
        },
        deleteObject(nombre) {
            estado.eliminados.push(nombre);
            objetos.delete(nombre);
        },
        setCaption(nombre, caption) {
            estado.captions.push({ nombre, caption });
        },
        setLabelVisible(nombre, visible) {
            estado.estilos.push({ tipo: "labelVisible", nombre, visible });
        },
        setLabelStyle(nombre, estilo) {
            estado.estilos.push({ tipo: "labelStyle", nombre, estilo });
        },
        setColor(nombre, r, g, b) {
            estado.estilos.push({ tipo: "color", nombre, r, g, b });
        },
        setLineStyle(nombre, estilo) {
            if (fallarLineStyle) {
                throw new Error("estilo no disponible");
            }

            estado.estilos.push({ tipo: "lineStyle", nombre, estilo });
        },
        setLineThickness(nombre, grosor) {
            estado.estilos.push({ tipo: "thickness", nombre, grosor });
        },
        setLayer(nombre, capa) {
            estado.estilos.push({ tipo: "layer", nombre, capa });
        },
        setFixed(nombre, fijo, seleccionable) {
            estado.estilos.push({ tipo: "fixed", nombre, fijo, seleccionable });
        }
    };

    return { api, estado };
}

function informeDeAsintotas({
    verticales = [],
    horizontales = [],
    oblicuas = [],
    advertencias = []
} = {}) {
    return { verticales, horizontales, oblicuas, advertencias };
}

test("dibuja la vertical y la horizontal de 1/x", () => {
    const { api, estado } = apiFalsa();
    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }],
        horizontales: [{ valor: "0", lado: "ambos" }]
    }));

    assert.deepEqual(estado.comandos, ["x = 0", "y = 0"]);
    assert.deepEqual(estado.captions, [
        { nombre: "as_1", caption: "x = 0" },
        { nombre: "as_2", caption: "y = 0" }
    ]);
    assert.deepEqual(resultado.etiquetas, ["as_1", "as_2"]);
    assert.deepEqual(resultado.advertencias, []);
});

test("aplica granate oscuro, trazo discontinuo, grosor, capa y fijado", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }]
    }));

    assert.deepEqual(estado.estilos, [
        { tipo: "labelVisible", nombre: "as_1", visible: true },
        { tipo: "labelStyle", nombre: "as_1", estilo: 3 },
        { tipo: "color", nombre: "as_1", r: 128, g: 0, b: 32 },
        { tipo: "lineStyle", nombre: "as_1", estilo: 1 },
        { tipo: "thickness", nombre: "as_1", grosor: 2 },
        { tipo: "layer", nombre: "as_1", capa: 2 },
        { tipo: "fixed", nombre: "as_1", fijo: true, seleccionable: false }
    ]);
});

test("convierte los valores exactos de atan y sus rótulos", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        horizontales: [
            { valor: "1 / 2 π", lado: "∞" },
            { valor: "-1 / 2 π", lado: "-∞" }
        ]
    }));

    assert.deepEqual(estado.comandos, [
        "y = 1 / 2 * pi",
        "y = -1 / 2 * pi"
    ]);
    assert.deepEqual(estado.captions.map(item => item.caption), [
        "y = π/2",
        "y = −π/2"
    ]);
});

test("dibuja la oblicua con su etiqueta", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        oblicuas: [{ pendiente: "2", ordenada: "-1", lado: "∞" }]
    }));

    assert.deepEqual(estado.comandos, ["y = (2) * x + (-1)"]);
    assert.deepEqual(estado.captions.map(item => item.caption), ["y = 2x − 1"]);
});

test("dibuja las verticales de una familia solo dentro de la ventana visible", () => {
    // Ventana x ∈ [−4, 5]: entran k = −1, 0 y 1 de x = 1 / 2 π + k π.
    const { api, estado } = apiFalsa({
        ventana: { ...VENTANA_POR_DEFECTO, xMaximo: 5 },
        respuestas: {
            "Simplify(1 / 2 π + (-1) π)": "-1 / 2 π",
            "Simplify(1 / 2 π + (0) π)": "1 / 2 π",
            "Simplify(1 / 2 π + (1) π)": "3 / 2 π"
        }
    });

    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "1 / 2 π + k_{1} π" }]
    }));

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["as_1", "as_2", "as_3"]);
    assert.deepEqual(estado.comandos, [
        "x = -1 / 2 * pi",
        "x = 1 / 2 * pi",
        "x = 3 / 2 * pi"
    ]);
    assert.deepEqual(estado.captions, [
        { nombre: "as_1", caption: "x = −π/2" },
        { nombre: "as_2", caption: "x = π/2" },
        { nombre: "as_3", caption: "x = 3π/2" }
    ]);
});

test("una familia sin ventana medible no se dibuja y avisa", () => {
    const { api, estado } = apiFalsa({ ventana: null });

    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "1 / 2 π + k_{1} π" }]
    }));

    assert.deepEqual(resultado.etiquetas, []);
    assert.deepEqual(estado.comandos, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /ventana visible/);
});

test("una familia con demasiadas verticales en la ventana no se dibuja", () => {
    const { api, estado } = apiFalsa({
        ventana: { ...VENTANA_POR_DEFECTO, xMinimo: -1000, xMaximo: 1000 }
    });

    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "1 / 2 π + k_{1} π" }]
    }));

    assert.deepEqual(resultado.etiquetas, []);
    assert.deepEqual(estado.comandos, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /más de 60|no se dibujan/);
});

test("si el CAS no simplifica, la vertical se dibuja con la sustitución", () => {
    const { api, estado } = apiFalsa();

    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "1 / 2 π + k_{1} π" }]
    }));

    assert.equal(resultado.advertencias.length, 0);
    assert.deepEqual(resultado.etiquetas, ["as_1", "as_2"]);
    assert.deepEqual(estado.comandos, [
        "x = 1 / 2 * pi + -1 * pi",
        "x = 1 / 2 * pi + 0 * pi"
    ]);
});

test("destacar una familia de verticales las engrosa a todas y se restaura", () => {
    const { api, estado } = apiFalsa({
        ventana: { ...VENTANA_POR_DEFECTO, xMaximo: 5 },
        respuestas: {
            "Simplify(1 / 2 π + (-1) π)": "-1 / 2 π",
            "Simplify(1 / 2 π + (0) π)": "1 / 2 π",
            "Simplify(1 / 2 π + (1) π)": "3 / 2 π"
        }
    });

    dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "1 / 2 π + k_{1} π" }]
    }));
    estado.estilos = [];

    const resultado = resaltarAsintotasEnFamilia(api, "1 / 2 π + k_{1} π");

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["as_1", "as_2", "as_3"]);
    assert.deepEqual(estado.estilos, [
        { tipo: "color", nombre: "as_1", r: 200, g: 0, b: 60 },
        { tipo: "thickness", nombre: "as_1", grosor: 6 },
        { tipo: "color", nombre: "as_2", r: 200, g: 0, b: 60 },
        { tipo: "thickness", nombre: "as_2", grosor: 6 },
        { tipo: "color", nombre: "as_3", r: 200, g: 0, b: 60 },
        { tipo: "thickness", nombre: "as_3", grosor: 6 }
    ]);

    estado.estilos = [];
    borrarResaltado(api);

    assert.equal(estado.estilos.filter(estilo => estilo.tipo === "color").length, 3);
    assert.ok(estado.estilos.every(estilo => (
        estilo.tipo === "color"
            ? estilo.r === 128 && estilo.g === 0 && estilo.b === 32
            : estilo.grosor === 2
    )));
});

test("destacar una familia no dibujada avisa y no destaca nada", () => {
    const { api, estado } = apiFalsa();

    // Se olvidan las rectas de pruebas anteriores.
    borrarAsintotasDibujadas(api);

    const resultado = destacarFamiliaDeAsintotas(api, "1 / 2 π + k_{1} π");

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.deepEqual(estado.estilos, []);
});

test("al redibujar elimina las rectas anteriores", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }],
        horizontales: [{ valor: "0", lado: "ambos" }]
    }));

    const resultado = dibujarAsintotas(api, informeDeAsintotas());

    assert.deepEqual(estado.eliminados, ["as_1", "as_2"]);
    assert.deepEqual(resultado.etiquetas, []);
});

test("sin informe no crea nada y borra lo anterior", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }]
    }));

    const resultado = dibujarAsintotas(api, null);

    assert.deepEqual(estado.eliminados, ["as_1"]);
    assert.deepEqual(resultado, { etiquetas: [], advertencias: [] });
});

test("un fallo cosmético no elimina la recta", () => {
    const { api, estado } = apiFalsa({ fallarLineStyle: true });
    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }]
    }));

    assert.deepEqual(estado.comandos, ["x = 0"]);
    assert.deepEqual(resultado.etiquetas, ["as_1"]);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /discontinuar/);
});

test("los rótulos coinciden con el panel", () => {
    assert.equal(etiquetaVertical("0"), "x = 0");
    assert.equal(etiquetaHorizontal("1 / 2 π"), "y = π/2");
    assert.equal(etiquetaOblicua({ pendiente: "1", ordenada: "0" }), "y = x");
});

test("borrar sin API no lanza", () => {
    assert.doesNotThrow(() => borrarAsintotasDibujadas(undefined));
});

test("destacar una asíntota la engrosa y le da un granate más vivo", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }],
        horizontales: [{ valor: "0", lado: "ambos" }]
    }));
    estado.estilos = [];

    const resultado = destacarAsintotas(api, ["x = 0"]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["as_1"]);
    assert.deepEqual(estado.estilos, [
        { tipo: "color", nombre: "as_1", r: 200, g: 0, b: 60 },
        { tipo: "thickness", nombre: "as_1", grosor: 6 }
    ]);
});

test("un rótulo que no está dibujado no destaca nada y avisa", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({ verticales: [{ valor: "0" }] }));
    estado.estilos = [];

    const resultado = destacarAsintotas(api, ["y = 5"]);

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.deepEqual(estado.estilos, []);
});

test("quitar el destacado restaura el estilo de la asíntota", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({ verticales: [{ valor: "0" }] }));
    destacarAsintotas(api, ["x = 0"]);
    estado.estilos = [];

    quitarDestacadoDeAsintotas(api);

    assert.deepEqual(estado.estilos, [
        { tipo: "color", nombre: "as_1", r: 128, g: 0, b: 32 },
        { tipo: "thickness", nombre: "as_1", grosor: 2 }
    ]);

    // El registro queda vacío: una segunda llamada no restaura nada.
    estado.estilos = [];
    quitarDestacadoDeAsintotas(api);

    assert.deepEqual(estado.estilos, []);
});

test("al redibujar se olvida el destacado anterior", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({ verticales: [{ valor: "0" }] }));
    destacarAsintotas(api, ["x = 0"]);
    dibujarAsintotas(api, informeDeAsintotas({ verticales: [{ valor: "0" }] }));
    estado.estilos = [];

    quitarDestacadoDeAsintotas(api);

    assert.deepEqual(estado.estilos, []);
});

test("resaltar una asíntota sustituye al resaltado anterior y se quita al limpiar", () => {
    const { api, estado } = apiFalsa();

    dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "0" }],
        horizontales: [{ valor: "0", lado: "ambos" }]
    }));
    estado.estilos = [];

    const primero = resaltarAsintotas(api, ["x = 0"]);

    assert.deepEqual(primero.etiquetas, ["as_1"]);
    assert.deepEqual(estado.estilos, [
        { tipo: "color", nombre: "as_1", r: 200, g: 0, b: 60 },
        { tipo: "thickness", nombre: "as_1", grosor: 6 }
    ]);

    estado.estilos = [];
    const segundo = resaltarAsintotas(api, ["y = 0"]);

    assert.deepEqual(segundo.etiquetas, ["as_2"]);
    // Primero se restaura la anterior y después se destaca la nueva.
    assert.deepEqual(estado.estilos, [
        { tipo: "color", nombre: "as_1", r: 128, g: 0, b: 32 },
        { tipo: "thickness", nombre: "as_1", grosor: 2 },
        { tipo: "color", nombre: "as_2", r: 200, g: 0, b: 60 },
        { tipo: "thickness", nombre: "as_2", grosor: 6 }
    ]);

    estado.estilos = [];
    borrarResaltado(api);

    assert.deepEqual(estado.estilos, [
        { tipo: "color", nombre: "as_2", r: 128, g: 0, b: 32 },
        { tipo: "thickness", nombre: "as_2", grosor: 2 }
    ]);
});

