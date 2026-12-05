"use strict";
// reVCDOS launcher+: settings (game/graphics/textures/controls), visible on-screen
// joysticks, local save manager and asset (pre)download status.
// Loaded before game.js — exposes window.VCSettings / window.VCBuildRevcIni.

(function () {
    // ---------------------------------------------------------------- settings
    const SETTINGS_KEY = "vcsky.settings";

    const DEFAULT_SETTINGS = {
        uiLang: null,            // pt | en | ru (null = auto from browser)
        gameLang: "en",          // en | ru (game data language)
        fullscreen: true,
        maxFps: 0,
        cheats: false,
        joystickMode: "auto",    // auto | always | never
        forceTouch: false,
        controlsOpacity: 50,     // percent
        invertMouse: true,
        mouseSens: 0.0025,
        graphics: {
            quality: "high",     // low | medium | high | ultra (texture quality preset)
            drawDistance: 1.8,
            pedDensity: 1.2,
            carDensity: 1.2,
            vsync: 1,
            frameLimiter: 0,
            trails: 1,
            motionBlur: 0,
            subtitles: 0,
            multiSampling: 0,
            ps2AlphaTest: 1,
            neoLightMaps: 0,
            neoRoadGloss: 0,
            neoRimLight: 0,
            colourFilter: 2,
        },
    };

    const QUALITY_PRESETS = {
        low:    { drawDistance: 1.0, pedDensity: 0.6, carDensity: 0.6, multiSampling: 0, trails: 0, motionBlur: 0, ps2AlphaTest: 0, neoLightMaps: 0, neoRoadGloss: 0, neoRimLight: 0 },
        medium: { drawDistance: 1.4, pedDensity: 1.0, carDensity: 1.0, multiSampling: 0, trails: 1, motionBlur: 0, ps2AlphaTest: 1, neoLightMaps: 0, neoRoadGloss: 0, neoRimLight: 0 },
        high:   { drawDistance: 1.8, pedDensity: 1.2, carDensity: 1.2, multiSampling: 2, trails: 1, motionBlur: 0, ps2AlphaTest: 1, neoLightMaps: 1, neoRoadGloss: 1, neoRimLight: 1 },
        ultra:  { drawDistance: 2.4, pedDensity: 1.6, carDensity: 1.6, multiSampling: 4, trails: 1, motionBlur: 1, ps2AlphaTest: 1, neoLightMaps: 1, neoRoadGloss: 1, neoRimLight: 1 },
    };

    function deepMerge(base, over) {
        const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
        if (!over || typeof over !== "object") return out;
        for (const k of Object.keys(over)) {
            if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]) && base[k] && typeof base[k] === "object") {
                out[k] = deepMerge(base[k], over[k]);
            } else {
                out[k] = over[k];
            }
        }
        return out;
    }

    let settings = deepMerge(DEFAULT_SETTINGS, (() => {
        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"); } catch (e) { return {}; }
    })());

    function saveSettings() {
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
    }

    window.VCSettings = settings;

    // ---------------------------------------------------------------- i18n
    const I18N = {
        pt: {
            tabGame: "Jogo", tabGraphics: "Gráficos & Texturas", tabControls: "Controles", tabSaves: "Saves",
            uiLanguage: "Idioma do launcher", gameLanguage: "Idioma do jogo",
            fullscreen: "Tela cheia ao jogar", maxFps: "Limite de FPS", unlimited: "0 = sem limite",
            cheats: "Menu de cheats (F3)",
            quality: "Qualidade das texturas", qualityLow: "Baixa", qualityMedium: "Média", qualityHigh: "Alta", qualityUltra: "Ultra",
            drawDistance: "Distância de renderização", pedDensity: "Densidade de pedestres", carDensity: "Densidade de carros",
            vsync: "VSync", frameLimiter: "Limitador de frames", trails: "Rastros (trails)", motionBlur: "Motion blur",
            subtitles: "Legendas", multiSampling: "Anti-aliasing (MSAA)", ps2AlphaTest: "Alpha test (estilo PS2)",
            neoLightMaps: "Lightmaps melhoradas", neoRoadGloss: "Brilho nas estradas", neoRimLight: "Luz de contorno (rim light)",
            colourFilter: "Filtro de cor (0=PC, 1=PS2, 2=Mobile)",
            joystickMode: "Joystick na tela", joystickAuto: "Automático", joystickAlways: "Sempre visível", joystickNever: "Desativado",
            forceTouch: "Mostrar controles de toque mesmo no PC", controlsOpacity: "Opacidade dos controles",
            invertMouse: "Inverter mouse (vertical)", mouseSens: "Sensibilidade do mouse",
            savesTitle: "Saves locais", savesInfo: "Os saves são gravados automaticamente neste navegador (IndexedDB) e sincronizados com o servidor quando disponível.",
            exportSaves: "Exportar saves", importSaves: "Importar saves", clearSaves: "Apagar saves", refreshSaves: "Atualizar lista",
            noSaves: "Nenhum save encontrado ainda. Jogue um pouco e ele aparecerá aqui!",
            cloudSaves: "Saves na nuvem (chave js-dos):",
            importOk: "Saves importados! Recarregue a página para aplicar.",
            importFail: "Falha ao importar o arquivo de save.",
            exportFail: "Nada para exportar.",
            clearConfirm: "Apagar TODOS os saves deste navegador?",
            cleared: "Saves apagados.",
            assetsChecking: "Verificando arquivos do jogo…", assetsReady: "Arquivos do jogo prontos (baixados)",
            assetsMissing: "Arquivos do jogo serão baixados automaticamente", assetsDownloading: "Baixando arquivos do jogo…",
            gamesTitle: "Jogos GTA · ports WASM", badgeHere: "Jogável aqui", badgeWasmPlay: "Jogável (WASM)", badgeExperimental: "Experimental",
            gameNoteVc: "GTA Vice City completo e jogável direto no navegador, neste launcher — port WASM do reVC.",
            gameNoteIii: "GTA III roda no navegador pelo port WASM do re3: jogue no <a href=\"https://dos.zone/regta3dos\" target=\"_blank\" rel=\"noopener\">reGTA3 do dos.zone</a> (com os seus próprios arquivos do jogo) ou veja o código no <a href=\"https://github.com/Antriksh1984/GTA3-WASM\" target=\"_blank\" rel=\"noopener\">GTA3-WASM</a>.",
            gameNoteSa: "GTA San Andreas no navegador é real agora: o <a href=\"https://teozeng.dev/web-gta/\" target=\"_blank\" rel=\"noopener\">port do Sir-Teo</a> roda sem baixar nada (three.js + física em WASM); <a href=\"https://rgc.zone/decomplist/\" target=\"_blank\" rel=\"noopener\">dos.zone/RGC.Zone</a> também lançou a versão da equipe (4 GB em cache ou streaming de 40 MB, com saves, mods e controles de toque).",
            gameNoteV: "GTA V no navegador via WebAssembly + WebGPU: o <a href=\"https://github.com/SebasKitten/Grand-V\" target=\"_blank\" rel=\"noopener\">Grand-V</a> roda em Chrome/Edge com WebGPU e os seus próprios arquivos do jogo — ainda experimental (renderização/áudio em evolução), mas já tem história, saves e multiplayer experimental.",
            gameNoteMp: "O multiplayer de GTA está nos ports WASM: o <a href=\"https://github.com/SebasKitten/Grand-V\" target=\"_blank\" rel=\"noopener\">Grand-V</a> (GTA V) tem multiplayer experimental, e o <a href=\"https://dos.zone/mp/\" target=\"_blank\" rel=\"noopener\">hub multiplayer do dos.zone</a> reúne jogos online.",
            assetsError: "Sem resposta do servidor de arquivos", assetsButton: "Baixar agora",
            assetsDone: "Download concluído!", assetsFail: "Download falhou — tente novamente.",
            play: "Jogar", settings: "Configurações",
            langChangedNote: "O idioma do jogo aplica-se ao carregar a próxima partida.",
        },
        en: {
            tabGame: "Game", tabGraphics: "Graphics & Textures", tabControls: "Controls", tabSaves: "Saves",
            uiLanguage: "Launcher language", gameLanguage: "Game language",
            fullscreen: "Fullscreen on play", maxFps: "FPS limit", unlimited: "0 = unlimited",
            cheats: "Cheat menu (F3)",
            quality: "Texture quality", qualityLow: "Low", qualityMedium: "Medium", qualityHigh: "High", qualityUltra: "Ultra",
            drawDistance: "Draw distance", pedDensity: "Pedestrian density", carDensity: "Car density",
            vsync: "VSync", frameLimiter: "Frame limiter", trails: "Trails", motionBlur: "Motion blur",
            subtitles: "Subtitles", multiSampling: "Anti-aliasing (MSAA)", ps2AlphaTest: "PS2-style alpha test",
            neoLightMaps: "Enhanced lightmaps", neoRoadGloss: "Road gloss", neoRimLight: "Rim lighting",
            colourFilter: "Colour filter (0=PC, 1=PS2, 2=Mobile)",
            joystickMode: "On-screen joystick", joystickAuto: "Auto", joystickAlways: "Always visible", joystickNever: "Off",
            forceTouch: "Show touch controls on desktop too", controlsOpacity: "Controls opacity",
            invertMouse: "Invert mouse (vertical)", mouseSens: "Mouse sensitivity",
            savesTitle: "Local saves", savesInfo: "Saves are stored automatically in this browser (IndexedDB) and synced to the server when available.",
            exportSaves: "Export saves", importSaves: "Import saves", clearSaves: "Delete saves", refreshSaves: "Refresh list",
            noSaves: "No saves yet. Play a bit and they will show up here!",
            cloudSaves: "Cloud saves (js-dos key):",
            importOk: "Saves imported! Reload the page to apply.",
            importFail: "Failed to import the save file.",
            exportFail: "Nothing to export.",
            clearConfirm: "Delete ALL saves from this browser?",
            cleared: "Saves deleted.",
            assetsChecking: "Checking game files…", assetsReady: "Game files ready (downloaded)",
            assetsMissing: "Game files will be downloaded automatically", assetsDownloading: "Downloading game files…",
            gamesTitle: "GTA Games · WASM ports", badgeHere: "Playable here", badgeWasmPlay: "Playable (WASM)", badgeExperimental: "Experimental",
            gameNoteVc: "Full GTA Vice City, playable right in the browser in this launcher — the reVC WASM port.",
            gameNoteIii: "GTA III runs in the browser via the re3 WASM port: play <a href=\"https://dos.zone/regta3dos\" target=\"_blank\" rel=\"noopener\">reGTA3 on dos.zone</a> (with your own game files) or browse the code at <a href=\"https://github.com/Antriksh1984/GTA3-WASM\" target=\"_blank\" rel=\"noopener\">GTA3-WASM</a>.",
            gameNoteSa: "GTA San Andreas in the browser is real now: the <a href=\"https://teozeng.dev/web-gta/\" target=\"_blank\" rel=\"noopener\">Sir-Teo port</a> runs with nothing to download (three.js + WASM physics); <a href=\"https://rgc.zone/decomplist/\" target=\"_blank\" rel=\"noopener\">dos.zone/RGC.Zone</a> also shipped the team's version (4 GB cached or 40 MB streaming, with saves, mods and touch controls).",
            gameNoteV: "GTA V in the browser via WebAssembly + WebGPU: <a href=\"https://github.com/SebasKitten/Grand-V\" target=\"_blank\" rel=\"noopener\">Grand-V</a> runs in Chrome/Edge with WebGPU and your own game files — still experimental (rendering/audio in progress), but already has story, saves and experimental multiplayer.",
            gameNoteMp: "GTA multiplayer lives in the WASM ports: <a href=\"https://github.com/SebasKitten/Grand-V\" target=\"_blank\" rel=\"noopener\">Grand-V</a> (GTA V) has experimental multiplayer, and the <a href=\"https://dos.zone/mp/\" target=\"_blank\" rel=\"noopener\">dos.zone multiplayer hub</a> gathers online games.",
            assetsError: "No answer from the file server", assetsButton: "Download now",
            assetsDone: "Download complete!", assetsFail: "Download failed — try again.",
            play: "Play", settings: "Settings",
            langChangedNote: "Game language applies when the next session loads.",
        },
        ru: {
            tabGame: "Игра", tabGraphics: "Графика и текстуры", tabControls: "Управление", tabSaves: "Сейвы",
            uiLanguage: "Язык лаунчера", gameLanguage: "Язык игры",
            fullscreen: "Полный экран", maxFps: "Лимит FPS", unlimited: "0 = без ограничений",
            cheats: "Меню читов (F3)",
            quality: "Качество текстур", qualityLow: "Низкое", qualityMedium: "Среднее", qualityHigh: "Высокое", qualityUltra: "Ультра",
            drawDistance: "Дальность прорисовки", pedDensity: "Плотность пешеходов", carDensity: "Плотность машин",
            vsync: "Вертикальная синхронизация", frameLimiter: "Ограничитель FPS", trails: "Шлейфы", motionBlur: "Размытие движения",
            subtitles: "Субтитры", multiSampling: "Сглаживание (MSAA)", ps2AlphaTest: "Альфа-тест (стиль PS2)",
            neoLightMaps: "Улучшенные лайтмапы", neoRoadGloss: "Глянец дорог", neoRimLight: "Контурное освещение",
            colourFilter: "Цветовой фильтр (0=PC, 1=PS2, 2=Mobile)",
            joystickMode: "Джойстик на экране", joystickAuto: "Автоматически", joystickAlways: "Всегда виден", joystickNever: "Выключен",
            forceTouch: "Показывать сенсорное управление на ПК", controlsOpacity: "Прозрачность кнопок",
            invertMouse: "Инверсия мыши (верт.)", mouseSens: "Чувствительность мыши",
            savesTitle: "Локальные сейвы", savesInfo: "Сейвы сохраняются в этом браузере (IndexedDB) и синхронизируются с сервером.",
            exportSaves: "Экспорт сейвов", importSaves: "Импорт сейвов", clearSaves: "Удалить сейвы", refreshSaves: "Обновить список",
            noSaves: "Сейвов пока нет. Сыграйте немного — они появятся здесь!",
            cloudSaves: "Облачные сейвы (ключ js-dos):",
            importOk: "Сейвы импортированы! Перезагрузите страницу.",
            importFail: "Не удалось импортировать файл сейва.",
            exportFail: "Нечего экспортировать.",
            clearConfirm: "Удалить ВСЕ сейвы из этого браузера?",
            cleared: "Сейвы удалены.",
            assetsChecking: "Проверка файлов игры…", assetsReady: "Файлы игры готовы (загружены)",
            assetsMissing: "Файлы игры будут загружены автоматически", assetsDownloading: "Загрузка файлов игры…",
            gamesTitle: "Игры GTA · WASM-порты", badgeHere: "Играется здесь", badgeWasmPlay: "Играбельно (WASM)", badgeExperimental: "Экспериментально",
            gameNoteVc: "Полный GTA Vice City играется прямо в браузере, в этом лаунчере — WASM-порт reVC.",
            gameNoteIii: "GTA III работает в браузере через WASM-порт re3: играйте в <a href=\"https://dos.zone/regta3dos\" target=\"_blank\" rel=\"noopener\">reGTA3 на dos.zone</a> (со своими файлами игры) или смотрите код <a href=\"https://github.com/Antriksh1984/GTA3-WASM\" target=\"_blank\" rel=\"noopener\">GTA3-WASM</a>.",
            gameNoteSa: "GTA San Andreas в браузере стал реальностью: <a href=\"https://teozeng.dev/web-gta/\" target=\"_blank\" rel=\"noopener\">порт Sir-Teo</a> работает без загрузок (three.js + физика на WASM); на <a href=\"https://rgc.zone/decomplist/\" target=\"_blank\" rel=\"noopener\">dos.zone/RGC.Zone</a> также вышла версия команды (4 ГБ в кэш или стриминг 40 МБ, с сейвами, модами и тач-управлением).",
            gameNoteV: "GTA V в браузере через WebAssembly + WebGPU: <a href=\"https://github.com/SebasKitten/Grand-V\" target=\"_blank\" rel=\"noopener\">Grand-V</a> работает в Chrome/Edge с WebGPU и вашими файлами игры — пока экспериментальный (графика/звук развиваются), но уже с сюжетом, сейвами и экспериментальным мультиплеером.",
            gameNoteMp: "Мультиплеер GTA живёт в WASM-портах: у <a href=\"https://github.com/SebasKitten/Grand-V\" target=\"_blank\" rel=\"noopener\">Grand-V</a> (GTA V) есть экспериментальный мультиплеер, а <a href=\"https://dos.zone/mp/\" target=\"_blank\" rel=\"noopener\">мультхаб dos.zone</a> собирает онлайн-игры.",
            assetsError: "Сервер файлов не отвечает", assetsButton: "Скачать сейчас",
            assetsDone: "Загрузка завершена!", assetsFail: "Ошибка загрузки — попробуйте ещё раз.",
            play: "Играть", settings: "Настройки",
            langChangedNote: "Язык игры применится при следующей загрузке.",
        },
    };

    function uiLang() {
        return settings.uiLang && I18N[settings.uiLang] ? settings.uiLang : "en";
    }
    function L(key) {
        return (I18N[uiLang()] && I18N[uiLang()][key]) || I18N.en[key] || key;
    }

    // ------------------------------------------------- revc.ini (graphics) build
    function iniSet(ini, key, value) {
        const re = new RegExp("^" + key + "=.*$", "m");
        if (re.test(ini)) return ini.replace(re, key + "=" + value);
        return ini + key + "=" + value + "\n";
    }

    window.VCBuildRevcIni = function (baseIni) {
        let ini = baseIni;
        try {
            const cached = localStorage.getItem("vcsky.revc.ini");
            if (cached) ini = cached;
        } catch (e) { /* ignore */ }

        const g = settings.graphics;
        ini = iniSet(ini, "DrawDistance", Number(g.drawDistance).toFixed(6));
        ini = iniSet(ini, "PedDensity", Number(g.pedDensity).toFixed(6));
        ini = iniSet(ini, "CarDensity", Number(g.carDensity).toFixed(6));
        ini = iniSet(ini, "VSync", g.vsync ? 1 : 0);
        ini = iniSet(ini, "FrameLimiter", g.frameLimiter ? 1 : 0);
        ini = iniSet(ini, "Trails", g.trails ? 1 : 0);
        ini = iniSet(ini, "MotionBlur", g.motionBlur ? 1 : 0);
        ini = iniSet(ini, "Subtitles", g.subtitles ? 1 : 0);
        ini = iniSet(ini, "MultiSampling", g.multiSampling ? 1 : 0);
        ini = iniSet(ini, "PS2AlphaTest", g.ps2AlphaTest ? 1 : 0);
        ini = iniSet(ini, "NeoLightMaps", g.neoLightMaps ? 1 : 0);
        ini = iniSet(ini, "NeoRoadGloss", g.neoRoadGloss ? 1 : 0);
        ini = iniSet(ini, "NeoRimLight", g.neoRimLight ? 1 : 0);
        ini = iniSet(ini, "ColourFilter", g.colourFilter | 0);
        ini = iniSet(ini, "InvertMouseVertically", settings.invertMouse ? 1 : 0);
        ini = iniSet(ini, "HorizantalMouseSens", Number(settings.mouseSens).toFixed(6));
        return ini;
    };

    // ---------------------------------------------------------------- assets
    function humanBytes(n) {
        if (!n && n !== 0) return "";
        const units = ["B", "KB", "MB", "GB"];
        let i = 0;
        while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
        return (i === 0 ? n : n.toFixed(1)) + " " + units[i];
    }

    async function checkAssets() {
        const dot = document.getElementById("asset-dot");
        const text = document.getElementById("asset-status-text");
        const btn = document.getElementById("asset-prefetch-btn");
        if (!text) return;

        text.textContent = L("assetsChecking");
        try {
            const r = await fetch("/api/assets");
            if (r.ok) {
                const info = await r.json();
                window.__vcAssetsApi = true;
                if (info.prefetching) {
                    if (dot) dot.className = "asset-dot busy";
                    text.textContent = L("assetsDownloading");
                } else if (info.ready) {
                    if (dot) dot.className = "asset-dot ok";
                    text.textContent = L("assetsReady") + (info.packedReady ? " · revcdos.bin" : " · " + humanBytes(info.totalBytes));
                } else {
                    if (dot) dot.className = "asset-dot warn";
                    text.textContent = L("assetsMissing") + " · " + info.readyFiles + "/" + info.totalFiles;
                    if (btn) btn.hidden = false;
                }
                return;
            }
        } catch (e) { /* fall through */ }

        // No assets API (PHP / static hosting): probe the bundles directly.
        try {
            const r = await fetch("/vcbr/vc-sky-" + (settings.gameLang || "en") + "-v6.wasm.br", { method: "HEAD" });
            if (r.ok) {
                if (dot) dot.className = "asset-dot ok";
                text.textContent = L("assetsReady");
                window.__vcAssetsApi = false;
                return;
            }
        } catch (e) { /* ignore */ }
        if (dot) dot.className = "asset-dot warn";
        text.textContent = L("assetsMissing");
        if (btn) btn.hidden = false;
    }

    async function prefetchAssets() {
        const dot = document.getElementById("asset-dot");
        const text = document.getElementById("asset-status-text");
        const btn = document.getElementById("asset-prefetch-btn");
        if (btn) btn.disabled = true;
        if (dot) dot.className = "asset-dot busy";

        // Prefer the server-side prefetch (files land in vcsky/ + vcbr/ for everyone).
        if (window.__vcAssetsApi) {
            try {
                await fetch("/api/assets/prefetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: "all" }) });
                const poll = setInterval(async () => {
                    try {
                        const r = await fetch("/api/assets");
                        if (!r.ok) { clearInterval(poll); return; }
                        const info = await r.json();
                        if (info.prefetching) {
                            text.textContent = L("assetsDownloading");
                        } else {
                            clearInterval(poll);
                            if (btn) btn.disabled = false;
                            checkAssets();
                        }
                    } catch (e) { clearInterval(poll); }
                }, 1500);
                return;
            } catch (e) { /* fall through to browser download */ }
        }

        // Browser-side fallback: download the bundles straight into the page cache.
        try {
            const files = [
                "/vcbr/vc-sky-" + (settings.gameLang || "en") + "-v6.data.br",
                "/vcbr/vc-sky-" + (settings.gameLang || "en") + "-v6.wasm.br",
            ];
            let cache = null;
            try { cache = await caches.open(location.hostname); } catch (e) { /* ignore */ }
            for (const path of files) {
                const resp = await (window.fetchAsset ? window.fetchAsset(path) : fetch(path));
                const reader = resp.body.getReader();
                let received = 0;
                const chunks = [];
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                    received += value.length;
                    text.textContent = L("assetsDownloading") + " " + humanBytes(received);
                }
                const buf = new Uint8Array(received);
                let pos = 0;
                for (const c of chunks) { buf.set(c, pos); pos += c.length; }
                if (cache) {
                    try { await cache.put(path, new Response(buf.buffer, { headers: { "Content-Type": "application/octet-stream" } })); } catch (e) { /* ignore */ }
                }
            }
            text.textContent = L("assetsDone");
            if (dot) dot.className = "asset-dot ok";
        } catch (e) {
            console.error("prefetch failed", e);
            text.textContent = L("assetsFail");
            if (dot) dot.className = "asset-dot warn";
        }
        if (btn) btn.disabled = false;
    }

    // ---------------------------------------------------------------- joystick visuals
    const JOY_RADIUS_FACTOR = 0.28; // knob travel = 28% of base size

    function setupJoystickVisuals() {
        const wrap = document.querySelector(".touch-controls-wrapper");
        const moveZone = document.getElementById("move");
        const lookZone = document.getElementById("look");
        if (!wrap || !moveZone || !lookZone) return;

        function makeJoystick(id, floating) {
            const el = document.createElement("div");
            el.className = "joy-visual" + (floating ? " floating" : " fixed");
            el.id = id;
            el.innerHTML = '<div class="joy-knob"></div>';
            wrap.appendChild(el);
            return el;
        }
        const joyMove = makeJoystick("joy-move", false);
        const joyLook = makeJoystick("joy-look", true);
        const knobMove = joyMove.querySelector(".joy-knob");
        const knobLook = joyLook.querySelector(".joy-knob");

        function applyVisibility() {
            const mode = settings.joystickMode || "auto";
            document.body.dataset.joystick = mode;
            wrap.style.opacity = (settings.controlsOpacity ?? 50) / 100;
            if (settings.forceTouch) document.body.setAttribute("data-is-touch", "1");
        }
        function joystickActive() {
            const mode = settings.joystickMode || "auto";
            if (mode === "never") return false;
            if (mode === "auto" && document.body.getAttribute("data-is-touch") !== "1") return false;
            return true;
        }
        applyVisibility();
        window.__vcApplyJoystickVisibility = applyVisibility;

        function bind(zone, visual, knob, floating) {
            let activeId = null;
            let startX = 0, startY = 0;

            function placeBase(x, y) {
                const size = visual.offsetWidth || 120;
                if (floating) {
                    visual.style.left = (x - size / 2) + "px";
                    visual.style.top = (y - size / 2) + "px";
                }
            }
            function moveKnob(dx, dy) {
                const size = visual.offsetWidth || 120;
                const radius = size * JOY_RADIUS_FACTOR;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > radius) { dx = dx / dist * radius; dy = dy / dist * radius; }
                knob.style.transform = "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px))";
            }

            zone.addEventListener("pointerdown", (e) => {
                if (!joystickActive()) return;
                activeId = e.pointerId;
                startX = e.clientX;
                startY = e.clientY;
                placeBase(startX, startY);
                visual.classList.add("active");
                moveKnob(0, 0);
            });
            zone.addEventListener("pointermove", (e) => {
                if (activeId !== e.pointerId) return;
                moveKnob(e.clientX - startX, e.clientY - startY);
            });
            function release(e) {
                if (activeId !== e.pointerId) return;
                activeId = null;
                visual.classList.remove("active");
                knob.style.transform = "translate(-50%, -50%)";
            }
            zone.addEventListener("pointerup", release);
            zone.addEventListener("pointercancel", release);
        }

        bind(moveZone, joyMove, knobMove, false);
        bind(lookZone, joyLook, knobLook, true);
    }

    // ---------------------------------------------------------------- saves manager
    const SAVES_DB = "/vc-assets/local/userfiles";
    const SAVES_STORE = "FILE_DATA";

    function openSavesDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(SAVES_DB, 21);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(SAVES_STORE)) db.createObjectStore(SAVES_STORE);
            };
            req.onsuccess = () => {
                const db = req.result;
                if (db.objectStoreNames.contains(SAVES_STORE)) { resolve(db); return; }
                const next = db.version + 1;
                db.close();
                const req2 = indexedDB.open(SAVES_DB, next);
                req2.onupgradeneeded = () => {
                    const d = req2.result;
                    if (!d.objectStoreNames.contains(SAVES_STORE)) d.createObjectStore(SAVES_STORE);
                };
                req2.onsuccess = () => resolve(req2.result);
                req2.onerror = () => reject(req2.error);
            };
            req.onerror = () => reject(req.error);
        });
    }

    async function readSaveRecords() {
        const db = await openSavesDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([SAVES_STORE], "readonly");
            const store = tx.objectStore(SAVES_STORE);
            const out = [];
            const req = store.openCursor();
            req.onsuccess = () => {
                const cur = req.result;
                if (!cur) { resolve(out); return; }
                const v = cur.value || {};
                out.push({
                    path: cur.key,
                    timestamp: v.timestamp ? new Date(v.timestamp) : new Date(0),
                    mode: v.mode || 0,
                    contents: v.contents ? new Uint8Array(v.contents instanceof ArrayBuffer ? v.contents : v.contents.buffer || v.contents) : undefined,
                });
                cur.continue();
            };
            req.onerror = () => reject(req.error);
        });
    }

    // Same container format as idbfs.js / the cloud "vcsky.saves" file.
    function writeInt32(buffer, value, offset) {
        buffer[offset] = value & 255;
        buffer[offset + 1] = (value >> 8) & 255;
        buffer[offset + 2] = (value >> 16) & 255;
        buffer[offset + 3] = (value >> 24) & 255;
        return offset + 4;
    }
    function readInt32(buffer, offset) {
        return (buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16) | (buffer[offset + 3] << 24)) >>> 0;
    }
    function writeInt64(buffer, value, offset) {
        const high = (value / 4294967296) >>> 0;
        offset = writeInt32(buffer, value >>> 0, offset);
        return writeInt32(buffer, high, offset);
    }
    function readInt64(buffer, offset) {
        const low = readInt32(buffer, offset);
        const high = readInt32(buffer, offset + 4);
        return 4294967296 * high + low;
    }

    function encodeEntries(entries) {
        const enc = new TextEncoder();
        let size = 0;
        const processed = entries.map((entry) => {
            const key = enc.encode(entry.path);
            size += 4 + key.length + 8 + 4 + 1 + (entry.contents ? 4 + entry.contents.length : 0);
            return { key, time: entry.timestamp.getTime(), mode: entry.mode, contents: entry.contents };
        });
        const buffer = new Uint8Array(size);
        let offset = 0;
        for (const e of processed) {
            offset = writeInt32(buffer, e.key.length, offset);
            buffer.set(e.key, offset);
            offset += e.key.length;
            offset = writeInt64(buffer, e.time, offset);
            offset = writeInt32(buffer, e.mode, offset);
            buffer[offset] = e.contents ? 1 : 0;
            offset += 1;
            if (e.contents) {
                offset = writeInt32(buffer, e.contents.length, offset);
                buffer.set(e.contents, offset);
                offset += e.contents.length;
            }
        }
        return buffer;
    }

    function decodeEntries(buffer) {
        const dec = new TextDecoder();
        const entries = [];
        let offset = 0;
        while (offset < buffer.length) {
            const pathLen = readInt32(buffer, offset); offset += 4;
            const path = dec.decode(buffer.subarray(offset, offset + pathLen)); offset += pathLen;
            const timestamp = readInt64(buffer, offset); offset += 8;
            const mode = readInt32(buffer, offset); offset += 4;
            const hasContents = buffer[offset] === 1; offset += 1;
            let contents;
            if (hasContents) {
                const contentLen = readInt32(buffer, offset); offset += 4;
                contents = buffer.subarray(offset, offset + contentLen); offset += contentLen;
            }
            entries.push({ path, timestamp: new Date(timestamp), mode, contents });
        }
        return entries;
    }

    async function renderSavesList() {
        const list = document.getElementById("saves-list");
        if (!list) return;
        try {
            const records = await readSaveRecords();
            const files = records.filter((r) => r.contents && r.contents.length);
            if (!files.length) {
                list.innerHTML = '<div class="saves-empty">' + L("noSaves") + "</div>";
                return;
            }
            files.sort((a, b) => b.timestamp - a.timestamp);
            list.innerHTML = files.map((f) => {
                const name = f.path.split("/").pop();
                return '<div class="save-row"><span class="save-name">' + name.replace(/</g, "&lt;") + '</span>' +
                    '<span class="save-meta">' + humanBytes(f.contents.length) + " · " + f.timestamp.toLocaleString() + "</span></div>";
            }).join("");
        } catch (e) {
            list.innerHTML = '<div class="saves-empty">' + L("noSaves") + "</div>";
        }
    }

    async function exportSaves() {
        try {
            const records = await readSaveRecords();
            const files = records.filter((r) => r.contents && r.contents.length);
            if (!files.length) { alert(L("exportFail")); return; }
            const data = encodeEntries(files);
            const blob = new Blob([data], { type: "application/octet-stream" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "vcsky.saves";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        } catch (e) {
            console.error(e);
            alert(L("exportFail"));
        }
    }

    async function importSaves(file) {
        try {
            const buf = new Uint8Array(await file.arrayBuffer());
            const entries = decodeEntries(buf);
            const db = await openSavesDB();
            await new Promise((resolve, reject) => {
                const tx = db.transaction([SAVES_STORE], "readwrite");
                const store = tx.objectStore(SAVES_STORE);
                for (const e of entries) {
                    if (!e.contents) continue;
                    store.put({ timestamp: e.timestamp, mode: e.mode, contents: e.contents }, e.path);
                }
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
            alert(L("importOk"));
            renderSavesList();
        } catch (e) {
            console.error(e);
            alert(L("importFail"));
        }
    }

    async function clearSaves() {
        if (!confirm(L("clearConfirm"))) return;
        try {
            const db = await openSavesDB();
            await new Promise((resolve, reject) => {
                const tx = db.transaction([SAVES_STORE], "readwrite");
                tx.objectStore(SAVES_STORE).clear();
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
            });
            alert(L("cleared"));
            renderSavesList();
        } catch (e) {
            console.error(e);
        }
    }

    // ---------------------------------------------------------------- UI wiring
    function el(id) { return document.getElementById(id); }

    function initGamesHub() {
        const note = el("game-chip-note");
        const noteKeys = { vc: "gameNoteVc", iii: "gameNoteIii", sa: "gameNoteSa", v: "gameNoteV", mp: "gameNoteMp" };
        window.__vcGameNote = noteKeys.vc;
        const setNote = (game) => {
            window.__vcGameNote = noteKeys[game] || noteKeys.vc;
            if (note) note.innerHTML = L(window.__vcGameNote);
        };
        setNote("vc");
        document.querySelectorAll(".game-chip").forEach((chip) => {
            chip.addEventListener("click", () => setNote(chip.getAttribute("data-game")));
        });
    }

    function renderTexts() {
        const map = {
            "tab-game-label": "tabGame", "tab-graphics-label": "tabGraphics",
            "tab-controls-label": "tabControls", "tab-saves-label": "tabSaves",
            "cfg-ui-lang-label": "uiLanguage", "cfg-game-lang-label": "gameLanguage",
            "cfg-fullscreen-label": "fullscreen", "cfg-max-fps-label": "maxFps",
            "cfg-max-fps-unlimited": "unlimited", "cfg-cheats-label": "cheats",
            "cfg-quality-label": "quality",
            "cfg-draw-distance-label": "drawDistance", "cfg-ped-density-label": "pedDensity",
            "cfg-car-density-label": "carDensity", "cfg-vsync-label": "vsync",
            "cfg-frame-limiter-label": "frameLimiter", "cfg-trails-label": "trails",
            "cfg-motion-blur-label": "motionBlur", "cfg-subtitles-label": "subtitles",
            "cfg-multisampling-label": "multiSampling", "cfg-ps2-alpha-label": "ps2AlphaTest",
            "cfg-neo-lm-label": "neoLightMaps", "cfg-neo-gloss-label": "neoRoadGloss",
            "cfg-neo-rim-label": "neoRimLight", "cfg-colour-filter-label": "colourFilter",
            "cfg-joystick-label": "joystickMode", "cfg-force-touch-label": "forceTouch",
            "cfg-opacity-label": "controlsOpacity", "cfg-invert-mouse-label": "invertMouse",
            "cfg-mouse-sens-label": "mouseSens",
            "saves-title-label": "savesTitle", "saves-info-label": "savesInfo",
            "saves-export-label": "exportSaves", "saves-import-label": "importSaves",
            "saves-clear-label": "clearSaves", "saves-refresh-label": "refreshSaves",
            "cloud-saves-link": "cloudSaves", "asset-prefetch-btn": "assetsButton",
            "games-hub-title": "gamesTitle", "game-badge-vc": "badgeHere",
            "game-badge-iii": "badgeWasmPlay", "game-badge-sa": "badgeWasmPlay",
            "game-badge-v": "badgeExperimental",
        };
        for (const [id, key] of Object.entries(map)) {
            const node = el(id);
            if (node) node.textContent = L(key);
        }
        const q = el("cfg-quality");
        if (q) {
            q.options[0].text = L("qualityLow");
            q.options[1].text = L("qualityMedium");
            q.options[2].text = L("qualityHigh");
            q.options[3].text = L("qualityUltra");
        }
        const jm = el("cfg-joystick");
        if (jm) {
            jm.options[0].text = L("joystickAuto");
            jm.options[1].text = L("joystickAlways");
            jm.options[2].text = L("joystickNever");
        }
        const gn = el("game-chip-note");
        if (gn && window.__vcGameNote) gn.innerHTML = L(window.__vcGameNote);
    }

    function syncInputs() {
        const g = settings.graphics;
        const set = (id, v) => { const n = el(id); if (n) n.value = v; };
        const setChk = (id, v) => { const n = el(id); if (n) n.checked = !!v; };
        set("cfg-ui-lang", uiLang());
        set("cfg-game-lang", settings.gameLang);
        setChk("cfg-fullscreen", settings.fullscreen);
        set("cfg-max-fps", settings.maxFps);
        setChk("cfg-cheats", settings.cheats);
        set("cfg-quality", g.quality);
        set("cfg-draw-distance", g.drawDistance);
        set("cfg-ped-density", g.pedDensity);
        set("cfg-car-density", g.carDensity);
        setChk("cfg-vsync", g.vsync);
        setChk("cfg-frame-limiter", g.frameLimiter);
        setChk("cfg-trails", g.trails);
        setChk("cfg-motion-blur", g.motionBlur);
        setChk("cfg-subtitles", g.subtitles);
        setChk("cfg-multisampling", g.multiSampling);
        setChk("cfg-ps2-alpha", g.ps2AlphaTest);
        setChk("cfg-neo-lm", g.neoLightMaps);
        setChk("cfg-neo-gloss", g.neoRoadGloss);
        setChk("cfg-neo-rim", g.neoRimLight);
        set("cfg-colour-filter", g.colourFilter);
        set("cfg-joystick", settings.joystickMode);
        setChk("cfg-force-touch", settings.forceTouch);
        set("cfg-opacity", settings.controlsOpacity);
        setChk("cfg-invert-mouse", settings.invertMouse);
        set("cfg-mouse-sens", settings.mouseSens);
    }

    function bindInputs() {
        const onChange = (id, fn, evt = "change") => {
            const n = el(id);
            if (n) n.addEventListener(evt, () => fn(n));
        };
        onChange("cfg-ui-lang", (n) => {
            settings.uiLang = n.value; saveSettings(); renderTexts();
            window.currentLanguage = n.value;
            if (typeof window.updateAllTranslations === "function") window.updateAllTranslations();
        });
        onChange("cfg-game-lang", (n) => {
            settings.gameLang = n.value; saveSettings();
            window.gameLanguage = n.value;
            if (typeof window.updateGameDataForLanguage === "function") window.updateGameDataForLanguage(n.value);
            checkAssets();
        });
        onChange("cfg-fullscreen", (n) => { settings.fullscreen = n.checked; saveSettings(); window.autoFullScreen = n.checked; });
        onChange("cfg-max-fps", (n) => { settings.maxFps = parseInt(n.value) || 0; saveSettings(); window.maxFPS = settings.maxFps; }, "input");
        onChange("cfg-cheats", (n) => { settings.cheats = n.checked; saveSettings(); window.cheatsEnabled = n.checked; });

        onChange("cfg-quality", (n) => {
            settings.graphics.quality = n.value;
            Object.assign(settings.graphics, QUALITY_PRESETS[n.value] || QUALITY_PRESETS.high);
            saveSettings(); syncInputs();
        });
        const gBind = (id, key, num) => onChange(id, (n) => {
            settings.graphics[key] = num ? parseFloat(n.value) : (n.type === "checkbox" ? (n.checked ? 1 : 0) : n.value);
            saveSettings();
        }, num ? "input" : "change");
        gBind("cfg-draw-distance", "drawDistance", true);
        gBind("cfg-ped-density", "pedDensity", true);
        gBind("cfg-car-density", "carDensity", true);
        gBind("cfg-vsync", "vsync");
        gBind("cfg-frame-limiter", "frameLimiter");
        gBind("cfg-trails", "trails");
        gBind("cfg-motion-blur", "motionBlur");
        gBind("cfg-subtitles", "subtitles");
        gBind("cfg-multisampling", "multiSampling");
        gBind("cfg-ps2-alpha", "ps2AlphaTest");
        gBind("cfg-neo-lm", "neoLightMaps");
        gBind("cfg-neo-gloss", "neoRoadGloss");
        gBind("cfg-neo-rim", "neoRimLight");
        gBind("cfg-colour-filter", "colourFilter");

        onChange("cfg-joystick", (n) => {
            settings.joystickMode = n.value; saveSettings();
            if (window.__vcApplyJoystickVisibility) window.__vcApplyJoystickVisibility();
        });
        onChange("cfg-force-touch", (n) => {
            settings.forceTouch = n.checked; saveSettings();
            if (window.__vcApplyJoystickVisibility) window.__vcApplyJoystickVisibility();
        });
        onChange("cfg-opacity", (n) => {
            settings.controlsOpacity = parseInt(n.value) || 50; saveSettings();
            if (window.__vcApplyJoystickVisibility) window.__vcApplyJoystickVisibility();
        }, "input");
        onChange("cfg-invert-mouse", (n) => { settings.invertMouse = n.checked; saveSettings(); });
        onChange("cfg-mouse-sens", (n) => { settings.mouseSens = parseFloat(n.value) || 0.0025; saveSettings(); }, "input");

        // tabs
        document.querySelectorAll(".settings-tab").forEach((tab) => {
            tab.addEventListener("click", () => {
                document.querySelectorAll(".settings-tab").forEach((t) => t.classList.remove("active"));
                tab.classList.add("active");
                document.querySelectorAll(".settings-page").forEach((p) => { p.hidden = true; });
                const page = el("settings-page-" + tab.dataset.tab);
                if (page) page.hidden = false;
                if (tab.dataset.tab === "saves") renderSavesList();
            });
        });

        // saves
        const bindClick = (id, fn) => { const n = el(id); if (n) n.addEventListener("click", fn); };
        bindClick("saves-export-btn", exportSaves);
        bindClick("saves-clear-btn", clearSaves);
        bindClick("saves-refresh-btn", renderSavesList);
        bindClick("saves-import-btn", () => { const f = el("saves-import-file"); if (f) f.click(); });
        const importFile = el("saves-import-file");
        if (importFile) importFile.addEventListener("change", (e) => {
            const f = e.target.files[0];
            if (f) importSaves(f);
            e.target.value = "";
        });

        // assets
        bindClick("asset-prefetch-btn", prefetchAssets);
    }

    function init() {
        // Ownership gate: only shown when explicitly requested via URL.
        if (new URLSearchParams(location.search).get("request_original_game") === "1") {
            const block = el("ownership-block");
            if (block) block.hidden = false;
        }
        // Wire dynamic values that game.js exposes as globals.
        if (typeof window.autoFullScreen === "boolean") window.autoFullScreen = settings.fullscreen;
        renderTexts();
        initGamesHub();
        syncInputs();
        bindInputs();
        setupJoystickVisuals();
        checkAssets();
        setInterval(checkAssets, 30000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        setTimeout(init, 0);
    }
})();
