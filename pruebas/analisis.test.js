import test from "node:test";
import assert from "node:assert/strict";

import {
    analizarExpresion,
    crearFuncionATrozos,
    crearFuncionNormal
} from "../app/src/matematicas/index.js";
import { traducirRestriccion } from "../app/src/analisis/condiciones.js";
import {
    analizarDominio,
    descontarExclusiones,
    intersecarConElDominio,
    normalizarConjunto
} from "../app/src/analisis/dominio.js";
import { estructurarConjunto } from "../app/src/analisis/conjuntos.js";
import { tramosDeEstructura } from "../app/src/presentacion/lineas.js";
import { GRADOS } from "../app/src/geogebra/unidadAngular.js";

function restriccionDe(expresion) {
    return analizarExpresion(expresion).restricciones[0];
}

function apiQueResponde(respuestas) {
    return {
        setPerspective() {},
        evalCommandCAS: entrada => respuestas[entrada] ?? "?"
    };
}

test("traduce las restricciones de dominio a condiciones", () => {
    assert.deepEqual(
        traducirRestriccion(restriccionDe("1/(x - 1)")),
        { clase: "inclusion", condiciones: ["(x - 1) ≠ 0"] }
    );

    assert.deepEqual(
        traducirRestriccion(restriccionDe("sqrt(x)")),
        { clase: "inclusion", condiciones: ["(x) ≥ 0"] }
    );

    assert.deepEqual(
        traducirRestriccion(restriccionDe("ln(x)")),
        { clase: "inclusion", condiciones: ["(x) > 0"] }
    );

    assert.deepEqual(
        traducirRestriccion(restriccionDe("asin(x)")),
        { clase: "inclusion", condiciones: ["(x) ≥ -1", "(x) ≤ 1"] }
    );
});

test("la tangente se traduce como exclusión del coseno", () => {
    assert.deepEqual(
        traducirRestriccion(restriccionDe("tan(x)")),
        { clase: "exclusion", condiciones: ["cos(x) = 0"] }
    );
});

test("un denominador trigonométrico se traduce como exclusión con la ecuación", () => {
    // `Solve((sin(x)) ≠ 0, x)` se acota a un solo periodo (README § 6.3): la
    // restricción se pregunta por la ecuación para obtener la familia `k π`.
    assert.deepEqual(
        traducirRestriccion(restriccionDe("x/sen(x)")),
        { clase: "exclusion", condiciones: ["(sin(x)) = 0"] }
    );

    assert.deepEqual(
        traducirRestriccion(restriccionDe("1/tan(x)")),
        { clase: "exclusion", condiciones: ["(tan(x)) = 0"] }
    );

    assert.deepEqual(
        traducirRestriccion(restriccionDe("1/(1+sen(x))")),
        { clase: "exclusion", condiciones: ["(1 + sin(x)) = 0"] }
    );

    // Si la x aparece también fuera de la trigonométrica, no se cambia nada.
    assert.deepEqual(
        traducirRestriccion(restriccionDe("1/(x+sen(x))")),
        { clase: "inclusion", condiciones: ["(x + sin(x)) ≠ 0"] }
    );
});

test("una inecuación trigonométrica se marca como periódica", () => {
    // El CAS la resuelve dentro de un solo periodo: el dominio es una vuelta.
    assert.deepEqual(
        traducirRestriccion(restriccionDe("sqrt(sen(x))")),
        { clase: "inclusion", condiciones: ["(sin(x)) ≥ 0"], periodica: true }
    );

    assert.deepEqual(
        traducirRestriccion(restriccionDe("ln(sen(x))")),
        { clase: "inclusion", condiciones: ["(sin(x)) > 0"], periodica: true }
    );

    // Una inecuación que no es trigonométrica no lleva la marca.
    assert.deepEqual(
        traducirRestriccion(restriccionDe("sqrt(x)")),
        { clase: "inclusion", condiciones: ["(x) ≥ 0"] }
    );
});

test("la exclusión usa la misma unidad angular que el dibujo", () => {
    assert.deepEqual(
        traducirRestriccion(restriccionDe("tan(x)"), { unidadAngular: GRADOS }),
        { clase: "exclusion", condiciones: ["cos(x * 180 / pi) = 0"] }
    );
});

test("las condiciones sobre parámetros se conservan completas (no son dominio en x)", () => {
    assert.deepEqual(
        traducirRestriccion(restriccionDe("raiz(a, x)")),
        { clase: "sin-variable", condiciones: ["(a) ≠ 0"] }
    );
});

test("una restricción imposible se marca como tal", () => {
    const restriccion = restriccionDe("sqrt(-1)");

    assert.equal(restriccion.imposible, true);
    assert.equal(traducirRestriccion(restriccion).clase, "imposible");
});

test("normaliza el conjunto devuelto por el CAS", () => {
    assert.deepEqual(
        normalizarConjunto("{0 ≤ x < 1, x > 1}"),
        ["0 ≤ x < 1", "x > 1"]
    );

    assert.deepEqual(normalizarConjunto("{}"), []);
    assert.equal(normalizarConjunto("?"), null);
    assert.equal(normalizarConjunto("   "), null);

    // Las llaves de k_{1} no se confunden con las del conjunto.
    assert.deepEqual(
        normalizarConjunto("{x = k_{1} π + 1 / 2 π}"),
        ["x = k_{1} π + 1 / 2 π"]
    );
});

test("resuelve el dominio con una sola consulta al CAS", () => {
    const consultas = [];
    const api = {
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);
            return "{x < 1, x > 1}";
        }
    };

    const informe = analizarDominio(api, crearFuncionNormal("1/(x - 1)"));

    assert.equal(informe.estado, "resuelto");
    assert.deepEqual(informe.condiciones, ["x < 1", "x > 1"]);
    assert.equal(informe.conjunto, "ℝ - {1}");
    assert.equal(consultas.length, 1);
    assert.equal(consultas[0], "Solve(((x - 1) ≠ 0), x)");
});

test("combina varias restricciones en una única consulta", () => {
    const consultas = [];
    const api = {
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);
            return "{0 ≤ x < 1, x > 1}";
        }
    };

    // sqrt(x)/(x - 1): radicando y denominador.
    const informe = analizarDominio(api, crearFuncionNormal("sqrt(x)/(x - 1)"));

    assert.equal(consultas.length, 1);
    assert.equal(
        consultas[0],
        "Solve(((x - 1) ≠ 0) ∧ ((x) ≥ 0), x)"
    );
    assert.deepEqual(informe.condiciones, ["0 ≤ x < 1", "x > 1"]);
    assert.equal(informe.conjunto, "[0, 1) ∪ (1, +∞)");
});

test("sin restricciones no se consulta el CAS", () => {
    let llamadas = 0;
    const api = {
        setPerspective() {},
        evalCommandCAS() {
            llamadas += 1;
            return "?";
        }
    };

    const informe = analizarDominio(api, crearFuncionNormal("x^2 + 1"));

    assert.equal(informe.estado, "sin-restricciones");
    assert.equal(informe.conjunto, "ℝ");
    assert.equal(llamadas, 0);
});

test("un CAS mudo deja el dominio indeterminado y conserva las condiciones", () => {
    const informe = analizarDominio(
        apiQueResponde({}),
        crearFuncionNormal("sqrt(x)")
    );

    assert.equal(informe.estado, "indeterminado");
    assert.deepEqual(informe.sinResolver, ["(x) ≥ 0"]);
    assert.deepEqual(informe.condiciones, []);
});

test("un conjunto vacío significa dominio vacío", () => {
    const api = apiQueResponde({
        "Solve(((x) ≥ 0), x)": "{}"
    });

    assert.equal(analizarDominio(api, crearFuncionNormal("sqrt(x)")).estado, "vacio");
});

test("la tangente se resuelve como exclusión", () => {
    const api = apiQueResponde({
        "Solve(cos(x) = 0, x)": "{x = k_{1} π + 1 / 2 π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("tan(x)"));

    assert.equal(informe.estado, "resuelto");
    assert.deepEqual(informe.condiciones, []);
    assert.deepEqual(informe.exclusiones, ["1 / 2 π + k_{1} π"]);
    assert.equal(informe.conjunto, "ℝ - {1 / 2 π + k_{1} π}");
});

test("1/tan(x): el dominio excluye los ceros de tan y los del coseno", () => {
    const consultas = [];
    const api = {
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);

            return {
                "Solve((tan(x)) = 0, x)": "{x = k_{1} π}",
                "Solve(cos(x) = 0, x)": "{x = k_{1} π + 1 / 2 π}"
            }[entrada] ?? "?";
        }
    };

    const informe = analizarDominio(api, crearFuncionNormal("1/tan(x)"));

    assert.equal(informe.estado, "resuelto");
    assert.deepEqual(informe.condiciones, []);
    assert.deepEqual(informe.exclusiones, ["k_{1} π", "1 / 2 π + k_{1} π"]);
    assert.deepEqual(informe.condicionesExcluidas, ["(tan(x)) = 0", "cos(x) = 0"]);
    assert.equal(informe.conjunto, "ℝ - {k_{1} π, 1 / 2 π + k_{1} π}");
    assert.deepEqual(consultas, [
        "Solve((tan(x)) = 0, x)",
        "Solve(cos(x) = 0, x)"
    ]);
});

test("x/sen(x): el dominio es ℝ menos la familia de ceros del seno", () => {
    const api = apiQueResponde({
        "Solve((sin(x)) = 0, x)": "{x = k_{1} π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("x/sen(x)"));

    assert.equal(informe.estado, "resuelto");
    assert.deepEqual(informe.condiciones, []);
    assert.deepEqual(informe.exclusiones, ["k_{1} π"]);
    assert.equal(informe.conjunto, "ℝ - {k_{1} π}");
});

test("sqrt(sen(x)): la vuelta es [0, π] aunque el CAS acote con desigualdades estrictas", () => {
    // El CAS devuelve `{x < π}` (la inecuación acotada a un periodo, en
    // estricto); la pertenencia de las cotas se pregunta con la condición
    // original: 0 y π son ceros del seno y sí están en el dominio.
    const api = apiQueResponde({
        "Solve(((sin(x)) ≥ 0), x)": "{x < π}",
        "Solve((0 < x < π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 < x < π}",
        "Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)": "{x = 0}",
        "Solve(((sin(x)) ≥ 0) ∧ (x = π), x)": "{x = π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(sen(x))"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.equal(informe.estado, "resuelto");
    assert.equal(informe.periodica, true);
    assert.equal(informe.vuelta.periodo, "2 π");
    assert.deepEqual(informe.vuelta.condiciones, ["0 ≤ x ≤ π"]);
    assert.deepEqual(informe.vuelta.estructura.intervalos, [{
        punto: null,
        inferior: { valor: "0", incluido: true },
        superior: { valor: "π", incluido: true }
    }]);
});

test("sqrt(sen(x)): si el CAS ya da las cotas incluidas, la vuelta es la misma", () => {
    const api = apiQueResponde({
        "Solve(((sin(x)) ≥ 0), x)": "{0 ≤ x ≤ π}",
        "Solve((0 ≤ x ≤ π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 ≤ x ≤ π}",
        "Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)": "{x = 0}",
        "Solve(((sin(x)) ≥ 0) ∧ (x = π), x)": "{x = π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(sen(x))"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.deepEqual(informe.vuelta.condiciones, ["0 ≤ x ≤ π"]);
});

test("sin periodo verificado no se inventa la vuelta del dominio", () => {
    const api = apiQueResponde({
        "Solve(((sin(x)) ≥ 0), x)": "{0 ≤ x ≤ π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(sen(x))"));

    assert.equal(informe.periodica, true);
    assert.equal(informe.vuelta, undefined);
});

test("ln(sen(x)): la vuelta es (0, π): ni 0 ni π cumplen `sin(x) > 0`", () => {
    // El CAS devuelve `{x < π}`; la pertenencia de las cotas dice que ni 0 ni
    // π están en el dominio (`sin(x) > 0` no se cumple en ellos).
    const api = apiQueResponde({
        "Solve(((sin(x)) > 0), x)": "{x < π}",
        "Solve((0 < x < π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 < x < π}",
        "Solve(((sin(x)) > 0) ∧ (x = 0), x)": "{}",
        "Solve(((sin(x)) > 0) ∧ (x = π), x)": "{}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("ln(sen(x))"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.deepEqual(informe.vuelta.condiciones, ["0 < x < π"]);
});

test("1/sqrt(sen(x)): la exclusión en los ceros del seno abre las cotas: (0, π)", () => {
    // El seno no es negativo (la inecuación lo admitiría) pero el denominador
    // se anula en kπ: la exclusión saca 0 y π del dominio.
    const api = apiQueResponde({
        "Solve(((sin(x)) ≥ 0), x)": "{x < π}",
        "Solve(((sqrt(sin(x))) = 0), x)": "{x = k_{1} π}",
        "Solve(((sqrt(sin(x))) = 0) ∧ (0 < x < 2 π), x)": "{x = π}",
        "Solve((0 < x < π) ∧ (0 ≤ x ≤ 2 π), x)": "{0 < x < π}",
        "Solve((0 < x < π) ∧ (x = π), x)": "{}",
        "Solve(((sin(x)) ≥ 0) ∧ (x = 0), x)": "{x = 0}",
        "Solve(((sqrt(sin(x))) = 0) ∧ (x = 0), x)": "{x = 0}",
        "Solve(((sin(x)) ≥ 0) ∧ (x = π), x)": "{x = π}",
        "Solve(((sqrt(sin(x))) = 0) ∧ (x = π), x)": "{x = π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("1/sqrt(sen(x))"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.equal(informe.periodica, true);
    assert.deepEqual(informe.vuelta.condiciones, ["0 < x < π"]);
});

test("sqrt(tan(x)): la vuelta [0, π/2) lleva el polo de la familia en el borde", () => {
    const api = apiQueResponde({
        "Solve(((tan(x)) ≥ 0), x)": "{0 ≤ x < 1 / 2 π}",
        "Solve(cos(x) = 0, x)": "{x = k_{1} π + 1 / 2 π}",
        "Solve((cos(x) = 0) ∧ (0 < x < π), x)": "{x = 1 / 2 π}",
        "Solve((0 ≤ x < 1 / 2 π) ∧ (0 ≤ x ≤ π), x)": "{0 ≤ x < 1 / 2 π}",
        "Solve((0 ≤ x < 1 / 2 π) ∧ (x = 1 / 2 π), x)": "{}",
        "Solve(((tan(x)) ≥ 0) ∧ (x = 0), x)": "{x = 0}",
        "Solve((cos(x) = 0) ∧ (x = 0), x)": "{}",
        "Solve(((tan(x)) ≥ 0) ∧ (x = 1 / 2 π), x)": "{}",
        "Solve((cos(x) = 0) ∧ (x = 1 / 2 π), x)": "{x = 1 / 2 π}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(tan(x))"), {
        informePeriodo: { estado: "ok", periodo: "π" }
    });

    assert.equal(informe.periodica, true);
    assert.deepEqual(informe.vuelta.condiciones, ["0 ≤ x < 1 / 2 π"]);
});

test("asin(sen(x)): la inecuación tautológica da ℝ y no lleva vuelta", () => {
    const api = apiQueResponde({
        "Solve(((sin(x)) ≥ -1) ∧ ((sin(x)) ≤ 1), x)": "{x = x}"
    });

    const informe = analizarDominio(api, crearFuncionNormal("asin(sen(x))"), {
        informePeriodo: { estado: "ok", periodo: "2 π" }
    });

    assert.equal(informe.estado, "resuelto");
    assert.equal(informe.periodica, true);
    assert.equal(informe.conjunto, "ℝ");
    assert.equal(informe.vuelta, undefined);
});

test("una restricción imposible da dominio vacío sin consultar", () => {
    let llamadas = 0;
    const api = {
        setPerspective() {},
        evalCommandCAS() {
            llamadas += 1;
            return "?";
        }
    };

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(-1)"));

    assert.equal(informe.estado, "vacio");
    assert.equal(informe.conjunto, "∅");
    assert.equal(llamadas, 0);
});

test("resuelve el dominio de una función a trozos con una consulta por tramo", () => {
    const consultas = [];
    const api = {
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);

            return entrada.includes("x < 2") ? "{0 ≤ x < 2}" : "{x ≥ 2}";
        }
    };

    const modelo = crearFuncionATrozos([
        {
            expresion: "sqrt(x)",
            inferior: "0",
            superior: "2",
            inferiorIncluido: true,
            superiorIncluido: false
        },
        {
            expresion: "x^2",
            inferior: "2",
            superior: "",
            inferiorIncluido: true,
            superiorIncluido: true
        }
    ]);

    const informe = analizarDominio(api, modelo);

    assert.equal(consultas.length, 2);
    assert.equal(informe.estado, "resuelto");
    assert.deepEqual(informe.condiciones, ["0 ≤ x < 2", "x ≥ 2"]);
    assert.equal(informe.conjunto, "[0, +∞)");
});

test("un tramo imposible no aporta dominio", () => {
    const api = { setPerspective() {}, evalCommandCAS: () => "{x ≥ 2}" };

    const modelo = crearFuncionATrozos([
        {
            expresion: "sqrt(-1)",
            inferior: "0",
            superior: "1",
            inferiorIncluido: true,
            superiorIncluido: true
        },
        {
            expresion: "x",
            inferior: "2",
            superior: "",
            inferiorIncluido: true,
            superiorIncluido: true
        }
    ]);

    const informe = analizarDominio(api, modelo);

    assert.equal(informe.estado, "resuelto");
    assert.deepEqual(informe.condiciones, ["x ≥ 2"]);
    assert.equal(informe.notas.length, 1);
});

test("un tramo que cubre toda la recta da el dominio completo", () => {
    let llamadas = 0;
    const api = {
        setPerspective() {},
        evalCommandCAS() {
            llamadas += 1;
            return "?";
        }
    };

    const modelo = crearFuncionATrozos([
        { expresion: "x^2", inferior: "", superior: "" }
    ]);

    const informe = analizarDominio(api, modelo);

    assert.equal(informe.estado, "sin-restricciones");
    assert.equal(informe.conjunto, "ℝ");
    assert.equal(llamadas, 0);
});

test("sin CAS el dominio queda sin datos", () => {
    assert.equal(
        analizarDominio({}, crearFuncionNormal("sqrt(x)")).estado,
        "no-disponible"
    );
});

/** API que responde a condiciones sobre parámetros y al resto con "?". */
function apiCondiciones(respuestas) {
    const consultas = [];

    return {
        consultas,
        setPerspective() {},
        evalCommandCAS(entrada) {
            consultas.push(entrada);

            return Object.hasOwn(respuestas, entrada)
                ? respuestas[entrada]
                : "?";
        }
    };
}

test("una condición sobre un parámetro que no se cumple vacía el dominio", () => {
    const api = apiCondiciones({ "(a) ≥ 0": "false" });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(a)"));

    assert.equal(informe.estado, "vacio");
    assert.equal(informe.conjunto, "∅");
    assert.ok(api.consultas.includes("(a) ≥ 0"));
});

test("una condición sobre un parámetro que se cumple no restringe el dominio", () => {
    const api = apiCondiciones({ "(a) ≥ 0": "true" });

    const informe = analizarDominio(api, crearFuncionNormal("sqrt(a)"));

    assert.equal(informe.estado, "sin-restricciones");
    assert.equal(informe.conjunto, "ℝ");
});

test("un denominador parámetro que se anula vacía el dominio", () => {
    const api = apiCondiciones({ "(a) ≠ 0": "false" });

    const informe = analizarDominio(api, crearFuncionNormal("x / a"));

    assert.equal(informe.estado, "vacio");
    assert.equal(informe.conjunto, "∅");
});

test("si no se puede comprobar el parámetro, el dominio no se vacía", () => {
    const informe = analizarDominio(apiCondiciones({}), crearFuncionNormal("sqrt(a)"));

    assert.equal(informe.estado, "sin-restricciones");
    assert.equal(informe.conjunto, "ℝ");
});

test("descontarExclusiones: ℝ - {1} parte las condiciones por el punto excluido", () => {
    assert.deepEqual(descontarExclusiones(["x"], ["1"]), ["x < 1", "x > 1"]);
    assert.deepEqual(descontarExclusiones(["x = x"], ["1"]), ["x < 1", "x > 1"]);
    assert.deepEqual(
        descontarExclusiones(["0 ≤ x ≤ 2"], ["1"]),
        ["0 ≤ x < 1", "1 < x ≤ 2"]
    );
    assert.deepEqual(descontarExclusiones(["x ≥ 0"], ["0"]), ["x > 0"]);
});

test("descontarExclusiones: sin exclusiones numéricas no cambia nada", () => {
    const condiciones = ["x > 0"];

    assert.equal(descontarExclusiones(condiciones, []), condiciones);
    // Las familias (`k π`) no se comparan ni se descuentan aquí.
    assert.equal(descontarExclusiones(condiciones, ["k_{1} π"]), condiciones);
    // Un punto fuera del intervalo tampoco lo toca.
    assert.deepEqual(descontarExclusiones(condiciones, ["-5"]), ["x > 0"]);
});

test("tramosDeEstructura parte la recta menos puntos en tramos abiertos", () => {
    const estructura = estructurarConjunto(["x < 1", "x > 1"], []);

    assert.deepEqual(tramosDeEstructura(estructura), [
        { inferior: null, superior: { valor: "1", incluido: false } },
        { inferior: { valor: "1", incluido: false }, superior: null }
    ]);
});

test("una condición tautológica se cruza con el dominio sin consultar al CAS", () => {
    let llamadas = 0;
    const api = {
        setPerspective() {},
        evalCommandCAS() {
            llamadas += 1;
            return "?";
        }
    };

    const condiciones = intersecarConElDominio(api, ["x = x"], {
        condiciones: ["x < 0", "x > 0"],
        exclusiones: []
    });

    assert.deepEqual(condiciones, ["x < 0", "x > 0"]);
    assert.equal(llamadas, 0);
});

