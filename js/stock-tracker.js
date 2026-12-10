// ============================================
// STOCK TRANSFORMER INTERACTIVE TRACKER & DIAL
// Zero-dependency vanilla JS, theme-aware SVG
// Consumes schema v1 data/tracker_history.json
// ============================================

(function () {
    'use strict';

    var PROFILE_ORDER = ['conservative', 'balanced', 'growth', 'active_swing'];
    var SERIES_META = {
        conservative: { label: 'Conservative', color: '#4E80A8', cadence: 'Weekly', track: 'Core (H=60d)' },
        balanced: { label: 'Balanced', color: '#C9933B', cadence: 'Weekly', track: 'Core (H=60d)' },
        growth: { label: 'Growth', color: '#B86A58', cadence: 'Weekly', track: 'Core (H=60d)' },
        active_swing: { label: 'Active Swing', color: '#2B7A4B', cadence: 'Daily', track: 'Fast (H=5d)' },
        SPY: { label: 'SPY (S&P 500)', color: '#7D7D75', dashed: true },
        Rebalanced_EW: { label: 'Rebalanced EW', color: '#9C8F7A', dotted: true }
    };

    var DIAL_SPECS = {
        conservative: {
            title: 'Conservative -- Capital Preservation Core',
            track: 'Core Track: Weekly rebalance, 60-day horizon (XBRL + Price)',
            summary: 'Targets 8% annualized volatility with tight 3% single-stock and 15% sector caps. Holds substantial cash during turbulent markets (up to an 80% vol-target floor).',
            targetVolLabel: '8.0% ann',
            targetVolPct: 33,
            maxPosLabel: '3.0%',
            maxPosPct: 37.5,
            maxSecLabel: '15.0%',
            maxSecPct: 43,
            cashFloorLabel: 'Up to 80%',
            cashFloorPct: 80,
            riskAversionLabel: '2.20 (High)',
            riskAversionPct: 88
        },
        balanced: {
            title: 'Balanced -- Core Risk-Controlled Allocation',
            track: 'Core Track: Weekly rebalance, 60-day horizon (XBRL + Price)',
            summary: 'Targets 14% annualized volatility with 5% stock and 25% sector caps. Uses Moreira-Muir SPY volatility scaling up to a 50% cash floor during market shocks.',
            targetVolLabel: '14.0% ann',
            targetVolPct: 58,
            maxPosLabel: '5.0%',
            maxPosPct: 62.5,
            maxSecLabel: '25.0%',
            maxSecPct: 71,
            cashFloorLabel: 'Up to 50%',
            cashFloorPct: 50,
            riskAversionLabel: '1.50 (Medium)',
            riskAversionPct: 60
        },
        growth: {
            title: 'Growth -- High-Conviction Equity Exposure',
            track: 'Core Track: Weekly rebalance, 60-day horizon (XBRL + Price)',
            summary: 'Removes the volatility ceiling and permits up to 8% per stock and 35% per sector. Stays nearly fully invested across regimes (20% max cash floor).',
            targetVolLabel: 'Uncapped',
            targetVolPct: 100,
            maxPosLabel: '8.0%',
            maxPosPct: 100,
            maxSecLabel: '35.0%',
            maxSecPct: 100,
            cashFloorLabel: 'Up to 20%',
            cashFloorPct: 20,
            riskAversionLabel: '0.60 (Low)',
            riskAversionPct: 24
        },
        active_swing: {
            title: 'Active Swing -- Civilian Fast-Swing Portfolio',
            track: 'Fast-Swing Track: Daily rebalance, 5-day horizon (OHLCV + FINRA + Filings)',
            summary: 'Matches daily open-auction execution to 5-day short-term reversal, volatility, and FINRA Reg SHO short-volume signals. Targets 16% vol with 5% stock / 25% sector caps and 10 bps cost optimization.',
            targetVolLabel: '16.0% ann',
            targetVolPct: 67,
            maxPosLabel: '5.0%',
            maxPosPct: 62.5,
            maxSecLabel: '25.0%',
            maxSecPct: 71,
            cashFloorLabel: 'Up to 60%',
            cashFloorPct: 60,
            riskAversionLabel: '1.20 (Tactical)',
            riskAversionPct: 48
        }
    };

    var state = {
        data: null,
        selectedProfile: 'active_swing',
        range: 'ALL',
        metric: 'return',
        showAllHoldings: false,
        hiddenSeries: {}
    };

    function fmtPct(v, showPlus) {
        if (!isFinite(v)) return '--';
        var pct = v * 100;
        var sign = (showPlus && pct > 0) ? '+' : '';
        return sign + pct.toFixed(1) + '%';
    }

    function fmtPct2(v, showPlus) {
        if (!isFinite(v)) return '--';
        var pct = v * 100;
        var sign = (showPlus && pct > 0) ? '+' : '';
        return sign + pct.toFixed(2) + '%';
    }

    function fmtMoney(v) {
        if (!isFinite(v)) return '--';
        return '$' + Math.round(v).toLocaleString('en-US');
    }

    function parseIsoDate(str) {
        var parts = String(str).split('-');
        return new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    }

    function shiftMonths(dateObj, monthsDelta) {
        var d = new Date(dateObj.getTime());
        d.setUTCMonth(d.getUTCMonth() + monthsDelta);
        return d;
    }

    function computeWindowStartIndex(dates, rangeKey) {
        if (!dates.length || rangeKey === 'ALL') return 0;
        var lastDt = parseIsoDate(dates[dates.length - 1]);
        var cutoff;
        if (rangeKey === '1M') {
            cutoff = shiftMonths(lastDt, -1);
        } else if (rangeKey === '1Q') {
            cutoff = shiftMonths(lastDt, -3);
        } else if (rangeKey === 'YTD') {
            cutoff = new Date(Date.UTC(lastDt.getUTCFullYear(), 0, 1));
        } else if (rangeKey === '1Y') {
            cutoff = shiftMonths(lastDt, -12);
        } else {
            return 0;
        }
        var cutoffMs = cutoff.getTime();
        for (var i = 0; i < dates.length; i++) {
            if (parseIsoDate(dates[i]).getTime() >= cutoffMs) {
                return Math.max(0, i > 0 ? i - 1 : 0);
            }
        }
        return 0;
    }

    function isRangeAvailable(dates, rangeKey) {
        if (rangeKey === 'ALL') return true;
        if (dates.length < 2) return false;
        var firstMs = parseIsoDate(dates[0]).getTime();
        var lastDt = parseIsoDate(dates[dates.length - 1]);
        var spanDays = (lastDt.getTime() - firstMs) / (1000 * 60 * 60 * 24);
        if (rangeKey === '1M') return spanDays >= 20;
        if (rangeKey === '1Q') return spanDays >= 65;
        if (rangeKey === '1Y') return spanDays >= 260;
        if (rangeKey === 'YTD') {
            var ytdStart = Date.UTC(lastDt.getUTCFullYear(), 0, 1);
            return firstMs <= ytdStart || dates.length >= 10;
        }
        return true;
    }

    function buildSeriesValues(rawDates, startIdx) {
        var data = state.data;
        var slicedDates = rawDates.slice(startIdx);
        var series = {};

        var allKeys = PROFILE_ORDER.concat(['SPY', 'Rebalanced_EW']);
        allKeys.forEach(function (key) {
            var pts = null;
            var isBench = (key === 'SPY' || key === 'Rebalanced_EW');
            if (isBench) {
                pts = data.benchmarks && data.benchmarks[key];
            } else {
                pts = data.profiles && data.profiles[key] && data.profiles[key].equity_curve;
            }
            if (!pts || !pts.length) return;

            var byDate = {};
            for (var i = 0; i < pts.length; i++) {
                var p = pts[i];
                var baseVal = isBench ? Number(p.value) : (1.0 + Number(p.cum_return));
                byDate[p.date] = baseVal;
            }

            var firstVal = null;
            for (var j = 0; j < slicedDates.length; j++) {
                var v0 = byDate[slicedDates[j]];
                if (isFinite(v0) && v0 > 0) {
                    firstVal = v0;
                    break;
                }
            }
            if (!firstVal) return;

            var rets = [];
            var dds = [];
            var peak = 1.0;
            for (var k = 0; k < slicedDates.length; k++) {
                var v = byDate[slicedDates[k]];
                if (!isFinite(v) || v <= 0) {
                    v = k > 0 ? (1.0 + rets[k - 1]) * firstVal : firstVal;
                }
                var norm = v / firstVal;
                if (norm > peak) peak = norm;
                rets.push(norm - 1.0);
                dds.push(norm / peak - 1.0);
            }
            series[key] = {
                returns: rets,
                drawdowns: dds,
                lastReturn: rets[rets.length - 1],
                maxDrawdown: Math.min.apply(null, dds)
            };
        });

        return { dates: slicedDates, series: series };
    }

    function getAllDates() {
        var data = state.data;
        for (var i = 0; i < PROFILE_ORDER.length; i++) {
            var prof = data.profiles[PROFILE_ORDER[i]];
            if (prof && prof.equity_curve && prof.equity_curve.length) {
                return prof.equity_curve.map(function (pt) { return pt.date; });
            }
        }
        return [];
    }

    function renderStatusBanner() {
        var badgeEl = document.getElementById('tracker-mode-pill');
        var subEl = document.getElementById('tracker-subtitle');
        if (!badgeEl || !subEl || !state.data) return;

        var mode = state.data.feed_mode || 'live';
        var inc = state.data.inception_date || '--';
        var lat = state.data.latest_date || '--';
        var costBps = state.data.transaction_cost_bps || 10;

        if (mode === 'oos_preview') {
            badgeEl.className = 'status-pill status-pill--warn';
            badgeEl.innerHTML = '<span class="status-dot"></span>OOS PREVIEW FEED (' + inc + ' to ' + lat + ')';
            subEl.textContent = 'Local preview populated with audited Phase 8 out-of-sample trajectories (' + costBps + ' bps one-way trade cost). Switches automatically to live forward tracking once post-2026-12-03 fills are written.';
        } else {
            badgeEl.className = 'status-pill';
            badgeEl.innerHTML = '<span class="status-dot"></span>LIVE PAPER-TRACKER (' + inc + ' to ' + lat + ')';
            subEl.textContent = '100% paper-traded post-cutoff forward evaluation across 492 equities with ' + costBps + ' bps one-way transaction costs deducted on every trade.';
        }
    }

    function renderRangeButtons(allDates) {
        var btns = document.querySelectorAll('[data-range]');
        btns.forEach(function (btn) {
            var r = btn.getAttribute('data-range');
            var avail = isRangeAvailable(allDates, r);
            btn.disabled = !avail;
            btn.classList.toggle('is-active', r === state.range);
            if (!avail) {
                btn.title = 'Window ' + r + ' activates once live history spans this period.';
            } else {
                btn.title = 'Rebase curves to 0.0% over ' + r;
            }
        });

        var metricBtns = document.querySelectorAll('[data-metric]');
        metricBtns.forEach(function (btn) {
            btn.classList.toggle('is-active', btn.getAttribute('data-metric') === state.metric);
        });
    }

    function renderProfileCards(windowData) {
        var grid = document.getElementById('profile-cards-grid');
        if (!grid) return;
        grid.innerHTML = '';

        PROFILE_ORDER.forEach(function (key) {
            var p = state.data.profiles[key];
            if (!p) return;
            var meta = SERIES_META[key];
            var s = windowData.series[key];
            var retVal = s ? s.lastReturn : p.latest_metrics.cum_return;
            var cashPct = p.latest_metrics.cash_weight;
            var nPos = p.latest_metrics.n_positions;
            var cad = (p.policy_summary && p.policy_summary.rebalance_cadence) || meta.cadence;

            var card = document.createElement('button');
            card.type = 'button';
            card.className = 'profile-card' + (state.selectedProfile === key ? ' is-selected' : '');
            card.setAttribute('data-profile-select', key);

            var retClass = retVal > 0.0001 ? 'is-pos' : (retVal < -0.0001 ? 'is-neg' : '');
            card.innerHTML =
                '<div class="profile-card-top">' +
                    '<span class="profile-name"><span class="swatch" style="background:' + meta.color + '"></span>' + meta.label + '</span>' +
                    '<span class="profile-cadence">' + cad + '</span>' +
                '</div>' +
                '<div class="profile-ret ' + retClass + '">' + fmtPct(retVal, true) + '</div>' +
                '<div class="profile-meta">' + nPos + ' stocks &middot; ' + fmtPct(cashPct, false) + ' cash</div>';

            card.addEventListener('click', function () {
                state.selectedProfile = key;
                state.showAllHoldings = false;
                if (state.hiddenSeries[key]) {
                    delete state.hiddenSeries[key];
                }
                renderAll();
            });
            grid.appendChild(card);
        });
    }

    function renderLegend(windowData) {
        var wrap = document.getElementById('chart-legend');
        var rangeLbl = document.getElementById('chart-date-range');
        if (rangeLbl && windowData.dates.length) {
            rangeLbl.textContent = windowData.dates[0] + ' -> ' + windowData.dates[windowData.dates.length - 1] + ' (' + windowData.dates.length + ' pts)';
        }
        if (!wrap) return;
        wrap.innerHTML = '';

        var keys = PROFILE_ORDER.concat(['SPY', 'Rebalanced_EW']);
        keys.forEach(function (key) {
            if (!windowData.series[key]) return;
            var meta = SERIES_META[key];
            var isHidden = !!state.hiddenSeries[key];
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'legend-toggle' + (isHidden ? ' is-hidden' : '');

            var lineClass = 'legend-line';
            var styleAttr = 'background:' + meta.color;
            if (meta.dashed) {
                lineClass += ' legend-line--dashed';
                styleAttr = 'border-color:' + meta.color;
            } else if (meta.dotted) {
                lineClass += ' legend-line--dotted';
                styleAttr = 'border-color:' + meta.color;
            }
            btn.innerHTML = '<span class="' + lineClass + '" style="' + styleAttr + '"></span>' + meta.label;
            btn.addEventListener('click', function () {
                if (state.hiddenSeries[key]) {
                    delete state.hiddenSeries[key];
                } else {
                    state.hiddenSeries[key] = true;
                }
                renderChart(windowData);
                renderLegend(windowData);
            });
            wrap.appendChild(btn);
        });
    }

    function renderChart(windowData) {
        var container = document.getElementById('tracker-chart-svg-wrap');
        var tooltip = document.getElementById('tracker-tooltip');
        if (!container) return;

        var dates = windowData.dates;
        var n = dates.length;
        if (!n) {
            container.innerHTML = '<p class="tracker-subtitle" style="padding:2rem;text-align:center;">No history points available yet.</p>';
            return;
        }

        var visibleKeys = PROFILE_ORDER.concat(['SPY', 'Rebalanced_EW']).filter(function (k) {
            return windowData.series[k] && !state.hiddenSeries[k];
        });

        var isDD = (state.metric === 'drawdown');
        var yMin = 0;
        var yMax = 0;
        visibleKeys.forEach(function (k) {
            var arr = isDD ? windowData.series[k].drawdowns : windowData.series[k].returns;
            for (var i = 0; i < arr.length; i++) {
                if (arr[i] < yMin) yMin = arr[i];
                if (arr[i] > yMax) yMax = arr[i];
            }
        });

        if (isDD) {
            yMax = 0.005;
            yMin = Math.min(yMin * 1.12, -0.05);
        } else {
            var pad = Math.max((yMax - yMin) * 0.08, 0.02);
            yMax += pad;
            yMin -= pad;
        }

        var W = 920;
        var H = 330;
        var mL = 56;
        var mR = 16;
        var mT = 16;
        var mB = 30;
        var pW = W - mL - mR;
        var pH = H - mT - mB;

        function xPos(idx) {
            if (n <= 1) return mL + pW * 0.5;
            return mL + (idx / (n - 1)) * pW;
        }

        function yPos(val) {
            var frac = (val - yMin) / (yMax - yMin || 1);
            return mT + pH * (1.0 - frac);
        }

        // Downsample path points gently for smooth DOM rendering when n > 450
        var step = n > 450 ? Math.ceil(n / 450) : 1;
        var sampleIndices = [];
        for (var idx = 0; idx < n; idx += step) {
            sampleIndices.push(idx);
        }
        if (sampleIndices[sampleIndices.length - 1] !== n - 1) {
            sampleIndices.push(n - 1);
        }

        var parts = [];
        parts.push('<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Portfolio equity chart">');

        // Horizontal gridlines (5 ticks)
        var nTicks = 5;
        for (var t = 0; t <= nTicks; t++) {
            var tv = yMin + (t / nTicks) * (yMax - yMin);
            var ty = yPos(tv);
            parts.push('<line x1="' + mL + '" y1="' + ty.toFixed(1) + '" x2="' + (W - mR) + '" y2="' + ty.toFixed(1) + '" stroke="var(--border-light)" stroke-width="1"/>');
            parts.push('<text x="' + (mL - 8) + '" y="' + (ty + 3.5).toFixed(1) + '" text-anchor="end" fill="var(--text-tertiary)" font-family="var(--font-mono)" font-size="10">' + fmtPct(tv, !isDD) + '</text>');
        }

        // Zero baseline
        if (yMin < 0 && yMax > 0) {
            var y0 = yPos(0);
            parts.push('<line x1="' + mL + '" y1="' + y0.toFixed(1) + '" x2="' + (W - mR) + '" y2="' + y0.toFixed(1) + '" stroke="var(--border)" stroke-width="1.2"/>');
        }

        // X-axis date ticks (up to 6 evenly spaced)
        var xTicks = Math.min(6, n);
        for (var xt = 0; xt < xTicks; xt++) {
            var xi = xTicks === 1 ? 0 : Math.round((xt / (xTicks - 1)) * (n - 1));
            var xx = xPos(xi);
            var lbl = dates[xi].slice(0, n > 300 ? 7 : 10);
            var anchor = xt === 0 ? 'start' : (xt === xTicks - 1 ? 'end' : 'middle');
            parts.push('<text x="' + xx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '" fill="var(--text-tertiary)" font-family="var(--font-mono)" font-size="10">' + lbl + '</text>');
        }

        // Draw series (benchmarks first, then non-selected profiles, then selected profile on top)
        var drawOrder = ['Rebalanced_EW', 'SPY'].concat(
            PROFILE_ORDER.filter(function (k) { return k !== state.selectedProfile; }),
            [state.selectedProfile]
        );

        drawOrder.forEach(function (k) {
            if (visibleKeys.indexOf(k) === -1) return;
            var meta = SERIES_META[k];
            var arr = isDD ? windowData.series[k].drawdowns : windowData.series[k].returns;
            var isSelected = (k === state.selectedProfile);
            var isBench = (k === 'SPY' || k === 'Rebalanced_EW');

            var dParts = [];
            for (var sIdx = 0; sIdx < sampleIndices.length; sIdx++) {
                var i = sampleIndices[sIdx];
                dParts.push((sIdx === 0 ? 'M' : 'L') + xPos(i).toFixed(1) + ',' + yPos(arr[i]).toFixed(1));
            }
            var sw = isSelected ? '2.8' : (isBench ? '1.6' : '1.7');
            var op = isSelected ? '1' : (isBench ? '0.8' : '0.52');
            var dash = meta.dashed ? ' stroke-dasharray="5 4"' : (meta.dotted ? ' stroke-dasharray="2 3"' : '');
            parts.push('<path d="' + dParts.join(' ') + '" fill="none" stroke="' + meta.color + '" stroke-width="' + sw + '" stroke-opacity="' + op + '"' + dash + '/>');

            // End dot on selected series (or all series on Day 1 inception)
            if (isSelected || n === 1) {
                var rDot = isSelected ? '4.5' : '3.2';
                parts.push('<circle cx="' + xPos(n - 1).toFixed(1) + '" cy="' + yPos(arr[n - 1]).toFixed(1) + '" r="' + rDot + '" fill="' + meta.color + '"/>');
            }
        });

        if (n === 1) {
            parts.push('<text x="' + (mL + pW * 0.5).toFixed(1) + '" y="' + (mT + 26).toFixed(1) + '" text-anchor="middle" fill="var(--text-secondary)" font-family="var(--font-display)" font-size="12">Inception Day (' + dates[0] + ') -- Live return curves plot automatically starting Day 2.</text>');
        }

        // Crosshair group + invisible hit rect
        parts.push('<line id="chart-crosshair" x1="0" y1="' + mT + '" x2="0" y2="' + (H - mB) + '" stroke="var(--text-tertiary)" stroke-width="1" stroke-dasharray="3 3" style="display:none;"/>');
        parts.push('<g id="chart-hover-dots"></g>');
        parts.push('<rect id="chart-hit-area" x="' + mL + '" y="' + mT + '" width="' + pW + '" height="' + pH + '" fill="transparent" style="cursor:crosshair;"/>');
        parts.push('</svg>');

        container.innerHTML = parts.join('');

        var hit = document.getElementById('chart-hit-area');
        var crosshair = document.getElementById('chart-crosshair');
        var dotsGroup = document.getElementById('chart-hover-dots');
        var svgEl = container.querySelector('svg');

        if (!hit || !svgEl || !tooltip) return;

        function onMove(evt) {
            var rect = svgEl.getBoundingClientRect();
            var relX = ((evt.clientX - rect.left) / rect.width) * W;
            var frac = (relX - mL) / pW;
            var clamped = Math.max(0, Math.min(1, frac));
            var dataIdx = n <= 1 ? 0 : Math.round(clamped * (n - 1));
            var cx = xPos(dataIdx);

            crosshair.setAttribute('x1', cx.toFixed(1));
            crosshair.setAttribute('x2', cx.toFixed(1));
            crosshair.style.display = 'block';

            var rows = [];
            var dotHtml = [];
            visibleKeys.forEach(function (k) {
                var meta = SERIES_META[k];
                var arr = isDD ? windowData.series[k].drawdowns : windowData.series[k].returns;
                var val = arr[dataIdx];
                var cy = yPos(val);
                dotHtml.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (k === state.selectedProfile ? '4' : '2.8') + '" fill="' + meta.color + '"/>');
                rows.push({
                    key: k,
                    label: meta.label,
                    color: meta.color,
                    val: val
                });
            });
            dotsGroup.innerHTML = dotHtml.join('');

            rows.sort(function (a, b) { return b.val - a.val; });
            var html = '<div class="chart-tooltip-date">' + dates[dataIdx] + '</div>';
            rows.forEach(function (r) {
                var bold = r.key === state.selectedProfile ? 'font-weight:600;color:var(--text-primary);' : '';
                html += '<div class="chart-tooltip-row" style="' + bold + '">' +
                    '<span class="chart-tooltip-label"><span class="swatch" style="background:' + r.color + '"></span>' + r.label + '</span>' +
                    '<span>' + fmtPct2(r.val, !isDD) + '</span>' +
                '</div>';
            });
            tooltip.innerHTML = html;
            tooltip.style.display = 'block';

            var pxX = ((cx / W) * rect.width);
            var tipW = tooltip.offsetWidth || 210;
            var leftPx = pxX + 16;
            if (leftPx + tipW > rect.width - 6) {
                leftPx = Math.max(6, pxX - tipW - 16);
            }
            tooltip.style.left = leftPx.toFixed(0) + 'px';
            tooltip.style.top = '18px';
        }

        function onLeave() {
            crosshair.style.display = 'none';
            dotsGroup.innerHTML = '';
            tooltip.style.display = 'none';
        }

        hit.addEventListener('mousemove', onMove);
        hit.addEventListener('mouseleave', onLeave);
    }

    function renderInspector(windowData) {
        var prof = state.data.profiles[state.selectedProfile];
        if (!prof) return;
        var meta = SERIES_META[state.selectedProfile];

        var holdTitle = document.getElementById('inspector-holdings-title');
        var holdToggle = document.getElementById('holdings-toggle-btn');
        var holdList = document.getElementById('inspector-holdings-list');
        var secTitle = document.getElementById('inspector-sector-title');
        var secList = document.getElementById('inspector-sector-list');
        var provStrip = document.getElementById('inspector-provenance');

        var allH = (prof.all_holdings && prof.all_holdings.length) ? prof.all_holdings : (prof.top_holdings || []);
        var canExpand = allH.length > 10;
        var shown = state.showAllHoldings ? allH : allH.slice(0, 10);

        if (holdTitle) {
            holdTitle.textContent = meta.label + ' Holdings (' + prof.latest_metrics.n_positions + ' stocks + Cash)';
        }
        if (holdToggle) {
            if (canExpand) {
                holdToggle.style.display = 'inline-block';
                holdToggle.textContent = state.showAllHoldings ? 'Show Top 10' : ('View All ' + allH.length);
            } else {
                holdToggle.style.display = 'none';
            }
        }

        if (holdList) {
            var maxW = 0.01;
            shown.forEach(function (h) { if (h.weight > maxW) maxW = h.weight; });
            var cashW = prof.latest_metrics.cash_weight || 0;
            var rowsHtml = '';

            // Cash row at top for clarity
            if (cashW > 0.0005) {
                rowsHtml +=
                    '<div class="holding-row">' +
                        '<span class="holding-ticker">CASH</span>' +
                        '<div class="holding-bar-wrap">' +
                            '<span class="holding-sector">T-Bill Reserve (^IRX yield)</span>' +
                            '<div class="bar-track"><div class="bar-fill" style="width:' + Math.min(100, cashW * 100).toFixed(1) + '%;background:var(--text-tertiary);"></div></div>' +
                        '</div>' +
                        '<span class="holding-wt">' + fmtPct(cashW, false) + '</span>' +
                    '</div>';
            }

            shown.forEach(function (h) {
                var barPct = Math.max(2, (h.weight / maxW) * 100);
                rowsHtml +=
                    '<div class="holding-row">' +
                        '<span class="holding-ticker">' + h.ticker + '</span>' +
                        '<div class="holding-bar-wrap">' +
                            '<span class="holding-sector">' + h.gics_sector + '</span>' +
                            '<div class="bar-track"><div class="bar-fill" style="width:' + barPct.toFixed(1) + '%;background:' + meta.color + ';"></div></div>' +
                        '</div>' +
                        '<span class="holding-wt">' + fmtPct(h.weight, false) + '</span>' +
                    '</div>';
            });
            holdList.innerHTML = rowsHtml;
        }

        if (secTitle) {
            secTitle.textContent = 'Sector Allocation (' + state.data.latest_date + ')';
        }
        if (secList) {
            var sw = prof.sector_weights || {};
            var entries = Object.keys(sw)
                .map(function (k) { return { name: k, weight: Number(sw[k]) }; })
                .filter(function (e) { return e.weight > 0.001; })
                .sort(function (a, b) { return b.weight - a.weight; });
            var maxSec = entries.length ? entries[0].weight : 1.0;

            secList.innerHTML = entries.map(function (e) {
                var pct = Math.max(2, (e.weight / Math.max(maxSec, 0.01)) * 100);
                var fillCol = e.name === 'Cash' ? 'var(--text-tertiary)' : meta.color;
                return '<div class="sector-row">' +
                    '<span class="sector-name" title="' + e.name + '">' + e.name + '</span>' +
                    '<div class="bar-track"><div class="bar-fill" style="width:' + pct.toFixed(1) + '%;background:' + fillCol + ';"></div></div>' +
                    '<span class="sector-wt">' + fmtPct(e.weight, false) + '</span>' +
                '</div>';
            }).join('');
        }

        if (provStrip) {
            var lm = prof.latest_metrics;
            var sWin = windowData.series[state.selectedProfile];
            var winDD = sWin ? sWin.maxDrawdown : lm.max_drawdown;
            var sha = (state.data.model_provenance && state.data.model_provenance.data_manifest_sha256) || '--';
            var costBps = state.data.transaction_cost_bps || 10;

            provStrip.innerHTML =
                '<div class="prov-item"><span class="prov-label">Paper NAV ($100k start)</span><span class="prov-val">' + fmtMoney(lm.nav) + '</span></div>' +
                '<div class="prov-item"><span class="prov-label">Window Max DD</span><span class="prov-val">' + fmtPct(winDD, false) + '</span></div>' +
                '<div class="prov-item"><span class="prov-label">Realized Ann Vol</span><span class="prov-val">' + fmtPct(lm.realized_vol_ann, false) + '</span></div>' +
                '<div class="prov-item"><span class="prov-label">Trade Friction</span><span class="prov-val">' + costBps + ' bps one-way</span></div>' +
                '<div class="prov-item"><span class="prov-label">Track / Cadence</span><span class="prov-val">' + meta.track + '</span></div>' +
                '<div class="prov-item"><span class="prov-label">5-Manifest SHA-256</span><span class="prov-val">' + String(sha).slice(0, 10) + '...</span></div>';
        }
    }

    function renderAll() {
        if (!state.data) return;
        var allDates = getAllDates();
        if (!isRangeAvailable(allDates, state.range)) {
            state.range = 'ALL';
        }
        var startIdx = computeWindowStartIndex(allDates, state.range);
        var windowData = buildSeriesValues(allDates, startIdx);

        renderStatusBanner();
        renderRangeButtons(allDates);
        renderProfileCards(windowData);
        renderLegend(windowData);
        renderChart(windowData);
        renderInspector(windowData);
    }

    function initRiskDial() {
        var root = document.getElementById('risk-dial');
        if (!root) return;

        function renderDial(key) {
            var spec = DIAL_SPECS[key];
            if (!spec) return;
            var meta = SERIES_META[key];
            root.querySelectorAll('.dial-tab').forEach(function (t) {
                t.classList.toggle('is-active', t.getAttribute('data-dial') === key);
            });
            var barsEl = document.getElementById('dial-bars');
            var descEl = document.getElementById('dial-desc');
            if (barsEl) {
                var metrics = [
                    { label: 'Target Volatility', val: spec.targetVolLabel, pct: spec.targetVolPct },
                    { label: 'Max Single Stock', val: spec.maxPosLabel, pct: spec.maxPosPct },
                    { label: 'Max Sector Cap', val: spec.maxSecLabel, pct: spec.maxSecPct },
                    { label: 'Max Cash Floor', val: spec.cashFloorLabel, pct: spec.cashFloorPct },
                    { label: 'Risk Aversion', val: spec.riskAversionLabel, pct: spec.riskAversionPct }
                ];
                barsEl.innerHTML = metrics.map(function (m) {
                    return '<div class="dial-metric-row">' +
                        '<span class="dial-metric-label">' + m.label + '</span>' +
                        '<div class="bar-track"><div class="bar-fill" style="width:' + m.pct + '%;background:' + meta.color + ';"></div></div>' +
                        '<span class="dial-metric-val">' + m.val + '</span>' +
                    '</div>';
                }).join('');
            }
            if (descEl) {
                descEl.innerHTML =
                    '<h4>' + spec.title + '</h4>' +
                    '<p style="font-family:var(--font-mono);font-size:0.78rem;color:var(--accent);margin-bottom:0.5rem;">' + spec.track + '</p>' +
                    '<p>' + spec.summary + '</p>';
            }
        }

        root.querySelectorAll('.dial-tab').forEach(function (tab) {
            tab.addEventListener('click', function () {
                renderDial(tab.getAttribute('data-dial'));
            });
        });
        renderDial('active_swing');
    }

    function wireControls() {
        document.querySelectorAll('[data-range]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (btn.disabled) return;
                state.range = btn.getAttribute('data-range');
                renderAll();
            });
        });
        document.querySelectorAll('[data-metric]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                state.metric = btn.getAttribute('data-metric');
                renderAll();
            });
        });
        var holdToggle = document.getElementById('holdings-toggle-btn');
        if (holdToggle) {
            holdToggle.addEventListener('click', function () {
                state.showAllHoldings = !state.showAllHoldings;
                renderAll();
            });
        }
    }

    function init() {
        initRiskDial();
        wireControls();

        var root = document.getElementById('stock-tracker-root');
        if (!root) return;
        var feedUrl = root.getAttribute('data-feed-url') || '../data/tracker_history.json';

        fetch(feedUrl)
            .then(function (resp) {
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                return resp.json();
            })
            .then(function (json) {
                state.data = json;
                if (!json.profiles[state.selectedProfile]) {
                    var keys = Object.keys(json.profiles || {});
                    if (keys.length) state.selectedProfile = keys[0];
                }
                renderAll();
            })
            .catch(function (err) {
                var wrap = document.getElementById('tracker-chart-svg-wrap');
                if (wrap) {
                    wrap.innerHTML = '<p class="tracker-subtitle" style="padding:2rem;text-align:center;">Unable to load tracker feed (' + String(err.message) + '). Serve this site over HTTP (e.g. python -m http.server) to preview locally.</p>';
                }
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
