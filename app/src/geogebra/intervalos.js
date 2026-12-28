/**
 * Resaltado de intervalos sobre los ejes: el **dominio** en el eje X y el
 * **recorrido** en el eje Y.
 *
 * Cada intervalo de la estructura (`estructurarConjunto`: `intervalos`,
 * `recta` o `rectaMenosPuntos`, con sus `exclusiones`/`puntos`) se dibuja como
 * un **segmento grueso** en granate vivo sobre el eje correspondiente
 * (`Segment((a, 0), (b, 0))` o `Segment((0, a), (0, b))`), recortado a la
 * **ventana visible** y partido en las exclusiones. Las cotas finitas se
 * escriben con su texto exacto (`expresionDe`); los bordes de la ventana, con
 * un número (`formatearNumero`).
 *
 * Los puntos **excluidos** también se ven: las cotas abiertas (`incluido:
 * false`) y las exclusiones/puntos interiores se marcan con el mismo símbolo
 * que los agujeros de la función — un **punto blanco de fondo** y un **círculo
 * hueco** encima (`P_hueco_n_fondo` y `P_hueco_n`) —, que tapa el segmento
 * justo en ese punto sin cortarlo antes. Las cotas **incluidas** dentro de la
 * ventana llevan un **punto relleno** (`P_cerrado_n`) en el extremo.
 *
 * Las estructuras con familias (`k π`) no se resaltan: las periódicas están
 * aparcadas.
 */

import { familiasEnCotas } from "../presentacion/lineas.js";
import {
    colorear,
    ejecutarConEtiquetas,
    eliminar,
    formatearNumero
} from "./comandos.js";
import { expresionDe, sustituirK, valorNumerico } from "./expresiones.js";
import { ventanaVisible } from "./ventana.js";

const COLOR_EJE = Object.freeze({ rojo: 200, verde: 0, azul: 60 });
const GROSOR = 9;
const MAXIMO_ELEMENTOS = 60;
const TOLERANCIA = 1e-9;

// Marcadores de los extremos: agujero (punto blanco relleno de fondo y círculo
// hueco encima) en las cotas abiertas y puntos excluidos, y punto relleno en
// las cotas incluidas; todos del tamaño justo para tapar el grosor 9.
const TAMANO_HUECO = 6;
const ESTILO_RELLENO = 0;
const ESTILO_HUECO = 2;
const COLOR_FONDO = Object.freeze({ rojo: 255, verde: 255, azul: 255 });

let nombresDibujados = [];

function advertir(advertencias, mensaje) {
    advertencias.push({ tipo: "intervalos", mensaje });
}

/**
 * Intervalos de la estructura como pares de cotas (`{ valor, incluido }` o
 * null). `recta` y `rectaMenosPuntos` son toda la recta, que después se parte
 * en las exclusiones.
 */
function intervalosCrudos(estructura) {
    if (estructura.tipo === "intervalos") {
        const intervalos = Array.isArray(estructura.intervalos)
            ? estructura.intervalos
            : [];

        return intervalos
            .filter(intervalo => intervalo && !intervalo.punto)
            .map(intervalo => ({
                inferior: intervalo.inferior ?? null,
                superior: intervalo.superior ?? null
            }));
    }

    return [{ inferior: null, superior: null }];
}

/**
 * Cota preparada para dibujar: su número (para recortar a la ventana) y su
 * texto exacto en sintaxis de GeoGebra. Devuelve null (con advertencia) si la
 * cota no se puede situar.
 */
function limite(cotaCruda, advertencias) {
    if (cotaCruda === null) {
        return { acotado: false, numero: null, texto: null };
    }

    const numero = valorNumerico(cotaCruda.valor);
    const texto = expresionDe(cotaCruda.valor);

    if (numero === null || texto === null) {
        advertir(advertencias, `No se puede situar la cota ${cotaCruda.valor}.`);

        return null;
    }

    return { acotado: true, numero, texto };
}

/**
 * Miembros de una exclusión en familia (`k_{1} π`) que caen dentro de la
 * ventana visible `[minimo, maximo]`.
 *
 * Se sitúa `k = 0` y `k = 1` para obtener el valor inicial y el paso, y se
 * recorren los enteros que entran (tope `MAXIMO_ELEMENTOS`). El texto de cada
 * miembro es su número (no hay forma exacta corta que escribir sin el CAS).
 * Devuelve `[{ numero, texto }]` o null (con advertencia) si no se puede.
 */
function miembrosDeFamilia(valor, minimo, maximo, advertencias) {
    const base = valorNumerico(sustituirK(valor, "(0)"));
    const siguiente = valorNumerico(sustituirK(valor, "(1)"));

    if (base === null || siguiente === null || siguiente === base) {
        advertir(advertencias, `No se puede situar la familia excluida ${valor}.`);

        return null;
    }

    const paso = Math.abs(siguiente - base);
    const primero = Math.ceil((minimo - base) / paso - TOLERANCIA);
    const ultimo = Math.floor((maximo - base) / paso + TOLERANCIA);
    const total = ultimo - primero + 1;

    if (total > MAXIMO_ELEMENTOS) {
        advertir(
            advertencias,
            `La familia ${valor} tiene ${total} miembros en la ventana visible (más de ${MAXIMO_ELEMENTOS}); no se resalta.`
        );

        return null;
    }

    const miembros = [];

    for (let indice = primero; indice <= ultimo; indice += 1) {
        const numero = base + indice * paso;

        miembros.push({ numero, texto: formatearNumero(numero) });
    }

    return miembros;
}

/**
 * Puntos que hay que descontar (exclusiones y puntos sueltos de la
 * estructura), con su número para situarlos y su texto exacto. Las exclusiones
 * en familia (`k π`) se concretan a los miembros de la ventana visible.
 * Devuelve null (con advertencia) si alguno no se puede situar.
 */
function cortesDeEstructura(estructura, advertencias, minimo, maximo) {
    const valores = [
        ...(Array.isArray(estructura.exclusiones) ? estructura.exclusiones : []),
        ...(Array.isArray(estructura.puntos) ? estructura.puntos : [])
    ];
    const cortes = [];

    for (const valor of valores) {
        if (String(valor).includes("k_")) {
            const miembros = miembrosDeFamilia(valor, minimo, maximo, advertencias);

            if (miembros === null) {
                return null;
            }

            cortes.push(...miembros);
            continue;
        }

        const numero = valorNumerico(valor);
        const texto = expresionDe(valor);

        if (numero === null || texto === null) {
            advertir(advertencias, `No se puede situar el punto excluido ${valor}.`);

            return null;
        }

        cortes.push({ numero, texto });
    }

    return cortes.sort((a, b) => a.numero - b.numero);
}

/**
 * Trozos y huecos de un intervalo dentro de la ventana.
 *
 * Los trozos llegan exactamente hasta las cotas y los cortes (las cotas
 * finitas con su texto exacto, `expresionDe`; los bordes de la ventana como
 * número). Las cotas abiertas (no incluidas y dentro de la ventana) y los
 * cortes interiores se anotan como huecos: allí se dibuja el marcador de
 * agujero.
 *
 * Devuelve `{ piezas, huecos }` o null (con la advertencia ya anotada) si una
 * cota no se puede situar.
 */
function piezasDeIntervalo(intervalo, minimo, maximo, cortes, advertencias) {
    const desde = limite(intervalo.inferior, advertencias);
    const hasta = limite(intervalo.superior, advertencias);

    if (desde === null || hasta === null) {
        return null;
    }

    const inicio = desde.acotado ? Math.max(desde.numero, minimo) : minimo;
    const fin = hasta.acotado ? Math.min(hasta.numero, maximo) : maximo;

    if (fin - inicio <= TOLERANCIA) {
        return { piezas: [], huecos: [], cerrados: [] };
    }

    const inicioRecortado = !desde.acotado || desde.numero < minimo;
    const finRecortado = !hasta.acotado || hasta.numero > maximo;

    const abiertoInicio = !inicioRecortado
        && intervalo.inferior !== null && !intervalo.inferior.incluido;
    const abiertoFin = !finRecortado
        && intervalo.superior !== null && !intervalo.superior.incluido;
    const cerradoInicio = !inicioRecortado
        && intervalo.inferior !== null && intervalo.inferior.incluido;
    const cerradoFin = !finRecortado
        && intervalo.superior !== null && intervalo.superior.incluido;

    const interiores = cortes.filter(corte => (
        corte.numero > inicio + TOLERANCIA
        && corte.numero < fin - TOLERANCIA
    ));
    const fronteraInicio = {
        numero: inicio,
        texto: inicioRecortado ? formatearNumero(inicio) : desde.texto
    };
    const fronteraFin = {
        numero: fin,
        texto: finRecortado ? formatearNumero(fin) : hasta.texto
    };
    const fronteras = [fronteraInicio, ...interiores, fronteraFin];
    const huecos = [];
    const cerrados = [];
    const piezas = [];

    if (abiertoInicio) {
        huecos.push({ numero: inicio, texto: fronteraInicio.texto });
    }

    interiores.forEach(corte => huecos.push(corte));

    if (abiertoFin) {
        huecos.push({ numero: fin, texto: fronteraFin.texto });
    }

    if (cerradoInicio) {
        cerrados.push({ numero: inicio, texto: fronteraInicio.texto });
    }

    if (cerradoFin) {
        cerrados.push({ numero: fin, texto: fronteraFin.texto });
    }

    for (let indice = 1; indice < fronteras.length; indice += 1) {
        const anterior = fronteras[indice - 1];
        const actual = fronteras[indice];

        if (actual.numero - anterior.numero > TOLERANCIA) {
            piezas.push({ desde: anterior.texto, hasta: actual.texto });
        }
    }

    return { piezas, huecos, cerrados };
}

/**
 * Valores aislados de la estructura (intervalos que son un punto, `{ valor }`):
 * se resaltan como puntos rellenos. Devuelve `[{ numero, texto }]` o null (con
 * advertencia) si alguno no se puede situar.
 */
function puntosDeEstructura(estructura, advertencias) {
    const puntos = [];
    const intervalos = Array.isArray(estructura.intervalos)
        ? estructura.intervalos
        : [];

    for (const intervalo of intervalos) {
        if (!intervalo || !intervalo.punto) {
            continue;
        }

        const numero = valorNumerico(intervalo.punto);
        const texto = expresionDe(intervalo.punto);

        if (numero === null || texto === null) {
            advertir(advertencias, `No se puede situar el punto ${intervalo.punto}.`);

            return null;
        }

        puntos.push({ numero, texto });
    }

    return puntos;
}

/** Puntos sin repetir (dos intervalos contiguos pueden compartir la cota). */
function unirPuntos(puntos) {
    const unicos = [];

    [...puntos]
        .sort((a, b) => a.numero - b.numero)
        .forEach(punto => {
            const repetido = unicos.some(existente => (
                Math.abs(existente.numero - punto.numero) <= TOLERANCIA
            ));

            if (!repetido) {
                unicos.push(punto);
            }
        });

    return unicos;
}

/** Indica si un punto coincide (en el número) con alguno de la lista. */
function coincideCon(punto, lista) {
    return lista.some(existente => (
        Math.abs(existente.numero - punto.numero) <= TOLERANCIA
    ));
}

function aplicarComando(api, comando) {
    try {
        api.evalCommand(comando);
    } catch (error) {
        // Los comandos de estilo pueden fallar sin impedir el dibujo.
    }
}

/**
 * Crea un punto nativo del marcador de agujero (fondo o círculo) con su
 * color, estilo, tamaño, rótulo oculto y fijo. Devuelve su etiqueta o null.
 */
function crearPuntoHueco(api, etiqueta, valor, eje, color, estilo, advertencias) {
    const comando = eje === "x"
        ? `${etiqueta} = (${valor}, 0)`
        : `${etiqueta} = (0, ${valor})`;
    let nombre;

    try {
        [nombre] = ejecutarConEtiquetas(api, comando, "hueco");
    } catch (error) {
        advertir(advertencias, error.message);

        return null;
    }

    nombresDibujados.push(nombre);

    try {
        colorear(api, nombre, color);
    } catch (error) {
        advertir(advertencias, error.message);
    }

    try {
        api.setLabelVisible(nombre, false);
    } catch (error) {
        advertir(advertencias, `No se pudo ocultar el rótulo de «${nombre}».`);
    }

    try {
        api.setFixed(nombre, true, false);
    } catch (error) {
        advertir(advertencias, `No se pudo fijar «${nombre}».`);
    }

    aplicarComando(api, `SetPointStyle(${nombre}, ${estilo})`);
    aplicarComando(api, `SetPointSize(${nombre}, ${TAMANO_HUECO})`);

    return nombre;
}

/**
 * Crea el marcador de un punto excluido, igual que los agujeros de la
 * función: punto blanco relleno debajo (`P_hueco_n_fondo`, que tapa el
 * segmento) y círculo hueco granate encima (`P_hueco_n`).
 */
function crearHueco(api, etiqueta, valor, eje, advertencias) {
    crearPuntoHueco(
        api,
        `${etiqueta}_fondo`,
        valor,
        eje,
        COLOR_FONDO,
        ESTILO_RELLENO,
        advertencias
    );
    crearPuntoHueco(
        api,
        etiqueta,
        valor,
        eje,
        COLOR_EJE,
        ESTILO_HUECO,
        advertencias
    );
}

/**
 * Crea el punto relleno de un extremo incluido: mismo granate y tamaño que el
 * círculo del agujero, fijo y sin rótulo.
 */
function crearCerrado(api, etiqueta, valor, eje, advertencias) {
    crearPuntoHueco(
        api,
        etiqueta,
        valor,
        eje,
        COLOR_EJE,
        ESTILO_RELLENO,
        advertencias
    );
}

function crearSegmento(api, etiqueta, desde, hasta, eje, advertencias) {
    const comando = eje === "x"
        ? `${etiqueta} = Segment((${desde}, 0), (${hasta}, 0))`
        : `${etiqueta} = Segment((0, ${desde}), (0, ${hasta}))`;
    let nombre;

    try {
        [nombre] = ejecutarConEtiquetas(api, comando, "intervalo");
    } catch (error) {
        advertir(advertencias, error.message);

        return null;
    }

    nombresDibujados.push(nombre);

    try {
        colorear(api, nombre, COLOR_EJE);
    } catch (error) {
        advertir(advertencias, error.message);
    }

    try {
        api.setLineThickness(nombre, GROSOR);
    } catch (error) {
        advertir(advertencias, `No se pudo engrosar «${nombre}»: ${error.message}`);
    }

    try {
        api.setLabelVisible(nombre, false);
    } catch (error) {
        advertir(advertencias, `No se pudo ocultar el rótulo de «${nombre}».`);
    }

    try {
        api.setFixed(nombre, true, false);
    } catch (error) {
        advertir(advertencias, `No se pudo fijar «${nombre}».`);
    }

    return nombre;
}

/**
 * Dibuja los intervalos de una estructura sobre un eje (`eje: "x"` para el
 * dominio, `eje: "y"` para el recorrido). Devuelve `{ etiquetas, advertencias }`.
 */
export function dibujarIntervalos(api, estructura, { eje = "x" } = {}) {
    const advertencias = [];

    if (!api || !estructura || (eje !== "x" && eje !== "y")) {
        return { etiquetas: [], advertencias };
    }

    if (familiasEnCotas(estructura)) {
        advertir(advertencias, "Los intervalos con familias (k π) en las cotas no se resaltan sobre los ejes.");

        return { etiquetas: [], advertencias };
    }

    const ventana = ventanaVisible(api);

    if (ventana === null) {
        advertir(advertencias, "No se pudo medir la ventana visible para resaltar los intervalos.");

        return { etiquetas: [], advertencias };
    }

    const minimo = eje === "x" ? ventana.xMinimo : ventana.yMinimo;
    const maximo = eje === "x" ? ventana.xMaximo : ventana.yMaximo;
    const cortes = cortesDeEstructura(estructura, advertencias, minimo, maximo);

    if (cortes === null) {
        return { etiquetas: [], advertencias };
    }

    const puntos = puntosDeEstructura(estructura, advertencias);

    if (puntos === null) {
        return { etiquetas: [], advertencias };
    }

    const piezas = [];
    const huecos = [];
    const cerrados = [...puntos];

    for (const intervalo of intervalosCrudos(estructura)) {
        const resultado = piezasDeIntervalo(
            intervalo,
            minimo,
            maximo,
            cortes,
            advertencias
        );

        if (resultado === null) {
            return { etiquetas: [], advertencias };
        }

        piezas.push(...resultado.piezas);
        huecos.push(...resultado.huecos);
        cerrados.push(...resultado.cerrados);
    }

    const huecosUnicos = unirPuntos(huecos);
    const cerradosUnicos = unirPuntos(cerrados)
        .filter(cerrado => !coincideCon(cerrado, huecosUnicos));
    const total = piezas.length + huecosUnicos.length + cerradosUnicos.length;

    if (total > MAXIMO_ELEMENTOS) {
        advertir(advertencias, `Hay ${total} elementos que resaltar (más de ${MAXIMO_ELEMENTOS}); no se resaltan.`);

        return { etiquetas: [], advertencias };
    }

    piezas.forEach((pieza, indice) => {
        crearSegmento(api, `s_${indice + 1}`, pieza.desde, pieza.hasta, eje, advertencias);
    });

    huecosUnicos.forEach((punto, indice) => {
        crearHueco(api, `P_hueco_${indice + 1}`, punto.texto, eje, advertencias);
    });

    cerradosUnicos.forEach((punto, indice) => {
        crearCerrado(api, `P_cerrado_${indice + 1}`, punto.texto, eje, advertencias);
    });

    return { etiquetas: [...nombresDibujados], advertencias };
}

/**
 * Elimina los segmentos de la ejecución anterior. Si la construcción se ha
 * limpiado, los nombres ya no existen y no se intenta borrarlos.
 */
export function borrarIntervalosDibujados(api) {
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

    [...nombres].reverse().forEach(nombre => {
        if (existentes === null || existentes.has(nombre)) {
            eliminar(api, nombre);
        }
    });
}

