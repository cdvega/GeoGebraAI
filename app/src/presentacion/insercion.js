/**
 * Inserción de texto en un campo de formulario.
 *
 * Funciones puras: reciben el valor actual del campo y las posiciones del
 * cursor (o de la selección) y devuelven el nuevo valor y dónde debe quedar el
 * cursor. No tocan el DOM ni conocen la paleta.
 */

/**
 * Inserta un texto entre las posiciones indicadas (sustituye la selección).
 */
export function insertarTexto(valor, inicio, fin, texto) {
    const antes = valor.slice(0, inicio);
    const despues = valor.slice(fin);

    return {
        valor: antes + texto + despues,
        cursor: antes.length + texto.length
    };
}

/**
 * Borra la selección o, si no hay, el carácter anterior al cursor.
 */
export function borrarAnterior(valor, inicio, fin) {
    if (inicio !== fin) {
        return insertarTexto(valor, inicio, fin, "");
    }

    if (inicio === 0) {
        return { valor, cursor: 0 };
    }

    return {
        valor: valor.slice(0, inicio - 1) + valor.slice(inicio),
        cursor: inicio - 1
    };
}