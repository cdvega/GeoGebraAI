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
 * Funciones periódicas: no hay límite en ±∞, pero con el periodo `T` la imagen
 * de f en ℝ coincide con la de una vuelta `[0, T]`, y sobre ella f es continua
 * y acotada, así que la imagen es el cerrado `[m, M]` que forman sus extremos.
 * Los extremos de la vuelta se piden al CAS (`Extremum` sobre el intervalo,
 * `Min`/`Max` de intervalo y el valor en el inicio de la vuelta) y la elección
 * de `m` y `M` se delega en `Min`/`Max` de la lista de candidatos, que compara
 * valores exactos (`sqrt(3)`) sin aproximarlos (comportamiento comprobado en el
 * applet, README § 6.3).
 *
 * No se inventa nada: si un límite no se puede leer, o su valor es simbólico
 * (no ordenable), ese intervalo queda sin resolver y el recorrido se marca
 * «parcial» o «indeterminado». Las funciones a trozos quedan fuera por ahora.
 */

import { consultarCAS, tieneCAS } from "../geogebra/cas.js";
import { textoGeoGebra } from "../geogebra/textoGeoGebra.js";
import { RADIANES } from "../geogebra/unidadAngular.js";
import { VARIABLE, simbolosDeAST } from "../matematicas/index.js";
import {
    condicionesDeIntervalo,
    traducirRestriccion
} from "./condiciones.js";
import {
    estructurarConjunto,
    normalizarConjunto,
    valorDeSolucion
} from "./conjuntos.js";
import { sustituirK, valorNumerico } from "../geogebra/expresiones.js";
import { normalizarPuntos } from "./puntos.js";
import {
    TOLERANCIA,
    interpretarResultado,
    mismoResultado
} from "./limites.js";
import {
    condicionesDeLaVuelta,
    mismoValorCAS
} from "./vuelta.js";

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
function limiteLateral(api, nombre, extremo, lado, informe, periodo = null, opciones = {}) {
    const { incluidoAlcanza = false } = opciones;
    let comando;
    const x = extremo === null ? null : String(extremo.valor).replace(/−/g, "-");

    if (extremo === null) {
        comando = `Limit(${nombre}, ${lado === "izquierda" ? "-∞" : "∞"})`;
    } else {
        comando = lado === "izquierda"
            ? `LimitAbove(${nombre}, ${x})`
            : `LimitBelow(${nombre}, ${x})`;
    }

    let respuesta = consultarCAS(api, comando);
    let valor = respuesta.estado === "ok"
        ? interpretarResultado(respuesta.valor)
        : { tipo: "indeterminado" };

    // En funciones periódicas, si el límite lateral en 0 falla (p. ej.
    // `LimitAbove(1/tan(x), 0)` en Giac), se traslada un periodo (`0 + T`).
    if ((respuesta.estado !== "ok" || valor.tipo === "indeterminado")
        && extremo !== null
        && aNumero(x) === 0
        && periodo) {
        const comandoTrasladado = lado === "izquierda"
            ? `LimitAbove(${nombre}, (${periodo}))`
            : `LimitBelow(${nombre}, (${periodo}))`;
        const respTrasladada = consultarCAS(api, comandoTrasladado);

        if (respTrasladada.estado === "ok") {
            const valTrasladado = interpretarResultado(respTrasladada.valor);

            if (valTrasladado.tipo !== "indeterminado") {
                respuesta = respTrasladada;
                valor = valTrasladado;
            }
        }
    }

    // Si el extremo está incluido y el límite lateral devuelve `?` (p. ej.
    // `sqrt(sen(x))` en el borde donde no existe por un lado), el valor en el
    // punto da el extremo alcanzado. Con una expresión de tramo no se puede
    // preguntar `expr(x0)`: ahí `incluidoAlcanza` decide sin consultar.
    if ((respuesta.estado !== "ok" || valor.tipo === "indeterminado")
        && extremo !== null
        && extremo.incluido
        && !incluidoAlcanza) {
        const enPunto = consultarCAS(api, `${nombre}(${x})`);

        if (enPunto.estado === "ok") {
            const valPunto = interpretarResultado(enPunto.valor);

            if (valPunto.tipo === "numero") {
                return {
                    num: valPunto.valor,
                    texto: enPunto.valor,
                    alcanzado: true
                };
            }
        }
    }

    if (respuesta.estado !== "ok" || valor.tipo === "indeterminado") {
        informe.sinResolver.push(comando);

        if (extremo === null) {
            informe.limiteInfinitoIndeterminado = true;
        } else {
            // Límite lateral que no existe en un punto finito: oscilación
            // esencial (`sin(1/x)` en 0). Se recuerda para intentar la vía de
            // los puntos críticos y, si no, decir por qué no se calcula.
            informe.limiteInteriorIndeterminado = true;
        }

        return undefined;
    }

    if (valor.tipo === "infinito") {
        return { negInf: valor.signo < 0, posInf: valor.signo > 0 };
    }

    if (valor.tipo === "simbolico") {
        // Valor exacto no numérico (π/2, sqrt(2)…): en la vía no periódica se
        // conserva como candidato y el orden lo decide el CAS (`Min`/`Max`) al
        // construir la imagen. En las periódicas (aparcadas) no se usa.
        if (periodo) {
            informe.sinResolver.push(comando);
            return undefined;
        }

        let alcanzado = false;

        if (extremo !== null && extremo.incluido) {
            if (incluidoAlcanza) {
                alcanzado = true;
            } else {
                const enPunto = consultarCAS(api, `${nombre}(${x})`);

                if (enPunto.estado === "ok") {
                    alcanzado = mismoResultado(valor, interpretarResultado(enPunto.valor))
                        || mismoValorCAS(api, respuesta.valor, enPunto.valor);
                }
            }
        }

        return { num: null, texto: respuesta.valor, alcanzado };
    }

    if (valor.tipo !== "numero") {
        informe.sinResolver.push(comando);
        return undefined;
    }

    let alcanzado = false;

    if (extremo !== null && extremo.incluido) {
        if (incluidoAlcanza) {
            alcanzado = true;
        } else {
            const enPunto = consultarCAS(api, `${nombre}(${x})`);

            if (enPunto.estado === "ok") {
                alcanzado = mismoResultado(valor, interpretarResultado(enPunto.valor));
            }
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

        if (xNum === null) {
            informe.sinResolver.push(`extremo en x = ${extremo.x}`);
            return;
        }

        if (!extremoInterior(xNum, intervalo)) {
            return;
        }

        // La ordenada puede ser simbólica (sqrt(3)…): se conserva como
        // candidato y el orden lo decide el CAS en `cotasDeCandidatos`.
        candidatos.push({
            num: aNumero(extremo.y),
            texto: extremo.y,
            alcanzado: true
        });
    });

    return intervaloImagenDeCandidatos(api, candidatos);
}

/**
 * A partir de los candidatos (límites en los extremos y valores de los
 * extremos interiores) calcula el ínfimo y el supremo de la imagen y si se
 * alcanzan. Devuelve { inferior, superior } o null si no se puede.
 *
 * Si todos los candidatos finitos son numéricos se ordenan en JavaScript (con
 * tolerancia); si alguno es simbólico (`π/2`, `sqrt(3)`…), el mínimo y el
 * máximo los da el CAS con `Min({…})` y `Max({…})` (`cotasDeCandidatos`).
 */
function intervaloImagenDeCandidatos(api, candidatos) {
    const finitos = [];
    let negInf = false;
    let posInf = false;

    candidatos.forEach(candidato => {
        if (candidato.negInf) {
            negInf = true;
            return;
        }

        if (candidato.posInf) {
            posInf = true;
            return;
        }

        finitos.push(candidato);
    });

    let inferior = null;
    let superior = null;

    if (finitos.some(candidato => candidato.num === null)) {
        const cotas = cotasDeCandidatos(api, finitos.map(candidato => candidato.texto));

        if (cotas === null) {
            return null;
        }

        inferior = {
            valor: cotas.minimo,
            incluido: finitos.some(candidato => candidato.alcanzado
                && mismoValor(api, candidato.texto, cotas.minimo))
        };
        superior = {
            valor: cotas.maximo,
            incluido: finitos.some(candidato => candidato.alcanzado
                && mismoValor(api, candidato.texto, cotas.maximo))
        };
    } else if (finitos.length > 0) {
        const inf = { num: null, texto: null, alcanzado: false };
        const sup = { num: null, texto: null, alcanzado: false };

        finitos.forEach(candidato => {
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

        inferior = { valor: inf.texto, incluido: inf.alcanzado, num: inf.num };
        superior = { valor: sup.texto, incluido: sup.alcanzado, num: sup.num };
    }

    if (!negInf && inferior === null) {
        return null;
    }

    if (!posInf && superior === null) {
        return null;
    }

    return {
        inferior: negInf ? null : inferior,
        superior: posInf ? null : superior
    };
}

/**
 * Indica si una imagen es un valor aislado (`{ punto: { valor, num } }`) en
 * lugar de un intervalo.
 */
function esImagenPuntual(imagen) {
    return imagen !== null && typeof imagen === "object" && imagen.punto !== undefined;
}

/**
 * Convierte una imagen con ínfimo y supremo iguales en un valor aislado si se
 * alcanza, o en nada (null) si no. Las imágenes normales se devuelven tal cual.
 */
function imagenNormalizada(imagen) {
    if (imagen === null || esImagenPuntual(imagen)) {
        return imagen;
    }

    const { inferior, superior } = imagen;

    if (inferior === null || superior === null) {
        return imagen;
    }

    const numerosIguales = typeof inferior.num === "number"
        && typeof superior.num === "number"
        && Math.abs(inferior.num - superior.num) <= TOLERANCIA;
    const textosIguales = inferior.num === undefined && superior.num === undefined
        && String(inferior.valor) === String(superior.valor);

    if (!numerosIguales && !textosIguales) {
        return imagen;
    }

    if (!inferior.incluido && !superior.incluido) {
        return null;
    }

    return {
        punto: {
            valor: inferior.valor,
            num: typeof inferior.num === "number" ? inferior.num : null
        }
    };
}

/**
 * Indica si una imagen tiene alguna cota simbólica (sin valor numérico): con
 * varias imágenes de ese tipo no se intenta ordenarlas ni fusionarlas.
 */
function tieneCotaSimbolica(imagen) {
    if (esImagenPuntual(imagen)) {
        return typeof imagen.punto.num !== "number";
    }

    return (imagen.inferior !== null && typeof imagen.inferior.num !== "number")
        || (imagen.superior !== null && typeof imagen.superior.num !== "number");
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

/** Indica si un valor aislado cae dentro de una imagen de intervalo. */
function puntoDentroDeImagen(punto, imagen) {
    const numero = punto.punto.num;

    if (esImagenPuntual(imagen) || typeof numero !== "number") {
        return false;
    }

    const inicio = numeroDeInferior(imagen.inferior);
    const fin = numeroDeSuperior(imagen.superior);

    if (numero > inicio + TOLERANCIA && numero < fin - TOLERANCIA) {
        return true;
    }

    const enInicio = Math.abs(numero - inicio) <= TOLERANCIA
        && (imagen.inferior === null || imagen.inferior.incluido);
    const enFin = Math.abs(numero - fin) <= TOLERANCIA
        && (imagen.superior === null || imagen.superior.incluido);

    return enInicio || enFin;
}

/**
 * Fusiona las imágenes: los intervalos que se solapan o que se tocan cerrando
 * el punto común se unen; los valores aislados (`{ punto }`) se conservan si
 * no caen dentro de un intervalo ni se repiten.
 */
function fusionar(imagenes) {
    const intervalos = imagenes
        .filter(imagen => !esImagenPuntual(imagen))
        .sort((a, b) => numeroDeInferior(a.inferior) - numeroDeInferior(b.inferior));
    const puntos = imagenes.filter(esImagenPuntual).map(imagen => ({ ...imagen }));
    const resultado = [];

    intervalos.forEach(imagen => {
        const ultimo = resultado[resultado.length - 1];

        if (ultimo && seSolapan(imagen, ultimo)) {
            // Mismo extremo inferior: si alguno lo incluye, queda incluido.
            if (ultimo.inferior !== null
                && imagen.inferior !== null
                && imagen.inferior.incluido
                && !ultimo.inferior.incluido
                && Math.abs(numeroDeInferior(imagen.inferior)
                    - numeroDeInferior(ultimo.inferior)) <= TOLERANCIA) {
                ultimo.inferior = { ...ultimo.inferior, incluido: true };
            }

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

    puntos
        .sort((a, b) => (a.punto.num ?? Infinity) - (b.punto.num ?? Infinity))
        .forEach(punto => {
            const dentro = resultado.some(imagen => puntoDentroDeImagen(punto, imagen));
            const repetido = resultado.some(imagen => esImagenPuntual(imagen)
                && typeof imagen.punto.num === "number"
                && typeof punto.punto.num === "number"
                && Math.abs(imagen.punto.num - punto.punto.num) <= TOLERANCIA);

            if (!dentro && !repetido) {
                resultado.push(punto);
            }
        });

    return resultado;
}

function formatearIntervalo(intervalo) {
    if (intervalo.punto !== null && intervalo.punto !== undefined) {
        return `{${intervalo.punto}}`;
    }

    const izquierda = intervalo.inferior === null
        ? "(-∞"
        : `${intervalo.inferior.incluido ? "[" : "("}${intervalo.inferior.valor}`;

    const derecha = intervalo.superior === null
        ? "+∞)"
        : `${intervalo.superior.valor}${intervalo.superior.incluido ? "]" : ")"}`;

    return `${izquierda}, ${derecha}`;
}

/** Clave de orden de una imagen: su ínfimo o el valor del punto aislado. */
function claveDeImagen(imagen) {
    if (esImagenPuntual(imagen)) {
        return typeof imagen.punto.num === "number" ? imagen.punto.num : Infinity;
    }

    return numeroDeInferior(imagen.inferior);
}

/**
 * Convierte la lista de imágenes fusionadas en la estructura de conjunto que
 * entiende `latexDeConjunto` (recta, recta menos puntos, intervalos), junto
 * con su texto plano de reserva. Los valores aislados se escriben como
 * intervalos que son un punto (`{valor}`).
 */
function estructurar(imagenes) {
    const ordenadas = [...imagenes].sort((a, b) => claveDeImagen(a) - claveDeImagen(b));

    if (ordenadas.length === 1
        && !esImagenPuntual(ordenadas[0])
        && ordenadas[0].inferior === null
        && ordenadas[0].superior === null) {
        return { tipo: "recta", exclusiones: [], conjunto: "ℝ" };
    }

    if (ordenadas.length === 2
        && !esImagenPuntual(ordenadas[0])
        && !esImagenPuntual(ordenadas[1])) {
        const [primera, segunda] = ordenadas;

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

    const intervalos = ordenadas.map(imagen => (esImagenPuntual(imagen)
        ? { punto: imagen.punto.valor, inferior: null, superior: null }
        : {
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
 * Ordenadas de una respuesta del CAS con forma de punto o de conjunto de
 * puntos. Acepta el punto suelto que devuelven `Min`/`Max` de intervalo
 * (`(3π / 2, -1)`) y el conjunto que devuelve `Extremum`. La abscisa puede ser
 * simbólica: solo interesa la ordenada, que es el valor de la función.
 */
function ordenadasDePuntos(texto) {
    const puntos = normalizarPuntos(texto);

    if (puntos === null) {
        return [];
    }

    return puntos
        .filter(punto => punto.crudo === undefined)
        .map(punto => punto.y);
}

/** El dominio es toda la recta (un único intervalo sin cotas). */
function esTodaLaRecta(intervalosDominio) {
    return intervalosDominio.length === 1
        && intervalosDominio[0].inferior === null
        && intervalosDominio[0].superior === null;
}

/**
 * Candidatos a cota del recorrido de una función periódica: las ordenadas de
 * los extremos de una vuelta y el valor en el inicio de la vuelta (los
 * extremos que caen justo en el borde no aparecen en `Extremum`, que trabaja
 * en el intervalo abierto: es el caso del máximo de `cos(x)` en 0).
 *
 * Devuelve la lista de valores candidatos, sin duplicados. Si no se obtuvo la
 * lista de extremos y hubo que conformarse con las cotas de intervalo, se anota
 * en `sinResolver` para que el recorrido se presente como «parcial».
 */
function candidatosDeUnaVuelta(api, nombre, periodo, informe) {
    const valores = [];
    let completos = false;

    // Extremos de la vuelta, del más fiable al más simple. Basta el primero
    // que responda algo: `Extremum` con intervalo y, si viene vacío, la forma
    // específica del CAS con `Assume` (comprobado en el applet).
    const comandosDeExtremos = [
        `Extremum(${nombre}, 0, (${periodo}))`,
        `Assume(0 < x < (${periodo}), Extremum(${nombre}))`
    ];

    for (const comando of comandosDeExtremos) {
        const respuesta = consultarCAS(api, comando);

        if (respuesta.estado !== "ok") {
            continue;
        }

        const ordenadas = ordenadasDePuntos(respuesta.valor);

        if (ordenadas.length === 0) {
            continue;
        }

        valores.push(...ordenadas);
        completos = true;
        break;
    }

    // Valor en el inicio de la vuelta: cubre los extremos del borde.
    const enElInicio = consultarCAS(api, `${nombre}(0)`);

    if (enElInicio.estado === "ok" && enElInicio.valor.trim() !== "") {
        valores.push(enElInicio.valor.trim());
    }

    // Cotas de intervalo: rescatan el caso en que `Extremum` no devuelva nada.
    [
        `Min(${nombre}, 0, (${periodo}))`,
        `Max(${nombre}, 0, (${periodo}))`
    ].forEach(comando => {
        const respuesta = consultarCAS(api, comando);

        if (respuesta.estado !== "ok") {
            return;
        }

        valores.push(...ordenadasDePuntos(respuesta.valor));
    });

    if (!completos && valores.length > 0) {
        informe.sinResolver.push(`extremos de una vuelta de ${periodo}`);
    }

    return [...new Set(valores)];
}

/**
 * Ínfimo y supremo de la lista de candidatos, delegando la comparación en el
 * CAS: `Min({…})` y `Max({…})` ordenan valores exactos (`sqrt(3)`) sin
 * aproximarlos. Si el CAS no los resuelve, solo se ordena en JavaScript cuando
 * todos los valores son números; si no, devuelve null y el recorrido queda
 * indeterminado.
 */
function cotasDeCandidatos(api, valores) {
    const lista = `{${valores.join(", ")}}`;
    const minimo = consultarCAS(api, `Min(${lista})`);
    const maximo = consultarCAS(api, `Max(${lista})`);

    if (minimo.estado === "ok" && maximo.estado === "ok"
        && minimo.valor.trim() !== "" && maximo.valor.trim() !== "") {
        return {
            minimo: minimo.valor.trim(),
            maximo: maximo.valor.trim()
        };
    }

    const numeros = valores.map(valor => aNumero(valor));

    if (numeros.some(numero => numero === null)) {
        return null;
    }

    let indiceInferior = 0;
    let indiceSuperior = 0;

    numeros.forEach((numero, indice) => {
        if (numero < numeros[indiceInferior]) {
            indiceInferior = indice;
        }

        if (numero > numeros[indiceSuperior]) {
            indiceSuperior = indice;
        }
    });

    return {
        minimo: valores[indiceInferior],
        maximo: valores[indiceSuperior]
    };
}

/**
 * Recorrido de una función periódica a partir de su periodo.
 *
 * La imagen en ℝ es la de una vuelta `[0, T]`; allí f es continua y acotada, así
 * que la imagen es el intervalo cerrado entre sus extremos. Devuelve true si ha
 * podido rellenar el informe (estado `ok`, o `parcial` si hubo que prescindir
 * de alguna fuente) y false si no hay datos suficientes para concluir.
 */
function recorridoDePeriodica(api, nombre, periodo, informe) {
    const valores = candidatosDeUnaVuelta(api, nombre, periodo, informe);

    if (valores.length === 0) {
        return false;
    }

    const cotas = cotasDeCandidatos(api, valores);

    if (cotas === null) {
        informe.sinResolver.push(`cotas del recorrido en una vuelta (${periodo})`);

        return false;
    }

    const estructura = estructurar([{
        inferior: { valor: cotas.minimo, incluido: true },
        superior: { valor: cotas.maximo, incluido: true }
    }]);

    informe.estructura = {
        tipo: estructura.tipo,
        intervalos: estructura.intervalos,
        puntos: estructura.puntos,
        exclusiones: estructura.exclusiones
    };
    informe.conjunto = estructura.conjunto;
    informe.estado = informe.sinResolver.length > 0 ? "parcial" : "ok";

    return true;
}

/**
 * Imagen de una función continua sobre un sub-intervalo de una vuelta: los
 * límites laterales en sus extremos y los extremos interiores exactos que
 * devuelve `Extremum` para ese sub-intervalo. Devuelve null si no se puede.
 */
function imagenDeSubintervalo(api, nombre, intervalo, informe, periodo = null) {
    const izquierda = limiteLateral(api, nombre, intervalo.inferior, "izquierda", informe, periodo);

    if (izquierda === undefined) {
        return null;
    }

    const derecha = limiteLateral(api, nombre, intervalo.superior, "derecha", informe, periodo);

    if (derecha === undefined) {
        return null;
    }

    const candidatos = [izquierda, derecha];
    const a = intervalo.inferior.valor;
    const b = intervalo.superior.valor;

    let ordenadas = [];
    for (const cmd of [
        `Extremum(${nombre}, (${a}), (${b}))`,
        `Assume((${a}) < x < (${b}), Extremum(${nombre}))`
    ]) {
        const extremos = consultarCAS(api, cmd);

        if (extremos.estado === "ok") {
            ordenadas = ordenadasDePuntos(extremos.valor);
            if (ordenadas.length > 0) {
                break;
            }
        }
    }

    // Respaldo para intervalos acotados (p. ej. `sqrt(sen(x))` en `[0, π]`) si
    // `Extremum` viene vacío: `Min`/`Max` de intervalo dan los extremos exactos.
    if (ordenadas.length === 0
        && !izquierda.negInf && !izquierda.posInf
        && !derecha.negInf && !derecha.posInf) {
        [`Min(${nombre}, (${a}), (${b}))`, `Max(${nombre}, (${a}), (${b}))`]
            .forEach(cmd => {
                const resp = consultarCAS(api, cmd);
                if (resp.estado === "ok") {
                    ordenadas.push(...ordenadasDePuntos(resp.valor));
                }
            });
    }

    ordenadas.forEach(ordenada => {
        const numero = aNumero(ordenada);

        if (numero === null) {
            informe.sinResolver.push(`extremo en y = ${ordenada}`);
            return;
        }

        candidatos.push({ num: numero, texto: ordenada, alcanzado: true });
    });

    return intervaloImagenDeCandidatos(api, candidatos);
}

/**
 * Indica si dos valores escritos por el CAS son el mismo número: primero por
 * su forma normalizada (números con tolerancia) y, si no, con el CAS
 * (`mismoValorCAS`).
 */
function mismoValor(api, a, b) {
    return mismoResultado(interpretarResultado(a), interpretarResultado(b))
        || mismoValorCAS(api, a, b);
}

/**
 * Recorrido de una función periódica a partir de los trozos de una vuelta.
 *
 * Cubre los dominios periódicos que no son toda la recta: la vuelta con polos
 * (`tan(x)`) y la vuelta recortada por las condiciones del dominio (`1/sen(x)`,
 * `1/tan(x)`, `sqrt(sen(x))`). Cada trozo se resuelve con los límites laterales en
 * sus extremos y los extremos exactos de `Extremum` en el trozo; la unión de los
 * trozos es el recorrido.
 *
 * Devuelve true si ha podido rellenar el informe y false si no hay datos
 * suficientes para concluir.
 */
function recorridoDePeriodicaPorTrozos(api, nombre, periodo, informeDominio, informe) {
    const condiciones = condicionesDeLaVuelta(api, informeDominio, periodo, informe);

    if (condiciones === null || condiciones.length === 0) {
        return false;
    }

    const estructura = estructurarConjunto(condiciones);

    if (estructura === null || estructura.tipo !== "intervalos") {
        return false;
    }

    const imagenes = [];
    let fallo = false;

    estructura.intervalos.forEach(intervalo => {
        if (intervalo.punto) {
            fallo = true;
            return;
        }

        const imagen = imagenDeSubintervalo(api, nombre, intervalo, informe, periodo);

        if (imagen === null) {
            fallo = true;
            return;
        }

        imagenes.push(imagen);
    });

    if (imagenes.length === 0) {
        return false;
    }

    const resultado = estructurar(fusionar(imagenes));

    informe.estructura = {
        tipo: resultado.tipo,
        intervalos: resultado.intervalos,
        puntos: resultado.puntos,
        exclusiones: resultado.exclusiones
    };
    informe.conjunto = resultado.conjunto;

    if (fallo || informe.sinResolver.length > 0) {
        informe.estado = "parcial";
    }

    return true;
}

/** Extremos interiores de f_1 válidos (los que no son crudos). */
function extremosDe(informeExtremos) {
    return Array.isArray(informeExtremos?.extremos)
        ? informeExtremos.extremos.filter(extremo => extremo.crudo === undefined)
        : [];
}

/**
 * Valor de una expresión constante (sin `x`): el texto simplificado por el
 * CAS y, si se puede leer, su número.
 */
function valorDeConstante(api, expresion, informe) {
    const respuesta = consultarCAS(api, `Simplify(${expresion})`);

    if (respuesta.estado !== "ok") {
        informe.sinResolver.push(`valor constante ${expresion}`);

        return null;
    }

    const valor = respuesta.valor.trim();

    return { valor, num: aNumero(valor) };
}

/**
 * Cierra el informe del recorrido a partir de las imágenes: si hay varias con
 * cotas simbólicas no se ordenan (indeterminado); si no, se fusionan y se
 * construyen la estructura y el conjunto.
 */
function cerrarInforme(imagenes, fallo, informe) {
    if (imagenes.length > 1 && imagenes.some(tieneCotaSimbolica)) {
        informe.estado = "indeterminado";
        informe.sinResolver.push("cotas simbólicas con el dominio en varios trozos");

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

/**
 * Recorrido de una función constante (sin `x` en la expresión): su imagen es
 * un único valor, `Simplify(<expresión>)`.
 */
function recorridoDeConstante(api, modelo, unidadAngular, informe) {
    let expresion;

    try {
        expresion = textoGeoGebra(modelo.expresion.ast, { unidadAngular });
    } catch (error) {
        informe.estado = "indeterminado";
        informe.sinResolver.push("expresión constante");

        return informe;
    }

    const punto = valorDeConstante(api, expresion, informe);

    if (punto === null) {
        informe.estado = "indeterminado";

        return informe;
    }

    return cerrarInforme([{ punto }], false, informe);
}

/**
 * Cota de un intervalo declarado de un tramo como la espera el resto del
 * módulo: `{ valor, incluido }` con el texto en sintaxis de GeoGebra, o null
 * si es infinita.
 */
function limiteDeTramo(limite, unidadAngular) {
    if (!limite || limite.infinito) {
        return null;
    }

    const texto = limite.ast
        ? textoGeoGebra(limite.ast, { unidadAngular })
        : String(limite.texto ?? limite.valor);

    return { valor: texto, incluido: Boolean(limite.incluido) };
}

/**
 * Intervalos efectivos de un tramo: el intervalo declarado recortado por las
 * restricciones de su expresión. Devuelve `[]` si el tramo no está definido en
 * ningún punto y `null` (con `sinResolver`) si no se puede determinar (por
 * ejemplo, restricciones de tangente).
 */
function intervalosEfectivosDeTramo(api, tramo, unidadAngular, informe) {
    const restricciones = Array.isArray(tramo.expresion?.restricciones)
        ? tramo.expresion.restricciones
        : [];
    const traducciones = restricciones.map(restriccion =>
        traducirRestriccion(restriccion, { unidadAngular })
    );

    if (traducciones.some(traduccion => traduccion.clase === "imposible")) {
        return [];
    }

    const noSoportadas = traducciones.filter(traduccion => traduccion.clase !== "inclusion");

    if (noSoportadas.length > 0) {
        informe.sinResolver.push(`restricciones del tramo ${tramo.numero}`);

        return null;
    }

    const inclusiones = traducciones.flatMap(traduccion => traduccion.condiciones);

    if (inclusiones.length === 0) {
        return [{
            inferior: limiteDeTramo(tramo.intervalo.inferior, unidadAngular),
            superior: limiteDeTramo(tramo.intervalo.superior, unidadAngular)
        }];
    }

    const condiciones = [
        ...condicionesDeIntervalo(tramo.intervalo),
        ...inclusiones
    ];
    const unidas = condiciones.map(condicion => `(${condicion})`).join(" ∧ ");
    const respuesta = consultarCAS(api, `Solve(${unidas}, ${VARIABLE})`);
    const conjunto = respuesta.estado === "ok"
        ? normalizarConjunto(respuesta.valor)
        : null;
    const estructura = conjunto === null
        ? null
        : estructurarConjunto(conjunto);

    if (estructura === null || estructura.tipo === "rectaMenosPuntos") {
        informe.sinResolver.push(`dominio del tramo ${tramo.numero}`);

        return null;
    }

    if (estructura.tipo === "recta") {
        return [{ inferior: null, superior: null }];
    }

    return estructura.intervalos
        .filter(intervalo => intervalo && !intervalo.punto)
        .map(intervalo => ({
            inferior: intervalo.inferior ?? null,
            superior: intervalo.superior ?? null
        }));
}

/**
 * Imagen de la expresión de un tramo sobre uno de sus intervalos efectivos:
 * límites laterales en los extremos (con `incluidoAlcanza`: en el dominio
 * efectivo la expresión es continua), los extremos interiores del tramo en
 * intervalos acotados (`Extremum`/`Min`/`Max` de su expresión) y los extremos
 * globales de f_1 que caen dentro.
 */
function imagenDeTramoIntervalo(api, expresion, intervalo, extremos, informe) {
    const opciones = { incluidoAlcanza: true };
    const izquierda = limiteLateral(
        api,
        expresion,
        intervalo.inferior,
        "izquierda",
        informe,
        null,
        opciones
    );

    if (izquierda === undefined) {
        return null;
    }

    const derecha = limiteLateral(
        api,
        expresion,
        intervalo.superior,
        "derecha",
        informe,
        null,
        opciones
    );

    if (derecha === undefined) {
        return null;
    }

    const candidatos = [izquierda, derecha];

    extremos.forEach(extremo => {
        const xNum = aNumero(extremo.x);

        if (xNum === null || !extremoInterior(xNum, intervalo)) {
            return;
        }

        candidatos.push({
            num: aNumero(extremo.y),
            texto: extremo.y,
            alcanzado: true
        });
    });

    const a = intervalo.inferior === null ? null : intervalo.inferior.valor;
    const b = intervalo.superior === null ? null : intervalo.superior.valor;

    if (a !== null && b !== null) {
        let ordenadas = [];

        for (const comando of [
            `Extremum(${expresion}, (${a}), (${b}))`,
            `Assume((${a}) < x < (${b}), Extremum(${expresion}))`
        ]) {
            const respuesta = consultarCAS(api, comando);

            if (respuesta.estado === "ok") {
                ordenadas = ordenadasDePuntos(respuesta.valor);

                if (ordenadas.length > 0) {
                    break;
                }
            }
        }

        if (ordenadas.length === 0) {
            [`Min(${expresion}, (${a}), (${b}))`, `Max(${expresion}, (${a}), (${b}))`]
                .forEach(comando => {
                    const respuesta = consultarCAS(api, comando);

                    if (respuesta.estado === "ok") {
                        ordenadas.push(...ordenadasDePuntos(respuesta.valor));
                    }
                });
        }

        ordenadas.forEach(ordenada => {
            const numero = aNumero(ordenada);

            if (numero === null) {
                informe.sinResolver.push(`extremo en y = ${ordenada}`);

                return;
            }

            candidatos.push({ num: numero, texto: ordenada, alcanzado: true });
        });
    }

    return intervaloImagenDeCandidatos(api, candidatos);
}

/**
 * Recorrido de una función a trozos: unión de las imágenes de cada tramo
 * sobre su intervalo efectivo. Los saltos y los tramos constantes aportan
 * valores aislados (`{ valor }`); un tramo que no se puede resolver deja el
 * recorrido «parcial».
 */
function recorridoDeTrozos(api, modelo, unidadAngular, extremos, informe) {
    const tramos = Array.isArray(modelo.tramos) ? modelo.tramos : [];
    const imagenes = [];
    let fallo = false;

    tramos.forEach(tramo => {
        const intervalos = intervalosEfectivosDeTramo(api, tramo, unidadAngular, informe);

        if (intervalos === null) {
            fallo = true;
            return;
        }

        if (intervalos.length === 0 || !tramo.expresion?.ast) {
            return;
        }

        let expresion;

        try {
            expresion = textoGeoGebra(tramo.expresion.ast, { unidadAngular });
        } catch (error) {
            informe.sinResolver.push(`expresión del tramo ${tramo.numero}`);
            fallo = true;
            return;
        }

        if (!simbolosDeAST(tramo.expresion.ast).includes(VARIABLE)) {
            const punto = valorDeConstante(api, expresion, informe);

            if (punto === null) {
                fallo = true;
                return;
            }

            imagenes.push({ punto });
            return;
        }

        intervalos.forEach(intervalo => {
            const imagen = imagenDeTramoIntervalo(api, expresion, intervalo, extremos, informe);

            if (imagen === null) {
                fallo = true;
                return;
            }

            const normalizada = imagenNormalizada(imagen);

            if (normalizada !== null) {
                imagenes.push(normalizada);
            }
        });
    });

    if (imagenes.length === 0) {
        informe.estado = "indeterminado";

        return informe;
    }

    return cerrarInforme(imagenes, fallo, informe);
}

/**
 * Representantes concretos de una familia (`k_{1}`, `k`…): se sustituye el
 * parámetro entero por `k = 0` y `k = 1` y se simplifica cada sustitución con
 * el CAS (`2 / (2 k_{1} π + π)` → `2 / π`, `2 / (3 π)`). Un valor sin familia
 * se devuelve tal cual.
 */
function representantesDeFamilia(api, valor) {
    const texto = String(valor).trim();

    if (!texto.includes("k_")) {
        return [texto];
    }

    return [0, 1]
        .map(k => {
            const sustituido = sustituirK(texto, `(${k})`);
            const respuesta = consultarCAS(api, `Simplify(${sustituido})`);
            const simplificado = respuesta.estado === "ok"
                ? respuesta.valor.trim()
                : "";

            return simplificado === "" ? sustituido : simplificado;
        })
        .filter(representante => representante !== "");
}

/**
 * Añade a los candidatos de una imagen el valor de `f_1` en un punto, si el CAS
 * lo da como número o expresión exacta. Es un valor alcanzado (un crítico).
 */
function anadirValorEnPunto(api, nombre, x, candidatos) {
    const respuesta = consultarCAS(api, `${nombre}(${x})`);

    if (respuesta.estado !== "ok") {
        return;
    }

    const resultado = interpretarResultado(respuesta.valor);

    if (resultado.tipo === "numero") {
        candidatos.push({ num: resultado.valor, texto: respuesta.valor, alcanzado: true });
    } else if (resultado.tipo === "simbolico") {
        candidatos.push({ num: null, texto: respuesta.valor, alcanzado: true });
    }
}

/**
 * Añade el límite de `f_1` en `±∞` si es finito (número o expresión exacta).
 * No se alcanza: abre el extremo.
 */
function anadirLimiteEnInfinito(api, nombre, lado, candidatos) {
    const respuesta = consultarCAS(api, `Limit(${nombre}, ${lado})`);

    if (respuesta.estado !== "ok") {
        return;
    }

    const resultado = interpretarResultado(respuesta.valor);

    if (resultado.tipo === "numero") {
        candidatos.push({ num: resultado.valor, texto: respuesta.valor, alcanzado: false });
    } else if (resultado.tipo === "simbolico") {
        candidatos.push({ num: null, texto: respuesta.valor, alcanzado: false });
    }
}

/**
 * Recorrido por los **extremos de la derivada**, para funciones con una
 * oscilación esencial: un límite lateral que no existe en un punto finito
 * (`sin(1/x)` en 0). La vía por intervalos no puede concluir allí porque
 * necesita sus dos límites laterales.
 *
 * Las cotas de la imagen se buscan en los puntos críticos que dé el CAS
 * (`Solve(f_1'(x) = 0, x)`, puntos o familias: de una familia se prueban los
 * representantes `k = 0` y `k = 1`) y en los límites en `±∞`, que sí existen.
 * Es una vía acotada a ese caso: solo se llama cuando la vía por intervalos ha
 * fallado por un límite lateral indeterminado. Si el CAS no da puntos
 * críticos, devuelve false y el recorrido queda sin calcular.
 */
function recorridoPorExtremosDeLaDerivada(api, nombre, intervalos, informe) {
    const respuesta = consultarCAS(api, `Solve(${nombre}'(x) = 0, x)`);
    const conjunto = respuesta.estado === "ok"
        ? normalizarConjunto(respuesta.valor)
        : null;

    if (conjunto === null) {
        return false;
    }

    const candidatos = [];

    conjunto.forEach(condicion => {
        if (!/^x\s*=/.test(condicion)) {
            return;
        }

        representantesDeFamilia(api, valorDeSolucion(condicion))
            .forEach(punto => anadirValorEnPunto(api, nombre, punto, candidatos));
    });

    if (candidatos.length === 0) {
        return false;
    }

    intervalos.forEach(intervalo => {
        if (intervalo.inferior === null) {
            anadirLimiteEnInfinito(api, nombre, "-∞", candidatos);
        }

        if (intervalo.superior === null) {
            anadirLimiteEnInfinito(api, nombre, "∞", candidatos);
        }
    });

    const imagen = intervaloImagenDeCandidatos(api, candidatos);
    const normalizada = imagen === null ? null : imagenNormalizada(imagen);

    if (normalizada === null) {
        return false;
    }

    const estructura = estructurar([normalizada]);

    informe.estructura = {
        tipo: estructura.tipo,
        intervalos: estructura.intervalos,
        puntos: estructura.puntos,
        exclusiones: estructura.exclusiones
    };
    informe.conjunto = estructura.conjunto;
    informe.estado = "ok";
    // Los límites que no existen en el punto de oscilación ya no son datos
    // pendientes: la imagen se ha obtenido por los puntos críticos.
    informe.sinResolver = [];

    return true;
}

/** Redondeo de un valor numérico aproximado para mostrarlo (6 cifras). */
function redondearAproximado(numero) {
    return Number(Number(numero).toPrecision(6));
}

/**
 * Un límite lateral en un polo mayor que esto no es un límite: es un polo
 * tomado por un punto cercano (`LimitAbove(f_1, -3.14159…)` da ~1e15 en vez
 * de `∞`). Se descarta.
 */
const LIMITE_ABSURDO = 1e6;

/** Puntos en los que se muestrea `f_1'` para buscar cambios de signo. */
const MUESTRAS_DERIVADA = 8;

/** Tope de pasos de la bisección (llega a 1e-7 en ~25 pasos). */
const MAXIMO_BISECCIONES = 50;

/** Tolerancia del cero de `f_1'` en la bisección. */
const TOLERANCIA_CEROS = 1e-7;

/** Paso de las diferencias centrales si el CAS no evalúa `f_1'` en un punto. */
const PASO_DERIVADA = 1e-6;

/**
 * Semillas para `NSolve` repartidas por el trozo `(a, b)`: una en cada tercio
 * y la del centro. El texto exacto se construye con los textos de los polos
 * (`(π + 2 π) / 2` → `3 / 2 π`) y se simplifica con el CAS; el número queda
 * para el reintento si el CAS no acepta la semilla simbólica.
 */
function semillasDelTrozo(api, poloA, poloB) {
    const a = poloA.texto;
    const b = poloB.texto;

    return [
        { fraccion: 1 / 3, expresion: `(2 (${a}) + (${b})) / 3` },
        { fraccion: 1 / 2, expresion: `((${a}) + (${b})) / 2` },
        { fraccion: 2 / 3, expresion: `((${a}) + 2 (${b})) / 3` }
    ].map(({ fraccion, expresion }) => {
        const numero = Number(
            (poloA.numero + (poloB.numero - poloA.numero) * fraccion).toFixed(6)
        );
        const respuesta = consultarCAS(api, `Simplify(${expresion})`);
        const simplificado = respuesta.estado === "ok" ? respuesta.valor.trim() : "";

        return {
            numero,
            texto: simplificado === "" ? String(numero) : simplificado
        };
    });
}

/**
 * Añade el límite lateral de `f_1` en un punto: `∞`/`-∞` abre el extremo y un
 * valor finito entra como candidato no alcanzado (el punto está excluido).
 */
function anadirLimiteLateral(api, nombre, polo, lado, candidatos) {
    const comando = lado === "derecha"
        ? `LimitAbove(${nombre}, ${polo})`
        : `LimitBelow(${nombre}, ${polo})`;
    const respuesta = consultarCAS(api, comando);

    if (respuesta.estado !== "ok") {
        return false;
    }

    const resultado = interpretarResultado(respuesta.valor);

    if (resultado.tipo === "infinito") {
        candidatos.push(resultado.signo < 0 ? { negInf: true } : { posInf: true });

        return true;
    }

    if (resultado.tipo === "numero") {
        // Un polo tomado por un punto cercano (`LimitAbove(f_1, -3.14159…)`)
        // no devuelve `∞` sino un número enorme: no es una cota, el límite es
        // dudoso y el trozo no se da por concluyente.
        if (Math.abs(resultado.valor) > LIMITE_ABSURDO) {
            return false;
        }

        candidatos.push({ num: resultado.valor, texto: respuesta.valor, alcanzado: false });

        return true;
    }

    if (resultado.tipo === "simbolico") {
        candidatos.push({ num: null, texto: respuesta.valor, alcanzado: false });

        return true;
    }

    return false;
}

/**
 * Añade un punto crítico del trozo `(a, b)` obtenido con
 * `NSolve(f_1'(x) = 0, x = semilla)`: se acepta solo si cae dentro del trozo y
 * su ordenada es numérica (va redondeada: es un valor aproximado). La semilla
 * es exacta (`3 / 2 π`); si el CAS no la acepta, se reintenta con su número.
 */
function anadirCriticoAproximado(
    api,
    nombre,
    semillaTexto,
    semillaNumero,
    a,
    b,
    candidatos
) {
    let respuesta = consultarCAS(
        api,
        `NSolve(${nombre}'(x) = 0, x = ${semillaTexto})`
    );

    if (respuesta.estado !== "ok") {
        respuesta = consultarCAS(
            api,
            `NSolve(${nombre}'(x) = 0, x = ${semillaNumero})`
        );
    }

    if (respuesta.estado !== "ok") {
        return false;
    }

    // `NSolve` puede devolver más de una solución (`{x = 3.9, x = 4.4934}`):
    // se prueban todas las que caigan dentro del trozo.
    const coincidencias = [
        ...String(respuesta.valor ?? "").matchAll(/x\s*=\s*(-?[0-9.eE+-]+)/g)
    ];

    coincidencias.forEach(coincidencia => {
        const x = Number(coincidencia[1]);

        if (!Number.isFinite(x) || x <= a + TOLERANCIA || x >= b - TOLERANCIA) {
            return;
        }

        anadirValorCritico(api, nombre, x, candidatos);
    });

    return true;
}

/**
 * Añade a los candidatos el valor de `f_1` en un punto crítico `x` (redondeado
 * a 6 cifras: es el único valor aproximado de la vía).
 */
function anadirValorCritico(api, nombre, x, candidatos) {
    const valor = valorEnPunto(api, nombre, x);

    if (valor === null) {
        return;
    }

    const redondeado = redondearAproximado(valor);

    candidatos.push({
        num: redondeado,
        texto: String(redondeado),
        alcanzado: true
    });
}

/**
 * Evalúa en un punto una expresión del CAS y la devuelve como número. En el CAS
 * la sustitución suele quedar **exacta** (`f_1(4.4)` → `4.4 / sin(4.4)`), no en
 * decimal: en ese caso se pide su valor numérico con `N(...)`.
 */
function evaluarNumero(api, expresion) {
    const directa = consultarCAS(api, expresion);
    const resultado = directa.estado === "ok"
        ? interpretarResultado(directa.valor)
        : { tipo: "indeterminado" };

    if (resultado.tipo === "numero") {
        return resultado.valor;
    }

    // El CAS de GeoGebra deja la sustitución exacta (`4.4 / sin(4.4)`): el
    // número se pide con `N(...)` o `Numeric(...)`, según la versión.
    for (const comando of [`N(${expresion})`, `Numeric(${expresion})`]) {
        const respuesta = consultarCAS(api, comando);
        const aproximada = respuesta.estado === "ok"
            ? interpretarResultado(respuesta.valor)
            : { tipo: "indeterminado" };

        if (aproximada.tipo === "numero") {
            return aproximada.valor;
        }
    }

    return null;
}

/** Valor numérico de `f_1(x)` en `x`, o null si el CAS no lo da. */
function valorEnPunto(api, nombre, x) {
    return evaluarNumero(api, `${nombre}(${x})`);
}

/**
 * Valor numérico de `f_1'(x)` en `x`, o null si el CAS no lo da. Si el CAS no
 * evalúa la derivada en el punto, se aproxima con **diferencias centrales** de
 * `f_1` (`(f(x+h) − f(x−h)) / 2h`).
 */
function derivadaEn(api, nombre, x) {
    const valor = evaluarNumero(api, `${nombre}'(${x})`);

    if (valor !== null) {
        return valor;
    }

    const derecha = valorEnPunto(api, nombre, x + PASO_DERIVADA);
    const izquierda = valorEnPunto(api, nombre, x - PASO_DERIVADA);

    if (derecha === null || izquierda === null) {
        return null;
    }

    return (derecha - izquierda) / (2 * PASO_DERIVADA);
}

/**
 * Raíz de `f_1'(x) = 0` en `(x0, x1)` con cambio de signo, por bisección
 * (tolerancia 1e-9). Devuelve null si el CAS no da las derivadas.
 */
function bisecar(api, nombre, x0, x1) {
    let izquierda = x0;
    let derecha = x1;
    let valorIzquierda = derivadaEn(api, nombre, izquierda);

    if (valorIzquierda === null) {
        return null;
    }

    for (let paso = 0; paso < MAXIMO_BISECCIONES; paso += 1) {
        const medio = (izquierda + derecha) / 2;
        const valorMedio = derivadaEn(api, nombre, medio);

        if (valorMedio === null) {
            return null;
        }

        if (valorMedio === 0 || derecha - izquierda <= TOLERANCIA_CEROS) {
            return medio;
        }

        if (Math.sign(valorMedio) === Math.sign(valorIzquierda)) {
            izquierda = medio;
            valorIzquierda = valorMedio;
        } else {
            derecha = medio;
        }
    }

    return (izquierda + derecha) / 2;
}

/**
 * Críticos del trozo `(a, b)` por cambio de signo de `f_1'` y bisección: el
 * CAS no resuelve `f_1'(x) = 0` de `x/sin(x)` (`tan x = x`, sin forma cerrada)
 * y `NSolve` devuelve `{?}`, pero sí evalúa `f_1'` en puntos numéricos.
 */
function anadirCriticosPorBiseccion(api, nombre, a, b, candidatos) {
    let anterior = null;

    for (let indice = 1; indice < MUESTRAS_DERIVADA; indice += 1) {
        const x = a + (b - a) * (indice / MUESTRAS_DERIVADA);
        const valor = derivadaEn(api, nombre, x);

        if (valor === null) {
            anterior = null;
            continue;
        }

        if (valor === 0) {
            anadirValorCritico(api, nombre, x, candidatos);
        } else if (anterior !== null && Math.sign(valor) !== Math.sign(anterior.valor)) {
            const raiz = bisecar(api, nombre, anterior.x, x);

            if (raiz !== null) {
                anadirValorCritico(api, nombre, raiz, candidatos);
            }
        }

        anterior = { x, valor };
    }
}

/**
 * Imagen aproximada del trozo `(a, b)` entre dos puntos excluidos: límites
 * laterales exactos en los extremos (`LimitAbove`/`LimitBelow`) y críticos del
 * trozo. Los críticos se buscan primero por bisección sobre las evaluaciones
 * de `f_1'` (el CAS no resuelve `f_1'(x) = 0` de `x/sin(x)` y `NSolve` da
 * `{?}`) y, si así no aparece ninguno, por `NSolve` con tres semillas (cubre
 * el crítico sin cambio de signo). Devuelve null si no hay ningún candidato.
 */
function imagenAproximadaDeTrozo(api, nombre, poloA, poloB) {
    const candidatos = [];

    const izquierda = anadirLimiteLateral(api, nombre, poloA.texto, "derecha", candidatos);
    const derecha = anadirLimiteLateral(api, nombre, poloB.texto, "izquierda", candidatos);

    // Sin los dos límites laterales (los polos exactos) el trozo no es
    // concluyente: no se inventa su imagen.
    if (!izquierda || !derecha) {
        return null;
    }

    const antesDeCriticos = candidatos.length;

    anadirCriticosPorBiseccion(api, nombre, poloA.numero, poloB.numero, candidatos);

    if (candidatos.length === antesDeCriticos) {
        semillasDelTrozo(api, poloA, poloB).forEach(semilla => {
            anadirCriticoAproximado(
                api,
                nombre,
                semilla.texto,
                semilla.numero,
                poloA.numero,
                poloB.numero,
                candidatos
            );
        });
    }

    if (candidatos.length === 0) {
        return null;
    }

    const imagen = intervaloImagenDeCandidatos(api, candidatos);

    return imagen === null ? null : imagenNormalizada(imagen);
}

/**
 * Recorrido **aproximado** de una función cuyo dominio excluye una familia de
 * puntos (`x/sin(x)`: `ℝ - {kπ}`). La vía por intervalos no puede enumerar
 * infinitos puntos excluidos, así que se analizan los primeros trozos entre
 * puntos excluidos consecutivos (`k = -1, 0, 1, 2` en la familia):
 *
 *   · límites laterales exactos en cada punto excluido (`±∞` en un polo, o el
 *     valor de un agujero, como `1` en `x/sin(x)` junto a 0);
 *   · críticos del trozo por `NSolve(f_1'(x) = 0, x = semilla)` (aproximados).
 *
 * La unión de las imágenes de los trozos es el recorrido, marcado como
 * **aproximado** (`informe.aproximado = true`). Si no se obtiene nada, devuelve
 * false y el recorrido queda sin calcular.
 */
function recorridoAproximadoDeFamilia(api, nombre, informeDominio, informe) {
    const exclusiones = Array.isArray(informeDominio?.exclusiones)
        ? informeDominio.exclusiones
        : [];
    const familias = exclusiones.filter(exclusion => String(exclusion).includes("k_"));

    if (familias.length === 0) {
        return false;
    }

    const puntos = [];

    familias.forEach(familia => {
        [-1, 0, 1, 2].forEach(k => {
            const sustituido = sustituirK(String(familia), `(${k})`);
            const respuesta = consultarCAS(api, `Simplify(${sustituido})`);
            const texto = respuesta.estado === "ok" && respuesta.valor.trim() !== ""
                ? respuesta.valor.trim()
                : sustituido;
            const numero = valorNumerico(texto);

            if (numero !== null) {
                puntos.push({ texto, numero });
            }
        });
    });

    puntos.sort((a, b) => a.numero - b.numero);

    const unicos = puntos.filter((punto, indice) => indice === 0
        || Math.abs(punto.numero - puntos[indice - 1].numero) > TOLERANCIA);

    if (unicos.length < 2) {
        return false;
    }

    const imagenes = [];

    for (let indice = 1; indice < unicos.length; indice += 1) {
        const imagen = imagenAproximadaDeTrozo(
            api,
            nombre,
            unicos[indice - 1],
            unicos[indice]
        );

        // Un trozo sin concluir dejaría el recorrido aproximado incompleto, y
        // un recorrido a medias engaña más que no darlo: la vía entera se
        // descarta (el panel dirá por qué no es calculable).
        if (imagen === null) {
            return false;
        }

        imagenes.push(imagen);
    }

    const estructura = estructurar(fusionar(imagenes));

    informe.estructura = {
        tipo: estructura.tipo,
        intervalos: estructura.intervalos,
        puntos: estructura.puntos,
        exclusiones: estructura.exclusiones
    };
    informe.conjunto = estructura.conjunto;
    informe.estado = "parcial";
    informe.aproximado = true;

    return true;
}

/** Indica si el dominio excluye una familia de puntos (`k π`). */
function tieneExclusionesEnFamilia(informeDominio) {
    const exclusiones = Array.isArray(informeDominio?.exclusiones)
        ? informeDominio.exclusiones
        : [];

    return exclusiones.some(exclusion => String(exclusion).includes("k_"));
}

/**
 * Analiza el recorrido de f_1.
 *
 * Requiere el informe del dominio (para los intervalos) y el de los extremos
 * (para los valores interiores); con el informe del periodo puede resolver
 * además las funciones periódicas, que no tienen límite en ±∞ (ver
 * `recorridoDePeriodica`, para las de dominio toda la recta, y
 * `recorridoDePeriodicaPorTrozos`, para las que tienen polos o un dominio
 * periódico restringido). Devuelve un informe con:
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
    unidadAngular = RADIANES,
    informeDominio = null,
    informeExtremos = null,
    informePeriodo = null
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

    if (modelo.tipo !== "normal" && modelo.tipo !== "trozos") {
        informe.estado = "indeterminado";
        informe.sinResolver.push("tipo de función no soportado");

        return informe;
    }

    if (!tieneCAS(api)) {
        informe.estado = "no-disponible";

        return informe;
    }

    const extremos = extremosDe(informeExtremos);

    if (modelo.tipo === "trozos") {
        return recorridoDeTrozos(api, modelo, unidadAngular, extremos, informe);
    }

    // Función constante (sin x): su imagen es un único valor.
    if (modelo.expresion?.ast
        && !simbolosDeAST(modelo.expresion.ast).includes(VARIABLE)) {
        return recorridoDeConstante(api, modelo, unidadAngular, informe);
    }

    const intervalosDominio = intervalosDeDominio(informeDominio);
    const nombre = nombreDeFuncion(id);

    // Vía periódica: con el periodo verificado, la imagen es la de una vuelta
    // (no hay límite en ±∞ que consultar). Si el dominio no es toda la recta (los
    // polos de `tan`, o condiciones periódicas como `1/sen(x)` o `sqrt(sen(x))`),
    // la vuelta se trocea con él.
    const periodo = informePeriodo?.estado === "ok" ? informePeriodo.periodo : null;

    if (periodo) {
        if (intervalosDominio !== null
            && esTodaLaRecta(intervalosDominio)
            && recorridoDePeriodica(api, nombre, periodo, informe)) {
            return informe;
        }

        if (recorridoDePeriodicaPorTrozos(api, nombre, periodo, informeDominio, informe)) {
            return informe;
        }
    }

    if (intervalosDominio === null) {
        // Dominio con infinitos puntos excluidos (`x/sin(x)`: `ℝ - {kπ}`): se
        // intenta el recorrido aproximado por trozos entre puntos excluidos.
        if (!periodo && recorridoAproximadoDeFamilia(api, nombre, informeDominio, informe)) {
            return informe;
        }

        informe.estado = "indeterminado";
        informe.sinResolver.push("dominio no expresable en intervalos");

        if (periodo) {
            informe.detalle = "periodica";
        } else if (tieneExclusionesEnFamilia(informeDominio)) {
            informe.detalle = "familia";
        }

        return informe;
    }

    const imagenes = [];
    let fallo = false;

    intervalosDominio.forEach(intervalo => {
        const imagen = imagenDeIntervalo(api, nombre, intervalo, extremos, informe);

        if (imagen === null) {
            fallo = true;
            return;
        }

        const normalizada = imagenNormalizada(imagen);

        if (normalizada !== null) {
            imagenes.push(normalizada);
        }
    });

    if (imagenes.length === 0) {
        // Oscilación esencial (`sin(1/x)` en 0): los límites laterales del
        // punto no existen; se intenta con los puntos críticos de la derivada.
        if (informe.limiteInteriorIndeterminado
            && recorridoPorExtremosDeLaDerivada(api, nombre, intervalosDominio, informe)) {
            return informe;
        }

        informe.estado = "indeterminado";

        if (informe.limiteInfinitoIndeterminado) {
            informe.detalle = "periodica";
        } else if (informe.limiteInteriorIndeterminado) {
            informe.detalle = "oscilante";
        }

        return informe;
    }

    // Con cotas simbólicas (`π/2`…) la imagen solo se da si el dominio es un
    // único intervalo: fusionar varios trozos exigiría comparar cotas exactas.
    return cerrarInforme(imagenes, fallo, informe);
}




