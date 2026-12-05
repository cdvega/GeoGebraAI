import test from "node:test";
import assert from "node:assert/strict";

import { analizarExpresion } from "../app/src/matematicas/index.js";
import {
    analizarFronteras,
    fronterasDe
} from "../app/src/analisis/fronteras.js";
import { lineasDeFronteras } from "../app/src/presentacion/fronteras.js";

function limite(valor, incluido) {
    return {
        valor,
        texto: String(valor),
        infinito: false,
        incluido,
        ast: analizarExpresion(String(valor)).ast
    };
}

function tramo(numero, texto, inferior, superior, incluidoInferior = true, incluidoSuperior = true) {
    return {
        numero,
        expresion: analizarExpresion(texto),
        intervalo: {
            inferior: limite(inferior, incluidoInferior),
            superior: limite(superior, incluidoSuperior)
        }
    };
}

function modeloDe(tramos) {
    return { tipo: "trozos", tramos };
}

function apiQueResponde({ abajo = "1", arriba = "1", valor = "1" } = {}) {
    const consultas = [];

    return {
        consultas,
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);

            if (entrada.startsWith("LimitBelow")) return abajo;
            if (entrada.startsWith("LimitAbove")) return arriba;
            if (entrada.startsWith("f_1(")) return valor;
            return "?";
        }
    };
}

function modeloConFrontera() {
    return modeloDe([
        tramo(1, "x", -1, 1, true, false),
        tramo(2, "x + 1", 1, 2, true, true)
    ]);
}

test("extrae las fronteras interiores compartidas", () => {
    const fronteras = fronterasDe(modeloConFrontera());

    assert.equal(fronteras.length, 1);
    assert.equal(fronteras[0].valor, 1);
    assert.equal(fronteras[0].texto, "1");
});

test("no hay fronteras en una función normal", () => {
    assert.deepEqual(fronterasDe({ tipo: "normal" }), []);
});

test("un hueco entre tramos no es una frontera compartida", () => {
    const modelo = modeloDe([
        tramo(1, "x", -1, 0),
        tramo(2, "x + 1", 1, 2)
    ]);

    assert.deepEqual(fronterasDe(modelo), []);
});

test("clasifica un salto finito", () => {
    const api = apiQueResponde({ abajo: "1", arriba: "2", valor: "2" });
    const informe = analizarFronteras(api, modeloConFrontera());

    assert.equal(informe.estado, "ok");
    assert.equal(informe.fronteras[0].clasificacion, "salto");
    assert.equal(informe.fronteras[0].diferencia, 1);
    assert.equal(informe.fronteras[0].valor, "2");
    assert.equal(api.consultas.length, 3);
    assert.equal(api.consultas[0].startsWith("LimitBelow("), true);
    assert.equal(api.consultas[1].startsWith("LimitAbove("), true);
    assert.equal(api.consultas[2], "f_1(1)");
});

test("clasifica una discontinuidad evitable", () => {
    const api = apiQueResponde({ abajo: "1", arriba: "1", valor: "?" });
    const informe = analizarFronteras(api, modeloConFrontera());

    assert.equal(informe.fronteras[0].clasificacion, "evitable");
    assert.equal(informe.fronteras[0].valor, null);
});

test("una frontera continua no se muestra", () => {
    const api = apiQueResponde({ abajo: "1", arriba: "1", valor: "1" });
    const informe = analizarFronteras(api, modeloConFrontera());

    assert.equal(informe.fronteras[0].clasificacion, "continua");
    assert.deepEqual(lineasDeFronteras(informe), []);
});

test("clasifica una asíntota vertical", () => {
    const api = apiQueResponde({ abajo: "-∞", arriba: "0", valor: "0" });
    const informe = analizarFronteras(api, modeloConFrontera());

    assert.equal(informe.fronteras[0].clasificacion, "infinita");
    assert.match(lineasDeFronteras(informe)[0], /asíntota vertical/);
});

test("no inventa cuando el CAS no responde", () => {
    const api = apiQueResponde({ abajo: "?", arriba: "1" });
    const informe = analizarFronteras(api, modeloConFrontera());

    assert.equal(informe.fronteras[0].clasificacion, "indeterminada");
    assert.equal(informe.estado, "parcial");
});

test("una función normal no tiene fronteras que analizar", () => {
    const informe = analizarFronteras(apiQueResponde(), { tipo: "normal" });

    assert.equal(informe.estado, "sin-fronteras");
    assert.deepEqual(informe.fronteras, []);
});

test("presenta salto, evitable e infinita", () => {
    const salto = lineasDeFronteras({
        fronteras: [{
            texto: "1",
            abajo: "1",
            arriba: "2",
            valor: "2",
            clasificacion: "salto"
        }],
        advertencias: []
    });

    assert.match(salto[0], /salto finito/);

    const evitable = lineasDeFronteras({
        fronteras: [{
            texto: "2",
            abajo: "4",
            arriba: "4",
            valor: "5",
            clasificacion: "evitable"
        }],
        advertencias: []
    });

    assert.match(evitable[0], /discontinuidad evitable/);
    assert.match(evitable[0], /f\(x\) = 5/);

    const infinita = lineasDeFronteras({
        fronteras: [{
            texto: "0",
            abajo: "-∞",
            arriba: "0",
            valor: "0",
            clasificacion: "infinita"
        }],
        advertencias: []
    });

    assert.match(infinita[0], /asíntota vertical/);
    assert.match(infinita[0], /−∞/);
});
