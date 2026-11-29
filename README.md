# GeoGebraAI

## 1. Descripción del proyecto

GeoGebraAI es un entorno de desarrollo programático para crear construcciones matemáticas y geométricas complejas utilizando **JavaScript y la API oficial de GeoGebra Classic Web**.

El objetivo es generar escenas de GeoGebra mediante código, de forma estructurada, modular, reproducible y verificable.

Las construcciones resultantes deben poder exportarse como archivos `.ggb` independientes, editables y plenamente funcionales en GeoGebra Classic.

El proyecto utiliza el propio motor matemático y geométrico de GeoGebra. No pretende implementar un motor geométrico alternativo ni reproducir sus funcionalidades.

## 2. Objetivos principales

- Construir escenas de GeoGebra mediante código JavaScript.
- Utilizar exclusivamente la API oficial de GeoGebra y sus comandos documentados.
- Desarrollar construcciones geométricas y matemáticas complejas.
- Organizar el código mediante módulos especializados.
- Permitir reconstruir una escena completa desde cero.
- Comprobar que las construcciones se ejecutan correctamente.
- Exportar el resultado como archivo `.ggb` independiente y editable.
- Mantener un código comprensible, mantenible y fácil de ampliar.

## 3. Tecnologías utilizadas

- JavaScript (módulos ES).
- HTML5.
- CSS.
- GeoGebra Classic Web.
- API oficial de GeoGebra.
- `deployggb.js` para integrar GeoGebra en la aplicación.
- Visual Studio Code como entorno de desarrollo.
- Live Server para ejecutar la aplicación localmente.

La aplicación se ejecuta en un navegador web. GeoGebra Classic Web proporciona el motor de construcción.

## 4. Arquitectura del proyecto

La estructura actual es:

```text
GeoGebraAI/
│
├── app/
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── src/
│   ├── main.js
│   └── escena.js
│
├── output/
│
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

**app.js**

- Configura la instancia de GeoGebra Classic.
- Inicializa GeoGebra mediante `GGBApplet`.
- Recibe el objeto API cuando GeoGebra termina de cargar.
- Entrega la API al módulo principal.
- Actúa como punto de entrada de la aplicación.

**style.css**

- Controla la presentación visual de la aplicación.
- Define las dimensiones y distribución de los elementos.
- Gestiona el espacio ocupado por GeoGebra.

### 4.2. Carpeta src/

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

### 4.3. Carpeta output/

Contendrá los archivos generados por el proyecto, principalmente las construcciones exportadas en formato `.ggb`.

Los archivos de salida no deben confundirse con el código fuente que genera las construcciones.

### 4.4. package.json

Contiene la configuración básica del proyecto.

Actualmente utiliza módulos ES mediante:

```json
"type": "module"
```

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
9. Los módulos de `src/` ejecutan comandos mediante la API.
10. GeoGebra crea y representa los objetos geométricos.

La API es el mecanismo de comunicación entre nuestro código JavaScript y el motor de GeoGebra.

## 6. API de GeoGebra

El proyecto debe utilizar la API oficial de GeoGebra Classic.

Algunos métodos ya utilizados son:

| Método | Función |
|---|---|
| `evalCommand()` | Ejecutar comandos del lenguaje de GeoGebra. |
| `newConstruction()` | Eliminar la construcción actual e iniciar una nueva. |
| `getObjectNumber()` | Obtener el número de objetos de la construcción. |
| `getVersion()` | Consultar la versión de GeoGebra. |

### 6.1. Diferencia entre JavaScript y los comandos de GeoGebra

Es fundamental distinguir ambos lenguajes.

JavaScript se utiliza para:

- Organizar el programa.
- Definir funciones.
- Gestionar parámetros.
- Realizar cálculos auxiliares.
- Controlar el flujo de ejecución.
- Comunicarse con la API.

Los comandos de GeoGebra se utilizan para:

- Crear puntos.
- Definir funciones.
- Construir rectas y circunferencias.
- Crear intersecciones.
- Definir objetos geométricos.
- Ejecutar operaciones matemáticas propias de GeoGebra.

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
src/
│
├── main.js
├── escena.js
│
├── geometria/
│   ├── puntos.js
│   ├── rectas.js
│   ├── circunferencias.js
│   └── intersecciones.js
│
├── funciones/
│   ├── funciones.js
│   ├── discontinuidades.js
│   ├── derivadas.js
│   └── integrales.js
│
├── estilos/
│   └── estilos.js
│
└── utilidades/
    └── utilidades.js
```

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

## 11. Protocolo de trabajo para DeepSeek

DeepSeek participará en el desarrollo del proyecto desde Visual Studio Code.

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
- GeoGebra cree correctamente los objetos.
- Las relaciones matemáticas sean correctas.
- La reconstrucción no acumule objetos ni produzca resultados inesperados.
- No se hayan roto funcionalidades anteriores.
- La construcción pueda exportarse y abrirse correctamente en formato `.ggb` cuando corresponda.

La precisión matemática tiene prioridad sobre la apariencia visual.