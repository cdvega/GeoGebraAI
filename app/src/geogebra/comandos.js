/**
 * Utilidades del puente con la API oficial de GeoGebra.
 *
 * Todas las operaciones comprueban su resultado. Los mensajes de error
 * incluyen el comando que ha fallado y el contexto, para poder diagnosticar
 * los problemas desde la consola del navegador.
 *
 * Métodos utilizados (documentados en la referencia de la Apps API):
 * evalCommand, evalCommandGetLabels, getXML, deleteObject y setValue.
 */

function sufijo(contexto) {
    return contexto ? ` (${contexto})` : "";
}

/**
 * Ejecuta un comando y exige que GeoGebra lo acepte.
 */
export function ejecutar(api, comando, contexto = "") {
    let correcto;

    try {
        correcto = api.evalCommand(comando);
    } catch (error) {
        throw new Error(
            `Error al ejecutar «${comando}»${sufijo(contexto)}: ${error.message}`
        );
    }

    if (!correcto) {
        throw new Error(
            `GeoGebra ha rechazado el comando «${comando}»${sufijo(contexto)}.`
        );
    }
}

/**
 * Ejecuta un comando y devuelve las etiquetas de los objetos creados.
 */
export function ejecutarConEtiquetas(api, comando, contexto = "") {
    let etiquetas;

    try {
        etiquetas = api.evalCommandGetLabels(comando);
    } catch (error) {
        throw new Error(
            `Error al ejecutar «${comando}»${sufijo(contexto)}: ${error.message}`
        );
    }

    if (typeof etiquetas !== "string" || etiquetas.trim() === "") {
        throw new Error(
            `GeoGebra no ha creado ningún objeto con «${comando}»${sufijo(contexto)}.`
        );
    }

    return etiquetas
        .split(",")
        .map(etiqueta => etiqueta.trim())
        .filter(Boolean);
}

/**
 * Lee el valor numérico de un objeto a partir de su XML.
 *
 * Se usa getXML(objName), documentado en la API. El valor se extrae de la
 * etiqueta <value val="..."/>; si el XML no la contiene, se devuelve null
 * para que quien llame decida qué hacer (nunca se inventa un valor).
 */
export function leerValorDeXML(api, etiqueta) {
    let xml;

    try {
        xml = api.getXML(etiqueta);
    } catch (error) {
        return null;
    }

    if (typeof xml !== "string" || xml === "") {
        return null;
    }

    const coincidencia = /<value\s+val="([^"]+)"/.exec(xml);

    if (!coincidencia) {
        return null;
    }

    const valor = Number(coincidencia[1]);

    return Number.isFinite(valor) ? valor : null;
}

/**
 * Elimina un objeto auxiliar. No es crítico si ya no existe.
 */
export function eliminar(api, etiqueta) {
    try {
        api.deleteObject(etiqueta);
    } catch (error) {
        console.warn(`No se pudo eliminar «${etiqueta}».`, error);
    }
}

/**
 * Formatea un número para escribirlo dentro de un comando de GeoGebra,
 * evitando la notación exponencial de JavaScript.
 */
export function formatearNumero(valor) {
    if (typeof valor !== "number" || !Number.isFinite(valor)) {
        throw new Error(`El valor «${valor}» no es un número finito.`);
    }

    if (Number.isInteger(valor)) {
        return String(valor);
    }

    const texto = String(valor);

    if (!texto.includes("e") && !texto.includes("E")) {
        return texto;
    }

    return valor
        .toFixed(12)
        .replace(/0+$/, "")
        .replace(/\.$/, "");
}

// Estilos de rótulo documentados en la Apps API:
// NAME = 0, NAME_VALUE = 1, VALUE = 2, CAPTION = 3.
const ESTILO_CAPTION = 3;

/**
 * Muestra junto a la gráfica el texto indicado, usando el rótulo del objeto.
 *
 * Para una función se usa «f_1(x)»; la forma completa con los parámetros se
 * reserva para la leyenda de la esquina.
 */
export function mostrarNombre(api, etiqueta, nombre) {
    try {
        api.setCaption(etiqueta, nombre);
        api.setLabelVisible(etiqueta, true);
        api.setLabelStyle(etiqueta, ESTILO_CAPTION);
    } catch (error) {
        throw new Error(
            `No se pudo configurar el rótulo de «${etiqueta}»: ${error.message}`
        );
    }
}

/**
 * Aplica a un objeto uno de los colores de la paleta.
 */
export function colorear(api, etiqueta, color) {
    try {
        api.setColor(etiqueta, color.rojo, color.verde, color.azul);
    } catch (error) {
        throw new Error(
            `No se pudo colorear «${etiqueta}»: ${error.message}`
        );
    }
}
