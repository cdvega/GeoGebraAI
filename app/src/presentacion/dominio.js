/**
 * Presentación del dominio resuelto en el panel.
 *
 * Solo formatea el informe de `analisis/dominio.js`: no resuelve nada. El CAS
 * ya ha calculado el dominio; aquí se decide cómo escribirlo según su estado:
 *
 *   · sin-restricciones → ℝ
 *   · vacio             → ∅
 *   · resuelto/parcial  → conjunto en notación de intervalos (KaTeX)
 *   · indeterminado     → las condiciones que no se pudieron resolver
 *   · no-disponible     → aviso de CAS no disponible
 *   · error             → aviso de error
 *
 * Devuelve líneas que son texto o descriptores { latex, texto }. El
 * renderizador de KaTeX vive en `app.js`; este módulo no depende del DOM.
 */

import { estructurarConjunto, formatearConjunto } from "../analisis/conjuntos.js";
import { latexDeConjunto, latexDeValorCAS } from "./latexConjunto.js";
import { conSangria, familiasEnCotas } from "./lineas.js";

function lineaConjunto(latex, texto, estructura = null) {
    const linea = {
        latex: `\\text{Dominio: } ${latex}`,
        texto: `Dominio: ${texto}`
    };

    // El dominio resuelto se puede resaltar sobre el eje X: también con
    // exclusiones en familia (`ℝ - {kπ}`), que se dibujan sustituyendo los `k`
    // de la ventana visible (`geogebra/intervalos.js`).
    return estructura !== null && !familiasEnCotas(estructura)
        ? { ...linea, dominio: estructura }
        : linea;
}

function lineasSinResolver(sinResolver) {
    return sinResolver.length > 0
        ? [`Sin resolver: ${sinResolver.join("; ")}`]
        : [];
}

/**
 * Dominio de una función periódica cuyas inecuaciones trigonométricas el CAS
 * resuelve dentro de un solo periodo: se presenta como la vuelta analizada
 * (cabecera `Dominio en [0, 2π]:` y, indentado debajo, el conjunto de esa
 * vuelta), igual que la monotonía y la curvatura, con el aviso de que el
 * dominio se repite. La ventana de la vuelta va **cerrada** (`0 ≤ x ≤ T` es la
 * que se interseca con el CAS) porque el 0 puede pertenecer al dominio
 * (`sqrt(sen(x))` está definida en 0). No lleva `dominio`: al repetirse no se
 * resalta sobre el eje X.
 */
function lineasDeVuelta(vuelta) {
    const periodo = vuelta.periodo;
    const condiciones = Array.isArray(vuelta.condiciones) ? vuelta.condiciones : [];
    const texto = formatearConjunto(condiciones);

    const dentro = vuelta.estructura !== null && texto !== null
        ? {
            latex: latexDeConjunto(vuelta.estructura),
            texto
        }
        : condiciones.join("  o  ");

    return [
        {
            latex: `\\text{Dominio en } \\left[0, ${latexDeValorCAS(periodo)}\\right]\\text{:}`,
            texto: `Dominio en [0, ${periodo}]:`
        },
        conSangria(dentro),
        `El dominio se repite en cada vuelta de periodo ${periodo}.`
    ];
}

/**
 * Convierte el informe del dominio en líneas para el panel.
 */
export function lineasDeDominio(informe) {
    if (!informe) {
        return ["Dominio: sin datos."];
    }

    switch (informe.estado) {
        case "sin-restricciones":
            return [lineaConjunto("\\mathbb{R}", "ℝ", { tipo: "recta", exclusiones: [] })];

        case "vacio":
            return [
                lineaConjunto("\\emptyset", "∅"),
                "La función no está definida en ningún punto."
            ];

        case "no-disponible":
            return ["Dominio: sin datos (el CAS no está disponible)."];

        case "indeterminado":
            return [
                "Dominio: indeterminado.",
                ...lineasSinResolver(informe.sinResolver ?? [])
            ];

        case "error":
            return ["Dominio: error al consultar el CAS."];

        default:
            break;
    }

    // Dominio periódico: las condiciones del CAS son las de una vuelta.
    if (informe.vuelta) {
        return lineasDeVuelta(informe.vuelta);
    }

    const condiciones = Array.isArray(informe.condiciones) ? informe.condiciones : [];
    const exclusiones = Array.isArray(informe.exclusiones) ? informe.exclusiones : [];
    const sinResolver = Array.isArray(informe.sinResolver) ? informe.sinResolver : [];
    const lineas = [];
    const estructura = estructurarConjunto(condiciones, exclusiones);

    if (estructura !== null) {
        lineas.push(lineaConjunto(
            latexDeConjunto(estructura),
            informe.conjunto ?? "indeterminado",
            estructura
        ));
    } else if (condiciones.length > 0) {
        // Sin notación de intervalos se muestran las condiciones del CAS.
        lineas.push(`Dominio: ${condiciones.join("  o  ")}`);

        if (exclusiones.length > 0) {
            lineas.push(`Valores excluidos: ${exclusiones.join(", ")}`);
        }
    } else {
        lineas.push("Dominio: indeterminado.");
    }

    lineas.push(...lineasSinResolver(sinResolver));

    return lineas;
}
