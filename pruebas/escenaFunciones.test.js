import test from "node:test";
import assert from "node:assert/strict";

import {
    crearFuncionATrozos,
    crearFuncionNormal
} from "../app/src/matematicas/index.js";
import {
    construirFunciones,
    atenuarFunciones,
    GROSOR_ANALIZADA,
    GROSOR_ATENUADA
} from "../app/src/escenaFunciones.js";
import {
    atenuarColor,
    colorFuncion,
    colorFuncionAtenuada,
    MEZCLA_ATENUADA
} from "../app/src/geogebra/leyenda.js";
import { crearModelos, representarFunciones } from "../app/src/main.js";

/**
 * API falsa de GeoGebra: registra comandos y llamadas, simula la sonda
 * angular y las coordenadas de las esquinas de la vista.
 */
function crearApiFalsa(opciones = {}) {
    const {
        valorSonda = Math.sin(1),
        xmlDeSonda,
        fallar = () => false,
        lanzar = () => false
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

            if (lanzar(comando)) {
                throw new Error("fallo simulado");
            }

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

        setLineThickness(etiqueta, grosor) {
            llamadas.push({ metodo: "setLineThickness", etiqueta, valor: grosor });
        },

        setFixed(etiqueta, fijo, seleccionable) {
            llamadas.push({ metodo: "setFixed", etiqueta, fijo, seleccionable });
        },

        setAuxiliary(etiqueta, valor) {
            llamadas.push({ metodo: "setAuxiliary", etiqueta, valor });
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
    assert.ok(comandos.includes("P_esquina = Corner(1, 4)"));

    // La leyenda lleva el nombre y la forma simbólica con parámetros.
    const leyenda = comandos.find(comando => comando.startsWith("Text("));

    assert.ok(leyenda.includes('"f_1(x) = a\\,x + b"'));
    assert.match(leyenda, /P_esquina \+ \(/);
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
        "P_corner_1",
        "P_corner_3",
        "P_corner_5"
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
                { expression: "x", lower: "-1", upper: "0", upperClosed: false },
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

test("los huecos entre tramos se informan como aviso, no como error", () => {
    const { api } = crearApiFalsa();

    const { modelos, errores } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [
                { expression: "x", lower: "0", upper: "1" },
                { expression: "x^2", lower: "2", upper: "3" }
            ]
        }
    ]);

    assert.deepEqual(errores, []);
    assert.equal(modelos.length, 1);

    const informe = construirFunciones(api, modelos);

    assert.equal(informe.advertencias.length, 1);
    assert.equal(informe.advertencias[0].tipo, "hueco-entre-tramos");
    assert.match(informe.advertencias[0].mensaje, /^Función 1: /);
});

test("marca los extremos con punto relleno o círculo hueco", () => {
    const { api, comandos, llamadas } = crearApiFalsa();

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [
                { expression: "x", lower: "0", upper: "1" },
                {
                    expression: "x + 2",
                    lower: "1",
                    upper: "2",
                    lowerClosed: false
                }
            ]
        }
    ]);

    construirFunciones(api, modelos);

    assert.ok(comandos.includes("P_extremo_1_1_inferior = (0, 0)"));
    assert.ok(comandos.includes("P_extremo_1_1_superior = (1, 1)"));
    assert.ok(comandos.includes("P_extremo_1_2_inferior = (1, 1 + 2)"));
    assert.ok(comandos.includes("P_extremo_1_2_superior = (2, 2 + 2)"));

    // El hueco lleva un punto blanco debajo para tapar la curva.
    assert.ok(comandos.includes("P_extremo_1_2_inferior_fondo = (1, 1 + 2)"));

    const estilos = comandos.filter(comando => comando.startsWith("SetPointStyle("));

    // Cuatro marcadores y el fondo del único hueco.
    assert.equal(estilos.length, 5);
    assert.ok(estilos.includes("SetPointStyle(P_extremo_1_2_inferior, 2)"));
    assert.equal(estilos.filter(comando => comando.endsWith(", 0)")).length, 4);

    // Todos los puntos usan el tamaño reducido.
    assert.equal(
        comandos.filter(comando => comando.startsWith("SetPointSize(")).length,
        5
    );
    assert.ok(comandos.includes("SetPointSize(P_extremo_1_1_superior, 3)"));

    // El fondo es blanco.
    assert.ok(llamadas.some(llamada => llamada.metodo === "setColor"
        && llamada.etiqueta === "P_extremo_1_2_inferior_fondo"
        && llamada.color[0] === 255
        && llamada.color[1] === 255
        && llamada.color[2] === 255));

    assert.ok(llamadas.some(llamada => llamada.metodo === "setFixed"
        && llamada.etiqueta === "P_extremo_1_1_superior"
        && llamada.fijo === true));

    assert.ok(llamadas.some(llamada => llamada.metodo === "setLabelVisible"
        && llamada.etiqueta === "P_extremo_1_1_superior"
        && llamada.valor === false));
});

test("no marca una frontera donde la función es continua", () => {
    const { api, comandos } = crearApiFalsa();

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [
                { expression: "x", lower: "0", upper: "2" },
                { expression: "x", lower: "2", upper: "4", lowerClosed: false }
            ]
        }
    ]);

    construirFunciones(api, modelos);

    // Los extremos exteriores sí se marcan.
    assert.ok(comandos.includes("P_extremo_1_1_inferior = (0, 0)"));
    assert.ok(comandos.includes("P_extremo_1_2_superior = (4, 4)"));

    // La frontera continua no lleva marcador.
    assert.ok(!comandos.some(comando => comando.startsWith("P_extremo_1_1_superior")));
    assert.ok(!comandos.some(comando => comando.startsWith("P_extremo_1_2_inferior")));
});

test("marca la frontera si los dos tramos la excluyen", () => {
    const { api, comandos } = crearApiFalsa();

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [
                { expression: "x", lower: "0", upper: "2", upperClosed: false },
                { expression: "x", lower: "2", upper: "4", lowerClosed: false }
            ]
        }
    ]);

    construirFunciones(api, modelos);

    // Aunque los valores coincidan, el punto no existe: se marca el hueco.
    assert.ok(comandos.includes("P_extremo_1_1_superior = (2, 2)"));
    assert.ok(comandos.includes("P_extremo_1_2_inferior = (2, 2)"));
});

test("una función normal no genera marcadores", () => {
    const { api, comandos } = crearApiFalsa();

    const { modelos } = crearModelos([
        { id: 1, type: "normal", expression: "x^2" }
    ]);

    construirFunciones(api, modelos);

    assert.ok(!comandos.some(comando => comando.startsWith("P_extremo_")));
});

test("no marca un extremo donde la expresión no está definida", () => {
    const { api, comandos } = crearApiFalsa();

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [
                {
                    expression: "1/x",
                    lower: "0",
                    upper: "1",
                    lowerClosed: false
                }
            ]
        }
    ]);

    construirFunciones(api, modelos);

    assert.ok(!comandos.some(comando => comando.startsWith("P_extremo_1_1_inferior")));
    assert.ok(comandos.some(comando => comando.startsWith("P_extremo_1_1_superior")));
});

test("no marca los extremos infinitos", () => {
    const { api, comandos } = crearApiFalsa();

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [{ expression: "sqrt(x)", lower: "", upper: "4" }]
        }
    ]);

    construirFunciones(api, modelos);

    assert.ok(!comandos.some(comando => comando.startsWith("P_extremo_1_1_inferior")));
    assert.ok(comandos.some(comando => comando.startsWith("P_extremo_1_1_superior")));
});

test("los marcadores dependen de los parámetros", () => {
    const { api, comandos } = crearApiFalsa();

    const modelo = crearFuncionATrozos([
        { expresion: "a*x", inferior: "0", superior: "2" }
    ]);

    construirFunciones(api, [{ id: 1, modelo }]);

    assert.ok(comandos.includes("P_extremo_1_1_inferior = (0, a * 0)"));
    assert.ok(comandos.includes("P_extremo_1_1_superior = (2, a * 2)"));
});

test("si falla el estilo del marcador, el punto se conserva", () => {
    const { api, comandos } = crearApiFalsa({
        lanzar: comando => comando.startsWith("SetPointStyle(")
    });

    const { modelos } = crearModelos([
        {
            id: 1,
            type: "piecewise",
            pieces: [{ expression: "x", lower: "0", upper: "1" }]
        }
    ]);

    const informe = construirFunciones(api, modelos);

    assert.ok(comandos.includes("P_extremo_1_1_inferior = (0, 0)"));
    assert.ok(informe.advertencias.some(advertencia => advertencia.tipo === "extremos"));
});

test("atenuarColor aclara los canales sin salirse de 0–255", () => {
    assert.deepEqual(atenuarColor({ rojo: 0, verde: 255, azul: 100 }), {
        rojo: Math.round(255 * MEZCLA_ATENUADA),
        verde: 255,
        azul: Math.round(100 + 155 * MEZCLA_ATENUADA)
    });
    assert.deepEqual(colorFuncionAtenuada(0), atenuarColor(colorFuncion(0)));
    // Con mezcla 0 el color de la paleta queda intacto.
    assert.deepEqual(colorFuncionAtenuada(0, 0), colorFuncion(0));
});

test("atenuarFunciones aclara las no analizadas y engrosa la analizada", () => {
    const { api, llamadas } = crearApiFalsa();

    const resultado = atenuarFunciones(
        api,
        [{ id: 1, modelo: null }, { id: 2, modelo: null }],
        1
    );

    assert.deepEqual(resultado.advertencias, []);
    assert.deepEqual(
        llamadas.filter(llamada => llamada.metodo === "setColor"),
        [
            {
                metodo: "setColor",
                etiqueta: "f_1",
                color: [colorFuncion(0).rojo, colorFuncion(0).verde, colorFuncion(0).azul]
            },
            {
                metodo: "setColor",
                etiqueta: "f_2",
                color: [
                    colorFuncionAtenuada(1).rojo,
                    colorFuncionAtenuada(1).verde,
                    colorFuncionAtenuada(1).azul
                ]
            }
        ]
    );
    assert.deepEqual(
        llamadas.filter(llamada => llamada.metodo === "setLineThickness"),
        [
            { metodo: "setLineThickness", etiqueta: "f_1", valor: GROSOR_ANALIZADA },
            { metodo: "setLineThickness", etiqueta: "f_2", valor: GROSOR_ATENUADA }
        ]
    );
});

test("atenuarFunciones sin funciones no hace nada", () => {
    const { api, llamadas } = crearApiFalsa();

    assert.deepEqual(atenuarFunciones(api, [], 1).advertencias, []);
    assert.deepEqual(atenuarFunciones(api, null, 1).advertencias, []);
    assert.deepEqual(llamadas, []);
});

test("un fallo de estilo al atenuar se devuelve como advertencia", () => {
    const api = {
        setColor() {
            throw new Error("fallo simulado");
        },
        setLineThickness() {
            throw new Error("fallo simulado");
        }
    };

    const resultado = atenuarFunciones(
        api,
        [{ id: 1, modelo: null }, { id: 2, modelo: null }],
        2
    );

    assert.equal(resultado.advertencias.length, 4);
    assert.match(resultado.advertencias[0].mensaje, /No se pudo colorear/);
    assert.match(resultado.advertencias[1].mensaje, /No se pudo ajustar el grosor de «f_1»/);
});
