/**
 * Estilos del selector de función del panel (`f₁`, `f₂`…).
 *
 * Cada botón lleva una pista del color de su curva (borde inferior) y, cuando
 * es la función analizada, se rellena con ese color. El color del texto se
 * elige por contraste (luminancia relativa WCAG) para que se lea bien sobre
 * cualquier color de la paleta (el naranja pide texto oscuro).
 */

/** Color `{ rojo, verde, azul }` → `"rgb(r, g, b)"` para CSS. */
export function colorCSS(color) {
    return `rgb(${color.rojo}, ${color.verde}, ${color.azul})`;
}

/** Canal sRGB (0–255) → lineal (0–1), como en la luminancia relativa WCAG. */
function canalLineal(canal) {
    const proporcion = canal / 255;

    return proporcion <= 0.03928
        ? proporcion / 12.92
        : ((proporcion + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa del color (0 = negro, 1 = blanco). */
export function luminancia(color) {
    return 0.2126 * canalLineal(color.rojo)
        + 0.7152 * canalLineal(color.verde)
        + 0.0722 * canalLineal(color.azul);
}

/** Relación de contraste WCAG entre dos luminancias (1–21). */
export function contraste(luminanciaA, luminanciaB) {
    const clara = Math.max(luminanciaA, luminanciaB);
    const oscura = Math.min(luminanciaA, luminanciaB);

    return (clara + 0.05) / (oscura + 0.05);
}

const TEXTO_CLARO = "#ffffff";
const TEXTO_OSCURO = "#1f2933";

const LUMINANCIA_CLARA = luminancia({ rojo: 255, verde: 255, azul: 255 });
const LUMINANCIA_OSCURA = luminancia({ rojo: 31, verde: 41, azul: 51 });

/**
 * Color del texto con más contraste sobre el fondo indicado: blanco o el gris
 * oscuro del panel.
 */
export function colorDeTexto(color) {
    const fondo = luminancia(color);
    const contrasteClaro = contraste(fondo, LUMINANCIA_CLARA);
    const contrasteOscuro = contraste(fondo, LUMINANCIA_OSCURA);

    return contrasteClaro >= contrasteOscuro ? TEXTO_CLARO : TEXTO_OSCURO;
}

/** Estilos inline del botón de la función analizada. */
export function estilosDeBotonSeleccionado(color) {
    return {
        fondo: colorCSS(color),
        texto: colorDeTexto(color)
    };
}
