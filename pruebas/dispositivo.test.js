import test from "node:test";
import assert from "node:assert/strict";

import { detectarDispositivo } from "../app/src/dispositivo.js";

const UA_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
const UA_IPAD = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

// iPadOS 13+ y Safari de macOS comparten UA: solo cambian los puntos táctiles.
const UA_MACINTOSH = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15";

const UA_MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const UA_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const UA_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

test("un iPhone escribe con la paleta", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_IPHONE,
            platform: "iPhone",
            maxTouchPoints: 5
        }),
        { esIOS: true, esMac: false }
    );
});

test("un iPad con UA móvil escribe con la paleta", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_IPAD,
            platform: "iPad",
            maxTouchPoints: 5
        }),
        { esIOS: true, esMac: false }
    );
});

test("iPadOS con UA de escritorio sigue siendo iOS", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_MACINTOSH,
            platform: "MacIntel",
            maxTouchPoints: 5
        }),
        { esIOS: true, esMac: false }
    );
});

test("un iPad con teclado o trackpad sigue siendo iOS", () => {
    // El trackpad puede declarar `pointer: fine`; los puntos táctiles no cambian.
    assert.equal(
        detectarDispositivo({
            userAgent: UA_MACINTOSH,
            platform: "MacIntel",
            maxTouchPoints: 5
        }).esIOS,
        true
    );
});

test("Safari de macOS no es iOS", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_MACINTOSH,
            platform: "MacIntel",
            maxTouchPoints: 0
        }),
        { esIOS: false, esMac: true }
    );
});

test("Chrome de macOS no es iOS", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_MAC_CHROME,
            platform: "MacIntel",
            maxTouchPoints: 0
        }),
        { esIOS: false, esMac: true }
    );
});

test("un Mac se reconoce por la plataforma aunque el UA venga vacío", () => {
    assert.deepEqual(
        detectarDispositivo({ userAgent: "", platform: "MacIntel" }),
        { esIOS: false, esMac: true }
    );
});

test("un Windows sin pantalla táctil no es ni iOS ni Mac", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_WINDOWS,
            platform: "Win32",
            maxTouchPoints: 0
        }),
        { esIOS: false, esMac: false }
    );
});

test("un Windows con pantalla táctil no se confunde con iOS", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_WINDOWS,
            platform: "Win32",
            maxTouchPoints: 10
        }),
        { esIOS: false, esMac: false }
    );
});

test("un Android táctil no se confunde con iOS", () => {
    assert.deepEqual(
        detectarDispositivo({
            userAgent: UA_ANDROID,
            platform: "Linux armv8l",
            maxTouchPoints: 5
        }),
        { esIOS: false, esMac: false }
    );
});

test("sin datos no se asume ningún dispositivo especial", () => {
    assert.deepEqual(
        detectarDispositivo(),
        { esIOS: false, esMac: false }
    );
});

test("iOS y Mac son categorías excluyentes", () => {
    const casos = [
        { userAgent: UA_IPHONE, platform: "iPhone", maxTouchPoints: 5 },
        { userAgent: UA_IPAD, platform: "iPad", maxTouchPoints: 5 },
        { userAgent: UA_MACINTOSH, platform: "MacIntel", maxTouchPoints: 5 },
        { userAgent: UA_MACINTOSH, platform: "MacIntel", maxTouchPoints: 0 },
        { userAgent: UA_MAC_CHROME, platform: "MacIntel", maxTouchPoints: 0 },
        { userAgent: UA_WINDOWS, platform: "Win32", maxTouchPoints: 0 },
        { userAgent: UA_ANDROID, platform: "Linux armv8l", maxTouchPoints: 5 }
    ];

    casos.forEach(datos => {
        const { esIOS, esMac } = detectarDispositivo(datos);

        assert.equal(
            esIOS && esMac,
            false,
            `No puede ser iOS y Mac a la vez: ${JSON.stringify(datos)}`
        );
    });
});
