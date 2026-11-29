import test from "node:test";
import assert from "node:assert/strict";

import { crearFuncionNormal } from "../app/src/matematicas/index.js";
import { construirFunciones } from "../app/src/escenaFunciones.js";
import { crearModelos, representarFunciones } from "../app/src/main.js";

/**
 * API falsa de GeoGebra: registra comandos y llamadas, simula la sonda
 * angular y las coordenadas de las esquinas de la vista.
 */
function crearApiFalsa(opciones = {}) {
    const {
        valorSonda = Math.sin(1),
        xmlDeSonda,
        fallar = () => false
    } = opciones;

    const ESQUINAS = Object.freeze({
        1: [-10, -10],
        3: [10, 10],
        4: [-10, 10],
        5: [800, 600]
    });

    const comandos = [];
    const valores = new Map();
    const coordenadas = new Map();
    const eliminados = [];
    const llamadas = [];
    let objetos = 0;
    let textos = 0;

    const api = {
        evalCommand(comando) {
            comandos.push(comando);

            if (fallar(comando)) {
                return false;
            }

            const esquina = /^(\w+) = Corner\(1, (\d)\)$/.exec(comando);

            if (esquina) {
                coordenadas.set(esquina[1], ESQUINAS[esquina[2]]);
            }

            const etiqueta = /^\s*([A-Za-z][A-Za-z0-9_]*)/.exec(comando);

            if (etiqueta) {
                valores.set(etiqueta[1], valorSonda);
                objetos += 1;
            }

            return true;
        },

        evalCommandGetLabels(comando) {
            comandos.push(comando);

            if (fallar(comando)) {
                return "";
            }

            textos += 1;
            objetos += 1;

            return `d_leyenda_${textos}`;
        },

        getXML(etiqueta) {
            if (etiqueta === "d_unidad_prueba" && xmlDeSonda !== undefined) {
                return xmlDeSonda;
            }

            if (!valores.has(etiqueta)) {
                return "";
            }

            return `<element type="numeric"><value val="${valores.get(etiqueta)}"/></element>`;
        },

        getXcoord(etiqueta) {
            return coordenadas.get(etiqueta)?.[0] ?? 0;
        },

        getYcoord(etiqueta) {
            return coordenadas.get(etiqueta)?.[1] ?? 0;
        },

        deleteObject(etiqueta) {
            eliminados.push(etiqueta);
            valores.delete(etiqueta);
            coordenadas.delete(etiqueta);
            objetos -= 1;
        },

        setValue(etiqueta, valor) {
            valores.set(etiqueta, valor);
        },

        setVisible(etiqueta, valor) {
            llamadas.push({ metodo: "setVisible", etiqueta, valor });
        },

        setLabelVisible(etiqueta, valor) {
            llamadas.push({ metodo: "setLabelVisible", etiqueta, valor });
        },

        setLabelStyle(etiqueta, valor) {
            llamadas.push({ metodo: "setLabelStyle", etiqueta, valor });
        },

        setCaption(etiqueta, valor) {
            llamadas.push({ metodo: "setCaption", etiqueta, valor });
        },

        setColor(etiqueta, rojo, verde, azul) {
            llamadas.push({ metodo: "setColor", etiqueta, color: [rojo, verde, azul] });
        },

        newConstruction() {
            comandos.length = 0;
            valores.clear();
            coordenadas.clear();
            eliminados.length = 0;
            llamadas.length = 0;
            objetos = 0;
        },

        getObjectNumber() {
            return objetos;
        }
    };

    return { api, comandos, valores, eliminados, llamadas };
}

test("crea la sonda, los deslizadores y la función en ese orden", () => {
    const { api, comandos, eliminados, valores, llamadas } = crearApiFalsa();

    const informe = construirFunciones(api, [
        { id: 1, modelo: crearFuncionNormal("a*x + b") }
    ]);

    assert.equal(informe.unidadAngular, "radianes");
    assert.deepEqual(informe.etiquetas, ["f_1"]);
    assert.deepEqual(informe.parametros, ["a", "b"]);
    assert.equal(informe.leyenda.length, 1);
    assert.deepEqual(informe.advertencias, []);

    assert.equal(comandos[0], "d_unidad_prueba = sin(1)");
    assert.equal(comandos[1], "a = Slider(-5, 5, 0.1)");
    assert.equal(comandos[2], "b = Slider(-5, 5, 0.1)");
    assert.equal(comandos[3], "f_1(x) = a * x + b");
    assert.ok(comandos.includes("d_esquina = Corner(1, 4)"));

    // La leyenda lleva el nombre y la forma simbólica con parámetros.
    const leyenda = comandos.find(comando => comando.startsWith("Text("));

    assert.ok(leyenda.includes('"f_1(x) = a\\,x + b"'));
    assert.match(leyenda, /d_esquina \+ \(/);
    assert.match(leyenda, /, false, true, 1, -1\)$/);

    // Junto a la gráfica solo se muestra f_1(x).
    assert.ok(llamadas.some(llamada => llamada.metodo === "setCaption"
        && llamada.etiqueta === "f_1"
        && llamada.valor === "f_1(x)"));

    assert.ok(llamadas.some(llamada => llamada.metodo === "setLabelStyle"
        && llamada.etiqueta === "f_1"
        && llamada.valor === 3));

    // La función y su línea de leyenda comparten color.
    assert.deepEqual(
        llamadas
            .filter(llamada => llamada.metodo === "setColor")
            .map(llamada => llamada.color),
        [[21, 101, 192], [21, 101, 192]]
    );

    // Los deslizadores se muestran en la vista gráfica.
    assert.deepEqual(
        llamadas
            .filter(llamada => llamada.metodo === "setVisible")
            .map(llamada => llamada.etiqueta),
        ["a", "b"]
    );

    // El anclaje permanece; los puntos auxiliares de medida se eliminan.
    assert.deepEqual(eliminados, [
        "d_unidad_prueba",
        "d_corner_1",
        "d_corner_3",
        "d_corner_5"
    ]);
    assert.equal(valores.get("a"), 1);
    assert.equal(valores.get("b"), 1);
});

test("convierte las funciones si GeoGebra interpreta grados", () => {
    const { api, comandos } = crearApiFalsa({
        valorSonda: Math.sin(Math.PI / 180)
    });

    const informe = construirFunciones(api, [
        { id: 2, modelo: crearFuncionNormal("sin(x)") }
    ]);

    assert.equal(informe.unidadAngular, "grados");
    assert.ok(comandos.includes("f_2(x) = sin(x * 180 / pi)"));
});

test("no representa nada si no puede leer la sonda angular", () => {
    const { api } = crearApiFalsa({ xmlDeSonda: "" });

    assert.throws(
        () => construirFunciones(api, [
            { id: 1, modelo: crearFuncionNormal("x^2") }
        ]),
        /sonda angular/i
    );
});

test("propaga el fallo de GeoGebra al crear una función", () => {
    const { api } = crearApiFalsa({
        fallar: comando => comando.startsWith("f_1(")
    });

    assert.throws(
        () => construirFunciones(api, [
            { id: 1, modelo: crearFuncionNormal("x^2") }
        ]),
        /f_1/
    );
});

test("comparte el deslizador entre funciones con el mismo parámetro", () => {
    const { api, comandos } = crearApiFalsa();

    const informe = construirFunciones(api, [
        { id: 1, modelo: crearFuncionNormal("a*x") },
        { id: 2, modelo: crearFuncionNormal("a*x^2") }
    ]);

    assert.equal(
        comandos.filter(comando => comando.startsWith("a = Slider")).length,
        1
    );
    assert.deepEqual(informe.parametros, ["a"]);
    assert.deepEqual(informe.advertencias, []);
});

test("avisa si el mismo parámetro se usa con rangos distintos", () => {
    const { api, comandos } = crearApiFalsa();

    const informe = construirFunciones(api, [
        {
            id: 1,
            modelo: crearFuncionNormal("a*x", {
                parametros: { a: { minimo: 0, maximo: 1 } }
            })
        },
        {
            id: 2,
            modelo: crearFuncionNormal("a*x^2", {
                parametros: { a: { minimo: -2, maximo: 2 } }
            })
        }
    ]);

    assert.equal(informe.advertencias.length, 1);
    assert.equal(informe.advertencias[0].tipo, "parametro-compartido");
    assert.equal(
        comandos.filter(comando => comando.startsWith("a = Slider")).length,
        1
    );
    assert.ok(comandos.includes("a = Slider(0, 1, 0.1)"));
});

test("rechaza parámetros con nombres reservados", () => {
    const { api } = crearApiFalsa();

    assert.throws(
        () => construirFunciones(api, [
            { id: 1, modelo: crearFuncionNormal("true * x") }
        ]),
        /reservado/
    );
});

test("representa una función normal y una a trozos reconstruyendo la escena", () => {
    const { api, comandos, llamadas } = crearApiFalsa();

    const configuracion = [
        { id: 1, type: "normal", expression: "x^2" },
        {
            id: 2,
            type: "piecewise",
            expression: "",
            pieces: [
                {
                    expression: "x",
                    lower: "-1",
                    upper: "0",
                    lowerClosed: true,
                    upperClosed: true
                },
                {
                    expression: "x^2",
                    lower: "0",
                    upper: "1",
                    lowerClosed: false,
                    upperClosed: true
                }
            ]
        }
    ];

    const { modelos, errores } = crearModelos(configuracion);

    assert.deepEqual(errores, []);
    assert.equal(modelos.length, 2);

    const { objetos, informe } = representarFunciones(api, modelos);

    assert.deepEqual(informe.etiquetas, ["f_1", "f_2"]);
    assert.ok(objetos > 0);
    assert.ok(comandos.includes("f_1(x) = x ^ 2"));
    assert.ok(
        comandos.includes("f_2(x) = If(-1 <= x <= 0, x, 0 < x <= 1, x ^ 2)")
    );

    // Cada función lleva junto a la gráfica solo su nombre.
    assert.deepEqual(
        llamadas
            .filter(llamada => llamada.metodo === "setCaption")
            .map(llamada => llamada.valor),
        ["f_1(x)", "f_2(x)"]
    );

    // La leyenda incluye la condición de cada tramo dentro de llaves.
    const leyenda = comandos.filter(comando => comando.startsWith("Text("));

    assert.equal(leyenda.length, 2);
    assert.ok(leyenda.some(comando => comando.includes("\\begin{cases}")));
    assert.ok(leyenda.some(comando => comando.includes("\\text{si }")));
});

test("si el renderizador rechaza las llaves se usa la forma en línea", () => {
    const { api, comandos } = crearApiFalsa({
        fallar: comando => comando.includes("\\begin{cases}")
    });

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [
                { expression: "x", lower: "-1", upper: "0" },
                { expression: "x^2", lower: "0", upper: "1" }
            ]
        }
    ]);

    const informe = representarFunciones(api, modelos);

    assert.deepEqual(informe.informe.advertencias, []);

    const leyendas = comandos.filter(comando => comando.startsWith("Text("));

    // Primer intento con llaves y reintento con la forma en línea.
    assert.equal(leyendas.length, 2);
    assert.ok(leyendas[0].includes("\\begin{cases}"));

    const definitiva = leyendas[leyendas.length - 1];

    assert.ok(!definitiva.includes("\\begin{cases}"));
    assert.ok(definitiva.includes("\\text{si}"));
});

test("un fallo en la leyenda no impide dibujar las funciones", () => {
    const { api } = crearApiFalsa({
        fallar: comando => comando.startsWith("Text(")
    });

    const informe = construirFunciones(api, [
        { id: 1, modelo: crearFuncionNormal("x^2") }
    ]);

    assert.deepEqual(informe.etiquetas, ["f_1"]);
    assert.equal(informe.advertencias.length, 1);
    assert.equal(informe.advertencias[0].tipo, "leyenda");
});

test("no construye nada sin modelos", () => {
    const { api } = crearApiFalsa();

    assert.throws(() => construirFunciones(api, []), /ninguna función/i);
});

test("un tramo con expresión vacía se informa como error", () => {
    const { modelos, errores } = crearModelos([
        {
            id: 3,
            type: "piecewise",
            pieces: [
                { expression: "x^2", lower: "0", upper: "1" },
                { expression: "", lower: "1", upper: "2" }
            ]
        }
    ]);

    assert.equal(modelos.length, 0);
    assert.equal(errores.length, 1);
    assert.equal(errores[0].id, 3);
    assert.match(errores[0].error.message, /tramo 2/i);
});
