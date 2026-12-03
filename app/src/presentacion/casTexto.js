/**
 * Traducción del texto que devuelve el CAS a un AST de presentación.
 *
 * El CAS escribe las soluciones generales con parámetros enteros internos
 * (k_{1}, k_{2}...) y con divisiones sin paréntesis. Este módulo interpreta
 * ese texto para poder formatearlo; no evalúa, no simplifica y no resuelve:
 * solo reconoce la forma de lo que ya está calculado.
 *
 * Si encuentra algo que no entiende, devuelve null y quien lo use muestra el
 * texto original, sin inventar notación.
 */

const OPERADORES = new Set(["+", "-", "*", "/", "^"]);

// Funciones que el CAS puede escribir y que latex.js sabe dibujar.
const FUNCIONES_CAS = new Set([
    "sqrt", "abs", "exp", "ln", "log",
    "sin", "cos", "tan", "asin", "acos", "atan"
]);

function esDigito(caracter) {
    return caracter !== undefined && caracter >= "0" && caracter <= "9";
}

function esLetra(caracter) {
    return caracter !== undefined && /[A-Za-zπ]/.test(caracter);
}

/**
 * Lee el subíndice de un símbolo: "_{1}" o "_1" → "_1".
 * Si no hay subíndice numérico, devuelve el nombre sin tocarlo.
 */
function leerSubindice(texto, indice) {
    let siguiente = indice + 1;

    if (texto[siguiente] === "{") {
        const cierre = texto.indexOf("}", siguiente);

        if (cierre === -1) {
            return { texto: "", indice };
        }

        const interior = texto.slice(siguiente + 1, cierre);

        if (!/^\d+$/.test(interior)) {
            return { texto: "", indice };
        }

        return { texto: `_${interior}`, indice: cierre + 1 };
    }

    const inicio = siguiente;

    while (esDigito(texto[siguiente])) {
        siguiente += 1;
    }

    if (siguiente === inicio) {
        return { texto: "", indice };
    }

    return { texto: `_${texto.slice(inicio, siguiente)}`, indice: siguiente };
}

/**
 * Convierte el texto en tokens. Devuelve null si aparece algo desconocido.
 */
function tokenizar(texto) {
    const tokens = [];
    let indice = 0;

    while (indice < texto.length) {
        const caracter = texto[indice];

        if (/\s/.test(caracter)) {
            indice += 1;
            continue;
        }

        if (esDigito(caracter)
            || (caracter === "." && esDigito(texto[indice + 1]))) {
            const inicio = indice;

            indice += 1;

            while (indice < texto.length
                && (esDigito(texto[indice]) || texto[indice] === ".")) {
                indice += 1;
            }

            tokens.push({ tipo: "numero", valor: texto.slice(inicio, indice) });
            continue;
        }

        if (esLetra(caracter)) {
            const inicio = indice;

            indice += 1;

            while (indice < texto.length && esLetra(texto[indice])) {
                indice += 1;
            }

            let nombre = texto.slice(inicio, indice);

            if (texto[indice] === "_") {
                const subindice = leerSubindice(texto, indice);

                nombre += subindice.texto;
                indice = subindice.indice;
            }

            tokens.push({ tipo: "simbolo", valor: nombre });
            continue;
        }

        if (caracter === "(" || caracter === ")") {
            tokens.push({
                tipo: caracter === "(" ? "izquierdo" : "derecho",
                valor: caracter
            });

            indice += 1;
            continue;
        }

        if (caracter === ",") {
            tokens.push({ tipo: "coma", valor: "," });

            indice += 1;
            continue;
        }

        if (caracter === "√") {
            tokens.push({ tipo: "raiz", valor: caracter });

            indice += 1;
            continue;
        }

        if (OPERADORES.has(caracter)) {
            tokens.push({ tipo: "operador", valor: caracter });

            indice += 1;
            continue;
        }

        return null;
    }

    return tokens;
}

function actual(estado) {
    return estado.tokens[estado.indice];
}

function operacion(operador, primero, segundo) {
    return { tipo: "operacion", operador, operandos: [primero, segundo] };
}

function analizarSuma(estado) {
    let izquierdo = analizarProducto(estado);

    for (;;) {
        const token = actual(estado);

        if (token && token.tipo === "operador"
            && (token.valor === "+" || token.valor === "-")) {
            estado.indice += 1;
            izquierdo = operacion(token.valor, izquierdo, analizarProducto(estado));
            continue;
        }

        return izquierdo;
    }
}

function analizarProducto(estado) {
    let izquierdo = analizarUnario(estado);

    for (;;) {
        const token = actual(estado);

        if (token && token.tipo === "operador"
            && (token.valor === "*" || token.valor === "/")) {
            estado.indice += 1;
            izquierdo = operacion(token.valor, izquierdo, analizarUnario(estado));
            continue;
        }

        // Yuxtaposición: k_{1} π, 2 π, 2√3, 3 (x + 1).
        if (iniciaOperando(token)) {
            izquierdo = operacion("*", izquierdo, analizarUnario(estado));
            continue;
        }

        return izquierdo;
    }
}

function analizarUnario(estado) {
    const token = actual(estado);

    if (token && token.tipo === "operador"
        && (token.valor === "+" || token.valor === "-")) {
        estado.indice += 1;

        return {
            tipo: "operacion",
            operador: token.valor,
            operandos: [analizarUnario(estado)]
        };
    }

    return analizarPotencia(estado);
}

function analizarPotencia(estado) {
    const base = analizarPrimario(estado);
    const token = actual(estado);

    if (token && token.tipo === "operador" && token.valor === "^") {
        estado.indice += 1;

        return operacion("^", base, analizarUnario(estado));
    }

    return base;
}

function iniciaOperando(token) {
    return Boolean(token) && (
        token.tipo === "numero"
        || token.tipo === "simbolo"
        || token.tipo === "izquierdo"
        || token.tipo === "raiz"
    );
}

/**
 * Lee los argumentos de una función: sqrt(3), log(2, x).
 */
function analizarLlamada(estado, nombre) {
    estado.indice += 1; // consume «(»

    const argumentos = [];

    if (actual(estado)?.tipo !== "derecho") {
        for (;;) {
            argumentos.push(analizarSuma(estado));

            if (actual(estado)?.tipo !== "coma") {
                break;
            }

            estado.indice += 1;
        }
    }

    if (actual(estado)?.tipo !== "derecho") {
        throw new Error("Falta un paréntesis de cierre.");
    }

    estado.indice += 1;

    return { tipo: "funcion", nombre, argumentos };
}

function analizarPrimario(estado) {
    const token = actual(estado);

    if (!token) {
        throw new Error("La expresión del CAS está incompleta.");
    }

    if (token.tipo === "numero") {
        estado.indice += 1;

        return { tipo: "numero", texto: token.valor };
    }

    if (token.tipo === "raiz") {
        estado.indice += 1;

        return {
            tipo: "funcion",
            nombre: "sqrt",
            argumentos: [analizarPrimario(estado)]
        };
    }

    if (token.tipo === "simbolo") {
        estado.indice += 1;

        if (FUNCIONES_CAS.has(token.valor)) {
            if (actual(estado)?.tipo === "izquierdo") {
                return analizarLlamada(estado, token.valor);
            }

            // «sqrt3» o «sqrt π»: la función actúa sobre el operando siguiente.
            if (iniciaOperando(actual(estado))) {
                return {
                    tipo: "funcion",
                    nombre: token.valor,
                    argumentos: [analizarPrimario(estado)]
                };
            }
        }

        return { tipo: "simbolo", nombre: token.valor };
    }

    if (token.tipo === "izquierdo") {
        estado.indice += 1;

        const contenido = analizarSuma(estado);

        if (!actual(estado) || actual(estado).tipo !== "derecho") {
            throw new Error("Falta un paréntesis de cierre.");
        }

        estado.indice += 1;

        return contenido;
    }

    throw new Error(`No se esperaba «${token.valor}».`);
}

/**
 * Interpreta el texto de una expresión del CAS.
 * Devuelve un AST de presentación o null si no se entiende.
 */
export function interpretarTextoCAS(texto) {
    if (typeof texto !== "string" || texto.trim() === "") {
        return null;
    }

    const tokens = tokenizar(texto.trim());

    if (tokens === null || tokens.length === 0) {
        return null;
    }

    try {
        const estado = { tokens, indice: 0 };
        const ast = analizarSuma(estado);

        return estado.indice === tokens.length ? ast : null;
    } catch (error) {
        return null;
    }
}

/**
 * Nombres de los parámetros enteros del AST ("k", "k_1", "k_2"…), en orden.
 */
export function parametrosDeAST(ast) {
    const parametros = new Set();

    recolectarParametros(ast, parametros);

    return [...parametros].sort();
}

function recolectarParametros(nodo, parametros) {
    if (nodo.tipo === "simbolo") {
        if (/^k(_\d+)?$/.test(nodo.nombre)) {
            parametros.add(nodo.nombre);
        }

        return;
    }

    if (nodo.tipo === "operacion") {
        nodo.operandos.forEach(operando => {
            recolectarParametros(operando, parametros);
        });
    }

    if (nodo.tipo === "funcion") {
        nodo.argumentos.forEach(argumento => {
            recolectarParametros(argumento, parametros);
        });
    }
}

/**
 * Devuelve una copia del AST con los símbolos indicados renombrados.
 */
export function renombrarSimbolos(ast, cambios) {
    if (ast.tipo === "simbolo") {
        return Object.hasOwn(cambios, ast.nombre)
            ? { ...ast, nombre: cambios[ast.nombre] }
            : ast;
    }

    if (ast.tipo === "operacion") {
        return {
            ...ast,
            operandos: ast.operandos.map(operando =>
                renombrarSimbolos(operando, cambios)
            )
        };
    }

    if (ast.tipo === "funcion") {
        return {
            ...ast,
            argumentos: ast.argumentos.map(argumento =>
                renombrarSimbolos(argumento, cambios)
            )
        };
    }

    return ast;
}
