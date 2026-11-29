export function construirEscena(api) {

    // Crear un punto
    const puntoCreado = api.evalCommand("A = (2, 1)");

    if (!puntoCreado) {
        throw new Error("No se pudo crear el punto A.");
    }

    // Crear una circunferencia con centro A y radio 2
    const circunferenciaCreada = api.evalCommand("c = Circle(A, 2)");

    if (!circunferenciaCreada) {
        throw new Error("No se pudo crear la circunferencia c.");
    }

    console.log("Escena construida correctamente.");
}
