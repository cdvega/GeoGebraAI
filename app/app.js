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

                    <label class="field-label" id="etiqueta-expression-${func.id}">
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

                        <div
                            id="expression-${func.id}"
                            class="expression-input"
                            contenteditable="true"
                            role="textbox"
                            aria-multiline="false"
                            aria-labelledby="etiqueta-expression-${func.id}"
                            data-function="${func.id}"
                            data-placeholder="Ejemplo: (x^2 - 1)/(x - 1)"
                            autocorrect="off"
                            autocapitalize="off"
                            autocomplete="off"
                            spellcheck="false"
                        >${escapeHTML(func.expression)}</div>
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

            <label class="field-label" id="etiqueta-piece-${func.id}-${index}">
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

                <div
                    class="expression-input piece-expression"
                    contenteditable="true"
                    role="textbox"
                    aria-multiline="false"
                    aria-labelledby="etiqueta-piece-${func.id}-${index}"
                    data-function="${func.id}"
                    data-piece="${index}"
                    data-placeholder="Ejemplo: x^2 + 1"
                    autocorrect="off"
                    autocapitalize="off"
                    autocomplete="off"
                    spellcheck="false"
                >${escapeHTML(piece.expression)}</div>
            </div>

            <div class="interval-fields">

                <div>
                    <label class="field-label">
                        Límite inferior
                    </label>

                    <div class="infinity-controls">
                        <div
                            class="interval-input"
                            contenteditable="true"
                            role="textbox"
                            aria-multiline="false"
                            aria-label="Límite inferior"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}"
                            data-placeholder="Ejemplo: -2"
                            autocorrect="off"
                            autocapitalize="off"
                            autocomplete="off"
                            spellcheck="false"
                        >${escapeHTML(piece.lower)}</div>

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
                        <div
                            class="interval-input"
                            contenteditable="true"
                            role="textbox"
                            aria-multiline="false"
                            aria-label="Límite superior"
                            data-field="upper"
                            data-function="${func.id}"
                            data-piece="${index}"
                            data-placeholder="Ejemplo: 2"
                            autocorrect="off"
                            autocapitalize="off"
                            autocomplete="off"
                            spellcheck="false"
                        >${escapeHTML(piece.upper)}</div>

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

/**
 * Valor de un campo editable. Los campos son `contenteditable` —así iOS no
 * muestra su barra de accesorios— y por eso el texto se lee de `textContent`.
 */
function leerCampo(campo) {
    return campo.textContent ?? "";
}

/**
 * Deja el campo sin nodos cuando está vacío, para que se vea el marcador.
 */
function limpiarSiVacio(campo) {
    if (leerCampo(campo) === "" && campo.innerHTML !== "") {
        campo.innerHTML = "";
    }
}

functionsContainer.addEventListener("input", event => {
    const element = event.target;
    const functionId = Number(element.dataset.function);

    const func = functions.find(item => item.id === functionId);

    if (!func) return;

    // Expresión de un tramo
    if (element.classList.contains("piece-expression")) {
        const piece = func.pieces[Number(element.dataset.piece)];

        if (piece) {
            piece.expression = leerCampo(element);
        }

        limpiarSiVacio(element);

        return;
    }

    // Expresión de una función normal
    if (element.classList.contains("expression-input")) {
        func.expression = leerCampo(element);

        limpiarSiVacio(element);

        return;
    }

    // Límites de los intervalos
    if (element.classList.contains("interval-input")) {
        const piece = func.pieces[Number(element.dataset.piece)];

        if (piece) {
            piece[element.dataset.field] = leerCampo(element);
        }

        limpiarSiVacio(element);
    }
});

functionsContainer.addEventListener("keydown", event => {
    const campo = event.target;
    const editable = campo.classList.contains("expression-input")
        || campo.classList.contains("interval-input");

    if (!editable) return;

    // Enter no debe introducir saltos de línea: cierra el teclado.
    if (event.key === "Enter") {
        event.preventDefault();
        campo.blur();
    }
});

functionsContainer.addEventListener("paste", event => {
    const campo = event.target;
    const editable = campo.classList.contains("expression-input")
        || campo.classList.contains("interval-input");

    if (!editable) return;

    // Solo se pega texto plano: el campo guarda texto, no marcado.
    event.preventDefault();

    const texto = event.clipboardData?.getData("text") ?? "";

    if (texto.trim() !== "") {
        insertarEnCampo(campo, texto.replace(/\s+/g, " "));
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

functionsContainer.addEventListener("focusin", event => {
    const campo = event.target;

    if (campo.classList.contains("expression-input")
        || campo.classList.contains("interval-input")) {
        ultimoCampoExpresion = campo;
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

/**
 * Posición de la selección como índices dentro del texto del campo.
 */
function seleccionDe(campo) {
    const longitud = leerCampo(campo).length;
    const seleccion = window.getSelection();

    if (!seleccion || seleccion.rangeCount === 0) {
        return { inicio: longitud, fin: longitud };
    }

    const rango = seleccion.getRangeAt(0);

    if (!campo.contains(rango.startContainer)
        || !campo.contains(rango.endContainer)) {
        return { inicio: longitud, fin: longitud };
    }

    const medida = document.createRange();

    medida.selectNodeContents(campo);
    medida.setEnd(rango.startContainer, rango.startOffset);

    const inicio = medida.toString().length;

    medida.setEnd(rango.endContainer, rango.endOffset);

    return { inicio, fin: medida.toString().length };
}

/**
 * Coloca el cursor en un índice del texto del campo.
 */
function colocarCursor(campo, indice) {
    const rango = document.createRange();
    const objetivo = Math.max(0, Math.min(indice, leerCampo(campo).length));
    let recorrido = 0;
    let colocado = false;

    const recorrer = nodo => {
        if (colocado) return;

        if (nodo.nodeType === Node.TEXT_NODE) {
            const longitud = nodo.textContent.length;

            if (recorrido + longitud >= objetivo) {
                rango.setStart(nodo, objetivo - recorrido);
                colocado = true;
                return;
            }

            recorrido += longitud;
            return;
        }

        nodo.childNodes.forEach(recorrer);
    };

    campo.childNodes.forEach(recorrer);

    if (colocado) {
        rango.collapse(true);
    } else {
        rango.selectNodeContents(campo);
        rango.collapse(false);
    }

    const seleccion = window.getSelection();

    seleccion.removeAllRanges();
    seleccion.addRange(rango);
}

function escribirEnCampo(campo, valor, cursor) {
    campo.textContent = valor;
    campo.focus();
    colocarCursor(campo, cursor);

    // El resto de la aplicación reacciona a «input», igual que al teclear.
    campo.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Inserta en un campo concreto, en la posición del cursor.
 */
function insertarEnCampo(campo, texto, retroceso = 0) {
    const { inicio, fin } = seleccionDe(campo);
    const resultado = insertarTexto(leerCampo(campo), inicio, fin, texto);

    escribirEnCampo(campo, resultado.valor, resultado.cursor - retroceso);
}

function insertarEnExpresion(texto, retroceso = 0) {
    const campo = campoDeExpresion();

    if (campo) {
        insertarEnCampo(campo, texto, retroceso);
    }
}

function borrarEnCampo(campo) {
    const { inicio, fin } = seleccionDe(campo);
    const resultado = borrarAnterior(leerCampo(campo), inicio, fin);

    escribirEnCampo(campo, resultado.valor, resultado.cursor);
}

function borrarEnExpresion() {
    const campo = campoDeExpresion();

    if (campo) {
        borrarEnCampo(campo);
    }
}

const paletaMatematica = document.getElementById("paleta-matematica");

if (paletaMatematica) {
    // El botón no debe llevarse el foco: el cursor se queda en el campo.
    paletaMatematica.addEventListener("mousedown", event => {
        if (event.target.closest(".paleta-tecla")) {
            event.preventDefault();
        }
    });

    paletaMatematica.addEventListener("click", event => {
        const tecla = event.target.closest(".paleta-tecla");

        if (!tecla) return;

        if (tecla.hasAttribute("data-borrar")) {
            borrarEnExpresion();
            return;
        }

        insertarEnExpresion(
            tecla.dataset.insertar,
            Number(tecla.dataset.retroceso ?? 0)
        );
    });
}

/**
 * Mantiene la paleta pegada al borde inferior del área visible. Con el teclado
 * del sistema abierto, iOS desplaza el viewport visual y un elemento fijo se
 * quedaría fuera de la pantalla; `visualViewport` da la posición real.
 */
function ajustarPaleta() {
    if (!paletaMatematica) return;

    const vv = window.visualViewport;

    if (!vv) return;

    const alto = paletaMatematica.offsetHeight || 56;

    paletaMatematica.style.bottom = "auto";
    paletaMatematica.style.top = `${vv.offsetTop + vv.height - alto}px`;
    paletaMatematica.style.left = `${vv.offsetLeft}px`;
    paletaMatematica.style.width = `${vv.width}px`;
}

if (paletaMatematica) {
    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", ajustarPaleta);
        window.visualViewport.addEventListener("scroll", ajustarPaleta);
    }

    window.addEventListener("resize", ajustarPaleta);
    ajustarPaleta();
}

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
}

function showGraph() {
    configView.classList.add("hidden");
    graphView.classList.remove("hidden");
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

        // El teclado en pantalla de GeoGebra no tiene sentido aquí: las
        // funciones se escriben en la configuración, con la paleta matemática.
        showKeyboardOnFocus: false,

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
// INICIO
// --------------------------------------------------

renderFunctions();
