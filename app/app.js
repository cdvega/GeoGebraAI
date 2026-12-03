import {
    crearModelos,
    representarFunciones
} from "./src/main.js";
import { activarCAS } from "./src/geogebra/cas.js";
import { analizarDominio } from "./src/analisis/dominio.js";
import { estructurarConjunto } from "./src/analisis/conjuntos.js";
import { textoLeyenda } from "./src/geogebra/latex.js";
import { latexDeConjunto } from "./src/presentacion/latexConjunto.js";
import { borrarAnterior, insertarTexto } from "./src/presentacion/insercion.js";

const configView = document.getElementById("config-view");
const graphView = document.getElementById("graph-view");
const functionsContainer = document.getElementById("functions-container");
const countSelector = document.getElementById("function-count");
const panelAnalisis = document.getElementById("analysis-panel");
const botonAnalisis = document.getElementById("toggle-analysis");

let functions = [createFunction(1)];
let appletCreated = false;
let apiGeoGebra = null;
let modelosActuales = [];

// --------------------------------------------------
// MODELO DE DATOS
// --------------------------------------------------

function createFunction(id) {
    return {
        id,
        type: "normal",
        expression: "",
        pieces: [createPiece()],
        analysis: {
            asymptotes: true,
            discontinuities: true,
            intercepts: true,
            domain: true,
            range: true,
            monotonicity: true,
            extrema: true
        }
    };
}

function createPiece() {
    return {
        expression: "",
        lower: "",
        upper: "",
        lowerClosed: true,
        upperClosed: true
    };
}

// --------------------------------------------------
// REPRESENTACIÓN DE LA INTERFAZ
// --------------------------------------------------

function renderFunctions() {
    functionsContainer.innerHTML = "";

    functions.forEach(func => {
        const card = document.createElement("article");
        card.className = "function-card";

        card.innerHTML = `
            <div class="function-card-header">
                <h3>Función ${func.id}</h3>
            </div>

            <div class="function-card-body">

                <label class="field-label" for="type-${func.id}">
                    Tipo de función
                </label>

                <select
                    id="type-${func.id}"
                    class="function-type"
                    data-function="${func.id}"
                >
                    <option value="normal"
                        ${func.type === "normal" ? "selected" : ""}>
                        Función normal
                    </option>

                    <option value="piecewise"
                        ${func.type === "piecewise" ? "selected" : ""}>
                        Función definida a trozos
                    </option>
                </select>

                <div class="function-expression"
                     ${func.type === "normal" ? "" : "hidden"}>

                    <label class="field-label" for="expression-${func.id}">
                        Expresión matemática
                        <button type="button"
                            class="help-button"
                            data-help
                            title="Ayuda de escritura">
                            i
                        </button>
                    </label>

                    <div class="expression-field">
                        <span class="expression-prefix">y =</span>

                        <input
                            id="expression-${func.id}"
                            class="expression-input"
                            type="text"
                            inputmode="none"
                            ${esTactil ? "readonly" : ""}
                            data-function="${func.id}"
                            placeholder="Ejemplo: (x^2 - 1)/(x - 1)"
                            value="${escapeHTML(func.expression)}"
                            autocorrect="off"
                            autocapitalize="off"
                            autocomplete="off"
                            spellcheck="false"
                        >
                    </div>
                </div>

                <div class="piecewise-editor"
                     ${func.type === "piecewise" ? "" : "hidden"}>

                    <div class="pieces-heading">
                        <h4>Tramos de la función</h4>
                        <span>${func.pieces.length} / 4</span>
                    </div>

                    <div class="pieces-list">
                        ${func.pieces.map((piece, index) =>
            renderPiece(func, piece, index)
        ).join("")}
                    </div>

                    <button
                        type="button"
                        class="add-piece-button"
                        data-function="${func.id}"
                        ${func.pieces.length >= 4 ? "disabled" : ""}
                    >
                        + Añadir tramo
                    </button>
                </div>

                ${renderAnalysisSection(func)}

            </div>
        `;

        functionsContainer.appendChild(card);
    });
}

// --------------------------------------------------
// REPRESENTACIÓN DE CADA TRAMO
// --------------------------------------------------

function renderPiece(func, piece, index) {
    return `
        <div class="piece-card">

            <div class="piece-header">
                <strong>Tramo ${index + 1}</strong>

                ${func.pieces.length > 1 ? `
                    <button
                        type="button"
                        class="remove-piece-button"
                        data-function="${func.id}"
                        data-piece="${index}"
                    >
                        Eliminar
                    </button>
                ` : ""}
            </div>

            <label class="field-label" for="piece-expression-${func.id}-${index}">
                Expresión

                <button type="button"
                    class="help-button"
                    data-help
                    title="Ayuda de escritura">
                    i
                </button>
            </label>

            <div class="expression-field">
                <span class="expression-prefix">y =</span>

                <input
                    id="piece-expression-${func.id}-${index}"
                    class="expression-input piece-expression"
                    type="text"
                    inputmode="none"
                    ${esTactil ? "readonly" : ""}
                    data-function="${func.id}"
                    data-piece="${index}"
                    placeholder="Ejemplo: x^2 + 1"
                    value="${escapeHTML(piece.expression)}"
                    autocorrect="off"
                    autocapitalize="off"
                    autocomplete="off"
                    spellcheck="false"
                >
            </div>

            <div class="interval-fields">

                <div>
                    <label class="field-label">
                        Límite inferior
                    </label>

                    <div class="infinity-controls">
                        <input
                            class="interval-input"
                            type="text"
                            inputmode="none"
                            ${esTactil ? "readonly" : ""}
                            aria-label="Límite inferior"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}"
                            placeholder="Ejemplo: -2"
                            value="${escapeHTML(piece.lower)}"
                            autocorrect="off"
                            autocapitalize="off"
                            autocomplete="off"
                            spellcheck="false"
                        >

                        <button type="button"
                            class="infinity-button"
                            data-infinity="-∞"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}">
                            −∞
                        </button>
                    </div>

                    <label class="endpoint-option">
                        <input
                            type="checkbox"
                            data-field="lowerClosed"
                            data-function="${func.id}"
                            data-piece="${index}"
                            ${piece.lowerClosed ? "checked" : ""}
                        >
                        Incluido
                    </label>
                </div>

                <div>
                    <label class="field-label">
                        Límite superior
                    </label>

                    <div class="infinity-controls">
                        <input
                            class="interval-input"
                            type="text"
                            inputmode="none"
                            ${esTactil ? "readonly" : ""}
                            aria-label="Límite superior"
                            data-field="upper"
                            data-function="${func.id}"
                            data-piece="${index}"
                            placeholder="Ejemplo: 2"
                            value="${escapeHTML(piece.upper)}"
                            autocorrect="off"
                            autocapitalize="off"
                            autocomplete="off"
                            spellcheck="false"
                        >

                        <button type="button"
                            class="infinity-button"
                            data-infinity="+∞"
                            data-field="upper"
                            data-function="${func.id}"
                            data-piece="${index}">
                            +∞
                        </button>
                    </div>

                    <label class="endpoint-option">
                        <input
                            type="checkbox"
                            data-field="upperClosed"
                            data-function="${func.id}"
                            data-piece="${index}"
                            ${piece.upperClosed ? "checked" : ""}
                        >
                        Incluido
                    </label>
                </div>

            </div>
        </div>
    `;
}

// --------------------------------------------------
// SECCIÓN DE ANÁLISIS
// --------------------------------------------------

/**
 * El análisis matemático se calculará solo para la primera función. Las demás
 * tarjetas muestran una nota en lugar de las opciones de selección.
 */
function renderAnalysisSection(func) {
    if (func.id !== 1) {
        return `
                <p class="analysis-note">
                    El análisis matemático se calcula solo para la función 1.
                </p>
        `;
    }

    return `
                <div class="analysis-section">
                    <h4>Análisis matemático</h4>

                    <div class="analysis-options">
                        ${createCheckbox(func, "asymptotes", "Asíntotas")}
                        ${createCheckbox(func, "discontinuities", "Discontinuidades")}
                        ${createCheckbox(func, "intercepts", "Cortes con los ejes")}
                        ${createCheckbox(func, "domain", "Dominio")}
                        ${createCheckbox(func, "range", "Recorrido")}
                        ${createCheckbox(func, "monotonicity", "Monotonía")}
                        ${createCheckbox(func, "extrema", "Extremos")}
                    </div>

                    <p class="analysis-note">
                        Las opciones definen qué se analizará. Los resultados
                        aparecen en el panel situado junto a la gráfica.
                    </p>
                </div>
    `;
}

// --------------------------------------------------
// OPCIONES DE ANÁLISIS
// --------------------------------------------------

function createCheckbox(func, key, label) {
    return `
        <label>
            <input
                type="checkbox"
                data-analysis="${key}"
                data-function="${func.id}"
                ${func.analysis[key] ? "checked" : ""}
            >
            ${label}
        </label>
    `;
}

// --------------------------------------------------
// PROTECCIÓN DE CONTENIDO HTML
// --------------------------------------------------

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// --------------------------------------------------
// CAMBIAR NÚMERO DE FUNCIONES
// --------------------------------------------------

countSelector.addEventListener("click", event => {
    const button = event.target.closest("button[data-count]");

    if (!button) return;

    const count = Number(button.dataset.count);

    functions = Array.from({ length: count }, (_, index) => {
        return functions[index] ?? createFunction(index + 1);
    });

    functions.forEach((func, index) => {
        func.id = index + 1;
    });

    countSelector.querySelectorAll("button").forEach(button => {
        button.classList.toggle(
            "selected",
            Number(button.dataset.count) === count
        );
    });

    renderFunctions();
});

// --------------------------------------------------
// CAMBIOS EN LOS CONTROLES
// --------------------------------------------------

functionsContainer.addEventListener("change", event => {
    const element = event.target;
    const functionId = Number(element.dataset.function);

    const func = functions.find(item => item.id === functionId);

    if (!func) return;

    // Cambiar tipo de función
    if (element.classList.contains("function-type")) {
        func.type = element.value;
        renderFunctions();
        return;
    }

    // Opciones de análisis
    if (element.dataset.analysis) {
        func.analysis[element.dataset.analysis] = element.checked;
        return;
    }

    // Datos de los tramos: casillas de los extremos del intervalo
    if (element.dataset.piece !== undefined) {
        const piece = func.pieces[Number(element.dataset.piece)];

        if (!piece) return;

        const field = element.dataset.field;

        if (field) {
            piece[field] = element.checked;
        }
    }
});

// --------------------------------------------------
// ESCRITURA EN LOS CAMPOS
// --------------------------------------------------

functionsContainer.addEventListener("input", event => {
    const element = event.target;
    const functionId = Number(element.dataset.function);

    const func = functions.find(item => item.id === functionId);

    if (!func) return;

    actualizarCursor(element);

    // Expresión de un tramo
    if (element.classList.contains("piece-expression")) {
        const piece = func.pieces[Number(element.dataset.piece)];

        if (piece) {
            piece.expression = element.value;
        }

        return;
    }

    // Expresión de una función normal
    if (element.classList.contains("expression-input")) {
        func.expression = element.value;
        return;
    }

    // Límites de los intervalos
    if (element.classList.contains("interval-input")) {
        const piece = func.pieces[Number(element.dataset.piece)];

        if (piece) {
            piece[element.dataset.field] = element.value;
        }
    }
});

functionsContainer.addEventListener("keydown", event => {
    const campo = event.target;

    // En táctil los campos son `readonly` para que no aparezca el teclado del
    // sistema; este respaldo mantiene operativo un teclado físico (por ejemplo
    // un iPad con teclado Bluetooth).
    if (!campo.readOnly) return;

    if (event.key === "Backspace") {
        event.preventDefault();
        borrarEnCampo(campo);
        return;
    }

    if (event.key.length === 1
        && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        insertarEnCampo(campo, event.key);
    }
});

// --------------------------------------------------
// AÑADIR Y ELIMINAR TRAMOS
// --------------------------------------------------

functionsContainer.addEventListener("click", event => {

    // Abrir ayuda
    if (event.target.closest("[data-help]")) {
        document.getElementById("syntax-help").showModal();
        return;
    }

    // Introducir infinito
    const infinityButton = event.target.closest("[data-infinity]");

    if (infinityButton) {
        const functionId = Number(infinityButton.dataset.function);
        const pieceIndex = Number(infinityButton.dataset.piece);
        const field = infinityButton.dataset.field;

        const func = functions.find(item => item.id === functionId);

        if (func && func.pieces[pieceIndex]) {
            func.pieces[pieceIndex][field] =
                infinityButton.dataset.infinity;

            renderFunctions();
        }

        return;
    }

    // Añadir tramo
    const addButton = event.target.closest(".add-piece-button");

    if (addButton) {
        const functionId = Number(addButton.dataset.function);
        const func = functions.find(item => item.id === functionId);

        if (func && func.pieces.length < 4) {
            func.pieces.push(createPiece());
            renderFunctions();
        }

        return;
    }

    // Eliminar tramo
    const removeButton = event.target.closest(".remove-piece-button");

    if (removeButton) {
        const functionId = Number(removeButton.dataset.function);
        const pieceIndex = Number(removeButton.dataset.piece);

        const func = functions.find(item => item.id === functionId);

        if (func && func.pieces.length > 1) {
            func.pieces.splice(pieceIndex, 1);
            renderFunctions();
        }
    }
});

// --------------------------------------------------
// PALETA MATEMÁTICA
// --------------------------------------------------

let ultimoCampoExpresion = null;

// En pantallas táctiles el teclado del sistema está desactivado: si el navegador
// deja el cursor al principio del campo, se coloca al final para seguir
// escribiendo con la paleta.
const esTactil = typeof window.matchMedia === "function"
    && window.matchMedia("(pointer: coarse)").matches;

functionsContainer.addEventListener("focusin", event => {
    const campo = event.target;

    if (campo.classList.contains("expression-input")
        || campo.classList.contains("interval-input")) {
        ultimoCampoExpresion = campo;

        if (esTactil && campo.value !== ""
            && campo.selectionStart === 0 && campo.selectionEnd === 0) {
            campo.setSelectionRange(campo.value.length, campo.value.length);
        }

        actualizarCursor(campo);
    }
});

/**
 * Campo de expresión sobre el que actúa la paleta: el último que tuvo el foco
 * o, si ya no existe, el primero de la pantalla.
 */
function campoDeExpresion() {
    if (ultimoCampoExpresion && document.contains(ultimoCampoExpresion)) {
        return ultimoCampoExpresion;
    }

    const primero = functionsContainer.querySelector(".expression-input");

    if (primero) {
        ultimoCampoExpresion = primero;
    }

    return primero;
}

function escribirEnCampo(campo, valor, cursor) {
    campo.value = valor;
    campo.focus();

    const posicion = Math.max(0, Math.min(cursor, valor.length));

    campo.setSelectionRange(posicion, posicion);

    // El resto de la aplicación reacciona a «input», igual que al teclear.
    campo.dispatchEvent(new Event("input", { bubbles: true }));

    actualizarCursor(campo);
}

/**
 * Inserta en un campo concreto, en la posición del cursor.
 */
function insertarEnCampo(campo, texto, retroceso = 0) {
    const inicio = campo.selectionStart ?? campo.value.length;
    const fin = campo.selectionEnd ?? inicio;
    const resultado = insertarTexto(campo.value, inicio, fin, texto);

    escribirEnCampo(campo, resultado.valor, resultado.cursor - retroceso);
}

function insertarEnExpresion(texto, retroceso = 0) {
    const campo = campoDeExpresion();

    if (campo) {
        insertarEnCampo(campo, texto, retroceso);
    }
}

function borrarEnCampo(campo) {
    const inicio = campo.selectionStart ?? campo.value.length;
    const fin = campo.selectionEnd ?? inicio;
    const resultado = borrarAnterior(campo.value, inicio, fin);

    escribirEnCampo(campo, resultado.valor, resultado.cursor);
}

function borrarEnExpresion() {
    const campo = campoDeExpresion();

    if (campo) {
        borrarEnCampo(campo);
    }
}

/**
 * Mueve el cursor un carácter a la izquierda (-1) o a la derecha (1).
 */
function moverCursorEnExpresion(delta) {
    const campo = campoDeExpresion();

    if (!campo) return;

    const posicion = Math.max(
        0,
        Math.min((campo.selectionStart ?? 0) + delta, campo.value.length)
    );

    campo.focus();
    campo.setSelectionRange(posicion, posicion);
    actualizarCursor(campo);
}

const paletaMatematica = document.getElementById("paleta-matematica");

/**
 * Muestra la fila de teclas del diseño elegido (123, abc o fn).
 */
function cambiarDiseno(diseno) {
    if (!paletaMatematica) return;

    paletaMatematica.querySelectorAll(".paleta-pestana").forEach(pestana => {
        const activa = pestana.dataset.diseno === diseno;

        pestana.classList.toggle("activa", activa);
        pestana.setAttribute("aria-pressed", String(activa));
    });

    paletaMatematica.querySelectorAll(".paleta-fila").forEach(fila => {
        fila.hidden = fila.dataset.fila !== diseno;
    });
}

if (paletaMatematica) {
    // Los botones no deben llevarse el foco: el cursor se queda en el campo.
    paletaMatematica.addEventListener("mousedown", event => {
        if (event.target.closest("button")) {
            event.preventDefault();
        }
    });

    paletaMatematica.addEventListener("click", event => {
        const boton = event.target.closest("button");

        if (!boton) return;

        if (boton.dataset.diseno) {
            cambiarDiseno(boton.dataset.diseno);
            return;
        }

        if (boton.dataset.cursor !== undefined) {
            moverCursorEnExpresion(Number(boton.dataset.cursor));
            return;
        }

        if (boton.hasAttribute("data-borrar")) {
            borrarEnExpresion();
            return;
        }

        if (boton.dataset.insertar !== undefined) {
            insertarEnExpresion(
                boton.dataset.insertar,
                Number(boton.dataset.retroceso ?? 0)
            );
        }
    });
}

// --------------------------------------------------
// CURSOR VISIBLE (TÁCTIL)
// --------------------------------------------------

/**
 * Con un campo `readonly`, iOS no dibuja el cursor. Se superpone una barra en
 * la posición de `selectionStart`, medida con una copia oculta del texto.
 */
let medidorTexto = null;
const cursoresSinteticos = new WeakMap();

function esCampoEditable(elemento) {
    return Boolean(elemento) && Boolean(elemento.classList)
        && (elemento.classList.contains("expression-input")
            || elemento.classList.contains("interval-input"));
}

function medidor() {
    if (!medidorTexto) {
        medidorTexto = document.createElement("span");
        medidorTexto.className = "medidor-texto";

        Object.assign(medidorTexto.style, {
            position: "absolute",
            top: "-9999px",
            left: "-9999px",
            whiteSpace: "pre",
            visibility: "hidden"
        });

        document.body.appendChild(medidorTexto);
    }

    return medidorTexto;
}

function anchoDeTexto(campo, texto) {
    const copia = medidor();
    const estilo = getComputedStyle(campo);

    copia.style.font = estilo.font;
    copia.style.letterSpacing = estilo.letterSpacing;
    copia.textContent = texto;

    return copia.getBoundingClientRect().width;
}

function cursorDeCampo(campo) {
    const contenedor = campo.offsetParent ?? campo.parentElement;
    let cursor = cursoresSinteticos.get(campo);

    if (!cursor || cursor.parentElement !== contenedor) {
        cursor = document.createElement("span");
        cursor.className = "cursor-sintetico";
        cursor.hidden = true;
        contenedor.appendChild(cursor);
        cursoresSinteticos.set(campo, cursor);
    }

    return cursor;
}

/**
 * Coloca el cursor sintético en la posición de inserción del campo.
 */
function actualizarCursor(campo) {
    if (!esTactil || !esCampoEditable(campo)
        || typeof getComputedStyle !== "function") {
        return;
    }

    const cursor = cursorDeCampo(campo);
    const activo = document.activeElement === campo;

    cursor.hidden = !activo;

    if (!activo) {
        return;
    }

    const estilo = getComputedStyle(campo);
    const paddingIzquierda = parseFloat(estilo.paddingLeft) || 0;
    const paddingSuperior = parseFloat(estilo.paddingTop) || 0;
    const posicion = campo.selectionStart ?? campo.value.length;
    const ancho = anchoDeTexto(campo, campo.value.slice(0, posicion));

    cursor.style.left = `${campo.offsetLeft + paddingIzquierda + ancho - campo.scrollLeft}px`;
    cursor.style.top = `${campo.offsetTop + paddingSuperior}px`;
    cursor.style.height = `${Math.max(0, campo.clientHeight - 2 * paddingSuperior)}px`;
}

function ocultarCursor(campo) {
    const cursor = cursoresSinteticos.get(campo);

    if (cursor) {
        cursor.hidden = true;
    }
}

functionsContainer.addEventListener("focusout", event => {
    ocultarCursor(event.target);
});

functionsContainer.addEventListener("click", event => {
    actualizarCursor(event.target);
});

functionsContainer.addEventListener("keyup", event => {
    actualizarCursor(event.target);
});

functionsContainer.addEventListener("select", event => {
    actualizarCursor(event.target);
}, true);

functionsContainer.addEventListener("scroll", event => {
    actualizarCursor(event.target);
}, true);

// --------------------------------------------------
// VENTANA DE AYUDA
// --------------------------------------------------

document.getElementById("close-help").addEventListener("click", () => {
    document.getElementById("syntax-help").close();
});

// --------------------------------------------------
// CAMBIO DE MODO
// --------------------------------------------------

function showConfiguration() {
    graphView.classList.add("hidden");
    configView.classList.remove("hidden");
    alternarPanelAnalisis(false);
    mostrarAnalisis([]);
    ajustarAltoPrincipal();
}

function showGraph() {
    configView.classList.add("hidden");
    graphView.classList.remove("hidden");
    ajustarAltoPrincipal();
}

// --------------------------------------------------
// MENSAJES DE CONFIGURACIÓN
// --------------------------------------------------

function renderMessages(mensajes) {
    const contenedor = document.getElementById("config-messages");

    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (mensajes.length === 0) {
        contenedor.hidden = true;
        return;
    }

    mensajes.forEach(({ tipo, mensaje }) => {
        const parrafo = document.createElement("p");
        parrafo.className = `message message-${tipo}`;
        parrafo.textContent = mensaje;
        contenedor.appendChild(parrafo);
    });

    contenedor.hidden = false;
}

function mensajesDeErrores(errores) {
    return errores.map(({ id, error }) => ({
        tipo: "error",
        mensaje: `Función ${id}: ${error.message}`
    }));
}

// --------------------------------------------------
// REPRESENTACIÓN DE LAS FUNCIONES
// --------------------------------------------------

function construirEscenaActual() {
    if (!apiGeoGebra || modelosActuales.length === 0) return;

    try {
        const { objetos, informe } = representarFunciones(
            apiGeoGebra,
            modelosActuales
        );

        console.log("Funciones representadas:", informe);
        console.log("Objetos de la construcción:", objetos);

        analizarDominioActual(
            apiGeoGebra,
            modelosActuales[0].modelo,
            informe.unidadAngular
        );

        if (informe.advertencias.length > 0) {
            console.warn(
                "Advertencias de la representación:",
                informe.advertencias
            );

            renderMessages(informe.advertencias.map(advertencia => ({
                tipo: "aviso",
                mensaje: advertencia.mensaje
            })));
        }
    } catch (error) {
        console.error(error);

        renderMessages([{
            tipo: "error",
            mensaje: `No se pudo representar: ${error.message}`
        }]);

        showConfiguration();
    }
}

// --------------------------------------------------
// PANEL DE ANÁLISIS (MÓVIL)
// --------------------------------------------------

/**
 * Pliega o despliega el panel de análisis en pantallas estrechas. En
 * escritorio el panel está siempre visible y el botón no se muestra.
 */
function alternarPanelAnalisis(abrir) {
    if (!panelAnalisis || !botonAnalisis) {
        return;
    }

    const abierto = typeof abrir === "boolean"
        ? abrir
        : !panelAnalisis.classList.contains("abierto");

    panelAnalisis.classList.toggle("abierto", abierto);
    botonAnalisis.setAttribute("aria-expanded", String(abierto));
    botonAnalisis.textContent = abierto ? "Ocultar ▼" : "Ver ▲";
}

// --------------------------------------------------
// ANÁLISIS DEL DOMINIO
// --------------------------------------------------

/**
 * Calcula el dominio con el CAS y lo muestra en el panel junto a la gráfica.
 *
 * Un fallo del CAS no interrumpe la representación: solo deja el dominio sin
 * datos, como exige el protocolo de la etapa 3.
 */
async function analizarDominioActual(api, modelo, unidadAngular) {
    const titulo = tituloDeFuncion(modelo);

    mostrarAnalisis(["Calculando el dominio…"], titulo);

    if (!modelo) {
        mostrarAnalisis([]);
        return;
    }

    const activo = await activarCAS(api);

    soltarFocoDelApplet();

    if (!activo) {
        mostrarAnalisis(["Dominio: sin datos (el CAS no responde)."], titulo);
        return;
    }

    try {
        const informe = analizarDominio(api, modelo, { unidadAngular });

        console.log("Análisis del dominio:", informe);

        if (informe.advertencias.length > 0) {
            console.warn("Advertencias del dominio:", informe.advertencias);
        }

        mostrarAnalisis(lineasDeDominio(informe), titulo);
    } catch (error) {
        console.error(error);
        mostrarAnalisis(["Dominio: error al consultar el CAS."], titulo);
    }
}

/**
 * Convierte LaTeX en HTML con KaTeX. Devuelve null si KaTeX no está
 * disponible o si el LaTeX no se puede interpretar.
 */
function latexAHtml(latex) {
    if (!latex
        || typeof window.katex === "undefined"
        || typeof window.katex.renderToString !== "function") {
        return null;
    }

    try {
        return window.katex.renderToString(latex, { throwOnError: false });
    } catch (error) {
        console.error("KaTeX no ha podido renderizar:", latex, error);

        return null;
    }
}

/**
 * Título del panel: el mismo LaTeX que la leyenda de GeoGebra, con un texto
 * plano de reserva por si KaTeX no está disponible.
 */
function tituloDeFuncion(modelo) {
    if (!modelo) {
        return { latex: "", texto: "" };
    }

    return {
        latex: textoLeyenda(modelo, 1),
        texto: textoPlanoDeFuncion(modelo)
    };
}

function textoPlanoDeFuncion(modelo) {
    if (modelo.tipo === "normal") {
        return `f_1(x) = ${modelo.expresion.textoOriginal}`;
    }

    const tramos = modelo.tramos
        .map(tramo => tramo.expresion.textoOriginal)
        .join("; ");

    return `f_1(x) = {${tramos}}`;
}

/**
 * Pinta el título con KaTeX y cae al texto plano si no hay renderizador.
 */
function dibujarTitulo(elemento, titulo) {
    elemento.innerHTML = "";
    elemento.textContent = "";

    if (!titulo) {
        return;
    }

    const html = latexAHtml(titulo.latex);

    if (html === null) {
        elemento.textContent = titulo.texto;
        return;
    }

    elemento.innerHTML = html;
}

function mostrarAnalisis(lineas, titulo = null) {
    const contenedor = document.querySelector("[data-analysis-result]");
    const encabezado = document.querySelector("[data-analysis-title]");

    if (encabezado) {
        dibujarTitulo(encabezado, titulo);
    }

    if (!contenedor) return;

    contenedor.innerHTML = "";

    lineas.forEach(linea => {
        const parrafo = document.createElement("p");
        parrafo.className = "analysis-line";

        if (linea !== null && typeof linea === "object" && linea.html !== undefined) {
            parrafo.innerHTML = linea.html;
        } else {
            parrafo.textContent = linea;
        }

        contenedor.appendChild(parrafo);
    });
}

/**
 * Línea del dominio: el conjunto en LaTeX con KaTeX y texto plano de reserva.
 */
function lineaDominio(latex, textoPlano) {
    const html = latexAHtml(latex);

    if (html === null) {
        return `Dominio: ${textoPlano}`;
    }

    return { html: `Dominio: <span class="conjunto">${html}</span>` };
}

function lineasDeDominio(informe) {
    switch (informe.estado) {
        case "sin-restricciones":
            return [lineaDominio("\\mathbb{R}", "ℝ")];
        case "vacio":
            return [
                lineaDominio("\\emptyset", "∅"),
                "La función no está definida en ningún punto."
            ];
        case "no-disponible":
            return ["Dominio: sin datos (el CAS no está disponible)."];
        case "indeterminado":
            return [
                "Dominio: indeterminado.",
                `Sin resolver: ${informe.sinResolver.join("; ")}`
            ];
        case "error":
            return ["Dominio: error al consultar el CAS."];
        default:
            break;
    }

    const lineas = [];
    const estructura = estructurarConjunto(
        informe.condiciones,
        informe.exclusiones
    );

    if (estructura !== null) {
        lineas.push(lineaDominio(
            latexDeConjunto(estructura),
            informe.conjunto ?? "indeterminado"
        ));
    } else if (informe.condiciones.length > 0) {
        // Sin notación de intervalos se muestran las condiciones del CAS.
        lineas.push(`Dominio: ${informe.condiciones.join("  o  ")}`);

        if (informe.exclusiones.length > 0) {
            lineas.push(`Valores excluidos: ${informe.exclusiones.join(", ")}`);
        }
    } else {
        lineas.push("Dominio: indeterminado.");
    }

    if (informe.sinResolver.length > 0) {
        lineas.push(`Sin resolver: ${informe.sinResolver.join("; ")}`);
    }

    return lineas;
}

function representarConfiguracion() {
    const { modelos, errores } = crearModelos(functions);

    if (errores.length > 0) {
        renderMessages(mensajesDeErrores(errores));
        return;
    }

    if (modelos.length === 0) {
        renderMessages([{
            tipo: "aviso",
            mensaje: "Escribe al menos una expresión para representar."
        }]);
        return;
    }

    modelosActuales = modelos;
    renderMessages([]);
    showGraph();

    if (!appletCreated) {
        initializeGeoGebra();
        return;
    }

    construirEscenaActual();
}

// --------------------------------------------------
// CAMPOS DEL APPLET EN TÁCTIL
// --------------------------------------------------

/**
 * iOS abre el teclado del sistema en cuanto un campo de texto recibe el foco.
 * GeoGebra tiene campos propios (la entrada del CAS, que se enciende con
 * `setPerspective("C")`, o su barra de entrada) que no se usan en esta
 * aplicación: al recibir el foco abrían el teclado encima de la gráfica y el
 * foco se quedaba dentro del applet, así que no había forma de cerrarlo.
 *
 * En táctil se marcan como `readonly`: es la única garantía comprobada de que
 * iOS no muestre el teclado. En escritorio no se toca nada.
 */
function esCampoDeTextoDelApplet(elemento) {
    if (!elemento) return false;

    return elemento.tagName === "INPUT"
        || elemento.tagName === "TEXTAREA"
        || elemento.isContentEditable === true;
}

function bloquearCampoDelApplet(campo) {
    if (!esCampoDeTextoDelApplet(campo)) {
        return;
    }

    if (campo.isContentEditable === true) {
        campo.contentEditable = "false";
        return;
    }

    campo.readOnly = true;
    campo.setAttribute("inputmode", "none");
}

function bloquearCamposDelApplet(raiz) {
    if (!esTactil || !raiz) return;

    bloquearCampoDelApplet(raiz);

    if (typeof raiz.querySelectorAll === "function") {
        raiz.querySelectorAll("input, textarea, [contenteditable]")
            .forEach(bloquearCampoDelApplet);
    }
}

/**
 * Devuelve el foco fuera del applet. Si GeoGebra ha enfocado un campo (por
 * ejemplo al encender el CAS), soltarlo cierra el teclado del sistema.
 */
function soltarFocoDelApplet() {
    if (!esTactil) return;

    const activo = document.activeElement;
    const contenedor = document.getElementById("geogebra-container");

    if (!activo || activo === document.body) return;
    if (contenedor && !contenedor.contains(activo)) return;

    activo.blur();
}

/**
 * Bloquea los campos que ya existen, los que GeoGebra cree después y los que
 * consigan el foco.
 */
function vigilarCamposDelApplet(contenedor) {
    if (!esTactil || !contenedor) return;

    bloquearCamposDelApplet(contenedor);

    contenedor.addEventListener("focusin", event => {
        const campo = event.target;

        if (!esCampoDeTextoDelApplet(campo)) {
            return;
        }

        bloquearCampoDelApplet(campo);

        if (typeof campo.blur === "function") {
            campo.blur();
        }
    });

    if (typeof MutationObserver !== "function") {
        return;
    }

    const observador = new MutationObserver(mutaciones => {
        mutaciones.forEach(mutacion => {
            mutacion.addedNodes.forEach(nodo => {
                if (nodo.nodeType === 1) {
                    bloquearCamposDelApplet(nodo);
                }
            });
        });
    });

    observador.observe(contenedor, { childList: true, subtree: true });
}

// --------------------------------------------------
// INICIALIZACIÓN DE GEOGEBRA
// --------------------------------------------------

function initializeGeoGebra() {
    appletCreated = true;

    const parameters = {
        appName: "classic",
        scaleContainerClass: "geogebra-container",
        autoHeight: false,
        allowUpscale: true,
        showToolBar: true,
        showAlgebraInput: false,
        showMenuBar: true,
        showResetIcon: true,
        enableRightClick: true,

        // GeoGebra lee este parámetro como cadena: "false" desactiva el teclado
        // en pantalla, "auto" (valor por defecto fuera del editor) lo deja
        // abierto hasta que el usuario lo cierre.
        showKeyboardOnFocus: "false",

        // Con la vista gráfica sola, el teclado se engancharía al <body>, fuera
        // del contenedor del applet. Así queda dentro y se puede ocultar.
        detachKeyboard: true,

        // La aplicación comprueba cada comando y muestra sus propios mensajes:
        // los diálogos modales de GeoGebra solo bloquearían la interfaz.
        errorDialogsActive: false,
        language: "es",

        // Solo la vista gráfica. Los valores de este parámetro son los del
        // comando SetPerspective: "G" = vista gráfica.
        perspective: "G",

        appletOnLoad: function (api) {
            apiGeoGebra = api;
            window.ggbApi = api;

            // Atajo de depuración: reconstruye la escena que está en pantalla.
            window.reconstruirEscena = () => {
                construirEscenaActual();
            };

            console.log("GeoGebra Classic cargado correctamente.");
            console.log("Versión:", api.getVersion());

            const contenedorApplet = document.getElementById("geogebra-container");

            if (contenedorApplet) {
                vigilarCamposDelApplet(contenedorApplet);
            }

            construirEscenaActual();
            activarCASConAviso(api);
        }
    };

    const applet = new GGBApplet(parameters, true);
    applet.inject("geogebra-container");

    const contenedor = document.getElementById("geogebra-container");

    if (contenedor) {
        vigilarTamanoDelApplet(contenedor);
    }
}

/**
 * GeoGebra se reajusta con los cambios de tamaño de la ventana, pero no cuando
 * solo cambia su contenedor (al plegar el panel de análisis o al girar el
 * móvil). Este observador avisa a la ventana para que recalcule la vista.
 */
function vigilarTamanoDelApplet(contenedor) {
    if (typeof ResizeObserver !== "function") {
        return;
    }

    let ancho = contenedor.clientWidth;
    let alto = contenedor.clientHeight;

    const observador = new ResizeObserver(entradas => {
        const caja = entradas[0]?.contentRect;

        if (!caja) return;

        if (Math.abs(caja.width - ancho) < 2
            && Math.abs(caja.height - alto) < 2) {
            return;
        }

        ancho = caja.width;
        alto = caja.height;

        window.dispatchEvent(new Event("resize"));
    });

    observador.observe(contenedor);
}

// --------------------------------------------------
// ENCENDIDO DEL CAS
// --------------------------------------------------

/**
 * Enciende el CAS una sola vez. Mientras arranca, el contenedor se oculta para
 * que no se vea aparecer y desaparecer la vista CAS.
 */
async function activarCASConAviso(api) {
    const contenedor = document.getElementById("geogebra-container");

    if (contenedor) {
        contenedor.classList.add("geogebra-booting");
    }

    try {
        const activo = await activarCAS(api);

        if (activo) {
            console.log('CAS activo: "2"');
        } else {
            console.warn(
                "El CAS no ha respondido: el análisis no estará disponible."
            );
        }
    } catch (error) {
        console.error("No se pudo encender el CAS:", error);
    } finally {
        if (contenedor) {
            contenedor.classList.remove("geogebra-booting");
        }

        // GeoGebra enfoca la entrada del CAS al encenderlo: se suelta el foco
        // en cuanto termina, para que iOS cierre el teclado.
        setTimeout(soltarFocoDelApplet, 0);
    }
}

// --------------------------------------------------
// BOTONES PRINCIPALES
// --------------------------------------------------

document.getElementById("show-graph").addEventListener(
    "click",
    representarConfiguracion
);

if (botonAnalisis) {
    botonAnalisis.addEventListener("click", () => {
        alternarPanelAnalisis();
    });
}

document.getElementById("back-to-config").addEventListener(
    "click",
    showConfiguration
);

// --------------------------------------------------
// VERSIÓN Y MEDIDAS (TEMPORAL)
// --------------------------------------------------

/**
 * `main` ocupa la pantalla menos la cabecera. Se calcula en JavaScript porque
 * el CSS puede llegar cacheado por el servidor: el estilo en línea gana a
 * cualquier hoja de estilos.
 */
function ajustarAltoPrincipal() {
    const principal = document.querySelector("main");
    const cabecera = document.querySelector(".app-header");

    if (!principal) return;

    const altoCabecera = cabecera
        ? cabecera.getBoundingClientRect().height
        : 0;

    principal.style.height = `${Math.max(0, window.innerHeight - altoCabecera)}px`;
}

const VERSION_APP = "2026-03-12g";

function textoDeMedidas() {
    const cuerpo = document.body;
    const cabecera = document.querySelector(".app-header");
    const principal = document.querySelector("main");
    const grafica = document.getElementById("graph-view");
    const panel = document.getElementById("analysis-panel");

    const alto = elemento => (elemento
        ? Math.round(elemento.getBoundingClientRect().height)
        : 0);
    const fondo = elemento => (elemento
        ? Math.round(elemento.getBoundingClientRect().bottom)
        : 0);
    const altoCalculado = elemento => {
        const valor = elemento ? parseFloat(getComputedStyle(elemento).height) : 0;

        return Number.isFinite(valor) ? Math.round(valor) : 0;
    };

    return `v${VERSION_APP}`
        + ` dh${document.documentElement.clientHeight}`
        + ` b${alto(cuerpo)}`
        + ` bcss${altoCalculado(cuerpo)}`
        + ` h${alto(cabecera)}`
        + ` m${alto(principal)}`
        + ` mcss${altoCalculado(principal)}`
        + ` g${alto(grafica)}`
        + ` p${fondo(panel)}`
        + ` vv${Math.round(window.innerHeight)}`;
}

function nombreCorto(elemento) {
    if (!elemento) return "?";

    const id = elemento.id ? `#${elemento.id}` : "";
    const clases = typeof elemento.className === "string"
        && elemento.className.trim() !== ""
        ? `.${elemento.className.trim().split(/\s+/).join(".")}`
        : "";

    return `${elemento.tagName.toLowerCase()}${id}${clases}`;
}

function textoDeHijos() {
    const hijos = Array.from(document.body.children)
        .filter(hijo => hijo.id !== "medidas")
        .filter(hijo => !hijo.classList.contains("medidor-texto"))
        .map(hijo => `${nombreCorto(hijo)}:${Math.round(hijo.getBoundingClientRect().height)}`)
        .filter(texto => !texto.endsWith(":0"));

    return `hijos: ${hijos.join(" ")}`;
}

function mostrarMedidas() {
    const placa = document.createElement("div");

    placa.id = "medidas";
    placa.style.cssText = [
        "position: fixed",
        "left: 0",
        "bottom: 0",
        "z-index: 99999",
        "padding: 2px 5px",
        "background: rgba(17, 17, 17, 0.88)",
        "color: #7dff7d",
        "font: 10px/1.3 monospace",
        "white-space: pre-wrap",
        "pointer-events: none"
    ].join(";");

    document.body.appendChild(placa);

    const actualizar = () => {
        placa.textContent = `${textoDeMedidas()}\n${textoDeHijos()}`;
    };

    actualizar();

    ["resize", "orientationchange", "focusin", "click"].forEach(evento => {
        window.addEventListener(evento, actualizar, true);
    });

    setInterval(actualizar, 500);
}

// --------------------------------------------------
// INICIO
// --------------------------------------------------

renderFunctions();
ajustarAltoPrincipal();

window.addEventListener("resize", ajustarAltoPrincipal);
window.addEventListener("orientationchange", ajustarAltoPrincipal);

mostrarMedidas();
