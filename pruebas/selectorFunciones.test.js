import test from "node:test";
import assert from "node:assert/strict";

import {
    colorCSS,
    colorDeTexto,
    contraste,
    estilosDeBotonSeleccionado,
    luminancia
} from "../app/src/presentacion/selectorFunciones.js";
import { PALETA } from "../app/src/geogebra/leyenda.js";

test("colorCSS escribe el color en rgb()", () => {
    assert.equal(
        colorCSS({ rojo: 21, verde: 101, azul: 192 }),
        "rgb(21, 101, 192)"
    );
});

test("luminancia: blanco 1, negro 0 y la paleta en (0, 1)", () => {
    assert.equal(luminancia({ rojo: 255, verde: 255, azul: 255 }), 1);
    assert.equal(luminancia({ rojo: 0, verde: 0, azul: 0 }), 0);

    PALETA.forEach(color => {
        const valor = luminancia(color);

        assert.ok(valor > 0 && valor < 1);
    });
});

test("colorDeTexto: blanco en toda la paleta salvo el naranja", () => {
    assert.equal(colorDeTexto(PALETA[0]), "#ffffff"); // azul
    assert.equal(colorDeTexto(PALETA[1]), "#ffffff"); // rojo
    assert.equal(colorDeTexto(PALETA[2]), "#ffffff"); // verde
    assert.equal(colorDeTexto(PALETA[3]), "#1f2933"); // naranja
    assert.equal(colorDeTexto(PALETA[4]), "#ffffff"); // morado
});

test("colorDeTexto elige el texto de mayor contraste", () => {
    const blanco = luminancia({ rojo: 255, verde: 255, azul: 255 });
    const oscuro = luminancia({ rojo: 31, verde: 41, azul: 51 });

    PALETA.forEach(color => {
        const fondo = luminancia(color);
        const esperado = contraste(fondo, blanco) >= contraste(fondo, oscuro)
            ? "#ffffff"
            : "#1f2933";

        assert.equal(colorDeTexto(color), esperado);
    });
});

test("estilosDeBotonSeleccionado rellena con el color de la función", () => {
    assert.deepEqual(
        estilosDeBotonSeleccionado({ rojo: 211, verde: 47, azul: 47 }),
        { fondo: "rgb(211, 47, 47)", texto: "#ffffff" }
    );
    assert.deepEqual(
        estilosDeBotonSeleccionado({ rojo: 245, verde: 124, azul: 0 }),
        { fondo: "rgb(245, 124, 0)", texto: "#1f2933" }
    );
});
