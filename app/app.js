import {
    crearModelos,
    reconstruirEscena,
    representarFunciones
} from "./src/main.js";

const configView = document.getElementById("config-view");
const graphView = document.getElementById("graph-view");
const functionsContainer = document.getElementById("functions-container");
const countSelector = document.getElementById("function-count");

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

                    <input
                        id="expression-${func.id}"
                        class="expression-input"
                        type="text"
                        data-function="${func.id}"
                        placeholder="Ejemplo: (x^2 - 1)/(x - 1)"
                        value="${escapeHTML(func.expression)}"
                    >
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
                        El análisis matemático se incorporará en la siguiente etapa.
                    </p>
                </div>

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

            <label class="field-label">
                Expresión

                <button type="button"
                    class="help-button"
                    data-help
                    title="Ayuda de escritura">
                    i
                </button>
            </label>

            <input
                class="expression-input piece-expression"
                type="text"
                data-function="${func.id}"
                data-piece="${index}"
                placeholder="Ejemplo: x^2 + 1"
                value="${escapeHTML(piece.expression)}"
            >

            <div class="interval-fields">

                <div>
                    <label class="field-label">
                        Límite inferior
                    </label>

                    <div class="infinity-controls">
                        <input
                            class="interval-input"
                            type="text"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}"
                            placeholder="Ejemplo: -2"
                            value="${escapeHTML(piece.lower)}"
                        >

                        <button type="button"
                            class="infinity-button"
                            data-infinity="-∞"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}">
                            −∞
                        </button>

                        <button type="button"
                            class="infinity-button"
                            data-infinity="+∞"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}">
                            +∞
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
                            data-field="upper"
                            data-function="${func.id}"
                            data-piece="${index}"
                            placeholder="Ejemplo: 2"
                            value="${escapeHTML(piece.upper)}"
                        >

                        <button type="button"
                            class="infinity-button"
                            data-infinity="-∞"
                            data-field="upper"
                            data-function="${func.id}"
                            data-piece="${index}">
                            −∞
                        </button>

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

    // Datos de los tramos
    if (element.dataset.piece !== undefined) {
        const piece = func.pieces[Number(element.dataset.piece)];

        if (!piece) return;

        const field = element.dataset.field;

        if (field) {
            piece[field] = element.type === "checkbox"
                ? element.checked
                : element.value;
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
        language: "es",

        // Solo la vista gráfica. Los valores de este parámetro son los del
        // comando SetPerspective: "G" = vista gráfica.
        perspective: "G",

        appletOnLoad: function (api) {
            apiGeoGebra = api;
            window.ggbApi = api;

            window.reconstruirEscena = () => {
                return reconstruirEscena(api);
            };

            console.log("GeoGebra Classic cargado correctamente.");
            console.log("Versión:", api.getVersion());

            construirEscenaActual();
        }
    };

    const applet = new GGBApplet(parameters, true);
    applet.inject("geogebra-container");
}

// --------------------------------------------------
// BOTONES PRINCIPALES
// --------------------------------------------------

document.getElementById("show-graph").addEventListener(
    "click",
    representarConfiguracion
);

document.getElementById("back-to-config").addEventListener(
    "click",
    showConfiguration
);

// --------------------------------------------------
// INICIO
// --------------------------------------------------

renderFunctions();
