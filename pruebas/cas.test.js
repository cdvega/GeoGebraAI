import test from "node:test";
import assert from "node:assert/strict";

import {
    activarCAS,
    consultarCAS,
    tieneCAS
} from "../app/src/geogebra/cas.js";

/**
 * API falsa: devuelve las respuestas indicadas, una por llamada (la última se
 * repite) y anota el orden de los cambios de perspectiva.
 */
function crearApiFalsa({ respuestas = [""], perspectiva = [] } = {}) {
    let llamadas = 0;

    return {
        setPerspective: vista => {
            perspectiva.push(vista);
        },
        evalCommandCAS: () => {
            const salida = respuestas[Math.min(llamadas, respuestas.length - 1)];

            llamadas += 1;

            return salida;
        }
    };
}

test("detecta si el applet ofrece el CAS", () => {
    assert.equal(tieneCAS(null), false);
    assert.equal(tieneCAS({}), false);
    assert.equal(tieneCAS({ setPerspective() {} }), false);
    assert.equal(tieneCAS({ setPerspective() {}, evalCommandCAS() {} }), true);
});

test("clasifica la respuesta del CAS", () => {
    const correcta = crearApiFalsa({ respuestas: ["{x > 1}"] });

    assert.deepEqual(
        consultarCAS(correcta, "Solve(ln(x) > 0, x)"),
        { estado: "ok", valor: "{x > 1}" }
    );

    const mudo = crearApiFalsa({ respuestas: ["?"] });
    assert.equal(consultarCAS(mudo, "1 + 1").estado, "indeterminado");

    // Un `Solve`/`NSolve` que no resuelve la ecuación devuelve `{?}`.
    const sinResolver = crearApiFalsa({ respuestas: ["{?}"] });
    assert.equal(consultarCAS(sinResolver, "NSolve(f_1'(x) = 0, x = 3 / 2 π)").estado, "indeterminado");

    const vacio = crearApiFalsa({ respuestas: ["   "] });
    assert.equal(consultarCAS(vacio, "x").estado, "indeterminado");

    const roto = {
        setPerspective() {},
        evalCommandCAS() {
            throw new Error("fallo del CAS");
        }
    };

    const resultado = consultarCAS(roto, "1 + 1");

    assert.equal(resultado.estado, "error");
    assert.equal(resultado.mensaje, "fallo del CAS");

    assert.equal(consultarCAS({}, "1 + 1").estado, "no-disponible");
});

test("no intenta encender el CAS si el applet no lo ofrece", async () => {
    assert.equal(await activarCAS({}), false);
});

// Este caso va antes que el de éxito: el módulo recuerda el encendido.
test("devuelve false y vuelve a la vista gráfica si el CAS no responde", async () => {
    const perspectiva = [];
    const api = crearApiFalsa({ respuestas: ["?"], perspectiva });

    assert.equal(await activarCAS(api, { intentos: 2, espera: 1 }), false);
    assert.deepEqual(perspectiva, ["C", "G"]);
});

test("enciende el CAS y no repite el proceso", async () => {
    const perspectiva = [];
    const api = crearApiFalsa({ respuestas: ["?", "?", "2"], perspectiva });

    assert.equal(await activarCAS(api, { espera: 1 }), true);
    assert.deepEqual(perspectiva, ["C", "G"]);

    assert.equal(await activarCAS(api, { espera: 1 }), true);
    assert.deepEqual(perspectiva, ["C", "G"]);
});
