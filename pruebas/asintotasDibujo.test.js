import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarAsintotasDibujadas,
    dibujarAsintotas
} from "../app/src/geogebra/asintotas.js";
import {
    etiquetaHorizontal,
    etiquetaOblicua,
    etiquetaVertical
} from "../app/src/presentacion/asintotas.js";

function apiFalsa({ fallarLineStyle = false } = {}) {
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

test("no dibuja una familia infinita de verticales", () => {
    const { api, estado } = apiFalsa();
    const resultado = dibujarAsintotas(api, informeDeAsintotas({
        verticales: [{ valor: "k_{1} π + 1/2 π" }]
    }));

    assert.deepEqual(estado.comandos, []);
    assert.deepEqual(resultado.etiquetas, []);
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

