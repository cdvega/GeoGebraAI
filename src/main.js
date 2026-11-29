import { construirEscena } from "./escena.js";

export function reconstruirEscena(api) {

    console.log("Reconstruyendo escena...");

    // Eliminar la construcción anterior
    api.newConstruction();

    const objetosRestantes = api.getObjectNumber();

    if (objetosRestantes !== 0) {
        throw new Error(
            `La limpieza ha fallado. Quedan ${objetosRestantes} objetos.`
        );
    }

    // Construir la escena desde cero
    construirEscena(api);

    const totalObjetos = api.getObjectNumber();

    console.log("Reconstrucción completada.");
    console.log("Número de objetos:", totalObjetos);

    return totalObjetos;
}
