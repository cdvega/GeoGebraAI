# GeoGebraAI

> **Nombre visible de la aplicación: Descartes.**
> El repositorio conserva el nombre GeoGebraAI; la interfaz y la documentación de la aplicación usan **Descartes**.

## 1. Descripción del proyecto

GeoGebraAI es un entorno de desarrollo programático para crear construcciones matemáticas y geométricas complejas utilizando **JavaScript y la API oficial de GeoGebra Classic Web**.

El objetivo es generar escenas de GeoGebra mediante código, de forma estructurada, modular, reproducible y verificable.

Las construcciones resultantes deben poder exportarse como archivos `.ggb` independientes, editables y plenamente funcionales en GeoGebra Classic.

El proyecto utiliza el propio motor matemático y geométrico de GeoGebra. No pretende implementar un motor geométrico alternativo ni reproducir sus funcionalidades.

Descartes incorpora además un **motor matemático propio** cuya misión no es calcular, sino **interpretar y estructurar** lo que escribe el usuario: sintaxis, árbol de la expresión, parámetros y restricciones de dominio. Los cálculos (dominio resuelto, límites, discontinuidades, derivadas, extremos y asíntotas) se delegan en los motores de GeoGebra, incluido su CAS. Así, lo que se analiza y lo que se dibuja procede siempre de la misma fuente.

El motor matemático y la representación cubren las **etapas 1 y 2**: interpretación de las expresiones, modelo estructural y dibujo en GeoGebra con deslizadores para los parámetros. La delegación del análisis en el CAS de GeoGebra se incorporará en las etapas siguientes.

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
- Incluye la paleta matemática de la pantalla de configuración, con sus tres diseños de teclado (123, abc, fn); solo se muestra en iPhone e iPad. El diseño 123 es un teclado de cuatro filas (números, operaciones, paréntesis, potencia y `x`); abc es un QWERTY de tres filas (`qwertyuiop` / `asdfghjklñ` / `zxcvbnm`) con barra espaciadora ancha al final, y fn agrupa las funciones en tres filas de cinco teclas.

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
- El panel se actualiza al mover los deslizadores: registra un listener por parámetro y, tras 250 ms sin cambios, vuelve a consultar el dominio con los valores vigentes y muestra la línea `Parámetros: a = 2; b = −1`. La función dibujada sigue siendo paramétrica: los valores no se sustituyen en el dibujo.
- La tarjeta de la función 1 incluye una nota breve que recuerda que el análisis se calcula sobre la primera función con expresión y que las demás solo se representan.
- Actúa como punto de entrada de la aplicación.

**style.css**

- Controla la presentación visual de la aplicación.
- Define las dimensiones y distribución de los elementos.
- Gestiona el espacio ocupado por GeoGebra.
- Distribuye la vista gráfica en dos columnas en escritorio y, en pantallas estrechas (≤ 900 px), deja el panel como un cajón inferior que **se superpone** a la gráfica (no la redimensiona): plegado muestra solo su cabecera y, al pulsar «Ver», se despliega hasta el 48 % del alto para dejar más gráfica visible.
- Usa `100dvh` y `env(safe-area-inset-*)` para adaptarse al navegador móvil (barra de URL, notch y barra inferior) y objetivos táctiles de 44 px en dispositivos de puntero grueso.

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
- `leyenda.js`: leyenda de la esquina superior izquierda con el nombre, la forma simbólica y el color de cada función, anclada con `Corner(1, 4)` y sin sustituir los valores de los parámetros. La separación entre entradas tiene en cuenta las filas que ocupa cada una; si el renderizador rechazara las llaves, se reintenta con la forma en línea.
- `deslizadores.js`: creación de los deslizadores con su rango, su paso y su valor inicial, y lectura de sus valores actuales (`getValue`, con respaldo en el XML) para el panel de análisis.
- `extremos.js`: marcadores de los extremos de cada tramo, con punto relleno si están incluidos y círculo hueco si no (con un punto blanco debajo para que la curva no se vea a través del agujero), evaluando la expresión del propio tramo; las fronteras interiores donde los dos tramos coinciden en valor no se marcan.
- `cas.js`: encendido del CAS una sola vez (con `api.setPerspective("C")` y vuelta a `"G"`) y envío de expresiones al CAS, clasificando la respuesta como `ok`, `indeterminado`, `no-disponible` o `error`. No decide qué preguntar.
- Los objetos internos que son puntos llevan nombre con inicial mayúscula (`P_…`): GeoGebra interpreta un par de coordenadas asignado a un nombre en minúscula como un **vector**, y entonces comandos como `SetPointStyle` lo rechazan.

La conversión angular es necesaria porque la API no ofrece un método documentado para fijar la unidad. Si el applet está en grados, `sin(x)` se traduce como `sin(x * 180 / pi)`, que produce la misma gráfica que en radianes. Si la sonda no se puede leer, no se representa nada y se muestra un aviso, en lugar de dibujar en unidades equivocadas.

**analisis/**

Contiene las consultas de análisis delegadas en GeoGebra:

- `condiciones.js`: traduce las restricciones del motor a condiciones para el CAS (inclusiones, exclusiones de la tangente, condiciones sobre parámetros y restricciones imposibles), reutilizando `textoGeoGebra` con la misma unidad angular que el dibujo. También convierte las cotas de cada tramo (`x ≥ 0`, `x < 2`) en condiciones.
- `dominio.js`: decide qué preguntar y en qué orden (en las funciones normales, una sola consulta con todas las inclusiones unidas por `∧`; en las funciones a trozos, una consulta por tramo con su intervalo declarado y las restricciones de su expresión), normaliza el conjunto devuelto, une los resultados de los tramos y produce el informe del dominio, incluida la notación de intervalos. El CAS resuelve los parámetros con el valor vigente de cada deslizador, así que el panel puede repetir la consulta cuando cambian.
- `conjuntos.js`: escribe las condiciones resueltas en notación de intervalos (`[-1, 3)`, `[0, 1) ∪ (1, +∞)`, `ℝ - {1}`), integrando las exclusiones de la tangente; si el texto del CAS no encaja, devuelve `null` y el panel muestra las condiciones originales, sin inventar notación.

No calcula nada por su cuenta: la resolución corresponde al CAS.

**presentacion/**

- `latexConjunto.js`: escribe en LaTeX la estructura de un conjunto (`ℝ ∖ {1}`, `[0, 1) ∪ (1, +∞)`, `k ∈ ℤ`), interpretando los valores del CAS con `casTexto.js`. Solo formatea: no resuelve ni simplifica.
- `casTexto.js`: interpreta el **texto** que devuelve el CAS (`k_{1} π + 1 / 2 π`, `sqrt(3)`, `√3`, `log(2, x)`) como un AST de presentación, para poder formatearlo. Entiende las funciones que escribe el CAS, de modo que las raíces y los logaritmos se dibujan como tales y no como un símbolo con un número al lado. Detecta los parámetros enteros internos (`k_{1}`, `k_{2}`…) para escribir `k ∈ ℤ` en lugar del subíndice interno. No evalúa ni simplifica: si no entiende el texto, devuelve `null` y se muestra tal cual.
- `insercion.js`: inserción de texto en un campo a partir de la posición del cursor y de la selección (`insertarTexto`, `borrarAnterior`). Es JS puro con pruebas; lo usa la paleta matemática de la pantalla de configuración, que inserta símbolos y funciones en el campo de expresión activo sin quitarle el foco.
- `parametros.js`: escribe la línea de parámetros del panel (`a = 2; b = −1`), redondeando el ruido de coma flotante. Solo formatea: no calcula ni inventa valores.

El panel usa el mismo LaTeX que la leyenda de la vista gráfica (`geogebra/latex.js`) y lo dibuja con **KaTeX**: `textoLeyenda()` para el título de la función y `latexDeConjunto()` para el dominio. La línea de parámetros es texto plano (`presentacion/parametros.js`). Si KaTeX no estuviera disponible, el panel cae al texto plano (la forma `informe.conjunto` y el texto escrito por el usuario), sin romper la representación.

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
7. `app.js` pide al CAS el dominio de la primera función (`Solve`) y lo muestra en el panel lateral de la vista gráfica, junto a la representación; un fallo del CAS deja el dominio sin datos y no afecta al dibujo.

El motor matemático no dibuja y GeoGebra no interpreta la sintaxis escrita por el usuario. El análisis (dominio resuelto, límites, discontinuidades...) se incorporará en la etapa siguiente, delegado en el CAS de GeoGebra.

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
| Tras volver a `"G"`, el CAS sigue respondiendo. | Se enciende una sola vez, al cargar el applet, y luego se trabaja con la sola vista gráfica. |
| `Solve(<condición>, x)` en el CAS devuelve un conjunto entre llaves con las condiciones separadas por comas, que representa una unión: `{x < 1, x > 1}`. | Ese conjunto es el formato de entrada del dominio resuelto. |
| Las inecuaciones periódicas se resuelven dentro de un periodo: `Solve(cos(x) ≠ 0, x)` → `{π / 2 > x, π / 2 < x < 3π / 2, x > 3π / 2}`. | Para `tan(x)` hace falta un tratamiento aparte; el resultado no sirve tal cual como dominio. |
| No existe el comando `Domain`. | El dominio se obtiene con `Solve`. |
| Los comandos respaldados por el CAS (`Solve`, `Limit`, `Asymptote`) devuelven objetos indefinidos (`?` o `{}`) si la vista CAS no se ha encendido. | El encendido debe ocurrir antes de cualquier consulta de análisis. |
| `Solve(<condición1> ∧ <condición2>, x)` combina y simplifica: `(x - 1 ≠ 0) ∧ (x ≥ 0)` → `{0 ≤ x < 1, x > 1}`. | Basta una consulta por función para todo el dominio. |
| El CAS devuelve desigualdades encadenadas cuando las hay: `{0 ≤ x ≤ 2}`. | El normalizador las acepta tal cual; no se separan. |
| Al preguntar por la **ecuación** (no la inecuación) se obtiene la solución general con `k_{1}`: `Solve(cos(x) = 0, x)` → `{x = k_{1} π + 1 / 2 π}`. | La tangente se resuelve por exclusión; su dominio no queda recortado a un periodo. |
| La disyunción `∨` dentro de `Solve` no se ha comprobado. | El dominio de las funciones a trozos se resuelve con una consulta por tramo y la unión se hace en `conjuntos.js`. |
| El teclado matemático de GeoGebra **no se desactiva con un booleano**: `showKeyboardOnFocus` se lee como cadena (`"false"`, `"true"`, `"auto"`) y `auto` lo mantiene abierto hasta que el usuario lo cierre. Además, con `perspective: "G"` (solo vista gráfica) `detachKeyboard` en `auto` lo engancha al `<body>`, fuera de `#geogebra-container`, y su clase CSS no está documentada. | Se pasa `showKeyboardOnFocus: "false"` y `detachKeyboard: true`, y un CSS global oculta los contenedores con `keyboard` en la clase o el identificador dentro del applet y entre los hijos de `<body>`. En iOS, además, los campos del applet son `readonly` y se les retira el foco. |
| Safari iOS añade una **barra de accesorios** (↑ ↓ ✓) sobre el teclado para cualquier elemento editable y **no respeta `inputmode="none"`**. | En iOS e iPadOS los campos son `readonly`: no aparecen ni teclado ni barra, y la escritura se hace con la paleta completa (123 / abc / fn). Un respaldo de `keydown` mantiene operativo un teclado físico. |
| Al encender el CAS (`setPerspective("C")`), GeoGebra enfoca la entrada de su vista y en iOS el foco dentro del applet puede abrir además el teclado del sistema sobre la gráfica. | En iOS se marcan `readonly` los campos del applet (los que existen, los que GeoGebra crea después y los que reciban el foco) y se suelta el foco al terminar el encendido (`app.js`, «Campos del applet en iOS»). En un Mac de escritorio no se toca nada. |
| `(pointer: coarse)` describe el **puntero primario**: un iPad con teclado o trackpad puede declararlo fino y dejaría de reconocerse como táctil. | La detección no usa esa media query: `app/src/dispositivo.js` combina el UA, `navigator.platform` y `navigator.maxTouchPoints` (iPadOS se presenta como «Macintosh» con puntos táctiles; un Mac real, con 0). En macOS la paleta no se muestra. |
| `api.getValue(nombre)` devuelve el valor numérico de un deslizador; `getValueString` devuelve `a = 1`, con el nombre incluido. | El panel lee el número con `getValue` y recurre al XML si no estuviera disponible. |
| `registerObjectUpdateListener(nombre, fn)` se dispara al cambiar un deslizador (varias veces por arrastre) y se desregistra solo cuando el objeto se elimina o se limpia la construcción. | El panel registra un listener por parámetro y no acumula escuchas al reconstruir; un retardo de 250 ms evita consultar el CAS en cada paso. |
| El CAS resuelve los parámetros con el valor vigente del deslizador: `Solve(x > a, x)` → `{x > 1}` y, tras `setValue("a", 3)`, `{x > 3}`. | No hace falta sustituir valores en JavaScript: basta repetir la consulta cuando cambia el deslizador. |
| Una condición booleana con un deslizador también se resuelve: `a >= 0` → `true` con `a = 3` y `false` con `a = -1`. | Queda disponible para comprobar condiciones que solo dependen de un parámetro. |

La configuración de vistas se hace con la opción `perspective` del applet (`"G"` equivale al comando `SetPerspective`).

**Comprobado en la etapa 3 (3.0):** el CAS se enciende con el método `api.setPerspective("C")` y sigue respondiendo al volver a `"G"`; `evalCommandCAS` devuelve `"?"` mientras la vista CAS no exista; `Solve(condición, x)` devuelve un conjunto entre llaves (`{x < 1, x > 1}`); las inecuaciones periódicas se resuelven dentro de un periodo; `Domain()` no existe. El puente está en `app/src/geogebra/cas.js`.

**Comprobado con deslizadores:** `getValue("a")` devuelve el valor del deslizador (`getValueString` incluye el nombre); `registerObjectUpdateListener("a", fn)` se dispara al cambiarlo y se desregistra al limpiar la construcción; el CAS resuelve los parámetros con su valor vigente (`Solve(x > a, x)` → `{x > 1}` y `{x > 3}` tras mover `a`; `a >= 0` → `true`/`false`). El panel usa estas comprobaciones para actualizar la línea de parámetros y el dominio.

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
- `npm test` en verde (128 pruebas al cerrar la etapa 2). Conviene ejecutarlo antes de empezar para confirmar el estado de partida.
- El applet usa la perspectiva `G` (solo vista gráfica) y los diálogos de error están desactivados.
- El panel «Análisis» de la interfaz todavía muestra el texto «El análisis matemático se incorporará en la siguiente etapa» (`app/app.js`).
- Los comportamientos del applet ya comprobados están en el apartado 6.3.

### 13.2. Objetivo y alcance

Delegar en el CAS de GeoGebra los cálculos que el motor propio no debe hacer y mostrarlos en el panel de análisis:

1. **Dominio resuelto**: convertir las restricciones ya capturadas (`x - 1 != 0`, `x >= 0`, `ln(x)`…) en condiciones resueltas.
2. **Fronteras de los tramos**: límites laterales y clasificación de la discontinuidad (salto, evitable o infinita), coherente con los marcadores que ya se dibujan.
3. **Asíntotas**: verticales, horizontales y oblicuas.
4. **Interfaz**: presentar los resultados en el panel, con estados de «sin datos», «indeterminado» y error.

Derivadas, monotonía y extremos quedan **fuera** de esta etapa salvo que se acuerde lo contrario. No se añaden funcionalidades no solicitadas.

### 13.3. Sub-etapas

| Sub-etapa | Contenido | Cómo se verifica |
|---|---|---|
| 3.0 | Estudio de la API del CAS, sin código de producción: `evalCommandCAS`, cómo se recupera el resultado, si exige la vista CAS visible y cómo se limpia la celda. | Consola del navegador y documentación oficial. |
| 3.1 | Dominio resuelto a partir de las restricciones. | `1/(x - 1)`, `sqrt(x)`, `ln(x)`. |
| 3.2 | Límites laterales y discontinuidades en las fronteras de los trozos. | Un salto, una discontinuidad evitable y una asíntota vertical. |
| 3.3 | Asíntotas. | `1/x`, `(x^2 + 1)/x`, `atan(x)`. |
| 3.4 | Panel de análisis y pruebas con la API falsa. | Interfaz y `npm test`. |

No se pasa a la sub-etapa siguiente hasta que el usuario confirme la anterior.

**Estado:** 3.0 (estudio del CAS) y 3.1 (dominio resuelto, incluidas las funciones a trozos) implementadas, con `npm test` en verde. La confirmación en el navegador corresponde al usuario. 3.2 (fronteras y límites laterales), 3.3 (asíntotas) y 3.4 (panel definitivo) están pendientes.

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
- El análisis se calcula siempre sobre la primera función con expresión; no hay opciones que marcar. La cabecera del panel indica qué función se analiza («Análisis de la función 1»).
- Cada módulo nuevo recibe `api` como parámetro y devuelve un informe con resultados y advertencias, como `escenaFunciones.js`.

### 13.6. Verificación exigida en cada sub-etapa

1. `npm test` en verde, con pruebas nuevas para toda la lógica que no dependa del applet.
2. Prueba en el navegador con Live Server y al menos dos funciones de referencia: una normal con restricción y otra a trozos con salto.
3. Comprobación de que la reconstrucción sigue siendo reproducible y de que no quedan objetos ni resultados auxiliares del CAS.
4. Confirmación del usuario antes de continuar.

### 13.7. Preguntas abiertas

- ¿`evalCommandCAS` necesita la vista CAS visible o funciona con la perspectiva `G`?
- ¿Cómo se limpia una celda del CAS para que no se acumulen resultados entre reconstrucciones?
- ¿La salida del CAS usa la misma sintaxis que la entrada o hay que traducirla para mostrarla?
- ¿Qué devuelve exactamente en un límite indeterminado: `?`, `undefined` u otra marca?
- Las condiciones que solo dependen de un parámetro (`sqrt(a)`, `raiz(a, x)`) se anotan y el CAS ya sabe resolver `a ≥ 0` como `true`/`false`; falta incorporar esa comprobación al dominio para que un parámetro negativo lo vacíe.