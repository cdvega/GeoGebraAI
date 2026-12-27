import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarResaltado,
    resaltarPuntos,
    resaltarTramos
} from "../app/src/geogebra/resaltado.js";
import { borrarTramos } from "../app/src/geogebra/tramos.js";
import { colorFuncion } from "../app/src/geogebra/leyenda.js";

/**
 * API falsa: registra comandos, objetos y estilos. Reconoce las funciones de
 * tramo (`t_1(x) = ...`), los puntos del resaltado y los textos LaTeX.
 */
function apiFalsa() {
    const estado = {
        comandos: [],
        colores: [],
        grosores: [],
        etiquetasVisibles: [],
        fijos: [],
        eliminados: []
    };
    const objetos = new Set();
    let contadorTextos = 0;

    const api = {
        evalCommand(comando) {
            estado.comandos.push(comando);

            // Objetos con etiqueta propia: puntos del resaltado y tramos.
            const creacion = /^(P_[A-Za-z]+_\d+|t_\d+)(?:\(x\))?\s*=/.exec(comando);

            if (creacion) {
                objetos.add(creacion[1]);
            }

            return true;
        },
        evalCommandGetLabels(comando) {
            estado.comandos.push(comando);

            if (/^Text\(/.test(comando)) {
                contadorTextos += 1;
                const etiqueta = `texto${contadorTextos}`;

                objetos.add(etiqueta);

                return etiqueta;
            }

            return "";
        },
        setColor(nombre, rojo, verde, azul) {
            estado.colores.push({ nombre, rojo, verde, azul });
        },
        setLineThickness(nombre, grosor) {
            estado.grosores.push({ nombre, grosor });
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

test("un tramo acotado se dibuja como If con trazo grueso y el color de f_1", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(api, [
        {
            inferior: { valor: "-1", incluido: false },
            superior: { valor: "1", incluido: false }
        }
    ]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["t_1"]);
    assert.ok(estado.comandos.includes("t_1(x) = If((-1) < x < (1), f_1(x))"));
    assert.deepEqual(estado.colores, [{ nombre: "t_1", ...colorFuncion(0) }]);
    assert.deepEqual(estado.grosores, [{ nombre: "t_1", grosor: 9 }]);
    assert.deepEqual(estado.etiquetasVisibles, [{ nombre: "t_1", visible: false }]);
    assert.deepEqual(estado.fijos, [
        { nombre: "t_1", fijo: true, seleccionable: false }
    ]);
});

test("las semirrectas se dibujan con su cota y su operador", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(api, [
        { inferior: null, superior: { valor: "-1", incluido: false } },
        { inferior: { valor: "1", incluido: true }, superior: null }
    ]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["t_1", "t_2"]);
    assert.ok(estado.comandos.includes("t_1(x) = If(x < (-1), f_1(x))"));
    assert.ok(estado.comandos.includes("t_2(x) = If(x >= (1), f_1(x))"));
});

test("las cotas simbólicas se escriben en sintaxis de GeoGebra", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(api, [
        { inferior: { valor: "1 / 2 π", incluido: false }, superior: null }
    ]);

    assert.deepEqual(resultado.advertencias, []);
    assert.ok(estado.comandos.includes("t_1(x) = If(x > (1 / 2 * pi), f_1(x))"));
});

test("un tramo que cubre toda la recta engrosa f_1 sin condición", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(api, [{ inferior: null, superior: null }]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["t_1"]);
    assert.ok(estado.comandos.includes("t_1(x) = f_1(x)"));
});

test("una cota en familia (k π) se omite con advertencia y no dibuja nada", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(api, [
        { inferior: { valor: "k_{1} π", incluido: false }, superior: null }
    ]);

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /cota k_\{1\} π/);
    assert.deepEqual(estado.comandos, []);
});

test("si un tramo no se puede dibujar, los demás siguen", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(api, [
        { inferior: { valor: "k_{1} π", incluido: false }, superior: null },
        { inferior: { valor: "0", incluido: true }, superior: null }
    ]);

    assert.deepEqual(resultado.etiquetas, ["t_1"]);
    assert.equal(resultado.advertencias.length, 1);
    assert.ok(estado.comandos.includes("t_1(x) = If(x >= (0), f_1(x))"));
});

test("si GeoGebra no crea la función del tramo, se advierte y no se rompe", () => {
    const { api } = apiFalsa();

    api.evalCommand = () => false;

    const resultado = resaltarTramos(api, [{ inferior: null, superior: null }]);

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
});

test("un resaltado de tramos sustituye al anterior", () => {
    const { api, estado } = apiFalsa();

    resaltarTramos(api, [{ inferior: null, superior: { valor: "0", incluido: false } }]);
    const segundo = resaltarTramos(api, [
        { inferior: { valor: "0", incluido: false }, superior: null }
    ]);

    assert.deepEqual(segundo.etiquetas, ["t_1"]);
    assert.deepEqual(estado.eliminados, ["t_1"]);
    assert.ok(estado.comandos.includes("t_1(x) = If(x > (0), f_1(x))"));
    assert.equal(estado.comandos.filter(comando => comando.includes("x < (0)")).length, 1);
});

test("resaltar un tramo quita el resaltado de puntos y al revés", () => {
    const { api, estado } = apiFalsa();

    const puntos = resaltarPuntos(api, [{ x: "0", y: "0" }]);

    assert.deepEqual(puntos.etiquetas, ["P_resaltado_1", "texto1"]);

    const tramo = resaltarTramos(api, [{ inferior: null, superior: null }]);

    assert.deepEqual(tramo.etiquetas, ["t_1"]);
    assert.deepEqual(estado.eliminados, ["texto1", "P_resaltado_1"]);

    estado.eliminados = [];
    const deNuevoPuntos = resaltarPuntos(api, [{ x: "1", y: "2" }]);

    assert.deepEqual(deNuevoPuntos.etiquetas, ["P_resaltado_1", "texto2"]);
    assert.deepEqual(estado.eliminados, ["t_1"]);
});

test("borrarTramos elimina los tramos dibujados y deja de actuar después", () => {
    const { api, estado } = apiFalsa();

    resaltarTramos(api, [
        { inferior: null, superior: { valor: "0", incluido: false } },
        { inferior: { valor: "0", incluido: true }, superior: null }
    ]);
    estado.eliminados = [];

    borrarTramos(api);

    assert.deepEqual(estado.eliminados, ["t_2", "t_1"]);
    // El registro queda vacío: una segunda llamada no borra nada.
    estado.eliminados = [];
    borrarTramos(api);

    assert.deepEqual(estado.eliminados, []);
});

test("borrarResaltado también elimina los tramos", () => {
    const { api, estado } = apiFalsa();

    resaltarTramos(api, [{ inferior: null, superior: null }]);
    borrarResaltado(api);

    assert.deepEqual(estado.eliminados, ["t_1"]);
});

test("el tramo se puede señalar sobre otra función, con su color", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarTramos(
        api,
        [{ inferior: null, superior: { valor: "1", incluido: false } }],
        { nombre: "f_2", color: colorFuncion(1) }
    );

    assert.deepEqual(resultado.advertencias, []);
    assert.ok(estado.comandos.includes("t_1(x) = If(x < (1), f_2(x))"));
    assert.deepEqual(estado.colores, [{ nombre: "t_1", ...colorFuncion(1) }]);
});

