/**
 * Dibujo de los agujeros (discontinuidades evitables) de f_1.
 *
 * Cada agujero se marca como un círculo hueco con un punto blanco de fondo,
 * exactamente igual que los extremos no incluidos de las funciones a trozos
 * (`geogebra/extremos.js`): el fondo blanco tapa la curva y el círculo hueco
 * deja ver el «agujero». Se eliminan los marcadores de la pasada anterior antes
 * de redibujar.
 *
 * Los agujeros de una función periódica con polos (familia
 * `x = 1 / 2 π + k π`) se dibujan los que caen en la **ventana visible**
 * (`ventanaVisible`), con la abscisa exacta `(<x>) + (<k>) * (<periodo>)`; si
 * la ventana no se puede medir o salen demasiados, no se dibujan y se advierte.
 */

import { interpretarTextoCAS } from "../presentacion/casTexto.js";
import { colorear, ejecutar, eliminar } from "./comandos.js";
import { colorFuncion } from "./leyenda.js";
import { textoGeoGebra } from "./textoGeoGebra.js";
import { ventanaVisible } from "./ventana.js";

const ESTILO_RELLENO = 0;
const ESTILO_HUECO = 2;
const TAMANO_PUNTO = 3;
const COLOR_FONDO = Object.freeze({ rojo: 255, verde: 255, azul: 255 });
const TOLERANCIA_VENTANA = 1e-9;
const MAXIMO_AGUJEROS = 60;

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "agujeros", mensaje });
}

function expresionDe(valor) {
    const texto = String(valor ?? "").trim();

    if (texto === "" || texto === "?"
        || texto.includes("∞") || texto.includes("k_")) {
        return null;
    }

    const ast = interpretarTextoCAS(texto);

    if (ast === null) {
        return null;
    }

    try {
        return textoGeoGebra(ast);
    } catch (error) {
        return null;
    }
}

/**
 * Convierte un texto del CAS en número (`π`, `1 / 2 π`, `sqrt(2)`). Es un
 * cálculo auxiliar de dibujo —decidir qué agujeros de la familia caen en la
 * ventana visible—, no de análisis; si el texto no tiene forma evaluable
 * devuelve null.
 */
function valorNumerico(valor) {
    const ast = interpretarTextoCAS(String(valor ?? "").trim());

    return ast === null ? null : evaluarPresentacion(ast);
}

function evaluarPresentacion(nodo) {
    if (!nodo || typeof nodo !== "object") {
        return null;
    }

    switch (nodo.tipo) {
        case "numero": {
            const numero = Number(nodo.texto);

            return Number.isFinite(numero) ? numero : null;
        }

        case "simbolo":
            if (nodo.nombre === "π" || nodo.nombre === "pi") {
                return Math.PI;
            }

            return nodo.nombre === "e" ? Math.E : null;

        case "operacion": {
            const valores = nodo.operandos.map(evaluarPresentacion);

            if (valores.some(elemento => elemento === null)) {
                return null;
            }

            switch (nodo.operador) {
                case "+":
                    return valores.reduce((total, elemento) => total + elemento, 0);
                case "*":
                    return valores.reduce((total, elemento) => total * elemento, 1);
                case "-":
                    return valores.length === 1 ? -valores[0] : valores[0] - valores[1];
                case "/":
                    return valores.length === 2 && valores[1] !== 0
                        ? valores[0] / valores[1]
                        : null;
                case "^":
                    return valores.length === 2 ? valores[0] ** valores[1] : null;
                default:
                    return null;
            }
        }

        case "funcion": {
            const valores = nodo.argumentos.map(evaluarPresentacion);

            if (valores.length !== 1 || valores[0] === null) {
                return null;
            }

            if (nodo.nombre === "sqrt") {
                return Math.sqrt(valores[0]);
            }

            return nodo.nombre === "abs" ? Math.abs(valores[0]) : null;
        }

        default:
            return null;
    }
}

function aplicarComando(api, comando) {
    try {
        api.evalCommand(comando);
    } catch (error) {
        // Los comandos de estilo pueden fallar sin impedir el dibujo.
    }
}

function crearPunto(api, etiqueta, x, y, color, estilo, advertencias) {
    try {
        ejecutar(api, `${etiqueta} = (${x}, ${y})`, "agujero");
    } catch (error) {
        advertir(advertencias, error.message);
        return;
    }

    nombresDibujados.push(etiqueta);

    try {
        colorear(api, etiqueta, color);
    } catch (error) {
        advertir(advertencias, error.message);
    }

    try {
        api.setLabelVisible(etiqueta, false);
    } catch (error) {
        advertir(advertencias, `No se pudo ocultar el rótulo de «${etiqueta}».`);
    }

    try {
        api.setFixed(etiqueta, true, false);
    } catch (error) {
        advertir(advertencias, `No se pudo fijar «${etiqueta}».`);
    }

    aplicarComando(api, `SetPointStyle(${etiqueta}, ${estilo})`);
    aplicarComando(api, `SetPointSize(${etiqueta}, ${TAMANO_PUNTO})`);
}

function dibujarMarcador(api, indice, x, y, color, advertencias) {
    const base = `P_agujero_${indice}`;

    // Fondo blanco relleno debajo, círculo hueco encima.
    crearPunto(api, `${base}_fondo`, x, y, COLOR_FONDO, ESTILO_RELLENO, advertencias);
    crearPunto(api, base, x, y, color, ESTILO_HUECO, advertencias);
}

/**
 * Dibuja los agujeros de una familia (`x = x0 + k · periodo`) que caen en la
 * ventana visible. Devuelve el contador de etiquetas actualizado.
 */
function dibujarFamilia(api, agujero, color, contador, advertencias) {
    const x = expresionDe(agujero.x);
    const y = expresionDe(agujero.y);
    const periodo = expresionDe(agujero.periodo);
    const xNumero = valorNumerico(agujero.x);
    const periodoNumero = valorNumerico(agujero.periodo);

    if (x === null || y === null || periodo === null
        || xNumero === null || periodoNumero === null || periodoNumero <= 0) {
        advertir(advertencias, `No se pudo dibujar el agujero en familia x = ${agujero.x} + k ${agujero.periodo}.`);

        return contador;
    }

    const ventana = ventanaVisible(api);

    if (ventana === null) {
        advertir(advertencias, `No se pudo medir la ventana visible para dibujar x = ${agujero.x} + k ${agujero.periodo}.`);

        return contador;
    }

    const kMinimo = Math.ceil(
        (ventana.xMinimo - xNumero) / periodoNumero - TOLERANCIA_VENTANA
    );
    const kMaximo = Math.floor(
        (ventana.xMaximo - xNumero) / periodoNumero + TOLERANCIA_VENTANA
    );
    const total = kMaximo - kMinimo + 1;

    if (total <= 0) {
        return contador;
    }

    if (total > MAXIMO_AGUJEROS) {
        advertir(advertencias, `Hay ${total} agujeros en la ventana visible (más de ${MAXIMO_AGUJEROS}); no se dibujan.`);

        return contador;
    }

    for (let k = kMinimo; k <= kMaximo; k += 1) {
        const abscisa = k === 0
            ? `(${x})`
            : `(${x}) + (${k}) * (${periodo})`;

        contador += 1;
        dibujarMarcador(api, contador, abscisa, y, color, advertencias);
    }

    return contador;
}

/**
 * Elimina los agujeros de la ejecución anterior.
 */
export function borrarAgujerosDibujados(api) {
    const nombres = nombresDibujados;

    nombresDibujados = [];

    if (!api || nombres.length === 0) {
        return;
    }

    let existentes = null;

    try {
        if (typeof api.getAllObjectNames === "function") {
            existentes = new Set(api.getAllObjectNames());
        }
    } catch (error) {
        existentes = null;
    }

    nombres.forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

/**
 * Dibuja los agujeros del informe de `analisis/agujeros.js`.
 */
export function dibujarAgujeros(api, informe) {
    const advertencias = [];

    borrarAgujerosDibujados(api);

    if (!api || !informe) {
        return { etiquetas: [], advertencias };
    }

    // Las etiquetas llevan un contador corrido (`P_agujero_1`, `P_agujero_2`…)
    // para que los agujeros aislados y los de una familia no choquen.
    const agujeros = Array.isArray(informe.agujeros) ? informe.agujeros : [];
    const color = colorFuncion(0);
    let contador = 0;

    agujeros.forEach(agujero => {
        if (agujero.periodo) {
            contador = dibujarFamilia(api, agujero, color, contador, advertencias);
            return;
        }

        const x = expresionDe(agujero.x);
        const y = expresionDe(agujero.y);

        if (x === null || y === null) {
            return;
        }

        contador += 1;
        dibujarMarcador(api, contador, x, y, color, advertencias);
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}
