import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarPuntosDibujados,
    dibujarPuntos
} from "../app/src/geogebra/puntos.js";

/** API falsa: registra los comandos y los objetos creados. */
function apiFalsa() {
    const estado = {
        comandos: [],
        colores: [],
        etiquetasVisibles: [],
        fijos: [],
        eliminados: []
    };
    const objetos = new Set();

    const api = {
        evalCommand(comando) {
            estado.comandos.push(comando);

            const creacion = /^(P_[A-Za-z]+_\d+)\s*=\s*\(/.exec(comando);

            if (creacion) {
                objetos.add(creacion[1]);
            }

            return true;
        },
        setColor(nombre, rojo, verde, azul) {
            estado.colores.push({ nombre, rojo, verde, azul });
        },
        setLabelVisible(nombre, visible) {
            estado.etiquetasVisibles.push({ nombre, visible });
        },
        setFixed(nombre, fijo, seleccionable) {
            estado.fijos.push({ nombre, fijo, seleccionable });
        },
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

function informesDeEjemplo() {
    return {
        extremos: { extremos: [{ x: "-1", y: "2", tipo: "maximo" }] },
        curvatura: { inflexion: { puntos: [{ x: "0", y: "0" }] } },
        cortes: { cortesX: ["-1", "1"], corteY: "-1" }
    };
}

test("dibuja extremos, inflexión y cortes como puntos", () => {
    const { api, estado } = apiFalsa();

    const resultado = dibujarPuntos(api, informesDeEjemplo());

    assert.deepEqual(resultado.etiquetas, [
        "P_extremo_1",
        "P_inflexion_1",
        "P_corte_1",
        "P_corte_2",
        "P_corte_3"
    ]);

    assert.ok(estado.comandos.some(c => c.startsWith("P_extremo_1 = (")));
    assert.ok(estado.comandos.some(c => c.startsWith("P_inflexion_1 = (")));
    assert.ok(estado.comandos.some(c => c.startsWith("P_corte_3 = (0,")));

    assert.ok(estado.comandos.includes("SetPointStyle(P_extremo_1, 0)"));
    assert.ok(estado.comandos.includes("SetPointSize(P_extremo_1, 4)"));
    assert.equal(estado.colores.length, 5);
    assert.ok(estado.etiquetasVisibles.every(item => item.visible === false));
});

test("omite familias k, puntos crudos y valores no traducibles", () => {
    const { api } = apiFalsa();

    const resultado = dibujarPuntos(api, {
        extremos: { extremos: [{ crudo: "foo" }] },
        curvatura: { inflexion: { puntos: [{ crudo: "bar" }] } },
        cortes: { cortesX: ["k_{1} π"], corteY: null }
    });

    assert.deepEqual(resultado.etiquetas, []);
});

test("sin informes no dibuja nada y no falla", () => {
    const { api, estado } = apiFalsa();

    assert.deepEqual(dibujarPuntos(api, {}).etiquetas, []);
    assert.equal(estado.comandos.length, 0);

    assert.deepEqual(dibujarPuntos(null, informesDeEjemplo()).etiquetas, []);
});

test("borrar elimina los puntos dibujados antes", () => {
    const { api, estado } = apiFalsa();

    dibujarPuntos(api, informesDeEjemplo());

    borrarPuntosDibujados(api);

    assert.deepEqual(estado.eliminados.sort(), [
        "P_corte_1",
        "P_corte_2",
        "P_corte_3",
        "P_extremo_1",
        "P_inflexion_1"
    ].sort());
});

test("un redibujado borra los anteriores y crea los nuevos", () => {
    const { api, estado } = apiFalsa();

    dibujarPuntos(api, informesDeEjemplo());
    const eliminadosAntes = estado.eliminados.length;

    dibujarPuntos(api, { cortes: { cortesX: ["2"], corteY: null } });

    assert.equal(estado.eliminados.length, eliminadosAntes + 5);
});
