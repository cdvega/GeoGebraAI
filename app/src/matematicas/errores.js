/**
 * Errores del motor matemático de Descartes.
 *
 * Todas las incidencias de interpretación se comunican mediante
 * ErrorExpresion, de modo que la interfaz pueda mostrar un mensaje
 * comprensible y señalar la posición exacta dentro de la expresión.
 */

export const TIPOS_ERROR = Object.freeze({
    LEXICO: "lexico",
    SINTACTICO: "sintactico",
    FUNCION_DESCONOCIDA: "funcion-desconocida",
    ARGUMENTOS: "argumentos",
    SIMBOLO: "simbolo",
    LIMITE: "limite",
    INTERVALO: "intervalo",
    PARAMETROS: "parametros"
});

export class ErrorExpresion extends Error {

    constructor(tipo, mensaje, posicion = null) {
        super(mensaje);

        this.name = "ErrorExpresion";
        this.tipo = tipo;

        // Índice del carácter problemático dentro del texto original.
        this.posicion = posicion;
    }
}
