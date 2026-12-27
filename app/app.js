import {
    crearModelos,
    parametrosDeModelo,
    representarFunciones
} from "./src/main.js";
import { activarCAS } from "./src/geogebra/cas.js";
import { analizarDominio } from "./src/analisis/dominio.js";
import { analizarFronteras } from "./src/analisis/fronteras.js";
import { analizarAsintotas } from "./src/analisis/asintotas.js";
import { analizarCortes } from "./src/analisis/cortes.js";
import { analizarExtremos } from "./src/analisis/extremos.js";
import { analizarMonotonia } from "./src/analisis/monotonia.js";
import { analizarCurvatura } from "./src/analisis/curvatura.js";
import { analizarRecorrido } from "./src/analisis/recorrido.js";
import { analizarAgujeros } from "./src/analisis/agujeros.js";
import { analizarPeriodo } from "./src/analisis/periodo.js";
import {
    borrarAsintotasDibujadas,
    dibujarAsintotas
} from "./src/geogebra/asintotas.js";
import {
    borrarAgujerosDibujados,
    dibujarAgujeros
} from "./src/geogebra/agujeros.js";
import {
    borrarResaltado,
    resaltarAgujero,
    resaltarAsintotas,
    resaltarAsintotasEnFamilia,
    resaltarDominio,
    resaltarPuntos,
    resaltarRecorrido,
    resaltarTramos
} from "./src/geogebra/resaltado.js";
import { lineasDeFronteras } from "./src/presentacion/fronteras.js";
import { lineasDeAsintotas } from "./src/presentacion/asintotas.js";
import { lineasDeCortes } from "./src/presentacion/cortes.js";
import { lineasDeExtremos } from "./src/presentacion/extremos.js";
import { lineasDeMonotonia } from "./src/presentacion/monotonia.js";
import { lineasDeCurvatura } from "./src/presentacion/curvatura.js";
import { lineasDeRecorrido } from "./src/presentacion/recorrido.js";
import { lineasDeAgujeros } from "./src/presentacion/agujeros.js";
import { lineasDePeriodo } from "./src/presentacion/periodo.js";
import { lineasDeDominio } from "./src/presentacion/dominio.js";
import { textoLeyenda } from "./src/geogebra/latex.js";
import { borrarAnterior, insertarTexto } from "./src/presentacion/insercion.js";
import { detectarDispositivo } from "./src/dispositivo.js";
import { leerValores } from "./src/geogebra/deslizadores.js";
import { lineaParametros } from "./src/presentacion/parametros.js";
import { colorFuncion } from "./src/geogebra/leyenda.js";
import { atenuarFunciones } from "./src/escenaFunciones.js";
import {
    colorCSS,
    estilosDeBotonSeleccionado
} from "./src/presentacion/selectorFunciones.js";

const configView = document.getElementById("config-view");
const graphView = document.getElementById("graph-view");
const functionsContainer = document.getElementById("functions-container");
const countSelector = document.getElementById("function-count");
const panelAnalisis = document.getElementById("analysis-panel");
const botonAnalisis = document.getElementById("toggle-analysis");
const selectorFunciones = document.getElementById("analysis-function-selector");
const encabezadoPanel = document.querySelector("[data-analysis-heading]");

// --------------------------------------------------
// DISPOSITIVO
// --------------------------------------------------

/**
 * iPhone e iPad escriben con la paleta matemática y bloquean el teclado del
 * sistema. iPadOS se presenta como «Macintosh» en el UA y conserva puntos
 * táctiles; un Mac de escritorio no tiene ninguno. En un Mac el teclado físico
 * basta, así que la paleta se oculta.
 */
const dispositivo = detectarDispositivo({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints
});

const esIOS = dispositivo.esIOS;

if (!dispositivo.esMac) {
    document.documentElement.classList.add("con-paleta");
}

let functions = [createFunction(1)];
let appletCreated = false;
let apiGeoGebra = null;
let modelosActuales = [];

// Función analizada en el panel (su `id` entre las representadas).
let idAnalizada = 1;

// Línea del panel cuyo punto está señalado en la gráfica (o null).
let lineaResaltada = null;

// Estado del análisis dinámico con parámetros.
let unidadAngularPanel = null;
let nombresParametrosPanel = [];
let ultimosValoresPanel = new Map();
let temporizadorParametros = null;
let generacionAnalisis = 0;

// --------------------------------------------------
// MODELO DE DATOS
// --------------------------------------------------

function createFunction(id) {
    return {
        id,
        type: "normal",
        expression: "",
        pieces: [createPiece()]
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

function textoDeCampo(valor) {
    return typeof valor === "string" ? valor : "";
}

function renderFunctions() {
    // Recupera valores corruptos de sesiones anteriores (por ejemplo, un
    // booleano false que llegó a un límite de tramo).
    functions.forEach(func => {
        func.pieces.forEach(piece => {
            piece.expression = textoDeCampo(piece.expression);
            piece.lower = textoDeCampo(piece.lower);
            piece.upper = textoDeCampo(piece.upper);
        });
    });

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
                            ${esIOS ? 'inputmode="none"' : ""}
                            ${esIOS ? "readonly" : ""}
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
                    ${esIOS ? 'inputmode="none"' : ""}
                    ${esIOS ? "readonly" : ""}
                    data-function="${func.id}"
                    data-piece="${index}"
                    placeholder="Ejemplo: x^2 + 1"
                    value="${escapeHTML(textoDeCampo(piece.expression))}"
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
                            ${esIOS ? 'inputmode="none"' : ""}
                            ${esIOS ? "readonly" : ""}
                            aria-label="Límite inferior"
                            data-field="lower"
                            data-function="${func.id}"
                            data-piece="${index}"
                            placeholder="Ejemplo: -2"
                            value="${escapeHTML(textoDeCampo(piece.lower))}"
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
                            ${esIOS ? 'inputmode="none"' : ""}
                            ${esIOS ? "readonly" : ""}
                            aria-label="Límite superior"
                            data-field="upper"
                            data-function="${func.id}"
                            data-piece="${index}"
                            placeholder="Ejemplo: 2"
                            value="${escapeHTML(textoDeCampo(piece.upper))}"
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

    // Datos de los tramos: solo las casillas de los extremos del intervalo.
    // Los campos de texto de los límites también llevan data-piece/data-field,
    // pero su valor se actualiza en «input»; aquí solo cuentan las casillas.
    if (element.type === "checkbox" && element.dataset.piece !== undefined) {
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

    // Intro representa las funciones, igual que el botón «Representar
    // funciones». Se comprueba antes del filtro de `readonly` para que funcione
    // también en el iPad con teclado físico, donde los campos son `readonly`
    // y se escriben con la paleta.
    if (event.key === "Enter" && !event.isComposing
        && esCampoDeExpresion(campo)) {
        event.preventDefault();
        representarConfiguracion();
        return;
    }

    // En iOS los campos son `readonly` para que no aparezca el teclado del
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

// En iOS el teclado del sistema está desactivado: si el navegador deja el
// cursor al principio del campo, se coloca al final para seguir escribiendo con
// la paleta.

functionsContainer.addEventListener("focusin", event => {
    const campo = event.target;

    if (campo.classList.contains("expression-input")
        || campo.classList.contains("interval-input")) {
        ultimoCampoExpresion = campo;

        if (esIOS && campo.value !== ""
            && campo.selectionStart === 0 && campo.selectionEnd === 0) {
            campo.setSelectionRange(campo.value.length, campo.value.length);
        }

        actualizarCursor(campo);

        // Con la paleta abierta, el campo recién enfocado no debe quedar
        // detrás de ella. `nearest` no mueve nada si ya está visible.
        if (esIOS) {
            campo.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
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
 * La paleta es fija y tapa el final de la configuración. `#config-view` reserva
 * su alto real en `--alto-paleta`, que cambia con el diseño (cada teclado tiene
 * sus filas), al girar o al redimensionar.
 */
function ajustarAltoPaleta() {
    if (!paletaMatematica) return;

    const alto = paletaMatematica.offsetHeight;

    document.documentElement.style.setProperty("--alto-paleta", `${alto}px`);
}

/**
 * Mide la paleta cuando cambia su caja (por ejemplo al pasar de un teclado de
 * tres filas a otro de cuatro).
 */
function vigilarAltoPaleta() {
    if (!paletaMatematica || typeof ResizeObserver !== "function") {
        return;
    }

    const observador = new ResizeObserver(() => ajustarAltoPaleta());

    observador.observe(paletaMatematica);
}

/**
 * Muestra las filas de teclas del diseño elegido (123, abc o fn).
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

    ajustarAltoPaleta();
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

        // Tecla «Representar» de la paleta: hace lo mismo que el botón
        // «Representar funciones».
        if (boton.hasAttribute("data-representar")) {
            representarConfiguracion();
            return;
        }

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

/**
 * Campo en el que se escribe una expresión o un límite: la expresión de una
 * función, la de un tramo (que comparte la clase `expression-input`) y los
 * límites del intervalo.
 */
function esCampoDeExpresion(elemento) {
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
    if (!esIOS || !esCampoDeExpresion(campo)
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
    generacionAnalisis += 1;
    clearTimeout(temporizadorParametros);
    temporizadorParametros = null;
    nombresParametrosPanel = [];
    ultimosValoresPanel = new Map();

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

        prepararAnalisisParametros(apiGeoGebra, informe.unidadAngular);
        atenuarFuncionesAnalizada();

        const analizada = funcionAnalizada();

        if (analizada) {
            analizarFuncionActual(
                apiGeoGebra,
                analizada.modelo,
                informe.unidadAngular
            );
        }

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
// ANÁLISIS DINÁMICO DE LOS PARÁMETROS
// --------------------------------------------------

/**
 * Función analizada: la elegida en el selector del panel o, si ya no existe
 * (cambió el número de funciones), la primera. Deja `idAnalizada` apuntando a
 * la que devuelve, para que los módulos consulten su etiqueta `f_${id}`.
 */
function funcionAnalizada() {
    const analizada = modelosActuales.find(({ id }) => id === idAnalizada)
        ?? modelosActuales[0]
        ?? null;

    if (analizada) {
        idAnalizada = analizada.id;
    }

    return analizada;
}

/**
 * Nombre y color con los que señalar en la gráfica la función analizada: el
 * color es el de su curva en la escena (`colorFuncion` se asigna por posición
 * del modelo en `modelosActuales`).
 */
function colorDeFuncionAnalizada() {
    const indice = modelosActuales.findIndex(({ id }) => id === idAnalizada);

    return colorFuncion(indice < 0 ? 0 : indice);
}

/** Opciones de resaltado (`nombre` y `color`) de la función analizada. */
function opcionesDeResaltado() {
    return {
        nombre: `f_${idAnalizada}`,
        color: colorDeFuncionAnalizada()
    };
}

/**
 * Atenúa las curvas de las funciones que no se analizan y realza la analizada
 * (su color normal y algo más gruesa). Se llama al construir la escena y al
 * cambiar de función en el selector.
 */
function atenuarFuncionesAnalizada() {
    if (!apiGeoGebra) {
        return;
    }

    const { advertencias } = atenuarFunciones(apiGeoGebra, modelosActuales, idAnalizada);

    if (advertencias.length > 0) {
        console.warn("Advertencias al atenuar las funciones:", advertencias);
    }
}

/** Etiqueta de un botón del selector: `f₁`, `f₂`… (subíndice Unicode). */
function etiquetaDeFuncion(id) {
    const subindices = "₀₁₂₃₄₅₆₇₈₉";

    const texto = String(id)
        .split("")
        .map(digito => subindices[Number(digito)] ?? digito)
        .join("");

    return `f${texto}`;
}

/**
 * Pinta el selector de función del panel (`f₁`, `f₂`…): solo se muestra si hay
 * más de una función representada. El botón de la analizada queda seleccionado
 * y el encabezado del panel la nombra.
 */
function renderSelectorFunciones() {
    if (encabezadoPanel) {
        encabezadoPanel.textContent = `Análisis de la función ${idAnalizada}`;
    }

    if (!selectorFunciones) {
        return;
    }

    selectorFunciones.innerHTML = "";
    selectorFunciones.hidden = modelosActuales.length <= 1;

    if (selectorFunciones.hidden) {
        return;
    }

    modelosActuales.forEach(({ id }, indice) => {
        const boton = document.createElement("button");
        const color = colorFuncion(indice);
        const analizada = id === idAnalizada;

        boton.type = "button";
        boton.dataset.funcion = String(id);
        boton.textContent = etiquetaDeFuncion(id);
        // Pista del color de su curva en todos los botones (borde inferior).
        boton.style.borderBottomColor = colorCSS(color);
        boton.classList.toggle("selected", analizada);
        boton.setAttribute("aria-pressed", String(analizada));

        if (analizada) {
            const estilos = estilosDeBotonSeleccionado(color);

            boton.style.backgroundColor = estilos.fondo;
            boton.style.borderColor = estilos.fondo;
            boton.style.color = estilos.texto;
        }

        selectorFunciones.appendChild(boton);
    });
}

/**
 * Cambia la función analizada: limpia el resaltado, re-prepara los parámetros
 * de la nueva función (sus deslizadores) y vuelve a lanzar su análisis.
 */
function seleccionarFuncion(id) {
    if (!modelosActuales.some(({ id: actual }) => actual === id)) {
        return;
    }

    idAnalizada = id;
    quitarResaltado();
    renderSelectorFunciones();

    const analizada = funcionAnalizada();

    if (!apiGeoGebra || !analizada) {
        return;
    }

    atenuarFuncionesAnalizada();
    prepararAnalisisParametros(apiGeoGebra, unidadAngularPanel ?? undefined);
    analizarFuncionActual(apiGeoGebra, analizada.modelo, unidadAngularPanel ?? undefined);
}

if (selectorFunciones) {
    selectorFunciones.addEventListener("click", event => {
        const boton = event.target.closest("button[data-funcion]");

        if (!boton) return;

        const id = Number(boton.dataset.funcion);

        if (id !== idAnalizada) {
            seleccionarFuncion(id);
        }
    });
}

/**
 * Prepara la escucha de los parámetros de la función que analiza el panel.
 *
 * Se registra un listener por deslizador. GeoGebra los desregistra solo cuando
 * el objeto se elimina o se limpia la construcción (`newConstruction()`), así
 * que una reconstrucción no acumula escuchas.
 */
function prepararAnalisisParametros(api, unidadAngular) {
    const modelo = funcionAnalizada()?.modelo;

    generacionAnalisis += 1;
    clearTimeout(temporizadorParametros);
    temporizadorParametros = null;

    unidadAngularPanel = unidadAngular ?? null;
    nombresParametrosPanel = modelo
        ? [...new Set(parametrosDeModelo(modelo).map(parametro => parametro.nombre))]
        : [];
    ultimosValoresPanel = new Map();

    if (typeof api?.registerObjectUpdateListener !== "function") {
        console.warn(
            "El applet no ofrece registerObjectUpdateListener: el panel no se actualizará con los deslizadores."
        );
        return;
    }

    nombresParametrosPanel.forEach(nombre => {
        try {
            api.registerObjectUpdateListener(nombre, manejarCambioParametro);
        } catch (error) {
            console.warn(
                `No se pudo escuchar el parámetro «${nombre}».`,
                error
            );
        }
    });
}

/** Espera tras el último cambio antes de volver a consultar el CAS. */
const ESPERA_PARAMETROS = 250;

function manejarCambioParametro() {
    if (!apiGeoGebra || modelosActuales.length === 0) return;

    const generacion = generacionAnalisis;

    clearTimeout(temporizadorParametros);
    temporizadorParametros = setTimeout(() => {
        temporizadorParametros = null;

        if (generacion !== generacionAnalisis) return;

        refrescarAnalisis();
    }, ESPERA_PARAMETROS);
}

function mismosValores(actuales, anteriores) {
    if (actuales.size !== anteriores.size) return false;

    for (const [nombre, valor] of actuales) {
        const previo = anteriores.get(nombre);

        if (!Number.isFinite(previo) || Math.abs(previo - valor) > 1e-9) {
            return false;
        }
    }

    return true;
}

function lineasDeParametros(valores, faltantes) {
    const lineas = [];

    if (faltantes.length > 0) {
        lineas.push(`No se pudo leer el valor de: ${faltantes.join(", ")}.`);
    }

    const linea = lineaParametros(valores);

    if (linea !== null) {
        lineas.push(linea);
    }

    return lineas;
}

/**
 * Calcula las fronteras y las convierte en líneas. Un fallo de los límites no
 * debe vaciar el dominio: se devuelve una línea de aviso.
 */
function lineasDeFronterasSeguras(api, modelo, unidadAngular) {
    try {
        const informe = analizarFronteras(api, modelo, {
            unidadAngular,
            id: idAnalizada
        });

        return lineasDeFronteras(informe);
    } catch (error) {
        console.error("No se pudieron analizar las fronteras:", error);

        return ["Fronteras: error al consultar el CAS."];
    }
}

/**
 * Analiza los cortes con los ejes y devuelve el informe y sus líneas. Un fallo
 * no debe vaciar el resto del análisis: se devuelve una línea de aviso.
 */
function analizarCortesSeguro(api, modelo) {
    try {
        const informe = analizarCortes(api, modelo, { id: idAnalizada });

        return { informe, lineas: lineasDeCortes(informe) };
    } catch (error) {
        console.error("No se pudieron analizar los cortes con los ejes:", error);

        return { informe: null, lineas: ["Cortes: error al consultar el CAS."] };
    }
}

/**
 * Analiza los extremos y devuelve el informe y sus líneas. Un fallo no debe
 * vaciar el resto del análisis: se devuelve una línea de aviso.
 */
function analizarExtremosSeguro(api, modelo) {
    try {
        const informe = analizarExtremos(api, modelo, { id: idAnalizada });

        return { informe, lineas: lineasDeExtremos(informe) };
    } catch (error) {
        console.error("No se pudieron analizar los extremos:", error);

        return { informe: null, lineas: ["Extremos: error al consultar el CAS."] };
    }
}

/**
 * Calcula la monotonía y la convierte en líneas del panel. Un fallo no debe
 * vaciar el resto del análisis: se devuelve una línea de aviso.
 */
function lineasDeMonotoniaSeguras(api, modelo, informeDominio, informePeriodo) {
    try {
        const informe = analizarMonotonia(api, modelo, {
            id: idAnalizada,
            informePeriodo,
            informeDominio
        });

        return lineasDeMonotonia(informe);
    } catch (error) {
        console.error("No se pudo analizar la monotonía:", error);

        return ["Monotonía: error al consultar el CAS."];
    }
}

/**
 * Analiza la curvatura y devuelve el informe y sus líneas. Un fallo no debe
 * vaciar el resto del análisis: se devuelve una línea de aviso.
 */
function analizarCurvaturaSeguro(api, modelo, informeDominio, informePeriodo) {
    try {
        const informe = analizarCurvatura(api, modelo, {
            id: idAnalizada,
            informePeriodo,
            informeDominio
        });

        return { informe, lineas: lineasDeCurvatura(informe) };
    } catch (error) {
        console.error("No se pudo analizar la curvatura:", error);

        return { informe: null, lineas: ["Curvatura: error al consultar el CAS."] };
    }
}

/**
 * Calcula el recorrido y lo convierte en líneas del panel. Necesita el informe
 * del dominio (intervalos), el de los extremos (valores interiores) y el del
 * periodo (para las funciones periódicas, cuya imagen es la de una vuelta). Un
 * fallo no debe vaciar el resto del análisis: se devuelve una línea de aviso.
 */
function analizarRecorridoSeguro(api, modelo, informeDominio, informeExtremos, informePeriodo) {
    try {
        const informe = analizarRecorrido(api, modelo, {
            id: idAnalizada,
            unidadAngular: unidadAngularPanel ?? undefined,
            informeDominio,
            informeExtremos,
            informePeriodo
        });

        return lineasDeRecorrido(informe);
    } catch (error) {
        console.error("No se pudo analizar el recorrido:", error);

        return ["Recorrido: error al consultar el CAS."];
    }
}

/**
 * Analiza los agujeros (discontinuidades evitables), los dibuja en la vista
 * gráfica y devuelve sus líneas del panel. Un fallo borra los marcadores y no
 * rompe el resto del análisis.
 */
function analizarAgujerosActuales(api, modelo, informeDominio, informePeriodo) {
    try {
        const informe = analizarAgujeros(api, modelo, {
            id: idAnalizada,
            informeDominio,
            informePeriodo
        });
        const dibujo = dibujarAgujeros(api, informe, {
            color: colorDeFuncionAnalizada()
        });

        if (dibujo.advertencias.length > 0) {
            console.warn("Advertencias al dibujar los agujeros:", dibujo.advertencias);
        }

        return lineasDeAgujeros(informe);
    } catch (error) {
        console.error("No se pudieron analizar los agujeros:", error);
        borrarAgujerosDibujados(api);

        return [];
    }
}

/**
 * Calcula el periodo y lo convierte en líneas del panel. Solo se muestra si se
 * ha hallado un periodo (las no periódicas no añaden ruido). Devuelve el
 * informe y sus líneas: el recorrido de las funciones periódicas necesita el
 * periodo. Un fallo no rompe el resto del análisis.
 */
function analizarPeriodoSeguro(api, modelo, unidadAngular) {
    try {
        const informe = analizarPeriodo(api, modelo, { id: idAnalizada, unidadAngular });

        return { informe, lineas: lineasDePeriodo(informe) };
    } catch (error) {
        console.error("No se pudo analizar el periodo:", error);

        return { informe: null, lineas: [] };
    }
}

/**
 * Calcula las asíntotas, las dibuja en la vista gráfica y las convierte en
 * líneas del panel. Un fallo no debe vaciar el resto del análisis: se borran
 * las rectas anteriores y se devuelve una línea de aviso.
 */
function lineasDeAsintotasSeguras(api, modelo, unidadAngular, informeDominio) {
    try {
        const informe = analizarAsintotas(api, modelo, {
            unidadAngular,
            id: idAnalizada,
            informeDominio
        });
        const dibujo = dibujarAsintotas(api, informe);

        if (dibujo.advertencias.length > 0) {
            console.warn("Advertencias al dibujar las asíntotas:", dibujo.advertencias);
        }

        return lineasDeAsintotas(informe);
    } catch (error) {
        console.error("No se pudieron analizar las asíntotas:", error);
        borrarAsintotasDibujadas(api);

        return ["Asíntotas: error al consultar el CAS."];
    }
}

/**
 * Recalcula el dominio, las fronteras y las asíntotas con los valores
 * actuales de los deslizadores.
 *
 * El CAS resuelve los parámetros con su valor vigente (comprobado: `Solve` con
 * un deslizador devuelve la condición numérica), así que basta con repetir la
 * consulta. No se sustituye nada en JavaScript ni se inventa ningún valor.
 */
function refrescarAnalisis() {
    const api = apiGeoGebra;
    const modelo = funcionAnalizada()?.modelo;

    if (!api || !modelo) return;

    const { valores, faltantes } = leerValores(api, nombresParametrosPanel);

    if (faltantes.length === 0 && mismosValores(valores, ultimosValoresPanel)) {
        return;
    }

    ultimosValoresPanel = valores;

    try {
        // El periodo va antes que el dominio: el dominio de una función
        // periódica se presenta como vuelta y necesita el periodo.
        const periodo = analizarPeriodoSeguro(api, modelo, unidadAngularPanel);
        const informe = analizarDominio(api, modelo, {
            unidadAngular: unidadAngularPanel,
            informePeriodo: periodo.informe
        });
        const lineasFronteras = lineasDeFronterasSeguras(
            api,
            modelo,
            unidadAngularPanel
        );
        const lineasAsintotas = lineasDeAsintotasSeguras(
            api,
            modelo,
            unidadAngularPanel,
            informe
        );
        const cortes = analizarCortesSeguro(api, modelo);
        const extremos = analizarExtremosSeguro(api, modelo);
        const lineasMonotonia = lineasDeMonotoniaSeguras(
            api,
            modelo,
            informe,
            periodo.informe
        );
        const curvatura = analizarCurvaturaSeguro(
            api,
            modelo,
            informe,
            periodo.informe
        );
        const lineasRecorrido = analizarRecorridoSeguro(
            api,
            modelo,
            informe,
            extremos.informe,
            periodo.informe
        );
        const lineasAgujeros = analizarAgujerosActuales(api, modelo, informe, periodo.informe);

        mostrarAnalisis(
            [
                ...lineasDeParametros(valores, faltantes),
                ...lineasDeDominio(informe),
                ...lineasRecorrido,
                ...lineasAgujeros,
                ...periodo.lineas,
                ...cortes.lineas,
                ...extremos.lineas,
                ...lineasMonotonia,
                ...curvatura.lineas,
                ...lineasFronteras,
                ...lineasAsintotas
            ],
            tituloDeFuncion(modelo, idAnalizada)
        );
    } catch (error) {
        console.error("No se pudo actualizar el análisis:", error);

        mostrarAnalisis(
            [
                ...lineasDeParametros(valores, faltantes),
                "Análisis: error al consultar el CAS."
            ],
            tituloDeFuncion(modelo, idAnalizada)
        );
    }
}

// --------------------------------------------------
// ANÁLISIS DE LA FUNCIÓN
// --------------------------------------------------

/**
 * Calcula el dominio, las fronteras y las asíntotas de f_1 con el CAS y los
 * muestra en el panel junto a la gráfica.
 *
 * Un fallo del CAS no interrumpe la representación: solo deja sin datos la
 * parte afectada, como exige el protocolo de la etapa 3.
 */
async function analizarFuncionActual(api, modelo, unidadAngular) {
    const titulo = tituloDeFuncion(modelo, idAnalizada);
    const { valores, faltantes } = leerValores(api, nombresParametrosPanel);
    const lineasParametros = lineasDeParametros(valores, faltantes);

    ultimosValoresPanel = valores;

    mostrarAnalisis(
        [...lineasParametros, "Calculando el análisis…"],
        titulo
    );

    if (!modelo) {
        mostrarAnalisis([]);
        return;
    }

    let activo = await activarCAS(api);

    if (!activo) {
        // En el primer arranque, el applet puede tardar más que el margen
        // inicial en habilitar la vista CAS. Se reintenta una vez antes de
        // dejar el panel sin datos.
        await new Promise(resolver => setTimeout(resolver, 1000));
        activo = await activarCAS(api);
    }

    soltarFocoDelApplet();

    if (!activo) {
        mostrarAnalisis(
            [...lineasParametros, "Análisis: sin datos (el CAS no responde)."],
            titulo
        );
        return;
    }

    try {
        // El periodo va antes que el dominio: el dominio de una función
        // periódica se presenta como vuelta y necesita el periodo.
        const periodo = analizarPeriodoSeguro(api, modelo, unidadAngular);
        const informe = analizarDominio(api, modelo, {
            unidadAngular,
            informePeriodo: periodo.informe
        });
        const lineasFronteras = lineasDeFronterasSeguras(
            api,
            modelo,
            unidadAngular
        );
        const lineasAsintotas = lineasDeAsintotasSeguras(
            api,
            modelo,
            unidadAngular,
            informe
        );
        const cortes = analizarCortesSeguro(api, modelo);
        const extremos = analizarExtremosSeguro(api, modelo);
        const lineasMonotonia = lineasDeMonotoniaSeguras(
            api,
            modelo,
            informe,
            periodo.informe
        );
        const curvatura = analizarCurvaturaSeguro(
            api,
            modelo,
            informe,
            periodo.informe
        );
        const lineasRecorrido = analizarRecorridoSeguro(
            api,
            modelo,
            informe,
            extremos.informe,
            periodo.informe
        );
        const lineasAgujeros = analizarAgujerosActuales(api, modelo, informe, periodo.informe);

        console.log("Análisis del dominio:", informe);

        if (informe.advertencias.length > 0) {
            console.warn("Advertencias del dominio:", informe.advertencias);
        }

        mostrarAnalisis(
            [
                ...lineasParametros,
                ...lineasDeDominio(informe),
                ...lineasRecorrido,
                ...lineasAgujeros,
                ...periodo.lineas,
                ...cortes.lineas,
                ...extremos.lineas,
                ...lineasMonotonia,
                ...curvatura.lineas,
                ...lineasFronteras,
                ...lineasAsintotas
            ],
            titulo
        );
    } catch (error) {
        console.error(error);
        mostrarAnalisis(
            [...lineasParametros, "Análisis: error al consultar el CAS."],
            titulo
        );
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
function tituloDeFuncion(modelo, id = 1) {
    if (!modelo) {
        return { latex: "", texto: "" };
    }

    return {
        latex: textoLeyenda(modelo, id),
        texto: textoPlanoDeFuncion(modelo, id)
    };
}

function textoPlanoDeFuncion(modelo, id = 1) {
    const nombre = `f_${id}`;

    if (modelo.tipo === "normal") {
        return `${nombre}(x) = ${modelo.expresion.textoOriginal}`;
    }

    const tramos = modelo.tramos
        .map(tramo => tramo.expresion.textoOriginal)
        .join("; ");

    return `${nombre}(x) = {${tramos}}`;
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

/**
 * Quita la marca de la línea activa y borra el resaltado de la gráfica.
 */
function quitarResaltado() {
    if (apiGeoGebra) {
        borrarResaltado(apiGeoGebra);
    }

    if (lineaResaltada) {
        lineaResaltada.classList.remove("analysis-line--activa");
        lineaResaltada.setAttribute("aria-pressed", "false");
    }

    lineaResaltada = null;
}

/**
 * Al pulsar en una línea del panel con `puntos`, `tramos` o `asintotas`: la
 * señala en la gráfica (los puntos, el trazo más grueso de la curva o la
 * asíntota destacada); si ya era la línea activa, quita el resaltado.
 */
function alPulsarLinea(parrafo, linea) {
    if (!apiGeoGebra) {
        return;
    }

    if (lineaResaltada === parrafo) {
        quitarResaltado();
        return;
    }

    const tienePuntos = Array.isArray(linea.puntos) && linea.puntos.length > 0;
    const tieneTramos = Array.isArray(linea.tramos) && linea.tramos.length > 0;

    let resultado;

    if (tienePuntos) {
        resultado = resaltarPuntos(apiGeoGebra, linea.puntos, opcionesDeResaltado());
    } else if (tieneTramos) {
        resultado = resaltarTramos(apiGeoGebra, linea.tramos, opcionesDeResaltado());
    } else if (Array.isArray(linea.asintotas) && linea.asintotas.length > 0) {
        resultado = resaltarAsintotas(apiGeoGebra, linea.asintotas);
    } else if (typeof linea.asintotasFamilia === "string"
        && linea.asintotasFamilia !== "") {
        resultado = resaltarAsintotasEnFamilia(apiGeoGebra, linea.asintotasFamilia);
    } else if (typeof linea.agujero === "number") {
        resultado = resaltarAgujero(apiGeoGebra, linea.agujero);
    } else if (esEstructura(linea.dominio)) {
        resultado = resaltarDominio(apiGeoGebra, linea.dominio);
    } else {
        resultado = resaltarRecorrido(apiGeoGebra, linea.recorrido);
    }

    if (resultado.advertencias.length > 0) {
        console.warn("Advertencias al resaltar la línea:", resultado.advertencias);
    }

    if (resultado.etiquetas.length === 0) {
        quitarResaltado();
        return;
    }

    if (lineaResaltada) {
        lineaResaltada.classList.remove("analysis-line--activa");
        lineaResaltada.setAttribute("aria-pressed", "false");
    }

    parrafo.classList.add("analysis-line--activa");
    parrafo.setAttribute("aria-pressed", "true");
    lineaResaltada = parrafo;
}

/**
 * Indica si un campo es una estructura de conjunto (dominio o recorrido) que
 * se puede resaltar sobre un eje.
 */
function esEstructura(estructura) {
    return estructura !== null && typeof estructura === "object";
}

/**
 * Indica si una línea del panel se puede señalar en la gráfica: lleva puntos
 * (cortes con los ejes, extremos, puntos de inflexión), tramos (intervalos de
 * monotonía o curvatura), asíntotas (los rótulos de las rectas dibujadas), una
 * familia de asíntotas verticales (`asintotasFamilia`), un agujero (`agujero`:
 * su índice en el informe) o una estructura de dominio o recorrido.
 */
function tieneResaltado(linea) {
    const puntos = Array.isArray(linea.puntos) ? linea.puntos : [];
    const tramos = Array.isArray(linea.tramos) ? linea.tramos : [];
    const asintotas = Array.isArray(linea.asintotas) ? linea.asintotas : [];
    const familia = typeof linea.asintotasFamilia === "string"
        && linea.asintotasFamilia !== "";

    return puntos.length > 0 || tramos.length > 0 || asintotas.length > 0
        || familia || typeof linea.agujero === "number"
        || esEstructura(linea.dominio) || esEstructura(linea.recorrido);
}

function mostrarAnalisis(lineas, titulo = null) {
    const contenedor = document.querySelector("[data-analysis-result]");
    const encabezado = document.querySelector("[data-analysis-title]");

    if (encabezado) {
        dibujarTitulo(encabezado, titulo);
    }

    if (!contenedor) return;

    contenedor.innerHTML = "";
    quitarResaltado();

    lineas.forEach(linea => {
        const parrafo = document.createElement("p");
        const objeto = linea !== null && typeof linea === "object";

        parrafo.className = "analysis-line";

        // Las líneas hijas de una cabecera (`Monotonía en (0, 2π):`)
        // van indentadas.
        if (objeto && linea.sangria) {
            parrafo.classList.add("analysis-line--sangria");
        }

        if (objeto && linea.html !== undefined) {
            parrafo.innerHTML = linea.html;
        } else if (objeto && typeof linea.latex === "string") {
            const html = latexAHtml(linea.latex);

            if (html === null) {
                parrafo.textContent = linea.texto ?? "";
            } else {
                parrafo.innerHTML = `<span class="conjunto">${html}</span>`;
            }
        } else if (objeto && typeof linea.texto === "string") {
            parrafo.textContent = linea.texto;
        } else {
            parrafo.textContent = linea;
        }

        // Línea con puntos o tramos señalables (cortes con los ejes, extremos,
        // inflexión, monotonía y curvatura): al pulsarla se marcan en la gráfica.
        if (objeto && tieneResaltado(linea)) {
            parrafo.classList.add("analysis-line--clicable");
            parrafo.setAttribute("role", "button");
            parrafo.setAttribute("tabindex", "0");
            parrafo.setAttribute("aria-pressed", "false");

            parrafo.addEventListener("click", () => alPulsarLinea(parrafo, linea));
            parrafo.addEventListener("keydown", evento => {
                if (evento.key === "Enter" || evento.key === " ") {
                    evento.preventDefault();
                    alPulsarLinea(parrafo, linea);
                }
            });
        }

        contenedor.appendChild(parrafo);
    });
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

    if (!modelosActuales.some(({ id }) => id === idAnalizada)) {
        idAnalizada = modelosActuales[0]?.id ?? 1;
    }

    renderSelectorFunciones();
    renderMessages([]);
    showGraph();

    if (!appletCreated) {
        initializeGeoGebra();
        return;
    }

    construirEscenaActual();
}

// --------------------------------------------------
// CAMPOS DEL APPLET EN iOS
// --------------------------------------------------

/**
 * iOS abre el teclado del sistema en cuanto un campo de texto recibe el foco.
 * GeoGebra tiene campos propios (la entrada del CAS, que se enciende con
 * `setPerspective("C")`, o su barra de entrada) que no se usan en esta
 * aplicación: al recibir el foco abrían el teclado encima de la gráfica y el
 * foco se quedaba dentro del applet, así que no había forma de cerrarlo.
 *
 * En iOS se marcan como `readonly`: es la única garantía comprobada de que no
 * aparezca el teclado, también en un iPad con teclado o trackpad. En un Mac de
 * escritorio no se toca nada.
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
    if (!esIOS || !raiz) return;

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
    if (!esIOS) return;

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
    if (!esIOS || !contenedor) return;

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
// ALTO DE LA VISTA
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

// --------------------------------------------------
// INICIO
// --------------------------------------------------

renderFunctions();
ajustarAltoPrincipal();
ajustarAltoPaleta();
vigilarAltoPaleta();

window.addEventListener("resize", ajustarAltoPrincipal);
window.addEventListener("resize", ajustarAltoPaleta);
window.addEventListener("orientationchange", ajustarAltoPrincipal);
window.addEventListener("orientationchange", ajustarAltoPaleta);
window.addEventListener("load", ajustarAltoPaleta);

