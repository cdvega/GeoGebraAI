# GeoGebraAI

> **Nombre visible de la aplicación: Descartes.**
> El repositorio conserva el nombre GeoGebraAI; la interfaz y la documentación de la aplicación usan **Descartes**.
>
> **Estado actual:** etapas 1 y 2, sub-etapas 3.0–3.4 (análisis con el CAS), 4.1–4.4 (cortes, extremos, monotonía y curvatura), el **Recorrido** (5, incluidas las **funciones periódicas** acotadas y con asíntotas), los **agujeros** (6), las **condiciones con parámetros en el dominio** (13.7) y el **periodo** (7, con verificación de candidatos) implementados; 4.5 (dibujo de puntos) implementado pero **desactivado** a la espera de una nueva idea. **365 pruebas en verde**; caché `?v=20260612zo`. El **periodo está confirmado** en el dispositivo (`sen(x)=2π`, `sen(3x)=2π/3`, `tan(x)=π`) y se han retirado los logs de diagnóstico. Ver §13.8 y §14–§17.

## 1. Descripción del proyecto

GeoGebraAI es un entorno de desarrollo programático para crear construcciones matemáticas y geométricas complejas utilizando **JavaScript y la API oficial de GeoGebra Classic Web**.

El objetivo es generar escenas de GeoGebra mediante código, de forma estructurada, modular, reproducible y verificable.

Las construcciones resultantes deben poder exportarse como archivos `.ggb` independientes, editables y plenamente funcionales en GeoGebra Classic.

El proyecto utiliza el propio motor matemático y geométrico de GeoGebra. No pretende implementar un motor geométrico alternativo ni reproducir sus funcionalidades.

Descartes incorpora además un **motor matemático propio** cuya misión no es calcular, sino **interpretar y estructurar** lo que escribe el usuario: sintaxis, árbol de la expresión, parámetros y restricciones de dominio. Los cálculos (dominio resuelto, límites, discontinuidades, derivadas, extremos y asíntotas) se delegan en los motores de GeoGebra, incluido su CAS. Así, lo que se analiza y lo que se dibuja procede siempre de la misma fuente.

El motor matemático y la representación cubren las **etapas 1 y 2**: interpretación de las expresiones, modelo estructural y dibujo en GeoGebra con deslizadores para los parámetros. La **etapa 3** incorpora el análisis delegado en el CAS (dominio, fronteras y asíntotas) junto con el panel definitivo (sub-etapas 3.0–3.4). La **etapa 4** añade cortes, extremos, monotonía y curvatura (4.1–4.4; el dibujo de puntos 4.5 está implementado pero desactivado a la espera de una nueva idea). El **recorrido** (etapa 5) y los **agujeros** de las discontinuidades evitables (etapa 6) completan el estudio.

## 2. Objetivos principales

- Construir escenas de GeoGebra mediante código JavaScript.
- Utilizar exclusivamente la API oficial de GeoGebra y sus comandos documentados.
- Desarrollar construcciones geométricas y matemáticas complejas.
- Organizar el código mediante módulos especializados.
- Permitir reconstruir una escena completa desde cero.
- Comprobar que las construcciones se ejecutan correctamente.
- Exportar el resultado como archivo `.ggb` independiente y editable.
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
├── output/                     archivos generados (.ggb)
│
├── .github/workflows/          despliegue de app/ en GitHub Pages
├── package.json
└── README.md
```

### 4.1. Carpeta app/

Contiene los archivos responsables de la aplicación web y de la integración con GeoGebra.

**index.html**

- Define la estructura de la página.
- Carga la biblioteca oficial `deployggb.js`.
- Carga el módulo principal `app.js`.
- Contiene el elemento HTML donde se inserta GeoGebra.
- Define la disposición de la vista gráfica: el contenedor del applet y el panel de análisis, con su botón de plegado en pantallas estrechas. La cabecera del panel indica qué función se analiza («Análisis de la función 1»).
- Incluye la paleta matemática de la pantalla de configuración, con sus tres diseños de teclado (123, abc, fn); solo se muestra en iPhone e iPad. El diseño 123 es un teclado de cuatro filas (números, operaciones, paréntesis, potencia y `x`); abc es un QWERTY de tres filas (`qwertyuiop` / `asdfghjklñ` / `zxcvbnm`) con barra espaciadora ancha al final, y fn agrupa las funciones en tres filas de cinco teclas. La cabecera de la paleta incluye, al final de su primera línea y detrás de las teclas de cursor (sin añadir una fila), una tecla **Gráfica** que hace lo mismo que el botón «Representar funciones» y se acorta con puntos suspensivos si el ancho aprieta.

**app.js**

- Configura la instancia de GeoGebra Classic.
- Inicializa GeoGebra mediante `GGBApplet`.
- Recibe el objeto API cuando GeoGebra termina de cargar.
- Entrega la API al módulo principal.
- Reajusta el applet cuando cambia el tamaño de su contenedor (`ResizeObserver`), no solo el de la ventana: es lo que hace que la gráfica se adapte al plegar el panel o al girar el móvil.
- La paleta matemática es el teclado en pantalla de iPhone e iPad: tres diseños (123, abc, fn), teclas de cursor (← →) y borrado (⌫), que insertan en la posición del cursor del campo activo. En un Mac de escritorio no se muestra (clase `con-paleta`): el teclado físico basta y la paleta solo ocuparía sitio.
- Los campos de expresión y de intervalos llevan `inputmode="none"` y `readonly` en iOS e iPadOS: Safari iOS no respeta `inputmode`, así que el `readonly` es lo que garantiza que no aparezcan ni el teclado del sistema ni su barra de accesorios. En iPhone e iPad todo se escribe con la paleta, también si hay un teclado o un trackpad conectados. Fuera de iOS el campo es editable y el teclado (físico o del sistema) funciona con normalidad; un respaldo de `keydown` mantiene operativo un teclado físico en tabletas.
- La detección del dispositivo está en `src/dispositivo.js` (apartado 4.2). No usa `(pointer: coarse)` porque describe el puntero primario y un iPad con trackpad puede declararlo fino.
- Pliega y despliega el panel de análisis en pantallas estrechas (clase `abierto` y `aria-expanded`).
- El panel se actualiza al mover los deslizadores: registra un listener por parámetro y, tras 250 ms sin cambios, vuelve a consultar el dominio y las fronteras con los valores vigentes y muestra la línea `Parámetros: a = 2; b = −1`. La función dibujada sigue siendo paramétrica: los valores no se sustituyen en el dibujo.
- La tarjeta de la función 1 incluye una nota breve que recuerda que el análisis se calcula sobre la función 1 y que las demás solo se representan.
- **Intro representa las funciones**, igual que el botón «Representar funciones»: desde cualquier campo de la configuración (la expresión de una función, la de un tramo o los límites del intervalo). Se atiende en el `keydown` del contenedor de funciones y antes del filtro de `readonly`, así que funciona también con un teclado físico en el iPad, donde los campos no son editables. La tecla **Gráfica** de la paleta llama a la misma función.
- Actúa como punto de entrada de la aplicación.

**style.css**

- Controla la presentación visual de la aplicación.
- Define las dimensiones y distribución de los elementos.
- Gestiona el espacio ocupado por GeoGebra.
- Distribuye la vista gráfica en dos columnas en escritorio y, en pantallas estrechas (≤ 900 px), deja el panel como un cajón inferior que **se superpone** a la gráfica (no la redimensiona): plegado muestra solo su cabecera y, al pulsar «Ver», se despliega hasta el 48 % del alto para dejar más gráfica visible.
- Usa `100dvh` y `env(safe-area-inset-*)` para adaptarse al navegador móvil (barra de URL, notch y barra inferior) y objetivos táctiles de 44 px en dispositivos de puntero grueso.
- Unifica la tipografía del panel de análisis: todas las líneas del resultado (`.analysis-line`) usan la familia de TeX (`KaTeX_Main`) **y la misma talla** —se neutraliza el escalado `1.21em` de KaTeX con `.analysis-line .katex { font-size: 1em }`—, de modo que el texto llano y las fórmulas se ven con la misma letra y el mismo tamaño; el título del panel conserva su estilo. Las líneas hijas de una cabecera del análisis (`.analysis-line--sangria`) van indentadas.

### 4.2. Carpeta app/src/

Contiene la lógica del proyecto.

**main.js**

Es el módulo coordinador.

Sus responsabilidades son:

- Coordinar la ejecución de las construcciones.
- Gestionar la reconstrucción completa de una escena.
- Comprobar el estado de la construcción cuando corresponda.
- Invocar los módulos especializados.

**escena.js**

Contiene actualmente la construcción geométrica de prueba.

Su función `construirEscena(api)` recibe la API de GeoGebra y ejecuta los comandos necesarios para crear los objetos.

En el futuro, esta lógica podrá dividirse en módulos especializados.

**dispositivo.js**

Detección del dispositivo a partir del UA, de `navigator.platform` y de `navigator.maxTouchPoints`. Es JavaScript puro (sin DOM) y tiene pruebas propias en `pruebas/dispositivo.test.js`.

Distingue dos cosas que no deben confundirse:

- `esIOS`: iPhone, iPad y iPadOS. Los campos son `readonly` y se escribe con la paleta. iPadOS 13+ se presenta como «Macintosh» en el UA, pero conserva puntos táctiles (`navigator.maxTouchPoints > 1`); un Mac real no tiene ninguno.
- `esMac`: Mac de escritorio sin pantalla táctil. Los campos son editables con el teclado físico y la paleta matemática no se muestra.

El resto de dispositivos (Windows, Linux, Android) no se ve afectado: conservan los campos editables y la paleta visible.

**matematicas/**

Motor matemático de Descartes. Se describe en el apartado 4.3.

**escenaFunciones.js**

Construye la representación de las funciones configuradas: mide la unidad angular del applet, crea los deslizadores de los parámetros y define una función de GeoGebra por cada una (`f_1`, `f_2`, ...).

El applet se configura para mostrar **solo la vista gráfica** (`perspective: "G"`, el mismo valor que el comando `SetPerspective`). Cada función se colorea con la paleta y se etiqueta junto a la curva con su nombre, `f_1(x)`. Los deslizadores se hacen visibles explícitamente en la vista gráfica porque no hay panel de álgebra. La escala de la vista no se modifica: se mantiene la relación 1:1 entre los ejes para no deformar las gráficas. Los extremos finitos de cada tramo se marcan con un punto relleno o un círculo hueco según estén incluidos o no.

**geogebra/**

Puente con la API oficial de GeoGebra:

- `comandos.js`: ejecutar comandos comprobando su resultado, leer valores del XML de un objeto, eliminar objetos auxiliares y configurar rótulos, colores y visibilidad.
- `unidadAngular.js`: sonda que determina si el applet interpreta grados o radianes.
- `textoGeoGebra.js`: traducción del AST a sintaxis de GeoGebra, incluidos los tramos con `If` y la conversión angular.
- `latex.js`: conversión del AST a LaTeX para la leyenda, con la forma simbólica de cada expresión (parámetros incluidos). Las funciones a trozos se escriben con llaves mediante `\begin{cases}`, una fila por tramo.
- `leyenda.js`: leyenda de la esquina superior izquierda con el nombre, la forma simbólica y el color de cada función, anclada con `Corner(1, 4)` y sin sustituir los valores de los parámetros. La separación entre entradas tiene en cuenta las filas que ocupa cada una (la vista se mide con `ventanaVisible`, ver `ventana.js`); si el renderizador rechazara las llaves, se reintenta con la forma en línea.
- `deslizadores.js`: creación de los deslizadores con su rango, su paso y su valor inicial, y lectura de sus valores actuales (`getValue`, con respaldo en el XML) para el panel de análisis.
- `extremos.js`: marcadores de los extremos de cada tramo, con punto relleno si están incluidos y círculo hueco si no (con un punto blanco debajo para que la curva no se vea a través del agujero), evaluando la expresión del propio tramo; las fronteras interiores donde los dos tramos coinciden en valor no se marcan.
- `asintotas.js`: dibuja las asíntotas finitas de f_1 como rectas nativas (`x = ...`, `y = ...`, `y = m·x + b`) en granate oscuro, con trazo discontinuo, capa 2, fijas y con el valor como rótulo (`setCaption` + `setLabelStyle(3)`). Antes de cada redibujado elimina las rectas anteriores. Las familias infinitas, como las verticales de `tan(x)`, no se dibujan; el panel las sigue mostrando como texto.
- `puntos.js`: dibuja los puntos del análisis (extremos, puntos de inflexión y cortes con los ejes) como puntos nativos rellenos, con color por tipo, rótulo oculto y fijos; elimina los de la ejecución anterior antes de redibujar. Traduce el texto del CAS con `interpretarTextoCAS` + `textoGeoGebra` y omite lo que no se puede traducir (familias con `k`, «?»). (Módulo conservado, pero **desactivado**: ver §14.3.)
- `agujeros.js`: dibuja los agujeros como un **punto blanco de fondo** y un **círculo hueco** encima (mismo estilo que los extremos no incluidos de los tramos), en el color de `f_1`; borra los marcadores de la pasada anterior. Traduce el texto del CAS y omite lo que no se puede dibujar. Los agujeros en familia (periódicas con polos) se dibujan solo los que caen en la **ventana visible**, con la abscisa exacta `(<x>) + (<k>) * (<periodo>)` y un tope de 60 (`MAXIMO_AGUJEROS`); `valorNumerico` pasa el texto del CAS a número solo para decidir qué `k` entran en la ventana.
- `ventana.js`: `ventanaVisible(api)` mide el rectángulo visible con puntos `Corner` temporales (`Corner(1, 1)`, `Corner(1, 3)`, `Corner(1, 5)`) y `api.getXcoord`/`getYcoord`; los elimina siempre. Lo usan la leyenda y el dibujo de los agujeros en familia.
- `cas.js`: encendido del CAS una sola vez (con `api.setPerspective("C")` y vuelta a `"G"`) y envío de expresiones al CAS, clasificando la respuesta como `ok`, `indeterminado`, `no-disponible` o `error`. No decide qué preguntar. El encendido se comparte entre llamadas concurrentes, espera hasta 5 s y el panel reintenta una vez en el primer arranque si el applet aún no ha habilitado la vista CAS.
- Los objetos internos que son puntos llevan nombre con inicial mayúscula (`P_…`): GeoGebra interpreta un par de coordenadas asignado a un nombre en minúscula como un **vector**, y entonces comandos como `SetPointStyle` lo rechazan.

La conversión angular es necesaria porque la API no ofrece un método documentado para fijar la unidad. Si el applet está en grados, `sin(x)` se traduce como `sin(x * 180 / pi)`, que produce la misma gráfica que en radianes. Si la sonda no se puede leer, no se representa nada y se muestra un aviso, en lugar de dibujar en unidades equivocadas.

**analisis/**

Contiene las consultas de análisis delegadas en GeoGebra:

- `condiciones.js`: traduce las restricciones del motor a condiciones para el CAS (inclusiones, exclusiones de la tangente, condiciones sobre parámetros y restricciones imposibles), reutilizando `textoGeoGebra` con la misma unidad angular que el dibujo. También convierte las cotas de cada tramo (`x ≥ 0`, `x < 2`) en condiciones.
- `dominio.js`: decide qué preguntar y en qué orden (en las funciones normales, una sola consulta con todas las inclusiones unidas por `∧`; en las funciones a trozos, una consulta por tramo con su intervalo declarado y las restricciones de su expresión), normaliza el conjunto devuelto, une los resultados de los tramos y produce el informe del dominio, incluida la notación de intervalos. El CAS resuelve los parámetros con el valor vigente de cada deslizador, así que el panel puede repetir la consulta cuando cambian. También comprueba las condiciones que solo dependen de un parámetro (`sqrt(a)`, `raiz(a, x)`): si el CAS las resuelve como `false`, la función no está definida en ningún punto y el dominio queda vacío. Conserva además la condición que produce cada exclusión (`cos(x) = 0`), que necesita el recorrido de las periódicas con asíntotas, y exporta `intersecarConElDominio()`, que recorta la monotonía y la curvatura al dominio (la derivada puede existir fuera de él, como en `ln(x)`).
- `fronteras.js`: límites laterales y discontinuidades en las fronteras interiores de los tramos. Decide qué preguntar al CAS (`LimitBelow`, `LimitAbove` y el valor de f_1 en la frontera) y clasifica salto, discontinuidad evitable, asíntota vertical, continua o indeterminada. No calcula nada por su cuenta.
- `limites.js`: interpreta las respuestas del CAS para los límites (número, fracción, expresión exacta, `∞`/`-∞` o `?`) y compara resultados. Lo comparten `fronteras.js` y `asintotas.js`; no calcula.
- `asintotas.js`: decide qué preguntar para las asíntotas de f_1. Usa `Asymptote(<expresión>)` para las verticales de las funciones normales, las exclusiones exactas del dominio para `tan(x)`, `Limit(f_1, ±∞)` para las horizontales y `Limit(f_1 / x, ±∞)`/`Limit(f_1 - m·x, ±∞)` para las oblicuas. `Simplify(f_1 - recta) = 0` evita presentar una función lineal o constante como su propia asíntota. No consulta un lado del infinito que queda fuera del dominio (`ln(x)` no consulta `-∞`) y un límite `?` en un lado del dominio significa «sin asíntota horizontal/oblicua», no un fallo. No calcula por su cuenta.
- `conjuntos.js`: escribe las condiciones resueltas en notación de intervalos (`[-1, 3)`, `[0, 1) ∪ (1, +∞)`, `ℝ - {1}`), integrando las exclusiones de la tangente; si el texto del CAS no encaja, devuelve `null` y el panel muestra las condiciones originales, sin inventar notación. Ordena además las **familias** para escribirlas como es habitual, con la solución particular delante y el periodo detrás (`k_{1} π + 1 / 2 π` → `1 / 2 π + k_{1} π`, que el panel dibuja `π/2 + kπ`): `ordenarFamilia` reordena la suma, tanto en los valores de una solución (`valorDeSolucion`) como en las cotas de un intervalo, sin calcular ni simplificar.
- `cortes.js`: decide qué preguntar para los cortes con los ejes: `Solve(f_1(x) = 0, x)` para las raíces reales y `f_1(0)` para el corte con el eje y. Clasifica la respuesta por partes (`ok`, `indeterminado`, `no-disponible`, `error`) y la resume en `ok`, `parcial`, `sin-cortes`, `no-disponible` o `error`. No resuelve nada.
- `puntos.js`: interpreta las listas de puntos que devuelve el CAS (`{(-1, 2), (1, -2)}`) sin calcular nada; conserva como texto crudo lo que no tenga forma de punto. Lo comparten el análisis de extremos y el de puntos de inflexión.
- `extremos.js`: decide qué preguntar para los extremos (`Extremum(f_1)`) y los clasifica como máximo o mínimo por el signo de la segunda derivada (`f_1''(x0) > 0` / `< 0`); si el CAS no lo decide, el extremo queda sin clasificar. En funciones periódicas, donde `Extremum` suele venir vacío, recurre a `Solve(f_1'(x) = 0, x)` y presenta los puntos críticos en familia (`x = …, k ∈ ℤ`). No calcula derivadas por su cuenta.
- `monotonia.js`: decide qué preguntar para la monotonía (`Solve(f_1'(x) > 0, x)` y `< 0`) y normaliza la respuesta con el mismo formato que el dominio. Cada condición se **interseca con el dominio** (`intersecarConElDominio`), trozo a trozo, porque la derivada puede existir fuera de él (`ln(x)`); si esa consulta no responde se dejan las condiciones originales. En una función periódica **recorta además cada condición a una vuelta** `(0, T)`: el CAS resuelve estas inecuaciones dentro de un periodo y escribe los trozos que tocan los extremos como semirrectas (`x < ½π` es `(0, ½π)`, `x > 3/2π` es `(3/2π, 2π)`), así que se cierran con los extremos de la vuelta (`recortarALaVuelta`). Un fallo en un lado no vacía el otro; si alguna condición no se puede recortar, no se anuncia la vuelta. No calcula derivadas por su cuenta.
- `curvatura.js`: decide qué preguntar para la curvatura (`Solve(f_1''(x) > 0, x)` y `< 0` para la concavidad, e `InflectionPoint(f_1)` para los puntos de inflexión, reutilizando el parser de puntos). Un fallo en una parte no vacía las demás. Las dos concavidades se **intersecan con el dominio** (`intersecarConElDominio`), igual que la monotonía. Los puntos de `InflectionPoint` con **coordenadas simbólicas** son familias: la abscisa se ordena y la ordenada se **simplifica con el CAS** (`tan(kπ)` → `0`); si no se reduce a un número se omite. Cuando `InflectionPoint` no devuelve nada (funciones no polinómicas, como `sen(x)`), busca las raíces de `f_1''` con `Solve(f_1''(x) = 0, x)` y **solo acepta las soluciones en familia**, porque un cero numérico puede no ser inflexión (`x^4`). En una función periódica las concavidades se recortan además a una vuelta `(0, T)` (`recortarALaVuelta`). No calcula derivadas por su cuenta.
- `recorrido.js`: calcula el recorrido (imagen) de forma rigurosa: sobre cada intervalo del dominio, la imagen es el intervalo entre el ínfimo y el supremo de f (límites en los extremos con `Limit`/`LimitAbove`/`LimitBelow` + valores de los extremos interiores), y el recorrido es su unión. Cierra o abre cada extremo según se alcance; si un valor es simbólico o falta, el recorrido queda «parcial/indeterminado». **Funciones periódicas:** como no hay límite en ±∞, con el periodo `T` la imagen de f en ℝ es la de una vuelta `[0, T]`, donde f es continua y acotada, así que el recorrido es el cerrado `[m, M]` de sus extremos: se piden al CAS las ordenadas de `Extremum(f_1, 0, T)` (con `Assume(0 < x < T, Extremum(f_1))` como respaldo), el valor `f_1(0)` (extremos del borde) y las cotas de `Min`/`Max` de intervalo, y `m` y `M` se eligen con `Min({…})`/`Max({…})`, que comparan valores exactos sin aproximarlos. Las periódicas con **discontinuidades o dominio restringido** trocean la vuelta con él (`condicionesDeLaVuelta` + `recorridoDePeriodicaPorTrozos`): los polos interiores salen de las condiciones de exclusión (`polosDeUnaVuelta`, también usado por los agujeros), cada condición del dominio se interseca con la vuelta en el CAS (`Solve((<condición>) ∧ (0 ≤ x ≤ T), x)`) y la pieza se **parte en los polos por su texto** (`partirEnPolos`, sin restar el polo con `≠` dentro de `Solve`: Giac pierde el trozo anterior, §6.3); cada trozo se resuelve con sus límites laterales y `Extremum(f_1, a, b)`, y la unión es el recorrido (`tan(x)` → `ℝ`, `1/sen(x)` → `(−∞, −1] ∪ [1, +∞)`, `1/tan(x)` → `ℝ - {0}`, `sqrt(sen(x))` → `[0, 1]`). Las funciones a trozos quedan indeterminadas por ahora.
- `agujeros.js`: detecta las discontinuidades evitables de una función normal. Toma los puntos excluidos aislados del dominio y pregunta `LimitBelow`/`LimitAbove`; si ambos límites son finitos e iguales hay agujero (asíntota vertical y salto se descartan). En las periódicas con exclusión en familia (`1/tan(x)`) los candidatos son los polos de una vuelta (`polosDeUnaVuelta`) y el agujero se da **en familia**, marcado con `periodo`. No se aplica a las funciones a trozos (sus huecos ya los marca `geogebra/extremos.js`).
- `periodo.js`: calcula el periodo fundamental con la ecuación funcional `Solve(f_1(x + T) = f_1(x), T)`; toma el generador positivo de la familia (`T = 2kπ` → `2π`) y descarta lo que dependa de `x` o sea trivial. Degrada a «indeterminado»/«no periódica» sin inventar. No calcula por su cuenta.

No calcula nada por su cuenta: la resolución corresponde al CAS.

**presentacion/**

- `latexConjunto.js`: escribe en LaTeX la estructura de un conjunto (`ℝ ∖ {1}`, `[0, 1) ∪ (1, +∞)`, `k ∈ ℤ`), interpretando los valores del CAS con `casTexto.js`; `latexDeValorCAS()` reutiliza ese formato para las familias de asíntotas. Solo formatea: no resuelve ni simplifica.
- `dominio.js`: escribe el dominio resuelto en el panel según su estado (ℝ, ∅, conjunto en intervalos con KaTeX, «indeterminado» con lo que no se pudo resolver, o aviso de CAS no disponible/error). Devuelve líneas de texto o `{ latex, texto }`; el renderizador de KaTeX vive en `app/app.js`. Solo formatea el informe de `analisis/dominio.js`.
- `casTexto.js`: interpreta el **texto** que devuelve el CAS (`k_{1} π + 1 / 2 π`, `sqrt(3)`, `√3`, `log(2, x)`) como un AST de presentación, para poder formatearlo. Entiende las funciones que escribe el CAS, de modo que las raíces y los logaritmos se dibujan como tales y no como un símbolo con un número al lado. Detecta los parámetros enteros internos (`k_{1}`, `k_{2}`…) para escribir `k ∈ ℤ` en lugar del subíndice interno. No evalúa ni simplifica: si no entiende el texto, devuelve `null` y se muestra tal cual.
- `insercion.js`: inserción de texto en un campo a partir de la posición del cursor y de la selección (`insertarTexto`, `borrarAnterior`). Es JS puro con pruebas; lo usa la paleta matemática de la pantalla de configuración, que inserta símbolos y funciones en el campo de expresión activo sin quitarle el foco.
- `lineas.js`: `conSangria(linea)` marca una línea del panel como hija de la cabecera anterior (`Monotonía en (0, 2π):`, `Concavidad en (0, 2π):`); el panel la indenta con la clase `analysis-line--sangria`.
- `parametros.js`: escribe la línea de parámetros del panel (`a = 2; b = −1`), redondeando el ruido de coma flotante. Solo formatea: no calcula ni inventa valores.
- `fronteras.js`: escribe en el panel las discontinuidades de las fronteras (salto, evitable, asíntota vertical) y omite las continuas. Solo formatea el informe de `analisis/fronteras.js`.
- `asintotas.js`: escribe las asíntotas verticales, horizontales y oblicuas, con los valores exactos del CAS (`π/2` en lugar de `1.57`) y el lado del infinito cuando los dos lados difieren. Exporta los rótulos (`x = 0`, `y = 4`, `y = x`) para que la recta dibujada y el panel usen exactamente el mismo texto. Las familias verticales se presentan con KaTeX (`x = kπ + π/2, k ∈ ℤ`), igual que el dominio. Solo formatea el informe de `analisis/asintotas.js`.
- `cortes.js`: escribe los cortes con los ejes (`Corte con el eje x: x = √3`, `Corte con el eje y: (0, −3)`), con los valores exactos del CAS **todos en KaTeX** (las familias añaden `k ∈ ℤ`), y distingue «sin cortes», «no definida en x = 0» y «sin datos». Solo formatea el informe de `analisis/cortes.js`.
- `extremos.js`: escribe cada extremo en su propia línea (`Máximo en (−1, 2/3)`, `Mínimo en (1, −2/3)`, `Extremo en (…)` cuando no se pudo clasificar), con las coordenadas exactas del CAS **en KaTeX**. Solo formatea el informe de `analisis/extremos.js`.
- `monotonia.js`: escribe los intervalos de crecimiento y decrecimiento con la misma maquinaria que el dominio (`estructurarConjunto` + `latexDeConjunto` para KaTeX), con el texto de reserva de `formatearConjunto`. En una función periódica antepone la cabecera de la vuelta (`Monotonía en (0, 2π):`) y escribe los intervalos recortados a ese periodo, **indentados** bajo la cabecera. Solo formatea el informe de `analisis/monotonia.js`.
- `curvatura.js`: escribe las concavidades hacia arriba y hacia abajo, cada una con el signo de su forma entre paréntesis (`Cóncava hacia arriba (⌣) en (0, +∞)`, `Cóncava hacia abajo (⌢) en (-∞, 0)`, con `\smile` y `\frown` en KaTeX), con la misma maquinaria que la monotonía, y una línea por punto de inflexión (`Punto de inflexión en (0, 0)`, con las coordenadas en KaTeX). Las familias se escriben `Puntos de inflexión en (kπ, 0), k ∈ ℤ` si la ordenada se conoce y `Puntos de inflexión en x = kπ, k ∈ ℤ` si no. En una función periódica antepone la cabecera `Concavidad en (0, T):` y las dos líneas de concavidad van indentadas; los puntos de inflexión quedan fuera de la sección. Solo formatea el informe de `analisis/curvatura.js`.
- `recorrido.js`: escribe `Recorrido: [0, +∞)` con la misma maquinaria que el dominio (`latexDeConjunto`) y texto de reserva. Solo formatea el informe de `analisis/recorrido.js`.
- `agujeros.js`: escribe `Discontinuidad evitable en x = 1 (agujero en (1, 2))` por cada agujero, con las coordenadas en KaTeX; los agujeros en familia (con `periodo`) se escriben `Discontinuidad evitable en x = 1 / 2 π + k π, k ∈ ℤ (agujero en (1 / 2 π, 0))`; no añade ruido cuando no hay ninguno. Solo formatea el informe de `analisis/agujeros.js`.
- `periodo.js`: escribe `Periodo: 2π` con KaTeX y texto de reserva, y no muestra nada si no se ha hallado un periodo. Solo formatea el informe de `analisis/periodo.js`.

El panel usa el mismo LaTeX que la leyenda de la vista gráfica (`geogebra/latex.js`) y lo dibuja con **KaTeX**: `textoLeyenda()` para el título de la función, `latexDeConjunto()` para el dominio y `latexDeValorCAS()` para las familias de asíntotas verticales. La línea de parámetros es texto plano (`presentacion/parametros.js`). Si KaTeX no estuviera disponible, el panel cae al texto plano (la forma `informe.conjunto`, los rótulos de las asíntotas y el texto escrito por el usuario), sin romper la representación.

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

**Estado actual.** Las etapas 1 y 2 están implementadas y probadas: sintaxis, AST, parámetros, restricciones estructurales, modelo de funciones normales y a trozos, y representación en GeoGebra con deslizadores. El dominio resuelto, los límites y la clasificación de discontinuidades se delegarán en el CAS de GeoGebra. El plan de esa etapa está en el apartado 13.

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

Contendrá los archivos generados por el proyecto, principalmente las construcciones exportadas en formato `.ggb`.

Los archivos de salida no deben confundirse con el código fuente que genera las construcciones.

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

Es fundamental distinguir ambos lenguajes.

JavaScript se utiliza para:

- Organizar el programa.
- Definir funciones.
- Gestionar parámetros.
- Realizar cálculos auxiliares de presentación, no de análisis matemático.
- Controlar el flujo de ejecución.
- Comunicarse con la API.

Los comandos de GeoGebra se utilizan para:

- Crear puntos.
- Definir funciones.
- Construir rectas y circunferencias.
- Crear intersecciones.
- Definir objetos geométricos.
- Ejecutar operaciones matemáticas propias de GeoGebra, incluido su CAS.

Por ejemplo:

```javascript
api.evalCommand("A = (2, 1)");
api.evalCommand("c = Circle(A, 2)");
```

JavaScript ejecuta las instrucciones y GeoGebra interpreta los comandos geométricos.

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
| `Solve(((tan(x)) ≠ 0), x)` → `{π / 2 > x, x > π / 2}`: el CAS resuelve la inecuación dentro de un periodo y escribe la cota como `π / 2`. **Comprobado en el applet.** | El dominio de `1/tan(x)` llega con la cota `π / 2`; `Simplify((1 / 2 π) - (π / 2))` → `0` reconoce que es el mismo número que el polo `1 / 2 π` y el límite lateral se pide con la forma del polo. |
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
| `Extremum(f_1)` devuelve `{}` en una función periódica (`sen(x)`), como ya se suponía; en cambio `Extremum(f_1, 0, 2*pi)` devuelve los extremos **exactos** del intervalo: `{(π / 2, 1), (3π / 2, -1)}`. La ayuda del comando solo advierte de que es numérico en la vista de álgebra, no en el CAS. | El recorrido de una periódica se apoya en esa consulta. Como el intervalo es abierto, los extremos del borde se añaden con `f_1(0)` (es el caso del máximo de `cos(x)` en 0). |
| `Assume(0 < x < 2 π, Extremum(f_1))` devuelve el mismo resultado exacto y acepta `2*pi` y `2 π` indistintamente. Emite el aviso interno de Giac `ggbextremumfun, ggbextvar declared as global variable(s)`, sin efecto sobre el resultado. | Es el respaldo cuando `Extremum` con intervalo viniera vacío. |
| `Min(f_1, 0, 2*pi)` → `(3π / 2, -1)` y `Max(f_1, 0, 2*pi)` → `(π / 2, 1)`: exactos y correctos aunque la función tenga máximo **y** mínimo en el intervalo (la ayuda del comando avisa de que solo admite un extremo local). | Sirven de respaldo de las cotas cuando `Extremum` no devuelve puntos; en ese caso el recorrido se marca «parcial». |
| `Min({1, -1, 0})` → `-1` y `Max({sqrt(3), 1})` → `sqrt(3)`: ordenan valores exactos, también los simbólicos. | El recorrido elige sus cotas con esas dos consultas, sin aproximar ni comparar en JavaScript. |
| `Simplify((1) < (sqrt(3)))` devuelve `1` (no `true`) y `N(sqrt(3))` devuelve `N sqrt(3)` (no existe evaluación numérica con ese nombre). | No se usan comparaciones booleanas ni aproximaciones para ordenar: solo `Min`/`Max` sobre la lista de candidatos (y, si fallara, la ordenación numérica cuando todos los valores son números). |
| `Solve((cos(x) = 0) ∧ (0 < x < π), x)` → `{x = 1 / 2 π}`: la conjunción con la ventana devuelve **los puntos** de un periodo, no la familia `{x = k₁ π + 1/2 π}`. | Así localiza el recorrido de una periódica con asíntotas los polos dentro de una vuelta (`tan`, `tan(kx)`, `tan²`). |
| La misma consulta escrita `Solve(cos(x) = 0 ∧ 0 <= x <= pi, x)` devuelve la **familia** e ignora la ventana. | Hay que escribir cada condición entre paréntesis, con `∧` y con el símbolo `π`; el texto en ASCII (`<=`, `pi`) no acota. |
| `LimitBelow(f_1, (π / 2))` → `∞` y `LimitAbove(f_1, (π / 2))` → `-∞` con `f_1 = tan(x)`; el punto simbólico funciona con y sin paréntesis. | La imagen de una vuelta de `tan(x)` es `[0, +∞) ∪ (−∞, 0] = ℝ`: la unión de los dos trozos que separa el polo. |

La configuración de vistas se hace con la opción `perspective` del applet (`"G"` equivale al comando `SetPerspective`).

**Comprobado en la etapa 3 (3.0):** el CAS se enciende con el método `api.setPerspective("C")` y sigue respondiendo al volver a `"G"`; `evalCommandCAS` devuelve `"?"` mientras la vista CAS no exista; `Solve(condición, x)` devuelve un conjunto entre llaves (`{x < 1, x > 1}`); las inecuaciones periódicas se resuelven dentro de un periodo; `Domain()` no existe. El puente está en `app/src/geogebra/cas.js`.

**Comprobado con deslizadores:** `getValue("a")` devuelve el valor del deslizador (`getValueString` incluye el nombre); `registerObjectUpdateListener("a", fn)` se dispara al cambiarlo y se desregistra al limpiar la construcción; el CAS resuelve los parámetros con su valor vigente (`Solve(x > a, x)` → `{x > 1}` y `{x > 3}` tras mover `a`; `a >= 0` → `true`/`false`). El panel usa estas comprobaciones para actualizar la línea de parámetros y el dominio.

**Comprobado en 3.3:** `Asymptote(1/x)` → `{y = 0, x = 0}`; `Asymptote((x^2 + 1)/x)` → `{y = x, x = 0}`; `Asymptote(atan(x))` → `{y = 1.57, y = -1.57}` (redondeado, por eso no se usa para horizontales); `Asymptote(x^2)` → `{}`; `Asymptote(tan(x))` → `{}`; `Limit(atan(x), ∞)` → `1 / 2 π`; `Limit((x^2 + 1)/x, ∞)` → `∞`; `Limit((x^2 + 1)/x / x, ∞)` → `1`; `Limit((x^2 + 1)/x - x, ∞)` → `0`; `Simplify(x - x)` → `0`. Para el dibujo, `x = 0`, `y = 4` y `y = (m) * x + (b)` crean rectas; `setLineStyle(obj, 1)` produce el trazo discontinuo (XML `type="15"`), `setCaption` + `setLabelStyle(3)` el rótulo, y `setColor(128, 0, 32)` el granate oscuro. El análisis está en `app/src/analisis/asintotas.js`, la presentación en `app/src/presentacion/asintotas.js` y el dibujo en `app/src/geogebra/asintotas.js`.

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

El formato final de las construcciones será `.ggb`, el formato nativo de GeoGebra.

Los archivos deben:

- Poder abrirse directamente en GeoGebra Classic.
- Conservar los objetos y sus relaciones matemáticas.
- Permitir la edición manual posterior.
- Ser independientes del entorno JavaScript que los generó.

Durante las primeras fases, la exportación puede realizarse mediante la interfaz de GeoGebra.

La exportación programática mediante la API se incorporará cuando sea necesaria y después de verificar su funcionamiento.

## 9. Arquitectura modular futura

A medida que aumente la complejidad, las funcionalidades se distribuirán en módulos especializados.

La estructura podrá evolucionar, por ejemplo, hacia:

```text
app/src/
│
├── main.js
├── escena.js
│
├── escenaFunciones.js    (en uso) representación de las funciones
│
├── matematicas/          (en uso) interpretación y modelo estructural
│
├── geogebra/             (en uso) puente con la API: comandos, sonda angular,
│                          traducción y deslizadores
│
├── analisis/             (en uso) consultas matemáticas delegadas en GeoGebra
│                          y su CAS: dominio, límites, discontinuidades y
│                          asíntotas
│
├── geometria/            (previsto) puntos, rectas, circunferencias e intersecciones
│
├── estilos/              (previsto) configuración visual de los objetos
│
└── utilidades/           (previsto) funciones auxiliares compartidas
```

La separación entre `matematicas/`, `geogebra/` y `analisis/` es deliberada:

- `matematicas/` no conoce GeoGebra.
- `geogebra/` sabe cómo preguntar a la API y cómo leer sus respuestas, pero no decide qué preguntar.
- `analisis/` decide qué consultas matemáticas hay que hacer y en qué orden.

Esta estructura es orientativa. Los módulos se crearán únicamente cuando exista una necesidad funcional real.

No se deben crear archivos, carpetas o capas de abstracción innecesarias por anticipado.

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
- La construcción pueda exportarse y abrirse correctamente en formato `.ggb` cuando corresponda.

La precisión matemática tiene prioridad sobre la apariencia visual.

Que las pruebas automáticas pasen no sustituye a la comprobación en GeoGebra.

## 13. Traspaso a la etapa 3: análisis con el CAS

Esta sección es el punto de partida para quien aborde la etapa 3. Resume qué está hecho, qué falta, qué decisiones ya están tomadas y qué debe verificarse antes de programar.

### 13.1. Punto de partida

- Etapas 1 y 2 terminadas y verificadas en GeoGebra Classic Web: análisis sintáctico, AST, parámetros, restricciones estructurales, modelo de funciones normales y a trozos, representación con deslizadores, leyendas LaTeX y marcadores de extremos.
- `npm test` en verde (a día de hoy, 304 pruebas). Conviene ejecutarlo antes de empezar para confirmar el estado de partida.
- El applet usa la perspectiva `G` (solo vista gráfica) y los diálogos de error están desactivados.
- El panel «Análisis» ya está implementado y muestra dominio, recorrido, agujeros, cortes, extremos, monotonía, curvatura y asíntotas (ver §14–§16).
- Los comportamientos del applet ya comprobados están en el apartado 6.3.

### 13.2. Objetivo y alcance

Delegar en el CAS de GeoGebra los cálculos que el motor propio no debe hacer y mostrarlos en el panel de análisis:

1. **Dominio resuelto**: convertir las restricciones ya capturadas (`x - 1 != 0`, `x >= 0`, `ln(x)`…) en condiciones resueltas.
2. **Fronteras de los tramos**: límites laterales y clasificación de la discontinuidad (salto, evitable o infinita), coherente con los marcadores que ya se dibujan.
3. **Asíntotas**: verticales, horizontales y oblicuas.
4. **Interfaz**: presentar los resultados en el panel, con estados de «sin datos», «indeterminado» y error.

Derivadas, monotonía y extremos se dejaban **fuera** de esta etapa; más tarde se acordó implementarlos, junto con los cortes y la curvatura, en la etapa 4 (§14). No se añaden funcionalidades no solicitadas.

### 13.3. Sub-etapas

| Sub-etapa | Contenido | Cómo se verifica |
|---|---|---|
| 3.0 | Estudio de la API del CAS, sin código de producción: `evalCommandCAS`, cómo se recupera el resultado, si exige la vista CAS visible y cómo se limpia la celda. | Consola del navegador y documentación oficial. |
| 3.1 | Dominio resuelto a partir de las restricciones. | `1/(x - 1)`, `sqrt(x)`, `ln(x)`. |
| 3.2 | Límites laterales y discontinuidades en las fronteras de los trozos. | Un salto, una discontinuidad evitable y una asíntota vertical. |
| 3.3 | Asíntotas y su dibujo granate discontinuo con rótulo. | `1/x`, `(x^2 + 1)/x`, `atan(x)`, `ln(x)`. |
| 3.4 | Panel de análisis y pruebas con la API falsa. | Interfaz y `npm test`. |

No se pasa a la sub-etapa siguiente hasta que el usuario confirme la anterior.

**Estado:** 3.0–3.4 implementadas (estudio del CAS, dominio resuelto, límites laterales y discontinuidades de las fronteras, asíntotas con su dibujo granate discontinuo, y panel definitivo), con `npm test` en verde (304 pruebas). La confirmación en el navegador corresponde al usuario. Las etapas posteriores —4 cortes/extremos/monotonía/curvatura, 5 recorrido y 6 agujeros— se documentan en §14–§16.

### 13.4. Reglas específicas de la etapa

- **No inventar** métodos ni parámetros del CAS. Si la documentación no lo confirma, se prueba en la consola del navegador y se anota el resultado en el apartado 6.3.
- Una consulta que no se puede resolver se presenta como **indeterminado** (`?`, `undefined`); nunca se inventa un valor.
- Las consultas al CAS son frágiles: un fallo en una consulta no debe impedir dibujar las funciones ni vaciar el resto del análisis; se acumula en el informe de advertencias.
- El CAS se ejecuta en el applet, no en Node. Las pruebas automáticas usan una **API falsa** (como en `pruebas/escenaFunciones.test.js`) y no pueden validar el CAS real.
- No se modifica la representación ya verificada (deslizadores, leyendas, marcadores) salvo que la etapa lo exija.
- Los nombres y los mensajes van en español; los comandos de GeoGebra, en inglés.

### 13.5. Diseño previsto

- `app/src/analisis/`: decide **qué** se pregunta y en qué orden (dominio, fronteras, asíntotas).
- `app/src/geogebra/cas.js`: sabe **cómo** preguntar al CAS y cómo leer su respuesta; no decide qué preguntar.
- `app/src/matematicas/`: no cambia de papel; sigue interpretando y estructurando, no calcula.
- El panel de `app/app.js` se limita a presentar el informe que devuelve la capa de análisis.
- El análisis se calcula siempre sobre la función 1; no hay opciones que marcar. La cabecera del panel indica «Análisis de la función 1».
- Cada módulo nuevo recibe `api` como parámetro y devuelve un informe con resultados y advertencias, como `escenaFunciones.js`.

### 13.6. Verificación exigida en cada sub-etapa

1. `npm test` en verde, con pruebas nuevas para toda la lógica que no dependa del applet.
2. Prueba en el navegador con Live Server y al menos dos funciones de referencia: una normal con restricción y otra a trozos con salto.
3. Comprobación de que la reconstrucción sigue siendo reproducible y de que no quedan objetos ni resultados auxiliares del CAS.
4. Confirmación del usuario antes de continuar.

### 13.7. Preguntas abiertas y decisiones

**Resueltas**

- `evalCommandCAS` necesita la vista CAS: se enciende con `api.setPerspective("C")`, se prueba con `1 + 1` y se vuelve a `"G"`. No se usan celdas del CAS, así que no hay resultados acumulados entre reconstrucciones.
- La salida del CAS no siempre coincide con la sintaxis de entrada; `presentacion/casTexto.js` la interpreta para el panel y `geogebra/textoGeoGebra.js` la traduce para el dibujo.
- Un límite indeterminado llega como `?`. En las asíntotas se interpreta como «sin asíntota horizontal/oblicua» y no genera aviso; los errores reales del CAS sí se registran.
- Se decidió no dibujar familias infinitas de verticales (`tan(x)`): se muestran solo en el panel, con `x = kπ + π/2, k ∈ ℤ` en KaTeX.
- **13.7 resuelta:** las condiciones que solo dependen de un parámetro (`sqrt(a)`, `raiz(a, x)`, denominadores parámetro) se conservan completas en `condiciones.js` (`(a) ≥ 0`, `(a) ≠ 0`…) y se comprueban con el CAS. Como no dependen de x, o se cumplen siempre o nunca: si el CAS responde `false`, la función no está definida en ningún punto y el dominio queda vacío (∅).

**Abiertas**

- Falta confirmar en el dispositivo y en un `.ggb` exportado que las rectas de las asíntotas, sus rótulos y sus estilos se conservan al abrir el archivo.

### 13.8. Estado actual y cómo retomar

**Implementado y probado automáticamente**

- Etapas 1 y 2: análisis de expresiones, modelo de funciones, deslizadores, representación, leyendas y marcadores de extremos.
- 3.1: dominio resuelto con `Solve`, incluidas funciones a trozos y exclusiones de `tan(x)`.
- 3.2: límites laterales y discontinuidades en las fronteras interiores.
- 3.3: asíntotas verticales, horizontales y oblicuas:
  - análisis delegado en `Asymptote` y `Limit`, con `Simplify` para no declarar una recta como su propia asíntota;
  - panel con valores exactos y familias como `x = kπ + π/2, k ∈ ℤ` en KaTeX;
  - dibujo de las asíntotas finitas como rectas granate oscuro (`RGB 128, 0, 32`), discontinuas, con grosor 2, capa 2, fijas y con rótulo;
  - actualización al mover deslizadores y borrado de las rectas anteriores al cambiar de función;
  - `ln(x)` no consulta `-∞` ni muestra el aviso de límites que no aplican.
- El encendido del CAS se comparte entre llamadas, espera hasta 5 s y el primer análisis reintenta una vez.
- 3.4: panel definitivo. La presentación del dominio se ha extraído a `app/src/presentacion/dominio.js` (función pura, probada con API falsa), con los textos y estados unificados (incluido el estado `parcial` y el mensaje de error «Dominio: error al consultar el CAS.»). El renderizado de KaTeX sigue en `app.js`, que sólo pinta los informes.
- 13.7: el dominio comprueba las condiciones que solo dependen de un parámetro (`sqrt(a)`, `raiz(a, x)`, denominadores parámetro). Se conservan completas en `condiciones.js` y, si el CAS responde `false` con el valor del deslizador, el dominio queda vacío (∅).

**Estado de pruebas:** `npm test` en verde con **365 pruebas**. Caché de la aplicación: `?v=20260612zo`.

**Pendiente de confirmación del usuario**

- Probar 3.3 en el dispositivo real con `ln(x)`, `1/x`, `(x^2 + 1)/x`, `atan(x)`, `1/(x - 1) + 2` y `tan(x)`, y exportar un `.ggb` para comprobar que conserva las rectas de las asíntotas, sus rótulos y sus estilos.
- Probar 4.1–4.4 con las funciones de referencia y comprobar el formato real del CAS (`Extremum`, `f_1''`, `Solve` de derivadas, `InflectionPoint`); anotarlo en §6.3.
- Revisar visualmente el panel definitivo (3.4) en escritorio y móvil.
- **Periodo (7):** **confirmado** en el dispositivo (`sen(x)`→`2π`, `sen(3x)`→`2π/3`, `tan(x)`→`π`); los `console.log("PERIODO-DBG", …)` de diagnóstico ya se han eliminado.
- **Recorrido de las periódicas (5b y 5c):** **confirmado en el dispositivo** (checklist de cierre): `sen(x)` → `[−1, 1]`, `cos(x)` → `[−1, 1]`, `2·sen(x) + 1` → `[−1, 3]`, `sen(3x)` → `[−1, 1]`, `sen(x)^2` → `[0, 1]`, `a·sen(x)` con el deslizador, `tan(x)` → `ℝ`, `tan(2x)` → `ℝ`, `tan(x)^2` → `[0, +∞)`; `sin(1/x)` y `1/sen(x)` siguen sin ser calculables.
- **Monotonía de las periódicas (9):** **confirmado en el dispositivo** (con `tan(x)` confirmado expresamente): las condiciones se recortan a una vuelta, el panel encabeza con `Monotonía en (0, 2π):` y muestra debajo, indentadas, `Creciente en (0, ½π) ∪ (3/2π, 2π)` y `Decreciente en (½π, 3/2π)`; las no periódicas siguen sin cabecera.
- **Monotonía y curvatura dentro del dominio (11):** **confirmado en el dispositivo**: las condiciones se intersecan con el dominio resuelto trozo a trozo, `ln(x)` ya no muestra decrecimiento y `1/x` conserva sus dos trozos; si alguna consulta falla se dejan las condiciones originales (todo o nada).
- **Curvatura de las periódicas (10):** **confirmado en el dispositivo**: cabecera `Concavidad en (0, 2π):` con sus dos líneas indentadas y puntos de inflexión fuera de la sección; `tan(x)` → `Puntos de inflexión en (kπ, 0), k ∈ ℤ`, `sen(x)` → `Puntos de inflexión en x = kπ, k ∈ ℤ`, `x^4` → sin puntos y `x^3/3 - x` sin cabecera.

**Siguientes pasos**

- **Recorrido de las periódicas con discontinuidades o dominio restringido (5c y 5d):** la vuelta se trocea con el dominio (polos + condiciones); `1/sen(x)` → `(−∞, −1] ∪ [1, +∞)`, `cos(x)/sen(x)` → `ℝ`, `1/tan(x)` → `ℝ - {0}`, `sqrt(sen(x))` → `[0, 1]` (antes daba `[0, 0]`). **Corregido** el fallo observado en el navegador (`tan(x)` → `(−∞, 0]` y `1/tan(x)` → `(−∞, 0)`): venía de restar el polo con `≠` dentro de `Solve`, que pierde el trozo anterior al polo (§6.3); ahora la pieza se corta por su texto. **Pendiente de reconfirmar en el navegador** `tan(x)` → `ℝ`, `tan(2x)` → `ℝ`, `tan(x)^2` → `[0, +∞)`, `1/tan(x)` → `ℝ - {0}`, `1/sen(x)` → `(−∞, −1] ∪ [1, +∞)`, `cos(x)/sen(x)` → `ℝ` y `sqrt(sen(x))` → `[0, 1]`.
- **Agujeros en familia en las periódicas con polos:** `1/tan(x)` → `Discontinuidad evitable en x = 1 / 2 π + k π, k ∈ ℤ (agujero en (1 / 2 π, 0)).` en el panel **y dibujados** (círculo hueco) en los `k` de la ventana visible; `tan(x)` sin agujeros (en su polo los límites son `±∞`). **Pendiente de confirmar en el navegador** junto con la reconfirmación del recorrido.
- **4.5 (desactivado):** reactivar el dibujo de puntos cuando se acuerde la nueva idea.

**Limitaciones conocidas**

- Las familias infinitas de asíntotas verticales de `tan(x)` no se dibujan; solo se muestran en el panel. Los agujeros en familia sí se dibujan, pero solo los que caen en la ventana visible al analizar: al hacer zoom o desplazar la vista no se recolocan hasta la próxima representación.
- El análisis es siempre de `f_1`; las demás funciones solo se representan.
- Las asíntotas `x = 0` e `y = 0` coinciden con los ejes y pueden quedar visualmente superpuestas.
- `Asymptote` puede redondear alguna vertical irracional; las horizontales se calculan con `Limit` exacto y las verticales de `tan` salen de las exclusiones exactas del dominio.
- La primera puesta en marcha del CAS puede tardar varios segundos.

**Para retomar en un chat nuevo**

1. Leer los apartados 13.8 y 14–17 (este documento describe el estado real).
2. Ejecutar `npm test` (debe dar **365 en verde**).
3. Abrir con Live Server y revisar el resto (asíntotas + `.ggb`, recorrido, agujeros); el **periodo ya está confirmado** en el dispositivo.
4. Revisar el resto (asíntotas + `.ggb`, recorrido, agujeros) sin reabrir lo ya verificado y anotar cualquier formato real del CAS en §6.3.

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
| 4.5 | Dibujo de los puntos del análisis (extremos, inflexión y cortes) en la vista gráfica. Implementado y **desactivado** a la espera de una nueva idea. | `x^3/3 - x`, `x^2 - 1`, `2x + 1`. |

### 14.3. Estado

- **4.1 implementada y probada automáticamente** (cortes con los ejes):
  - `app/src/analisis/cortes.js`: `Solve(f_1(x) = 0, x)` para las raíces reales y `f_1(0)` para el corte con el eje y; clasificación por partes con estados `ok`, `parcial`, `sin-cortes`, `no-disponible` y `error`.
  - `app/src/presentacion/cortes.js`: líneas del panel con valores exactos, singular/plural, familias con `k` en KaTeX y los mensajes «sin cortes» / «no definida en x = 0» / «sin datos».
  - Integración en `app/app.js` (cálculo inicial y refresco al mover los deslizadores).
  - Pruebas: `pruebas/cortes.test.js` (7 casos con API falsa).
- **4.2 implementada y probada automáticamente** (extremos):
  - `app/src/analisis/puntos.js`: interpreta las listas de puntos del CAS, tolerante a formatos (compartido con 4.4).
  - `app/src/analisis/extremos.js`: `Extremum(f_1)` y clasificación máximo/mínimo por el signo de `f_1''`; degrada a «sin clasificar» si el CAS no decide.
  - `app/src/presentacion/extremos.js`: una línea por extremo con coordenadas exactas.
  - Integración en `app/app.js` (tras los cortes) y pruebas `pruebas/extremos.test.js` (9 casos con API falsa).
  - Los extremos **periódicos** (p. ej. `sin(x)`), cuyas abscisas llevan el parámetro entero, se presentan como **familia** (`x = …, k ∈ ℤ`) en el panel y **no** se clasifican como máximo/mínimo ni se dibujan. Si `Extremum(f_1)` viene **vacío** (habitual en periódicas), se recurre a `Solve(f_1'(x) = 0, x)` y solo se aceptan las soluciones en **familia**; los puntos críticos numéricos se descartan (podrían ser inflexiones). Formato real de `Extremum(f_1)` pendiente de confirmar en el applet.
- **4.3 implementada y probada automáticamente** (monotonía):
  - `app/src/analisis/monotonia.js`: `Solve(f_1'(x) > 0, x)` y `< 0`, normalizado con `normalizarConjunto`; un lado indeterminado no vacía el otro.
  - `app/src/presentacion/monotonia.js`: intervalos con `estructurarConjunto` + `latexDeConjunto` (igual que el dominio).
  - Integración en `app/app.js` (tras los extremos) y pruebas `pruebas/monotonia.test.js` (5 casos con API falsa).
- **4.4 implementada y probada automáticamente** (curvatura):
  - `app/src/analisis/curvatura.js`: `Solve(f_1''(x) > 0, x)` / `< 0` e `InflectionPoint(f_1)`; reutiliza `normalizarPuntos`.
  - `app/src/presentacion/curvatura.js`: concavidades (KaTeX, igual que la monotonía) y una línea por punto de inflexión.
  - Integración en `app/app.js` (tras la monotonía) y pruebas `pruebas/curvatura.test.js` (6 casos con API falsa).
- **4.5 implementada pero DESACTIVADA temporalmente** (dibujo de puntos): se conservan `app/src/geogebra/puntos.js` y `pruebas/puntosDibujo.test.js` (5 casos), pero `app/app.js` ya no llama a `dibujarPuntos`; los puntos no se dibujan a la espera de una nueva idea. Los envoltorios de cortes/extremos/curvatura siguen devolviendo `{ informe, lineas }` para poder reactivarlo.
- **Pendiente de confirmación del usuario:** probar 4.1–4.4 en el dispositivo con `x^2 - 1`, `1/x`, `tan(x)`, `sqrt(x)`, `x^3/3 - x`, `atan(x)` y una función a trozos; comprobar el formato real del CAS.
- **Siguiente paso:** la condición de dominio con parámetros (13.7).

**Archivos clave de 4.1:** `app/src/analisis/cortes.js`, `app/src/presentacion/cortes.js`, `app/app.js` y `pruebas/cortes.test.js`.

**Archivos clave de 4.2:** `app/src/analisis/puntos.js`, `app/src/analisis/extremos.js`, `app/src/presentacion/extremos.js`, `app/app.js` y `pruebas/extremos.test.js`.

**Archivos clave de 4.3:** `app/src/analisis/monotonia.js`, `app/src/presentacion/monotonia.js`, `app/app.js` y `pruebas/monotonia.test.js`.

**Archivos clave de 4.4:** `app/src/analisis/curvatura.js`, `app/src/presentacion/curvatura.js`, `app/app.js` y `pruebas/curvatura.test.js`.

**Archivos clave de 4.5:** `app/src/geogebra/puntos.js`, `app/app.js` y `pruebas/puntosDibujo.test.js`.

## 15. Etapa 5: Recorrido (imagen)

### 15.1. Método
GeoGebra no tiene comando de recorrido. Se calcula de forma **rigurosa** a partir del dominio y de los extremos: sobre cada intervalo del dominio, `f_1` es continua y su imagen es el intervalo entre el ínfimo y el supremo de `f` en ese intervalo. Esos extremos salen de:

- los **límites** en los extremos del intervalo: `Limit(f_1, ±∞)` en el infinito y `LimitAbove`/`LimitBelow` en puntos finitos (aproximando por dentro, ya comprobado en las fronteras);
- los **valores de los extremos interiores** (`analisis/extremos.js`).

La **unión** de las imágenes de todos los intervalos de dominio es el recorrido. Cada extremo se **cierra** si el valor se alcanza (extremo interior, o extremo del dominio incluido con `f(a)` igual al límite) y se **abre** si es `±∞`, una asíntota o un valor no alcanzado. Si un límite o valor es simbólico (no ordenable) o falta, el recorrido queda **«parcial/indeterminado»**; nunca se inventa.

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

Sigue fuera: las funciones a trozos.

### 15.2. Estado
- **Implementado y probado automáticamente** (`pruebas/recorrido.test.js`, 27 casos con API falsa, incluida la regresión de no restar el polo con `≠` y el dominio real de `1/tan(x)`):
  - `app/src/analisis/recorrido.js` (`analizarRecorrido`): intervalos de dominio, límites laterales, fusión e informe, y las dos vías periódicas (`recorridoDePeriodica` para el dominio en toda la recta y `recorridoDePeriodicaPorTrozos` para la vuelta con polos o con dominio restringido);
  - `app/src/presentacion/recorrido.js` (`lineasDeRecorrido`);
  - integración en `app/app.js` **justo después del dominio** en los dos flujos (usa `informeDominio`, el informe de extremos y el del periodo, que ahora se calcula antes).
- Se muestra `Recorrido: …` tras `Dominio:` con la misma tipografía (KaTeX) que el resto del panel.
- **Funciones a trozos:** por ahora `Recorrido: indeterminado` (se abordará aparte, por la continuidad en las fronteras).
- **Funciones periódicas (5b):** `sen(x)` → `[−1, 1]`, `2·sen(x) + 1` → `[−1, 3]`, `sen(x)^2` → `[0, 1]`; las cotas simbólicas se escriben exactas (`[−√3, √3]`).
- **Periódicas con discontinuidades o dominio restringido (5c y 5d):** `tan(x)` → `ℝ`, `tan(x)^2` → `[0, +∞)`, `tan(2x)` → `ℝ`, `1/sen(x)` → `(−∞, −1] ∪ [1, +∞)`, `cos(x)/sen(x)` → `ℝ`, `1/tan(x)` → `ℝ - {0}`, `sqrt(sen(x))` → `[0, 1]` (antes `[0, 0]`). Si la función es periódica pero no se pueden obtener las cotas ni trocear la vuelta, se mantiene «Recorrido: no calculable (función periódica u oscilante)»; es el caso de las oscilantes sin periodo (`sin(1/x)`). `cot(x)` no existe en el catálogo: se escribe `1/tan(x)` o `cos(x)/sen(x)`.
- **Pendiente de confirmación del usuario (navegador):** `x^2` → `[0, +∞)`, `1/x` → `ℝ − {0}`, `x^3/3 − x` → `ℝ`, `ln(x)` → `ℝ`, `sqrt(x)` → `[0, +∞)`; que `LimitAbove`/`LimitBelow` en puntos finitos dan el valor esperado; en las periódicas acotadas, `sen(x)`, `cos(x)`, `2·sen(x) + 1`, `sen(3x)` (periodo `2π/3`), `sen(x)^2` y `a·sen(x)` con el deslizador; y en las que tienen asíntotas, `tan(x)` → `ℝ`, `tan(2x)` → `ℝ` (comprueba de paso la ventana con periodo fraccionario) y `tan(x)^2` → `[0, +∞)`. Los recorridos con extremos simbólicos (p. ej. `π/2`) siguen quedando «parcial» a la espera de tratamiento.

**Archivos clave de 5:** `app/src/analisis/recorrido.js`, `app/src/presentacion/recorrido.js`, `app/app.js` y `pruebas/recorrido.test.js`.

## 16. Agujeros (discontinuidades evitables)

### 16.1. Método
Un **agujero** es un punto excluido del dominio en el que el límite existe y es **finito** (los dos límites laterales coinciden), como en `f(x) = (x²−1)/(x−1)` en `x = 1`. Se detecta delegando en el CAS:

- **candidatos**: los puntos excluidos aislados del dominio (de `estructurarConjunto`; las familias como las de `tan(x)` se descartan);
- `LimitBelow(f_1, x0)` y `LimitAbove(f_1, x0)`: si ambos son **finitos e iguales** → agujero en `(x0, límite)`; si alguno es **infinito** → asíntota vertical (sin agujero); si **difieren** → salto (no evitable).

**Funciones periódicas con polos (`1/tan(x)`).** El dominio trae los puntos excluidos en familia (`1 / 2 π + k₁ π`, de `cos(x) = 0`), así que se toman como candidatos los **polos de una vuelta** —`polosDeUnaVuelta` (el mismo que usa el recorrido, `analisis/recorrido.js`, ahora exportado)— y se les aplica la misma prueba de límites. Si ambos límites son finitos e iguales el agujero se da **en familia**: `x = polo + k · periodo` (`1/tan(x)` → `x = 1 / 2 π + k π`, agujero en `(1 / 2 π, 0)`). `tan(x)` no produce agujeros: en su polo `1 / 2 π` los límites son `±∞`.

**Dibujo de los agujeros en familia.** Son infinitos, así que se dibujan los que caen en la **ventana visible** (`ventanaVisible`: `Corner(1, 1)`, `Corner(1, 3)` y `getXcoord`/`getYcoord`) con la abscisa **exacta** `(<x>) + (<k>) * (<periodo>)` —p. ej. `(1 / 2 * pi) + (-1) * (pi)`— y el mismo marcador que los aislados (punto blanco de fondo + círculo hueco). El texto del CAS se pasa a número solo para decidir qué `k` entran en la ventana (`valorNumerico`, cálculo auxiliar de dibujo). Con más de 60 agujeros en pantalla no se dibuja ninguno y se advierte (`MAXIMO_AGUJEROS`). Si la ventana no se puede medir, tampoco se dibujan y se advierte. Las etiquetas llevan un contador corrido (`P_agujero_1`, `P_agujero_2`…).

Solo se aplica a **funciones normales**: los tramos ya marcan sus huecos con los extremos no incluidos (`geogebra/extremos.js`).

### 16.2. Estado
- **Implementado y probado automáticamente** (`pruebas/agujeros.test.js`, 10 casos con API falsa):
  - `app/src/analisis/agujeros.js` (detección), `app/src/presentacion/agujeros.js` (línea del panel) y `app/src/geogebra/agujeros.js` (dibujo);
  - integración en `app/app.js` tras el recorrido, en los dos flujos, con el informe del periodo.
- El agujero se dibuja como **punto blanco de fondo + círculo hueco**, idéntico a los extremos no incluidos de las funciones a trozos, en el color de `f_1`.
- El panel muestra `Discontinuidad evitable en x = 1 (agujero en (1, 2)).`; no añade ruido si no hay agujeros.
- **Agujeros en familia (periódicas con polos):** `1/tan(x)` muestra `Discontinuidad evitable en x = 1 / 2 π + k π, k ∈ ℤ (agujero en (1 / 2 π, 0)).` y los dibuja (círculo hueco) en los `k` que caen en la ventana visible, con la abscisa exacta `(<x>) + (<k>) * (<periodo>)`; tope de 60 en pantalla. `tan(x)` no produce agujeros (en `1 / 2 π` los límites son `±∞`).
- **Pendiente de confirmación del usuario (navegador):** `(x^2-1)/(x-1)` debe mostrar el círculo hueco en `(1, 2)`; `1/x` sin agujero (solo su asíntota); `sin(x)/x` → agujero en `(0, 1)`; `1/tan(x)` → línea de familia en el panel **y** círculos huecos en los agujeros que caen en la ventana visible; `tan(x)` sin agujeros; la leyenda sigue en su sitio. Confirmar que GeoGebra no simplifica `f_1` al dibujarla (si no mostrara el hueco, se vería y ajustaríamos).

**Archivos clave de 16:** `app/src/analisis/agujeros.js`, `app/src/presentacion/agujeros.js`, `app/src/geogebra/agujeros.js`, `app/src/geogebra/ventana.js`, `app/app.js` y `pruebas/agujeros.test.js`.

## 17. Periodo (funciones periódicas)

### 17.1. Método
No hay comando de periodo. Se plantea la **ecuación funcional** con la **expresión explícita** `Solve(f(x + w) = f(x), w)` (la etiqueta `f_1` dentro de `Solve` devuelve `{}` por la API). El CAS devuelve varias familias `w = A·k + c` (con ramas dependientes de `x` y alguna extraneous, como `w = 2kπ + π`, que **no** es periodo). Por eso: de cada familia se extraen como **candidatos** el desplazamiento `c` y el paso `A`; se ordenan por valor (coeficiente respecto a π); y se **verifica** cada uno con `Simplify(f(x + P) − f(x)) = 0`. El periodo fundamental es el **menor candidato verificado** (`sen(3x)` → `2π/3`, `sen(x)` → `2π`). Si ninguno se verifica, `indeterminado` (nunca se inventa).

### 17.2. Estado
- **Implementado y probado automáticamente** (`pruebas/periodo.test.js`, 9 casos con API falsa): `app/src/analisis/periodo.js` (candidatos + verificación), `app/src/presentacion/periodo.js` (texto plano) e integración en `app/app.js` (tras el recorrido, en los dos flujos).
- El panel muestra `Periodo: …` **solo cuando se halla**; las funciones no periódicas no añaden ninguna línea.
- **Comportamiento comprobado en el applet (vía API):** `Solve(f_1(x + T) = f_1(x), T)` con la **etiqueta** devuelve `{}`; con la **expresión explícita** (`Solve(Simplify(f(x+w) − f(x)) = 0, w)`) devuelve varias familias `w = A·k + c`, incluidas ramas en `x` y alguna **extraneous** (p. ej. `w = 2kπ + π`, que no es periodo). De ahí que se **verifique** cada candidato con `Simplify(f(x + P) − f(x)) = 0` y se elija el menor verificado (`sen(3x)`→`2π/3`, `sen(x)`→`2π`). Ver §6.3.
- **Confirmado en el dispositivo:** `sen(x)`→`2π`, `sen(3x)`→`2π/3`, `tan(x)`→`π`. Los `console.log("PERIODO-DBG", …)` de diagnóstico se han retirado.
- **Recorrido de las periódicas: hecho (5b y 5c, §15.2).** Con el periodo, la imagen de una vuelta `[0, T]` es el recorrido: `sen(x)` → `[−1, 1]` (antes «no calculable»), `2·sen(x) + 1` → `[−1, 3]`, `sen(x)^2` → `[0, 1]`; y si la vuelta tiene polos, se corta por ellos: `tan(x)` → `ℝ`, `tan(x)^2` → `[0, +∞)`.

**Archivos clave de 17:** `app/src/analisis/periodo.js`, `app/src/presentacion/periodo.js`, `app/app.js` y `pruebas/periodo.test.js`.
