import test from "node:test";
import assert from "node:assert/strict";

import {
    borrarIntervalosDibujados,
    dibujarIntervalos
} from "../app/src/geogebra/intervalos.js";
import { contieneFamilias } from "../app/src/presentacion/lineas.js";
import {
    borrarResaltado,
    resaltarDominio,
    resaltarRecorrido
} from "../app/src/geogebra/resaltado.js";

/** Ventana visible por defecto: x ∈ [−4, 4], y ∈ [−3, 3]. */
const VENTANA = Object.freeze({
    xMinimo: -4,
    xMaximo: 4,
    yMinimo: -3,
    yMaximo: 3,
    anchoPixeles: 800,
    altoPixeles: 600
});

/**
 * API falsa: crea y registra segmentos e ignora el resto; mide la ventana
 * visible con `Corner` y `getXcoord`/`getYcoord`.
 */
function apiFalsa(ventana = VENTANA) {
    const estado = {
        comandos: [],
        colores: [],
        grosores: [],
        etiquetasVisibles: [],
        fijos: [],
        estilos: [],
        eliminados: []
    };
    const objetos = new Set();

    const api = {
        evalCommand(comando) {
            if (/^Set/.test(comando)) {
                estado.estilos.push(comando);
            }

            return true;
        },
        evalCommandGetLabels(comando) {
            estado.comandos.push(comando);

            const creacion = /^(s_\d+|P_hueco_\d+(?:_fondo)?|P_cerrado_\d+)\s*=/.exec(comando);

            if (!creacion) {
                return "";
            }

            objetos.add(creacion[1]);

            return creacion[1];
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

function intervalo(inferior, superior) {
    return { punto: null, inferior, superior };
}

test("contieneFamilias detecta cotas, puntos y exclusiones con k", () => {
    assert.equal(contieneFamilias({ tipo: "recta", exclusiones: [] }), false);
    assert.equal(contieneFamilias({ tipo: "recta", exclusiones: ["1"] }), false);
    assert.equal(contieneFamilias({ tipo: "recta", exclusiones: ["k_{1} π"] }), true);

    assert.equal(contieneFamilias({
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "0", incluido: false }, null)],
        exclusiones: []
    }), false);

    assert.equal(contieneFamilias({
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "k_{1} π", incluido: false }, null)],
        exclusiones: []
    }), true);
});

test("dominio en dos intervalos abiertos: huecos y segmentos recortados a la ventana", () => {
    const { api, estado } = apiFalsa();

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [
            intervalo(null, { valor: "0", incluido: false }),
            intervalo({ valor: "2", incluido: false }, null)
        ],
        exclusiones: []
    });

    assert.deepEqual(resultado.advertencias, []);
    // Los segmentos llegan exactos a las cotas y los marcadores de agujero
    // (fondo blanco + círculo hueco) se dibujan encima, en el mismo punto.
    assert.deepEqual(resultado.etiquetas, [
        "s_1", "s_2",
        "P_hueco_1_fondo", "P_hueco_1",
        "P_hueco_2_fondo", "P_hueco_2"
    ]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((-4, 0), (0, 0))",
        "s_2 = Segment((2, 0), (4, 0))",
        "P_hueco_1_fondo = (0, 0)",
        "P_hueco_1 = (0, 0)",
        "P_hueco_2_fondo = (2, 0)",
        "P_hueco_2 = (2, 0)"
    ]);
    assert.deepEqual(estado.colores, [
        { nombre: "s_1", rojo: 200, verde: 0, azul: 60 },
        { nombre: "s_2", rojo: 200, verde: 0, azul: 60 },
        { nombre: "P_hueco_1_fondo", rojo: 255, verde: 255, azul: 255 },
        { nombre: "P_hueco_1", rojo: 200, verde: 0, azul: 60 },
        { nombre: "P_hueco_2_fondo", rojo: 255, verde: 255, azul: 255 },
        { nombre: "P_hueco_2", rojo: 200, verde: 0, azul: 60 }
    ]);
    assert.deepEqual(estado.grosores, [
        { nombre: "s_1", grosor: 9 },
        { nombre: "s_2", grosor: 9 }
    ]);
    assert.deepEqual(estado.estilos, [
        "SetPointStyle(P_hueco_1_fondo, 0)",
        "SetPointSize(P_hueco_1_fondo, 6)",
        "SetPointStyle(P_hueco_1, 2)",
        "SetPointSize(P_hueco_1, 6)",
        "SetPointStyle(P_hueco_2_fondo, 0)",
        "SetPointSize(P_hueco_2_fondo, 6)",
        "SetPointStyle(P_hueco_2, 2)",
        "SetPointSize(P_hueco_2, 6)"
    ]);
    assert.deepEqual(estado.etiquetasVisibles, [
        { nombre: "s_1", visible: false },
        { nombre: "s_2", visible: false },
        { nombre: "P_hueco_1_fondo", visible: false },
        { nombre: "P_hueco_1", visible: false },
        { nombre: "P_hueco_2_fondo", visible: false },
        { nombre: "P_hueco_2", visible: false }
    ]);
    assert.equal(estado.fijos.length, 6);
    assert.ok(estado.fijos.every(fijo => fijo.fijo === true && fijo.seleccionable === false));

    estado.eliminados = [];
    borrarIntervalosDibujados(api);

    assert.deepEqual(estado.eliminados, [
        "P_hueco_2", "P_hueco_2_fondo",
        "P_hueco_1", "P_hueco_1_fondo",
        "s_2", "s_1"
    ]);
});

test("las cotas simbólicas se escriben exactas en el segmento y en sus puntos", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo(
            { valor: "0", incluido: true },
            { valor: "1 / 2 π", incluido: true }
        )],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, ["s_1", "P_cerrado_1", "P_cerrado_2"]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (1 / 2 * pi, 0))",
        "P_cerrado_1 = (0, 0)",
        "P_cerrado_2 = (1 / 2 * pi, 0)"
    ]);
});

test("una cota simbólica abierta lleva su agujero con el texto exacto", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo(
            { valor: "0", incluido: true },
            { valor: "1 / 2 π", incluido: false }
        )],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, [
        "s_1", "P_hueco_1_fondo", "P_hueco_1", "P_cerrado_1"
    ]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (1 / 2 * pi, 0))",
        "P_hueco_1_fondo = (1 / 2 * pi, 0)",
        "P_hueco_1 = (1 / 2 * pi, 0)",
        "P_cerrado_1 = (0, 0)"
    ]);
});


test("recta resalta el eje visible entero y rectaMenosPuntos lo parte con hueco", () => {
    const { api, estado } = apiFalsa();

    dibujarIntervalos(api, { tipo: "recta", exclusiones: [] });

    assert.deepEqual(estado.comandos, ["s_1 = Segment((-4, 0), (4, 0))"]);

    borrarIntervalosDibujados(api);
    estado.comandos = [];

    dibujarIntervalos(api, {
        tipo: "rectaMenosPuntos",
        puntos: ["1"],
        exclusiones: []
    });

    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((-4, 0), (1, 0))",
        "s_2 = Segment((1, 0), (4, 0))",
        "P_hueco_1_fondo = (1, 0)",
        "P_hueco_1 = (1, 0)"
    ]);
});

test("las exclusiones parten el segmento con agujero aunque sea toda la recta", () => {
    const { api, estado } = apiFalsa();

    dibujarIntervalos(api, { tipo: "recta", exclusiones: ["0"] });

    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((-4, 0), (0, 0))",
        "s_2 = Segment((0, 0), (4, 0))",
        "P_hueco_1_fondo = (0, 0)",
        "P_hueco_1 = (0, 0)"
    ]);
});

test("una cota abierta en un extremo marca el agujero y el segmento llega a la cota", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "0", incluido: false }, null)],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, ["s_1", "P_hueco_1_fondo", "P_hueco_1"]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (4, 0))",
        "P_hueco_1_fondo = (0, 0)",
        "P_hueco_1 = (0, 0)"
    ]);
});

test("una cota cerrada no deja hueco y marca un punto relleno", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "0", incluido: true }, null)],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, ["s_1", "P_cerrado_1"]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (4, 0))",
        "P_cerrado_1 = (0, 0)"
    ]);
});

test("un intervalo cerrado por los dos lados lleva dos puntos rellenos", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo(
            { valor: "0", incluido: true },
            { valor: "1", incluido: true }
        )],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, ["s_1", "P_cerrado_1", "P_cerrado_2"]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (1, 0))",
        "P_cerrado_1 = (0, 0)",
        "P_cerrado_2 = (1, 0)"
    ]);
    assert.deepEqual(estado.colores, [
        { nombre: "s_1", rojo: 200, verde: 0, azul: 60 },
        { nombre: "P_cerrado_1", rojo: 200, verde: 0, azul: 60 },
        { nombre: "P_cerrado_2", rojo: 200, verde: 0, azul: 60 }
    ]);
    assert.deepEqual(estado.estilos, [
        "SetPointStyle(P_cerrado_1, 0)",
        "SetPointSize(P_cerrado_1, 6)",
        "SetPointStyle(P_cerrado_2, 0)",
        "SetPointSize(P_cerrado_2, 6)"
    ]);
});

test("un intervalo abierto por los dos lados deja dos huecos", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo(
            { valor: "-1", incluido: false },
            { valor: "2", incluido: false }
        )],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, [
        "s_1",
        "P_hueco_1_fondo", "P_hueco_1",
        "P_hueco_2_fondo", "P_hueco_2"
    ]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((-1, 0), (2, 0))",
        "P_hueco_1_fondo = (-1, 0)",
        "P_hueco_1 = (-1, 0)",
        "P_hueco_2_fondo = (2, 0)",
        "P_hueco_2 = (2, 0)"
    ]);
});

test("los agujeros también se dibujan en el eje Y", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    const resultado = dibujarIntervalos(api, {
        tipo: "rectaMenosPuntos",
        puntos: ["0"],
        exclusiones: []
    }, { eje: "y" });

    assert.deepEqual(resultado.etiquetas, [
        "s_1", "s_2", "P_hueco_1_fondo", "P_hueco_1"
    ]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, -3), (0, 0))",
        "s_2 = Segment((0, 0), (0, 3))",
        "P_hueco_1_fondo = (0, 0)",
        "P_hueco_1 = (0, 0)"
    ]);
});

test("el recorrido se resalta sobre el eje Y", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarRecorrido(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "0", incluido: true }, null)],
        exclusiones: []
    });

    assert.deepEqual(resultado.advertencias, []);
    // Recorrido [0, +∞): punto cerrado en (0, 0) sobre el eje Y.
    assert.deepEqual(resultado.etiquetas, ["s_1", "P_cerrado_1"]);
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (0, 3))",
        "P_cerrado_1 = (0, 0)"
    ]);
});

test("un recorrido de valores aislados se dibuja con puntos cerrados en el eje Y", () => {
    const { api, estado } = apiFalsa();

    const resultado = resaltarRecorrido(api, {
        tipo: "intervalos",
        intervalos: [
            { punto: "-1", inferior: null, superior: null },
            { punto: "1", inferior: null, superior: null }
        ],
        exclusiones: []
    });

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(resultado.etiquetas, ["P_cerrado_1", "P_cerrado_2"]);
    assert.deepEqual(estado.comandos, [
        "P_cerrado_1 = (0, -1)",
        "P_cerrado_2 = (0, 1)"
    ]);
});

test("un intervalo fuera de la ventana no se dibuja y uno que cruza se recorta", () => {
    const { api, estado } = apiFalsa();

    // Se olvidan los segmentos de pruebas anteriores.
    borrarIntervalosDibujados(api);

    const fuera = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "5", incluido: true }, { valor: "6", incluido: false })],
        exclusiones: []
    });

    assert.deepEqual(fuera.etiquetas, []);
    assert.deepEqual(estado.comandos, []);

    const cruza = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "-10", incluido: true }, { valor: "10", incluido: false })],
        exclusiones: []
    });

    assert.deepEqual(cruza.etiquetas, ["s_1"]);
    assert.deepEqual(estado.comandos, ["s_1 = Segment((-4, 0), (4, 0))"]);
});

test("una exclusión en familia se concreta a los miembros de la ventana visible", () => {
    const { api, estado } = apiFalsa();

    borrarIntervalosDibujados(api);

    // Ventana x ∈ [−4, 4]: de `1 / 2 π + k π` caen −π/2 (k = −1) y π/2 (k = 0).
    const resultado = dibujarIntervalos(api, {
        tipo: "recta",
        exclusiones: ["1 / 2 π + k_{1} π"]
    });

    assert.deepEqual(resultado.advertencias, []);
    // 3 segmentos + 2 marcadores (fondo y círculo de cada hueco).
    assert.equal(resultado.etiquetas.length, 7);

    const segmentos = estado.comandos.filter(comando => comando.startsWith("s_"));
    const huecos = estado.comandos.filter(comando => comando.startsWith("P_hueco_"));

    assert.equal(segmentos.length, 3);
    assert.equal(huecos.length, 4);
    assert.match(segmentos.join(" | "), /Segment\(\(-4, 0\), \(-1\.5707963267948966, 0\)\)/);
    assert.match(huecos.join(" | "), /P_hueco_1_fondo = \(-1\.5707963267948966, 0\)/);
    assert.match(huecos.join(" | "), /P_hueco_2_fondo = \(1\.5707963267948966, 0\)/);
});

test("las estructuras con familias en las cotas no se resaltan y avisan", () => {
    const { api, estado } = apiFalsa();

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "k_{1} π", incluido: true }, { valor: "2", incluido: false })],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /familias/);
    assert.deepEqual(estado.comandos, []);
});

test("sin ventana visible no se resalta y se avisa", () => {
    const { api, estado } = apiFalsa(null);

    const resultado = dibujarIntervalos(api, { tipo: "recta", exclusiones: [] });

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /ventana visible/);
    assert.deepEqual(estado.comandos, []);
});

test("una cota que no se puede situar avisa y no dibuja nada", () => {
    const { api, estado } = apiFalsa();

    const resultado = dibujarIntervalos(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "abc", incluido: false }, null)],
        exclusiones: []
    });

    assert.deepEqual(resultado.etiquetas, []);
    assert.equal(resultado.advertencias.length, 1);
    assert.match(resultado.advertencias[0].mensaje, /cota abc/);
    assert.deepEqual(estado.comandos, []);
});

test("resaltar el dominio sustituye al anterior y borrarResaltado lo limpia", () => {
    const { api, estado } = apiFalsa();

    const primero = resaltarDominio(api, { tipo: "recta", exclusiones: [] });

    assert.deepEqual(primero.etiquetas, ["s_1"]);

    estado.eliminados = [];
    estado.comandos = [];
    const segundo = resaltarDominio(api, {
        tipo: "intervalos",
        intervalos: [intervalo({ valor: "0", incluido: true }, null)],
        exclusiones: []
    });

    assert.deepEqual(segundo.etiquetas, ["s_1", "P_cerrado_1"]);
    assert.deepEqual(
        estado.eliminados.filter(nombre => nombre.startsWith("s_")),
        ["s_1"]
    );
    assert.deepEqual(estado.comandos, [
        "s_1 = Segment((0, 0), (4, 0))",
        "P_cerrado_1 = (0, 0)"
    ]);

    estado.eliminados = [];
    borrarResaltado(api);

    assert.deepEqual(
        estado.eliminados.filter(nombre => nombre.startsWith("s_")),
        ["s_1"]
    );
    assert.ok(estado.eliminados.includes("P_cerrado_1"));
});
