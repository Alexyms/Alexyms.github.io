/* ============================================
   INTERACTIVE SYSML V2 ARCHITECTURE RENDERER
   Reads window.MTB_SYSML_MODEL (generated directly from System-model/.cache/ast.json)
   Draws:
     1. Clickable 9-Function Detail Inspector (#fx + [data-f] SVG boxes)
     2. Interactive SysML v2 Requirement / Satisfy / Verify / Derive Diagram (#rq)
     3. Interactive Parts & Connections Network (#net) + N2 DSM Matrix (#dsm)
   ============================================ */

(function () {
    "use strict";

    var M = window.MTB_SYSML_MODEL;
    if (!M) return;

    var COLORS = [
        "#4f8f6a", // 0 linkage
        "#5b8db8", // 1 shock
        "#2f7f8f", // 2 rider
        "#8c8a4a", // 3 terrain
        "#6f7fb0", // 4 kinematics
        "#b5506a", // 5 topology
        "#c9772b", // 6 dynamics
        "#2d5f3c", // 7 search
        "#8a6fb0"  // 8 viz
    ];

    function esc(s) {
        return String(s || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function words(s) {
        return String(s || "")
            .replace(/Contract$/, "")
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .toLowerCase()
            .trim();
    }

    function wrap(text, maxChars) {
        var out = [];
        var line = "";
        var ws = String(text || "").split(/\s+/);
        for (var i = 0; i < ws.length; i++) {
            var w = ws[i];
            if ((line + " " + w).trim().length > maxChars && line) {
                out.push(line);
                line = w;
            } else {
                line = line ? line + " " + w : w;
            }
        }
        if (line) out.push(line);
        return out;
    }

    // ---- 1. Clickable Function Flow Diagram & Detail Panel (#fx) ----
    var fxBox = document.getElementById("fx");
    var fnNodes = Array.prototype.slice.call(document.querySelectorAll("[data-f]"));

    function showFunction(key) {
        var f = M.f[key];
        if (!f || !fxBox) return;

        fnNodes.forEach(function (node) {
            var k = node.getAttribute("data-f");
            node.classList.toggle("sel", k === key);
            var isUpstream = f.inp.some(function (inp) { return inp[0] === k; });
            node.classList.toggle("src", isUpstream);
        });

        var inpHtml = f.inp.length
            ? "<ul>" + f.inp.map(function (inp) {
                var srcName = M.f[inp[0]] ? M.f[inp[0]].n : inp[0];
                return "<li><b>" + esc(srcName) + "</b> passes <code>" + esc(inp[1]) + "</code></li>";
            }).join("") + "</ul>"
            : "<p>Nothing from the other modules. It reads validated JSON files directly from disk.</p>";

        var chipsHtml = f.parts.map(function (p) {
            return '<span title="' + esc(p[1]) + '">' + esc(p[0]) + "</span>";
        }).join("");

        var reqHtml = f.req.length
            ? '<ul class="rq">' + f.req.map(function (r) {
                return "<li><code>" + esc(r[0]) + "</code> " + esc(r[1]) + "</li>";
            }).join("") + "</ul>"
            : "<p>Supports requirements allocated to downstream solvers through its typed interface contracts.</p>";

        fxBox.innerHTML =
            '<div class="fx-h">' +
                '<div class="fx-head-row">' +
                    "<h3>" + esc(f.n) + "</h3>" +
                    '<span class="fx-ns">' + esc(f.ns) + " &middot; " + esc(f.def) + "</span>" +
                "</div>" +
                "<p>" + esc(f.doc) + "</p>" +
            "</div>" +
            '<div class="fx-g">' +
                "<div>" +
                    "<h4>What it needs</h4>" + inpHtml +
                    "<h4>Software that does it (" + f.parts.length + " MATLAB files)</h4>" +
                    '<p class="fx-chips">' + chipsHtml + "</p>" +
                "</div>" +
                "<div>" +
                    "<h4>What it must do</h4>" + reqHtml +
                    '<p class="fx-n"><b>' + f.nv + "</b> verification cases, naming <b>" + f.nt + "</b> test artifacts</p>" +
                "</div>" +
            "</div>";
    }

    fnNodes.forEach(function (node) {
        var key = node.getAttribute("data-f");
        node.addEventListener("click", function () { showFunction(key); });
        node.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                showFunction(key);
            }
        });
    });

    if (fnNodes.length) {
        showFunction("search");
    }

    // ---- 2. Interactive SysML v2 Requirement -> Satisfy / Verify / Derive Diagram (#rq) ----
    var rqEl = document.getElementById("rq");
    var rqBtnsWrap = document.getElementById("rqb");
    var srcPre = document.getElementById("sysml-src-pre");
    if (srcPre && M.snippet) {
        srcPre.textContent = M.snippet;
    }

    if (rqEl && rqBtnsWrap && M.req && M.req.length) {
        function makeBox(x, y, w, kind, name, lines, cls) {
            var h = 46 + lines.length * 17 + (lines.length ? 10 : 0);
            var s = '<g class="rb ' + (cls || "") + '">' +
                '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4"/>' +
                '<text class="rk" x="' + (x + w / 2) + '" y="' + (y + 17) + '" text-anchor="middle">&lt;&lt;' + esc(kind) + "&gt;&gt;</text>" +
                '<text class="rn" x="' + (x + w / 2) + '" y="' + (y + 35) + '" text-anchor="middle">' + esc(name) + "</text>" +
                (lines.length ? '<line x1="' + x + '" x2="' + (x + w) + '" y1="' + (y + 44) + '" y2="' + (y + 44) + '"/>' : "") +
                lines.map(function (ln, idx) {
                    return '<text x="' + (x + 10) + '" y="' + (y + 62 + idx * 17) + '">' + esc(ln) + "</text>";
                }).join("") +
            "</g>";
            return { h: h, s: s };
        }

        function showReq(idx) {
            var r = M.req[idx];
            var btns = rqBtnsWrap.querySelectorAll("button");
            for (var bi = 0; bi < btns.length; bi++) {
                btns[bi].classList.toggle("on", bi === idx);
            }

            var W = 1040;
            var out = [];
            var arrows = [];

            var midLines = wrap(r.s, 54);
            var mid = makeBox(325, 10, 390, "requirement", r.id, midLines, "main");
            out.push(mid.s);

            // Left column: <<satisfy>> parts/functions
            var yLeft = 10;
            r.by.forEach(function (b, k) {
                var key = b[0];
                var label = M.f[key] ? M.f[key].n : key;
                var sub = M.f[key] ? [M.f[key].ns] : [];
                var q = makeBox(10, yLeft, 218, "part", label, sub, "");
                out.push(q.s);
                var yy = yLeft + q.h / 2;
                var targetY = Math.min(yy, 10 + mid.h - 14);
                arrows.push([228, yy, 325, targetY, "satisfy", k === 0]);
                yLeft += q.h + 14;
            });

            // Right column: <<verify>> test cases
            var yRight = 10;
            r.v.forEach(function (v, k) {
                var vLines = [v[1] + " (" + v[2] + ")"];
                v[3].forEach(function (art) {
                    wrap(art, 32).forEach(function (wln) { vLines.push(wln); });
                });
                if (v[4] > 3) {
                    vLines.push("+ " + (v[4] - 3) + " more artifacts");
                }
                var q = makeBox(812, yRight, 218, "verification", v[0], vLines, "");
                out.push(q.s);
                var yy = yRight + 26;
                var targetY = Math.min(yy, 10 + mid.h - 14);
                arrows.push([812, yy, 715, targetY, "verify", k === 0]);
                yRight += q.h + 14;
            });

            // Bottom row: <<derive>> from Stakeholder Needs / Parent Requirements
            var yBottom = 10 + mid.h + 12;
            if (r.o && r.o.length) {
                var Y = Math.max(10 + mid.h + 56, yLeft + 14, yRight + 14);
                var nOrig = r.o.length;
                var cw = nOrig === 1 ? 390 : 340;
                var gap = 28;
                var totalW = nOrig * cw + (nOrig - 1) * gap;
                var x0 = Math.round((W - totalW) / 2);

                r.o.forEach(function (o, k) {
                    var cx = x0 + k * (cw + gap);
                    var oLines = wrap(o[1], nOrig === 1 ? 54 : 46);
                    var q = makeBox(cx, Y, cw, o[2], o[0], oLines, "");
                    out.push(q.s);
                    arrows.push(["stem", cx + cw / 2, Y, cx + cw / 2, Y - 22]);
                    yBottom = Math.max(yBottom, Y + q.h);
                });

                var cLeft = x0 + cw / 2;
                var cRight = x0 + (nOrig - 1) * (cw + gap) + cw / 2;
                arrows.push(["bus", Math.min(cLeft, 520), Math.max(cRight, 520), Y - 22, 10 + mid.h]);
            }

            var Hh = Math.max(yLeft, yRight, yBottom) + 14;
            var arrowSvg = arrows.map(function (a) {
                if (a[0] === "bus") {
                    return '<path class="ra" d="M' + a[1] + " " + a[3] + "H" + a[2] + '"/>' +
                        '<path class="ra" d="M520 ' + a[3] + "V" + (a[4] + 2) + '" marker-end="url(#rh)"/>' +
                        '<text class="rl" x="528" y="' + (a[3] - 7) + '">&lt;&lt;derive&gt;&gt;</text>';
                }
                if (a[0] === "stem") {
                    return '<path class="ra" d="M' + a[1] + " " + a[2] + "V" + a[4] + '"/>';
                }
                var mx = (a[0] + a[2]) / 2;
                var path = '<path class="ra" d="M' + a[0] + " " + a[1] + "C" + mx + " " + a[1] + " " + mx + " " + a[3] + " " + a[2] + " " + a[3] + '" marker-end="url(#rh)"/>';
                var lbl = a[5]
                    ? '<text class="rl" x="' + mx + '" y="' + (Math.min(a[1], a[3]) - 7) + '" text-anchor="middle">&lt;&lt;' + a[4] + "&gt;&gt;</text>"
                    : "";
                return path + lbl;
            }).join("");

            rqEl.innerHTML =
                '<svg viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Requirement ' + esc(r.id) + ', what satisfies it and what verifies it">' +
                    '<defs><marker id="rh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">' +
                    '<path d="M1 1L9 5L1 9" fill="none" stroke="currentColor" stroke-width="1.6"/></marker></defs>' +
                    arrowSvg + out.join("") +
                "</svg>";
        }

        rqBtnsWrap.innerHTML = M.req.map(function (r) {
            return '<button type="button">' + esc(r.t) + "</button>";
        }).join("");

        Array.prototype.slice.call(rqBtnsWrap.querySelectorAll("button")).forEach(function (btn, i) {
            btn.addEventListener("click", function () { showReq(i); });
        });

        showReq(0);
    }

    // ---- 3. Interactive Parts & Connections Network (#net) ----
    var netEl = document.getElementById("net");
    var netText = document.getElementById("nett");

    if (netEl && netText) {
        var columns = [
            { title: "Data & Force Laws", ids: [0, 1, 2, 3], color: "#4f8f6a" },
            { title: "Physics & Screening", ids: [4, 5, 6], color: "#c9772b" },
            { title: "Search & Atlas", ids: [7], color: "#2d5f3c" },
            { title: "Visual Output", ids: [8], color: "#8a6fb0" }
        ];

        var BW = 176;
        var BH = 46;
        var GX = 64;
        var pos = {};
        var frames = [];
        var curX = 12;
        var maxH = 0;

        columns.forEach(function (col) {
            var count = col.ids.length;
            var h = count * (BH + 14) + 38;
            var y0 = Math.max(12, Math.round((310 - h) / 2));
            frames.push({ x: curX, y: y0, w: BW + 24, h: h, title: col.title, color: col.color });
            col.ids.forEach(function (pid, k) {
                pos[pid] = [curX + 12, y0 + 32 + k * (BH + 14)];
            });
            maxH = Math.max(maxH, y0 + h + 16);
            curX += BW + 24 + GX;
        });

        var netW = curX - GX + 12;

        function edgePath(a, b, offsetIdx) {
            var p = pos[a];
            var q = pos[b];
            var dyOff = (offsetIdx % 3 - 1) * 5;
            var y1 = p[1] + BH / 2 + dyOff;
            var y2 = q[1] + BH / 2 + dyOff;
            if (p[0] === q[0]) {
                var bulge = 38 + Math.abs(y2 - y1) * 0.22;
                return "M" + (p[0] + BW) + " " + y1 +
                    "C" + (p[0] + BW + bulge) + " " + y1 + " " +
                    (p[0] + BW + bulge) + " " + y2 + " " +
                    (q[0] + BW) + " " + y2;
            }
            var x1 = q[0] > p[0] ? p[0] + BW : p[0];
            var x2 = q[0] > p[0] ? q[0] : q[0] + BW;
            var dx = Math.max(36, Math.abs(x2 - x1) * 0.48);
            var s = x2 > x1 ? 1 : -1;
            return "M" + x1 + " " + y1 +
                "C" + (x1 + s * dx) + " " + y1 + " " +
                (x2 - s * dx) + " " + y2 + " " +
                x2 + " " + y2;
        }

        var framesSvg = frames.map(function (fr) {
            return '<rect class="nf" x="' + fr.x + '" y="' + fr.y + '" width="' + fr.w + '" height="' + fr.h + '" rx="7" stroke="' + fr.color + '"/>' +
                '<text class="nft" x="' + (fr.x + 12) + '" y="' + (fr.y + 20) + '">' + esc(fr.title) + "</text>";
        }).join("");

        var edgesSvg = M.edges.map(function (e, i) {
            return '<path class="ne" data-i="' + i + '" d="' + edgePath(e[0], e[1], i) + '"/>';
        }).join("");

        var partsSvg = M.parts.map(function (p, i) {
            var xy = pos[i];
            return '<g class="np" data-p="' + i + '" tabindex="0" role="button">' +
                '<rect x="' + xy[0] + '" y="' + xy[1] + '" width="' + BW + '" height="' + BH + '" rx="5" stroke="' + COLORS[i] + '"/>' +
                '<text x="' + (xy[0] + 11) + '" y="' + (xy[1] + 20) + '">' + esc(p[2]) + "</text>" +
                '<text class="np-sub" x="' + (xy[0] + 11) + '" y="' + (xy[1] + 36) + '">' + esc(p[3]) + " (" + p[4] + " files)</text>" +
            "</g>";
        }).join("");

        netEl.innerHTML =
            '<svg viewBox="0 0 ' + netW + " " + maxH + '" role="img" aria-label="The nine software modules and 27 written SysML v2 interface contracts between them">' +
                framesSvg + edgesSvg + partsSvg +
            "</svg>";

        function selectPart(pid) {
            var incoming = M.edges.filter(function (e) { return e[1] === pid; });
            var outgoing = M.edges.filter(function (e) { return e[0] === pid; });
            var connected = {};
            connected[pid] = true;
            incoming.forEach(function (e) { connected[e[0]] = true; });
            outgoing.forEach(function (e) { connected[e[1]] = true; });

            netEl.querySelectorAll(".np").forEach(function (g) {
                var id = parseInt(g.getAttribute("data-p"), 10);
                g.classList.toggle("sel", id === pid);
                g.classList.toggle("dim", !connected[id]);
            });

            netEl.querySelectorAll(".ne").forEach(function (path) {
                var e = M.edges[parseInt(path.getAttribute("data-i"), 10)];
                path.classList.toggle("in", e[1] === pid);
                path.classList.toggle("out", e[0] === pid);
            });

            function formatList(list, otherIdx) {
                if (!list.length) return "nothing";
                return list.map(function (e) {
                    var other = M.parts[e[otherIdx]];
                    return "<b>" + esc(other[2]) + "</b> (" + esc(words(e[2])) + ")";
                }).join(", ");
            }

            var curPart = M.parts[pid];
            netText.innerHTML =
                "<b>" + esc(curPart[2]) + "</b> (<code>" + esc(curPart[3]) + "</code>, " + curPart[4] + " MATLAB files).<br>" +
                '<i class="kin"></i>Needs: ' + formatList(incoming, 0) + ".<br>" +
                '<i class="kout"></i>Feeds: ' + formatList(outgoing, 1) + ".";
        }

        netEl.querySelectorAll(".np").forEach(function (g) {
            var pid = parseInt(g.getAttribute("data-p"), 10);
            g.addEventListener("click", function () { selectPart(pid); });
            g.addEventListener("keydown", function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectPart(pid);
                }
            });
        });

        // Default selection: dynamics ("Simulate the ride")
        selectPart(6);
    }

    // ---- 4. Interactive 9x9 N2 DSM Matrix (#dsm + #dsmt) ----
    var dsmEl = document.getElementById("dsm");
    var dsmTip = document.getElementById("dsmt");
    var dsmKey = document.getElementById("dsmk");

    if (dsmEl && dsmTip) {
        var n = M.parts.length;
        var cell = 34;
        var L = 136;
        var W = L + n * cell + 12;
        var sv = [];

        // Group edges by (src, dst) pair so multi-contract cells show all contracts on hover/click
        var pairMap = {};
        M.edges.forEach(function (e) {
            var key = e[0] + "_" + e[1];
            if (!pairMap[key]) pairMap[key] = [];
            pairMap[key].push(e);
        });

        // Grid lines + labels + diagonal blocks
        for (var i = 0; i < n; i++) {
            var p = M.parts[i];
            sv.push('<text x="' + (L - 10) + '" y="' + (L + i * cell + 21) + '" text-anchor="end">' + esc(p[2]) + "</text>");
            sv.push('<text transform="translate(' + (L + i * cell + 21) + " " + (L - 10) + ') rotate(-90)">' + esc(p[2]) + "</text>");
            sv.push('<rect x="' + (L + i * cell) + '" y="' + (L + i * cell) + '" width="' + (cell - 2) + '" height="' + (cell - 2) + '" rx="3" fill="' + COLORS[i] + '" opacity="0.28"/>');
            for (var j = 0; j < n; j++) {
                if (i !== j) {
                    sv.push('<rect x="' + (L + j * cell) + '" y="' + (L + i * cell) + '" width="' + (cell - 2) + '" height="' + (cell - 2) + '" rx="2" fill="none" stroke="var(--border-light)" stroke-width="1"/>');
                }
            }
        }

        var pairKeys = Object.keys(pairMap);
        pairKeys.forEach(function (key) {
            var list = pairMap[key];
            var src = list[0][0];
            var dst = list[0][1];
            sv.push(
                '<rect class="lk" data-pair="' + key + '" x="' + (L + dst * cell + 5) + '" y="' + (L + src * cell + 5) + '" ' +
                'width="' + (cell - 12) + '" height="' + (cell - 12) + '" rx="3" fill="' + COLORS[src] + '"/>'
            );
        });

        dsmEl.innerHTML = '<svg viewBox="0 0 ' + W + " " + W + '" role="img" aria-label="9x9 Design Structure Matrix showing written SysML v2 interface contracts">' + sv.join("") + "</svg>";

        if (dsmKey) {
            dsmKey.innerHTML = M.parts.map(function (p, idx) {
                return '<span><i style="background:' + COLORS[idx] + '"></i>' + esc(p[2]) + " (" + esc(p[3]) + ")</span>";
            }).join("");
        }

        function showPair(ev) {
            var k = ev.target && ev.target.getAttribute && ev.target.getAttribute("data-pair");
            if (!k || !pairMap[k]) return;
            var list = pairMap[k];
            var srcName = M.parts[list[0][0]][2];
            var dstName = M.parts[list[0][1]][2];
            var contracts = list.map(function (e) {
                return "<code>" + esc(e[2]) + "</code> (" + esc(e[6]) + ")";
            }).join("; ");
            dsmTip.innerHTML = "<b>" + esc(srcName) + "</b> gives <b>" + esc(dstName) + "</b>: " + contracts;
        }

        dsmEl.addEventListener("pointerover", showPair);
        dsmEl.addEventListener("click", showPair);
    }
})();
