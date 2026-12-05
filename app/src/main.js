import { construirEscena } from "./escena.js";
import { construirFunciones } from "./escenaFunciones.js";
import { crearFuncionATrozos, crearFuncionNormal } from "./matematicas/index.js";

export { parametrosDeModelo } from "./escenaFunciones.js";

/**
 * Reconstruye la escena desde cero.
 *
 * El constructor es un parámetro para poder representar tanto la escena de
 * prueba como las funciones configuradas por el usuario.
 */
export function reconstruirEscena(api, construir = construirEscena) {

    console.log("Reconstruyendo escena...");

    // Eliminar la construcción anterior
    api.newConstruction();

    const objetosRestantes = api.getObjectNumber();

    if (objetosRestantes !== 0) {
        throw new Error(
            `La limpieza ha fallado. Quedan ${objetosRestantes} objetos.`
        );
    }

    // Construir la escena desde cero
    construir(api);

    const totalObjetos = api.getObjectNumber();

    console.log("Reconstrucción completada.");
    console.log("Número de objetos:", totalObjetos);

    return totalObjetos;
}

// --------------------------------------------------
// CONFIGURACIÓN DE LA INTERFAZ → MODELOS
// --------------------------------------------------

function esConfiguracionVacia(configuracion) {
    if (!configuracion || typeof configuracion !== "object") {
        return true;
    }

    if (configuracion.type === "piecewise") {
        const tramos = Array.isArray(configuracion.pieces)
            ? configuracion.pieces
            : [];

        return tramos.every(
            tramo => String(tramo?.expression ?? "").trim() === ""
        );
    }

    return String(configuracion.expression ?? "").trim() === "";
}

function crearModelo(configuracion) {
    if (configuracion.type === "piecewise") {
        const tramos = Array.isArray(configuracion.pieces)
            ? configuracion.pieces
            : [];

        return crearFuncionATrozos(tramos.map(tramo => ({
            expresion: tramo?.expression,
            inferior: tramo?.lower,
            superior: tramo?.upper,
            inferiorIncluido: tramo?.lowerClosed,
            superiorIncluido: tramo?.upperClosed
        })));
    }

    return crearFuncionNormal(configuracion.expression);
}

/**
 * Convierte la configuración de la interfaz en modelos del motor matemático.
 *
 * Toda función solicitada debe llevar expresión: las que estén vacías se
 * devuelven como error, asociado a su número, para que la representación no
 * continúe con una escena incompleta.
 */
export function crearModelos(configuracionFunciones) {
    const lista = Array.isArray(configuracionFunciones)
        ? configuracionFunciones
        : [];

    const modelos = [];
    const errores = [];

    lista.forEach((configuracion, indice) => {
        const id = Number.isInteger(configuracion?.id)
            ? configuracion.id
            : indice + 1;

        if (esConfiguracionVacia(configuracion)) {
            errores.push({
                id,
                error: new Error("Escribe una expresión.")
            });
            return;
        }

        try {
            modelos.push({ id, modelo: crearModelo(configuracion) });
        } catch (error) {
            errores.push({ id, error });
        }
    });

    return { modelos, errores };
}

/**
 * Representa los modelos indicados, reconstruyendo la escena completa.
 */
export function representarFunciones(api, modelos) {
    let informe = null;

    const objetos = reconstruirEscena(api, apiGeoGebra => {
        informe = construirFunciones(apiGeoGebra, modelos);
    });

    return { objetos, informe };
}

