/**
 * Resaltado de puntos, tramos, asíntotas y agujeros del análisis en la vista
 * gráfica.
 *
 * Al pulsar en el panel la descripción de un punto (cortes con los ejes,
 * extremos o puntos de inflexión), ese punto se señala en la gráfica: un punto
 * relleno pequeño en el color de `f_1`, fijo, y a su lado sus coordenadas en
 * LaTeX, igual que en el panel: un objeto `Text(<laTeX>, <punto>, false, true,
 * 1, 1)` (texto LaTeX anclado al punto, arriba-derecha).
 *
 * Las **familias** (`x = k π`, `x = 1 / 2 π + k π`, con `y` conocida) se
 * señalan solo en la **ventana visible**: se sustituye el parámetro `k` por
 * los valores que caen dentro (mismo criterio que los agujeros en familia) y
 * cada punto se dibuja con su abscisa simplificada por el CAS.
 *
 * Un **tramo** (un intervalo de monotonía o curvatura) se señala con un trazo
 * más grueso de la curva; lo dibuja `geogebra/tramos.js` y se invoca desde
 * `resaltarTramos`.
 *
 * Una **asíntota** se destaca al pulsar su línea del panel: la recta ya
 * dibujada se hace más gruesa y con un granate más vivo (`geogebra/asintotas.js`,
 * `destacarAsintotas`), y se restaura al quitar el resaltado.
 *
 * Un **agujero** se destaca agrandando su marcador (fondo y círculo hueco) al
 * pulsar su línea del panel (`geogebra/agujeros.js`, `destacarAgujero`). El
 * **dominio** y el **recorrido** se resaltan con segmentos gruesos sobre los
 * ejes X e Y (`geogebra/intervalos.js`).
 *
 * Solo hay un resaltado a la vez (puntos, tramos, asíntotas o agujeros): antes
 * de dibujar se eliminan los marcadores de la pasada anterior. Lo que no se
 * puede traducir («?», infinito…) no se dibuja: nunca se inventa una coordenada.
 */

import {
    destacarAgujero,
    quitarDestacadoDeAgujeros
} from "./agujeros.js";
import {
    destacarAsintotas,
    destacarFamiliaDeAsintotas,
    quitarDestacadoDeAsintotas
} from "./asintotas.js";
import { latexDeValorCAS } from "../presentacion/latexConjunto.js";
import { consultarCAS, simplificarTexto } from "./cas.js";
import {
    colorear,
    ejecutar,
    ejecutarConEtiquetas,
    eliminar
} from "./comandos.js";
import { expresionDe, sustituirK, valorNumerico } from "./expresiones.js";
import { borrarIntervalosDibujados, dibujarIntervalos } from "./intervalos.js";
import { colorFuncion } from "./leyenda.js";
import { borrarTramos, dibujarTramos } from "./tramos.js";
import { ventanaVisible } from "./ventana.js";

const ESTILO_RELLENO = 0;
const TAMANO_PUNTO = 4;
const TOLERANCIA_VENTANA = 1e-9;
const MAXIMO_PUNTOS = 60;

// Por defecto la función señalada es f_1; el panel puede indicar otra con
// `opciones.nombre` (función analizada) y `opciones.color` (el de su curva).
const NOMBRE_FUNCION = "f_1";

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "resaltado", mensaje });
}

/** LaTeX de las coordenadas, como en el panel: `\left(-1, \frac{2}{3}\right)`. */
function latexCoordenadas(punto) {
    return `\\left(${latexDeValorCAS(punto.x)}, ${latexDeValorCAS(punto.y)}\\right)`;
}

/** Valor numérico de una familia en `k`: la expresión con `k` sustituido. */
function valorDeFamilia(textoX, k) {
    return valorNumerico(sustituirK(textoX, `(${k})`));
}

/**
 * Rango de valores de `k` para los que la familia `textoX` cae en la ventana
 * visible. Devuelve `{ desde, hasta }` o null (con advertencia) si la familia
 * no se puede situar, la ventana no se puede medir o salen demasiados puntos.
 */
function rangoDeFamilia(api, textoX, advertencias) {
    const centro = valorDeFamilia(textoX, 0);
    const siguiente = valorDeFamilia(textoX, 1);

    if (centro === null || siguiente === null || siguiente === centro) {
        advertir(advertencias, `No se puede situar la familia x = ${textoX}.`);

        return null;
    }

    const paso = siguiente - centro;
    const ventana = ventanaVisible(api);

    if (ventana === null) {
        advertir(advertencias, `No se pudo medir la ventana visible para señalar x = ${textoX}.`);

        return null;
    }

    const a = (ventana.xMinimo - centro) / paso;
    const b = (ventana.xMaximo - centro) / paso;
    const desde = Math.ceil(Math.min(a, b) - TOLERANCIA_VENTANA);
    const hasta = Math.floor(Math.max(a, b) + TOLERANCIA_VENTANA);

    if (hasta - desde + 1 > MAXIMO_PUNTOS) {
        advertir(advertencias, `Hay más de ${MAXIMO_PUNTOS} puntos de la familia x = ${textoX} en la ventana visible; no se señalan.`);

        return null;
    }

    return { desde, hasta };
}

/** Texto del CAS simplificado si se puede, para que el rótulo salga limpio (`π`, no `1 π`). */
function textoSimplificado(api, texto) {
    return simplificarTexto(api, texto) ?? texto;
}

function aplicarComando(api, comando, etiqueta, advertencias) {
    try {
        api.evalCommand(comando);
    } catch (error) {
        advertir(
            advertencias,
            `No se pudo aplicar «${comando}» a «${etiqueta}»: ${error.message}`
        );
    }
}

function crearPunto(api, etiqueta, x, y, color, advertencias) {
    try {
        ejecutar(api, `${etiqueta} = (${x}, ${y})`, "resaltado");
    } catch (error) {
        advertir(advertencias, error.message);

        return false;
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

    aplicarComando(api, `SetPointStyle(${etiqueta}, ${ESTILO_RELLENO})`, etiqueta, advertencias);
    aplicarComando(api, `SetPointSize(${etiqueta}, ${TAMANO_PUNTO})`, etiqueta, advertencias);

    return true;
}

/**
 * Crea el texto LaTeX de las coordenadas, anclado al punto y alineado
 * arriba-derecha (alineación horizontal 1, vertical 1 del comando `Text`).
 */
function crearTexto(api, etiquetaPunto, latex, color, advertencias) {
    let etiqueta;

    try {
        [etiqueta] = ejecutarConEtiquetas(
            api,
            `Text("${latex}", ${etiquetaPunto}, false, true, 1, 1)`,
            "resaltado"
        );
    } catch (error) {
        advertir(advertencias, error.message);

        return null;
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

    return etiqueta;
}

/**
 * Elimina el resaltado anterior, sea de puntos, de tramos, de asíntotas o de un
 * agujero. Si la construcción se ha limpiado, los nombres ya no existen y no
 * se intenta borrarlos.
 */
export function borrarResaltado(api) {
    const nombres = nombresDibujados;

    nombresDibujados = [];

    borrarTramos(api);
    quitarDestacadoDeAsintotas(api);
    quitarDestacadoDeAgujeros(api);
    borrarIntervalosDibujados(api);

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

    // En orden inverso: primero los textos (van anclados a los puntos) y
    // después los puntos.
    [...nombres].reverse().forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

/**
 * Ordenada de un punto de una familia: la de la familia si es un dato
 * (`familia.y`) o, si no, el valor de la función en esa abscisa, `f_1(x)`
 * (preguntado al CAS: la ordenada puede cambiar de un punto a otro, como en
 * los máximos y mínimos de `sen(x)`). Devuelve null si no se puede calcular.
 */
function textoOrdenada(api, familia, textoX, advertencias, nombre = NOMBRE_FUNCION) {
    if (familia.y !== null && familia.y !== undefined) {
        return familia.y;
    }

    const respuesta = consultarCAS(api, `${nombre}(${textoX})`);

    if (respuesta.estado !== "ok") {
        advertir(advertencias, `No se pudo calcular la ordenada en x = ${textoX}.`);

        return null;
    }

    const valor = respuesta.valor.trim();

    if (valor === "" || valor === "?") {
        advertir(advertencias, `No se pudo calcular la ordenada en x = ${textoX}.`);

        return null;
    }

    return valor;
}

/**
 * Señala los puntos de una familia (`{ x: "k_{1} π", y: "0", familia: true }`)
 * que caen en la ventana visible. Si la ordenada no viene dada (`y: null`) se
 * calcula para cada punto con `f_1(x)`. Devuelve el contador de etiquetas
 * actualizado.
 */
function resaltarFamilia(api, familia, contador, color, advertencias, nombre = NOMBRE_FUNCION) {
    const rango = rangoDeFamilia(api, familia.x, advertencias);

    if (rango === null) {
        return contador;
    }

    for (let k = rango.desde; k <= rango.hasta; k += 1) {
        const textoX = textoSimplificado(api, sustituirK(familia.x, `(${k})`));
        const x = expresionDe(textoX);

        if (x === null) {
            advertir(advertencias, `No se pudo dibujar el punto x = ${textoX} de la familia.`);
            continue;
        }

        const textoY = textoOrdenada(api, familia, textoX, advertencias, nombre);

        if (textoY === null) {
            continue;
        }

        const y = expresionDe(textoY);

        if (y === null) {
            advertir(advertencias, `No se pudo dibujar la ordenada y = ${textoY} en x = ${textoX}.`);
            continue;
        }

        contador += 1;
        const etiqueta = `P_resaltado_${contador}`;

        if (crearPunto(api, etiqueta, x, y, color, advertencias)) {
            crearTexto(
                api,
                etiqueta,
                latexCoordenadas({ x: textoX, y: textoY }),
                color,
                advertencias
            );
        }
    }

    return contador;
}

/**
 * Señala en la gráfica los puntos indicados (`{ x, y }` con el texto exacto
 * del CAS, o `{ x, y, familia: true }` para una familia) que caen en la ventana
 * visible. Sustituye el resaltado anterior y devuelve `{ etiquetas,
 * advertencias }`.
 */
export function resaltarPuntos(api, puntos = [], opciones = {}) {
    const advertencias = [];
    const { nombre = NOMBRE_FUNCION, color = colorFuncion(0) } = opciones ?? {};

    borrarResaltado(api);

    if (!api || !Array.isArray(puntos)) {
        return { etiquetas: [], advertencias };
    }

    let indice = 0;

    puntos.forEach(punto => {
        if (punto && punto.familia) {
            indice = resaltarFamilia(api, punto, indice, color, advertencias, nombre);
            return;
        }

        const x = expresionDe(punto?.x);
        const y = expresionDe(punto?.y);

        if (x === null || y === null) {
            return;
        }

        indice += 1;
        const etiqueta = `P_resaltado_${indice}`;

        if (crearPunto(api, etiqueta, x, y, color, advertencias)) {
            crearTexto(api, etiqueta, latexCoordenadas(punto), color, advertencias);
        }
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}

/**
 * Señala en la gráfica los tramos indicados (`{ inferior, superior }` con las
 * cotas del CAS `{ valor, incluido }` o null, tal como los prepara
 * `presentacion/lineas.js`): un trazo más grueso de la curva por tramo.
 * Sustituye el resaltado anterior (de puntos o de tramos) y devuelve
 * `{ etiquetas, advertencias }`.
 */
export function resaltarTramos(api, tramos = [], opciones = {}) {
    borrarResaltado(api);

    return dibujarTramos(api, tramos, opciones);
}

/**
 * Destaca en la gráfica las asíntotas indicadas por sus rótulos (los que lleva
 * la línea del panel: `x = 0`, `y = 4`, `y = x`…), haciéndolas más visibles.
 * Sustituye el resaltado anterior (de puntos, tramos o asíntotas) y devuelve
 * `{ etiquetas, advertencias }`.
 */
export function resaltarAsintotas(api, rotulos = []) {
    borrarResaltado(api);

    return destacarAsintotas(api, rotulos);
}

/**
 * Destaca las asíntotas verticales dibujadas de una familia (`1 / 2 π + k π`):
 * las que caen en la ventana visible al analizar. Sustituye el resaltado
 * anterior y devuelve `{ etiquetas, advertencias }`.
 */
export function resaltarAsintotasEnFamilia(api, familia = "") {
    borrarResaltado(api);

    return destacarFamiliaDeAsintotas(api, familia);
}

/**
 * Agranda en la gráfica el marcador del agujero indicado (su índice en el
 * informe de agujeros). En una familia agranda todos los marcadores dibujados
 * en la ventana visible. Sustituye el resaltado anterior y devuelve
 * `{ etiquetas, advertencias }`.
 */
export function resaltarAgujero(api, indice) {
    borrarResaltado(api);

    return destacarAgujero(api, indice);
}

/**
 * Resalta el **dominio** de la estructura indicada con segmentos gruesos sobre
 * el eje X (recortados a la ventana visible). Sustituye el resaltado anterior
 * y devuelve `{ etiquetas, advertencias }`.
 */
export function resaltarDominio(api, estructura) {
    borrarResaltado(api);

    return dibujarIntervalos(api, estructura, { eje: "x" });
}

/**
 * Resalta el **recorrido** de la estructura indicada con segmentos gruesos
 * sobre el eje Y. Sustituye el resaltado anterior y devuelve
 * `{ etiquetas, advertencias }`.
 */
export function resaltarRecorrido(api, estructura) {
    borrarResaltado(api);

    return dibujarIntervalos(api, estructura, { eje: "y" });
}
