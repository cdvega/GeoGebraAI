/**
 * Extracción de restricciones de dominio a partir de la estructura del AST.
 *
 * Este módulo NO resuelve las restricciones: solo las registra fielmente,
 * conservando la subexpresión original y su posición. La resolución
 * (x - 1 != 0  →  x != 1) se delegará en el CAS de GeoGebra en la etapa
 * de análisis.
 *
 * Gracias a ello, (x^2 - 1)/(x - 1) conserva la discontinuidad evitable en
 * x = 1 aunque la expresión se pueda simplificar algebraicamente a x + 1.
 *
 * Reglas registradas:
 *   · división            → el denominador no puede ser cero
 *   · sqrt(...)           → el radicando debe ser no negativo
 *   · ln(...) / log(...)  → el argumento (y la base) deben ser positivos
 *   · asin / acos         → el argumento debe estar entre -1 y 1
 *   · tan(...)            → el coseno del ángulo no puede ser cero
 *   · base ^ exponente    → base no negativa (o positiva) si el exponente
 *                           constante no es entero
 *
 * Las restricciones constantes que se cumplen siempre (por ejemplo el 2 de
 * x/2) se descartan por ser vacías. Las que no se cumplen nunca (1/0,
 * sqrt(-1), tan(pi/2)) se conservan marcadas con imposible = true.
 */

import { FUNCIONES, TOLERANCIA_COSENO } from "./catalogo.js";
import { esConstanteAST, textoDeAST } from "./ast.js";
import { aproximarRacional } from "./numeros.js";
import { evaluarAST } from "./evaluador.js";

function cumpleCondicion(condicion, valor) {
    if (valor === undefined || Number.isNaN(valor)) {
        return false;
    }

    switch (condicion) {
        case "distinto-de-cero":
            return valor !== 0;
        case "distinto-de-uno":
            return valor !== 1;
        case "mayor-que-cero":
            return valor > 0;
        case "mayor-o-igual-que-cero":
            return valor >= 0;
        case "en-menos-uno-uno":
            return valor >= -1 && valor <= 1;
        case "coseno-distinto-de-cero":
            return Number.isFinite(valor)
                && Math.abs(Math.cos(valor)) >= TOLERANCIA_COSENO;
        default:
            return true;
    }
}

function registrar(restricciones, datos) {
    const subexpresion = datos.subexpresion;

    if (!subexpresion) {
        return;
    }

    const restriccion = {
        tipo: datos.tipo,
        condicion: datos.condicion,
        subexpresion,
        texto: textoDeAST(subexpresion),
        posicion: subexpresion.posicion ?? null,
        mensaje: datos.mensaje,
        imposible: false
    };

    if (esConstanteAST(subexpresion)) {
        const valor = evaluarAST(subexpresion, {});

        if (cumpleCondicion(datos.condicion, valor)) {
            // Restricción vacía: se cumple siempre y no aporta información.
            return;
        }

        restriccion.imposible = true;
    }

    restricciones.push(restriccion);
}

/**
 * Restricción que impone una potencia con exponente constante no entero.
 * Devuelve null si la potencia está definida en toda la recta real.
 */
function reglaDePotencia(exponente) {
    if (!esConstanteAST(exponente)) {
        return null;
    }

    const valor = evaluarAST(exponente, {});

    if (valor === undefined || !Number.isFinite(valor) || Number.isInteger(valor)) {
        return null;
    }

    const racional = aproximarRacional(valor);

    // Exponente con denominador impar: la raíz es real también para bases
    // negativas, así que no hay restricción estructural.
    if (racional !== null && racional.denominador % 2 !== 0) {
        return null;
    }

    if (valor < 0) {
        return {
            tipo: "potencia",
            condicion: "mayor-que-cero",
            mensaje: "La potencia con exponente negativo no entero exige una base positiva."
        };
    }

    return {
        tipo: "potencia",
        condicion: "mayor-o-igual-que-cero",
        mensaje: "La potencia con exponente no entero exige una base no negativa."
    };
}

/**
 * Restricción del radicando de raiz(n, x):
 *
 *   · índice entero impar → raíz real en todo ℝ, sin restricción;
 *   · índice par o no entero → radicando no negativo;
 *   · índice constante 0 → la regla del índice ya lo marca como imposible;
 *   · índice no constante → no se puede decidir estructuralmente.
 */
function reglaDeRaiz(nodo) {
    const indice = nodo.argumentos[0];

    if (!esConstanteAST(indice)) {
        return null;
    }

    const valor = evaluarAST(indice, {});

    if (valor === undefined || !Number.isFinite(valor) || valor === 0) {
        return null;
    }

    if (Number.isInteger(valor) && Math.abs(valor) % 2 === 1) {
        return null;
    }

    return {
        tipo: "radicando",
        condicion: "mayor-o-igual-que-cero",
        mensaje: "La raíz de índice par o no entero exige un radicando no negativo."
    };
}

function recolectar(nodo, restricciones) {
    if (nodo.tipo === "operacion") {
        if (nodo.operandos.length === 2 && nodo.operador === "/") {
            registrar(restricciones, {
                tipo: "denominador",
                condicion: "distinto-de-cero",
                subexpresion: nodo.operandos[1],
                mensaje: "El denominador no puede ser cero."
            });
        }

        if (nodo.operandos.length === 2 && nodo.operador === "^") {
            const regla = reglaDePotencia(nodo.operandos[1]);

            if (regla !== null) {
                registrar(restricciones, { ...regla, subexpresion: nodo.operandos[0] });
            }
        }

        nodo.operandos.forEach(hijo => recolectar(hijo, restricciones));
        return;
    }

    if (nodo.tipo === "funcion") {
        if (nodo.nombre === "raiz") {
            const regla = reglaDeRaiz(nodo);

            if (regla !== null) {
                registrar(restricciones, {
                    ...regla,
                    subexpresion: nodo.argumentos[1]
                });
            }
        }

        const definicion = FUNCIONES[nodo.nombre];

        (definicion ? definicion.reglas : []).forEach(regla => {
            if (regla.aridad !== undefined && regla.aridad !== nodo.argumentos.length) {
                return;
            }

            const indice = regla.argumento === "ultimo"
                ? nodo.argumentos.length - 1
                : regla.argumento;

            registrar(restricciones, {
                tipo: regla.tipo,
                condicion: regla.condicion,
                mensaje: regla.mensaje,
                subexpresion: nodo.argumentos[indice]
            });
        });

        nodo.argumentos.forEach(hijo => recolectar(hijo, restricciones));
    }
}

/**
 * Devuelve la lista de restricciones de dominio deducibles de la expresión.
 */
export function extraerRestricciones(ast) {
    const restricciones = [];

    recolectar(ast, restricciones);

    return restricciones;
}
