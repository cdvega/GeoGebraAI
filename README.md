# GeoGebraAI

> **Nombre visible de la aplicación: Descartes.**
> El repositorio conserva el nombre GeoGebraAI; la interfaz y la documentación de la aplicación usan **Descartes**.
>
> **Estado actual:** etapas 1 y 2, sub-etapas 3.0–3.4 (análisis con el CAS), 4.1–4.4 (cortes, extremos, monotonía y curvatura), el **Recorrido** (5, incluidas las **funciones periódicas** acotadas y con asíntotas, las **funciones a trozos** y las **constantes**, con valores aislados como `{−1} ∪ {1}`), los **agujeros** (6), las **condiciones con parámetros en el dominio** (13.7), el **periodo** (7, con verificación de candidatos) y el **resaltado de puntos al pulsar el panel** (cortes, extremos e inflexión, familias incluidas) y el **resaltado de tramos** (intervalos de monotonía y curvatura, con trazo más grueso de la curva) y el **resaltado de asíntotas** (rectas más gruesas y con un granate más vivo; las verticales en familia, como las de `tan(x)` y `1/tan(x)`, se dibujan dentro de la ventana visible y se destacan al pulsar su línea) el **resaltado de agujeros** (su marcador se agranda) y el **resaltado de dominio y recorrido** (segmentos gruesos sobre los ejes X e Y) implementados y el **selector de la función analizada** (`f₁`, `f₂`… en el panel; cada una con su etiqueta `f_${id}`, la analizada con su color y algo más gruesa —grosor 6— y las demás atenuadas —color aclarado y grosor 5—). **482 pruebas en verde**; caché `?v=20261227m`. El **periodo está confirmado** en el dispositivo (`sen(x)=2π`, `sen(3x)=2π/3`, `tan(x)=π`) y se han retirado los logs de diagnóstico. **Verificación del usuario en el navegador: completada** (incluye el selector de función, la atenuación y los botones coloreados, el recorrido de trozos y constantes, la concavidad de rectas, el periodo de constantes y los tramos con exclusiones del dominio); lo no periódico está confirmado y **los dominios de las funciones periódicas quedan verificados y dados por finalizados** (Etapas 1, 1b y 1c: `1/tan(x)` → `ℝ - {kπ, π/2 + kπ}`, `x/sen(x)` → `ℝ - {kπ}`, `sqrt(sen(x))` → `[0, π]` en la vuelta `[0, 2π]`, `ln(sen(x))` → `(0, π)`). Los únicos errores pendientes están en el resto de **funciones periódicas**, que queda **aparcado** (§13.8). Los **recorridos de las funciones periódicas están cerrados y confirmados en el navegador**: la lista 5b/5c/5d y dos vías nuevas —**extremos por la derivada** (`sin(1/x)` → `[-1, 1]`) y **trozos aproximados entre puntos excluidos** (`x/sin(x)` → `(-∞, -4.60334] ∪ (1, +∞) (aprox.)`, con el crítico por bisección porque `NSolve` devuelve `{?}` y la evaluación en un punto pedida con `N(...)`)—; el **dominio y el recorrido de esos casos son pulsables** (las exclusiones en familia se resaltan concretando los `k` de la ventana visible y el recorrido aproximado con sus cotas numéricas). **Próxima sesión:** el **agujero y las asíntotas de `x/sen(x)`** (familia no uniforme `kπ`), los **puntos de inflexión de `1/tan(x)`**, la reconfirmación de los agujeros en familia de `1/tan(x)` y la documentación y pruebas de `periodo.js`. El **iPad** y la **recolocación del resaltado de los ejes al hacer zoom o desplazar la vista** quedan **aparcados** para más adelante (§13.8). Ver §13.8 y §14–§17.

## 1. Descripción del proyecto

GeoGebraAI es un entorno de desarrollo programático para crear construcciones matemáticas y geométricas complejas utilizando **JavaScript y la API oficial de GeoGebra Classic Web**.

El objetivo es generar escenas de GeoGebra mediante código, de forma estructurada, modular, reproducible y verificable.

El proyecto utiliza el propio motor matemático y geométrico de GeoGebra. No pretende implementar un motor geométrico alternativo ni reproducir sus funcionalidades.

Descartes incorpora además un **motor matemático propio** cuya misión no es calcular, sino **interpretar y estructurar** lo que escribe el usuario: sintaxis, árbol de la expresión, parámetros y restricciones de dominio. Los cálculos (dominio resuelto, límites, discontinuidades, derivadas, extremos y asíntotas) se delegan en los motores de GeoGebra, incluido su CAS. Así, lo que se analiza y lo que se dibuja procede siempre de la misma fuente.

El motor matemático y la representación cubren las **etapas 1 y 2**: interpretación de las expresiones, modelo estructural y dibujo en GeoGebra con deslizadores para los parámetros. La **etapa 3** incorpora el análisis delegado en el CAS (dominio, fronteras y asíntotas) junto con el panel definitivo (sub-etapas 3.0–3.4). La **etapa 4** añade cortes, extremos, monotonía y curvatura (4.1–4.4). El **recorrido** (etapa 5) y los **agujeros** de las discontinuidades evitables (etapa 6) completan el estudio.

## 2. Objetivos principales

- Construir escenas de GeoGebra mediante código JavaScript.
- Utilizar exclusivamente la API oficial de GeoGebra y sus comandos documentados.
- Desarrollar construcciones geométricas y matemáticas complejas.
- Organizar el código mediante módulos especializados.
- Permitir reconstruir una escena completa desde cero.
- Comprobar que las construcciones se ejecutan correctamente.
- Mantener un código comprensible, mantenible y fácil de ampliar.
- Interpretar las expresiones matemáticas mediante un analizador propio, sin catálogos cerrados de funciones.
- Detectar automáticamente los parámetros y preparar sus deslizadores.
- Conservar la expresión original, el dominio, las restricciones y las posibles singularidades.
- Delegar el análisis matemático en los motores de GeoGebra y su CAS, sin duplicar sus cálculos.

## 3. Tecnologías utilizadas

- JavaScript (módulos ES).
- HTML5.
- CSS.
- GeoGebra Classic Web.
- API oficial de GeoGebra.
- `deployggb.js` para integrar GeoGebra en la aplicación.
- KaTeX (por CDN) para la tipografía matemática del panel de análisis.
- Visual Studio Code como entorno de desarrollo.
- Live Server para ejecutar la aplicación localmente.
- Node.js y `node:test`, solo para ejecutar las pruebas del motor.

La aplicación se ejecuta en un navegador web. GeoGebra Classic Web proporciona el motor de construcción.

El motor matemático no utiliza ninguna librería externa. Se ejecuta tanto en el navegador como en Node, porque no depende del DOM ni de APIs exclusivas de Node.

## 4. Arquitectura del proyecto

La estructura actual es:

```text
GeoGebraAI/
│
├── app/
│   ├── index.html
│   ├── app.js
│   ├── style.css
│   └── src/
│       ├── main.js
│       ├── escena.js
│       ├── dispositivo.js      iPhone/iPad frente a Mac (sin DOM)
│       ├── escenaFunciones.js  representación de las funciones
│       ├── matematicas/        motor matemático (sin GeoGebra)
│       ├── analisis/           consultas de análisis delegadas en el CAS
│       ├── presentacion/       expresiones como HTML matemático
│       └── geogebra/           puente con la API de GeoGebra
│
├── pruebas/                    pruebas del motor (no se despliegan)
├── output/                     carpeta de archivos generados
│
├── .github/workflows/          despliegue de app/ en GitHub Pages
├── package.json
└── README.md
```

### 4.1. Carpeta app/

Contiene los archivos responsables de la aplicación web y de la integración con GeoGebra.

**index.html**

- Estructura de la página: contenedor del applet, panel de análisis (cabecera «Análisis de la función 1» y botón de plegado en pantallas estrechas) y paleta matemática.
- Carga la biblioteca oficial `deployggb.js` y el módulo principal `app.js` (con marca de caché `?v=…`, que se sube al publicar).
- Paleta matemática (solo iPhone/iPad): diseños 123 (números, operaciones, paréntesis, potencia y `x`), abc (QWERTY) y fn (funciones, tres filas de cinco teclas), con teclas de cursor y borrado; al final de su primera línea lleva la tecla **Gráfica**, que equivale a «Representar funciones» y se acorta con puntos suspensivos si el ancho aprieta.

**app.js**

- Punto de entrada: configura GeoGebra Classic (`perspective: "G"`, solo vista gráfica), lo inicializa con `GGBApplet` y entrega la `api` a `src/main.js` en `appletOnLoad`.
- Reajusta el applet cuando cambia el tamaño de su contenedor (`ResizeObserver`) y pliega o despliega el panel en pantallas estrechas (clase `abierto`, `aria-expanded`).
- Paleta matemática en iPhone/iPad (en un Mac no se muestra, clase `con-paleta`): inserta en la posición del cursor del campo activo. En iOS/iPadOS los campos llevan `readonly` e `inputmode="none"` (Safari iOS no respeta `inputmode`, y el `readonly` evita teclado y barra de accesorios): todo se escribe con la paleta. Fuera de iOS los campos son editables, con respaldo de `keydown` para teclados físicos. Detección del dispositivo en `src/dispositivo.js` (apartado 4.2).
- **Intro** representa las funciones igual que «Representar funciones», también desde campos `readonly`; la tecla **Gráfica** de la paleta llama a la misma función.
- El panel se actualiza al mover los deslizadores: un listener por parámetro y, tras 250 ms sin cambios, nueva consulta de dominio y fronteras con los valores vigentes y la línea `Parámetros: a = 2; b = −1` (el dibujo sigue siendo paramétrico).
- Pinta en el panel los informes que devuelve `src/` (KaTeX); con varias funciones, un selector (`f₁`, `f₂`…) elige cuál se analiza.
- Las líneas del panel que describen un **punto** (cortes con los ejes, extremos y puntos de inflexión), un **tramo** (intervalos de monotonía y curvatura), una **asíntota** finita (o su familia vertical) o un **agujero** son **pulsables**: al pulsarlas se señala en la gráfica el punto, el tramo, la asíntota o el agujero (`geogebra/resaltado.js`); volver a pulsar la misma lo quita y, al recalcular el panel, la marca se limpia. Solo hay un resaltado a la vez (punto, tramo, asíntota o agujero). También con teclado (`Tab` + `Intro`/`Espacio`, `role="button"` y `aria-pressed`).

**style.css**

- Distribución: dos columnas en escritorio; en pantallas estrechas (≤ 900 px) el panel es un cajón inferior **superpuesto** a la gráfica (plegado muestra la cabecera; «Ver» lo despliega hasta el 48 %).
- `100dvh` y `env(safe-area-inset-*)` para el navegador móvil; objetivos táctiles de 44 px con puntero grueso.
- Tipografía unificada del panel: todas las líneas (`.analysis-line`) usan `KaTeX_Main` y la misma talla (`.analysis-line .katex { font-size: 1em }`); las líneas hijas de una cabecera van indentadas (`.analysis-line--sangria`).

### 4.2. Carpeta app/src/

Contiene la lógica del proyecto.

**main.js** — módulo coordinador: coordina la construcción, gestiona la reconstrucción completa de la escena, comprueba su estado cuando corresponde e invoca los módulos especializados.

**escena.js** — construcción geométrica de prueba: `construirEscena(api)` recibe la API de GeoGebra y ejecuta los comandos necesarios.

**dispositivo.js** — detección del dispositivo (UA, `navigator.platform`, `navigator.maxTouchPoints`; JS puro, con pruebas en `pruebas/dispositivo.test.js`). No usa `(pointer: coarse)`, que describe el puntero primario y un iPad con trackpad puede declararlo fino. Distingue:

- `esIOS` (iPhone, iPad, iPadOS): campos `readonly` y paleta. iPadOS 13+ se presenta como «Macintosh» en el UA, pero conserva puntos táctiles (`maxTouchPoints > 1`); un Mac real no tiene ninguno.
- `esMac` (Mac de escritorio): campos editables con teclado físico y sin paleta.

El resto de dispositivos (Windows, Linux, Android) conservan campos editables y paleta.

**matematicas/** — motor matemático de Descartes (apartado 4.3).

**escenaFunciones.js** — representación: mide la unidad angular del applet, crea un deslizador por parámetro y una función de GeoGebra por modelo (`f_1`, `f_2`…). El applet muestra **solo la vista gráfica** (`perspective: "G"`): cada función se colorea con la paleta y se etiqueta junto a la curva (`f_1(x)`), y los deslizadores se hacen visibles explícitamente. La escala no se modifica (relación 1:1 entre los ejes). Los extremos finitos de cada tramo se marcan rellenos o huecos según estén incluidos. `atenuarFunciones(api, modelos, idAnalizada)` distingue la función analizada: la suya conserva el color de la paleta y pasa a grosor `GROSOR_ANALIZADA` (6); las demás se aclaran (`colorFuncionAtenuada`) y vuelven a `GROSOR_ATENUADA` (5), por debajo del 9 del tramo resaltado. Se llama al construir la escena y al cambiar de función en el selector, sin reconstruirla.

**geogebra/**

Puente con la API oficial de GeoGebra:

- `comandos.js`: ejecutar comandos comprobando su resultado, leer valores del XML, eliminar objetos auxiliares y configurar rótulos, colores y visibilidad.
- `unidadAngular.js`: sonda que determina si el applet interpreta grados o radianes.
- `textoGeoGebra.js`: AST → sintaxis de GeoGebra (tramos con `If`, conversión angular: en grados, `sin(x)` se traduce como `sin(x * 180 / pi)`).
- `latex.js`: AST → LaTeX para la leyenda (parámetros incluidos; tramos con `\begin{cases}`, una fila por tramo).
- `leyenda.js`: leyenda anclada en `Corner(1, 4)`, con la forma simbólica de cada función y su color; la separación entre entradas cuenta las filas de cada una y mide la vista con `ventanaVisible` (si el renderizador rechazara las llaves, se reintenta en línea). `colorFuncion(indice)` da el color de la paleta por posición y `colorFuncionAtenuada(indice)` su versión aclarada (mezcla `MEZCLA_ATENUADA = 0.45` con blanco, `atenuarColor`); la leyenda mantiene los colores vivos.
- `deslizadores.js`: deslizadores (rango, paso y valor inicial) y lectura de su valor actual (`getValue`, respaldo en el XML).
- `extremos.js`: marcadores de los extremos de los tramos (punto relleno si está incluido; círculo hueco con punto blanco debajo si no), evaluando la expresión del tramo; las fronteras donde los tramos coinciden no se marcan.
- `asintotas.js`: rectas nativas de las asíntotas finitas de `f_1` (`x = …`, `y = …`, `y = m·x + b`) en granate oscuro, discontinuas, capa 2, fijas y con rótulo (`setCaption` + `setLabelStyle(3)`); borra las anteriores. Las familias verticales (`1 / 2 π + k_{1} π`, como las de `tan(x)`) se dibujan solo dentro de la **ventana visible**: `k` se sustituye por los enteros que entran en ella (tope 60) y cada recta se crea con su abscisa exacta (`Simplify`, con la sustitución como respaldo) y su rótulo (`x = π/2`, `x = 3π/2`); si la ventana no se puede medir o salen demasiadas, no se dibuja ninguna y se advierte. Registra cada recta con su rótulo y su familia (`rotulo`, `familia`): `destacarAsintotas(api, rotulos)` la engrosa (grosor 6) y le da un granate más vivo (`(200, 0, 60)`), manteniendo el discontinuo, y avisa si ningún rótulo corresponde a una recta dibujada; `destacarFamiliaDeAsintotas(api, familia)` hace lo mismo con todas las rectas dibujadas de esa familia; `quitarDestacadoDeAsintotas(api)` restaura color y grosor originales; al redibujar se olvida el destacado.
- `expresiones.js`: utilidades de los textos del CAS: `expresionDe(valor)` (→ sintaxis de GeoGebra, o null si no es dibujable), `valorNumerico(valor)` (→ número; cálculo auxiliar de dibujo para situar familias) y `sustituirK(expresion, valor)` (cambia el parámetro entero por otro texto).
- `resaltado.js`: señala en la gráfica el punto de la línea pulsada del panel: punto relleno (tamaño 4) en el color de `f_1`, fijo y sin rótulo propio (`P_resaltado_…`), y a su lado sus coordenadas en LaTeX como objeto `Text("\left(x, y\right)", P_resaltado_n, false, true, 1, 1)` (anclado al punto, arriba-derecha; en el color de `f_1` y fijo); solo un resaltado a la vez (`resaltarPuntos`, `resaltarTramos`, `resaltarAsintotas`, `resaltarAsintotasEnFamilia`, `resaltarAgujero`, `resaltarDominio`, `resaltarRecorrido` y `borrarResaltado`, que borra puntos, tramos, los destacados de asíntotas y agujeros y los segmentos de dominio/recorrido). Las **familias** (`{ x, y, familia: true }`) se señalan en la **ventana visible**, igual que los agujeros en familia: se sustituye `k` por los valores que caen dentro (tope 60), la abscisa se simplifica con el CAS (`Simplify`) y cada punto lleva su rótulo LaTeX. Si la ordenada de la familia no viene dada (`y: null`, como en los extremos de `sen(x)`), se calcula **punto a punto** preguntando `f_1(x)` o la función analizada (la ordenada puede cambiar de un punto a otro). El nombre y el color son opciones (`resaltarPuntos(api, puntos, { nombre, color })`; por defecto `f_1` y `colorFuncion(0)`): el panel pasa los de la **función analizada**.
- `tramos.js`: **trazo más grueso de la curva** en el intervalo de la línea pulsada del panel: una función nativa por tramo, `t_1(x) = If((-1) < x < (1), f_1(x))` (misma condición que los tramos de las funciones: `If` y desigualdades encadenadas), en el color de `f_1`, con `setLineThickness(t_n, 9)`, sin rótulo y fija; un tramo que cubre toda la recta se dibuja como `t_1(x) = f_1(x)` y una cota no dibujable (`k π`) omite el tramo con advertencia. `dibujarTramos` / `borrarTramos` (registro propio de nombres); los borra `borrarResaltado` (`resaltado.js`), que es quien coordina que solo haya un resaltado a la vez. `dibujarTramos(api, tramos, { nombre, color })` admite otra función (`f_2(x)`) y su color; por defecto, `f_1` y `colorFuncion(0)`.
- `intervalos.js`: **segmentos gruesos sobre los ejes** para resaltar el dominio (eje X) y el recorrido (eje Y): `dibujarIntervalos(api, estructura, { eje })` recorre la estructura de conjunto (`intervalos`, `recta`, `rectaMenosPuntos`, con `exclusiones`/`puntos`), recorta a la **ventana visible** (cotas nulas → borde con `formatearNumero`), parte en las exclusiones y crea `s_1 = Segment((a, 0), (b, 0))` (o `(0, a)`/`(0, b)` para Y) en granate vivo `(200, 0, 60)`, grosor 9, fijo y sin rótulo; las cotas finitas se escriben exactas con `expresionDe`. Tope 60 elementos; una estructura con familias (`k π`) no se resalta (aviso). Los **puntos excluidos se ven**: las cotas abiertas (`incluido: false`) y las exclusiones/puntos interiores se marcan, igual que los agujeros de la función, con un **punto blanco de fondo** (`P_hueco_n_fondo`, relleno, estilo 0) y un **círculo hueco** granate encima (`P_hueco_n`, estilo 2), ambos de tamaño 6 (`TAMANO_HUECO`, suficiente para tapar el grosor 9), fijos y sin rótulo; el segmento llega exactamente a la cota y el fondo blanco lo tapa justo en ese punto. Las cotas **incluidas** dentro de la ventana llevan un **punto relleno** `P_cerrado_n = (x, 0)` (o `(0, y)`), estilo relleno (`SetPointStyle(…, 0)`), tamaño 6, mismo granate, fijo y sin rótulo; los bordes de ventana y las cotas fuera de ella no llevan marcador. `borrarIntervalosDibujados(api)` los elimina. Las **exclusiones en familia** (`ℝ - {kπ}`, dominio de `x/sen(x)`) sí se resaltan: se concretan a los miembros que caen en la ventana visible —`miembrosDeFamilia` sitúa `k = 0` y `k = 1` para obtener el valor inicial y el paso, recorre los enteros que entran (tope 60) y escribe cada miembro por su número— y se marcan con sus huecos; las familias en **cotas de intervalo o puntos** siguen sin resaltarse (aviso).
- `agujeros.js`: **punto blanco de fondo + círculo hueco**, en el color de la función analizada (`dibujarAgujeros(api, informe, { color })`; por defecto el de `f_1`; mismo estilo que los extremos no incluidos); en familia (periódicas con polos) solo se dibujan los `k` de la **ventana visible** (abscisa exacta `(<x>) + (<k>) * (<periodo>)`, tope de 60). Registra los marcadores por agujero (`marcadoresPorAgujero[indice]`, mismo orden que `informe.agujeros`) y los destaca al pulsar su línea del panel: `destacarAgujero(api, indice)` agranda fondo y círculo hueco (tamaño 3 → 6; en una familia, todos los dibujados) y avisa si el agujero no está dibujado; `quitarDestacadoDeAgujeros(api)` devuelve el tamaño normal; al redibujar se olvida el destacado.
- `ventana.js`: `ventanaVisible(api)` mide el rectángulo visible con puntos `Corner` temporales (`Corner(1, 1)`, `Corner(1, 3)`, `Corner(1, 5)`) y `getXcoord`/`getYcoord`, y los elimina siempre.
- `cas.js`: enciende el CAS una vez (`api.setPerspective("C")` y vuelta a `"G"`) y consulta `evalCommandCAS` (`ok`, `indeterminado`, `no-disponible`, `error`); no decide qué preguntar. El encendido se comparte entre llamadas concurrentes y espera hasta 5 s. Un `Solve`/`NSolve` que no resuelve la ecuación devuelve **`{?}`**, que se clasifica como `indeterminado` (como `"?"` y la cadena vacía).
- Los objetos internos que son puntos llevan inicial mayúscula (`P_…`): un par de coordenadas con nombre en minúscula se interpreta como **vector** y `SetPointStyle` lo rechaza.
- La API no permite fijar la unidad angular: se mide con una sonda (`unidadAngular.js`); si no se puede leer, no se dibuja y se avisa.

**analisis/**

Contiene las consultas de análisis delegadas en GeoGebra:

- `condiciones.js`: restricciones del motor → condiciones para el CAS (inclusiones, exclusiones de la tangente, condiciones sobre parámetros e imposibles), con la misma unidad angular que el dibujo; también las cotas de cada tramo. Las restricciones «distinto de» sobre una subexpresión cuya `x` aparece **solo** dentro de `sin`/`cos`/`tan` (`1/tan(x)`, `x/sen(x)`, `1/(1+sen(x))`) se clasifican como **exclusión con la ecuación** (`(tan(x)) = 0`, `(sin(x)) = 0`, `(1 + sin(x)) = 0`): la inecuación `≠ 0` la resuelve el CAS dentro de un solo periodo (§ 6.3) y la ecuación da la familia (`k π`). El criterio es `soloTrigonometrica(ast)`; si la `x` aparece también fuera de la trigonométrica (`1/(x + sen(x))`) la restricción sigue siendo una inclusión `≠ 0`. Las **inecuaciones** trigonométricas (`mayor-que-cero`, `mayor-o-igual-que-cero`, `en-menos-uno-uno`) llevan además `periodica: true`: el CAS las resuelve igualmente dentro de un solo periodo y el dominio las presenta como vuelta (`dominio.js`).
- `dominio.js`: decide y ordena las consultas del dominio (una por función normal; una por tramo en las a trozos), normaliza el conjunto y produce el informe, incluida la notación de intervalos; el CAS resuelve los parámetros con el valor vigente de cada deslizador. Comprueba las condiciones de parámetro (`sqrt(a)`): si el CAS dice `false`, dominio ∅. Conserva `condicionesExcluidas` (la condición de cada exclusión, que necesita el recorrido) y exporta `intersecarConElDominio()` (recorta monotonía y curvatura; la derivada puede existir fuera del dominio, como en `ln(x)`) y `descontarExclusiones()`, que descuenta los puntos excluidos del dominio (`ℝ - {1}` → `x < 1` y `x > 1`; las exclusiones simbólicas o en familia se ignoran). **Dominio periódico:** si todas las inclusiones son inecuaciones trigonométricas (`periodica: true`) y se le pasa el periodo verificado (`informePeriodo`), anota `informe.vuelta = { periodo, condiciones, estructura }`: recorta las semirrectas del CAS con `recortarALaVuelta`, trocea con `condicionesDeLaVuelta` (`vuelta.js`, que corta en los polos en familia) y **ajusta la inclusión de cada cota** con `ajustarCotas`: la pertenencia del punto se pregunta al CAS con las condiciones **originales** (`puntoEnElDominio`: `Solve(((<inc>) ∧ (<inc>)) ∧ (x = c), x)` no vacío y ninguna exclusión lo anula), porque la inecuación acotada a un periodo llega con desigualdades estrictas (`sin(x) ≥ 0` → `{x < π}`) y sus cotas no dicen si el punto entra. Así `sqrt(sen(x))` → `[0, π]` y `ln(sen(x))` → `(0, π)`; si el CAS no responde, la cota se queda como está. No cambia `condiciones` (el recorrido sigue usándolas tal cual); sin periodo, con dominio ℝ (tautología, `asin(sen(x))`) o si el troceo falla, no se anota vuelta. `normalizarConjunto()` vive ahora en `conjuntos.js` y se reexporta desde aquí.
- `vuelta.js`: piezas de una vuelta `(0, T)` de una periódica en las que la función está definida, compartidas por el recorrido, los agujeros en familia y el dominio periódico: `polosDeUnaVuelta` (polos interiores con la condición de exclusión y la ventana `(0, T)`), `partirEnPolos` (corta una pieza en los polos por su texto, sin `≠` dentro de `Solve`), `condicionesDeLaVuelta` (interseca cada condición con la vuelta cerrada y la parte en los polos) y `mismoValorCAS`; antes estaban en `recorrido.js` y no cambian de comportamiento.
- `fronteras.js`: límites laterales y discontinuidades en las fronteras interiores de los tramos (`LimitBelow`, `LimitAbove` y `f_1` en la frontera): salto, evitable, asíntota vertical, continua o indeterminada.
- `limites.js`: interpreta las respuestas de límites (número, fracción, expresión exacta, `∞`/`-∞`, `?`) y compara; lo comparten `fronteras.js` y `asintotas.js`.
- `asintotas.js`: `Asymptote(<expresión>)` para verticales, exclusiones exactas para `tan(x)` y ceros de los divisores (`Solve(<divisor> = 0, x)`) como candidatas, `Limit(f_1, ±∞)` para horizontales y `Limit(f_1 / x, ±∞)`/`Limit(f_1 - m·x, ±∞)` para oblicuas; `Simplify(f_1 - recta) = 0` evita anunciar una recta como su propia asíntota; no consulta lados fuera del dominio (`ln(x)` no consulta `-∞`) y un `?` significa «sin asíntota», no fallo. Toda candidata a vertical se confirma con `LimitBelow`/`LimitAbove` en un representante (`k = 0` si es familia): si los dos límites son finitos no es vertical (agujero o salto) y se descarta; sin datos se conserva lo ya anunciado. Una vertical suelta que cae en una familia añadida se quita (`Simplify((miembro) − (suelta)) = 0`). Así `1/tan(x)` da la familia `x = kπ` (ceros de `tan`) y descarta `1/2π + kπ` (sus agujeros), y `(x^2-1)/(x-1)` descarta `x = 1` (límites 2 y 2).
- `conjuntos.js`: condiciones resueltas → notación de intervalos (`[-1, 3)`, `[0, 1) ∪ (1, +∞)`, `ℝ - {1}`), integrando las exclusiones de la tangente; si el texto no encaja devuelve `null` (el panel muestra las condiciones originales). Ordena las familias (`k_{1} π + 1 / 2 π` → `1 / 2 π + k_{1} π`): `ordenarFamilia` reordena la suma en soluciones y en cotas, sin calcular. También `normalizarConjunto()` (texto del CAS → lista de condiciones), que antes vivía en `dominio.js` y se sigue reexportando desde allí.
- `cortes.js`: `Solve(f_1(x) = 0, x)` y `f_1(0)`; estados `ok`, `parcial`, `sin-cortes`, `no-disponible` y `error`. Un `f_1(0)` que el CAS devuelve como infinito (`ln(x)` → `-∞`, clasificado con `limites.js`) o como `?` significa que la función no está definida en x = 0: no hay corte con el eje y (nunca se escribe `(0, −∞)`).
- `puntos.js`: interpreta las listas de puntos del CAS (lo comparten extremos e inflexión); conserva como texto crudo lo que no es un punto.
- `extremos.js`: `Extremum(f_1)` y máximo/mínimo por el signo de `f_1''` (`> 0` / `< 0`); si el CAS no decide, queda sin clasificar. En periódicas (donde `Extremum` suele venir vacío) recurre a `Solve(f_1'(x) = 0, x)` y da los puntos críticos en familia (`x = …, k ∈ ℤ`), sin ordenada: la familia mezcla máximos y mínimos (`sen(x)`: `1/2π + kπ` vale 1 o −1 según la paridad de `k`).
- `monotonia.js`: `Solve(f_1'(x) > 0 / < 0, x)`, normalizado como el dominio e **intersecado con el dominio** trozo a trozo (`intersecarConElDominio`; la derivada puede existir fuera de él, como en `ln(x)`). En periódicas se **recorta además a una vuelta** `(0, T)` (`recortarALaVuelta`; el CAS resuelve las inecuaciones dentro de un periodo y escribe semirrectas en los bordes). Un fallo en un lado no vacía el otro; si no se puede recortar, no se anuncia la vuelta.
- `curvatura.js`: `Solve(f_1''(x) > 0 / < 0, x)` para la concavidad e `InflectionPoint(f_1)` para los puntos de inflexión (reutiliza el parser de puntos); un fallo en una parte no vacía las demás. Las concavidades se **intersecan con el dominio** como la monotonía. Los puntos con **coordenadas simbólicas** son familias: la abscisa se ordena y la ordenada se **simplifica con el CAS** (`tan(kπ)` → `0`); si no se reduce a número, se omite. Si `InflectionPoint` viene vacío (no polinómicas), busca raíces de `f_1''` con `Solve(f_1''(x) = 0, x)` y **solo acepta familias** (un cero numérico puede no ser inflexión: `x^4`; una tautología `x = x`, de `0 = 0`, tampoco), sin ordenada. En **rectas y constantes** (`f'' ≡ 0`), si el CAS deja alguna parte en `?` (`Solve(0 > 0, x)`), `Simplify(f_1''(x)) = 0` la da por vacía → `sin-curvatura`. En periódicas, concavidades recortadas a una vuelta (`recortarALaVuelta`).
- `recorrido.js`: imagen de cada intervalo del dominio (límites laterales + extremos interiores) y su unión; cierra o abre cada extremo según se alcance, y un valor simbólico o ausente deja el recorrido «parcial/indeterminado». **Periódicas:** con el periodo `T`, la imagen es la de una vuelta `[0, T]`: `Extremum(f_1, 0, T)` (respaldo `Assume(0 < x < T, Extremum(f_1))`), `f_1(0)` para los extremos del borde, `Min`/`Max` de intervalo como respaldo, y las cotas se eligen con `Min({…})`/`Max({…})` (comparan exactos). Con **polos o dominio restringido**, la vuelta se trocea (`polosDeUnaVuelta` + `partirEnPolos`) y se une la imagen de los trozos. Método completo en §15.1. **Oscilación esencial** (`sin(1/x)`): cuando la vía por intervalos falla porque un límite lateral no existe en un punto finito, `recorridoPorExtremosDeLaDerivada` busca las cotas en los puntos críticos (`Solve(f_1'(x) = 0, x)`, puntos o familias: de una familia se prueban los representantes `k = 0` y `k = 1`) y en los límites en `±∞`. **Dominio con una familia de puntos excluidos** (`x/sin(x)`: `ℝ - {kπ}`): `recorridoAproximadoDeFamilia` analiza los primeros trozos entre puntos excluidos consecutivos (`k = -1, 0, 1, 2`), con los límites laterales **en los polos exactos** (`LimitAbove(f_1, -π)`, `LimitBelow(f_1, 2 π)`… nunca sus decimales: un polo tomado por un punto cercano devuelve ~1e15 en vez de `∞`, y ese número se descarta si supera `LIMITE_ABSURDO = 1e6`, dejando el trozo sin concluir) y los **críticos** del trozo buscados primero **por bisección** sobre las evaluaciones numéricas de `f_1'(x)` (muestreo en `MUESTRAS_DERIVADA = 8` puntos para ver cambios de signo y bisección hasta `TOLERANCIA_CEROS = 1e-7`): el CAS no resuelve `f_1'(x) = 0` de `x/sin(x)` (`tan x = x`) y `NSolve` devuelve `{?}` (comprobado en el navegador); **en el CAS la evaluación en un punto queda exacta** (`f_1(4.4)` → `4.4 / sin(4.4)`, no un decimal; visto con la traza), así que `evaluarNumero` pide el número con **`N(...)`** o **`Numeric(...)`** (y la traza registra el texto literal que devuelve el CAS en las primeras evaluaciones: `Recorrido aproximado: evaluación de f_1(…)`); si ni así da número, la derivada se aproxima con diferencias centrales de `f_1` (`(f(x+h) − f(x−h)) / 2h`, `PASO_DERIVADA = 1e-6`); si la bisección no encuentra ninguno se recurre a `NSolve(f_1'(x) = 0, x = semilla)` con **semillas exactas** (`(π + 2 π) / 2` → `3 / 2 π`, con reintento numérico y probando **todas** las raíces que devuelva). Los valores críticos van redondeados a 6 cifras; el resultado se marca `aproximado: true`. Es **todo o nada**: si un trozo no se concluye (sin sus dos límites o sin imagen), la vía entera devuelve `false` — un recorrido aproximado a medias engaña más que no darlo (`x/sin(x)` llegó a mostrar solo `(1, +∞)`, comiéndose `(-∞, -4.60334]`). **A trozos y constantes:** `recorridoDeTrozos` (una imagen por tramo sobre su intervalo efectivo y su unión, con valores aislados `{valor}`) y `recorridoDeConstante` (`Simplify` de la expresión → `{valor}`).
- `agujeros.js`: puntos excluidos aislados (o polos de una vuelta, en periódicas con exclusión en familia) con `LimitBelow`/`LimitAbove` **finitos e iguales** → agujero; asíntota vertical y salto se descartan. En periódicas el agujero va en **familia** (campo `periodo`). No se aplica a las funciones a trozos (sus huecos los marca `geogebra/extremos.js`).
- `periodo.js`: ecuación funcional `Solve(f_1(x + T) = f_1(x), T)`; generador positivo de la familia (`T = 2kπ` → `2π`), descartando lo que dependa de `x` o sea trivial. Las **constantes** (sin `x`) no tienen periodo: `estado: "no-periodica"` sin consultar al CAS. Degrada a «indeterminado» sin inventar.

No calcula nada por su cuenta: la resolución corresponde al CAS.

**presentacion/**

- `latexConjunto.js`: estructura de un conjunto → LaTeX (`ℝ ∖ {1}`, `[0, 1) ∪ (1, +∞)`, `k ∈ ℤ`); `latexDeValorCAS()` reutiliza el formato para las familias.
- `casTexto.js`: texto del CAS → AST de presentación (`k_{1} π + 1 / 2 π`, `sqrt(3)`, `log(2, x)`…), con raíces y logaritmos dibujados como tales y `k_{1}` → `k ∈ ℤ`; si no lo entiende, `null` y se muestra tal cual.
- `dominio.js`: dominio resuelto según su estado (ℝ, ∅, intervalos con KaTeX, «indeterminado», aviso de CAS no disponible/error), en líneas o `{ latex, texto }`; el renderizador de KaTeX vive en `app/app.js`. La línea del dominio resuelto (y la de ℝ) lleva `dominio: estructura` —también la de ℝ, como `{ tipo: "recta", exclusiones: [] }`— para resaltarlo sobre el eje X; con familias **en las cotas** o indeterminado no lo lleva (las **exclusiones** en familia, como `ℝ - {kπ}`, sí se resaltan). **Dominio periódico (`informe.vuelta`):** cabecera `Dominio en [0, 2π]:` (ventana cerrada, como la que se interseca con el CAS: el 0 puede pertenecer al dominio), el conjunto de la vuelta indentado debajo (`.analysis-line--sangria`, sin `dominio`: no se resalta sobre el eje) y el aviso `El dominio se repite en cada vuelta de periodo 2π.`.
- `lineas.js`: `conSangria(linea)` marca líneas hijas de una cabecera (`Monotonía en (0, 2π):`, `Concavidad en (0, 2π):`); el panel las indenta (`.analysis-line--sangria`). `tramosDeEstructura(estructura)` saca los intervalos de un conjunto ya estructurado (los que son un punto no son tramo; `recta` es un tramo sin cotas; `rectaMenosPuntos` se parte en los tramos abiertos que dejan sus puntos, p. ej. `ℝ - {1}` → `(-∞, 1)` y `(1, +∞)`, salvo que haya familias) y `conTramos(linea, tramos)` se los adjunta a la línea para que sea pulsable. `contieneFamilias(estructura)` dice si alguna cota, punto o exclusión es una familia (`k π`); `familiasEnCotas(estructura)` dice si la familia está **en las cotas o en los puntos** (esas estructuras no se resaltan sobre los ejes; las **exclusiones** en familia sí, ver `geogebra/intervalos.js`).
- `parametros.js`: línea `Parámetros: a = 2; b = −1`, redondeando el ruido de coma flotante.
- `insercion.js`: inserción en un campo según el cursor y la selección (`insertarTexto`, `borrarAnterior`), para la paleta matemática; JS puro con pruebas.
- `fronteras.js`: `Frontera x = …: lim⁻ = …, lim⁺ = … → salto finito / discontinuidad evitable / asíntota vertical`; omite las continuas.
- `asintotas.js`: asíntotas con valores exactos (`π/2`, no `1.57`) y el lado del infinito cuando difiere; exporta los rótulos (`x = 0`, `y = 4`, `y = x`) para que la recta y el panel usen el mismo texto; familias verticales con KaTeX (`x = kπ + π/2, k ∈ ℤ`). Las líneas de asíntotas finitas llevan `asintotas` con esos rótulos (lista: una línea con varias horizontales u oblicuas lleva todas) para destacarlas al pulsarlas; las familias verticales llevan `asintotasFamilia` (el texto del CAS) y los avisos no llevan nada. `formatearValor` escribe las fracciones exactas de π como `π/2`, `−π/2`, `3π/2`.
- `cortes.js`: `Corte con el eje x: x = √3`, `Corte con el eje y: (0, −3)`, en KaTeX (familias con `k ∈ ℤ`); «sin cortes», «no definida en x = 0» y «sin datos».
- `extremos.js`: una línea por extremo (`Máximo en (−1, 2/3)`, `Mínimo en (1, −2/3)`, `Extremo en (…)`), en KaTeX.
- `monotonia.js`: `Creciente en …` / `Decreciente en …` (misma maquinaria que el dominio); en periódicas, cabecera `Monotonía en (0, 2π):` e intervalos recortados **indentados** debajo. Cada línea de intervalos lleva `tramos` (se resalta en la gráfica al pulsarla).
- `curvatura.js`: `Cóncava hacia arriba (⌣) en (0, +∞)` / `Cóncava hacia abajo (⌢) en (-∞, 0)` (`\smile`, `\frown`) y `Punto de inflexión en (0, 0)`; familias: `Puntos de inflexión en (kπ, 0), k ∈ ℤ` (o `en x = kπ, k ∈ ℤ` sin ordenada). En periódicas, cabecera `Concavidad en (0, T):` con las dos líneas indentadas y los puntos de inflexión fuera de la sección. Cada línea de intervalos lleva `tramos` (se resalta en la gráfica al pulsarla).
- `recorrido.js`: `Recorrido: [0, +∞)` (como el dominio). La línea lleva `recorrido: informe.estructura` para resaltarlo sobre el eje Y (salvo con familias en las cotas o sin estructura; los recorridos **aproximados** sí se resaltan: sus cotas son números). Con `informe.aproximado` añade ` (aprox.)` al texto y `\text{ (aprox.)}` al LaTeX. Cuando el recorrido no es calculable da el motivo: `periodica` → «función periódica u oscilante», `oscilante` → «el límite lateral no existe en un punto del dominio», `familia` → «el dominio excluye infinitos puntos»; sin motivo, «Recorrido: indeterminado.».
- `agujeros.js`: `Discontinuidad evitable en x = 1 (agujero en (1, 2))`; en familia, `Discontinuidad evitable en x = 1 / 2 π + k π, k ∈ ℤ (agujero en (1 / 2 π, 0))`; no añade ruido si no hay. Cada línea lleva `agujero` con su índice en `informe.agujeros` (el mismo con el que se dibuja el marcador) para destacarlo al pulsarla.
- `periodo.js`: `Periodo: 2π`; nada si no se ha hallado.
- `selectorFunciones.js`: estilos del selector de función del panel: `colorCSS(color)` → `rgb(…)`, `luminancia(color)` y `contraste(a, b)` (WCAG), `colorDeTexto(color)` → `#ffffff` o `#1f2933` según el contraste (en la paleta, solo el naranja pide texto oscuro) y `estilosDeBotonSeleccionado(color)` → `{ fondo, texto }`.

El panel dibuja ese LaTeX con **KaTeX** (`geogebra/latex.js` para la leyenda). Si KaTeX no estuviera disponible, cae al texto plano sin romper la representación. Las líneas de **cortes**, **extremos** y **puntos de inflexión** llevan además `puntos` (destino del resaltado al pulsar la línea): los puntos concretos como `{ x, y }` y las familias como `{ x, y, familia: true }`; las de **monotonía** y **curvatura** llevan `tramos` (`[{ inferior, superior }]` con las cotas del CAS o null; ver `presentacion/lineas.js`); las de **asíntotas** finitas llevan `asintotas` (sus rótulos) y las de familias verticales `asintotasFamilia`; las de **agujeros** llevan `agujero` (su índice en el informe); el **dominio** resuelto (sin familias) lleva `dominio: estructura` y el **recorrido** `recorrido: estructura`; las líneas de aviso no llevan ninguno.

### 4.3. Carpeta app/src/matematicas/

Contiene el motor matemático de Descartes.

Es JavaScript puro: no depende de GeoGebra ni del DOM, y puede ejecutarse tanto en el navegador como en Node. El resto de la aplicación debe importar siempre desde `matematicas/index.js`.

**Principio de diseño.** Descartes interpreta y estructura; GeoGebra calcula. El motor conserva toda la información estructural necesaria y no decide propiedades matemáticas por su cuenta.

| Módulo | Responsabilidad |
|---|---|
| `errores.js` | `ErrorExpresion` con tipo y posición del carácter problemático. |
| `catalogo.js` | Constantes y funciones admitidas, con aridad, restricciones y semántica. |
| `ast.js` | Nodos del árbol sintáctico, recorrido, símbolos y texto canónico. |
| `analizadorSintactico.js` | Análisis léxico y sintáctico: precedencia, signo, potencia y multiplicación implícita. |
| `restricciones.js` | Restricciones de dominio deducibles de la estructura, sin resolver. |
| `parametros.js` | Detección de parámetros y de sus valores y rangos iniciales. |
| `evaluador.js` | Evaluación numérica de contraste, no de análisis. |
| `expresion.js` | Modelo estructural de una expresión analizada. |
| `modelo.js` | Funciones normales y a trozos: intervalos, dominio declarado y advertencias. |
| `index.js` | API pública del motor. |

**Representación interna.** El árbol sintáctico abstracto (AST) es propio y fiel a lo escrito por el usuario:

```js
{ tipo: "numero",    valor, texto, posicion }
{ tipo: "simbolo",   nombre, posicion }
{ tipo: "operacion", operador, operandos, posicion }
{ tipo: "funcion",   nombre, argumentos, posicion }
```

**Convenios del modelo**

- No se simplifica nunca. `(x^2 - 1)/(x - 1)` conserva la división y, con ella, la discontinuidad evitable en `x = 1`.
- Las restricciones de dominio guardan la subexpresión original, su texto y su posición: denominador distinto de cero, radicando no negativo, argumento de logaritmo positivo, arcos entre -1 y 1, coseno distinto de cero y potencias de exponente no entero.
- Las restricciones constantes que se cumplen siempre se descartan; las que no se cumplen nunca se marcan como imposibles (`sqrt(-1)`, `1/0`, `tan(pi/2)`).
- Los parámetros son los símbolos distintos de `x` y de las constantes `pi` y `e`. Cada uno lleva `valor`, `minimo`, `maximo` y `paso`, listos para crear un deslizador.
- Las funciones a trozos guardan sus intervalos declarados. Los solapamientos y las fronteras incluidas en dos tramos son errores; los huecos se avisan. El límite inferior de un tramo no puede ser +∞ ni el superior −∞.
- La semántica de las funciones es la de GeoGebra: `log(x)` decimal, `ln(x)` natural y `log(b, x)` en base `b`. Se admiten alias en castellano (`sen`, `tg`, `arcsen`, `arccos`, `arctg`), que se convierten al nombre canónico, y raíces de cualquier índice con `raiz(n, x)`, con el índice primero (`raiz(3, 8) = 2`); un índice entero impar admite radicandos negativos. `raiz(x)` es la raíz cuadrada y el analizador la normaliza a `sqrt(x)`, de modo que todo el motor trabaja con una única forma; la grafía `raíz`, con tilde, se admite en ambas variantes (`raíz(x)` y `raíz(n, x)`). Los ángulos se tratan en radianes; la unidad angular del applet se comprobará en la integración.
- `evaluarAST()` y `evaluarFuncion()` son herramientas de contraste: comprueban la fidelidad del modelo y las indefiniciones, pero no deciden propiedades matemáticas del análisis.

**Estado actual.** Etapas 1 y 2 implementadas y probadas: sintaxis, AST, parámetros, restricciones estructurales, modelo de funciones normales y a trozos y representación con deslizadores. El cálculo (dominio, límites, derivadas…) vive en `analisis/` y en el CAS (§13–§17).

### 4.4. Carpeta pruebas/

Contiene las pruebas del motor matemático. Se ejecutan con el runner nativo de Node, sin dependencias externas:

```bash
npm test
```

Las pruebas importan los módulos desde `../app/src/matematicas/index.js`. Esta carpeta no se despliega: el flujo de GitHub Pages publica únicamente `app/`.

Comprobación rápida en la consola del navegador, con Live Server abierto en `app/`:

```js
const m = await import("./src/matematicas/index.js");
const f = m.crearFuncionNormal("(x^2 - 1)/(x - 1)");

f.dominio.restricciones[0].texto; // "x - 1"  (la discontinuidad no se pierde)
m.evaluarFuncion(f, 1);           // undefined
m.evaluarFuncion(f, 3);           // 4
```

### 4.5. Carpeta output/

Carpeta para los archivos generados por el proyecto. No debe confundirse con el código fuente que genera las construcciones.

### 4.6. package.json

Contiene la configuración básica del proyecto.

Utiliza módulos ES mediante:

```json
"type": "module"
```

Define además el comando de pruebas del motor:

```json
"scripts": {
    "test": "node --test \"pruebas/*.test.js\""
}
```

### 4.7. Composición de la interfaz

La página es una columna: cabecera fija arriba y `main` ocupando el resto del alto.

- `html` y `body` usan `height: 100%`, no `100vh`/`100dvh`: las unidades dinámicas se resuelven de forma distinta según la versión de iOS y dejaban la página más corta que la pantalla.
- `main` recibe su altura desde JavaScript (`ajustarAltoPrincipal()`, `app/app.js`). GeoGebra cuelga su teclado del `<body>` y, al ser este un contenedor flex, ese elemento le restaba espacio a `main`. El estilo en línea no depende de que el CSS llegue actualizado.
- `#config-view` reserva el alto real de la paleta matemática en `--alto-paleta`, medido por `ajustarAltoPaleta()` (`app/app.js`). El valor cambia con el diseño del teclado (123, abc, fn), al girar y al redimensionar, así que el final de la configuración siempre puede desplazarse por encima de la paleta. En un Mac, donde no hay paleta, vale 0.
- Las vistas (`#config-view`, `#graph-view`) son `position: absolute; inset: 0` dentro de `main` (`position: relative`), así ocupan siempre el alto disponible sin depender de porcentajes. Gracias a eso el panel de análisis móvil (`position: absolute; bottom: 0`) se ancla al borde inferior real.
- `app/index.html` referencia `style.css?v=…` y `app.js?v=…`: la marca se sube en cada despliegue para que el navegador no reutilice CSS o JS antiguos.

## 5. Flujo de ejecución

El funcionamiento de GeoGebraAI sigue este recorrido:

1. El navegador abre `app/index.html`.
2. Se carga la biblioteca oficial `deployggb.js`.
3. Se ejecuta `app/app.js`.
4. Se inicializa GeoGebra Classic mediante `GGBApplet`.
5. GeoGebra termina de cargar y ejecuta `appletOnLoad`.
6. La función recibe el objeto `api`.
7. `app.js` entrega la API a `main.js`.
8. `main.js` coordina la construcción.
9. Los módulos de `app/src/` ejecutan comandos mediante la API.
10. GeoGebra crea y representa los objetos geométricos.

La API es el mecanismo de comunicación entre nuestro código JavaScript y el motor de GeoGebra.

Al representar funciones, el recorrido es:

1. `app.js` construye los modelos con el motor matemático y, si hay errores, los muestra junto a las funciones sin cambiar de vista.
2. `main.js` limpia la construcción y llama a `escenaFunciones.js`.
3. Se mide la unidad angular del applet con una sonda `sin(1)`.
4. Se crean los deslizadores de los parámetros.
5. Se define una función de GeoGebra por cada modelo: `f_1(x) = ...`, `f_2(x) = ...`.
6. GeoGebra dibuja las funciones.
7. `app.js` pide al CAS el dominio de la función 1 (`Solve`), las asíntotas (`Asymptote`, `Limit` y `Simplify`) y, en las funciones a trozos, los límites laterales de cada frontera interior (`LimitBelow`/`LimitAbove`); las asíntotas finitas se dibujan como rectas granates discontinuas con su rótulo y todo se muestra en el panel lateral. El **periodo** se consulta antes que el recorrido, porque el recorrido de una función periódica se calcula sobre una vuelta. Un fallo del CAS deja sin datos la parte afectada y no afecta al dibujo.

El motor matemático no dibuja y GeoGebra no interpreta la sintaxis escrita por el usuario. El dominio resuelto, las discontinuidades de las fronteras de los trozos y las asíntotas se delegan en el CAS de GeoGebra.

## 6. API de GeoGebra

El proyecto debe utilizar la API oficial de GeoGebra Classic.

Métodos de la API que utiliza o utilizará el proyecto:

| Método | Función |
|---|---|
| `evalCommand()` | Ejecutar comandos del lenguaje de GeoGebra. |
| `evalCommandCAS()` | Pasar una expresión al CAS de GeoGebra y obtener el resultado como cadena. |
| `evalCommandGetLabels()` | Obtener las etiquetas de los objetos creados por un comando. |
| `newConstruction()` | Eliminar la construcción actual e iniciar una nueva. |
| `getObjectNumber()` | Obtener el número de objetos de la construcción. |
| `getVersion()` | Consultar la versión de GeoGebra. |

Notas verificadas en la documentación oficial:

- Los comandos deben escribirse con su nombre en **inglés**, aunque la aplicación esté en español.
- `Limit()` puede devolver `undefined` (en la vista de álgebra) o `?` (en el CAS) cuando no puede calcular el límite. El análisis debe representar ese caso como **indeterminado**, nunca inventar un valor.
- Para funciones definidas a trozos, los límites laterales requieren `LimitAbove()` y `LimitBelow()`.

### 6.1. Diferencia entre JavaScript y los comandos de GeoGebra

Son dos lenguajes distintos y no deben mezclarse:

- **JavaScript** organiza el programa, gestiona parámetros, controla el flujo, se comunica con la API y hace cálculos auxiliares de presentación (nunca análisis matemático).
- **Los comandos de GeoGebra** crean los objetos (puntos, rectas, circunferencias, funciones, intersecciones) y ejecutan las operaciones matemáticas, incluido el CAS.

```javascript
api.evalCommand("A = (2, 1)");
api.evalCommand("c = Circle(A, 2)");
```

JavaScript ejecuta las instrucciones; GeoGebra interpreta los comandos geométricos.

### 6.2. Reglas de utilización de la API

- No inventar métodos ni propiedades.
- No asumir que un método existe porque resulte habitual en otras bibliotecas.
- Consultar la documentación oficial antes de utilizar métodos nuevos.
- Comprobar los parámetros y valores de retorno.
- Tener en cuenta las diferencias entre los comandos de GeoGebra y las funciones de JavaScript.
- Comprobar los resultados de las operaciones importantes.

Documentación de referencia:

https://geogebra.github.io/docs/reference/en/GeoGebra_Apps_API/

https://geogebra.github.io/docs/manual/en/Commands/

### 6.3. Comportamientos comprobados en el applet

Estos comportamientos no se deducen de la documentación y se han comprobado experimentando en GeoGebra Classic Web. No deben re-descubrirse ni contradecirse sin probarlo antes.

| Comportamiento | Consecuencia práctica |
|---|---|
| `evalCommand()` devuelve `false` con `SetPointStyle` y `SetPointSize` **aunque los aplique**. | En los comandos cosméticos se ejecuta el comando y se ignora el valor de retorno; solo una excepción se trata como fallo. En los comandos de creación sí se exige `true`. |
| Un par de coordenadas asignado a un nombre en **minúscula** crea un **vector**, no un punto. | Los puntos internos se nombran con inicial mayúscula (`P_extremo_…`). |
| Los diálogos de error del applet están desactivados (`showErrorDialogs`). | Un comando rechazado no avisa por pantalla: hay que comprobar el resultado desde el código. |
| `SetPointStyle(p, 0)` deja el punto relleno y `SetPointStyle(p, 2)` lo deja hueco; `SetPointSize` admite 1–9. | Los marcadores de extremos usan 0/2 y tamaño 3. |
| El valor numérico de un objeto se lee de su XML: `getXML(obj)` incluye `<value val="…"/>`. | `leerValorDeXML()` centraliza esa lectura; si no hay valor devuelve `null` y nunca se inventa uno. |
| `evalCommandGetLabels()` devuelve las etiquetas de los objetos creados separadas por comas. | `ejecutarConEtiquetas()` las normaliza a un array. |
| No existe un método documentado para fijar la unidad angular. | Se mide con una sonda `sin(1)` antes de dibujar (`unidadAngular.js`). |
| Los comandos van siempre en **inglés**, aunque la interfaz esté en español. | — |
| `evalCommandCAS` devuelve `"?"` si la vista CAS no existe (perspectiva `"G"`). | Hay que encender la vista antes de consultar. |
| `api.setPerspective("C")` enciende la vista CAS y su motor. El comando `SetPerspective(...)` ejecutado con `evalCommand` **no** funciona: devuelve `false` y no cambia nada. | El encendido se hace con el método de la API (`cas.js`). |
| En el primer arranque, la vista CAS puede tardar más que el margen inicial y dos llamadas a `activarCAS` pueden competir por `setPerspective`. | El encendido se comparte con una única promesa, espera hasta 5 s y el primer análisis reintenta una vez tras 1 s; si aun así no responde, muestra «sin datos». |
| Tras volver a `"G"`, el CAS sigue respondiendo. | Se enciende una sola vez, al cargar el applet, y luego se trabaja con la sola vista gráfica. |
| `Solve(<condición>, x)` en el CAS devuelve un conjunto entre llaves con las condiciones separadas por comas, que representa una unión: `{x < 1, x > 1}`. | Ese conjunto es el formato de entrada del dominio resuelto. |
| Las inecuaciones periódicas se resuelven dentro de un periodo: `Solve(cos(x) ≠ 0, x)` → `{π / 2 > x, π / 2 < x < 3π / 2, x > 3π / 2}`. | Para `tan(x)` hace falta un tratamiento aparte; el resultado no sirve tal cual como dominio. |
| No existe el comando `Domain`. | El dominio se obtiene con `Solve`. |
| Los comandos respaldados por el CAS (`Solve`, `Limit`, `Asymptote`) devuelven objetos indefinidos (`?` o `{}`) si la vista CAS no se ha encendido. | El encendido debe ocurrir antes de cualquier consulta de análisis. |
| `Solve(<condición1> ∧ <condición2>, x)` combina y simplifica: `(x - 1 ≠ 0) ∧ (x ≥ 0)` → `{0 ≤ x < 1, x > 1}`. | Basta una consulta por función para todo el dominio. |
| El CAS devuelve desigualdades encadenadas cuando las hay: `{0 ≤ x ≤ 2}`. | El normalizador las acepta tal cual; no se separan. |
| Al preguntar por la **ecuación** (no la inecuación) se obtiene la solución general con `k_{1}`: `Solve(cos(x) = 0, x)` → `{x = k_{1} π + 1 / 2 π}`. | La tangente se resuelve por exclusión; su dominio no queda recortado a un periodo. |
| Las inecuaciones trigonométricas se resuelven **dentro de un periodo** y los trozos que tocan los extremos llegan como semirrectas: `Solve(cos(x) > 0, x)` → `{x < ½π, x > 3/2π}` (visto en el panel con `sen(x)`, donde significa `(0, ½π) ∪ (3/2π, 2π)`). | El recorrido y la monotonía cierran esas cotas con los extremos de la vuelta `(0, T)` antes de presentarlas; nunca se muestran como `±∞`. |
| `Solve(<intervalo> ∧ (x ≠ polo), x)` **no sirve para restar un polo**: `Solve((0 ≤ x ≤ π) ∧ (x ≠ 1 / 2 π), x)` → `{π / 2 < x ≤ π}` (pierde `0 ≤ x < π / 2`) y `Solve((0 < x < π) ∧ (x ≠ 1 / 2 π), x)` → `{π / 2 < x < π}`. **Comprobado en el applet.** | El recorrido de una periódica no resta el polo con `≠`: la pieza se corta por su texto (`condicionDeIntervalo`) y se pregunta antes si el polo cae dentro. |
| `Solve((<intervalo>) ∧ (x = polo), x)` sí responde bien: `Solve((0 ≤ x ≤ π) ∧ (x = 1 / 2 π), x)` → `{x = 1 / 2 π}` y `Solve((0 < x < π) ∧ (x = 1 / 2 π), x)` → `{x = 1 / 2 π}`. **Comprobado en el applet.** | Es la consulta que decide si un polo interior de la vuelta parte la pieza. |
| Intersecar una condición con la vuelta cerrada funciona: `Solve((0 < x < π) ∧ (0 ≤ x ≤ π), x)` → `{0 < x < π}` y `Solve((x < 0) ∧ (0 ≤ x ≤ π), x)` → `{}`. Cuando la condición solo toca el borde, el CAS es inclusivo de más: `Solve((x > π) ∧ (0 ≤ x ≤ π), x)` → `{x = π}`. **Comprobado en el applet.** | Cada condición del dominio se interseca con la vuelta antes de trocear; una pieza que queda en un punto invalida el troceo. |
| `Solve(((tan(x)) ≠ 0), x)` → `{π / 2 > x, x > π / 2}`: el CAS resuelve la inecuación dentro de un periodo y escribe la cota como `π / 2`. **Comprobado en el applet.** | Los ceros de un denominador trigonométrico no se pueden pedir con la inecuación: se preguntan con la **ecuación** (`Solve((tan(x)) = 0, x)` → `{x = k_{1} π}`), que da la familia. Así el dominio de `1/tan(x)` es `ℝ - {kπ, π/2 + kπ}` y el de `x/sen(x)`, `ℝ - {kπ}` (§ 4.2, `analisis/condiciones.js`). La tolerancia de cotas (`Simplify((1 / 2 π) - (π / 2))` → `0`) sigue en el recorrido para emparejar cotas escritas de otra forma. |
| El dominio de una función con una **inecuación trigonométrica** (`sqrt(sen(x))`, `ln(sen(x))`, `sqrt(tan(x))`) llega acotado a un periodo y con desigualdades **estrictas**: en el navegador, `sqrt(sen(x))` llegó a mostrarse como `(0, π)`, es decir, el CAS escribe `{x < π}` para `Solve((sin(x)) ≥ 0, x)` (deducido del panel; la salida literal de la consola está pendiente de anotar) y sus cotas no dicen si el 0 o el π pertenecen. | La pertenencia de cada cota se **pregunta al CAS** con la condición original: `Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)` → `{x = 0}` (dentro) frente a `{}` (fuera), y `Solve((<exclusión>) ∧ (x = c), x)` vacío (no la anula ninguna exclusión). Así `sqrt(sen(x))` → `[0, π]`, `ln(sen(x))` → `(0, π)` y `1/sqrt(sen(x))` → `(0, π)`, **confirmado en el navegador**. El dominio se presenta como **vuelta** con el periodo: cabecera `Dominio en [0, 2π]:` (cerrada), el conjunto indentado debajo y el aviso de que se repite (`analisis/dominio.js` + `presentacion/dominio.js`). Sin periodo verificado, con dominio ℝ (tautología, `asin(sen(x))`) o si el troceo falla, no se anota vuelta. |
| Consultas de las vías de recorrido añadidas. **Oscilación esencial** (`sin(1/x)`): `Solve(f_1'(x) = 0, x)` devuelve la familia (`{x = 2 / (2 k_{1} π + π)}`), `Simplify(2 / (2 (0) π + π))` → `2 / π` y `f_1(2 / π)` → `1`; **confirmado en el navegador** (el panel muestra `[-1, 1]`). **Dominio en familia** (`x/sin(x)`): los límites laterales se piden en los **polos exactos** (`LimitAbove(f_1, -π)`, `LimitBelow(f_1, 0)`, `LimitAbove(f_1, 0)`, `LimitBelow(f_1, π)`, `LimitAbove(f_1, π)`, `LimitBelow(f_1, 2 π)`), no en sus decimales (un polo tomado por un punto cercano devuelve ~1e15 en vez de `∞`; si supera `LIMITE_ABSURDO = 1e6` se descarta y el trozo no se da por concluyente). **`NSolve(f_1'(x) = 0, x = 3 / 2 π)` devuelve `{?}`** (visto en la consola del navegador: Giac intenta resolver la ecuación con `tan(x/2)` y no puede); `{?}` se clasifica como `indeterminado` en `cas.js`. **La evaluación de la función en un punto queda exacta en el CAS** (`f_1(4.4)` → `4.4 / sin(4.4)`), no decimal: el número se pide con **`N(f_1(4.4))`** (visto con la traza de diagnóstico); con eso el crítico se busca por **bisección** sobre `f_1'` (o diferencias centrales de `f_1`). `NSolve` con semillas exactas queda como respaldo. | Son las consultas de `recorridoPorExtremosDeLaDerivada` (oscilación esencial) y `recorridoAproximadoDeFamilia` (dominio con una familia de puntos excluidos). Si no responden, el recorrido queda «no calculable» con el motivo (`oscilante` o `familia`). |
| Límites laterales en la vuelta `[0, π]`: con `f_1 = 1/tan(x)`, `LimitAbove(f_1, 0)` → `∞`, `LimitBelow(f_1, 1 / 2 π)` → `0`, `LimitAbove(f_1, 1 / 2 π)` → `0` y `LimitBelow(f_1, π)` → `−∞`; con `f_1 = tan(x)`, `LimitAbove(f_1, 0)` → `0`, `LimitBelow(f_1, 1 / 2 π)` → `∞`, `LimitAbove(f_1, 1 / 2 π)` → `−∞` y `LimitBelow(f_1, π)` → `0`. `Extremum(f_1, (0), (1 / 2 π))` y `Extremum(f_1, (1 / 2 π), (π))` → `{}` en las dos. **Comprobado en el applet.** | Los límites laterales de cada trozo son fiables; los trozos sin extremos interiores devuelven `{}` y no estorban. |
| `InflectionPoint(f_1)` devuelve `{}` en las funciones no polinómicas (`sen(x)`, visto en el panel: «Sin puntos de inflexión»). | Se recurre a `Solve(f_1''(x) = 0, x)` y se aceptan solo las soluciones en familia (`{x = k₁ π}`), igual que en los extremos; **comprobado en el dispositivo**: `sen(x)` muestra la familia `x = kπ`. |
| En `tan(x)`, `InflectionPoint(f_1)` sí devuelve el punto, pero con coordenadas simbólicas y la ordenada sin simplificar (`(k₁ π, tan(k₁ π))`, visto en el panel). | Se trata como **familia**: la abscisa se ordena y la ordenada se reduce con `Simplify(tan(k₁ π))` → `0`; si no se reduce, se omite. **Comprobado en el dispositivo**: `tan(x)` muestra `(kπ, 0)`. |
| La derivada puede existir **fuera del dominio** de f: `ln(x)` tiene `f_1'(x) = 1 / x`, y `Solve(f_1'(x) < 0, x)` → `{x < 0}` (visto en el panel como «Decreciente en (−∞, 0)»). | La monotonía y la curvatura se intersecan con el dominio trozo a trozo: `Solve((x < 0) ∧ (x > 0), x)` → `{}`. **Comprobado en el dispositivo**: `ln(x)` ya no muestra decrecimiento y `1/x` conserva sus dos trozos. |
| Una inecuación que se cumple para **todo x** llega como la tautología `{x = x}` (visto en el panel con `x^2`: `Solve(f_1''(x) > 0, x)`). | `analisis/conjuntos.js` la lee como toda la recta (ℝ), no como el punto `x`: `x^2` muestra «Cóncava hacia arriba (⌣) en ℝ» y `e^x` «Creciente en ℝ». |
| La disyunción `∨` dentro de `Solve` no se ha comprobado. | El dominio de las funciones a trozos se resuelve con una consulta por tramo y la unión se hace en `conjuntos.js`. |
| El teclado matemático de GeoGebra **no se desactiva con un booleano**: `showKeyboardOnFocus` se lee como cadena (`"false"`, `"true"`, `"auto"`) y `auto` lo mantiene abierto hasta que el usuario lo cierre. Además, con `perspective: "G"` (solo vista gráfica) `detachKeyboard` en `auto` lo engancha al `<body>`, fuera de `#geogebra-container`, y su clase CSS no está documentada. | Se pasa `showKeyboardOnFocus: "false"` y `detachKeyboard: true`, y un CSS global oculta los contenedores con `keyboard` en la clase o el identificador dentro del applet y entre los hijos de `<body>`. En iOS, además, los campos del applet son `readonly` y se les retira el foco. |
| Safari iOS añade una **barra de accesorios** (↑ ↓ ✓) sobre el teclado para cualquier elemento editable y **no respeta `inputmode="none"`**. | En iOS e iPadOS los campos son `readonly`: no aparecen ni teclado ni barra, y la escritura se hace con la paleta completa (123 / abc / fn). Un respaldo de `keydown` mantiene operativo un teclado físico. |
| Al encender el CAS (`setPerspective("C")`), GeoGebra enfoca la entrada de su vista y en iOS el foco dentro del applet puede abrir además el teclado del sistema sobre la gráfica. | En iOS se marcan `readonly` los campos del applet (los que existen, los que GeoGebra crea después y los que reciban el foco) y se suelta el foco al terminar el encendido (`app.js`, «Campos del applet en iOS»). En un Mac de escritorio no se toca nada. |
| `(pointer: coarse)` describe el **puntero primario**: un iPad con teclado o trackpad puede declararlo fino y dejaría de reconocerse como táctil. | La detección no usa esa media query: `app/src/dispositivo.js` combina el UA, `navigator.platform` y `navigator.maxTouchPoints` (iPadOS se presenta como «Macintosh» con puntos táctiles; un Mac real, con 0). En macOS la paleta no se muestra. |
| `api.getValue(nombre)` devuelve el valor numérico de un deslizador; `getValueString` devuelve `a = 1`, con el nombre incluido. | El panel lee el número con `getValue` y recurre al XML si no estuviera disponible. |
| `registerObjectUpdateListener(nombre, fn)` se dispara al cambiar un deslizador (varias veces por arrastre) y se desregistra solo cuando el objeto se elimina o se limpia la construcción. | El panel registra un listener por parámetro y no acumula escuchas al reconstruir; un retardo de 250 ms evita consultar el CAS en cada paso. |
| El CAS resuelve los parámetros con el valor vigente del deslizador: `Solve(x > a, x)` → `{x > 1}` y, tras `setValue("a", 3)`, `{x > 3}`. | No hace falta sustituir valores en JavaScript: basta repetir la consulta cuando cambia el deslizador. |
| La **ventana visible** se mide con puntos `Corner`: `Corner(1, 1)` (esquina inferior izquierda), `Corner(1, 3)` (esquina superior derecha) y `Corner(1, 5)` (ancho y alto en píxeles), leídos con `api.getXcoord()` / `api.getYcoord()` (métodos documentados de la API). | `geogebra/ventana.js` (`ventanaVisible`) centraliza la medición y elimina siempre los puntos temporales: la usan la leyenda (separación de líneas) y el dibujo de los agujeros en familia (qué `k` caen en pantalla). |
| Una condición booleana con un deslizador también se resuelve: `a >= 0` → `true` con `a = 3` y `false` con `a = -1`. | Queda disponible para comprobar condiciones que solo dependen de un parámetro. |
| `LimitBelow(<expresión>, x0)` y `LimitAbove(<expresión>, x0)` calculan los límites laterales de una expresión en x0; con la expresión de cada tramo no hace falta componer el `If`. | `analisis/fronteras.js` los usa en cada frontera interior. |
| En un salto, `f_1(x0)` devuelve el valor del tramo que incluye el punto; en un hueco devuelve `?`. | La clasificación distingue salto, evitable e indeterminada sin inventar valores. |
| Los límites infinitos llegan como `-∞` o `∞`. | Se clasifican como asíntota vertical. |
| Los límites resuelven los parámetros con el valor vigente del deslizador: `LimitBelow(a*x, 1)` → `2` con `a = 2`. | Las fronteras se actualizan al mover los deslizadores. |
| `Asymptote(<expresión>)` devuelve un conjunto de ecuaciones: `Asymptote(1/x)` → `{y = 0, x = 0}`; `Asymptote((x^2 + 1)/x)` → `{y = x, x = 0}`; `Asymptote(x^2)` → `{}`. | De ahí se extraen solo las verticales (`x = ...`); las horizontales y oblicuas se calculan con límites exactos. |
| `Asymptote` considera que una recta es su propia asíntota (`Asymptote(x)` → `{y = x}`) y redondea las constantes de `atan(x)` (`y = 1.57`). Tampoco detecta las verticales de `tan(x)` (`{}`). | Se descarta la propia recta con `Simplify(f_1 - recta) = 0`; las horizontales se calculan con `Limit` y las verticales de `tan` salen de las exclusiones exactas del dominio. |
| `Limit(f_1, ∞)` y `Limit(f_1, -∞)` devuelven valores exactos (`0`, `1 / 2 π`, `∞`, `?`). | Las horizontales no se redondean. Un `?` en un lado del dominio no se convierte en asíntota ni genera aviso; un lado fuera del dominio (`ln(x)` en `-∞`) ni se consulta. |
| `Limit(f_1 / x, ±∞)` y `Limit(f_1 - m*x, ±∞)` permiten calcular la pendiente y la ordenada de una oblicua; `Simplify(f_1 - ((m) * x + (b)))` devuelve `0` si la función coincide con la recta. | `(x^2 + 1)/x` produce `m = 1`, `b = 0`; `x` produce `0` en la comprobación y no se anuncia como oblicua. |
| `Solve(f_1(x + T) = f_1(x), T)` resuelve la ecuación funcional del periodo y devuelve el **periodo fundamental directamente** (`2*pi` para `sin(x)`), no una familia `{T = …}`. | `periodo.js` acepta el valor suelto (o `T = …`) y lo normaliza (`2*pi` → `2 π`). En una no periódica (`x^2`) la solución depende de `x` o es `0` y el periodo queda oculto. |
| `x = 0`, `y = 4` y `y = (m) * x + (b)` crean rectas nativas con etiqueta propia. `evalCommandGetLabels` devuelve sus nombres (`ec1`, `f`, `g`…). | El dibujo usa ecuaciones implícitas, no puntos auxiliares, y guarda los nombres para poder borrarlas al redibujar. |
| `setColor(obj, 128, 0, 32)`, `setLineStyle(obj, 1)`, `setLineThickness(obj, 2)` y `setLayer(obj, 2)` dejan la recta granate oscuro, discontinua, fina y por encima de la cuadrícula. | Las asíntotas se distinguen de las funciones y de los ejes. |
| `setCaption(obj, "x = 0")`, `setLabelVisible(obj, true)` y `setLabelStyle(obj, 3)` muestran el valor como rótulo; `setFixed(obj, true, false)` evita arrastrarla. | Las etiquetas `x = 0`, `y = 4`, `y = x` y `y = π/2` coinciden con el panel. |
| `Text(<texto>, <punto>, <sustituir>, <LaTeX>, <h>, <v>)` (manual oficial): con el cuarto argumento a `true` dibuja LaTeX anclado a ese punto; `<h>` y `<v>` son la alineación horizontal y vertical (`-1`, `0`, `1`). La leyenda lo usa con `1, -1` (esquina superior izquierda del texto). | El resaltado escribe las coordenadas con `Text("\left(x, y\right)", P_resaltado_n, false, true, 1, 1)` para dejarlas arriba-derecha del punto (visto en el navegador). |
| `Extremum(f_1)` devuelve `{}` en una función periódica (`sen(x)`), como ya se suponía; en cambio `Extremum(f_1, 0, 2*pi)` devuelve los extremos **exactos** del intervalo: `{(π / 2, 1), (3π / 2, -1)}`. La ayuda del comando solo advierte de que es numérico en la vista de álgebra, no en el CAS. | El recorrido de una periódica se apoya en esa consulta. Como el intervalo es abierto, los extremos del borde se añaden con `f_1(0)` (es el caso del máximo de `cos(x)` en 0). |
| `Assume(0 < x < 2 π, Extremum(f_1))` devuelve el mismo resultado exacto y acepta `2*pi` y `2 π` indistintamente. Emite el aviso interno de Giac `ggbextremumfun, ggbextvar declared as global variable(s)`, sin efecto sobre el resultado. | Es el respaldo cuando `Extremum` con intervalo viniera vacío. |
| `Min(f_1, 0, 2*pi)` → `(3π / 2, -1)` y `Max(f_1, 0, 2*pi)` → `(π / 2, 1)`: exactos y correctos aunque la función tenga máximo **y** mínimo en el intervalo (la ayuda del comando avisa de que solo admite un extremo local). | Sirven de respaldo de las cotas cuando `Extremum` no devuelve puntos; en ese caso el recorrido se marca «parcial». |
| `Min({1, -1, 0})` → `-1` y `Max({sqrt(3), 1})` → `sqrt(3)`: ordenan valores exactos, también los simbólicos. | El recorrido elige sus cotas con esas dos consultas, sin aproximar ni comparar en JavaScript. |
| `Simplify((1) < (sqrt(3)))` devuelve `1` (no `true`) y `N(sqrt(3))` devuelve `N sqrt(3)` (no existe evaluación numérica con ese nombre). | No se usan comparaciones booleanas ni aproximaciones para ordenar: solo `Min`/`Max` sobre la lista de candidatos (y, si fallara, la ordenación numérica cuando todos los valores son números). |
| `Solve((cos(x) = 0) ∧ (0 < x < π), x)` → `{x = 1 / 2 π}`: la conjunción con la ventana devuelve **los puntos** de un periodo, no la familia `{x = k₁ π + 1/2 π}`. | Así localiza el recorrido de una periódica con asíntotas los polos dentro de una vuelta (`tan`, `tan(kx)`, `tan²`). |
| La misma consulta escrita `Solve(cos(x) = 0 ∧ 0 <= x <= pi, x)` devuelve la **familia** e ignora la ventana. | Hay que escribir cada condición entre paréntesis, con `∧` y con el símbolo `π`; el texto en ASCII (`<=`, `pi`) no acota. |
| `LimitBelow(f_1, (π / 2))` → `∞` y `LimitAbove(f_1, (π / 2))` → `-∞` con `f_1 = tan(x)`; el punto simbólico funciona con y sin paréntesis. | La imagen de una vuelta de `tan(x)` es `[0, +∞) ∪ (−∞, 0] = ℝ`: la unión de los dos trozos que separa el polo. |
| `f_1(0)` no siempre devuelve `?` cuando la función no está definida en 0: con `ln(x)` el CAS devuelve `-∞` (visto en el panel: «Corte con el eje y: (0, −∞)»). | Un `f_1(0)` infinito se trata igual que `?`: no hay corte con el eje y (`analisis/cortes.js` lo clasifica con `limites.js`) y nunca se escribe `(0, −∞)`. |
| `t_1(x) = If((-1) < x < (1), f_1(x))` crea con `evalCommand` una función nativa restringida al intervalo, y `setLineThickness(t_1, 9)` la engrosa. | El resaltado de un tramo es una función más de la escena (dependiente de `f_1`), se borra con `deleteObject` y no altera `f_1`. Comprobado en el navegador (`geogebra/tramos.js`, §4.2). |
| Al sustituir `k` en una familia del CAS (`1 / 2 π + k_{1} π`) y aplicar `Simplify` se obtiene la abscisa exacta de cada miembro (`1 / 2 π`, `3 / 2 π`, `-1 / 2 π`), que `expresionDe` convierte en sintaxis de GeoGebra. | Las verticales en familia se dibujan dentro de la ventana visible con su rótulo exacto (`x = π/2`, `x = 3π/2`…). Comprobado en el navegador con `tan(x)` (`geogebra/asintotas.js`, §4.2). |
| `Solve(tan(x) = 0, x)` → `{x = k_{1} π}`; `LimitBelow`/`LimitAbove(f_1, 1 / 2 π)` → `0` con `1/tan(x)` y `∞`/`-∞` con `tan(x)`; `LimitBelow`/`LimitAbove(f_1, 0)` → `-∞`/`∞` con `1/tan(x)`. | Las verticales salen también de los ceros de los divisores y las exclusiones (agujeros) se descartan por sus límites: `1/tan(x)` da la familia `x = kπ` y `tan(x)` conserva `1/2π + kπ` (`analisis/asintotas.js`, §4.2). |
| `Asymptote(1 / tan(x))` devuelve solo `{x = 0}`: un representante de la familia `kπ` (visto en el navegador: se dibujaba la recta `x = 0`). | La familia completa sale de los ceros del divisor y una vertical suelta que ya cubre la familia se quita (`Simplify((miembro) − (suelta)) = 0`). |
| `SetPointSize(<punto>, 6)` agranda el punto y `SetPointSize(<punto>, 3)` lo devuelve a su tamaño (marcadores de los agujeros: fondo y círculo hueco). | El resaltado de un agujero es solo un cambio de tamaño de sus dos puntos. Comprobado en el navegador (`geogebra/agujeros.js`, §4.2). |

La configuración de vistas se hace con la opción `perspective` del applet (`"G"` equivale al comando `SetPerspective`).

**Comprobado por la API (3.0/3.3):** el CAS se enciende con `api.setPerspective("C")` y sigue respondiendo al volver a `"G"`; `evalCommandCAS` devuelve `"?"` si la vista CAS no existe; `Domain()` no existe; `getValue("a")` da el valor del deslizador y `registerObjectUpdateListener("a", fn)` se dispara al cambiarlo; `Asymptote(1/x)` → `{y = 0, x = 0}`, `Asymptote((x^2 + 1)/x)` → `{y = x, x = 0}`, `Asymptote(atan(x))` → `{y = 1.57, y = -1.57}` (redondeado: no se usa para horizontales); `Simplify(x - x)` → `0`; el trazo discontinuo de las rectas se consigue con `setLineStyle(obj, 1)` (XML `type="15"`).

## 7. Reconstrucción de escenas

El proyecto debe poder reconstruir una escena completa desde cero.

La función `reconstruirEscena(api)` de `main.js` sigue este procedimiento:

1. Eliminar la construcción anterior mediante `api.newConstruction()`.
2. Comprobar que no quedan objetos.
3. Ejecutar los módulos que construyen la escena.
4. Comprobar el número de objetos resultantes.
5. Devolver el resultado de la operación.

La reconstrucción debe ser reproducible: ejecutar varias veces el mismo proceso debe generar una construcción equivalente, sin acumular objetos de ejecuciones anteriores.

## 8. Exportación de construcciones

**No es un objetivo del proyecto** (decisión tomada: no se implementa la exportación programática a `.ggb`). El formato `.ggb` es el nativo de GeoGebra y, si en algún momento se necesita un archivo, puede guardarse desde el propio menú de GeoGebra; se comprobó que así conserva las rectas de las asíntotas, sus rótulos y estilos.

## 9. Arquitectura modular futura

La estructura podrá ampliarse cuando exista una necesidad funcional real (p. ej. `geometria/`, `estilos/`, `utilidades/`); no se crean archivos, carpetas ni capas de abstracción por anticipado.

La separación entre `matematicas/`, `geogebra/` y `analisis/` es deliberada:

- `matematicas/` no conoce GeoGebra.
- `geogebra/` sabe cómo preguntar a la API y cómo leer sus respuestas, pero no decide qué preguntar.
- `analisis/` decide qué consultas matemáticas hay que hacer y en qué orden.

## 10. Convenciones de programación

- Utilizar módulos ES con `import` y `export`.
- Utilizar nombres descriptivos para funciones y variables.
- Mantener una responsabilidad clara por módulo.
- Evitar duplicar código.
- Evitar funciones excesivamente largas.
- Comentar las partes cuya lógica no resulte evidente.
- Comprobar los errores de las operaciones importantes.
- No introducir dependencias externas sin una justificación clara.
- Mantener separados el código de construcción, la configuración visual y la integración con GeoGebra.
- Evitar modificaciones de archivos que no estén relacionadas con la tarea en curso.

El código debe ser sencillo y comprensible. No se busca una arquitectura sofisticada, sino una arquitectura sólida y mantenible.

## 11. Protocolo de trabajo para el asistente de IA

El asistente de IA participa en el desarrollo del proyecto desde Visual Studio Code.

Debe respetar las siguientes instrucciones:

### Antes de modificar código

1. Leer este README.
2. Examinar los archivos relacionados con la tarea.
3. Comprender la arquitectura existente.
4. Identificar qué archivos necesitan modificarse.
5. Comprobar la documentación oficial si se van a utilizar funcionalidades nuevas de GeoGebra.

### Durante el desarrollo

1. Trabajar de forma incremental.
2. Evitar reescribir archivos completos cuando no sea necesario.
3. No modificar la arquitectura general sin justificación.
4. No introducir dependencias innecesarias.
5. No inventar métodos de la API.
6. No eliminar funcionalidades que ya funcionan.
7. Mantener la compatibilidad con los módulos existentes.
8. Ejecutar `npm test` antes de dar por terminada una etapa del motor matemático.

### Al finalizar cada modificación

1. Indicar qué archivos se han creado o modificado.
2. Explicar brevemente los cambios.
3. Proporcionar el contenido completo de los archivos modificados cuando sea necesario sustituirlos manualmente.
4. Indicar cómo comprobar el funcionamiento.
5. Esperar a que el usuario verifique el resultado antes de continuar con la siguiente etapa.

**No se debe dar por completada una funcionalidad simplemente porque el código parezca correcto. Debe probarse en GeoGebra.**

## 12. Criterios de calidad

Una funcionalidad se considerará terminada cuando:

- El código se ejecute sin errores.
- Las pruebas del motor (`npm test`) se ejecuten sin fallos.
- GeoGebra cree correctamente los objetos.
- Las relaciones matemáticas sean correctas.
- El motor conserve el dominio, las restricciones y las singularidades de la expresión original.
- El cálculo matemático proceda de GeoGebra cuando la integración esté disponible; el motor propio solo interpreta y estructura.
- La reconstrucción no acumule objetos ni produzca resultados inesperados.
- No se hayan roto funcionalidades anteriores.

La precisión matemática tiene prioridad sobre la apariencia visual.

Que las pruebas automáticas pasen no sustituye a la comprobación en GeoGebra.

## 13. Traspaso a la etapa 3: análisis con el CAS

La etapa 3 delega en el CAS de GeoGebra los cálculos que el motor propio no debe hacer y los muestra en el panel: **dominio resuelto** (`Solve`), **fronteras** de los tramos (`LimitBelow`/`LimitAbove`) y **asíntotas** (`Asymptote`, `Limit`, `Simplify`). Se dividió en 3.0 (estudio del CAS), 3.1 (dominio), 3.2 (fronteras), 3.3 (asíntotas y su dibujo) y 3.4 (panel definitivo); cada sub-etapa se cerraba con la confirmación del usuario.

Reglas de la etapa (siguen vigentes):

- **No inventar** métodos ni parámetros del CAS: si la documentación no lo confirma, se prueba en el applet y se anota en §6.3.
- Lo que el CAS no resuelve se presenta como **indeterminado** (`?`); nunca se inventa un valor.
- Un fallo de una consulta no impide dibujar ni vacía el resto del análisis: se acumula en `advertencias`/`sinResolver`.
- El CAS solo se prueba en el applet; las pruebas automáticas usan una **API falsa**.
- No se modifica la representación ya verificada; mensajes en español y comandos en inglés.
- `analisis/` decide **qué** preguntar, `geogebra/cas.js` **cómo**, `matematicas/` no cambia y el análisis es de la función elegida en el panel (por defecto `f_1`; los módulos reciben su `id` y consultan `f_${id}`). Cada módulo recibe `api` y devuelve un informe con resultados y advertencias.
- Verificación de cada sub-etapa: `npm test` en verde, prueba en el navegador con funciones de referencia, reconstrucción reproducible y confirmación del usuario.

### 13.7. Preguntas abiertas y decisiones

- `evalCommandCAS` necesita la vista CAS: se enciende con `api.setPerspective("C")`, se prueba con `1 + 1` y se vuelve a `"G"`. No se usan celdas del CAS, así que no hay resultados acumulados entre reconstrucciones.
- La salida del CAS no siempre coincide con la sintaxis de entrada; `presentacion/casTexto.js` la interpreta para el panel y `geogebra/textoGeoGebra.js` la traduce para el dibujo.
- Un límite indeterminado llega como `?`: en las asíntotas significa «sin asíntota horizontal/oblicua» y no genera aviso.
- No se dibujan familias infinitas de verticales (`tan(x)`): solo se muestran en el panel, con `x = kπ + π/2, k ∈ ℤ` en KaTeX.
- **13.7:** las condiciones que solo dependen de un parámetro (`sqrt(a)`, `raiz(a, x)`, denominadores) se conservan completas en `condiciones.js` (`(a) ≥ 0`, `(a) ≠ 0`…) y se comprueban con el CAS: como no dependen de x, o se cumplen siempre o nunca; si el CAS responde `false`, el dominio queda vacío (∅).

### 13.8. Estado actual y cómo retomar

**Implementado y probado automáticamente** (detalle en §14–§17 y en los módulos de §4.2): etapas 1 y 2; 3.0–3.4 (dominio, fronteras, asíntotas y su dibujo, panel definitivo); 4.1–4.4 (cortes, extremos, monotonía, curvatura); 13.7 (condiciones con parámetros); 5 (recorrido); 6 (agujeros); 7 (periodo); **dominios de las funciones periódicas** (Etapas 1, 1b y 1c: familias por ecuación y vuelta con pertenencia de cotas) y **sus recorridos** (5b/5c/5d; `sin(1/x)` por los puntos críticos y `x/sin(x)` en trozos aproximados; dominio y recorrido pulsables también con exclusiones en familia); selector de la función analizada (`f₁`, `f₂`…). `npm test` en verde con **482 pruebas**. Caché: `?v=20261227m`.

**Verificación del usuario (navegador)**

- **Completada.** Lo comprobado **fuera de las funciones periódicas** es correcto: asíntotas y panel (3.3–3.4), 4.1–4.4 con las funciones de referencia y una a trozos, recorrido de las no periódicas, agujeros de puntos aislados y leyenda. Los **dominios** y los **recorridos de las funciones periódicas** también están cerrados (puntos siguientes); lo que queda abierto está en el resto de funciones periódicas, aparcado.
- **Confirmado antes en el dispositivo (periódicas):** periodo (`sen(x)`→`2π`, `sen(3x)`→`2π/3`, `tan(x)`→`π`); recorrido 5b/5c (ejemplos en §15.2); monotonía y curvatura (cabeceras `Monotonía en (0, 2π):` y `Concavidad en (0, 2π):` con líneas indentadas; puntos de inflexión en familia: `tan(x)` → `(kπ, 0)`, `sen(x)` → `x = kπ`); monotonía y curvatura intersecadas con el dominio (`ln(x)`, `1/x`).
- **Dominios de funciones periódicas: verificados y dados por finalizados** (Etapas 1, 1b y 1c). En el navegador: `1/tan(x)` → `ℝ - {kπ, π/2 + kπ}`; `x/sen(x)`, `1/sen(x)`, `cos(x)/sen(x)` → `ℝ - {kπ}`; `1/cos(x)` → `ℝ - {1/2 π + kπ}`; `sqrt(sen(x))` → `Dominio en [0, 2π]: [0, π]` (el 0 pertenece al dominio); `ln(sen(x))` y `1/sqrt(sen(x))` → `(0, π)`; `sqrt(tan(x))` → `[0, π/2)`; `asin(sen(x))` → `ℝ`; sin cambios en las no trigonométricas. Las consultas de pertenencia de cotas (`Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)`) quedan así confirmadas en el panel.
- **Recorridos de funciones periódicas: verificados y dados por finalizados.** La lista 5b/5c/5d (`sen(x)`, `2·sen(x)+1`, `sen(x)^2`, `tan(x)`, `tan(x)^2`, `tan(2x)`, `1/sen(x)`, `cos(x)/sen(x)`, `1/tan(x)`, `sqrt(sen(x))`), `sin(1/x)` → `[-1, 1]` y `x/sin(x)` → `(-∞, -4.60334] ∪ (1, +∞) (aprox.)`. El **dominio y el recorrido de esos casos son pulsables**: las exclusiones en familia se resaltan concretando los `k` de la ventana visible y el recorrido aproximado con sus cotas numéricas.

**Aparcado: resto de funciones periódicas**

Con los **dominios** (Etapas 1, 1b y 1c) y los **recorridos** de las funciones periódicas cerrados y verificados en el navegador, lo que queda abierto en las periódicas se detalla debajo, junto con el análisis de `f1(x) = x/sen(x)` del ToDo. Las confirmaciones anteriores (periodo, recorrido 5b/5c/5d, monotonía y curvatura) se mantienen. Al volver:

- **Dominios: cerrados y verificados** (Etapas 1, 1b y 1c; ver «Verificación del usuario»). Resumen de lo hecho: (1) los divisores trigonométricos se preguntan por la ecuación (`Solve((tan(x)) = 0, x)` → `{x = k_{1} π}`) y el dominio llega en familia (`soloTrigonometrica` en `analisis/condiciones.js`); (2) las **inecuaciones** trigonométricas (`sqrt(sen(x))`, `ln(sen(x))`, `sqrt(tan(x))`), que el CAS acota a un periodo y con desigualdades estrictas (`{x < π}`), se presentan como **vuelta**: `Dominio en [0, 2π]:` (ventana cerrada) con el conjunto indentado y el aviso de repetición; (3) la **pertenencia de cada cota** de la vuelta se pregunta al CAS con la condición original (`Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)`). Limitación que se queda documentada: un dominio **mixto** (inecuación trigonométrica más restricción no periódica, como `sqrt(x)·sqrt(sen(x))`) o el de un **tramo** con inecuación trigonométrica no lleva vuelta y se presenta como llega; y los formatos literales del CAS para las inecuaciones (`Solve((sin(x)) ≥ 0, x)` → `{x < π}`) están deducidos del panel, no pegados de la consola (§ 6.3).
- **Agujero de `x/sen(x)` (pendiente):** con el dominio en familia, `analisis/agujeros.js` devuelve «indeterminado» (`puntosExcluidos` no admite exclusiones) y no se prueba ningún candidato. Falta probar los miembros de la familia (los que anulan el numerador, o representantes `k = −1, 0, 1`) y decidir cómo se presenta.
- **Asíntotas de `x/sen(x)` (pendiente):** `esPolo` (`analisis/asintotas.js`) prueba solo el representante `k = 0` de la familia `kπ`, que es agujero; `k ≠ 0` son polos y la familia entera se descarta. Es el caso de «familia no uniforme».
- **Recorrido periódico 5b/5c/5d: confirmado por el usuario en el navegador** (todas las funciones de la lista dan el resultado esperado: `sen(x)`, `2·sen(x)+1`, `sen(x)^2`, `tan(x)`, `tan(x)^2`, `tan(2x)`, `1/sen(x)`, `cos(x)/sen(x)`, `1/tan(x)`, `sqrt(sen(x))`). Queda pendiente la reconfirmación de los **agujeros en familia** de `1/tan(x)`.
- **Recorridos de `sin(1/x)` y `x/sin(x)`:** dos vías nuevas al final de `analisis/recorrido.js` (ver § 15.2): **extremos por la derivada** para la oscilación esencial (`sin(1/x)` → `[-1, 1]`, **confirmado en el navegador**) y **trozos aproximados entre puntos excluidos** para el dominio en familia (`x/sin(x)` → `(-∞, -4.60334] ∪ (1, +∞) (aprox.)`, **confirmado en el navegador**). Corregido con los **polos exactos** en los límites, descarte de límites absurdos, regla de **todo o nada**, `{?}` como `indeterminado` en `cas.js` y **búsqueda del crítico por bisección** sobre `f_1'` —pidiendo el número con `N(...)`, porque el CAS deja la evaluación exacta (`f_1(4.4)` → `4.4 / sin(4.4)`), y con **diferencias centrales de `f_1`** si ni así da número— (porque `NSolve(f_1'(x) = 0, x = …)` devuelve `{?}` en `x/sin(x)`); `NSolve` con semillas exactas queda como respaldo. Antes de la bisección, `x/sin(x)` mostraba solo `(1, +∞) (aprox.)` (sin el trozo `(π, 2π)`). Si el CAS no responde a `Solve(f_1'(x) = 0, x)` / `NSolve(f_1'(x) = 0, x = semilla)`, el panel da el motivo: «el límite lateral no existe en un punto del dominio» (`oscilante`) o «el dominio excluye infinitos puntos» (`familia`). Pruebas: 9 casos nuevos en `pruebas/recorrido.test.js` y `{?}` en `pruebas/cas.test.js`.
- **`analisis/periodo.js`:** el respaldo de periodo por subexpresiones trigonométricas (`subexpresionesTrigonometricas`, `verificarUnico`) está en el código pero **no está documentado** en §17 ni tiene pruebas propias.
- **Recorridos con extremos simbólicos** (p. ej. `π/2`): resueltos en la vía no periódica cuando el dominio es **un solo intervalo** (`atan(x)` → `(-π/2, π/2)`, `asin(x)` → `[-π/2, π/2]`): el límite simbólico se conserva como candidato, el orden lo da el CAS con `Min({…})`/`Max({…})` y la inclusión se decide comparando de forma exacta (`mismoResultado` o `Simplify(a − b) = 0`). Con el dominio en **varios trozos** y alguna cota simbólica, el recorrido queda «indeterminado» (no se fusionan intervalos con cotas simbólicas).

**Siguientes pasos**

- **Dominios de funciones periódicas (hecho y confirmado en el navegador):** cerrados en tres pasos. (1) Las restricciones «distinto de» sobre una subexpresión cuya `x` está solo dentro de `sin`/`cos`/`tan` se preguntan por la **ecuación** (`Solve((tan(x)) = 0, x)` → `{x = k_{1} π}`) y el dominio llega en familia: `1/tan(x)` → `ℝ - {kπ, π/2 + kπ}`, `x/sen(x)` → `ℝ - {kπ}` (`analisis/condiciones.js`: `soloTrigonometrica`). (2) Las **inecuaciones** trigonométricas (`sqrt(sen(x))`, `ln(sen(x))`, `sqrt(tan(x))`), que el CAS acota a un periodo con desigualdades estrictas, se presentan como **vuelta** con el periodo: `Dominio en [0, 2π]:`, el conjunto indentado (`.analysis-line--sangria`) y `El dominio se repite en cada vuelta de periodo 2π.` (`analisis/dominio.js`: `informe.vuelta`, con las piezas de `analisis/vuelta.js`; `presentacion/dominio.js`). Para ello el periodo se calcula **antes** que el dominio en `app.js`. (3) La **pertenencia de cada cota** de la vuelta se pregunta al CAS con las condiciones originales (`Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)` no vacío y ninguna exclusión lo anula: `ajustarCotas`/`puntoEnElDominio`), porque la inecuación acotada no dice si el punto entra: `sqrt(sen(x))` → `[0, π]`, `ln(sen(x))` → `(0, π)`, `1/sqrt(sen(x))` → `(0, π)`. `normalizarConjunto` pasa a `conjuntos.js` (se reexporta desde `dominio.js`) y las piezas de la vuelta (`polosDeUnaVuelta`, `partirEnPolos`, `condicionesDeLaVuelta`) a `analisis/vuelta.js`. Pruebas: 11 casos nuevos en `pruebas/analisis.test.js`, 2 en `pruebas/dominioPresentacion.test.js` y 2 de recorrido con el dominio en familia en `pruebas/recorrido.test.js`; README §4.2, §6.3.
- **Resaltado de tramos (hecho y confirmado en el navegador):** al pulsar en el panel una línea de intervalo de **monotonía** o **curvatura** se señala esa parte de la curva con **trazo más grueso** (`geogebra/tramos.js`: `t_1(x) = If(<intervalo>, f_1(x))`, color de `f_1`, `setLineThickness` 9). Un tramo que cubre toda la recta engrosa `f_1` entera; las cotas no dibujables (`k π`) se omiten con advertencia. Solo hay un resaltado a la vez (punto o tramo). Pruebas: `pruebas/tramos.test.js` (11 casos) y los `tramos` comprobados en `monotonia.test.js` y `curvatura.test.js`. Comportamientos anotados en §6.3 (`If(<condición>, f_1(x))` como función y `setLineThickness` en funciones).
- **Resaltado de asíntotas (hecho y confirmado en el navegador):** las líneas de asíntotas finitas llevan `asintotas` con sus rótulos y son pulsables; al pulsarlas la recta se engrosa (grosor 6) y pasa a un granate más vivo (`(200, 0, 60)`), manteniendo el discontinuo (`geogebra/asintotas.js`: `destacarAsintotas` / `quitarDestacadoDeAsintotas`; `resaltado.js`: `resaltarAsintotas`). Pruebas: 5 casos nuevos en `pruebas/asintotasDibujo.test.js` (destacar, rótulo no dibujado, quitar, redibujar y sustitución/limpieza del resaltado) y las líneas con `asintotas` comprobadas en `pruebas/asintotas.test.js`.
- **Asíntotas verticales en familia (hecho y confirmado en el navegador):** las verticales de una familia (`x = 1 / 2 π + k_{1} π`, como las de `tan(x)`) se dibujan **solo dentro de la ventana visible** (`geogebra/asintotas.js`: `dibujarFamiliaVertical`; `k` que entran con tope 60; abscisa exacta con `Simplify` y rótulo `x = π/2`, `x = 3π/2`…; si la ventana no se mide o salen más de 60, ninguna y advertencia). La línea de la familia lleva `asintotasFamilia` y es pulsable: destaca todas sus verticales dibujadas (`destacarFamiliaDeAsintotas`, `resaltarAsintotasEnFamilia`). Pruebas: en `pruebas/asintotasDibujo.test.js` el antiguo caso «no dibuja una familia infinita» pasa a «dibuja solo las de la ventana» y se añaden 5 más (sin ventana, demasiadas, sin `Simplify`, destacar familia y familia no dibujada); en `pruebas/asintotas.test.js`, `formatearValor` y `asintotasFamilia`.
- **Verticales de `1/tan(x)` corregidas (hecho y confirmado en el navegador):** las asíntotas verticales se confirman con límites laterales y admiten los ceros de los divisores (`Solve(<divisor> = 0, x)`). `1/tan(x)` da `x = kπ` (el `x = 0` que salía de `Asymptote` queda cubierto por la familia) y descarta la familia de exclusiones `1/2π + kπ` (agujeros); `tan(x)` conserva su familia de exclusiones (`LimitBelow`/`LimitAbove` infinitos); `(x^2-1)/(x-1)` descarta `x = 1` (límites 2 y 2). Comportamientos anotados en §6.3: `Solve(tan(x) = 0, x)` → `{x = k_{1} π}`, `LimitBelow/LimitAbove(f_1, 1 / 2 π)` → `0` con `1/tan(x)` y `∞`/`-∞` con `tan(x)`. Pruebas: 3 casos nuevos en `pruebas/asintotas.test.js` (`1/tan(x)`, `tan(x)` con límites y `(x^2-1)/(x-1)`) y recuento de consultas de `1/x` actualizado.
- **Resaltado al pulsar (hecho y confirmado en el navegador):** cortes con los ejes, extremos relativos, puntos de inflexión (familias incluidas), tramos de monotonía y curvatura, asíntotas (sueltas y en familia) y **agujeros**: las líneas de agujeros llevan `agujero` (su índice en el informe) y al pulsarlas se agranda el marcador (fondo y círculo hueco, tamaño 3 → 6; en familia, todos los dibujados) con `destacarAgujero` / `resaltarAgujero`; se restaura con `quitarDestacadoDeAgujeros` / `borrarResaltado`. Pruebas: 6 casos nuevos en `pruebas/agujeros.test.js`. El **dominio** y el **recorrido** se resaltan con **segmentos gruesos sobre los ejes** X e Y (`geogebra/intervalos.js`: `dibujarIntervalos`; `resaltado.js`: `resaltarDominio`, `resaltarRecorrido`), recortados a la ventana visible y partidos en las exclusiones; las cotas abiertas y los puntos excluidos se marcan con un **punto blanco de fondo y un círculo hueco** encima (`P_hueco_n_fondo`, `P_hueco_n`, tamaño 6), y las cotas **incluidas** dentro de la ventana con un **punto relleno** (`P_cerrado_n`, tamaño 6): `ℝ - {0}` y `(0, +∞)` se ven abiertos en el punto excluido sin cortar el segmento antes, y el recorrido `[0, +∞)` de `x^2` marca el punto cerrado `(0, 0)`; los **valores aislados** del recorrido (`{−1} ∪ {1}`, constantes) se dibujan también como puntos rellenos; las estructuras con familias (`k π`) no se resaltan (aviso). Pruebas: `pruebas/intervalos.test.js` (18 casos) y los descriptores comprobados en `dominioPresentacion.test.js` y `recorrido.test.js`. Fronteras y avisos no son pulsables.
- **Funciones periódicas: dominios y recorridos cerrados y verificados** (ver «Aparcado» arriba); queda aparcado el resto de las periódicas: el **agujero y las asíntotas de `x/sen(x)`**, los **puntos de inflexión de `1/tan(x)`**, `f1(x) = x/sen(x)`, la documentación y las pruebas de `periodo.js` y la reconfirmación de los **agujeros en familia** de `1/tan(x)`.
- **Aparcados para más adelante (decisión del usuario):** el **iPad** (con y sin teclado externo) y la **recolocación del resaltado de dominio/recorrido al hacer zoom o desplazar la vista** (hoy se dibuja con la ventana visible al analizar; ver «Limitaciones conocidas»).
- **Función analizada seleccionable (hecho y confirmado en el navegador):** con más de una función representada, el panel muestra un selector `f₁`, `f₂`… (`#analysis-function-selector` en `app/index.html`, oculto con una sola función); al elegir otra se limpia el resaltado, se re-preparan sus deslizadores y se relanza su análisis con su etiqueta `f_${id}` (`idAnalizada` en `app/app.js`: sustituye a `funcionUno()`, pasa el `id` a todos los `analizar…`/`…Seguras`, y el título y el `h2` usan `tituloDeFuncion(modelo, id)`). El resaltado y los agujeros usan el **nombre y el color de la función analizada** (`resaltarPuntos`, `resaltarTramos`, `dibujarTramos` y `dibujarAgujeros` aceptan `{ nombre, color }`; por defecto `f_1` y `colorFuncion(0)`). Pruebas: 1 caso nuevo en `pruebas/tramos.test.js` (`If(…, f_2(x))` con `colorFuncion(1)`), 1 en `pruebas/resaltado.test.js` (familia con `f_2(x)`) y 1 en `pruebas/agujeros.test.js` (color distinto). Los botones del selector llevan el color de su curva: todos, una pista en el borde inferior (`borderBottomColor`); el de la función analizada, fondo y borde con ese color y texto legible por contraste (`presentacion/selectorFunciones.js`: `estilosDeBotonSeleccionado`; tiene pruebas en `pruebas/selectorFunciones.test.js`, 5 casos).
- **Atenuación de las funciones (hecho y confirmado en el navegador):** la función analizada conserva su color de la paleta y pasa a grosor 6 (`GROSOR_ANALIZADA`); las demás se aclaran (`colorFuncionAtenuada`, mezcla `MEZCLA_ATENUADA = 0.45` con blanco) y vuelven a grosor 5 (`GROSOR_ATENUADA`), por debajo del 9 del tramo resaltado (`escenaFunciones.js`: `atenuarFunciones`; `leyenda.js`: `atenuarColor`, `colorFuncionAtenuada`). Se aplica al construir la escena (`construirEscenaActual`) y al cambiar de función en el selector (`seleccionarFuncion`), sin reconstruir; la leyenda mantiene los colores vivos. Pruebas: 4 casos nuevos en `pruebas/escenaFunciones.test.js` (`atenuarColor`, `atenuarFunciones` con color y grosor, sin funciones y con fallo de estilo).
- **Tramos con exclusiones del dominio (hecho y confirmado en el navegador):** `intersecarConElDominio` (`analisis/dominio.js`) descuenta ahora las `exclusiones` del informe del dominio con `descontarExclusiones`: con `ℝ - {1}` las condiciones tautológicas (`x = x`) se parten en `x < 1` y `x > 1` (las simbólicas o en familia se ignoran; las cotas cerradas pasan a abiertas). La línea del panel pasa a `Creciente en ℝ - {1}` y `tramosDeEstructura` (`presentacion/lineas.js`) parte `rectaMenosPuntos` en `(-∞, 1)` y `(1, +∞)`, así que el resaltado no cubre el punto excluido. El trazo sigue distinguiendo extremos abiertos y cerrados con `<`/`≤` en la condición del `If` (sin marcas visuales). Además, una condición **tautológica** (`x = x`, como `Solve(f_1''(x) > 0, x)` en `x^3/x`) se cruza con las condiciones del dominio **sin consultar al CAS** (`esTodaLaRecta`; el CAS puede no resolver `(x = x) ∧ (x < 0)`): con dominio `x < 0` ∪ `x > 0`, `x^3/x` da `ℝ - {0}` en concavidad y monotonía, con dos tramos. Pruebas: 4 casos en `pruebas/analisis.test.js` (`descontarExclusiones`, `tramosDeEstructura` y la tautología sin consultas), 2 en `pruebas/monotonia.test.js` y 2 en `pruebas/curvatura.test.js`.

**Limitaciones conocidas**

- Los dominios y los recorridos están cerrados y verificados; lo que queda abierto está en el resto de funciones periódicas, aparcado (ver «Aparcado»): agujero y asíntotas de `x/sen(x)`, puntos de inflexión de `1/tan(x)` y la documentación/pruebas de `periodo.js`.
- El dominio de una función periódica con una **inecuación trigonométrica** se presenta como vuelta (`Dominio en [0, 2π]:` + intervalos indentados + aviso de repetición) y **no se resalta sobre el eje X**. Un dominio **mixto** (inecuación trigonométrica más una restricción no periódica, como `sqrt(x)·sqrt(sen(x))`) o el de un **tramo** con inecuación trigonométrica no lleva vuelta y se presenta como llega.
- Por ahora solo son pulsables las líneas de cortes, extremos, puntos de inflexión, monotonía, curvatura, asíntotas (finas y familias verticales), agujeros, dominio y recorrido; fronteras y avisos no. El resaltado de dominio/recorrido dibuja segmentos sobre los ejes X e Y: si la vista desplazada deja el eje fuera de pantalla no se ven (y al hacer zoom no se recolocan hasta el siguiente análisis; la recolocación al hacer zoom queda **aparcada** por decisión del usuario); los conjuntos con familias **en las cotas o en los puntos** no se resaltan; las **exclusiones** en familia (`ℝ - {kπ}`, dominio y recorrido de `x/sen(x)`) sí: se concretan a los miembros que caen en la ventana visible. Los recorridos aproximados se resaltan con sus cotas numéricas. En las familias se señalan solo los puntos que caen en la ventana visible al analizar (como los agujeros en familia), con tope de 60 puntos. El trazo resaltado respeta los extremos abiertos y cerrados con `<`/`≤` en su condición (`If`), pero no añade marcas visuales en los extremos.
- Las familias de asíntotas verticales (`tan(x)`, `1/tan(x)`) se dibujan solo las que caen en la ventana visible **al analizar**: al hacer zoom o desplazar la vista no se recolocan hasta la próxima representación (igual que los agujeros en familia). Las verticales de `1/tan(x)` ya son las correctas (`x = kπ`): las exclusiones (que allí son agujeros) se descartan por sus límites y los ceros del divisor dan la familia. Los **puntos de inflexión** de `1/tan(x)` siguen aparcados con las periódicas.
- El recorrido de un tramo con restricciones de tangente (`tan(x)` dentro de un trozo) queda «parcial», y las funciones a trozos no usan la vía periódica.
- Las asíntotas `x = 0` e `y = 0` coinciden con los ejes y pueden quedar visualmente superpuestas.
- `Asymptote` puede redondear alguna vertical irracional; las horizontales se calculan con `Limit` exacto y las verticales de `tan` salen de las exclusiones exactas del dominio.
- La primera puesta en marcha del CAS puede tardar varios segundos.

**Para retomar en un chat nuevo**

1. Leer los apartados 13.8 y 14–17 (este documento describe el estado real).
2. Ejecutar `npm test` (debe dar **482 en verde**).
3. La verificación del usuario está hecha: lo no periódico está confirmado y **los dominios y los recorridos de las funciones periódicas están verificados y dados por finalizados**. Queda aparcado el resto de las periódicas.
4. Si se retoma lo aparcado: reproducir lo que falle y anotar en §6.3 cualquier formato real del CAS que aparezca.
5. Próximo trabajo: el **agujero y las asíntotas de `x/sen(x)`** (familia no uniforme `kπ`: `analisis/agujeros.js` y `esPolo` en `analisis/asintotas.js`), los **puntos de inflexión de `1/tan(x)`**, `f1(x) = x/sen(x)`, la documentación y pruebas de `periodo.js` y la reconfirmación de los **agujeros en familia** de `1/tan(x)`; ver «Aparcado» y «Siguientes pasos». El **iPad** y la **recolocación del resaltado de los ejes al hacer zoom** quedan aparcados.

**Archivos clave de 3.3:** `app/src/analisis/asintotas.js`, `app/src/geogebra/asintotas.js`, `app/src/presentacion/asintotas.js`, `app/src/presentacion/latexConjunto.js`, `app/src/geogebra/cas.js`, `app/app.js`, `pruebas/asintotas.test.js` y `pruebas/asintotasDibujo.test.js`.

## 14. Etapa 4: estudio completo de la función

Esta etapa amplía el análisis con el estudio de la forma de la función. Sigue el mismo principio que la etapa 3: **el motor interpreta y estructura; el CAS de GeoGebra calcula**, y cada módulo nuevo se añade a `analisis/` (qué preguntar), `presentacion/` (cómo mostrarlo) y, si procede, `geogebra/` (dibujo). El panel de `app/app.js` sólo presenta los informes.

### 14.1. Comandos de GeoGebra (documentación oficial)

Sintaxis comprobada en el manual oficial (`geogebra.github.io/docs/manual/en/commands/…`). Las variantes CAS son las que usa este proyecto:

| Necesidad | Comando | Variante CAS y valor devuelto |
|---|---|---|
| Cortes con el eje x | `Root` / `Solve` | `Solve(f = 0, x)` → `{x = -1, x = 1}`; `Root(<Polynomial>)` → `{x = -2, x = 2}` |
| Corte con el eje y | — | `f(0)` |
| Extremos | `Extremum` (US) / `TurningPoint` | `Extremum(<Function>)` → conjunto de puntos `{(x, y), …}` |
| Derivada | `Derivative` | `Derivative(f)` → `f'`; `Derivative(f, 2)` → `f''` (también `f'(x)`, `f''(x)`) |
| Monotonía | — (signo de la derivada) | `Solve(Derivative(f) > 0, x)` / `Solve(Derivative(f) < 0, x)` |
| Puntos de inflexión | `InflectionPoint` | `InflectionPoint(<Function>)` → conjunto de puntos |
| Concavidad | — (signo de la segunda derivada) | `Solve(Derivative(f, 2) > 0, x)` / `< 0` |
| Curvatura en un punto | `Curvature` | `Curvature(<Point>, <Object>)` → número (no da intervalos) |

No existe un comando directo de monotonía ni de concavidad por intervalos: se obtienen por el **signo de la primera y la segunda derivada** con `Solve`. Estas consultas con derivadas deben **comprobarse en el applet** antes de darse por buenas y anotarse en §6.3, como exige el protocolo.

### 14.2. Sub-etapas

| Sub-etapa | Contenido | Cómo se verifica |
|---|---|---|
| 4.1 | Cortes con los ejes (raíces en x y `f(0)`). | `x^2 - 1`, `1/x`, `tan(x)`. |
| 4.2 | Extremos: `Extremum(f_1)` y clasificación máximo/mínimo con `f_1''`. | `x^3/3 - x`. |
| 4.3 | Monotonía: intervalos de crecimiento y decrecimiento con el signo de `f_1'`. | `x^3/3 - x`, `(x^2+1)/x`. |
| 4.4 | Curvatura: concavidad con el signo de `f_1''` y puntos de inflexión con `InflectionPoint`. | `x^3/3 - x`, `atan(x)`. |

### 14.3. Estado

- **4.1–4.4 implementadas y probadas automáticamente**: cada una con su análisis en `analisis/`, su presentación en `presentacion/` y sus pruebas con API falsa — `cortes.test.js` (7 casos), `extremos.test.js` (9), `monotonia.test.js` (5) y `curvatura.test.js` (15). Integradas en `app/app.js` (cortes → extremos → monotonía → curvatura) y refrescadas al mover los deslizadores.
  - **Rectas y constantes:** con `f'' ≡ 0` la curvatura queda `sin-curvatura` («Sin intervalos de concavidad ni puntos de inflexión.»): las tautologías `x = x` de `Solve(f_1''(x) = 0, x)` no inventan puntos de inflexión y, si el CAS deja las inecuaciones en `?`, `Simplify(f_1''(x)) = 0` las da por vacías. **Confirmado en el navegador.**
  - Los extremos **periódicos** se presentan como **familia** (`x = …, k ∈ ℤ`) en el panel, sin clasificar ni dibujar; si `Extremum(f_1)` viene vacío se recurre a `Solve(f_1'(x) = 0, x)` y solo se aceptan familias. (Formato real de `Extremum(f_1)` en periódicas: pendiente de confirmar, aparcado con ellas.)
  - Detalles de cada módulo en §4.2 y comandos en §14.1.
- **4.5 (dibujo de puntos): descartada.** Se han retirado `geogebra/puntos.js` y `pruebas/puntosDibujo.test.js` (5 casos); los puntos del análisis ya se señalan al pulsar sus líneas del panel (resaltado).
- **Resaltado al pulsar (primera parte):** las líneas de cortes con los ejes, de extremos y de puntos de inflexión llevan `puntos` y son pulsables; al pulsarlas se señalan sus puntos en la gráfica (`geogebra/resaltado.js`: punto relleno en el color de `f_1` y, a su lado, sus coordenadas en LaTeX con el comando `Text`, en `\left(x, y\right)`) y al volver a pulsarlas se quita; al recalcular el panel la marca se limpia. Las **familias** (`k ∈ ℤ`) se señalan en la **ventana visible** (tope 60 puntos, abscisa simplificada con `Simplify`); si la familia no trae ordenada (`sen(x)` en extremos e inflexión), se calcula por punto con `f_1(x)` — así los extremos de `sen(x)` salen con `1` en los máximos y `−1` en los mínimos. Pruebas: `pruebas/resaltado.test.js` (12 casos) y los `puntos` comprobados en `cortes.test.js`, `extremos.test.js` y `curvatura.test.js`.
- **Resaltado de tramos (hecho y confirmado en el navegador):** las líneas de **monotonía** y **curvatura** llevan `tramos` y son pulsables; al pulsarlas se señala ese intervalo de la curva con **trazo más grueso** (`geogebra/tramos.js`: `t_1(x) = If((<cota>) < x < (<cota>), f_1(x))`, color de `f_1`, `setLineThickness` 9, sin rótulo y fija). Un tramo que cubre toda la recta engrosa `f_1` (`t_1(x) = f_1(x)`); una cota no dibujable (`k π`) omite el tramo con advertencia. Solo hay un resaltado a la vez (punto o tramo): `resaltarTramos` y `borrarResaltado` (`geogebra/resaltado.js`) lo coordinan. Pruebas: `pruebas/tramos.test.js` (11 casos) y los `tramos` comprobados en `monotonia.test.js` y `curvatura.test.js`. Comportamientos anotados en §6.3. Después se añadieron el **resaltado de asíntotas** (rectas más gruesas y con granate más vivo al pulsar su línea), el **dibujo de las verticales en familia dentro de la ventana visible** (`tan(x)` y `1/tan(x)`), el **resaltado de agujeros** (marcador más grande) y el **resaltado de dominio y recorrido** (segmentos gruesos sobre los ejes); ver §13.8, `geogebra/asintotas.js` y `geogebra/intervalos.js`.
- **Confirmado por el usuario** en el navegador con `x^2 - 1`, `1/x`, `sqrt(x)`, `x^3/3 - x`, `atan(x)` y una función a trozos (los errores están solo en periódicas; §13.8).
- **13.7 (condiciones con parámetros):** implementada después (ver §13.7 y §13.8).

**Archivos clave de 4:** `app/src/analisis/{cortes,extremos,monotonia,curvatura}.js`, `app/src/presentacion/{cortes,extremos,monotonia,curvatura,lineas}.js`, `app/src/geogebra/{resaltado,tramos}.js`, `app/app.js` y `pruebas/{cortes,extremos,monotonia,curvatura,resaltado,tramos}.test.js`.

## 15. Etapa 5: Recorrido (imagen)

### 15.1. Método
GeoGebra no tiene comando de recorrido. Se calcula de forma **rigurosa** a partir del dominio y de los extremos: sobre cada intervalo del dominio, `f_1` es continua y su imagen es el intervalo entre el ínfimo y el supremo de `f` en ese intervalo. Esos extremos salen de:

- los **límites** en los extremos del intervalo: `Limit(f_1, ±∞)` en el infinito y `LimitAbove`/`LimitBelow` en puntos finitos (aproximando por dentro, ya comprobado en las fronteras);
- los **valores de los extremos interiores** (`analisis/extremos.js`).

La **unión** de las imágenes de todos los intervalos de dominio es el recorrido. Cada extremo se **cierra** si el valor se alcanza (extremo interior, o extremo del dominio incluido con `f(a)` igual al límite) y se **abre** si es `±∞`, una asíntota o un valor no alcanzado. Las cotas **simbólicas** (`π/2`, `sqrt(3)`…) se conservan como candidatos: cuando todos son números se ordenan en JavaScript y, si alguno es simbólico, el mínimo y el máximo los da el CAS (`Min({…})`/`Max({…})`) y la inclusión se comprueba de forma exacta (`mismoResultado` o `Simplify(a − b) = 0`); esto vale cuando el dominio es **un solo intervalo** (`atan(x)` → `(-π/2, π/2)`, `asin(x)` → `[-π/2, π/2]`). Si falta un límite o algún valor, o hay cotas simbólicas con el dominio en varios trozos, el recorrido queda **«parcial/indeterminado»**; nunca se inventa.

**Funciones periódicas (5b).** En una periódica no existe `Limit(f_1, ±∞)`, pero con el **periodo** `T` (etapa 7) la imagen de `f` en ℝ coincide con la de una vuelta `[0, T]`, y allí `f` es continua y acotada: el recorrido es el intervalo **cerrado** `[m, M]`. Las cotas se piden al CAS, no se calculan aquí:

- ordenadas de `Extremum(f_1, 0, T)`, con `Assume(0 < x < T, Extremum(f_1))` como respaldo (el intervalo es abierto, así que la abscisa puede ser simbólica y solo se usa la ordenada);
- `f_1(0)`, que aporta los extremos que caen justo en el borde de la vuelta (el máximo de `cos(x)` en 0);
- cotas de `Min(f_1, 0, T)` y `Max(f_1, 0, T)`, que rescatan el caso en que `Extremum` venga vacío;

y `m` y `M` se eligen con `Min({…})` y `Max({…})` sobre la lista de candidatos, que comparan valores **exactos** (`sqrt(3)`) sin aproximarlos (comportamientos comprobados en el applet, §6.3). Si no se obtiene la lista de extremos y solo hay cotas de intervalo, el recorrido se marca **«parcial»**. 
**Funciones periódicas con discontinuidades o dominio restringido (5c y 5d).** Cuando el dominio de una periódica no es toda la recta —la recta menos una familia de puntos (`tan(x)`, `tan(kx)`, `tan²(x)`) o un dominio que llega como condiciones resueltas dentro de un periodo (`1/sen(x)`, `1/tan(x)`, `sqrt(sen(x))`)— la vuelta `[0, T]` se **trocea** con él y se resuelve cada trozo.

- Los **polos** interiores se localizan con el CAS a partir de la **condición** de exclusión, no de su solución general: `Solve((cos(x) = 0) ∧ (0 < x < T), x)` → `{x = 1 / 2 π}` (con `∧`, paréntesis y `π`; en ASCII el CAS ignora la ventana, § 6.3). La condición se conserva en el informe del dominio (`condicionesExcluidas`).
- Las **condiciones del dominio** se intersecan con la vuelta cerrada en el CAS: `Solve((<condición>) ∧ (0 ≤ x ≤ T), x)`. Sin condiciones (`tan`), la pieza es la vuelta entera.
- Cada pieza se **parte en los polos interiores** sin pedirle al CAS que los reste con `≠` (con `≠` pierde el trozo anterior al polo, §6.3): se pregunta `Solve((<pieza>) ∧ (x = polo), x)` y, si el polo está dentro, se corta el texto de la pieza con `condicionDeIntervalo` (`0 ≤ x ≤ π` + `1 / 2 π` → `0 ≤ x < 1 / 2 π` y `1 / 2 π < x ≤ π`). Si el polo coincide con una cota (`Simplify(polo − cota) = 0`), no se parte (quedaría un trozo vacío) y la cota se escribe como el polo (`π / 2` → `1 / 2 π`) para reutilizar la forma ya comprobada del límite lateral. No se comparan cotas en JavaScript.
- Cada trozo se resuelve con los **límites laterales** en sus extremos (`LimitAbove`/`LimitBelow`) y los extremos exactos de `Extremum(f_1, a, b)`, que da puntos y no familias.
- La **unión** de los trozos es el recorrido: `tan(x)` → `ℝ`, `tan(x)^2` → `[0, +∞)`, `1/sen(x)` → `(−∞, −1] ∪ [1, +∞)`, `cos(x)/sen(x)` → `ℝ`, `1/tan(x)` → `ℝ - {0}`, `sqrt(sen(x))` → `[0, 1]`.

**Funciones a trozos (5e).** Cada tramo aporta la imagen de su expresión sobre su **intervalo efectivo** (el intervalo declarado recortado por las restricciones de su expresión, resueltas con `Solve`):

- los límites laterales se piden a la **expresión del tramo** (`LimitBelow(x ^ 2, 0)`), no a `f_1`, porque en las fronteras `f_1` salta; en un extremo **incluido** del intervalo efectivo el valor se da por alcanzado (allí la expresión es continua) sin preguntar `expr(x0)`;
- en los intervalos acotados se añaden los extremos interiores del tramo con `Extremum(<expresión>, a, b)` (respaldo `Assume(…)` y `Min`/`Max` de intervalo) y los extremos globales de `f_1` que caen dentro;
- la imagen de un **tramo constante** (sin `x`) es su valor, `Simplify(<expresión>)`;
- la unión puede tener **valores aislados** (saltos, tramos constantes): se escriben como `{valor}` y se conservan si no caen dentro de otro intervalo ni se repiten (`{-1} ∪ {1}`; la vía del resaltado los dibuja como puntos rellenos sobre el eje Y);
- si un tramo tiene restricciones no soportadas (tangente: `cos(x) ≠ 0`) queda sin resolver y el recorrido sale **«parcial»**; si no hay ninguna imagen, «indeterminado».

Lo mismo en una **función constante** normal (`2` → `{2}`; antes daba `(2, 2)`). Las periódicas definidas a trozos no usan la vía periódica (el dominio declarado ya acota los tramos).

### 15.2. Estado
- **Implementado y probado automáticamente** (`pruebas/recorrido.test.js`, 35 casos con API falsa, incluida la regresión de no restar el polo con `≠` y el dominio real de `1/tan(x)`):
  - `app/src/analisis/recorrido.js` (`analizarRecorrido`): intervalos de dominio, límites laterales, fusión e informe, y las dos vías periódicas (`recorridoDePeriodica` para el dominio en toda la recta y `recorridoDePeriodicaPorTrozos` para la vuelta con polos o con dominio restringido);
  - `app/src/presentacion/recorrido.js` (`lineasDeRecorrido`);
  - integración en `app/app.js` **justo después del dominio** en los dos flujos (usa `informeDominio`, el informe de extremos y el del periodo, que ahora se calcula antes).
- Se muestra `Recorrido: …` tras `Dominio:` con la misma tipografía (KaTeX) que el resto del panel.
- **Funciones a trozos (5e):** escalón `{-1 si x < 0; 1 si x ≥ 0}` → `{-1} ∪ {1}`; `{x^2 si x < 0; x si x ≥ 0}` → `[0, +∞)`; un tramo `1/x` en `[−1, 1]` recorta su intervalo con `Solve` → `(-∞, -1] ∪ [1, +∞)`; un tramo con `tan(x)` (restricciones de tangente) deja el recorrido «parcial». **Constantes:** `2` → `{2}` (antes `(2, 2)`). **Confirmado en el navegador.**
- **Funciones periódicas (5b):** `sen(x)` → `[−1, 1]`, `2·sen(x) + 1` → `[−1, 3]`, `sen(x)^2` → `[0, 1]`; las cotas simbólicas se escriben exactas (`[−√3, √3]`).
- **Periódicas con discontinuidades o dominio restringido (5c y 5d):** `tan(x)` → `ℝ`, `tan(x)^2` → `[0, +∞)`, `tan(2x)` → `ℝ`, `1/sen(x)` → `(−∞, −1] ∪ [1, +∞)`, `cos(x)/sen(x)` → `ℝ`, `1/tan(x)` → `ℝ - {0}`, `sqrt(sen(x))` → `[0, 1]` (antes `[0, 0]`). Si la función es periódica pero no se pueden obtener las cotas ni trocear la vuelta, se mantiene «Recorrido: no calculable (función periódica u oscilante)». `cot(x)` no existe en el catálogo: se escribe `1/tan(x)` o `cos(x)/sen(x)`.
- **Oscilación esencial (`sin(1/x)`) y dominio con una familia de puntos excluidos (`x/sin(x)`):**
  - `sin(1/x)` → `[-1, 1]` por los **puntos críticos de la derivada**: `Solve(f_1'(x) = 0, x)` → `{x = 2 / (2 k_{1} π + π)}`; con los representantes `k = 0` y `k = 1` (`Simplify` de la sustitución) se obtienen `1` y `-1`, que son los extremos de la imagen (los límites en `±∞` valen `0`). El límite lateral en 0 no existe, así que la vía por intervalos no sirve: la vía nueva solo se usa cuando esa vía falla por un límite lateral indeterminado (`limiteInteriorIndeterminado`). Si el CAS no diera críticos, el panel diría «Recorrido: no calculable (el límite lateral no existe en un punto del dominio).». **Confirmado en el navegador por el usuario.**
  - `x/sin(x)` → `(-∞, -4.60334] ∪ (1, +∞) (aprox.)` por trozos entre los ceros del seno (`kπ`, con `k = -1, 0, 1, 2`): límites laterales **en los polos exactos** (`LimitAbove(f_1, 0)` → `1`, `LimitBelow(f_1, π)` → `∞`, `LimitAbove(f_1, π)` → `-∞`) y **críticos del trozo por bisección**: se muestrea `f_1'(x)` en 7 puntos interiores y, donde cambia de signo, se biseca hasta `1e-7` (`f_1` en la raíz → `-4.60334`, redondeado a 6 cifras); el CAS devuelve la evaluación en un punto **exacta** (`4.4 / sin(4.4)`), así que se pide el número con `N(...)` (y si ni así da número, la derivada se aproxima con diferencias centrales de `f_1`, `h = 1e-6`); `NSolve` queda como respaldo (con tres semillas exactas). El informe lleva `aproximado: true` y el panel añade `(aprox.)`; el recorrido se puede pulsar y se resalta sobre el eje Y con sus cotas numéricas (y el dominio `ℝ - {kπ}` sobre el X, con huecos en los múltiplos de π de la ventana). La vía es **todo o nada**: si un trozo no se concluye, el panel dice «Recorrido: no calculable (el dominio excluye infinitos puntos).». **Historia de la prueba en el navegador:** (1) la primera versión daba cotas enormes (límites consultados con los **decimales** de los polos: ~1e15 en vez de `∞`); (2) con los polos exactos salió **solo `(1, +∞) (aprox.)`**: el trozo `(π, 2π)` no se concluía porque `NSolve(f_1'(x) = 0, x = 3 / 2 π)` devuelve **`{?}`** (Giac intenta resolver `tan x = x` con `tan(x/2)` y no puede; visto en la consola del navegador), y `{?}` no se estaba clasificando como indeterminado; (3) ahora `{?}` es `indeterminado` en `cas.js`, el crítico se busca por bisección y la regla de todo o nada evita resultados a medias; (4) la evaluación en un punto quedaba **exacta** (`4.4 / sin(4.4)`, no decimal): se pide el número con `N(...)`, y así la bisección encuentra el crítico (`4.4934…` → `-4.60334`). **Confirmado en el navegador por el usuario** (la traza de diagnóstico `Recorrido aproximado:` que se usó para depurarlo ya está retirada del código). Un límite `> LIMITE_ABSURDO = 1e6` se descarta como no concluyente.
- **Confirmado por el usuario (navegador):** `x^2` → `[0, +∞)`, `1/x` → `ℝ - {0}`, `x^3/3 - x` → `ℝ`, `ln(x)` → `ℝ`, `sqrt(x)` → `[0, +∞)`, `LimitAbove`/`LimitBelow` en puntos finitos y **`sin(1/x)` → `[-1, 1]`** con la vía de los puntos críticos.
- **Periódicas (5c y 5d): confirmadas en el navegador.** Con el dominio en familia (Etapa 1) los polos de la vuelta salen de las ecuaciones de `condicionesExcluidas`: `polosDeUnaVuelta` resuelve `Solve(((sin(x)) = 0) ∧ (0 < x < 2 π), x)` → `{x = π}` para `1/sen(x)` y `Solve((cos(x) = 0) ∧ (0 < x < π), x)` → `{x = 1 / 2 π}` para `1/tan(x)` (la de `tan(x) = 0` no da polos interiores). Pruebas nuevas en `pruebas/recorrido.test.js` con ese dominio (`1/sen(x)` → `(-∞, -1] ∪ [1, +∞)`, `1/tan(x)` → `ℝ - {0}`).
- **Extremos simbólicos (no periódicas):** resueltos con un solo intervalo (`atan(x)` → `(-π/2, π/2)`, `asin(x)` → `[-π/2, π/2]`); con el dominio en varios trozos y cotas simbólicas queda «indeterminado».

**Archivos clave de 5:** `app/src/analisis/recorrido.js`, `app/src/presentacion/recorrido.js`, `app/app.js` y `pruebas/recorrido.test.js`.

## 16. Agujeros (discontinuidades evitables)

### 16.1. Método
Un **agujero** es un punto excluido del dominio en el que el límite existe y es **finito** (los dos límites laterales coinciden), como en `f(x) = (x²−1)/(x−1)` en `x = 1`. Se detecta delegando en el CAS:

- **candidatos**: los puntos excluidos aislados del dominio (de `estructurarConjunto`; las familias como las de `tan(x)` se descartan);
- `LimitBelow(f_1, x0)` y `LimitAbove(f_1, x0)`: si ambos son **finitos e iguales** → agujero en `(x0, límite)`; si alguno es **infinito** → asíntota vertical (sin agujero); si **difieren** → salto (no evitable).

**Funciones periódicas con polos (`1/tan(x)`).** El dominio trae los puntos excluidos en familia (`1 / 2 π + k₁ π`, de `cos(x) = 0`, y —tras la Etapa 1— `k₁ π`, de `tan(x) = 0`, que en la vuelta `(0, π)` no da polos interiores), así que se toman como candidatos los **polos de una vuelta** —`polosDeUnaVuelta` (el mismo que usa el recorrido, `analisis/vuelta.js`)— y se les aplica la misma prueba de límites. Si ambos límites son finitos e iguales el agujero se da **en familia**: `x = polo + k · periodo` (`1/tan(x)` → `x = 1 / 2 π + k π`, agujero en `(1 / 2 π, 0)`). `tan(x)` no produce agujeros: en su polo `1 / 2 π` los límites son `±∞`.

**Dibujo de los agujeros en familia.** Son infinitos, así que se dibujan los que caen en la **ventana visible** (`ventanaVisible`: `Corner(1, 1)`, `Corner(1, 3)` y `getXcoord`/`getYcoord`) con la abscisa **exacta** `(<x>) + (<k>) * (<periodo>)` —p. ej. `(1 / 2 * pi) + (-1) * (pi)`— y el mismo marcador que los aislados (punto blanco de fondo + círculo hueco). El texto del CAS se pasa a número solo para decidir qué `k` entran en la ventana (`valorNumerico`, cálculo auxiliar de dibujo). Con más de 60 agujeros en pantalla no se dibuja ninguno y se advierte (`MAXIMO_AGUJEROS`). Si la ventana no se puede medir, tampoco se dibujan y se advierte. Las etiquetas llevan un contador corrido (`P_agujero_1`, `P_agujero_2`…).

Solo se aplica a **funciones normales**: los tramos ya marcan sus huecos con los extremos no incluidos (`geogebra/extremos.js`).

### 16.2. Estado
- **Implementado y probado automáticamente** (`pruebas/agujeros.test.js`, 10 casos con API falsa):
  - `app/src/analisis/agujeros.js` (detección), `app/src/presentacion/agujeros.js` (línea del panel) y `app/src/geogebra/agujeros.js` (dibujo);
  - integración en `app/app.js` tras el recorrido, en los dos flujos, con el informe del periodo.
- El agujero se dibuja como **punto blanco de fondo + círculo hueco**, idéntico a los extremos no incluidos de las funciones a trozos, en el color de `f_1`.
- El panel muestra `Discontinuidad evitable en x = 1 (agujero en (1, 2)).`; no añade ruido si no hay agujeros.
- **Agujeros en familia (periódicas con polos):** `1/tan(x)` muestra `Discontinuidad evitable en x = 1 / 2 π + k π, k ∈ ℤ (agujero en (1 / 2 π, 0)).` y los dibuja (círculo hueco) en los `k` que caen en la ventana visible, con la abscisa exacta `(<x>) + (<k>) * (<periodo>)`; tope de 60 en pantalla. `tan(x)` no produce agujeros (en `1 / 2 π` los límites son `±∞`).
- **Confirmado por el usuario (navegador):** `(x^2-1)/(x-1)` muestra el círculo hueco en `(1, 2)`; `1/x` sin agujero (solo su asíntota); `sin(x)/x` → agujero en `(0, 1)`; la leyenda sigue en su sitio. Los **agujeros en familia** (`1/tan(x)`) quedan **aparcados** con las periódicas (§13.8 «Aparcado»).

**Archivos clave de 16:** `app/src/analisis/agujeros.js`, `app/src/presentacion/agujeros.js`, `app/src/geogebra/agujeros.js`, `app/src/geogebra/ventana.js`, `app/app.js` y `pruebas/agujeros.test.js`.

## 17. Periodo (funciones periódicas)

### 17.1. Método
No hay comando de periodo. Se plantea la **ecuación funcional** con la **expresión explícita** `Solve(f(x + w) = f(x), w)` (la etiqueta `f_1` dentro de `Solve` devuelve `{}` por la API). El CAS devuelve varias familias `w = A·k + c` (con ramas dependientes de `x` y alguna extraneous, como `w = 2kπ + π`, que **no** es periodo). Por eso: de cada familia se extraen como **candidatos** el desplazamiento `c` y el paso `A`; se ordenan por valor (coeficiente respecto a π); y se **verifica** cada uno con `Simplify(f(x + P) − f(x)) = 0`. El periodo fundamental es el **menor candidato verificado** (`sen(3x)` → `2π/3`, `sen(x)` → `2π`). Si ninguno se verifica, `indeterminado` (nunca se inventa).

### 17.2. Estado
- **Implementado y probado automáticamente** (`pruebas/periodo.test.js`, 11 casos con API falsa): `app/src/analisis/periodo.js` (candidatos + verificación), `app/src/presentacion/periodo.js` (texto plano) e integración en `app/app.js` (tras el recorrido, en los dos flujos).
- **Funciones constantes:** no tienen periodo (`estado: "no-periodica"`, sin consultas al CAS); antes `Solve(2 = 2, w)` → `{w = w}` se mostraba como «Periodo: w.». Las tautologías `w = w`/`T = T` se descartan en `periodoValido`. **Confirmado en el navegador.**
- El panel muestra `Periodo: …` **solo cuando se halla**; las funciones no periódicas no añaden ninguna línea.
- **Confirmado en el dispositivo:** `sen(x)`→`2π`, `sen(3x)`→`2π/3`, `tan(x)`→`π`. Los `console.log("PERIODO-DBG", …)` de diagnóstico se han retirado.
- **Pendiente (aparcado con las periódicas):** documentar y probar el respaldo por subexpresiones trigonométricas (`subexpresionesTrigonometricas`, `verificarUnico`) que se añadió para funciones compuestas; hoy no está descrito en §17.1 ni tiene pruebas propias.

**Archivos clave de 17:** `app/src/analisis/periodo.js`, `app/src/presentacion/periodo.js`, `app/app.js` y `pruebas/periodo.test.js`.
