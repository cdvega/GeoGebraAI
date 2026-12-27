import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarResaltado,
    resaltarPuntos
} from "../app/src/geogebra/resaltado.js";
import { colorFuncion } from "../app/src/geogebra/leyenda.js";

/** Ventana visible por defecto: x ∈ [−4, 4]. */
const VENTANA_POR_DEFECTO = Object.freeze({
    xMinimo: -4,
    xMaximo: 4,
    yMinimo: -3,
    yMaximo: 3,
    anchoPixeles: 800,
    altoPixeles: 600
});

/**
 * API falsa: registra los comandos, los objetos creados y las consultas al
 * CAS; responde a `Simplify` con `respuestas` y mide la ventana visible.
 */
function apiFalsa({ respuestas = {}, ventana = VENTANA_POR_DEFECTO } = {}) {
    const estado = {
        comandos: [],
        colores: [],
        etiquetasVisibles: [],
        fijos: [],
        eliminados: [],
        consultas: []
    };
    const objetos = new Set();
    const coordenadas = {
        P_corner_1: { x: ventana?.xMinimo, y: ventana?.yMinimo },
        P_corner_3: { x: ventana?.xMaximo, y: ventana?.yMaximo },
        P_corner_5: { x: ventana?.anchoPixeles, y: ventana?.altoPixeles }
    };
    let contadorTextos = 0;

    const api = {
        setPerspective() {},
        evalCommandCAS(entrada) {
            estado.consultas.push(entrada);

            return respuestas[entrada] ?? "?";
        },
        getXcoord(nombre) {
            return coordenadas[nombre]?.x;
        },
        getYcoord(nombre) {
            return coordenadas[nombre]?.y;
        },
        evalCommand(comando) {
            estado.comandos.push(comando);

            const creacion = /^(P_[A-Za-z]+_\d+)\s*=\s*\(/.exec(comando);

            if (creacion) {
                objetos.add(creacion[1]);
            }

            return true;
        },
        // `Text(<LaTeX>, <punto>, false, true, 1, 1)` devuelve su etiqueta.
        evalCommandGetLabels(comando) {
            estado.comandos.push(comando);

            if (!/^Text\(/.test(comando)) {
                return "";
            }

            contadorTextos += 1;
            const etiqueta = `texto${contadorTextos}`;

            objetos.add(etiqueta);

            return etiqueta;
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

test("señala el punto y escribe sus coordenadas en LaTeX a su lado", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarPuntos(api, [{ x: "-1", y: "2 / 3" }]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["P_resaltado_1", "texto1"]);
    assert.ok(estado.comandos.includes("P_resaltado_1 = (-1, 2 / 3)"));
    assert.ok(estado.comandos.includes("SetPointStyle(P_resaltado_1, 0)"));
    assert.ok(estado.comandos.includes("SetPointSize(P_resaltado_1, 4)"));
    // Coordenadas en LaTeX, ancladas al punto y alineadas arriba-derecha.
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(-1, \\frac{2}{3}\\right)\", P_resaltado_1, false, true, 1, 1)"
    ));

    // El rótulo de los objetos está oculto: el texto es el objeto LaTeX.
    assert.deepEqual(estado.etiquetasVisibles, [
        { nombre: "P_resaltado_1", visible: false },
        { nombre: "texto1", visible: false }
    ]);
    // Punto y texto van en el color de f_1.
    assert.deepEqual(
        estado.colores.map(color => color.nombre).sort(),
        ["P_resaltado_1", "texto1"].sort()
    );
});

test("señala todos los puntos que recibe (varios cortes a la vez)", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarPuntos(api, [
        { x: "-sqrt(3)", y: "0" },
        { x: "sqrt(3)", y: "0" }
    ]);

    assert.deepEqual(resultado.etiquetas, [
        "P_resaltado_1", "texto1",
        "P_resaltado_2", "texto2"
    ]);
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(-\\sqrt{3}, 0\\right)\", P_resaltado_1, false, true, 1, 1)"
    ));
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(\\sqrt{3}, 0\\right)\", P_resaltado_2, false, true, 1, 1)"
    ));
});

test("ignora los valores que no se pueden dibujar", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarPuntos(api, [
        { x: "k_1 π", y: "0" },
        { x: "1 / 2 π", y: "?" }
    ]);

    assert.deepEqual(resultado.etiquetas, []);
    assert.deepEqual(estado.comandos, []);
});

test("si el texto LaTeX no se puede crear, el punto se queda", () => {
    const { api, estado } = apiFalsa();

    api.evalCommandGetLabels = () => "";

    const resultado = resaltarPuntos(api, [{ x: "0", y: "0" }]);

    assert.deepEqual(resultado.etiquetas, ["P_resaltado_1"]);
    assert.equal(resultado.advertencias.length, 1);
});

test("el resaltado nuevo sustituye al anterior", () => {
    const { api, estado } = apiFalsa();

    resaltarPuntos(api, [{ x: "0", y: "0" }]);
    const segundo = resaltarPuntos(api, [{ x: "1", y: "2" }]);

    assert.deepEqual(segundo.etiquetas, ["P_resaltado_1", "texto2"]);
    // Se borra el texto (anclado al punto) antes que el punto.
    assert.deepEqual(estado.eliminados, ["texto1", "P_resaltado_1"]);
});

test("borrarResaltado elimina los marcadores y deja de actuar después", () => {
    const { api, estado } = apiFalsa();

    resaltarPuntos(api, [{ x: "0", y: "0" }]);
    borrarResaltado(api);

    assert.deepEqual(estado.eliminados, ["texto1", "P_resaltado_1"]);

    estado.eliminados = [];
    borrarResaltado(api);

    assert.deepEqual(estado.eliminados, []);
});

test("una familia se señala en la ventana visible, con la abscisa simplificada", () => {
    const { api, estado } = apiFalsa({
        respuestas: {
            "Simplify((-1) π)": "-π",
            "Simplify((0) π)": "0",
            "Simplify((1) π)": "π"
        }
    });

    // x = k π en (−4, 4): k = −1, 0 y 1.
    const resultado = resaltarPuntos(api, [
        { x: "k_{1} π", y: "0", familia: true }
    ]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, [
        "P_resaltado_1", "texto1",
        "P_resaltado_2", "texto2",
        "P_resaltado_3", "texto3"
    ]);
    assert.ok(estado.consultas.includes("Simplify((-1) π)"));
    assert.ok(estado.comandos.includes("P_resaltado_1 = (-pi, 0)"));
    assert.ok(estado.comandos.includes("P_resaltado_2 = (0, 0)"));
    assert.ok(estado.comandos.includes("P_resaltado_3 = (pi, 0)"));
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(-\\pi, 0\\right)\", P_resaltado_1, false, true, 1, 1)"
    ));
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(0, 0\\right)\", P_resaltado_2, false, true, 1, 1)"
    ));
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(\\pi, 0\\right)\", P_resaltado_3, false, true, 1, 1)"
    ));
});

test("una familia desplazada (1 / 2 π + k π) se señala en la ventana", () => {
    const { api, estado } = apiFalsa({
        respuestas: {
            "Simplify(1 / 2 π + (-1) π)": "-1 / 2 π",
            "Simplify(1 / 2 π + (0) π)": "1 / 2 π"
        }
    });

    // x = 1 / 2 π + k π en (−4, 4): k = −1 (−π/2) y k = 0 (π/2).
    const resultado = resaltarPuntos(api, [
        { x: "1 / 2 π + k_{1} π", y: "1", familia: true }
    ]);

    assert.deepEqual(resultado.etiquetas, [
        "P_resaltado_1", "texto1",
        "P_resaltado_2", "texto2"
    ]);
    assert.ok(estado.comandos.includes("P_resaltado_1 = (-1 / 2 * pi, 1)"));
    assert.ok(estado.comandos.includes("P_resaltado_2 = (1 / 2 * pi, 1)"));
});

test("una familia sin ordenada calcula la ordenada de cada punto con f_1(x)", () => {
    const { api, estado } = apiFalsa({
        respuestas: {
            "Simplify((-1) π)": "-π",
            "Simplify((0) π)": "0",
            "Simplify((1) π)": "π",
            "f_1(-π)": "0",
            "f_1(0)": "0",
            "f_1(π)": "0"
        }
    });

    // x = k π en (−4, 4): k = −1, 0 y 1; la ordenada se pide para cada punto.
    const resultado = resaltarPuntos(api, [
        { x: "k_{1} π", y: null, familia: true }
    ]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, [
        "P_resaltado_1", "texto1",
        "P_resaltado_2", "texto2",
        "P_resaltado_3", "texto3"
    ]);
    assert.ok(estado.consultas.includes("f_1(-π)"));
    assert.ok(estado.consultas.includes("f_1(0)"));
    assert.ok(estado.consultas.includes("f_1(π)"));
    assert.ok(estado.comandos.includes("P_resaltado_1 = (-pi, 0)"));
    assert.ok(estado.comandos.includes("P_resaltado_2 = (0, 0)"));
    assert.ok(estado.comandos.includes("P_resaltado_3 = (pi, 0)"));
});

test("sen(x): la familia de extremos alterna máximos (1) y mínimos (−1)", () => {
    const { api, estado } = apiFalsa({
        respuestas: {
            "Simplify(1 / 2 π + (-1) π)": "-1 / 2 π",
            "Simplify(1 / 2 π + (0) π)": "1 / 2 π",
            "f_1(-1 / 2 π)": "-1",
            "f_1(1 / 2 π)": "1"
        }
    });

    // x = 1 / 2 π + k π en (−4, 4): k = −1 (−π/2, mínimo) y k = 0 (π/2, máximo).
    const resultado = resaltarPuntos(api, [
        { x: "1 / 2 π + k_{1} π", y: null, familia: true }
    ]);

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, [
        "P_resaltado_1", "texto1",
        "P_resaltado_2", "texto2"
    ]);
    assert.ok(estado.comandos.includes("P_resaltado_1 = (-1 / 2 * pi, -1)"));
    assert.ok(estado.comandos.includes("P_resaltado_2 = (1 / 2 * pi, 1)"));
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(\\frac{-1}{2}\\,\\pi, -1\\right)\", P_resaltado_1, false, true, 1, 1)"
    ));
    assert.ok(estado.comandos.includes(
        "Text(\"\\left(\\frac{1}{2}\\,\\pi, 1\\right)\", P_resaltado_2, false, true, 1, 1)"
    ));
});

test("si el CAS no da la ordenada de un punto, se advierte y no se dibuja", () => {
    const { api } = apiFalsa({
        respuestas: {
            "Simplify((-1) π)": "-π",
            "Simplify((0) π)": "0",
            "Simplify((1) π)": "π"
        }
    });

    const resultado = resaltarPuntos(api, [
        { x: "k_{1} π", y: null, familia: true }
    ]);

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 3);
    assert.match(resultado.advertencias[0].mensaje, /ordenada/);
});

test("con demasiados puntos de una familia en la ventana no se señala", () => {
    const { api } = apiFalsa({
        ventana: {
            xMinimo: -1000,
            xMaximo: 1000,
            yMinimo: -3,
            yMaximo: 3,
            anchoPixeles: 800,
            altoPixeles: 600
        }
    });

    const resultado = resaltarPuntos(api, [
        { x: "k_{1} π", y: "0", familia: true }
    ]);

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /ventana visible/);
});

test("una familia sin ordenada puede calcularse con otra función (f_2)", () => {
    const { api, estado } = apiFalsa({
        respuestas: {
            "Simplify((-1) π)": "-π",
            "Simplify((0) π)": "0",
            "Simplify((1) π)": "π",
            "f_2(-π)": "1",
            "f_2(0)": "1",
            "f_2(π)": "1"
        }
    });

    const resultado = resaltarPuntos(
        api,
        [{ x: "k_{1} π", y: null, familia: true }],
        { nombre: "f_2", color: colorFuncion(1) }
    );

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, [
        "P_resaltado_1", "texto1",
        "P_resaltado_2", "texto2",
        "P_resaltado_3", "texto3"
    ]);
    assert.ok(estado.consultas.includes("f_2(-π)"));
    assert.ok(estado.comandos.includes("P_resaltado_1 = (-pi, 1)"));
    assert.deepEqual(
        estado.colores.filter(color => color.nombre === "P_resaltado_1"),
        [{ nombre: "P_resaltado_1", ...colorFuncion(1) }]
    );
});
