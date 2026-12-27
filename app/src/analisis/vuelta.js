/**
 * Piezas de una vuelta `(0, T)` de una función periódica en las que la función
 * está definida.
 *
 * Lo comparten el recorrido (`recorrido.js`, que trocea la vuelta para unir la
 * imagen de los trozos), los agujeros en familia (`agujeros.js`) y el dominio
 * de las inecuaciones trigonométricas (`dominio.js`, que el CAS resuelve dentro
 * de un solo periodo y hay que presentar como vuelta).
 *
 * Todo se pregunta al CAS: aquí no se resuelve ninguna condición ni se comparan
 * cotas en JavaScript.
 */

import { consultarCAS } from "../geogebra/cas.js";
import {
    condicionDeIntervalo,
    interpretarCondicion,
    normalizarCondicion,
    normalizarConjunto,
    valorDeSolucion
} from "./conjuntos.js";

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
export function polosDeUnaVuelta(api, condiciones, periodo, informe) {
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
 * Indica si dos valores escritos por el CAS son el mismo número:
 * `Simplify((a) - (b))` = 0. Reconoce la misma cota escrita de dos formas
 * (`π / 2` y `1 / 2 π`).
 */
export function mismoValorCAS(api, a, b) {
    const respuesta = consultarCAS(api, `Simplify((${a}) - (${b}))`);

    return respuesta.estado === "ok" && respuesta.valor.trim() === "0";
}

/**
 * Escribe la cota como el polo cuando ambos son el mismo número: los límites
 * laterales reutilizan así la forma ya comprobada en el applet
 * (`LimitBelow(f_1, 1 / 2 π)`).
 */
function canonizarCota(api, cota, polos) {
    if (cota === null || polos.includes(cota.valor)) {
        return cota;
    }

    const polo = polos.find(candidato => mismoValorCAS(api, candidato, cota.valor));

    return polo === undefined ? cota : { valor: polo, incluido: cota.incluido };
}

/**
 * Parte una pieza de la vuelta en los polos que caen dentro de ella.
 *
 * El CAS no sirve para restar el polo con `≠` dentro de `Solve`: con
 * `Solve((0 ≤ x ≤ π) ∧ (x ≠ 1 / 2 π), x)` devuelve solo `{π / 2 < x ≤ π}` y
 * pierde `0 ≤ x < π / 2` (comprobado en el applet, README § 6.3). Por eso la
 * pieza se corta por su texto (`condicionDeIntervalo`), preguntando antes al
 * CAS si el polo está dentro (`Solve((pieza) ∧ (x = polo), x)`, que sí responde
 * bien) y sin cortar cuando el polo coincide con una cota (`Simplify` = 0),
 * que dejaría un trozo vacío.
 *
 * Devuelve null si alguna consulta falla.
 */
function partirEnPolos(api, pieza, polos, informe) {
    const intervalo = interpretarCondicion(pieza);

    if (polos.length === 0 || intervalo === null || intervalo.punto) {
        return [pieza];
    }

    let intervalos = [intervalo];

    for (const polo of polos) {
        const siguientes = [];

        for (const actual of intervalos) {
            const condicion = condicionDeIntervalo(actual.inferior, actual.superior);
            const respuesta = consultarCAS(
                api,
                `Solve((${condicion}) ∧ (x = ${polo}), x)`
            );
            const conjunto = respuesta.estado === "ok"
                ? normalizarConjunto(respuesta.valor)
                : null;

            if (conjunto === null) {
                informe.sinResolver.push(`polo ${polo} dentro de ${condicion}`);

                return null;
            }

            if (conjunto.length === 0) {
                siguientes.push(actual);
                continue;
            }

            const enCota = (actual.inferior !== null
                    && mismoValorCAS(api, polo, actual.inferior.valor))
                || (actual.superior !== null
                    && mismoValorCAS(api, polo, actual.superior.valor));

            if (enCota) {
                siguientes.push(actual);
                continue;
            }

            siguientes.push(
                { ...actual, superior: { valor: polo, incluido: false } },
                { ...actual, inferior: { valor: polo, incluido: false } }
            );
        }

        intervalos = siguientes;
    }

    return intervalos.map(intervalo => condicionDeIntervalo(
        canonizarCota(api, intervalo.inferior, polos),
        canonizarCota(api, intervalo.superior, polos)
    ));
}

/**
 * Condiciones de los trozos de la vuelta `[0, T]` donde la función está
 * definida.
 *
 *   · Los polos interiores salen de las condiciones de exclusión (`cos(x) = 0`),
 *     con la ventana `(0, T)`: los del borde los resuelve el límite lateral.
 *   · Cada condición del dominio se interseca con la vuelta **cerrada** y la
 *     pieza resultante se parte en los polos que caen dentro (`partirEnPolos`).
 *   · Sin condiciones (`tan`), la vuelta entera menos los polos.
 *
 * Todo se pregunta al CAS: no se comparan cotas en JavaScript. Devuelve null si
 * alguna consulta falla.
 */
export function condicionesDeLaVuelta(api, informeDominio, vuelta, informe) {
    const condiciones = Array.isArray(informeDominio?.condiciones)
        ? informeDominio.condiciones
        : [];

    const excluidas = Array.isArray(informeDominio?.condicionesExcluidas)
        ? informeDominio.condicionesExcluidas
        : [];

    const polos = excluidas.length > 0
        ? polosDeUnaVuelta(api, excluidas, vuelta, informe)
        : [];

    if (polos === null) {
        return null;
    }

    const ventana = `0 ≤ x ≤ ${vuelta}`;
    const bases = condiciones.length > 0 ? condiciones : [null];
    const trozos = [];

    for (const base of bases) {
        let piezas;

        if (base === null) {
            piezas = [ventana];
        } else {
            const baseNormalizada = normalizarCondicion(base);
            const respVentana = consultarCAS(
                api,
                `Solve((${baseNormalizada}) ∧ (${ventana}), x)`
            );
            const conjVentana = respVentana.estado === "ok"
                ? normalizarConjunto(respVentana.valor)
                : null;

            if (conjVentana === null) {
                informe.sinResolver.push(`trozos de la vuelta en (${baseNormalizada}) ∧ (${ventana})`);
                return null;
            }

            piezas = conjVentana;
        }

        for (const pieza of piezas) {
            const partes = partirEnPolos(api, pieza, polos, informe);

            if (partes === null) {
                return null;
            }

            trozos.push(...partes);
        }
    }

    return [...new Set(trozos)];
}
