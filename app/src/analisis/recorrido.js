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
import { estructurarConjunto, valorDeSolucion } from "./conjuntos.js";
import { normalizarConjunto } from "./dominio.js";
import { normalizarPuntos } from "./puntos.js";
import {
    TOLERANCIA,
    interpretarResultado,
    mismoResultado,
    normalizarTexto
} from "./limites.js";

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
 * Polos interiores de una vuelta: los valores excluidos del dominio que caen
 * dentro de `(0, T)`.
 *
 * Se preguntan por la **condición** de exclusión (`cos(x) = 0`), no por su
 * solución general, y con la ventana de un periodo: dentro de ella el CAS
 * devuelve los puntos (`{x = 1 / 2 π}`) en lugar de la familia
 * (`{x = k₁ π + 1 / 2 π}`), que no se podría situar. Las desigualdades son
 * estrictas para recoger solo los polos interiores: los del borde de la ventana
 * los resuelve por sí solo el límite lateral.
 *
 * Devuelve null si algún polo queda sin localizar.
 */
function polosDeUnaVuelta(api, condiciones, periodo, informe) {
    const polos = [];

    for (const condicion of condiciones) {
        // La forma con paréntesis en cada condición y con el símbolo π es la
        // que respeta la ventana (comprobado en el applet, README § 6.3).
        const comandos = [
            `Solve((${condicion}) ∧ (0 < x < ${periodo}), x)`,
            `Solve((${condicion}) ∧ (0 < x < (${periodo})), x)`
        ];

        let valores = null;

        for (const comando of comandos) {
            const respuesta = consultarCAS(api, comando);

            if (respuesta.estado !== "ok") {
                continue;
            }

            const conjunto = normalizarConjunto(respuesta.valor);

            if (conjunto === null) {
                continue;
            }

            const soluciones = conjunto
                .filter(solucion => /^x\s*=/.test(solucion))
                .map(valorDeSolucion)
                .filter(valor => valor !== "");

            // Una familia (k₁…) no se puede situar dentro de una vuelta.
            if (soluciones.some(valor => valor.includes("k"))) {
                continue;
            }

            valores = soluciones;
            break;
        }

        if (valores === null) {
            informe.sinResolver.push(`polos de una vuelta en (${condicion})`);

            return null;
        }

        polos.push(...valores);
    }

    return [...new Set(polos)];
}

/**
 * Ordena valores exactos delegando la comparación en el CAS: extrae el mínimo
 * con `Min({…})` y lo retira. Devuelve null si el CAS no los ordena.
 */
function ordenarValores(api, valores) {
    const restantes = [...valores];
    const ordenados = [];

    while (restantes.length > 1) {
        const minimo = consultarCAS(api, `Min({${restantes.join(", ")}})`);

        if (minimo.estado !== "ok") {
            return null;
        }

        const buscado = normalizarTexto(minimo.valor);
        const indice = restantes.findIndex(
            valor => normalizarTexto(valor) === buscado
        );

        if (indice === -1) {
            return null;
        }

        ordenados.push(restantes[indice]);
        restantes.splice(indice, 1);
    }

    ordenados.push(...restantes);

    return ordenados;
}

/**
 * Imagen de una función continua sobre un sub-intervalo de una vuelta: los
 * límites laterales en sus extremos y los extremos interiores exactos que
 * devuelve `Extremum` para ese sub-intervalo. Devuelve null si no se puede.
 */
function imagenDeSubintervalo(api, nombre, intervalo, informe) {
    const izquierda = limiteLateral(api, nombre, intervalo.inferior, "izquierda", informe);

    if (izquierda === undefined) {
        return null;
    }

    const derecha = limiteLateral(api, nombre, intervalo.superior, "derecha", informe);

    if (derecha === undefined) {
        return null;
    }

    const candidatos = [izquierda, derecha];

    const extremos = consultarCAS(
        api,
        `Extremum(${nombre}, (${intervalo.inferior.valor}), (${intervalo.superior.valor}))`
    );

    if (extremos.estado === "ok") {
        ordenadasDePuntos(extremos.valor).forEach(ordenada => {
            const numero = aNumero(ordenada);

            if (numero === null) {
                informe.sinResolver.push(`extremo en y = ${ordenada}`);
                return;
            }

            candidatos.push({ num: numero, texto: ordenada, alcanzado: true });
        });
    }

    return intervaloImagenDeCandidatos(candidatos);
}

/**
 * Recorrido de una función periódica cuyo dominio es toda la recta **menos una
 * familia de puntos** (la tangente): su imagen es la de una vuelta `[0, T]`
 * cortada por esos polos.
 *
 * Cada trozo de la vuelta se resuelve con los límites laterales en el polo, así
 * que `tan(x)` da `[0, +∞) ∪ (−∞, 0] = ℝ`, y la unión de los trozos es el
 * recorrido. Devuelve true si ha podido rellenar el informe y false si no hay
 * datos suficientes para concluir.
 */
function recorridoDePeriodicaConPolos(api, nombre, periodo, informeDominio, informe) {
    const condiciones = Array.isArray(informeDominio?.condicionesExcluidas)
        ? informeDominio.condicionesExcluidas
        : [];

    // Solo cuando el dominio no tiene inclusiones: es la recta con agujeros.
    const sinInclusiones = Array.isArray(informeDominio?.condiciones)
        && informeDominio.condiciones.length === 0;

    if (condiciones.length === 0 || !sinInclusiones) {
        return false;
    }

    const polos = polosDeUnaVuelta(api, condiciones, periodo, informe);

    if (polos === null || polos.length === 0) {
        return false;
    }

    const ordenados = ordenarValores(api, polos);

    if (ordenados === null) {
        informe.sinResolver.push(`orden de los polos de una vuelta de ${periodo}`);

        return false;
    }

    const intervalos = [];
    let inferior = { valor: "0", incluido: true };

    ordenados.forEach(polo => {
        intervalos.push({
            inferior,
            superior: { valor: polo, incluido: false }
        });

        inferior = { valor: polo, incluido: false };
    });

    intervalos.push({
        inferior,
        superior: { valor: periodo, incluido: true }
    });

    const imagenes = [];
    let fallo = false;

    intervalos.forEach(intervalo => {
        const imagen = imagenDeSubintervalo(api, nombre, intervalo, informe);

        if (imagen === null) {
            fallo = true;
            return;
        }

        imagenes.push(imagen);
    });

    if (imagenes.length === 0) {
        return false;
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

    return true;
}

/**
 * Analiza el recorrido de f_1.
 *
 * Requiere el informe del dominio (para los intervalos) y el de los extremos
 * (para los valores interiores); con el informe del periodo puede resolver
 * además las funciones periódicas, que no tienen límite en ±∞ (ver
 * `recorridoDePeriodica`, para las acotadas, y `recorridoDePeriodicaConPolos`,
 * para las que tienen asíntotas dentro de la vuelta). Devuelve un informe con:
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
    const nombre = nombreDeFuncion(id);

    // Vía periódica: con el periodo verificado, la imagen es la de una vuelta
    // (no hay límite en ±∞ que consultar). Si el dominio es la recta menos una
    // familia de puntos (`tan`), la vuelta se corta por sus polos.
    const periodo = informePeriodo?.estado === "ok" ? informePeriodo.periodo : null;

    if (periodo) {
        if (intervalosDominio !== null
            && esTodaLaRecta(intervalosDominio)
            && recorridoDePeriodica(api, nombre, periodo, informe)) {
            return informe;
        }

        if (intervalosDominio === null
            && recorridoDePeriodicaConPolos(api, nombre, periodo, informeDominio, informe)) {
            return informe;
        }
    }

    if (intervalosDominio === null) {
        informe.estado = "indeterminado";
        informe.sinResolver.push("dominio no expresable en intervalos");

        if (periodo) {
            informe.detalle = "periodica";
        }

        return informe;
    }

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




