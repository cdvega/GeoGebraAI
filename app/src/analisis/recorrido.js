/**
 * Recorrido (imagen) de f_1, delegado en el CAS de GeoGebra.
 *
 * GeoGebra no tiene un comando de recorrido. Aquí se construye de forma
 * rigurosa: sobre cada intervalo del dominio, `f_1` es continua, y su imagen
 * es el intervalo entre el ínfimo y el supremo de f en ese intervalo. Esos
 * extremos salen de los límites en los extremos del intervalo y de los valores
 * de los extremos (máximos/mínimos) interiores. La unión de todas las imágenes
 * es el recorrido.
 *
 * No se inventa nada: si un límite no se puede leer, o su valor es simbólico
 * (no ordenable), ese intervalo queda sin resolver y el recorrido se marca
 * «parcial» o «indeterminado». Las funciones a trozos quedan fuera por ahora.
 */

import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { estructurarConjunto } from "./conjuntos.js";
import { TOLERANCIA, interpretarResultado, mismoResultado } from "./limites.js";

function nombreDeFuncion(id) {
    return `f_${id}`;
}

function aNumero(texto) {
    const resultado = interpretarResultado(texto);

    return resultado.tipo === "numero" ? resultado.valor : null;
}

/**
 * Intervalos del dominio a partir del informe de `analisis/dominio.js`.
 * Devuelve null si el dominio no se puede expresar como intervalos finitos
 * (familias de exclusiones, dominio sin resolver…).
 */
export function intervalosDeDominio(informeDominio) {
    const condiciones = Array.isArray(informeDominio?.condiciones)
        ? informeDominio.condiciones
        : [];
    const exclusiones = Array.isArray(informeDominio?.exclusiones)
        ? informeDominio.exclusiones
        : [];

    // Exclusiones en forma de familia (tan(x)) no se pueden enumerar.
    if (exclusiones.length > 0) {
        return null;
    }

    const estructura = estructurarConjunto(condiciones, []);

    if (estructura === null) {
        return null;
    }

    if (estructura.tipo === "recta") {
        return [{ inferior: null, superior: null }];
    }

    if (estructura.tipo === "rectaMenosPuntos") {
        const puntos = estructura.puntos;
        const intervalos = [];
        let anterior = null;

        puntos.forEach(punto => {
            intervalos.push({
                inferior: anterior === null
                    ? null
                    : { valor: anterior, incluido: false },
                superior: { valor: punto, incluido: false }
            });
            anterior = punto;
        });

        intervalos.push({
            inferior: { valor: anterior, incluido: false },
            superior: null
        });

        return intervalos;
    }

    if (estructura.tipo === "intervalos") {
        return estructura.intervalos
            .filter(intervalo => !intervalo.punto)
            .map(intervalo => ({
                inferior: intervalo.inferior,
                superior: intervalo.superior
            }));
    }

    return null;
}

/**
 * Límite de f_1 en un extremo de intervalo, acercándose por dentro.
 * Devuelve { negInf } / { posInf } / { num, texto, alcanzado }, o undefined si
 * no se puede usar (el llamante marca el intervalo como no resuelto).
 */
function limiteLateral(api, nombre, extremo, lado, informe) {
    let comando;

    if (extremo === null) {
        comando = `Limit(${nombre}, ${lado === "izquierda" ? "-∞" : "∞"})`;
    } else {
        const x = String(extremo.valor).replace(/−/g, "-");
        comando = lado === "izquierda"
            ? `LimitAbove(${nombre}, ${x})`
            : `LimitBelow(${nombre}, ${x})`;
    }

    const respuesta = consultarCAS(api, comando);

    if (respuesta.estado !== "ok") {
        informe.sinResolver.push(comando);

        if (extremo === null) {
            informe.limiteInfinitoIndeterminado = true;
        }

        return undefined;
    }

    const valor = interpretarResultado(respuesta.valor);

    if (valor.tipo === "indeterminado") {
        informe.sinResolver.push(comando);

        if (extremo === null) {
            informe.limiteInfinitoIndeterminado = true;
        }

        return undefined;
    }

    if (valor.tipo === "infinito") {
        return { negInf: valor.signo < 0, posInf: valor.signo > 0 };
    }

    if (valor.tipo !== "numero") {
        // Valor simbólico (π/2…): no es ordenable con fiabilidad.
        informe.sinResolver.push(comando);
        return undefined;
    }

    let alcanzado = false;

    if (extremo !== null && extremo.incluido) {
        const enPunto = consultarCAS(
            api,
            `${nombre}(${String(extremo.valor).replace(/−/g, "-")})`
        );

        if (enPunto.estado === "ok") {
            alcanzado = mismoResultado(valor, interpretarResultado(enPunto.valor));
        }
    }

    return { num: valor.valor, texto: respuesta.valor, alcanzado };
}

function extremoInterior(xNum, intervalo) {
    const despuesDeInferior = intervalo.inferior === null
        || xNum > Number(intervalo.inferior.valor);

    const antesDeSuperior = intervalo.superior === null
        || xNum < Number(intervalo.superior.valor);

    return despuesDeInferior && antesDeSuperior;
}

/**
 * Imagen (intervalo) de f_1 sobre un intervalo de su dominio.
 * Devuelve null si no se puede determinar.
 */
function imagenDeIntervalo(api, nombre, intervalo, extremos, informe) {
    const izquierda = limiteLateral(api, nombre, intervalo.inferior, "izquierda", informe);

    if (izquierda === undefined) {
        return null;
    }

    const derecha = limiteLateral(api, nombre, intervalo.superior, "derecha", informe);

    if (derecha === undefined) {
        return null;
    }

    const candidatos = [izquierda, derecha];

    extremos.forEach(extremo => {
        const xNum = aNumero(extremo.x);
        const yNum = aNumero(extremo.y);

        if (xNum === null || yNum === null) {
            informe.sinResolver.push(`extremo en x = ${extremo.x}`);
            return;
        }

        if (!extremoInterior(xNum, intervalo)) {
            return;
        }

        candidatos.push({ num: yNum, texto: extremo.y, alcanzado: true });
    });

    return intervaloImagenDeCandidatos(candidatos);
}

/**
 * A partir de los candidatos (límites en los extremos y valores de los
 * extremos interiores) calcula el ínfimo y el supremo de la imagen y si se
 * alcanzan. Devuelve { inferior, superior } o null si no se puede.
 */
function intervaloImagenDeCandidatos(candidatos) {
    const inf = { num: null, texto: null, alcanzado: false, negInf: false };
    const sup = { num: null, texto: null, alcanzado: false, posInf: false };

    candidatos.forEach(candidato => {
        if (candidato.negInf) {
            inf.negInf = true;
            return;
        }

        if (candidato.posInf) {
            sup.posInf = true;
            return;
        }

        if (inf.num === null || candidato.num < inf.num) {
            inf.num = candidato.num;
            inf.texto = candidato.texto;
            inf.alcanzado = candidato.alcanzado;
        } else if (Math.abs(candidato.num - inf.num) <= TOLERANCIA) {
            inf.alcanzado = inf.alcanzado || candidato.alcanzado;
        }

        if (sup.num === null || candidato.num > sup.num) {
            sup.num = candidato.num;
            sup.texto = candidato.texto;
            sup.alcanzado = candidato.alcanzado;
        } else if (Math.abs(candidato.num - sup.num) <= TOLERANCIA) {
            sup.alcanzado = sup.alcanzado || candidato.alcanzado;
        }
    });

    if (!inf.negInf && inf.num === null) {
        return null;
    }

    if (!sup.posInf && sup.num === null) {
        return null;
    }

    return {
        inferior: inf.negInf
            ? null
            : { valor: inf.texto, incluido: inf.alcanzado, num: inf.num },
        superior: sup.posInf
            ? null
            : { valor: sup.texto, incluido: sup.alcanzado, num: sup.num }
    };
}

function numeroDeInferior(inferior) {
    return inferior === null ? -Infinity : inferior.num;
}

function numeroDeSuperior(superior) {
    return superior === null ? Infinity : superior.num;
}

function seSolapan(actual, ultimo) {
    const inicio = numeroDeInferior(actual.inferior);
    const finAnterior = numeroDeSuperior(ultimo.superior);

    if (inicio < finAnterior) {
        return true;
    }

    const tocan = Math.abs(inicio - finAnterior) <= TOLERANCIA;
    const cierran = (ultimo.superior === null || ultimo.superior.incluido)
        || (actual.inferior === null || actual.inferior.incluido);

    return tocan && cierran;
}

/**
 * Fusiona intervalos que se solapan o que se tocan cerrando el punto común.
 */
function fusionar(imagenes) {
    const ordenadas = [...imagenes].sort(
        (a, b) => numeroDeInferior(a.inferior) - numeroDeInferior(b.inferior)
    );

    const resultado = [];

    ordenadas.forEach(imagen => {
        const ultimo = resultado[resultado.length - 1];

        if (ultimo && seSolapan(imagen, ultimo)) {
            const finActual = numeroDeSuperior(imagen.superior);
            const finUltimo = numeroDeSuperior(ultimo.superior);

            if (finActual > finUltimo
                || (finActual === finUltimo
                    && imagen.superior !== null
                    && imagen.superior.incluido)) {
                ultimo.superior = imagen.superior;
            }

            return;
        }

        resultado.push({ ...imagen });
    });

    return resultado;
}

function formatearIntervalo(intervalo) {
    const izquierda = intervalo.inferior === null
        ? "(-∞"
        : `${intervalo.inferior.incluido ? "[" : "("}${intervalo.inferior.valor}`;

    const derecha = intervalo.superior === null
        ? "+∞)"
        : `${intervalo.superior.valor}${intervalo.superior.incluido ? "]" : ")"}`;

    return `${izquierda}, ${derecha}`;
}

/**
 * Convierte la lista de imágenes fusionadas en la estructura de conjunto que
 * entiende `latexDeConjunto` (recta, recta menos puntos, intervalos), junto
 * con su texto plano de reserva.
 */
function estructurar(imagenes) {
    if (imagenes.length === 1
        && imagenes[0].inferior === null
        && imagenes[0].superior === null) {
        return { tipo: "recta", exclusiones: [], conjunto: "ℝ" };
    }

    if (imagenes.length === 2) {
        const [primera, segunda] = imagenes;

        const puntoComun = primera.inferior === null
            && primera.superior !== null
            && !primera.superior.incluido
            && segunda.inferior !== null
            && !segunda.inferior.incluido
            && segunda.superior === null
            && Math.abs(primera.superior.num - segunda.inferior.num) <= TOLERANCIA;

        if (puntoComun) {
            return {
                tipo: "rectaMenosPuntos",
                puntos: [primera.superior.valor],
                exclusiones: [],
                conjunto: `ℝ - {${primera.superior.valor}}`
            };
        }
    }

    const intervalos = imagenes.map(imagen => ({
        punto: null,
        inferior: imagen.inferior === null
            ? null
            : { valor: imagen.inferior.valor, incluido: imagen.inferior.incluido },
        superior: imagen.superior === null
            ? null
            : { valor: imagen.superior.valor, incluido: imagen.superior.incluido }
    }));

    return {
        tipo: "intervalos",
        intervalos,
        exclusiones: [],
        conjunto: intervalos.map(formatearIntervalo).join(" ∪ ")
    };
}

/**
 * Analiza el recorrido de f_1.
 *
 * Requiere el informe del dominio (para los intervalos) y el de los extremos
 * (para los valores interiores). Devuelve un informe con:
 *
 *   · estado       → ok | parcial | indeterminado | no-disponible | error
 *   · estructura   → estructura de conjunto para `latexDeConjunto`
 *   · conjunto     → texto de reserva (notación de intervalos)
 *   · advertencias / sinResolver
 *
 * No se inventa nada: si un límite o un valor no se puede ordenar, el
 * recorrido queda «parcial» o «indeterminado».
 */
export function analizarRecorrido(api, modelo, {
    id = 1,
    informeDominio = null,
    informeExtremos = null
} = {}) {
    const informe = {
        estado: "ok",
        estructura: null,
        conjunto: null,
        advertencias: [],
        sinResolver: []
    };

    if (!modelo) {
        informe.estado = "error";
        informe.advertencias.push({ mensaje: "No hay ningún modelo que analizar." });

        return informe;
    }

    if (modelo.tipo !== "normal") {
        informe.estado = "indeterminado";
        informe.sinResolver.push("función a trozos");

        return informe;
    }

    if (!tieneCAS(api)) {
        informe.estado = "no-disponible";

        return informe;
    }

    const intervalosDominio = intervalosDeDominio(informeDominio);

    if (intervalosDominio === null) {
        informe.estado = "indeterminado";
        informe.sinResolver.push("dominio no expresable en intervalos");

        return informe;
    }

    const nombre = nombreDeFuncion(id);
    const extremos = Array.isArray(informeExtremos?.extremos)
        ? informeExtremos.extremos.filter(extremo => extremo.crudo === undefined)
        : [];

    const imagenes = [];
    let fallo = false;

    intervalosDominio.forEach(intervalo => {
        const imagen = imagenDeIntervalo(api, nombre, intervalo, extremos, informe);

        if (imagen === null) {
            fallo = true;
            return;
        }

        imagenes.push(imagen);
    });

    if (imagenes.length === 0) {
        informe.estado = "indeterminado";

        if (informe.limiteInfinitoIndeterminado) {
            informe.detalle = "periodica";
        }

        return informe;
    }

    const estructura = estructurar(fusionar(imagenes));

    informe.estructura = {
        tipo: estructura.tipo,
        intervalos: estructura.intervalos,
        puntos: estructura.puntos,
        exclusiones: estructura.exclusiones
    };
    informe.conjunto = estructura.conjunto;

    if (fallo || informe.sinResolver.length > 0) {
        informe.estado = "parcial";
    }

    return informe;
}




