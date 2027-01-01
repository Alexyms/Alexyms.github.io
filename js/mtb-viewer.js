/* ============================================
   MTB SUSPENSION DIGITAL TWIN -- LIVE KINEMATIC VIEWER & HUB UI
   Driven by exact 65-station Simscape kinematics (data/mtb_kinematics.json)
   ============================================ */

(function () {
    "use strict";

    // ---- 1. Hero Mode Tabs (Studio Renders / Live Kinematics / Video Reel) ----
    const modeBtns = document.querySelectorAll("[data-mtb-mode]");
    const modePanels = document.querySelectorAll("[data-mtb-panel]");
    let kinResizeFn = null;

    modeBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            const target = btn.getAttribute("data-mtb-mode");
            modeBtns.forEach(function (b) {
                b.classList.toggle("is-active", b === btn);
            });
            modePanels.forEach(function (p) {
                p.classList.toggle("is-active", p.getAttribute("data-mtb-panel") === target);
            });
            if (target === "kinematics" && kinResizeFn) {
                requestAnimationFrame(kinResizeFn);
            }
        });
    });

    // ---- 2. Engineering Diagrams / Cluster Atlas Tabs ----
    const diagBtns = document.querySelectorAll("[data-diag-tab]");
    const diagPanes = document.querySelectorAll("[data-diag-pane]");
    diagBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            const key = btn.getAttribute("data-diag-tab");
            diagBtns.forEach(function (b) {
                b.classList.toggle("is-active", b === btn);
            });
            diagPanes.forEach(function (p) {
                p.classList.toggle("is-active", p.getAttribute("data-diag-pane") === key);
            });
        });
    });

    // ---- 3. Compilation Video Interactive Transport, Scrubber, Blob-Seek Fallback & Chapter Sync ----
    const videoEl = document.getElementById("mtb-comp-video");
    const chapterBtns = Array.from(document.querySelectorAll("[data-chapter-sec]"));
    const vidPlayBtn = document.getElementById("mtb-vid-play");
    const vidStepBack = document.getElementById("mtb-vid-back");
    const vidStepFwd = document.getElementById("mtb-vid-fwd");
    const vidScrub = document.getElementById("mtb-vid-scrubber");
    const vidTimeEl = document.getElementById("mtb-vid-time");
    const vidSpeedBtns = Array.from(document.querySelectorAll("[data-vid-speed]"));

    function fmtTime(sec) {
        if (!isFinite(sec) || sec < 0) sec = 0;
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        const tenths = Math.floor((sec - Math.floor(sec)) * 10);
        return m + ":" + (s < 10 ? "0" : "") + s + "." + tenths;
    }

    function syncActiveChapter(t) {
        let activeBtn = chapterBtns[0] || null;
        for (let i = 0; i < chapterBtns.length; i++) {
            const sec = parseFloat(chapterBtns[i].getAttribute("data-chapter-sec") || "0");
            if (t + 0.08 >= sec) activeBtn = chapterBtns[i];
        }
        chapterBtns.forEach(function (b) {
            b.classList.toggle("is-active", b === activeBtn);
        });
    }

    if (videoEl) {
        let isDraggingScrub = false;
        let blobReady = false;
        let blobLoading = false;

        function updateTransportUI() {
            const dur = isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 0;
            const cur = isFinite(videoEl.currentTime) ? videoEl.currentTime : 0;
            if (vidScrub && !isDraggingScrub && dur > 0) {
                vidScrub.value = String(Math.round((cur / dur) * 1000));
            }
            if (vidTimeEl) {
                vidTimeEl.textContent = fmtTime(cur) + " / " + fmtTime(dur);
            }
            if (vidPlayBtn) {
                vidPlayBtn.textContent = videoEl.paused ? "Play" : "Pause";
            }
            syncActiveChapter(cur);
        }

        // Local dev servers like `python -m http.server` ignore HTTP Range requests,
        // which prevents Chromium from seeking/scrubbing remote MP4 streams.
        // Detect missing Accept-Ranges via HEAD and transparently upgrade to an in-memory Blob URL.
        function ensureSeekable() {
            if (blobReady || blobLoading) return;
            const srcEl = videoEl.querySelector("source");
            const srcUrl = (srcEl && srcEl.getAttribute("src")) || videoEl.currentSrc || videoEl.getAttribute("src");
            if (!srcUrl || srcUrl.startsWith("blob:")) { blobReady = true; return; }
            blobLoading = true;
            fetch(srcUrl, { method: "HEAD" }).then(function (resp) {
                const ar = (resp.headers.get("accept-ranges") || "").toLowerCase();
                if (ar.indexOf("bytes") !== -1) {
                    blobReady = true;
                    blobLoading = false;
                    return null;
                }
                return fetch(srcUrl).then(function (r) { return r.blob(); });
            }).then(function (blob) {
                if (!blob) return;
                const wasPlaying = !videoEl.paused;
                const prevTime = videoEl.currentTime || 0;
                const prevRate = videoEl.playbackRate || 1.0;
                const blobUrl = URL.createObjectURL(blob);
                videoEl.src = blobUrl;
                videoEl.load();
                videoEl.addEventListener("loadedmetadata", function onMeta() {
                    videoEl.removeEventListener("loadedmetadata", onMeta);
                    videoEl.playbackRate = prevRate;
                    if (prevTime > 0 && prevTime < videoEl.duration) {
                        videoEl.currentTime = prevTime;
                    }
                    updateTransportUI();
                    if (wasPlaying) videoEl.play().catch(function () {});
                });
                blobReady = true;
                blobLoading = false;
            }).catch(function () {
                blobLoading = false;
            });
        }

        ensureSeekable();

        videoEl.addEventListener("loadedmetadata", updateTransportUI);
        videoEl.addEventListener("timeupdate", updateTransportUI);
        videoEl.addEventListener("play", updateTransportUI);
        videoEl.addEventListener("pause", updateTransportUI);
        videoEl.addEventListener("seeked", updateTransportUI);

        function togglePlay() {
            if (videoEl.paused) {
                videoEl.play().catch(function () {});
            } else {
                videoEl.pause();
            }
        }

        videoEl.addEventListener("click", togglePlay);

        if (vidPlayBtn) {
            vidPlayBtn.addEventListener("click", togglePlay);
        }

        if (vidStepBack) {
            vidStepBack.addEventListener("click", function () {
                videoEl.pause();
                videoEl.currentTime = Math.max(0, (videoEl.currentTime || 0) - 0.1);
                updateTransportUI();
            });
        }

        if (vidStepFwd) {
            vidStepFwd.addEventListener("click", function () {
                videoEl.pause();
                const dur = isFinite(videoEl.duration) ? videoEl.duration : 999;
                videoEl.currentTime = Math.min(dur, (videoEl.currentTime || 0) + 0.1);
                updateTransportUI();
            });
        }

        if (vidScrub) {
            vidScrub.addEventListener("pointerdown", function () { isDraggingScrub = true; });
            vidScrub.addEventListener("pointerup", function () { isDraggingScrub = false; });
            vidScrub.addEventListener("input", function () {
                const dur = isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 0;
                if (dur > 0) {
                    const targetSec = (parseFloat(vidScrub.value) / 1000) * dur;
                    videoEl.currentTime = targetSec;
                    if (vidTimeEl) vidTimeEl.textContent = fmtTime(targetSec) + " / " + fmtTime(dur);
                    syncActiveChapter(targetSec);
                }
            });
            vidScrub.addEventListener("change", function () {
                isDraggingScrub = false;
                updateTransportUI();
            });
        }

        vidSpeedBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                const rate = parseFloat(btn.getAttribute("data-vid-speed") || "1");
                videoEl.playbackRate = rate;
                vidSpeedBtns.forEach(function (b) {
                    b.classList.toggle("is-active", b === btn);
                });
            });
        });

        chapterBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                const sec = parseFloat(btn.getAttribute("data-chapter-sec") || "0");
                videoEl.currentTime = sec;
                syncActiveChapter(sec);
                videoEl.play().catch(function () {});
            });
        });

        updateTransportUI();
    }

    // ---- 4. Lightbox for Render Cards & Diagram Panes ----
    function openLightbox(src, alt) {
        const overlay = document.createElement("div");
        overlay.className = "lightbox-overlay";
        const img = document.createElement("img");
        img.src = src;
        img.alt = alt || "";
        overlay.appendChild(img);
        document.body.appendChild(overlay);
        requestAnimationFrame(function () {
            overlay.classList.add("is-visible");
        });
        function closeLb() {
            overlay.classList.remove("is-visible");
            setTimeout(function () {
                if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            }, 220);
        }
        overlay.addEventListener("click", closeLb);
        document.addEventListener("keydown", function onKey(e) {
            if (e.key === "Escape") {
                document.removeEventListener("keydown", onKey);
                closeLb();
            }
        });
    }

    document.querySelectorAll(".render-card-imgwrap img, .diagram-pane img").forEach(function (img) {
        img.addEventListener("click", function () {
            openLightbox(img.src, img.alt);
        });
    });

    // ---- 5. 60 FPS Exact Kinematic Cutaway Viewer ----
    const root = document.getElementById("mtb-kin-root");
    const canvas = document.getElementById("mtb-kin-canvas");
    if (!root || !canvas) return;

    const ctx = canvas.getContext("2d");
    const dataUrl = root.getAttribute("data-kin-url");
    const scrubber = document.getElementById("mtb-kin-scrubber");
    const scrubVal = document.getElementById("mtb-kin-scrub-val");
    const playBtn = document.getElementById("mtb-kin-play");
    const bikeBtns = document.querySelectorAll("[data-kin-bike]");
    const telTravel = document.getElementById("tel-travel");
    const telLr = document.getElementById("tel-lr");
    const telRw = document.getElementById("tel-rw");
    const telAs = document.getElementById("tel-as");
    const telAr = document.getElementById("tel-ar");
    const telKb = document.getElementById("tel-kb");

    let kinData = null;
    let activeBikeIdx = 0;
    let playing = true;
    let phase = 0.0; // radians for smooth 0..1 compression cycle
    let frac = 0.30; // 0..1 compression fraction
    let lastTs = 0;

    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        if (rect.width < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssH = rect.width < 600 ? 340 : 460;
        canvas.style.height = cssH + "px";
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(cssH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (kinData) drawBike(kinData.bikes[activeBikeIdx], frac);
    }
    kinResizeFn = resizeCanvas;
    window.addEventListener("resize", resizeCanvas);

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function getInterpPoint(bike, bodyName, ptName, u) {
        const n = bike.frames.length;
        const pos = Math.max(0, Math.min(1, u)) * (n - 1);
        const i0 = Math.floor(pos);
        const i1 = Math.min(n - 1, i0 + 1);
        const alpha = pos - i0;
        const key = bodyName + "_" + ptName;
        const p0 = bike.frames[i0][key];
        const p1 = bike.frames[i1][key];
        if (!p0 || !p1) return [0, 0];
        return [lerp(p0[0], p1[0], alpha), lerp(p0[1], p1[1], alpha)];
    }

    function getInterpScalar(arr, u) {
        const n = arr.length;
        const pos = Math.max(0, Math.min(1, u)) * (n - 1);
        const i0 = Math.floor(pos);
        const i1 = Math.min(n - 1, i0 + 1);
        return lerp(arr[i0], arr[i1], pos - i0);
    }

    function convexHull(pts) {
        if (pts.length <= 3) return pts;
        const s = pts.slice().sort(function (a, b) {
            return a[0] === b[0] ? a[1] - b[1] : a[0] - b[0];
        });
        function cross(o, a, b) {
            return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        }
        const lo = [];
        for (let i = 0; i < s.length; i++) {
            while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], s[i]) <= 0) lo.pop();
            lo.push(s[i]);
        }
        const hi = [];
        for (let i = s.length - 1; i >= 0; i--) {
            while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], s[i]) <= 0) hi.pop();
            hi.push(s[i]);
        }
        lo.pop();
        hi.pop();
        return lo.concat(hi);
    }

    function drawWheel(cx, cy, rPx, rimPx, isRear) {
        // Tire carcass
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
        ctx.strokeStyle = "#262624";
        ctx.lineWidth = Math.max(11, rPx * 0.145);
        ctx.stroke();

        // Subtle tread outline
        ctx.beginPath();
        ctx.arc(cx, cy, rPx + Math.max(5, rPx * 0.072), 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Carbon rim
        ctx.beginPath();
        ctx.arc(cx, cy, rimPx, 0, Math.PI * 2);
        ctx.strokeStyle = "#52524E";
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Spokes
        ctx.strokeStyle = "rgba(210,210,204,0.22)";
        ctx.lineWidth = 1;
        for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * 9, cy + Math.sin(ang) * 9);
            ctx.lineTo(cx + Math.cos(ang) * (rimPx - 2), cy + Math.sin(ang) * (rimPx - 2));
            ctx.stroke();
        }

        // Brake rotor
        ctx.beginPath();
        ctx.arc(cx, cy, rPx * 0.27, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(215,215,210,0.45)";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Cassette on rear wheel
        if (isRear) {
            ctx.beginPath();
            ctx.arc(cx, cy, rPx * 0.19, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(180,180,174,0.28)";
            ctx.fill();
            ctx.strokeStyle = "#9C9C95";
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }

        // Hub
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#8C8C85";
        ctx.fill();
        ctx.restore();
    }

    function drawShockUnit(p1, p2, colBody, colShaft, widthBody, isAux) {
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const len = Math.hypot(dx, dy);
        if (len < 2) return;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;

        ctx.save();
        // Inner stanchion shaft
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.strokeStyle = colShaft;
        ctx.lineWidth = widthBody * 0.48;
        ctx.lineCap = "round";
        ctx.stroke();

        // Outer air can / body (fixed 55% of top-out length from mount 2)
        const bodyLen = Math.min(len * 0.62, isAux ? 46 : 74);
        const bx0 = p2[0] - ux * bodyLen;
        const by0 = p2[1] - uy * bodyLen;
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(p2[0] - ux * 6, p2[1] - uy * 6);
        ctx.strokeStyle = colBody;
        ctx.lineWidth = widthBody;
        ctx.lineCap = "butt";
        ctx.stroke();

        // Piggyback reservoir on primary shock
        if (!isAux) {
            const rx1 = p2[0] - ux * 12 + nx * (widthBody * 0.85);
            const ry1 = p2[1] - uy * 12 + ny * (widthBody * 0.85);
            const rx2 = p2[0] - ux * 42 + nx * (widthBody * 0.85);
            const ry2 = p2[1] - uy * 42 + ny * (widthBody * 0.85);
            ctx.beginPath();
            ctx.moveTo(rx1, ry1);
            ctx.lineTo(rx2, ry2);
            ctx.strokeStyle = "#2E2E2B";
            ctx.lineWidth = widthBody * 0.56;
            ctx.lineCap = "round";
            ctx.stroke();
        }

        // Eyelet rings
        [p1, p2].forEach(function (pt) {
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], isAux ? 4.2 : 5.5, 0, Math.PI * 2);
            ctx.fillStyle = "#181817";
            ctx.fill();
            ctx.strokeStyle = colShaft;
            ctx.lineWidth = 2;
            ctx.stroke();
        });
        ctx.restore();
    }

    function drawBike(bike, u) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = canvas.width / dpr;
        const H = canvas.height / dpr;

        // Clear dark architectural studio background
        const bgGrad = ctx.createRadialGradient(W * 0.48, H * 0.42, 40, W * 0.5, H * 0.5, W * 0.72);
        bgGrad.addColorStop(0, "#1E1F1D");
        bgGrad.addColorStop(1, "#121211");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // World bounds in mm (frame coords: BB at [0,0], rear axle ~ [-440, 25], front axle ~ [815, 25])
        const minX = -860, maxX = 1230;
        const minY = -410, maxY = 810;
        const padX = 28, padY = 24;
        const sc = Math.min((W - 2 * padX) / (maxX - minX), (H - 2 * padY) / (maxY - minY));
        const offX = (W - (maxX - minX) * sc) * 0.5 - minX * sc;
        const offY = (H + (maxY + minY) * sc) * 0.5;

        // Compress frame slightly downward as rear wheel compresses so wheels sit on ground plane!
        const axNow = getInterpPoint(bike, bike.axleBody, bike.axlePoint, u);
        const ax0 = getInterpPoint(bike, bike.axleBody, bike.axlePoint, 0);
        const travelMm = axNow[1] - ax0[1];
        // Match front fork compression modestly so bike pitches naturally during studio cycle
        const forkCompMm = 0.72 * travelMm;
        const dyFrame = -travelMm; // keep rear tire contact planted on ground line!

        function toPx(ptMm) {
            return [offX + ptMm[0] * sc, offY - (ptMm[1] + dyFrame) * sc];
        }

        // Subtle studio grid
        ctx.strokeStyle = "rgba(255,255,255,0.035)";
        ctx.lineWidth = 1;
        for (let gx = -800; gx <= 1200; gx += 200) {
            const px = offX + gx * sc;
            ctx.beginPath();
            ctx.moveTo(px, 0);
            ctx.lineTo(px, H);
            ctx.stroke();
        }
        for (let gy = -400; gy <= 800; gy += 200) {
            const py = offY - gy * sc;
            ctx.beginPath();
            ctx.moveTo(0, py);
            ctx.lineTo(W, py);
            ctx.stroke();
        }

        // Studio floor shadow line under rear wheel
        const groundY = ax0[1] - bike.wheelRadius_mm;
        const groundPy = offY - groundY * sc;
        ctx.strokeStyle = "rgba(90,174,114,0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, groundPy);
        ctx.lineTo(W - padX, groundPy);
        ctx.stroke();

        // Front axle (telescoping along 64 deg head tube axis)
        const htAng = (64 * Math.PI) / 180;
        const fkAxis = [-Math.cos(htAng), Math.sin(htAng)];
        const fAxNow = [
            bike.frontAxle_mm[0] + forkCompMm * fkAxis[0],
            bike.frontAxle_mm[1] + forkCompMm * fkAxis[1]
        ];
        const rAxPx = toPx(axNow);
        const fAxPx = toPx(fAxNow);

        // 1. Wheels
        drawWheel(rAxPx[0], rAxPx[1], bike.wheelRadius_mm * sc, (bike.wheelRadius_mm - 58) * sc, true);
        drawWheel(fAxPx[0], fAxPx[1], bike.frontWheelRadius_mm * sc, (bike.frontWheelRadius_mm - 58) * sc, false);

        // 2. Telescopic Fork (head tube top -> crown -> stanchions -> lowers -> front axle)
        const htTop = [465, 625];
        const htBot = [520, 500];
        const crown = [535, 480];
        const htTopPx = toPx(htTop);
        const crownPx = toPx(crown);

        // Kashima gold upper stanchions
        ctx.strokeStyle = "#C99A45";
        ctx.lineWidth = Math.max(5.5, 17 * sc);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(crownPx[0], crownPx[1]);
        ctx.lineTo(fAxPx[0], fAxPx[1]);
        ctx.stroke();

        // Matte black fork lowers (lower 62% of fork length from axle up)
        const lowTop = [
            fAxNow[0] + (crown[0] - fAxNow[0]) * 0.56,
            fAxNow[1] + (crown[1] - fAxNow[1]) * 0.56
        ];
        const lowTopPx = toPx(lowTop);
        ctx.strokeStyle = "#2A2B29";
        ctx.lineWidth = Math.max(8, 25 * sc);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(lowTopPx[0], lowTopPx[1]);
        ctx.lineTo(fAxPx[0], fAxPx[1]);
        ctx.stroke();

        // 3. Matte Carbon Front Triangle + Cockpit
        const bbPx = toPx([0, 0]);
        const htBotPx = toPx(htBot);
        const stTop = [-150, 445];
        const stTopPx = toPx(stTop);
        const sadPx = toPx([-205, 610]);
        const barPx = toPx([495, 710]);

        // Dropper post & saddle
        ctx.strokeStyle = "#3A3B38";
        ctx.lineWidth = Math.max(4, 13 * sc);
        ctx.beginPath();
        ctx.moveTo(stTopPx[0], stTopPx[1]);
        ctx.lineTo(sadPx[0], sadPx[1]);
        ctx.stroke();
        ctx.strokeStyle = "#242422";
        ctx.lineWidth = Math.max(5, 15 * sc);
        ctx.beginPath();
        ctx.moveTo(sadPx[0] - 26, sadPx[1] + 2);
        ctx.lineTo(sadPx[0] + 28, sadPx[1] - 3);
        ctx.stroke();

        // Stem & handlebar
        ctx.strokeStyle = "#3A3B38";
        ctx.lineWidth = Math.max(4, 13 * sc);
        ctx.beginPath();
        ctx.moveTo(htTopPx[0], htTopPx[1]);
        ctx.lineTo(barPx[0], barPx[1]);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(barPx[0], barPx[1], 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#8C8C85";
        ctx.fill();

        // Sculpted carbon main triangle tubes
        ctx.strokeStyle = "#383A36";
        ctx.lineWidth = Math.max(10, 32 * sc);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bbPx[0], bbPx[1]);
        ctx.lineTo(htBotPx[0], htBotPx[1]);
        ctx.lineTo(htTopPx[0], htTopPx[1]);
        ctx.lineTo(stTopPx[0], stTopPx[1]);
        ctx.closePath();
        ctx.stroke();

        // Crisp metallic highlight ridge on carbon tubes
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bbPx[0], bbPx[1]);
        ctx.lineTo(htBotPx[0], htBotPx[1]);
        ctx.lineTo(htTopPx[0], htTopPx[1]);
        ctx.lineTo(stTopPx[0], stTopPx[1]);
        ctx.closePath();
        ctx.stroke();

        // 4. Swept Rearward Axle Path Curve
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < bike.axleX_mm.length; i++) {
            const p = toPx([bike.axleX_mm[i], bike.axleY_mm[i]]);
            if (i === 0) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = "rgba(90,174,114,0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();

        // 5. Drivetrain Chain + High-Pivot Idler
        const crR = 64 * sc;
        const cogR = 26 * sc;
        ctx.save();
        ctx.strokeStyle = "rgba(215,215,205,0.52)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        if (bike.hasIdler) {
            const idPx = toPx(bike.idlerXY_mm);
            const idR = 28 * sc;
            ctx.beginPath();
            ctx.moveTo(rAxPx[0], rAxPx[1] - cogR);
            ctx.lineTo(idPx[0], idPx[1] - idR);
            ctx.lineTo(bbPx[0] + crR * 0.4, bbPx[1] - crR * 0.9);
            ctx.stroke();
            ctx.setLineDash([]);
            // Anodized gold idler sprocket
            ctx.beginPath();
            ctx.arc(idPx[0], idPx[1], idR, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(201,154,69,0.28)";
            ctx.fill();
            ctx.strokeStyle = "#D4A850";
            ctx.lineWidth = 2.4;
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(rAxPx[0], rAxPx[1] - cogR);
            ctx.lineTo(bbPx[0], bbPx[1] - crR);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        // Chainring
        ctx.beginPath();
        ctx.arc(bbPx[0], bbPx[1], crR, 0, Math.PI * 2);
        ctx.strokeStyle = "#7D7D76";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // 6. Exact CNC-Styled Moving Linkage Bodies + 3D Depth Layering
        const bodyColors = {
            swingarm:       { fill: "rgba(52,56,53,0.45)",   stroke: "#525854", open: false },
            coupler1:       { fill: "rgba(210,216,222,0.28)", stroke: "#D4DAE0", open: false },
            delta_link:     { fill: "rgba(62,148,88,0.34)",  stroke: "#5AAE72", open: false },
            rocker:         { fill: "rgba(62,148,88,0.34)",  stroke: "#5AAE72", open: false },
            coupler2:       { fill: "rgba(220,224,228,0.32)", stroke: "#E2E6EA", open: false },
            lower_wishbone: { fill: "rgba(90,174,114,0.18)", stroke: "#5A625C", open: false },
            upper_wishbone: { fill: "rgba(186,192,198,0.20)", stroke: "#C2C8CE", open: false },
            axle_upright:   { fill: "rgba(196,202,208,0.28)", stroke: "#D0D6DC", open: false },
            tie_rod:        { fill: "rgba(62,148,88,0.32)",  stroke: "#5AAE72", open: false },
            bellcrank:      { fill: "rgba(62,148,88,0.34)",  stroke: "#5AAE72", open: false },
            dyadB1:         { fill: "rgba(220,224,228,0.30)", stroke: "#E2E6EA", open: false },
            dyadA1:         { fill: "rgba(56,188,196,0.30)", stroke: "#5CD6DE", open: false }
        };
        const fallbackPalette = [
            { fill: "rgba(90,174,114,0.26)", stroke: "#5AAE72", open: false },
            { fill: "rgba(212,168,80,0.28)", stroke: "#D4A850", open: false },
            { fill: "rgba(186,192,198,0.24)", stroke: "#C2C8CE", open: false },
            { fill: "rgba(88,166,220,0.24)", stroke: "#5AA8E0", open: false }
        ];
        const foregroundBodies = { rocker: true, coupler2: true, dyadA1: true };

        function renderBody(b, idxFallback) {
            const style = bodyColors[b.name] || fallbackPalette[idxFallback % fallbackPalette.length];
            ctx.save();
            if (style.vBoomerang) {
                // Sculpted V-boomerang arm (DP -> DL -> DB) with open throat so rocker shock eye RS never looks pinned to it
                const p0 = toPx(getInterpPoint(bike, b.name, style.vBoomerang[0], u));
                const p1 = toPx(getInterpPoint(bike, b.name, style.vBoomerang[1], u));
                const p2 = toPx(getInterpPoint(bike, b.name, style.vBoomerang[2], u));
                ctx.beginPath();
                ctx.moveTo(p0[0], p0[1]);
                ctx.lineTo(p1[0], p1[1]);
                ctx.lineTo(p2[0], p2[1]);
                ctx.strokeStyle = "#121312";
                ctx.lineWidth = Math.max(8, 17 * sc);
                ctx.lineJoin = "round";
                ctx.lineCap = "round";
                ctx.stroke();
                ctx.strokeStyle = style.stroke;
                ctx.lineWidth = Math.max(5.5, 12.5 * sc);
                ctx.lineJoin = "round";
                ctx.lineCap = "round";
                ctx.stroke();
                ctx.restore();
                return;
            }
            const ptsPx = b.points.map(function (ptName) {
                return toPx(getInterpPoint(bike, b.name, ptName, u));
            });
            if (ptsPx.length >= 3) {
                const hull = convexHull(ptsPx);
                ctx.beginPath();
                ctx.moveTo(hull[0][0], hull[0][1]);
                for (let k = 1; k < hull.length; k++) ctx.lineTo(hull[k][0], hull[k][1]);
                ctx.closePath();
                if (!style.open) {
                    ctx.fillStyle = style.fill;
                    ctx.fill();
                }
                ctx.strokeStyle = "#121312";
                ctx.lineWidth = Math.max(6.5, 14 * sc);
                ctx.lineJoin = "round";
                ctx.stroke();
                ctx.strokeStyle = style.stroke;
                ctx.lineWidth = Math.max(4.5, 10.5 * sc);
                ctx.lineJoin = "round";
                ctx.stroke();
            } else if (ptsPx.length === 2) {
                ctx.beginPath();
                ctx.moveTo(ptsPx[0][0], ptsPx[0][1]);
                ctx.lineTo(ptsPx[1][0], ptsPx[1][1]);
                ctx.strokeStyle = "#121312";
                ctx.lineWidth = Math.max(8, 18 * sc);
                ctx.lineCap = "round";
                ctx.stroke();
                ctx.strokeStyle = style.stroke;
                ctx.lineWidth = Math.max(5.5, 13.5 * sc);
                ctx.lineCap = "round";
                ctx.stroke();
            }
            ctx.restore();
        }

        // 6a. Draw background linkage bodies (behind centerline shock)
        let ci = 0;
        for (let ib = 0; ib < bike.bodies.length; ib++) {
            const b = bike.bodies[ib];
            if (b.name === "frame") continue;
            if (!foregroundBodies[b.name]) renderBody(b, ci);
            ci++;
        }

        // 6b. Draw fixed prismatic linear slider guide rail (machined brushed-steel linear track, NOT a shock)
        for (let ij = 0; ij < bike.joints.length; ij++) {
            const j = bike.joints[ij];
            if (j.type !== "prismatic") continue;
            const movingBody = j.bodies[0] === "frame" ? j.bodies[1] : j.bodies[0];
            const key = movingBody + "_" + j.point;
            const p0 = bike.frames[0][key];
            const pEnd = bike.frames[bike.frames.length - 1][key];
            if (!p0 || !pEnd) continue;
            const dx = pEnd[0] - p0[0];
            const dy = pEnd[1] - p0[1];
            const dist = Math.hypot(dx, dy);
            if (dist < 1) continue;
            const ux = dx / dist;
            const uy = dy / dist;
            const nx = -uy;
            const ny = ux;
            const rLo = [p0[0] - ux * 16, p0[1] - uy * 16];
            const rHi = [pEnd[0] + ux * 16, pEnd[1] + uy * 16];
            const loPx = toPx(rLo);
            const hiPx = toPx(rHi);
            ctx.save();
            // Slotted machined-steel linear guide rail body + center groove
            ctx.beginPath();
            ctx.moveTo(loPx[0], loPx[1]);
            ctx.lineTo(hiPx[0], hiPx[1]);
            ctx.strokeStyle = "#121312";
            ctx.lineWidth = Math.max(10, 22 * sc);
            ctx.lineCap = "butt";
            ctx.stroke();
            ctx.strokeStyle = "#8C949A";
            ctx.lineWidth = Math.max(7.5, 17 * sc);
            ctx.stroke();
            ctx.strokeStyle = "#1C1E1E";
            ctx.lineWidth = Math.max(2.6, 6 * sc);
            ctx.stroke();
            // Fixed end-stop flange bolts anchored to frame
            [rLo, rHi].forEach(function (endPt) {
                const e1 = toPx([endPt[0] - nx * 13, endPt[1] - ny * 13]);
                const e2 = toPx([endPt[0] + nx * 13, endPt[1] + ny * 13]);
                ctx.beginPath();
                ctx.moveTo(e1[0], e1[1]);
                ctx.lineTo(e2[0], e2[1]);
                ctx.strokeStyle = "#B8C0C6";
                ctx.lineWidth = Math.max(4, 9 * sc);
                ctx.lineCap = "butt";
                ctx.stroke();
            });
            ctx.restore();
        }

        // 7. Primary Rear Shock on bike centerline (z = 0, BEHIND foreground open-straddle yoke!)
        const s1Px = toPx(getInterpPoint(bike, bike.shockBody1, bike.shockPoint1, u));
        const s2Px = toPx(getInterpPoint(bike, bike.shockBody2, bike.shockPoint2, u));
        drawShockUnit(s1Px, s2Px, "#232422", "#D9A441", Math.max(11, 28 * sc), false);

        // 7b. Draw foreground straddle links & sliding carriage (rocker, coupler2, dyadA1) ON TOP of primary shock
        ci = 0;
        for (let ib = 0; ib < bike.bodies.length; ib++) {
            const b = bike.bodies[ib];
            if (b.name === "frame") continue;
            if (foregroundBodies[b.name]) renderBody(b, ci);
            ci++;
        }

        // 7c. Auxiliary Hydraulic Mini-Damper (on Open 8-Bar + Aux, connecting frame XB1 -> sliding carriage XA1)
        if (bike.hasAuxDamper) {
            const a1Px = toPx(getInterpPoint(bike, bike.auxMounts.body1, bike.auxMounts.point1, u));
            const a2Px = toPx(getInterpPoint(bike, bike.auxMounts.body2, bike.auxMounts.point2, u));
            drawShockUnit(a1Px, a2Px, "#1F6F75", "#D8E2E6", Math.max(7.5, 18 * sc), true);
        }

        // 8. Cartridge Pivot Bearing Hardware & Prismatic Slider Sleeve (drawn on top!)
        for (let ij = 0; ij < bike.joints.length; ij++) {
            const j = bike.joints[ij];
            const movingBody = j.bodies[0] === "frame" ? j.bodies[1] : j.bodies[0];
            const jp = toPx(getInterpPoint(bike, movingBody, j.point, u));
            ctx.save();
            if (j.type === "prismatic") {
                const p0 = bike.frames[0][movingBody + "_" + j.point];
                const pEnd = bike.frames[bike.frames.length - 1][movingBody + "_" + j.point];
                const ang = p0 && pEnd ? Math.atan2(-(pEnd[1] - p0[1]), pEnd[0] - p0[0]) : 0;
                ctx.translate(jp[0], jp[1]);
                ctx.rotate(ang);
                ctx.fillStyle = "#1E7880";
                ctx.strokeStyle = "#62E0E8";
                ctx.lineWidth = 1.8;
                ctx.fillRect(-7, -11, 14, 22);
                ctx.strokeRect(-7, -11, 14, 22);
            } else {
                ctx.beginPath();
                ctx.arc(jp[0], jp[1], 5.6, 0, Math.PI * 2);
                ctx.fillStyle = "#DCDCD6";
                ctx.fill();
                ctx.strokeStyle = "#181817";
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(jp[0], jp[1], 2.2, 0, Math.PI * 2);
                ctx.fillStyle = "#2A2A28";
                ctx.fill();
            }
            ctx.restore();
        }

        // Overlay HUD watermark (top-left inside dark studio canvas)
        ctx.save();
        ctx.font = "600 12px 'JetBrains Mono', monospace";
        ctx.fillStyle = "#5AAE72";
        ctx.fillText(bike.tag.toUpperCase(), 18, 26);
        ctx.font = "600 16px 'Outfit', sans-serif";
        ctx.fillStyle = "#EDEDEA";
        ctx.fillText(bike.name, 18, 48);
        ctx.font = "400 11px 'JetBrains Mono', monospace";
        ctx.fillStyle = "#9C9C95";
        const auxTag = bike.hasAuxDamper ? "  |  M=1 Aux Mini-Damper Active" : "";
        ctx.fillText(bike.pivots + " Joints  |  " + bike.progression_pct + "% Prog  |  " +
            bike.maxRearward_mm + " mm Rearward Axle" + auxTag, 18, 66);
        ctx.restore();

        // Update live telemetry cells
        const curTrv = getInterpScalar(bike.travel_mm, u);
        if (telTravel) telTravel.textContent = curTrv.toFixed(1) + " mm";
        if (telLr)     telLr.textContent = getInterpScalar(bike.leverageRatio, u).toFixed(2) + ":1";
        if (telRw)     telRw.textContent = "+" + getInterpScalar(bike.rearward_mm, u).toFixed(1) + " mm";
        if (telAs)     telAs.textContent = getInterpScalar(bike.antiSquat_pct, u).toFixed(0) + "%";
        if (telAr)     telAr.textContent = getInterpScalar(bike.antiRise_pct, u).toFixed(0) + "%";
        if (telKb)     telKb.textContent = getInterpScalar(bike.kickback_deg, u).toFixed(2) + " deg";
        if (scrubVal)  scrubVal.textContent = curTrv.toFixed(1) + " / " + bike.maxTravel_mm.toFixed(0) + " mm";
        if (scrubber)  scrubber.value = String(Math.round(u * 1000));
    }

    function tick(ts) {
        if (kinData && playing) {
            if (lastTs > 0) {
                const dt = Math.min(0.05, (ts - lastTs) / 1000);
                phase += dt * 1.45;
                // Smooth raised-cosine travel sweep 0 -> 100% -> 0 with slight pause at sag
                frac = 0.5 * (1 - Math.cos(phase));
                drawBike(kinData.bikes[activeBikeIdx], frac);
            }
            lastTs = ts;
        } else {
            lastTs = 0;
        }
        requestAnimationFrame(tick);
    }

    if (playBtn) {
        playBtn.addEventListener("click", function () {
            playing = !playing;
            playBtn.textContent = playing ? "Pause" : "Play";
            playBtn.classList.toggle("is-active", playing);
        });
    }

    if (scrubber) {
        scrubber.addEventListener("input", function () {
            playing = false;
            if (playBtn) {
                playBtn.textContent = "Play";
                playBtn.classList.remove("is-active");
            }
            frac = parseFloat(scrubber.value) / 1000.0;
            phase = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * frac)));
            if (kinData) drawBike(kinData.bikes[activeBikeIdx], frac);
        });
    }

    bikeBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            const id = btn.getAttribute("data-kin-bike");
            bikeBtns.forEach(function (b) {
                b.classList.toggle("is-active", b === btn);
            });
            if (!kinData) return;
            const found = kinData.bikes.findIndex(function (b) { return b.id === id; });
            if (found >= 0) {
                activeBikeIdx = found;
                drawBike(kinData.bikes[activeBikeIdx], frac);
            }
        });
    });

    fetch(dataUrl)
        .then(function (r) { return r.json(); })
        .then(function (data) {
            kinData = data;
            resizeCanvas();
            drawBike(kinData.bikes[activeBikeIdx], frac);
            requestAnimationFrame(tick);
        })
        .catch(function (err) {
            console.error("Failed to load MTB kinematic data:", err);
        });
})();
