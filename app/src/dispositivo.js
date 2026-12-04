/**
 * Detección del dispositivo a partir de los datos del navegador.
 *
 * Es JavaScript puro: no lee `navigator` ni `matchMedia`, de modo que puede
 * probarse en Node. `app.js` le pasa los valores reales.
 *
 * Se distinguen dos conceptos que no deben confundirse:
 *
 *   · `esIOS`: iPhone, iPad y iPadOS. Los campos son `readonly` y se escribe
 *     con la paleta, porque Safari no respeta `inputmode="none"`.
 *   · `esMac`: Mac de escritorio sin pantalla táctil. El teclado físico basta y
 *     la paleta matemática no se muestra.
 *
 * `(pointer: coarse)` no sirve para esta decisión: describe el puntero
 * primario, así que un iPad con teclado o trackpad puede declararlo `fine`.
 * iPadOS 13+, además, se presenta como «Macintosh» en el UA; lo que lo delata
 * es que conserva puntos táctiles.
 */

const UA_APPLE_MOVIL = /iPad|iPhone|iPod/;
const UA_MACINTOSH = /Macintosh/;

/**
 * Normaliza los puntos táctiles: `navigator.maxTouchPoints` es un número, pero
 * un valor ausente o no numérico se trata como un dispositivo sin tacto.
 */
function puntosTactiles(maxTouchPoints) {
    const numero = Number(maxTouchPoints);

    return Number.isFinite(numero) && numero > 0 ? numero : 0;
}

function esPlataformaMac(userAgent, platform) {
    return platform === "MacIntel" || UA_MACINTOSH.test(userAgent);
}

export function detectarDispositivo({
    userAgent = "",
    platform = "",
    maxTouchPoints = 0
} = {}) {
    const ua = String(userAgent);
    const plataforma = String(platform);
    const puntos = puntosTactiles(maxTouchPoints);
    const plataformaMac = esPlataformaMac(ua, plataforma);

    // iPadOS 13+ se identifica como Macintosh, pero su pantalla sigue siendo
    // táctil. Un Mac real nunca pasa de 0.
    const esIOS = UA_APPLE_MOVIL.test(ua)
        || (plataformaMac && puntos > 1);

    const esMac = plataformaMac && !esIOS && puntos === 0;

    return { esIOS, esMac };
}
