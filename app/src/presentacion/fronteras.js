/**
 * Presentación de las fronteras de una función a trozos.
 *
 * Solo formatea el informe de `analisis/fronteras.js`: no calcula límites ni
 * decide propiedades. Las fronteras continuas se omiten para no llenar el
 * panel con información que no es una discontinuidad.
 */

function formatearLimite(texto) {
    if (texto === null || texto === undefined) {
        return "sin datos";
    }

    const limpio = String(texto);

    if (limpio === "?") {
        return "indeterminado";
    }

    return limpio.replace(/^-/, "−");
}

function textoValor(frontera) {
    if (frontera.valor === null || frontera.valor === undefined
        || frontera.valor === "?") {
        return "f(x) no existe";
    }

    return `f(x) = ${formatearLimite(frontera.valor)}`;
}

/**
 * Convierte el informe en líneas para el panel.
 */
export function lineasDeFronteras(informe) {
    const lineas = [];
    const fronteras = Array.isArray(informe?.fronteras)
        ? informe.fronteras
        : [];

    fronteras.forEach(frontera => {
        const x = formatearLimite(frontera.texto ?? frontera.x);
        const abajo = formatearLimite(frontera.abajo);
        const arriba = formatearLimite(frontera.arriba);

        switch (frontera.clasificacion) {
            case "salto":
                lineas.push(
                    `Frontera x = ${x}: lim⁻ = ${abajo}, lim⁺ = ${arriba} → salto finito.`
                );
                break;

            case "evitable":
                lineas.push(
                    `Frontera x = ${x}: lim⁻ = lim⁺ = ${abajo}; ${textoValor(frontera)} → discontinuidad evitable.`
                );
                break;

            case "infinita":
                lineas.push(
                    `Frontera x = ${x}: lim⁻ = ${abajo}, lim⁺ = ${arriba} → asíntota vertical.`
                );
                break;

            case "indeterminada":
                lineas.push(
                    `Frontera x = ${x}: límites laterales indeterminados.`
                );
                break;

            default:
                break;
        }
    });

    if (Array.isArray(informe?.advertencias) && informe.advertencias.length > 0) {
        lineas.push("Fronteras: algunos límites no se han podido calcular.");
    }

    return lineas;
}
