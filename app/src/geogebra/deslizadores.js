/**
 * Creación de los deslizadores de los parámetros.
 *
 * Cada parámetro detectado por el motor matemático se convierte en un
 * deslizador de GeoGebra con su rango y su paso:
 *
 *   a = Slider(minimo, maximo, paso)
 *   setValue("a", valorInicial)
 *
 * Si dos funciones usan el mismo parámetro con rangos distintos, se crea un
 * único deslizador con el primer rango y se avisa, en lugar de crear dos
 * objetos con el mismo nombre.
 */

import { ejecutar, formatearNumero, leerValorDeXML } from "./comandos.js";

const NOMBRES_RESERVADOS = Object.freeze(["x", "pi", "e", "true", "false"]);

function esNombreDeFuncion(nombre) {
    return /^f_\d+$/.test(nombre);
}

function mismoRango(a, b) {
    return a.minimo === b.minimo
        && a.maximo === b.maximo
        && a.paso === b.paso
        && a.valor === b.valor;
}

function comprobarNombre(parametro) {
    if (NOMBRES_RESERVADOS.includes(parametro.nombre)) {
        throw new Error(
            `El parámetro «${parametro.nombre}» usa un nombre reservado por GeoGebra.`
        );
    }

    if (esNombreDeFuncion(parametro.nombre)) {
        throw new Error(
            `El parámetro «${parametro.nombre}» no puede llamarse como una de las funciones representadas.`
        );
    }
}

function fijarValor(api, nombre, valor) {
    try {
        api.setValue(nombre, valor);
    } catch (error) {
        throw new Error(
            `No se pudo fijar el valor inicial del deslizador «${nombre}»: ${error.message}`
        );
    }
}

/**
 * Los deslizadores se dibujan en la vista gráfica, que es la única visible.
 */
function mostrarDeslizador(api, nombre) {
    try {
        api.setVisible(nombre, true);
    } catch (error) {
        throw new Error(
            `No se pudo mostrar el deslizador «${nombre}»: ${error.message}`
        );
    }
}

/**
 * Crea los deslizadores necesarios y devuelve sus nombres y advertencias.
 *
 * @param {object} api        API de GeoGebra.
 * @param {Array}  parametros Lista de { nombre, valor, minimo, maximo, paso }.
 */
export function crearDeslizadores(api, parametros) {
    const advertencias = [];
    const porNombre = new Map();

    parametros.forEach(parametro => {
        comprobarNombre(parametro);

        const previo = porNombre.get(parametro.nombre);

        if (previo) {
            if (!mismoRango(previo, parametro)) {
                advertencias.push({
                    tipo: "parametro-compartido",
                    mensaje: `El parámetro «${parametro.nombre}» se usa con rangos distintos; se conserva el primero (de ${formatearNumero(previo.minimo)} a ${formatearNumero(previo.maximo)}).`
                });
            }

            return;
        }

        porNombre.set(parametro.nombre, parametro);

        ejecutar(
            api,
            `${parametro.nombre} = Slider(${formatearNumero(parametro.minimo)}, ${formatearNumero(parametro.maximo)}, ${formatearNumero(parametro.paso)})`,
            `deslizador «${parametro.nombre}»`
        );

        fijarValor(api, parametro.nombre, parametro.valor);
        mostrarDeslizador(api, parametro.nombre);
    });

    return {
        nombres: [...porNombre.keys()],
        advertencias
    };
}

/**
 * Lee el valor actual de un deslizador.
 *
 * `getValue()` está documentado y devuelve el número del objeto (comprobado
 * con deslizadores en el applet). Si no estuviera disponible o no devolviera un
 * número, se recurre al XML, que ya se usa en el resto del puente.
 *
 * Nunca se inventa un valor: si no se puede leer, devuelve null.
 */
function leerValor(api, nombre) {
    try {
        const valor = api.getValue(nombre);

        if (typeof valor === "number" && Number.isFinite(valor)) {
            return valor;
        }
    } catch (error) {
        // Se intenta con el XML.
    }

    return leerValorDeXML(api, nombre);
}

/**
 * Lee los valores actuales de los deslizadores indicados.
 *
 * Devuelve un mapa nombre → valor y la lista de los que no se han podido leer.
 */
export function leerValores(api, nombres) {
    const valores = new Map();
    const faltantes = [];

    (nombres ?? []).forEach(nombre => {
        const valor = leerValor(api, nombre);

        if (Number.isFinite(valor)) {
            valores.set(nombre, valor);
        } else {
            faltantes.push(nombre);
        }
    });

    return { valores, faltantes };
}
