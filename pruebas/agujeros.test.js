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

/** API de dibujo: registra comandos, colores y objetos creados. */
function apiDibujo() {
    const estado = { comandos: [], colores: [], eliminados: [] };
    const objetos = new Set();

    const api = {
        evalCommand(comando) {
            estado.comandos.push(comando);
            const creacion = /^(P_agujero_\d+(?:_fondo)?)\s*=\s*\(/.exec(comando);

            if (creacion) {
                objetos.add(creacion[1]);
            }

            return true;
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
