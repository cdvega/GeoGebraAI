/**
 * Marcadores de los extremos de los tramos de una función a trozos.
 *
 * Cada extremo finito de cada tramo se dibuja como:
 *
 *   · punto relleno (SetPointStyle 0) si está incluido;
 *   · círculo hueco (SetPointStyle 2) si está excluido.
 *
 * El valor se toma de la expresión del propio tramo sustituyendo x por el
 * extremo, de modo que el marcador es un objeto dependiente y se mueve con
 * los deslizadores. Los extremos infinitos y los valores no definidos (por
 * ejemplo 1/x en 0) no se marcan.
 *
 * Las fronteras interiores donde los dos tramos coinciden en valor (función
 * continua) no se marcan; la comparación usa los valores actuales de los
 * parámetros. Los huecos se crean antes que los rellenos.
 */

import { evaluarAST, sustituirSimbolo } from "../matematicas/index.js";
import { colorear, ejecutar } from "./comandos.js";
import { colorFuncion } from "./leyenda.js";
import { textoGeoGebra } from "./textoGeoGebra.js";
import { RADIANES } from "./unidadAngular.js";

const ESTILO_RELLENO = 0;
const ESTILO_HUECO = 2;
const TAMANO_PUNTO = 3;
const TOLERANCIA_CONTINUIDAD = 1e-9;
const COLOR_FONDO = Object.freeze({ rojo: 255, verde: 255, azul: 255 });

function valoresDe(parametros) {
    return parametros.reduce((valores, parametro) => {
        valores[parametro.nombre] = parametro.valor;
        return valores;
    }, {});
}

function valorEnElExtremo(expresion, extremo) {
    const sustitucion = sustituirSimbolo(expresion.ast, "x", extremo);

    try {
        const valor = evaluarAST(sustitucion, valoresDe(expresion.parametros));

        return Number.isFinite(valor) ? valor : null;
    } catch (error) {
        return null;
    }
}

function sinContinuos(marcadores) {
    const porExtremo = new Map();

    marcadores.forEach(marcador => {
        const grupo = porExtremo.get(marcador.limite.valor) ?? [];

        grupo.push(marcador);
        porExtremo.set(marcador.limite.valor, grupo);
    });

    const resultado = [];

    porExtremo.forEach(grupo => {
        if (grupo.length < 2) {
            resultado.push(...grupo);
            return;
        }

        const incluido = grupo.some(marcador => marcador.incluido);
        const referencia = grupo[0].valorEnExtremo;
        const continuo = grupo.every(marcador => (
            Math.abs(marcador.valorEnExtremo - referencia) <= TOLERANCIA_CONTINUIDAD
        ));

        // Dos tramos que se encuentran con el mismo valor y uno incluye el
        // punto forman una función continua: no se marca nada.
        if (incluido && continuo) {
            return;
        }

        resultado.push(...grupo);
    });

    return resultado;
}

function marcadoresDe(funciones) {
    const marcadores = [];

    funciones.forEach(({ id, modelo }, indice) => {
        if (modelo.tipo !== "trozos") {
            return;
        }

        modelo.tramos.forEach((tramo, posicion) => {
            ["inferior", "superior"].forEach(lado => {
                const limite = tramo.intervalo[lado];

                if (limite.infinito || !limite.ast) {
                    return;
                }

                const valorEnExtremo = valorEnElExtremo(tramo.expresion, limite.ast);

                if (valorEnExtremo === null) {
                    return;
                }

                marcadores.push({
                    id,
                    tramo: posicion + 1,
                    lado,
                    limite,
                    expresion: tramo.expresion,
                    incluido: limite.incluido,
                    color: colorFuncion(indice),
                    valorEnExtremo
                });
            });
        });
    });

    return sinContinuos(marcadores).sort(
        (a, b) => Number(a.incluido) - Number(b.incluido)
    );
}

/**
 * Aplica un comando cosmético al marcador. Un fallo no elimina el punto:
 * se devuelve como advertencia.
 */
function aplicarComando(api, comando, etiqueta) {
    try {
        // evalCommand no devuelve un resultado fiable para los comandos de
        // estilo: los ejecuta y aún así puede devolver false. Se ignora.
        api.evalCommand(comando);

        return [];
    } catch (error) {
        console.warn(`No se pudo aplicar «${comando}» al marcador «${etiqueta}».`, error);

        return [{
            tipo: "extremos",
            mensaje: `No se pudo aplicar «${comando}» al marcador «${etiqueta}»: ${error.message}`
        }];
    }
}

/**
 * Estilo y tamaño del marcador. Ambos son cosméticos: si fallan, el punto se
 * conserva (relleno y con el tamaño por defecto) y se avisa.
 */
function aplicarEstilo(api, etiqueta, incluido) {
    const estilo = incluido ? ESTILO_RELLENO : ESTILO_HUECO;

    return [
        ...aplicarComando(api, `SetPointStyle(${etiqueta}, ${estilo})`, etiqueta),
        ...aplicarComando(api, `SetPointSize(${etiqueta}, ${TAMANO_PUNTO})`, etiqueta)
    ];
}

/**
 * Punto blanco bajo el círculo hueco: evita que la curva se vea a través
 * del agujero.
 */
function crearFondo(api, etiqueta, xTexto, yTexto) {
    const advertencias = [];

    try {
        ejecutar(api, etiqueta + " = (" + xTexto + ", " + yTexto + ")", "fondo del marcador");
        colorear(api, etiqueta, COLOR_FONDO);
        api.setLabelVisible(etiqueta, false);
        api.setFixed(etiqueta, true, false);
    } catch (error) {
        advertencias.push({
            tipo: "extremos",
            mensaje: "No se pudo crear el fondo del marcador «" + etiqueta + "»: " + error.message
        });

        return advertencias;
    }

    advertencias.push(...aplicarComando(api, "SetPointStyle(" + etiqueta + ", " + ESTILO_RELLENO + ")", etiqueta));
    advertencias.push(...aplicarComando(api, "SetPointSize(" + etiqueta + ", " + TAMANO_PUNTO + ")", etiqueta));

    return advertencias;
}

function crearMarcador(api, marcador, unidadAngular) {
    const { id, tramo, lado, limite, expresion, incluido, color } = marcador;
    const etiqueta = `P_extremo_${id}_${tramo}_${lado}`;

    const xTexto = textoGeoGebra(limite.ast, { unidadAngular });
    const yTexto = textoGeoGebra(
        sustituirSimbolo(expresion.ast, "x", limite.ast),
        { unidadAngular }
    );

    const advertencias = [];

    if (incluido === false) {
        advertencias.push(...crearFondo(api, etiqueta + "_fondo", xTexto, yTexto));
    }

    ejecutar(
        api,
        `${etiqueta} = (${xTexto}, ${yTexto})`,
        `extremo ${lado} del tramo ${tramo}`
    );

    colorear(api, etiqueta, color);

    api.setLabelVisible(etiqueta, false);
    api.setFixed(etiqueta, true, false);

    advertencias.push(...aplicarEstilo(api, etiqueta, incluido));

    return { etiqueta, advertencias };
}

/**
 * Crea los marcadores de todos los tramos.
 *
 * @param {object} api       API de GeoGebra.
 * @param {Array}  funciones Lista de { id, modelo }.
 * @param {object} opciones  { unidadAngular }.
 */
export function crearExtremos(api, funciones, opciones = {}) {
    const unidadAngular = opciones.unidadAngular ?? RADIANES;
    const etiquetas = [];
    const advertencias = [];

    marcadoresDe(funciones).forEach(marcador => {
        try {
            const resultado = crearMarcador(api, marcador, unidadAngular);

            etiquetas.push(resultado.etiqueta);
            advertencias.push(...resultado.advertencias);
        } catch (error) {
            advertencias.push({
                tipo: "extremos",
                mensaje: `No se pudo marcar el extremo ${marcador.lado} del tramo ${marcador.tramo}: ${error.message}`
            });
        }
    });

    return { etiquetas, advertencias };
}
