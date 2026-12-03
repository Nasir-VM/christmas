"use strict";

const D = window.AIRBNB_DATA;

const CITIES = [ "Tokyo", "New York City" ], CN = {
    Tokyo: "東京",
    "New York City": "紐約"
}, COL = {
    Tokyo: "#2b7651",
    "New York City": "#74aa77"
}, ROOM = {
    "Entire home/apt": "整間住宅",
    "Private room": "獨立房間",
    "Shared room": "合住房間",
    "Hotel room": "旅館房間"
}, ROOMCOL = [ "#377c52", "#73aa7a", "#a9bb7b", "#d0dcb4" ], SEASONS = [ "春", "夏", "秋", "冬" ], TOPICS = [ "交通位置", "清潔", "噪音", "空間", "溫度設備", "溝通入住" ];

const state = {
    city: "Tokyo",
    year: 2025,
    view: "overview",
    metric: "review_activity_index",
    season: "冬",
    month: null,
    node: "listing_snapshot",
    flow: true,
    tour: -1
};

const titles = {
    overview: [ "CHRISTMAS & THE FOUR SEASONS", "聖誕與四季，旅客在意什麼？", "從一次聖誕旅行出發，看見兩座城市的住宿樣貌與評論節奏。" ],
    christmas: [ "PART 1 / THE CHRISTMAS CHAPTER", "聖誕月，一定比平常熱鬧嗎？", "先看兩城十二月的評論，再走進東京 2023 的聖誕報價個案。" ],
    seasons: [ "PART 2 / A YEAR IN MOTION", "如果，換個季節出發呢？", "用日均校正季節天數，看看評論活動與住宿關注如何隨四季變化。" ],
    market: [ "MARKET CONTEXT / THE STAY", "選城市，也是在選一種住宿方式", "年度代表價位、房型結構與評分，一起構成旅行前的選房背景。" ],
    relations: [ "DATA RELATIONSHIPS / UNDER THE SURFACE", "讓分散的資料，接成一個故事", "點選節點，探索 DuckDB 的真實表格、主鍵與外鍵關聯。" ],
    methods: [ "METHODS & SOURCES / THE EVIDENCE", "每一個結論，都有資料邊界", "從原始版本、清理與正規化，到 SQL 指標與商業視覺化。" ]
};

const $ = s => document.querySelector(s), $$ = s => [ ...document.querySelectorAll(s) ], esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[c])), num = (x, d = 0) => x == null ? "—" : Number(x).toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d
}), pct = (x, d = 1) => x == null ? "—" : num(x * 100, d) + "%", sign = (x, d = 1) => x == null ? "—" : (x > 0 ? "+" : "") + num(x, d) + "%", icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;

const money = r => `${r.currency === "JPY" ? "¥" : "$"}${num(r.median_price, Number.isInteger(r.median_price) ? 0 : 1)}`;

const annual = (city = state.city, year = state.year) => D.annual.find(r => r.city === city && r.record_year === year);

const months = (city = state.city, year = state.year) => D.monthly.filter(r => r.city === city && r.record_year === year).sort((a, b) => a.month_num - b.month_num);

const seasonOf = m => m === 12 || m < 3 ? "冬" : m < 6 ? "春" : m < 9 ? "夏" : "秋";

const pointTip = (title, lines) => esc(JSON.stringify({
    title: title,
    lines: lines
}));

function panel(title, desc, body, tools = "", extra = "") {
    return `<section class="panel ${extra}"><div class="panel-head"><div><h2>${title}</h2><p class="panel-desc">${desc}</p></div>${tools}</div><div class="panel-body">${body}</div></section>`;
}

function spark(values, color) {
    const vs = values.filter(v => v != null), max = Math.max(...vs, 1), min = Math.min(...vs, 0);
    const points = values.map((v, i) => v == null ? null : [ i * 200 / Math.max(1, values.length - 1), 31 - (v - min) / (max - min || 1) * 26 ]);
    let path = "", open = false;
    points.forEach(p => {
        if (!p) {
            open = false;
            return;
        }
        path += (open ? "L" : "M") + p.join(",");
        open = true;
    });
    return `<svg viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="${color}" stroke-width="1.7" vector-effect="non-scaling-stroke"/></svg>`;
}

function kpis() {
    const a = annual(), m = months(), total = m.reduce((n, r) => n + r.reviews, 0), rooms = D.structure.filter(r => r.city === state.city && r.record_year === state.year), entire = rooms.find(r => r.room_type === "Entire home/apt"), p = D.annual.filter(r => r.city === state.city).sort((a, b) => a.record_year - b.record_year);
    return `<div class="cards">\n<article class="kpi"><div class="kpi-label">${icon("chat")}保留評論發布量</div><div class="kpi-number" data-count="${total}">${num(total)}<span class="kpi-unit">則</span></div><div class="kpi-sub">${'<span class="pill">12 個月均有觀測</span>'}<span>${state.year} 年評論發布</span></div><div class="spark">${spark(m.map(r => r.reviews_per_day), COL[state.city])}</div></article>\n<article class="kpi"><div class="kpi-label">${icon("chart")}代表快照刊登中位價</div><div class="kpi-number">${money(a)}<span class="kpi-unit">${a.currency}</span></div><div class="kpi-sub"><span class="pill">${sign(a.change_vs_2023_pct)} vs 2023</span><span>快照 ${a.snapshot}</span></div><div class="spark">${spark(p.map(r => r.median_price), COL[state.city])}</div></article>\n<article class="kpi"><div class="kpi-label">${icon("home")}整間住宅供給占比</div><div class="kpi-number">${num(entire.share * 100, 1)}<span class="kpi-unit">%</span></div><div class="kpi-sub">代表快照 ${num(a.n)} 筆房源觀測</div><div class="spark">${spark(D.structure.filter(r => r.city === state.city && r.room_type === "Entire home/apt").sort((a, b) => a.record_year - b.record_year).map(r => r.share), COL[state.city])}</div></article>\n<article class="kpi"><div class="kpi-label">${icon("star")}房源累積評分中位數</div><div class="kpi-number">${num(a.median_rating, 2)}<span class="kpi-unit">/ 5</span></div><div class="kpi-sub">已評分 ${num(a.rated_n)} 間 · 非單則評論星數</div><div class="spark">${spark(p.map(r => r.median_rating), COL[state.city])}</div></article></div>`;
}

function lineChart(series, {height: height = 255, index: index = false, ticks: ticks = null, xlabels: xlabels = null, highlight: highlight = null} = {}) {
    const W = 760, H = height, L = 45, R = 15, T = 23, B = 35, w = W - L - R, h = H - T - B;
    const all = series.flatMap(s => s.points.map(p => p.value)).filter(v => v != null && Number.isFinite(v)), max = Math.max(...all, 1) * 1.16;
    const n = Math.max(...series.map(s => s.points.length)), x = i => L + i * w / Math.max(1, n - 1), y = v => T + h - v / max * h;
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${index ? "評論活動指數" : "活動趨勢"}折線圖">`;
    for (let i = 0; i < 5; i++) {
        const v = max * i / 4;
        svg += `<line x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}" stroke="#edf0f5"/><text x="${L - 11}" y="${y(v) + 4}" text-anchor="end" fill="#a0aabc" font-size="10">${num(v)}</text>`;
    }
    if (index && 100 <= max) svg += `<line x1="${L}" y1="${y(100)}" x2="${W - R}" y2="${y(100)}" stroke="#cadbc9" stroke-dasharray="3 5"/>`;
    if (highlight !== null) svg += `<rect x="${x(highlight) - w / (n - 1) / 2}" y="${T}" width="${w / (n - 1)}" height="${h}" fill="#edf5eb" opacity=".8"/>`;
    for (let i = 0; i < n; i++) svg += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" fill="#9ba6b8" font-size="11">${esc(xlabels ? xlabels[i] : i + 1)}</text>`;
    series.forEach((s, si) => {
        let path = "", open = false;
        s.points.forEach((p, i) => {
            if (p.value == null) {
                open = false;
                return;
            }
            path += (open ? "L" : "M") + x(i) + "," + y(p.value);
            open = true;
        });
        svg += `<path class="line-reveal" d="${path}" fill="none" stroke="${s.color}" stroke-width="${s.active === false ? 1.7 : 2.6}" opacity="${s.active === false ? .5 : 1}" stroke-linecap="round" stroke-linejoin="round"/>`;
        s.points.forEach((p, i) => {
            if (p.value == null) {
                svg += `<circle cx="${x(i)}" cy="${T + h - 2}" r="4" fill="white" stroke="#c0cad9" stroke-dasharray="2 2" data-tip="${pointTip(s.name + " · " + (xlabels ? xlabels[i] : i + 1) + (xlabels ? "" : "月"), [ "資料未收齊，留缺不當成零" ])}"/>`;
                return;
            }
            svg += `<circle cx="${x(i)}" cy="${y(p.value)}" r="${s.active === false ? 2 : 3}" fill="white" stroke="${s.color}" stroke-width="1.8"/><circle cx="${x(i)}" cy="${y(p.value)}" r="13" fill="transparent" tabindex="0" data-tip="${pointTip(s.name + " · " + (xlabels ? xlabels[i] : i + 1) + (xlabels ? "" : "月"), p.tip || [ num(p.value, 1) ])}" ${p.month ? 'data-month="' + p.month + '"' : ""}/>`;
        });
    });
    return svg + "</svg>";
}

function monthlyChart() {
    const series = CITIES.map(c => ({
        name: CN[c],
        color: COL[c],
        active: c === state.city,
        points: months(c).map(r => ({
            value: r[state.metric],
            month: r.month_num,
            tip: [ (state.metric === "review_activity_index" ? "活動指數 " : "日均評論 ") + num(r[state.metric], 1), num(r.reviews) + " 則評論 · " + r.days_in_month + " 天", "發布月份，不等於入住月份" ]
        }))
    }));
    return panel("評論活動，如何走過一年？", "兩城同年比較 · 點選月份查看細節", `<div class="chart">${lineChart(series, {
        index: state.metric === "review_activity_index",
        highlight: state.month === null ? null : state.month - 1
    })}</div><div class="chart-foot"><div class="legend">${CITIES.map(c => `<span><i class="dot" style="background:${COL[c]}"></i>${CN[c]}</span>`).join("")}</div><span>${state.metric === "review_activity_index" ? "同城同年完整月份加權日均＝100" : "評論發布數 ÷ 月份天數"}</span></div>`, `<div class="small-seg"><button data-metric="review_activity_index" class="${state.metric === "review_activity_index" ? "active" : ""}">指數</button><button data-metric="reviews_per_day" class="${state.metric === "reviews_per_day" ? "active" : ""}">日均</button></div>`);
}

function donutPanel() {
    const g = D.structure.filter(r => r.city === state.city && r.record_year === state.year), r = 61, circ = 2 * Math.PI * r;
    let off = 0;
    const arcs = Object.keys(ROOM).map((rt, i) => {
        const row = g.find(r => r.room_type === rt);
        if (!row) return "";
        const arc = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${ROOMCOL[i]}" stroke-width="19" stroke-dasharray="${Math.max(0, row.share * circ - 2)} ${circ}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)" data-tip="${pointTip(ROOM[rt], [ num(row.n) + " 間 · " + pct(row.share), "代表快照房源供給，非實際訂房" ])}"/>`;
        off += row.share * circ;
        return arc;
    }).join("");
    return panel("旅行之前，先選一種住宿", "年度代表快照的房型供給結構", `<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="房型供給圓環圖">${arcs}<text x="90" y="85" text-anchor="middle" fill="#354762" font-size="23" font-weight="600">${num(annual().n)}</text><text x="90" y="106" text-anchor="middle" fill="#97a3b4" font-size="10">房源觀測</text></svg></div><div class="donut-legend">${Object.keys(ROOM).map((rt, i) => {
        let a = g.find(x => x.room_type === rt);
        return `<div class="donut-row"><span><i style="background:${ROOMCOL[i]}"></i>${ROOM[rt]}</span><strong>${pct(a?.share)}</strong></div>`;
    }).join("")}</div></div><div class="tiny-compare">${CITIES.map(c => `<div class="tiny-city"><strong style="color:${COL[c]}">${CN[c]} ${money(annual(c))}</strong><span>快照 ${annual(c).snapshot}</span></div>`).join("")}</div>`);
}

function heatmap() {
    const W = 760, L = 78, T = 25, cellW = 51, cellH = 26;
    let svg = `<svg viewBox="0 0 ${W} 173" role="img" aria-label="三年月度評論活動指數熱圖">`;
    for (let i = 1; i <= 12; i++) svg += `<text x="${L + (i - 1) * cellW + 21}" y="15" text-anchor="middle" fill="#9aa6b8" font-size="10">${i}月</text>`;
    for (let y = 2023; y <= 2025; y++) {
        const row = y - 2023;
        svg += `<text x="57" y="${T + row * 37 + 17}" text-anchor="end" fill="#7b8aa0" font-size="11">${y}</text>`;
        months(state.city, y).forEach((r, i) => {
            const v = r.review_activity_index, alpha = v == null ? 0 : Math.max(.1, Math.min(1, (v - 30) / 120)), fill = v == null ? "#f4f6f8" : `rgba(49,132,80,${alpha})`;
            svg += `<rect x="${L + i * cellW}" y="${T + row * 37}" width="43" height="${cellH}" rx="3" fill="${fill}" stroke="${y === state.year ? "#929cce" : "transparent"}" stroke-width=".6" tabindex="0" data-yearmonth="${y},${i + 1}" data-tip="${pointTip(y + "年" + (i + 1) + "月", [ v == null ? "未收齊，不作完整月份比較" : "活動指數 " + num(v, 1), num(r.reviews) + " 則已觀測評論" ])}"/>`;
            if (v == null) svg += `<text x="${L + i * cellW + 21}" y="${T + row * 37 + 17}" text-anchor="middle" fill="#abb5c3" font-size="12">—</text>`;
        });
    }
    return panel("三年評論活動地圖", CN[state.city] + " · 點選色塊切換年份與月份", `<div class="chart" style="min-height:173px">${svg}</svg></div><div class="heat-legend">低 <i style="background:#eff6eb"></i><i style="background:#c6ddc2"></i><i style="background:#91b18b"></i><i style="background:#2b7651"></i> 高 <span style="margin-left:10px">三年月份皆有觀測</span></div>`);
}

function insightPanel() {
    const g = months(), usable = g.filter(r => r.reviews_per_day != null), r = state.month ? g.find(r => r.month_num === state.month) : usable.reduce((a, b) => a.reviews_per_day > b.reviews_per_day ? a : b), selected = state.month !== null;
    return panel(selected ? "你選擇的觀察月份" : "這一年，哪個月評論最活躍？", `${CN[state.city]} · ${state.year}`, `<div class="insight-top">${r.month_num} 月 <small>${selected ? "觀察月份" : "完整月份中日均最高"}</small></div><div class="key-row"><span>已觀測評論</span><strong>${num(r.reviews)} 則</strong></div><div class="key-row"><span>每日平均</span><strong>${r.reviews_per_day == null ? "未收齊" : num(r.reviews_per_day, 1) + " 則"}</strong></div><p class="insight-copy">${r.potentially_incomplete ? "這個月仍是部分觀測，不能與完整月份比較，也不應解讀為活動驟降。" : "這是評論「發布」的高低，可能受發布延遲、房源留存與樣本變化影響，不能直接稱為訂房旺季。"}</p><div class="note-box">${selected ? "點選其他月份，或「清除月份」回到年度高點。" : "把評論量與內容一起看，才更接近旅客在意的事。"}</div>${selected ? '<button class="btn" style="margin-top:12px" id="clearMonth">清除月份</button>' : ""}`);
}

function overview() {
    return kpis() + `<div class="grid">${monthlyChart()}${donutPanel()}</div><div class="grid">${heatmap()}${insightPanel()}</div>`;
}

function decChart() {
    const g = CITIES.map(c => D.december.find(r => r.city === c && r.record_year === state.year));
    if (g.some(r => r.dec_daily == null)) return `<div class="empty-state">${icon("info")}<strong>2025 十二月尚未收齊</strong><p>東京觀測至 12/29，紐約至 12/04。目前兩城均已回補至2025/12/31。</p><button class="btn" data-setyear="2024">查看完整的 2024 年</button></div>`;
    const W = 700, H = 255, L = 70, R = 25, T = 27, B = 40, w = W - L - R, h = H - T - B, x = v => L + (v + 25) / 40 * w;
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="十二月相對十一月日均評論變化">`;
    [ -20, -10, 0, 10 ].forEach(v => {
        svg += `<line x1="${x(v)}" y1="${T}" x2="${x(v)}" y2="${H - B}" stroke="${v === 0 ? "#c4ccda" : "#edf1f6"}" ${v === 0 ? "" : 'stroke-dasharray="3 5"'}/><text x="${x(v)}" y="${H - 13}" text-anchor="middle" fill="#9aa6b7" font-size="11">${v > 0 ? "+" : ""}${v}%</text>`;
    });
    g.forEach((r, i) => {
        const y = 50 + i * 92, v = r.dec_vs_nov_daily_pct;
        svg += `<text x="${L - 15}" y="${y + 24}" text-anchor="end" fill="#7f8ba0" font-size="12">${CN[r.city]}</text><rect x="${Math.min(x(0), x(v))}" y="${y}" width="${Math.abs(x(v) - x(0))}" height="38" rx="5" fill="${COL[r.city]}" opacity=".8" data-tip="${pointTip(CN[r.city], [ sign(v), "十一月日均 " + num(r.nov_daily, 1), "十二月日均 " + num(r.dec_daily, 1) ])}"/><text x="${v < 0 ? x(v) - 9 : x(v) + 9}" y="${y + 25}" text-anchor="${v < 0 ? "end" : "start"}" fill="${COL[r.city]}" font-size="17" font-weight="600">${sign(v)}</text>`;
    });
    return `<div class="chart">${svg}</svg></div>`;
}

function casePanel(christmas = true) {
    const g = D.cases.filter(r => christmas ? r.event === "聖誕觀察窗" : r.event !== "聖誕觀察窗");
    return panel(christmas ? "東京 2023：中位數零，不代表每間都不變" : "東京 2023：夏秋節慶的報價個案", "固定東京 2023-06-29 快照 · 與前兩週相同星期配對", g.map(r => `<div style="padding:18px 0 8px"><div class="key-row" style="border:0;padding:0 0 15px"><strong>${r.event}</strong><span style="font-size:11px;color:#97a2b4">n = ${num(r.n)}</span></div><div class="bar-track" style="height:34px">${[ [ "increase_share", "報價較高", "#73a06a" ], [ "unchanged_share", "變化不超過0.01百分點", "#e1ead8" ], [ "decrease_share", "報價較低", "#a8bc80" ] ].map(([key, name, color]) => `<span style="width:${r[key] * 100}%;background:${color};display:grid;place-items:center;font-size:11px;color:${key === "unchanged_share" ? "#8894aa" : "white"}" tabindex="0" data-tip="${pointTip(name, [ pct(r[key]), "活動 " + r.start + " 至 " + r.end, "對照 " + r.baseline_start + " 至 " + r.baseline_end ])}">${r[key] > .04 ? pct(r[key]) : ""}</span>`).join("")}</div><div class="chart-foot" style="border:0;margin-top:0"><span>${r.start} ${r.start !== r.end ? "— " + r.end : ""}</span><span>個別漲跌率中位數 ${num(r.median_change_pct, 0)}%</span></div></div>`).join("") + `<div class="legend" style="margin:15px 0"><span><i class="dot" style="background:#73a06a"></i>報價較高</span><span><i class="dot" style="background:#e1ead8"></i>基本持平</span><span><i class="dot" style="background:#a8bc80"></i>報價較低</span></div><div class="note-box">固定深入個案，不隨上方城市／年份切換。這是遠期刊登報價，不是即時成交或節慶因果效果。</div>`);
}

function topicBars(december = false) {
    let groups;
    if (december) {
        groups = [ "十二月", "其他月份" ].map(period => {
            const rows = D.topics.filter(r => r.city === state.city && [ 2023, 2024 ].includes(r.record_year) && (period === "十二月" ? r.month_num === 12 : r.month_num !== 12)), total = rows.reduce((s, r) => s + r.text_reviews, 0);
            return {
                label: period,
                color: period === "十二月" ? COL[state.city] : "#d8dfed",
                n: total,
                rates: TOPICS.map(t => rows.reduce((s, r) => s + r[t], 0) / total)
            };
        });
    } else {
        const r = D.seasonTopics.find(r => r.city === state.city && r.season === state.season);
        groups = [ {
            label: state.season + "季",
            color: COL[state.city],
            n: r.text_reviews,
            rates: TOPICS.map(t => r[t + "_share"])
        } ];
    }
    const W = 620, L = 80, R = 45, step = 42, H = TOPICS.length * step + 30;
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="評論主題詞彙提及率">`;
    TOPICS.forEach((t, i) => {
        let y = 20 + i * step;
        svg += `<text x="${L - 13}" y="${y + 9}" text-anchor="end" fill="#8693a7" font-size="11">${t}</text>`;
        groups.forEach((g, j) => {
            const yy = y + j * 12;
            svg += `<rect x="${L}" y="${yy}" width="${g.rates[i] * (W - L - R)}" height="9" rx="3" fill="${g.color}" data-tip="${pointTip(t + " · " + g.label, [ pct(g.rates[i]), "文字評論母體 " + num(g.n), "詞彙提及，不代表負面情緒" ])}"/>`;
            if (j === 0) svg += `<text x="${L + g.rates[i] * (W - L - R) + 8}" y="${yy + 8}" fill="#8693a7" font-size="10">${pct(g.rates[i])}</text>`;
        });
    });
    return `<div class="chart">${svg}</svg></div><div class="chart-foot"><div class="legend">${groups.map(g => `<span><i class="dot" style="background:${g.color}"></i>${g.label} n=${num(g.n)}</span>`).join("")}</div></div>`;
}

function christmas() {
    return `<div class="section-banner"><div><h2>十二月的熱度，不必先假設會上升</h2><p>比較日均評論發布活動，再用文字內容與東京案例補上另一面。</p></div><span class="pill">兩城評論比較 · 東京價格個案</span></div><div class="grid">${panel("十二月相對十一月，評論增減多少？", state.year + " · 用日均校正 30／31 天差異", decChart() + `<div class="note-box">評論發布活動≠聖誕實際入住量。2023–2025 三年均可比較；回補來源與雜湊可追溯。</div>`)}${panel("兩座城市，兩種年度走向", "2023–2025 完整月份觀測", `<div style="padding-top:9px">${CITIES.map(c => `<div style="margin:12px 0 25px"><div class="key-row"><strong style="color:${COL[c]}">${CN[c]}</strong><span style="font-size:11px">十二月 vs 十一月日均</span></div>${D.december.filter(r => r.city === c && r.record_year <= 2025).map(r => `<div class="key-row"><span>${r.record_year}</span><strong>${sign(r.dec_vs_nov_daily_pct)}</strong></div>`).join("")}</div>`).join("")}<p class="insight-copy">同樣是十二月，城市與年份的方向仍會不同。</p></div>`)}</div><div class="grid">${casePanel()}${panel("十二月的評論，談些什麼？", CN[state.city] + " · 合併 2023–2024；詞彙提及非抱怨率", topicBars(true))}</div>`;
}

function seasonCards() {
    const g = D.seasonal.filter(r => r.city === state.city && r.record_year === state.year);
    return `<div class="season-cards">${SEASONS.map((s, i) => {
        let r = g.find(r => r.season === s);
        return `<button class="season-card ${state.season === s ? "active" : ""}" data-season="${s}"><span class="season-symbol">${[ "❋", "☼", "❧", "❄" ][i]}</span><span>${s}季日均評論</span><strong>${r.reviews_per_day == null ? "未收齊" : num(r.reviews_per_day, 1)}${r.reviews_per_day == null ? "" : '<span style="font-size:11px;margin-left:4px">則</span>'}</strong><small>${num(r.days)} 天 · ${r.incomplete_months ? "含未收齊月份" : "依季節天數校正"}</small></button>`;
    }).join("")}</div>`;
}

function seasonalLines() {
    return lineChart([ 2023, 2024, 2025 ].map((y, i) => ({
        name: String(y),
        color: [ "#2b7651", "#73aa7a", "#a9b97b" ][i],
        active: y === state.year,
        points: SEASONS.map(s => {
            const r = D.seasonal.find(r => r.city === state.city && r.record_year === y && r.season === s);
            return {
                value: r.reviews_per_day,
                tip: [ "日均 " + num(r.reviews_per_day, 1) + " 則", num(r.days) + " 天", "同曆年 1、2、12 月定義冬季" ]
            };
        })
    })), {
        xlabels: SEASONS,
        height: 260
    });
}

function temperatureChart() {
    let W = 620, H = 240, L = 55, T = 20, B = 36, w = W - L - 20, h = H - T - B, max = .065;
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="四季溫度設備詞彙提及率">`;
    [ 0, .02, .04, .06 ].forEach(v => {
        let y = T + h - v / max * h;
        svg += `<line x1="${L}" x2="${W - 20}" y1="${y}" y2="${y}" stroke="#eef1f6"/><text x="${L - 10}" y="${y + 4}" text-anchor="end" fill="#9ca8ba" font-size="10">${pct(v, 0)}</text>`;
    });
    SEASONS.forEach((s, i) => {
        let r = D.seasonTopics.find(r => r.city === state.city && r.season === s), v = r["溫度設備_share"], x = L + i * w / 4 + w / 8, y = T + h - v / max * h;
        svg += `<rect x="${x - 23}" y="${y}" width="46" height="${v / max * h}" rx="4" fill="${s === state.season ? COL[state.city] : "#d1e2d1"}" data-season="${s}" data-tip="${pointTip(s + "季溫度設備提及", [ pct(v), "文字評論 " + num(r.text_reviews), "提及可能包含天氣、正面或負面描述" ])}" tabindex="0"/><text x="${x}" y="${y - 9}" text-anchor="middle" fill="#8291a7" font-size="11">${pct(v)}</text><text x="${x}" y="${H - 11}" text-anchor="middle" fill="#94a1b4" font-size="11">${s}</text>`;
    });
    return svg + "</svg>";
}

function seasons() {
    return seasonCards() + `<div class="grid">${panel("評論高峰，會隨年份換季嗎？", CN[state.city] + " · 同城市三年比較", `<div class="chart">${seasonalLines()}</div><div class="chart-foot"><div class="legend">${[ 2023, 2024, 2025 ].map((y, i) => `<span><i class="dot" style="background:${[ "#2b7651", "#73aa7a", "#a9b97b" ][i]}"></i>${y}</span>`).join("")}</div><span>冬＝同曆年 1、2、12 月</span></div>`)}${panel("冬天，溫度成為更常見的話題", "2023–2024 合併 · 點選季節切換內容主題", `<div class="chart">${temperatureChart()}</div><div class="note-box">含 cold／warm 等天氣用語，不能把提及率直接稱為設備故障或痛點率。</div>`)}</div><div class="grid">${casePanel(false)}${panel(state.season + "季，旅客談些什麼？", CN[state.city] + " · 2023–2024 合併；主題可重複提及", topicBars())}</div>`;
}

function priceLines() {
    return lineChart(CITIES.map(c => ({
        name: CN[c],
        color: COL[c],
        active: c === state.city,
        points: D.annual.filter(r => r.city === c).sort((a, b) => a.record_year - b.record_year).map(r => ({
            value: r.price_index,
            tip: [ money(r) + " " + r.currency, "指數 " + num(r.price_index, 1), "代表快照 " + r.snapshot ]
        }))
    })), {
        index: true,
        xlabels: [ "2023", "2024", "2025" ],
        height: 245
    });
}

function ratingsChart() {
    const g = D.ratings.filter(r => r.city === state.city && r.record_year === state.year), bands = [ "1–4", "5–19", "20–99", "100+" ], W = 620, H = 260, L = 50, T = 28, B = 40, w = W - L - 15, h = H - T - B;
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="各評論數分組滿分房源比例">`;
    [ 0, .2, .4, .6, .8 ].forEach(v => {
        let y = T + h - v / .85 * h;
        svg += `<line x1="${L}" x2="${W - 15}" y1="${y}" y2="${y}" stroke="#edf0f5"/><text x="${L - 10}" y="${y + 4}" text-anchor="end" fill="#99a5b7" font-size="10">${pct(v, 0)}</text>`;
    });
    bands.forEach((b, i) => {
        let r = g.find(r => r.review_band === b);
        if (!r) return;
        let x = L + (i + .5) * w / 4, v = r.full_score_share, y = T + h - v / .85 * h;
        svg += `<rect x="${x - 25}" y="${y}" width="50" height="${v / .85 * h}" rx="4" fill="${i === 0 ? COL[state.city] : "#c3d8bd"}" data-tip="${pointTip(b + " 則累積評論", [ pct(v) + " 為 5 分", "已評分房源 n=" + num(r.n), "少量評論不等於造假" ])}"/><text x="${x}" y="${y - 10}" text-anchor="middle" fill="#7d8da5" font-size="11">${pct(v)}</text><text x="${x}" y="${H - 14}" text-anchor="middle" fill="#93a0b4" font-size="11">${b} 則</text>`;
    });
    return svg + "</svg>";
}

function market() {
    const p = D.panel.find(r => r.city === state.city), a = annual(state.city, 2025);
    return kpis() + `<div class="grid">${panel("基礎刊登價位，三年如何變化？", "各城市以 2023 代表快照中位價＝100", `<div class="chart">${priceLines()}</div><div class="chart-foot"><div class="legend">${CITIES.map(c => `<span><i class="dot" style="background:${COL[c]}"></i>${CN[c]}</span>`).join("")}</div><span>保留原幣別，不混比匯率</span></div><div class="note-box" style="margin-top:12px">代表快照月份與房源組成不同，不是全年均價或全市場年漲幅。移入資料點查看實際快照日期。</div>`)}${donutPanel()}</div><div class="grid equal">${panel("滿分背後，有多少則評論？", CN[state.city] + " · " + state.year + " 年代表快照中已評分房源", `<div class="chart">${ratingsChart()}</div><div class="note-box">顯示各評論量組的 5 分房源比例；不是聖誕新增評分，也不是每則評論的星數。</div>`)}${panel("換成同一間房源，變化也一樣嗎？", CN[state.city] + " · 三年固定房型、人數與幣別", `<div class="key-row"><span>代表快照中位價變化</span><strong>${sign(a.change_vs_2023_pct)}</strong></div><div style="margin:5px 0 15px"><div class="bar-track"><span style="width:${a.change_vs_2023_pct / 30 * 100}%;background:#a6c3a2"></span></div></div><div class="key-row"><span>同房源個別漲跌率中位數</span><strong>${sign(p.median_individual_change_pct)}</strong></div><div style="margin:5px 0 16px"><div class="bar-track"><span style="width:${p.median_individual_change_pct / 30 * 100}%;background:${COL[state.city]}"></span></div></div><div class="insight-top">${num(p.n)} <small>三年同房源</small></div><p class="insight-copy">兩指標的母體與算法不同，不能當作組成效果分解。同房源比較仍有房源留存與快照月份差異。</p><div class="note-box">固定比較 2025 相對 2023，不隨上方年份切換。</div>`)}</div>`;
}

const NODE_META = {
    city: [ "城市", "城市、國家與幣別的共同維度，讓東京與紐約在保留原幣別下連接不同資料表。" ],
    snapshot: [ "快照版本", "快照日期與住宿日期、評論發布日期分開。房源觀測透過版本鍵連到城市。" ],
    source_file: [ "來源檔案", "記錄原始 URL、SHA256、資料種類、清理筆數與所屬快照。" ],
    listing_snapshot: [ "房源觀測", "6 個年度代表快照的房源觀測。主鍵為 snapshot_id ＋ listing_id；並非 176,511 間不同房源。" ],
    host: [ "房東", "房東 ID 維度。ID 以文字儲存，不轉成浮點數，避免長整數失真。" ],
    room_type: [ "房型", "整間住宅、獨立房間、合住房間與旅館房間的共用分類維度。" ],
    neighbourhood: [ "行政區", "區域屬於特定城市；房源透過 neighbourhood_id 連結，避免同名區域混淆。" ],
    review_monthly: [ "評論月彙總", "2023–2025 月度保留去重評論統計，總計 1,386,071 則。這裡沒有全部評論原文。" ],
    review_sample: [ "評論文字樣本", "2023–2024 城市×年份×月份 48 層各 10 則，供 NVIDIA 教師選用程式分析；不是完整評論母體。" ],
    topic: [ "關鍵詞主題", "六種字典主題。當前是詞彙提及，不是語意分類或情緒標註。" ],
    review_topic_monthly: [ "每月主題提及", "每城、每年月的詞彙主題計數。外鍵連到同城同年月的評論彙總，以便計算分母。" ],
    event: [ "節慶個案", "東京 2023 聖誕、花火與影展觀察窗及前兩週對照日期。" ],
    quote_pair: [ "同房源報價配對", "三個東京個案，每例 11,174 筆；33,522 是配對列數，不能當成不同房源總數。" ]
};

function schemaGraph() {
    const pos = {
        city: [ 30, 22 ],
        snapshot: [ 250, 22 ],
        source_file: [ 495, 22 ],
        host: [ 30, 150 ],
        room_type: [ 30, 274 ],
        neighbourhood: [ 30, 398 ],
        listing_snapshot: [ 250, 230 ],
        review_sample: [ 495, 150 ],
        review_monthly: [ 495, 274 ],
        review_topic_monthly: [ 730, 274 ],
        topic: [ 730, 398 ],
        event: [ 250, 398 ],
        quote_pair: [ 495, 398 ]
    };
    let svg = `<svg class="schema-svg" viewBox="0 0 930 520" role="img" aria-label="DuckDB 實際關聯表節點圖">`;
    const visibleEdges = [ [ "city", "snapshot" ], [ "snapshot", "source_file" ], [ "snapshot", "listing_snapshot" ], [ "host", "listing_snapshot" ], [ "room_type", "listing_snapshot" ], [ "neighbourhood", "listing_snapshot" ], [ "city", "neighbourhood" ], [ "source_file", "review_sample" ], [ "source_file", "listing_snapshot" ], [ "city", "review_monthly" ], [ "review_monthly", "review_topic_monthly" ], [ "topic", "review_topic_monthly" ], [ "event", "quote_pair" ], [ "city", "event" ] ];
    visibleEdges.forEach(([a, b]) => {
        let [ax, ay] = pos[a], [bx, by] = pos[b];
        ax += 155;
        ay += 35;
        by += 35;
        let mid = (ax + bx) / 2;
        svg += `<path class="edge" d="M${ax} ${ay} C${mid} ${ay},${mid} ${by},${bx} ${by}"/><path class="edge flow" d="M${ax} ${ay} C${mid} ${ay},${mid} ${by},${bx} ${by}" opacity="${a === state.node || b === state.node ? 1 : .3}"/>`;
    });
    Object.entries(pos).forEach(([n, [x, y]]) => {
        const meta = NODE_META[n], table = D.schema[n];
        svg += `<g class="schema-node ${state.node === n ? "selected" : ""}" data-node="${n}" tabindex="0" role="button" aria-label="${meta[0]}，${num(table.rows)} 筆"><rect x="${x}" y="${y}" width="160" height="78" rx="10"/><rect class="node-icon" x="${x + 12}" y="${y + 13}" width="20" height="20" rx="5"/><path d="M${x + 18} ${y + 23}h8m-4-4v8" stroke="white" stroke-width="1.2"/><text class="node-title" x="${x + 42}" y="${y + 28}">${meta[0]}</text><text class="node-count" x="${x + 13}" y="${y + 49}">${num(table.rows)} rows</text><text class="node-code" x="${x + 13}" y="${y + 65}">${n}</text></g>`;
    });
    return `<div class="schema-wrap ${state.flow ? "" : "paused"}">${svg}</svg></div>`;
}

function nodeDetail() {
    const n = state.node, t = D.schema[n], meta = NODE_META[n];
    return `<div class="detail-label">SELECTED TABLE</div><div class="detail-title">${meta[0]}</div><div class="table-code">core.${n}</div><div class="insight-top">${num(t.rows)} <small>筆資料</small></div><p class="insight-copy">${meta[1]}</p><div class="detail-label">PRIMARY KEY</div><div class="schema-columns">${t.primary_key.map(c => `<code>${esc(c)}</code>`).join("")}</div><div class="detail-label" style="margin-top:20px">COLUMNS</div><div class="schema-columns">${t.columns.map(c => `<code title="${esc(c.type)}">${esc(c.name)}</code>`).join("")}</div><div class="note-box" style="margin-top:20px">${t.foreign_keys.length ? t.foreign_keys.map(f => esc(f)).join("<br>") : "此維度表由其他表透過外鍵引用。"}</div>`;
}

function relations() {
    return `<div class="section-banner"><div><h2>從來源到觀測值，一眼看懂資料怎麼接</h2><p>線條表示實際資料庫外鍵方向；點選節點查看筆數與鍵值。</p></div><span class="pill">正規化核心 13 表</span></div><div class="grid" style="grid-template-columns:minmax(0,2.5fr) minmax(255px,1fr)">${panel("DuckDB · 資料關聯圖", "維度 → 事實表；圖上顯示主要關聯，完整外鍵列於右側", schemaGraph(), `<button class="btn" id="flowBtn" aria-pressed="${state.flow}">${state.flow ? "暫停動態" : "播放動態"}</button>`)}${panel("表格詳情", "實際筆數，固定專案 DB 範圍", `<div style="padding-top:12px" id="nodeDetail">${nodeDetail()}</div>`)}</div><div class="note-box" style="margin-bottom:20px">這是資料表的關聯式架構，並非價格與評分的統計相關係數。評論樣本沒有強制連到年度代表房源，以免把母體不同的觀測錯接。</div>`;
}

function methods() {
    const rows = D.annual.slice().sort((a, b) => a.city.localeCompare(b.city) || a.record_year - b.record_year);
    return `<div class="grid equal">${panel("資料處理：從 CSV 到可比較的指標", "Pandas ＋ DuckDB ＋ Matplotlib／Seaborn／Plotly", `<div class="method-list">${[ [ "取得與記錄來源", "保留東京、紐約 2023–2025 可取得版本的原始 URL、SHA256、清理筆數。快照年、住宿年與評論發布年分開。" ], [ "清理與正規化", "ID 保留文字；價格只接受正數有限值，評分保留 1–5；缺值不以零補。重複鍵去重，晚於來源快照的評論觀測隔離。" ], [ "DuckDB 關聯與彙總", "城市、快照、來源、房型、房東與行政區分表，以主外鍵連接。SQL 建立固定母體與月度彙總，Pandas 重算指標。" ], [ "以資料範圍決定比較方式", "兩城主線為評論與年度代表結構；每日報價僅東京2023深入案例。2025十二月及冬季已回補；日曆報價仍保留原有覆蓋界線。" ], [ "語意分析：由老師自行啟用", "NVIDIA 選用 Notebook 提供搜尋、主題情緒與原文依據。本次未呼叫 API；詞彙提及不冒充模型成果。" ] ].map(([h, p], i) => `<div class="method-row"><div class="method-num">${i + 1}</div><div><h3>${h}</h3><p>${p}</p></div></div>`).join("")}</div>`)}${panel("研究的邊界，也是解讀的起點", "請將這些口徑與圖表一起閱讀", `<div style="padding-top:10px"><div class="key-row"><span>代表房源觀測</span><strong>176,511 筆</strong></div><div class="key-row"><span>其中有效價格</span><strong>142,020 筆</strong></div><div class="key-row"><span>保留去重評論彙總</span><strong>1,386,071 則</strong></div><div class="key-row"><span>評論文字樣本</span><strong>480 則</strong></div><p class="insight-copy">保留評論不等於全市場完整評論；已刪房源可能未被保留。評論發布月份不是實際入住月份。</p><p class="insight-copy">價格是刊登報價，年度代表快照不等於全年平均；兩城保留日圓與美元，沒有直接比較幣值高低。</p><div class="note-box">本網頁內嵌處理後彙總資料，所有切換在瀏覽器本機完成。資料庫與完整程式另附於繳交包。</div><button class="btn" id="sourceInline" style="margin-top:18px">查看來源連結</button></div>`)}</div>${panel("年度代表快照來源", "每城每年一個可用價格版本；並非全年平均", `<div class="table-scroll"><table><thead><tr><th>城市</th><th>年份</th><th>快照</th><th>房源觀測</th><th>有效價格</th><th>來源</th></tr></thead><tbody>${rows.map(r => `<tr><td>${CN[r.city]}</td><td>${r.record_year}</td><td>${r.snapshot}</td><td>${num(r.n)}</td><td>${num(r.priced_n)}</td><td><a href="${esc(D.referenceSources.find(s => s.city === r.city && s.snapshot === r.snapshot)?.source_url || "https://insideairbnb.com/get-the-data/")}" target="_blank" rel="noopener">原始 CSV</a></td></tr>`).join("")}</tbody></table></div>`)}<div style="height:20px"></div>`;
}

function render() {
    const t = titles[state.view];
    $("#eyebrow").textContent = t[0];
    $("#pageTitle").textContent = t[1];
    $("#intro").textContent = t[2];
    $("#breadcrumb").textContent = $(`.nav button[data-view="${state.view}"]`).textContent.trim();
    $$(".nav button").forEach(b => {
        b.classList.toggle("active", b.dataset.view === state.view);
        b.setAttribute("aria-current", b.dataset.view === state.view ? "page" : "false");
    });
    $$("#cities button").forEach(b => {
        b.classList.toggle("active", b.dataset.city === state.city);
        b.setAttribute("aria-pressed", b.dataset.city === state.city);
    });
    $("#year").value = state.year;
    $("#filterNote").textContent = state.view === "relations" ? "固定資料庫架構 · 全專案範圍" : state.view === "methods" ? "原始版本與研究口徑" : "評論範圍已回補至 2025/12/31";
    $(".filterbar").style.display = [ "relations", "methods" ].includes(state.view) ? "none" : "flex";
    $("#viewRoot").innerHTML = `<div class="view">${{
        overview: overview,
        christmas: christmas,
        seasons: seasons,
        market: market,
        relations: relations,
        methods: methods
    }[state.view]()}</div>`;
    $("#tooltip").classList.remove("visible");
}

function go(view) {
    if (!titles[view]) return;
    state.view = view;
    state.month = null;
    render();
    history.replaceState(null, "", "#" + view);
    $("#sidebar").classList.remove("open");
    $("#shade").classList.remove("show");
    window.scrollTo({
        top: 0,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
}

function tip(el, x, y) {
    let data;
    try {
        data = JSON.parse(el.dataset.tip);
    } catch {
        return;
    }
    const tt = $("#tooltip");
    tt.innerHTML = `<strong>${esc(data.title)}</strong>${data.lines.map(l => esc(l)).join("<br>")}`;
    tt.classList.add("visible");
    const box = tt.getBoundingClientRect();
    tt.style.left = Math.min(Math.max(8, x + 15), innerWidth - box.width - 10) + "px";
    tt.style.top = Math.max(8, Math.min(y + 15, innerHeight - box.height - 10)) + "px";
}

document.addEventListener("pointermove", e => {
    const el = e.target.closest("[data-tip]");
    if (el) tip(el, e.clientX, e.clientY); else $("#tooltip").classList.remove("visible");
});

document.addEventListener("focusin", e => {
    const el = e.target.closest("[data-tip]");
    if (el) {
        const r = el.getBoundingClientRect();
        tip(el, r.x + r.width / 2, r.y + r.height);
    }
});

document.addEventListener("focusout", () => $("#tooltip").classList.remove("visible"));

function toast(s) {
    $("#toast").textContent = s;
    $("#toast").classList.add("show");
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2600);
}

function csvDownload() {
    let rows, suffix;
    switch (state.view) {
      case "christmas":
        rows = D.december.filter(r => r.city === state.city && r.record_year === state.year);
        suffix = "十二月比較";
        break;

      case "seasons":
        rows = D.seasonal.filter(r => r.city === state.city && r.record_year === state.year);
        suffix = "四季日均";
        break;

      case "market":
        rows = [ annual() ];
        suffix = "年度代表快照";
        break;

      default:
        rows = months().filter(r => state.month === null || r.month_num === state.month);
        suffix = "月度評論";
    }
    const keys = Object.keys(rows[0]), q = v => '"' + String(v ?? "").replace(/"/g, '""') + '"', csv = "\ufeff" + [ keys.join(","), ...rows.map(r => keys.map(k => q(r[k])).join(",")) ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ csv ], {
        type: "text/csv;charset=utf-8"
    }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${CN[state.city]}_${state.year}_${suffix}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    toast("已匯出目前範圍的真實分析資料");
}

function showSources() {
    $("#sourceContent").innerHTML = `<p>本研究使用 <a href="https://insideairbnb.com/get-the-data/" target="_blank" rel="noopener">Inside Airbnb</a>，並參照其<a href="https://insideairbnb.com/data-assumptions/" target="_blank" rel="noopener">資料假設</a>。實際來源連結與 SHA256 另附於繳交包的「03_處理後資料／00_原始來源連結與清理紀錄.csv」。</p><h3>這個 demo 使用什麼資料？</h3><p>176,511 筆代表房源觀測、142,020 筆有效價格、1,386,071 則保留去重評論的彙總及東京 2023 報價個案。資料庫另含 480 則語意分析樣本，本網頁沒有呈現未執行的 NVIDIA 結果。</p><h3>年度代表快照原始來源</h3>${D.referenceSources.map(r => `<p style="margin:9px 0;font-size:12px"><a href="${esc(r.source_url)}" target="_blank" rel="noopener">${CN[r.city]} · ${r.snapshot} · listings.csv.gz</a></p>`).join("")}<h3>閱讀方式</h3><p>2026後續載體已回補，東京與紐約2023–2025皆涵蓋至12/31，三年日均可比較。冬季為同一曆年 1、2、12 月。評論發布不代表入住，刊登價不代表成交；詞彙提及不代表負面情緒。</p><p>網頁只讀取內嵌彙總資料，可離線開啟；切換及 CSV 匯出均在本機執行。</p>`;
    $("#sourceModal").showModal();
}

const TOUR = [ [ "overview", "從一趟旅行開始", "先選東京或紐約與年份，讀取價位、房型、評分與評論活動。把滑鼠移到圖表，查看實際數字。" ], [ "christmas", "聖誕月，不預設一定更熱", "十二月與十一月採日均比較。東京三年下降；紐約2024上升、2023與2025下降；東京2023報價案例獨立呈現。" ], [ "seasons", "換個季節，再問一次", "四季評論用天數校正；點選季節卡片，讓內容主題跟著改變。冬季設備詞只是關注線索。" ], [ "market", "選房，也要看比較對象", "代表快照和同房源的變化不是同一種指標；評分則要搭配累積評論量閱讀。" ], [ "relations", "看看故事背後的資料", "點選節點，檢視真實 DuckDB 表格筆數、主鍵與外鍵。連線代表資料關聯，不代表統計相關。" ], [ "methods", "讓結論回到資料邊界", "保留來源與研究口徑。繳交包內有3份Notebook，可在Colab或本機重建與重現分析。" ] ];

function renderTour() {
    const root = $("#tourRoot");
    if (state.tour < 0) {
        root.innerHTML = "";
        return;
    }
    const [view, title, copy] = TOUR[state.tour];
    go(view);
    root.innerHTML = `<aside class="tour" aria-label="故事導覽"><div class="tour-top"><span>STORY MODE · ${state.tour + 1} / ${TOUR.length}</span><button class="close" id="endTour" aria-label="結束導覽">×</button></div><h3>${title}</h3><p>${copy}</p><div class="tour-actions"><button class="btn" id="prevTour" ${state.tour === 0 ? "disabled" : ""}>上一步</button><button class="btn primary" id="nextTour">${state.tour === TOUR.length - 1 ? "完成導覽" : "下一步"}</button></div></aside>`;
}

document.addEventListener("click", e => {
    const b = e.target.closest("button,[data-month],[data-yearmonth],[data-node],[data-season]");
    if (!b) return;
    if (b.dataset.view) {
        go(b.dataset.view);
        return;
    }
    if (b.dataset.city) {
        state.city = b.dataset.city;
        state.month = null;
        render();
        return;
    }
    if (b.dataset.metric) {
        state.metric = b.dataset.metric;
        render();
        return;
    }
    if (b.dataset.month) {
        state.month = +b.dataset.month;
        render();
        return;
    }
    if (b.dataset.yearmonth) {
        let [y, m] = b.dataset.yearmonth.split(",");
        state.year = +y;
        state.month = +m;
        render();
        return;
    }
    if (b.dataset.season) {
        state.season = b.dataset.season;
        render();
        return;
    }
    if (b.dataset.setyear) {
        state.year = +b.dataset.setyear;
        render();
        return;
    }
    if (b.dataset.node) {
        state.node = b.dataset.node;
        $$(".schema-node").forEach(n => n.classList.toggle("selected", n.dataset.node === state.node));
        $("#nodeDetail").innerHTML = nodeDetail();
        return;
    }
    switch (b.id) {
      case "exportBtn":
        csvDownload();
        break;

      case "sourceBtn":
      case "sourceInline":
        showSources();
        break;

      case "closeModal":
        $("#sourceModal").close();
        break;

      case "methodBtn":
        go("methods");
        break;

      case "clearMonth":
        state.month = null;
        render();
        break;

      case "flowBtn":
        state.flow = !state.flow;
        $(".schema-wrap").classList.toggle("paused", !state.flow);
        b.textContent = state.flow ? "暫停動態" : "播放動態";
        b.setAttribute("aria-pressed", state.flow);
        break;

      case "tourBtn":
        state.tour = 0;
        renderTour();
        break;

      case "endTour":
        state.tour = -1;
        renderTour();
        break;

      case "prevTour":
        state.tour = Math.max(0, state.tour - 1);
        renderTour();
        break;

      case "nextTour":
        state.tour = state.tour === TOUR.length - 1 ? -1 : state.tour + 1;
        renderTour();
        break;

      case "menuToggle":
        $("#sidebar").classList.toggle("open");
        $("#shade").classList.toggle("show");
        break;
    }
});

$("#year").addEventListener("change", e => {
    state.year = +e.target.value;
    state.month = null;
    render();
});

$("#shade").addEventListener("click", () => {
    $("#sidebar").classList.remove("open");
    $("#shade").classList.remove("show");
});

$("#sourceModal").addEventListener("click", e => {
    if (e.target === $("#sourceModal")) {
        const r = e.target.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
    }
});

document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-node],[data-month],[data-yearmonth],rect[data-season]")) {
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent("click", {
            bubbles: true
        }));
    }
    if (e.key === "Escape" && state.tour >= 0) {
        state.tour = -1;
        renderTour();
    }
});

addEventListener("hashchange", () => {
    const v = location.hash.slice(1);
    if (titles[v]) go(v);
});

function microBars(values, color) {
    const max = Math.max(...values.filter(x => x != null), 1), n = values.length;
    return `<svg viewBox="0 0 160 62" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18H160M0 38H160M0 58H160" stroke="#e5eee5" stroke-width=".7"/>${values.map((v, i) => v == null ? "" : `<rect x="${i * 160 / n + 1}" y="${58 - v / max * 48}" width="${Math.max(2, 160 / n - 2)}" height="${v / max * 48}" fill="${color}" opacity="${.35 + i / n * .65}"/>`).join("")}</svg>`;
}

function metricRow(label, value, unit, sub, values, color, axis) {
    return `<article class="metric-row"><div><div class="metric-row-title">${label}</div><div class="metric-row-value">${value}<span class="metric-row-unit">${unit}</span></div><div class="metric-row-sub">${sub}</div></div><div class="metric-row-chart">${microBars(values, color)}<div class="metric-axis"><span>${axis[0]}</span><span>${axis[1]}</span></div></div></article>`;
}

function metricsColumn() {
    const a = annual(), m = months(), all = D.annual.filter(r => r.city === state.city).sort((a, b) => a.record_year - b.record_year), types = D.structure.filter(r => r.city === state.city && r.room_type === "Entire home/apt").sort((a, b) => a.record_year - b.record_year);
    return `<div class="metric-stack">${metricRow("年度保留評論", num(m.reduce((n, r) => n + r.reviews, 0)), "則", "評論發布日期 · " + state.year, m.map(r => r.reviews), "#377b4e", [ "1月", "12月" ])}${metricRow("代表快照中位價", money(a), a.currency, "快照 " + a.snapshot, all.map(r => r.median_price), "#6f9e6c", [ "2023", "2025" ])}${metricRow("整間住宅供給占比", num(types.find(r => r.record_year === state.year).share * 100, 1), "%", "供給結構，非訂房占比", types.map(r => r.share), "#86a667", [ "2023", "2025" ])}${metricRow("累積評分中位數", num(a.median_rating, 2), "/ 5", num(a.rated_n) + " 間已評分房源", all.map(r => r.median_rating), "#429b7a", [ "2023", "2025" ])}${metricRow("有效價格涵蓋率", pct(a.priced_n / a.n, 1), "", num(a.priced_n) + " / " + num(a.n) + " 筆房源", all.map(r => r.priced_n / r.n), "#b0bd79", [ "2023", "2025" ])}</div><div class="coverage-strip"><b>評論時間範圍已回補</b><br>2023/01/01 — 2025/12/31<br>兩城 72 個月份均有觀測。<br>2026 快照只用來回補 2023–2025 評論，不加入 2026 年評論。</div>`;
}

function roomBreakdown() {
    const g = D.structure.filter(r => r.city === state.city && r.record_year === state.year);
    return panel("房型結構比較", "代表快照 · 含缺價格房源", `<div class="table-scroll"><table class="structure-table"><thead><tr><th>房型</th><th>房源數</th><th>供給占比</th><th>占比視覺化</th></tr></thead><tbody>${Object.entries(ROOM).map(([type, label], i) => {
        const r = g.find(x => x.room_type === type), v = r?.share || 0;
        return `<tr><td>${label}</td><td>${num(r?.n || 0)}</td><td><svg class="mini-donut" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="none" stroke="#eef3ed" stroke-width="4"/><circle cx="20" cy="20" r="13" fill="none" stroke="${ROOMCOL[i]}" stroke-width="4" stroke-dasharray="${v * 82} 82" transform="rotate(-90 20 20)"/></svg></td><td><strong>${pct(v)}</strong><div class="sharebar"><span style="width:${v * 100}%;background:${ROOMCOL[i]}"></span></div></td></tr>`;
    }).join("")}</tbody></table></div><div class="chart-foot"><span>總計 ${num(annual().n)} 筆房源觀測</span><span>快照 ${annual().snapshot}</span></div>`);
}

function districtMap() {
    const map = D.maps[state.city], stats = D.districtStats.filter(r => r.city === state.city && r.record_year === state.year), lookup = Object.fromEntries(stats.map(r => [ r.neighbourhood, r ])), max = Math.max(...stats.map(r => r.n), 1), [minX, minY, maxX, maxY] = map.bounds, W = 560, H = 310, pad = 14, scale = Math.min((W - 2 * pad) / (maxX - minX), (H - 2 * pad) / (maxY - minY)), ox = (W - (maxX - minX) * scale) / 2, oy = (H - (maxY - minY) * scale) / 2;
    const project = p => [ ox + (p[0] - minX) * scale, oy + (maxY - p[1]) * scale ];
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${CN[state.city]}房源區域分布地圖"><rect width="${W}" height="${H}" fill="#eef6f2"/>`;
    map.features.forEach(f => {
        const r = lookup[f.name], n = r?.n || 0, opacity = n === 0 ? .04 : .12 + .82 * Math.sqrt(n / max), path = f.polygons.map(ring => ring.map((p, i) => (i ? "L" : "M") + project(p).map(x => x.toFixed(1)).join(",")).join("") + "Z").join(" ");
        svg += `<path d="${path}" class="map-path" fill="rgba(49,132,80,${opacity})" data-area="${esc(f.name)}" data-tip="${pointTip(f.name, [ num(n) + " 筆代表房源觀測", r?.median_price != null ? "中位刊登價 " + num(r.median_price) + (state.city === "Tokyo" ? " JPY" : " USD") : "無有效價格", "區域供給，不代表入住需求" ])}" tabindex="0" role="button" aria-label="${esc(f.name)}，${num(n)} 筆房源"/>`;
    });
    svg += "</svg>";
    return panel("房源的地理分布", CN[state.city] + " · " + state.year + " 年代表快照", `<div class="map-canvas">${svg}<span class="map-credit">Inside Airbnb · neighbourhood boundaries</span></div><div class="map-meta"><span>${map.note}</span><span>淺 <i style="display:inline-block;width:45px;height:5px;background:linear-gradient(90deg,#e1eee1,#3e8b55);vertical-align:middle"></i> 深</span></div><div id="mapSelected" class="data-audit">移入或點選區域，查看房源數與代表價位。</div>`);
}

function overview() {
    return `<div class="dashboard-grid"><div class="dash-col">${metricsColumn()}</div><div class="dash-col">${roomBreakdown()}${monthlyChart()}</div><div class="dash-col">${districtMap()}${heatmap()}</div></div><div class="dash-source"><div><strong>分析來源：${num(D.audit.total)} 則保留去重評論 · 176,511 筆代表房源觀測</strong><br>綠色修訂版已回補評論至 2025/12/31；完整評論資料、專案 DB 與頁面程式分開保存。</div><button class="btn" id="dataAuditBtn">資料與完整性核對</button></div>`;
}

const previousMethods = methods;

methods = function() {
    return `<div class="section-banner"><div><h2>資料有兩個層次：頁面分析與獨立資料檔</h2><p>網頁載入全部圖表所需的彙總；此獨立網頁提供彙總圖表與 CSV 匯出；完整逐筆資料另存研究專案。</p></div><span class="coverage-ok">72 / 72 評論月份有觀測</span></div><div class="grid equal">${panel("這次實際回補了什麼？", "2026 後續快照，只保留 2023–2025 發布評論", `<div class="key-row"><span>修訂前保留評論</span><strong>${num(D.audit.old_total)}</strong></div><div class="key-row"><span>回補後保留評論</span><strong>${num(D.audit.total)}</strong></div><div class="key-row"><span>新增去重評論</span><strong>+${num(D.audit.added_total)}</strong></div><div class="key-row"><span>兩城評論最後發布日</span><strong>2025/12/31</strong></div><p class="insight-copy">舊版的「未收齊」來自較早資料快照的時間截尾。本版合併後續快照，並依城市＋評論 ID 去重；不是直接補零或捏造剩餘日期。</p><div class="note-box">每一天皆有保留評論觀測，仍不代表全市場所有房源與評論。歷史房源刪除、留存及抽樣偏差仍存在。日曆價格缺口也不會因此補齊。</div>`)}${panel("資料檔與程式分開保存", "資料容量與用途明確標示", `<div class="file-list">${D.files.databaseUrl ? `<a class="file-link" href="${esc(D.files.databaseUrl)}" download><span>正規化專案 DuckDB</span><small>代表房源、月統計、480 則文字樣本 · 約45 MB</small></a>` : "<div class=\"note-box\">完整資料庫與逐筆評論另存研究專案。本網頁提供互動圖表、彙總 CSV 匯出與來源核對。</div>"}${D.files.fullReviewsUrl ? `<a class="file-link" href="${esc(D.files.fullReviewsUrl)}" download><span>全部保留評論 · Parquet</span><small>${num(D.audit.total)} 則 · 約 ${num(D.files.fullReviewsBytes / 1e6, 1)} MB</small></a>` : '<div class="note-box">精簡交件版不重複放入全部評論原文；完整逐筆評論另存研究專案；本網頁提供彙總圖表與 CSV 匯出。</div>'}<a class="file-link" href="data/資料完整性回補核對.json" download><span>來源、雜湊與回補核對</span><small>JSON · 可追溯來源</small></a></div><p class="insight-copy">完整評論檔不含評論者姓名與帳號。頁面圖表由全體保留評論彙總而來；NVIDIA 的 480 則教學樣本不是整體母體。</p>`)}</div>` + previousMethods();
};

const previousShowSources = showSources;

showSources = function() {
    previousShowSources();
    $("#sourceContent").insertAdjacentHTML("afterbegin", `<div class="note-box"><b>資料完整性修訂</b><br>原母體 ${num(D.audit.old_total)} 則，合併後續快照後為 ${num(D.audit.total)} 則。僅保留2023–2025發布日期，兩城皆觀測至2025/12/31。頁面載入圖表彙總，完整逐筆資料獨立保存。</div>`);
};

document.addEventListener("click", e => {
    const area = e.target.closest("[data-area]");
    if (area) {
        const r = D.districtStats.find(r => r.city === state.city && r.record_year === state.year && r.neighbourhood === area.dataset.area);
        $("#mapSelected").textContent = area.dataset.area + " · " + num(r?.n || 0) + " 筆房源 · 中位刊登價 " + (r?.median_price != null ? num(r.median_price) + (state.city === "Tokyo" ? " JPY" : " USD") : "無有效價格");
    }
    if (e.target.closest("#dataAuditBtn")) go("methods");
});

const xmState = {
    zoom: 1,
    panX: 0,
    panY: 0,
    scope: "wards",
    selected: null,
    motion: true,
    dragging: false,
    lastCity: state.city
};

const xmTree = `<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="m24 3 2.1 4.2 4.6.7-3.3 3.2.8 4.6-4.2-2.2-4.2 2.2.8-4.6-3.3-3.2 4.6-.7Z" fill="#c4a268"/><path d="m24 13 10 11h-6l11 12H9l11-12h-6Z" fill="#35653f"/><path d="m24 21 7 8h-4l7 7H14l7-7h-4Z" fill="#598354"/><path d="M21 36h6v9h-6" fill="#9b8560"/><circle cx="21" cy="25" r="1.7" fill="#c16653"/><circle cx="27" cy="32" r="1.7" fill="#d1b572"/></svg>`;

const XM_CN = {
    "Adachi Ku": "足立區",
    "Arakawa Ku": "荒川區",
    "Bunkyo Ku": "文京區",
    "Chiyoda Ku": "千代田區",
    "Chuo Ku": "中央區",
    "Edogawa Ku": "江戶川區",
    "Itabashi Ku": "板橋區",
    "Katsushika Ku": "葛飾區",
    "Kita Ku": "北區",
    "Koto Ku": "江東區",
    "Meguro Ku": "目黑區",
    "Minato Ku": "港區",
    "Nakano Ku": "中野區",
    "Nerima Ku": "練馬區",
    "Ota Ku": "大田區",
    "Setagaya Ku": "世田谷區",
    "Shibuya Ku": "澀谷區",
    "Shinagawa Ku": "品川區",
    "Shinjuku Ku": "新宿區",
    "Suginami Ku": "杉並區",
    "Sumida Ku": "墨田區",
    "Taito Ku": "台東區",
    "Toshima Ku": "豐島區"
};

const xmName = n => XM_CN[n] || n;

const xmCard = (title, stamp, body, view = "") => `<article class="xm-card"><header class="xm-card-head">${view ? `<button class="xm-card-titlebtn" data-view="${view}">${title}</button>` : `<h2>${title}</h2>`}<time>${stamp}</time></header>${body}</article>`;

function xmLeft() {
    const a = annual(), dec = D.december.filter(r => r.record_year === state.year), primary = dec.find(r => r.city === state.city), secondary = dec.find(r => r.city !== state.city), types = D.structure.filter(r => r.city === state.city && r.record_year === state.year);
    return `<aside class="xm-side xm-side-left" aria-label="觀測與市場指標">\n${xmCard("觀測條件", "2023–2025", `<div class="xm-condition-row"><div class="xm-tree-small">${xmTree}</div><div class="xm-city-tabs" aria-label="觀測城市">${CITIES.map(c => `<button data-city="${c}" class="${c === state.city ? "active" : ""}" aria-pressed="${c === state.city}">${CN[c]}</button>`).join("")}</div></div><div class="select-wrap"><select class="xm-year" id="xmYear" aria-label="地圖觀察年份">${[ 2023, 2024, 2025 ].map(y => `<option value="${y}" ${y === state.year ? "selected" : ""}>${y} 年度</option>`).join("")}</select></div><div class="xm-condition-bottom" style="margin-top:9px"><span>評論觀測 <strong>至12/31</strong></span><span>資料月份 <strong>72 / 72</strong></span></div>`)}\n${xmCard("聖誕月評論變化", state.year + "年", `<div class="xm-duo"><div class="xm-mini-tile red" tabindex="0" data-tip="${pointTip(CN[primary.city] + "十二月日均評論", [ sign(primary.dec_vs_nov_daily_pct) + " vs 十一月", "十二月日均 " + num(primary.dec_daily, 1) + " 則", "不是房價或入住率變化" ])}">${icon("star")}<strong>${sign(primary.dec_vs_nov_daily_pct)}</strong><span>${CN[primary.city]}</span></div><div class="xm-mini-tile" tabindex="0" data-tip="${pointTip(CN[secondary.city] + "十二月日均評論", [ sign(secondary.dec_vs_nov_daily_pct) + " vs 十一月", "十二月日均 " + num(secondary.dec_daily, 1) + " 則" ])}">${icon("star")}<strong>${sign(secondary.dec_vs_nov_daily_pct)}</strong><span>${CN[secondary.city]}</span></div></div><p class="xm-card-note">十二月相對十一月 · 依天數校正</p>`, "christmas")}\n${xmCard("年度刊登價位", a.snapshot, `<div class="xm-price"><strong>${money(a)}</strong><span>${a.currency}</span><i>${sign(a.change_vs_2023_pct)} vs 2023</i></div><div class="xm-data-grid"><span>有效價格<strong>${num(a.priced_n)}</strong></span><span>房源觀測<strong>${num(a.n)}</strong></span><span>整間住宅<strong>${pct(types.find(r => r.room_type === "Entire home/apt").share)}</strong></span><span>快照中位價<strong>非全年均價</strong></span></div>`, "market")}\n${xmCard("評分與評論依據", state.year + "年", `<div class="xm-rating-row"><svg class="xm-gauge" viewBox="0 0 110 82" role="img" aria-label="評分中位數 ${a.median_rating} 分，滿分5"><defs><linearGradient id="xmRatingGrad"><stop stop-color="#367447"/><stop offset=".7" stop-color="#7fa35c"/><stop offset="1" stop-color="#d0b46a"/></linearGradient></defs><path d="M10 73 A45 45 0 0 1 100 73" fill="none" stroke="#e7eedc" stroke-width="10"/><path d="M10 73 A45 45 0 0 1 100 73" fill="none" stroke="url(#xmRatingGrad)" stroke-width="10" stroke-dasharray="${a.median_rating / 5 * 141.37} 141.37"/><text x="55" y="61" text-anchor="middle" font-size="23" font-weight="700" fill="#4c7c46">${num(a.median_rating, 2)}</text><text x="55" y="77" text-anchor="middle" font-size="12" fill="#9dab8d">中位數 / 5</text></svg><div class="xm-rating-note">已評分房源<br><b>${num(a.rated_n)}</b><br>房源累積評分</div></div><p class="xm-card-note">評分搭配評論量，並非單則星數。</p>`, "market")}\n</aside>`;
}

function xmMiniDonut() {
    const rows = D.structure.filter(r => r.city === state.city && r.record_year === state.year), colors = [ "#3f794c", "#86a766", "#c7b36e", "#cb7867" ];
    let offset = 0;
    const arcs = Object.keys(ROOM).map((type, i) => {
        const r = rows.find(r => r.room_type === type), v = r?.share || 0, circ = 2 * Math.PI * 34;
        const path = `<circle cx="50" cy="50" r="34" fill="none" stroke="${colors[i]}" stroke-width="14" stroke-dasharray="${Math.max(0, circ * v - 1.6)} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 50 50)" tabindex="0" data-tip="${pointTip(ROOM[type], [ pct(v), num(r?.n || 0) + " 筆房源觀測", "年度代表快照供給結構" ])}"/>`;
        offset += circ * v;
        return path;
    }).join("");
    return `<div class="xm-room-row"><div class="xm-room-donut"><svg viewBox="0 0 100 100" role="img" aria-label="${CN[state.city]}房型供給結構">${arcs}<text x="50" y="48" text-anchor="middle" font-size="12" fill="#95a082">整間住宅</text><text x="50" y="66" text-anchor="middle" font-size="17" font-weight="700" fill="#527449">${pct(rows.find(r => r.room_type === "Entire home/apt").share, 0)}</text></svg></div><div class="xm-room-legend">${Object.keys(ROOM).map((type, i) => `<div><span><i style="background:${colors[i]}"></i>${ROOM[type]}</span><b>${pct(rows.find(r => r.room_type === type)?.share, 1)}</b></div>`).join("")}</div></div>`;
}

function xmRight() {
    const totals = CITIES.map(city => ({
        city: city,
        n: months(city).reduce((s, r) => s + r.reviews, 0)
    })), total = totals.reduce((s, r) => s + r.n, 0), selected = totals.find(r => r.city === state.city), tokyo = totals.find(r => r.city === "Tokyo"), nyc = totals.find(r => r.city === "New York City"), g = D.seasonal.filter(r => r.city === state.city && r.record_year === state.year), high = g.reduce((a, b) => a.reviews_per_day > b.reviews_per_day ? a : b), max = Math.max(...D.seasonal.filter(r => r.record_year === state.year).map(r => r.reviews_per_day)), topic = D.seasonTopics.find(r => r.city === state.city && r.season === state.season), topics = TOPICS.map(t => ({
        name: t,
        share: topic[t + "_share"]
    })).sort((a, b) => b.share - a.share).slice(0, 4);
    return `<aside class="xm-side xm-side-right" aria-label="評論與房型分析">\n${xmCard("年度評論總覽", state.year + "年", `<div class="xm-total-line"><span>${CN[state.city]}保留評論</span><strong>${num(selected.n)}<small>則</small></strong></div><div class="xm-two-counts"><span>東京 <b>${num(tokyo.n)}</b></span><span>紐約 <b>${num(nyc.n)}</b></span></div><div class="xm-share-track"><span style="width:${tokyo.n / total * 100}%"></span><span style="width:${nyc.n / total * 100}%"></span></div><div class="xm-tiny-legend"><span><i></i>東京 ${pct(tokyo.n / total, 0)}</span><span class="gold"><i></i>紐約 ${pct(nyc.n / total, 0)}</span></div><p class="xm-card-note">兩城同年度保留評論的比例。</p>`, "overview")}\n${xmCard("四季評論活動", state.year + "年", `<div class="xm-season-high"><span>${CN[state.city]}日均最高</span><strong>${high.season}季 ${num(high.reviews_per_day, 1)} 則</strong></div><div class="xm-season-chart">${SEASONS.map(s => `<div class="xm-season-group">${CITIES.map(c => {
        const r = D.seasonal.find(r => r.city === c && r.record_year === state.year && r.season === s);
        return `<button class="${c === "New York City" ? "other" : ""}" style="--bar-height:${r.reviews_per_day / max * 80}%" data-xm-season="${s}" data-xm-city="${c}" aria-label="${CN[c]}${s}季日均${num(r.reviews_per_day, 1)}則" data-tip="${pointTip(CN[c] + " · " + s + "季", [ "日均 " + num(r.reviews_per_day, 1) + " 則", "總計 " + num(r.reviews) + " 則／" + num(r.days) + " 天", "評論發布量，不是入住量" ])}"></button>`;
    }).join("")}<label>${s}</label></div>`).join("")}</div><div class="xm-tiny-legend"><span><i></i>東京</span><span class="gold"><i></i>紐約</span><span>評論發布日均</span></div>`, "seasons")}\n${xmCard("旅客評論關注", state.season + "季", `<div class="xm-topic-list">${topics.map(t => `<button class="xm-topic-item" data-view="seasons"><span><i></i>${t.name}</span><b>${pct(t.share)}</b></button>`).join("")}</div><p class="xm-card-note">2023–2024 合併 · 詞彙提及非負評</p>`, "seasons")}\n${xmCard("年度房型結構", state.year + "年", xmMiniDonut(), "market")}\n</aside>`;
}

function xmRingArea(ring) {
    let sum = 0;
    for (let i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
    return sum / 2;
}

function xmCenter(feature) {
    const ring = feature.polygons.reduce((a, b) => Math.abs(xmRingArea(a)) > Math.abs(xmRingArea(b)) ? a : b);
    let area = 0, x = 0, y = 0;
    for (let i = 0; i < ring.length - 1; i++) {
        const cross = ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
        area += cross;
        x += (ring[i][0] + ring[i + 1][0]) * cross;
        y += (ring[i][1] + ring[i + 1][1]) * cross;
    }
    return Math.abs(area) > 1e-12 ? [ x / (3 * area), y / (3 * area) ] : [ ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length ];
}

function xmProjection(features, W, H, pad = {
    left: 35,
    right: 35,
    top: 25,
    bottom: 25
}) {
    const points = features.flatMap(f => f.polygons.flat()), minX = Math.min(...points.map(p => p[0])), maxX = Math.max(...points.map(p => p[0])), minY = Math.min(...points.map(p => p[1])), maxY = Math.max(...points.map(p => p[1])), cos = Math.cos((minY + maxY) / 2 * Math.PI / 180), scale = Math.min((W - pad.left - pad.right) / ((maxX - minX) * cos), (H - pad.top - pad.bottom) / (maxY - minY)), left = pad.left + (W - pad.left - pad.right - (maxX - minX) * cos * scale) / 2, top = pad.top + (H - pad.top - pad.bottom - (maxY - minY) * scale) / 2;
    return p => [ left + (p[0] - minX) * cos * scale, top + (maxY - p[1]) * scale ];
}

function xmPath(feature, project) {
    return feature.polygons.map(r => r.map((p, i) => (i ? "L" : "M") + project(p).map(n => n.toFixed(2)).join(",")).join("") + "Z").join(" ");
}

function xmThumb(city) {
    const features = D.maps[city].features, project = xmProjection(features, 110, 100, {
        left: 6,
        right: 6,
        top: 5,
        bottom: 5
    });
    return `<svg viewBox="0 0 110 100" aria-hidden="true">${features.map(f => `<path d="${xmPath(f, project)}" fill="#fffef8" stroke="#afc2a3" stroke-width=".45"/>`).join("")}</svg>`;
}

function xmMainMap() {
    const city = state.city, all = D.maps[city].features, features = city === "Tokyo" && xmState.scope === "wards" ? all.filter(f => f.name.endsWith(" Ku")) : all, project = xmProjection(features, 800, 700, {
        left: 40,
        right: 115,
        top: 95,
        bottom: 50
    }), stats = D.districtStats.filter(r => r.city === city && r.record_year === state.year), lookup = Object.fromEntries(stats.map(r => [ r.neighbourhood, r ])), ranked = features.map(f => ({
        feature: f,
        n: lookup[f.name]?.n || 0
    })).sort((a, b) => b.n - a.n), markers = ranked.slice(0, city === "Tokyo" ? 5 : 6), names = city === "Tokyo" ? ranked.slice(0, 25) : ranked.slice(0, 22);
    let svg = `<svg viewBox="0 0 800 700" role="img" aria-label="${CN[city]}${city === "Tokyo" && xmState.scope === "wards" ? "23區" : "本土區域"}代表房源分布互動地圖"><g opacity=".8">${all.map(f => `<path class="xm-context-path" d="${xmPath(f, project)}" transform="translate(-35 -8) scale(1.07)"/>`).join("")}</g><g id="xmMapRegion" transform="translate(${xmState.panX} ${xmState.panY}) translate(400 350) scale(${xmState.zoom}) translate(-400 -350)">`;
    features.forEach(f => {
        const r = lookup[f.name];
        svg += `<path class="xm-boundary ${xmState.selected === f.name ? "selected" : ""}" d="${xmPath(f, project)}" data-xm-area="${esc(f.name)}" data-tip="${pointTip(xmName(f.name), [ num(r?.n || 0) + " 筆房源觀測", r?.median_price != null ? "中位價 " + num(r.median_price) + (city === "Tokyo" ? " JPY" : " USD") : "缺有效價格", "按行政區彙總，不是精確房源位置" ])}" role="button" tabindex="0" aria-label="${esc(xmName(f.name))}，${num(r?.n || 0)}筆房源"/>`;
    });
    names.forEach(({feature: feature, n: n}, i) => {
        const [x, y] = project(xmCenter(feature));
        svg += `<text x="${x.toFixed(1)}" y="${(y - 7).toFixed(1)}" class="xm-map-label ${i < 6 ? "major" : ""}">${esc(xmName(feature.name))}</text>`;
    });
    markers.forEach(({feature: feature}, i) => {
        const [x, y] = project(xmCenter(feature));
        svg += `<g class="xm-marker ${i % 3 === 2 ? "gold" : ""}" transform="translate(${x.toFixed(1)} ${(y + 6).toFixed(1)})" data-xm-area="${esc(feature.name)}" role="button" tabindex="0" aria-label="查看${esc(xmName(feature.name))}房源"><circle class="pulse" r="10"/><circle class="marker-dot" r="8"/><path d="m-4 0 4-3 4 3m-7-1v5h6v-5m-4 5v-3h2v3"/></g>`;
    });
    return svg + "</g></svg>";
}

function xmSelection() {
    const r = D.districtStats.find(r => r.city === state.city && r.record_year === state.year && r.neighbourhood === xmState.selected);
    return r ? `<strong>${esc(xmName(xmState.selected))} · ${num(r.n)} 筆房源</strong>刊登中位價 ${r.median_price != null ? num(r.median_price) + (state.city === "Tokyo" ? " JPY" : " USD") : "缺有效價格"}` : `<strong>${CN[state.city]}${state.city === "Tokyo" && xmState.scope === "wards" ? "23區" : "本土區域"} · ${state.year}年</strong>點選區域查看房源；標記為區域彙總示意。`;
}

function xmCenterStage() {
    const other = state.city === "Tokyo" ? "New York City" : "Tokyo";
    return `<section class="xm-map-stage" aria-label="住宿資料地圖"><header class="xm-map-heading"><p>小羊組 ${CN[state.city]}住宿</p><h1>聖誕數據觀測</h1><small>CHRISTMAS STAY OBSERVATORY</small></header><div class="xm-legend"><div class="xm-legend-chip"><i></i>代表房源聚集區</div><div class="xm-legend-chip"><i class="gold"></i>${state.year}年度快照</div><div class="xm-map-actions"><button data-xm-action="sources" aria-label="資料來源">${icon("info")}</button><button data-xm-action="tour" aria-label="開始故事導覽">${icon("play")}</button><button data-xm-action="motion" aria-label="切換動態效果" aria-pressed="${xmState.motion}">雪景</button></div></div><div class="xm-snow" aria-hidden="true">${Array.from({
        length: 17
    }, (_, i) => `<i style="--left:${(i * 41 + 7) % 100}%;--duration:${13 + i % 5 * 3}s;--delay:-${i * 2.7}s"></i>`).join("")}</div><div class="xm-map-art" id="xmMapArt" tabindex="0" aria-label="地圖可拖曳與縮放">${xmMainMap()}</div><div class="xm-insets">${state.city === "Tokyo" ? `<button class="xm-inset" data-xm-scope="${xmState.scope === "wards" ? "all" : "wards"}"><span>${xmState.scope === "wards" ? "東京全域" : "東京23區"}</span>${xmThumb("Tokyo")}<small>切換範圍</small></button>` : ""}<button class="xm-inset" data-city="${other}"><span>${CN[other]}對照</span>${xmThumb(other)}<small>切換城市</small></button></div><div class="xm-map-zoom"><button data-xm-zoom="out" aria-label="縮小地圖">−</button><button data-xm-zoom="reset" aria-label="重設地圖">${icon("grid")}</button><button data-xm-zoom="in" aria-label="放大地圖">+</button></div><div class="xm-map-selection" id="xmSelection">${xmSelection()}</div></section>`;
}

function xmFooter() {
    return `<footer class="xm-footer"><div class="xm-footer-logo">${xmTree}<span>小羊組</span></div><div class="xm-footer-info"><div class="xm-footer-links"><button data-xm-action="sources">資料來源</button><button data-view="methods">分析方法</button><button data-xm-action="export">匯出資料</button><button data-xm-action="tour">報告導覽</button></div>Inside Airbnb · 東京與紐約 2023–2025<br>保留去重評論 ${num(D.audit.total)} 則；發布日期不等於入住日期。</div><div class="xm-footer-right"><b>資料時間已回補至 2025/12/31</b><br>代表快照刊登價不等於全年均價或成交價。</div></footer>`;
}

overview = function() {
    return `<div class="xm-dashboard">${xmLeft()}${xmCenterStage()}${xmRight()}</div>${xmFooter()}`;
};

const xmRenderBase = render;

render = function() {
    if (xmState.lastCity !== state.city) {
        xmState.zoom = 1;
        xmState.panX = 0;
        xmState.panY = 0;
        xmState.selected = null;
        xmState.lastCity = state.city;
    }
    xmRenderBase();
    $(".app").dataset.view = state.view;
    $(".app").classList.toggle("motion-off", !xmState.motion);
};

function xmTransform() {
    const g = $("#xmMapRegion");
    if (g) g.setAttribute("transform", `translate(${xmState.panX} ${xmState.panY}) translate(400 350) scale(${xmState.zoom}) translate(-400 -350)`);
}

document.addEventListener("change", e => {
    if (e.target.id === "xmYear") {
        state.year = +e.target.value;
        state.month = null;
        render();
    }
});

document.addEventListener("click", e => {
    if (xmState.dragging) return;
    const region = e.target.closest("[data-xm-area]");
    if (region) {
        xmState.selected = region.dataset.xmArea;
        $$(".xm-boundary").forEach(p => p.classList.toggle("selected", p.dataset.xmArea === xmState.selected));
        $("#xmSelection").innerHTML = xmSelection();
        return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.xmScope) {
        xmState.scope = b.dataset.xmScope;
        xmState.zoom = 1;
        xmState.panX = 0;
        xmState.panY = 0;
        xmState.selected = null;
        render();
        return;
    }
    if (b.dataset.xmZoom) {
        if (b.dataset.xmZoom === "reset") {
            xmState.zoom = 1;
            xmState.panX = 0;
            xmState.panY = 0;
        } else xmState.zoom = Math.max(.8, Math.min(2.5, xmState.zoom + (b.dataset.xmZoom === "in" ? .2 : -.2)));
        xmTransform();
        return;
    }
    if (b.dataset.xmSeason) {
        state.season = b.dataset.xmSeason;
        state.city = b.dataset.xmCity;
        go("seasons");
        return;
    }
    switch (b.dataset.xmAction) {
      case "sources":
        showSources();
        break;

      case "tour":
        state.tour = 0;
        renderTour();
        break;

      case "export":
        csvDownload();
        break;

      case "motion":
        xmState.motion = !xmState.motion;
        $(".app").classList.toggle("motion-off", !xmState.motion);
        b.setAttribute("aria-pressed", xmState.motion);
        break;
    }
});

let xmDrag = null;

document.addEventListener("pointerdown", e => {
    const canvas = e.target.closest("#xmMapArt");
    if (!canvas || e.button !== 0) return;
    xmDrag = {
        x: e.clientX,
        y: e.clientY,
        panX: xmState.panX,
        panY: xmState.panY,
        width: canvas.getBoundingClientRect().width,
        pointer: e.pointerId
    };
    xmState.dragging = false;
});

document.addEventListener("pointermove", e => {
    if (!xmDrag) return;
    const dx = e.clientX - xmDrag.x, dy = e.clientY - xmDrag.y;
    if (Math.hypot(dx, dy) > 5) xmState.dragging = true;
    if (xmState.dragging) {
        const unit = 800 / xmDrag.width;
        xmState.panX = Math.max(-350, Math.min(350, xmDrag.panX + dx * unit));
        xmState.panY = Math.max(-300, Math.min(300, xmDrag.panY + dy * unit));
        xmTransform();
    }
});

document.addEventListener("pointerup", () => {
    xmDrag = null;
    if (xmState.dragging) setTimeout(() => xmState.dragging = false, 0);
});

document.addEventListener("pointercancel", () => {
    xmDrag = null;
    xmState.dragging = false;
});

document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-xm-area]")) {
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent("click", {
            bubbles: true
        }));
    }
});

const apState = {
    christmas: "reviews",
    market: "overview",
    relations: "graph",
    methods: "process",
    countMode: "daily",
    seasonMetric: "review_activity_index",
    years: [ 2023, 2024, 2025 ],
    event: 0,
    topic: "溫度設備",
    districtQuery: "",
    districtSort: "count",
    districtPage: 0,
    nights: 3,
    sourceQuery: "",
    nodeQuery: "",
    query: "annual",
    step: 0
};

const AP_COLORS = [ "#4c7849", "#8ba56d", "#bca066" ];

function apHero(title, copy) {
    return `<header class="ap-hero"><div><h1>${title}</h1><p>${copy}</p></div><div class="ap-hero-art">${xmTree}</div></header>`;
}

function apControls(note = "2023–2025 評論已涵蓋至 12/31") {
    return `<div class="ap-toolbar"><div class="ap-controls"><div class="seg" aria-label="分析城市">${CITIES.map(c => `<button data-city="${c}" class="${state.city === c ? "active" : ""}" aria-pressed="${state.city === c}">${CN[c]}</button>`).join("")}</div><div class="select-wrap"><select data-ap-year aria-label="分析年份">${[ 2023, 2024, 2025 ].map(y => `<option ${y === state.year ? "selected" : ""} value="${y}">${y} 年度</option>`).join("")}</select></div><button class="btn" data-ap-action="export">${icon("download")}匯出資料</button><button class="btn" data-ap-action="explain">${icon("info")}如何計算</button></div><div class="ap-period"><i></i>${note}</div></div>`;
}

function apTabs(group, items) {
    return `<nav class="ap-tabs" aria-label="${group}分析頁籤">${items.map(([id, label]) => `<button data-ap-tab="${id}" data-ap-group="${group}" class="${apState[group] === id ? "active" : ""}" aria-selected="${apState[group] === id}">${label}</button>`).join("")}</nav>`;
}

function apCard(title, desc, body, tools = "", extra = "") {
    return `<article class="ap-card ${extra}"><header class="ap-card-head"><div><h2>${title}</h2><p>${desc}</p></div>${tools}</header>${body}</article>`;
}

function apStat(label, value, unit, copy, style = "") {
    return `<article class="ap-stat ${style}"><div class="ap-stat-label">${label}</div><strong>${value}<small>${unit}</small></strong><p>${copy}</p></article>`;
}

function apPage(content) {
    return `<div class="ap-page">${content}</div>${xmFooter()}`;
}

function apSmallTable(headers, rows) {
    return `<div class="table-scroll"><table class="ap-mini-table"><thead><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function apPeriodBars(r) {
    const values = apState.countMode === "daily" ? [ r.nov_daily, r.dec_daily ] : [ r.nov_reviews, r.dec_reviews ], max = Math.max(...values) * 1.12;
    return `<div>${values.map((v, i) => `<div class="ap-compare-row ${i === 0 ? "before" : ""}"><label>${i ? "十二月" : "十一月"}</label><div class="ap-compare-bar"><i style="width:${v / max * 100}%" tabindex="0" data-tip="${pointTip((i ? "十二月" : "十一月") + "評論發布量", [ num(v, apState.countMode === "daily" ? 1 : 0) + (apState.countMode === "daily" ? " 則／日" : " 則"), i ? "31天" : "30天" ])}"></i></div><strong>${num(v, apState.countMode === "daily" ? 1 : 0)}</strong></div>`).join("")}</div>`;
}

function apChristmasReviews() {
    const r = D.december.find(r => r.city === state.city && r.record_year === state.year);
    return `<div class="ap-stats">${apStat("十二月相對十一月", sign(r.dec_vs_nov_daily_pct), "日均變化", CN[state.city] + " · " + state.year + "年", r.dec_vs_nov_daily_pct < 0 ? "red" : "")}${apStat("十二月日均評論", num(r.dec_daily, 1), "則／日", num(r.dec_reviews) + " 則保留評論 ÷ 31天")}${apStat("觀測月份", "11 月 × 12 月", "", "先校正30／31天，避免直接比總量。", "gold")}</div><div class="ap-grid">${apCard("聖誕月，評論是否比較熱？", CN[state.city] + " · " + state.year + "年評論發布", apPeriodBars(r) + `<div class="ap-note">${apState.countMode === "daily" ? "日均是本研究的跨月比較指標。" : "總量只供觀察；十一月與十二月天數不同，結論仍以日均為準。"}評論發布不是實際入住日期。</div>`, `<div class="small-seg"><button data-ap-count="daily" class="${apState.countMode === "daily" ? "active" : ""}">日均</button><button data-ap-count="total" class="${apState.countMode === "total" ? "active" : ""}">總量</button></div>`)}${apCard("把三年放在一起", "點選年份可同步切換整頁指標", `<div class="ap-big-story">${state.city === "Tokyo" ? "三年十二月的日均評論<br>都低於十一月。" : "同樣是十二月，<br>每年的方向也不同。"}</div>${apSmallTable([ "年份", "十二月日均", "相對十一月" ], D.december.filter(x => x.city === state.city).map(x => [ `<button data-setyear="${x.record_year}">${x.record_year}</button>`, num(x.dec_daily, 1), sign(x.dec_vs_nov_daily_pct) ]))}<div class="ap-note">這是保留評論的描述差異，不能直接歸因於聖誕節或旅客需求。</div>`)}</div><div class="ap-grid equal">${apCard("兩座城市，同一個十二月", state.year + "年 · 相對十一月的日均變化", decChart())}${apCard("接著，看看價格與內容", "從活動量延伸到住宿選擇", `<p class="ap-copy">評論量回答「發布活動有多熱」，文字內容則提供旅客關注的線索。每日價格部分，保留資料較足的東京2023作深入個案。</p><div class="ap-inline-actions"><button data-ap-tab="quotes" data-ap-group="christmas">探索東京節慶報價</button><button data-ap-tab="text" data-ap-group="christmas">探索評論主題</button></div><div class="ap-note"><b>資料已回補</b><br>後續2026快照只用來補足2023–2025的評論發布期間，不混入2026房源價格。</div>`)}</div>`;
}

function apChristmasQuotes() {
    const r = D.cases[apState.event], category = [ [ "increase_share", "報價較高", "#698b54" ], [ "unchanged_share", "基本持平", "#dce6cd" ], [ "decrease_share", "報價較低", "#bd9f67" ] ];
    return `<div class="ap-event-cards">${D.cases.map((e, i) => `<button class="ap-event ${i === apState.event ? "active" : ""}" data-ap-event="${i}"><i>${[ "✦", "☼", "❋" ][i]}</i><strong>${e.event}</strong><span>${e.start}${e.start !== e.end ? " — " + e.end : ""}</span></button>`).join("")}</div><div class="ap-stats">${apStat("完整同房源配對", num(r.n), "筆", "固定東京2023-06-29快照")}${apStat("報價較高的房源", pct(r.increase_share), "", r.event + " vs 前兩週相同星期")}${apStat("個別漲跌率中位數", num(r.median_change_pct, 0), "%", "中位數為零，仍可能有部分房源變動。", "gold")}</div><div class="ap-grid">${apCard("同一批房源，報價如何分布？", "東京2023固定個案 · 不套用其他城市／年份", `<div class="ap-case-stack">${category.map(([k, label, color]) => `<button style="width:${r[k] * 100}%;background:${color};color:${k === "unchanged_share" ? "#91a57d" : "#fffef8"}" data-ap-case-detail="${k}" data-tip="${pointTip(label, [ pct(r[k]), "判斷門檻：漲跌率正負0.01百分點" ])}">${r[k] > .05 ? pct(r[k]) : ""}<span>${r[k] > .12 ? label : ""}</span></button>`).join("")}</div><div class="legend">${category.map(([k, label, color]) => `<span><i class="dot" style="background:${color}"></i>${label} ${pct(r[k])}</span>`).join("")}</div><div class="ap-timeline"><div><span>對照期間 · 往前14天</span><strong>${r.baseline_start} — ${r.baseline_end}</strong></div><div><span>活動觀察窗</span><strong>${r.start} — ${r.end}</strong></div></div><div class="ap-note">移入或點選色塊查看定義。所有觀察窗都來自同一份較早快照的遠期刊登報價。</div>`)}${apCard("這個案例能告訴我們什麼？", "先保留比較條件，再解讀差異", `<div class="ap-big-story">${pct(r.increase_share)} 的房源<br>在活動期間報價較高。</div><p class="ap-copy">活動期與對照期都完整有價格才納入，並比較同一間房源的期間價格中位數。</p><div class="ap-key"><span>城市／年份</span><strong>東京／2023</strong></div><div class="ap-key"><span>使用快照</span><strong>${r.snapshot}</strong></div><div class="ap-note">不是成交價，也不是節慶造成的因果效果。活動天數不同，不把三個比例排成影響力名次。</div><div class="ap-inline-actions" style="margin-top:13px"><button data-ap-action="case-method">查看配對公式</button></div>`)}</div>`;
}

function apTopicPeriods() {
    return [ "十二月", "其他月份" ].map(period => {
        const rows = D.topics.filter(r => r.city === state.city && r.record_year === state.year && (period === "十二月" ? r.month_num === 12 : r.month_num !== 12)), n = rows.reduce((s, r) => s + r.text_reviews, 0), mentions = rows.reduce((s, r) => s + r[apState.topic], 0);
        return {
            period: period,
            n: n,
            mentions: mentions,
            share: mentions / n
        };
    });
}

function apChristmasText() {
    const groups = apTopicPeriods(), max = Math.max(...groups.map(g => g.share), .01) * 1.2;
    return `<div class="ap-topic-chips">${TOPICS.map(t => `<button data-ap-topic="${t}" class="${t === apState.topic ? "active" : ""}">${t}</button>`).join("")}</div><div class="ap-stats">${apStat("十二月提及比例", pct(groups[0].share), "", apState.topic + " · " + CN[state.city] + " " + state.year)}${apStat("其他月份提及比例", pct(groups[1].share), "", "按文字評論數加權，不平均每月百分比。", "gold")}${apStat("兩組差距", sign((groups[0].share - groups[1].share) * 100).replace("%", ""), "百分點", "只是描述差異，尚未進行顯著性或因果推論。")}</div><div class="ap-grid">${apCard("同一個主題，十二月提及得更多嗎？", apState.topic + " · " + state.year + "年互動探索", `<div>${groups.map((g, i) => `<div class="ap-compare-row ${i ? "before" : ""}"><label>${g.period}</label><div class="ap-compare-bar"><i style="width:${g.share / max * 100}%" data-tip="${pointTip(g.period, [ pct(g.share), num(g.mentions) + " 則提及／" + num(g.n) + " 則文字評論" ])}"></i></div><strong>${pct(g.share)}</strong></div>`).join("")}</div>${apSmallTable([ "期間", "含主題詞評論", "文字評論分母" ], groups.map(g => [ g.period, num(g.mentions), num(g.n) ]))}<div class="ap-note">互動探索依所選年份重算；正式報告的內容示例固定合併2023–2024。兩者母體不同，圖表已分開標示。</div>`)}${apCard("提及，不等於抱怨", "這裡是固定詞彙篩選，不是NVIDIA情緒結果", `<div class="ap-big-story">「${apState.topic}」<br>是值得追問的線索。</div><p class="ap-copy">例如「很安靜」與「隔音不好」都可能提到噪音主題；「天氣冷」也不代表暖氣故障。</p><div class="ap-key"><span>目前方法</span><strong>英／中／日詞典</strong></div><div class="ap-key"><span>一則可提多主題</span><strong>是</strong></div><div class="ap-key"><span>NVIDIA API已執行</span><strong>否</strong></div><div class="ap-note">語意搜尋與逐主題情緒程式放在第3份Notebook，由老師使用自己的金鑰啟用。</div>`)}</div>`;
}

christmas = function() {
    return apPage(apHero("聖誕月，一定比較熱鬧嗎？", "從評論發布活動出發，接著探索東京的節慶報價，以及不同時間旅客談論的住宿主題。") + (apState.christmas === "quotes" ? '<div class="ap-toolbar"><span class="ap-chip">固定個案 · 東京2023 · 同快照配對</span><div class="ap-inline-actions"><button data-ap-action="export">匯出目前案例</button><button data-ap-action="case-method">配對方法</button></div></div>' : apControls()) + apTabs("christmas", [ [ "reviews", "聖誕月評論" ], [ "quotes", "東京節慶報價" ], [ "text", "評論內容探索" ] ]) + {
        reviews: apChristmasReviews,
        quotes: apChristmasQuotes,
        text: apChristmasText
    }[apState.christmas]());
};

function apSeasonChart() {
    const series = apState.years.map(y => ({
        name: String(y),
        color: AP_COLORS[y - 2023],
        active: y === state.year,
        points: months(state.city, y).map(r => ({
            value: r[apState.seasonMetric],
            tip: [ num(r[apState.seasonMetric], 1) + (apState.seasonMetric === "reviews_per_day" ? " 則／日" : " 指數"), num(r.reviews) + " 則評論", "點選可查看該月份與季節" ]
        }))
    }));
    let svg = lineChart(series, {
        index: apState.seasonMetric === "review_activity_index",
        height: 280,
        highlight: state.month === null ? null : state.month - 1
    });
    let index = 0;
    svg = svg.replace(/r="13" fill="transparent" tabindex="0"/g, () => {
        const y = apState.years[Math.floor(index / 12)], m = index++ % 12 + 1;
        return `r="13" fill="transparent" tabindex="0" data-ap-month="${m}" data-ap-recordyear="${y}"`;
    });
    return svg;
}

seasons = function() {
    const rows = D.seasonal.filter(r => r.city === state.city && r.record_year === state.year), m = state.month ? months().find(r => r.month_num === state.month) : null, season = rows.find(r => r.season === state.season);
    return apPage(apHero("如果，換個季節出發呢？", "把月份天數與城市規模校正到同一尺度，再探索四季的評論節奏與住宿關注。") + apControls() + `<div class="ap-season-switch">${SEASONS.map((s, i) => {
        const r = rows.find(r => r.season === s);
        return `<button data-season="${s}" class="${s === state.season ? "active" : ""}"><i>${[ "❋", "☼", "❧", "❄" ][i]}</i><span>${s}季日均評論</span><strong>${num(r.reviews_per_day, 1)}</strong><small>${num(r.reviews)} 則／${num(r.days)} 天</small></button>`;
    }).join("")}</div><div class="ap-grid">${apCard("每一年，都有一樣的季節高峰嗎？", CN[state.city] + " · 點選折線上的月份，查看內容線索", `<div class="chart">${apSeasonChart()}</div><div class="ap-year-toggles">${[ 2023, 2024, 2025 ].map(y => `<button data-ap-toggle-year="${y}" class="${apState.years.includes(y) ? "active" : ""}" aria-pressed="${apState.years.includes(y)}"><i class="dot" style="display:inline-block;width:6px;height:6px;border-radius:50%;margin-right:6px;background:${AP_COLORS[y - 2023]}"></i>${y}</button>`).join("")}</div><div class="ap-note">活動指數＝該月日均／同城同年完整月份加權日均×100。冬季為同一曆年1、2、12月，並非連續跨年冬季。</div>`, `<div class="small-seg"><button data-ap-season-metric="review_activity_index" class="${apState.seasonMetric === "review_activity_index" ? "active" : ""}">指數</button><button data-ap-season-metric="reviews_per_day" class="${apState.seasonMetric === "reviews_per_day" ? "active" : ""}">日均</button></div>`)}${apCard(m ? "你選擇的月份" : "你選擇的季節", CN[state.city] + " · " + state.year + "年", `<div class="ap-month-focus"><strong>${m ? m.month_num + "月" : state.season + "季"}</strong><span>${m ? seasonOf(m.month_num) + "季" : "季節觀察"}</span><p>日均評論 <b>${num(m ? m.reviews_per_day : season.reviews_per_day, 1)}</b> 則<br>總量 ${num(m ? m.reviews : season.reviews)} 則／${num(m ? m.days_in_month : season.days)}天</p></div><p class="ap-season-copy">這是評論發布的節奏，可能受發布延遲、保留房源與樣本變化影響，不能直接稱為訂房旺季。</p><div class="ap-inline-actions"><button data-ap-clear-month>回到季節</button><button data-ap-action="export">匯出所選範圍</button></div>`)}</div><div class="ap-grid equal">${apCard(state.season + "季，旅客在談什麼？", CN[state.city] + " · 2023–2024合併；六類主題可重複提及", topicBars() + `<div class="ap-note">主題詞是關注線索，不是負評率。選擇上方季節可連動這張圖。</div>`)}${apCard("冬季的溫度設備關注", "2023–2024合併 · 點選季節連動內容", `<div class="chart">${temperatureChart()}</div><div class="ap-note">詞典含cold／warm等天氣用語；是否在說設備、正面或負面，仍需語意與原文核對。</div>`)}</div>`);
};

function apDistrictRows() {
    const query = apState.districtQuery.toLowerCase();
    let rows = D.districtStats.filter(r => r.city === state.city && r.record_year === state.year && [ xmName(r.neighbourhood) || "未提供區域", String(r.neighbourhood ?? "") ].join(" ").toLowerCase().includes(query));
    rows = rows.slice();
    if (apState.districtSort === "price") rows.sort((a, b) => (b.median_price ?? -1) - (a.median_price ?? -1)); else if (apState.districtSort === "name") rows.sort((a, b) => String(a.neighbourhood ?? "").localeCompare(String(b.neighbourhood ?? ""))); else rows.sort((a, b) => b.n - a.n);
    return rows;
}

function apDistrictTable() {
    const rows = apDistrictRows(), page = Math.min(apState.districtPage, Math.max(0, Math.ceil(rows.length / 8) - 1));
    return `<div class="ap-search-summary">共 ${rows.length} 個符合條件的區域 · ${CN[state.city]} ${state.year}</div>${rows.length ? apSmallTable([ "區域", "房源觀測", "刊登中位價" ], rows.slice(page * 8, page * 8 + 8).map(r => [ esc(xmName(r.neighbourhood)), num(r.n), r.median_price == null ? "缺有效價格" : num(r.median_price) + (state.city === "Tokyo" ? " JPY" : " USD") ])) : '<div class="ap-empty">沒有符合的區域，請調整搜尋。</div>'}<div class="ap-pager"><button data-ap-page="prev" ${page === 0 ? "disabled" : ""}>上一頁</button><span>${page + 1} / ${Math.max(1, Math.ceil(rows.length / 8))}</span><button data-ap-page="next" ${(page + 1) * 8 >= rows.length ? "disabled" : ""}>下一頁</button></div>`;
}

function apBudget() {
    const a = annual();
    return `<div class="ap-key"><span>${CN[state.city]}代表刊登中位價</span><strong>${money(a)} ${a.currency}</strong></div><div class="ap-budget" id="apBudgetValue">${a.currency === "JPY" ? "¥" : "$"}${num(a.median_price * apState.nights, Number.isInteger(a.median_price * apState.nights) ? 0 : 1)}<small>${apState.nights} 晚</small></div><input class="ap-range" id="apNights" type="range" min="1" max="14" step="1" value="${apState.nights}" aria-label="住宿晚數"><div class="ap-budget-days"><span>1晚</span><span>14晚</span></div><div class="ap-note">只是「代表快照中位價 × 晚數」的情境估算，未含清潔費、稅、平台費，不是實際入住報價或預測模型。</div>`;
}

market = function() {
    const a = annual(), p = D.panel.find(r => r.city === state.city), ref25 = annual(state.city, 2025);
    let main = "";
    if (apState.market === "overview") main = `<div class="ap-stats">${apStat("代表快照刊登中位價", money(a), a.currency, "快照 " + a.snapshot)}${apStat("相對2023代表快照", sign(a.change_vs_2023_pct), "", "各城市各自計算，不直接混比幣值。", "gold")}${apStat("累積評分中位數", num(a.median_rating, 2), "/5", num(a.rated_n) + " 間已評分房源")}</div><div class="ap-grid">${apCard("基礎價位，三年如何變化？", "各城2023代表快照中位價＝100", `<div class="chart">${priceLines()}</div><div class="legend"><span><i class="dot" style="background:${COL.Tokyo}"></i>東京</span><span><i class="dot" style="background:${COL["New York City"]}"></i>紐約</span></div><div class="ap-note">快照月份與房源組成不同，是代表樣本變化，不是全年均價或全市場年漲幅。移入資料點查看原幣別與日期。</div>`)}${apCard("先選一種住宿方式", CN[state.city] + " · " + state.year + "年代表快照供給結構", xmMiniDonut() + `<div class="ap-key"><span>全房源觀測</span><strong>${num(a.n)}</strong></div><div class="ap-key"><span>有有效價格</span><strong>${num(a.priced_n)}</strong></div><div class="ap-note">供給比例含缺價格房源，不代表旅客實際訂房偏好。</div>`)}</div>`; else if (apState.market === "districts") main = `<div class="ap-grid">${apCard("把城市拆成不同區域", "搜尋英文或中文區名，切換排序並匯出篩選結果", `<div class="ap-table-tools"><input class="ap-field" id="apDistrictSearch" placeholder="搜尋區域，例如新宿、Shinjuku" aria-label="搜尋住宿區域" value="${esc(apState.districtQuery)}"><select id="apDistrictSort" aria-label="區域排序"><option value="count" ${apState.districtSort === "count" ? "selected" : ""}>房源數由多到少</option><option value="price" ${apState.districtSort === "price" ? "selected" : ""}>刊登價由高到低</option><option value="name" ${apState.districtSort === "name" ? "selected" : ""}>區域名稱</option></select><button class="btn" data-ap-action="export-districts">匯出篩選結果</button></div><div id="apDistrictTable">${apDistrictTable()}</div>`)}${apCard("規劃幾晚的住宿預算？", "拖曳晚數，查看同幣別的簡單估算", apBudget())}</div>`; else main = `<div class="ap-grid equal">${apCard("滿分背後，有多少則評論？", CN[state.city] + " · " + state.year + "年代表快照已評分房源", `<div class="chart">${ratingsChart()}</div><div class="ap-note">顯示各評論量組中，累積評分為5分的房源比例；不是每則評論星數，也不能由此指稱造假。</div>`)}${apCard("換成同一間房源，價格變化一樣嗎？", "固定比較2025相對2023，不套用上方年份", `<div class="ap-key"><span>代表快照中位價變化</span><strong>${sign(ref25.change_vs_2023_pct)}</strong></div><div class="ap-key"><span>同房源個別漲跌率中位數</span><strong>${sign(p.median_individual_change_pct)}</strong></div><div class="ap-month-focus"><strong>${num(p.n)}</strong><span>三年同房源</span><p>固定房型、人數與幣別；仍有房源留存及快照月份差異。</p></div><div class="ap-note">兩個指標的母體與算法不同，不能當成房源組成效果的分解。</div>`)}</div>`;
    return apPage(apHero("選城市，也是在選一種住宿方式", "比較代表快照價位、房型與區域，再把評分和評論量一起放進選房考量。") + apControls("價格保留JPY／USD原幣別") + apTabs("market", [ [ "overview", "價位與房型" ], [ "districts", "區域與預算探索" ], [ "ratings", "評分與同房源比較" ] ]) + main);
};

const AP_FIELD_INFO = {
    price_local: "原幣別的有效刊登價格；正數有限值，其餘保留缺值。",
    rating: "房源累積評分，範圍1–5，不是單則評論星數。",
    review_count: "房源累積評論數，不是該日或該季新增評論。",
    snapshot_id: "來源快照版本鍵，與評論發布日期及住宿日期分開。",
    listing_id: "房源識別碼，以文字保存以免長整數精度遺失。",
    review_id: "評論識別碼，搭配城市鍵去重。",
    reviews: "該城市年月的保留去重評論發布筆數。",
    comments: "公開評論文字，樣本不含評論者姓名與帳號。",
    sample_weight: "分層母體文字評論數除以實際樣本數。",
    potentially_incomplete: "月份結束晚於來源載體觀測範圍時的截尾標記。",
    source_url: "固定版本原始資料來源網址。",
    source_sha256: "原始下載檔的SHA256，用來檢查來源檔一致性。"
};

nodeDetail = function() {
    const n = state.node, t = D.schema[n], meta = NODE_META[n];
    return `<div class="ap-node-heading"><strong>${meta[0]}</strong><span class="ap-chip">核心表</span></div><div class="ap-node-code">core.${n}</div><div class="ap-node-count">${num(t.rows)}<span>筆資料</span></div><p class="ap-copy">${meta[1]}</p><div class="ap-filter-note">欄位 · 點選查看型態與定義（深色為主鍵）</div><div class="ap-column-tags">${t.columns.map(c => `<button class="${t.primary_key.includes(c.name) ? "pk" : ""}" data-ap-field="${esc(c.name)}">${esc(c.name)}</button>`).join("")}</div><div class="ap-filter-note" style="margin-top:21px">外鍵關聯</div>${t.foreign_keys.length ? t.foreign_keys.map(f => {
        const to = f.match(/REFERENCES core\.(\w+)/)?.[1];
        return `<button class="ap-foreign-link" ${to ? 'data-node="' + to + '"' : ""}>${esc(f)}</button>`;
    }).join("") : '<div class="ap-note">此維度表由其他表透過外鍵引用。</div>'}`;
};

function apSql() {
    const y = state.year;
    if (apState.query === "reviews") return {
        sql: `SELECT c.city, m.record_year, SUM(m.reviews) AS retained_reviews\nFROM core.review_monthly m\nJOIN core.city c USING (city_id)\nWHERE m.record_year = ${y}\nGROUP BY c.city, m.record_year;`,
        headers: [ "城市", "評論發布年", "保留評論" ],
        rows: CITIES.map(c => [ CN[c], y, num(months(c).reduce((s, r) => s + r.reviews, 0)) ])
    };
    if (apState.query === "cases") return {
        sql: "SELECT e.name, COUNT(*) AS paired_listings,\n  MEDIAN((q.event_price/q.baseline_price-1)*100) AS median_change_pct\nFROM core.quote_pair q JOIN core.event e USING (event_id)\nGROUP BY e.name;",
        headers: [ "東京2023個案", "同房源配對", "中位變化" ],
        rows: D.cases.map(r => [ r.event, num(r.n), num(r.median_change_pct) + "%" ])
    };
    return {
        sql: `SELECT city, record_year, COUNT(*) AS listing_observations,\n  MEDIAN(price_local) AS median_listing_price\nFROM analysis.reference_listings\nWHERE record_year = ${y}\nGROUP BY city, record_year;`,
        headers: [ "城市", "快照年", "房源觀測", "刊登中位價" ],
        rows: CITIES.map(c => {
            const r = annual(c);
            return [ CN[c], y, num(r.n), money(r) + " " + r.currency ];
        })
    };
}

relations = function() {
    let content;
    if (apState.relations === "sql") {
        const q = apSql();
        content = `<div class="ap-grid">${apCard("SQL查詢，與分析結果對照", "離線查詢範例與已計算的對照結果", `<div class="ap-query-options">${[ [ "annual", "年度房源" ], [ "reviews", "年度評論" ], [ "cases", "東京配對案例" ] ].map(([id, label]) => `<button data-ap-query="${id}" class="${apState.query === id ? "active" : ""}">${label}</button>`).join("")}</div><pre class="ap-sql">${esc(q.sql)}</pre><button class="btn" data-ap-action="download-sql">下載這段SQL</button>`)}${apCard("相同查詢口徑的結果", "由已核對的DuckDB資料預先輸出", apSmallTable(q.headers, q.rows) + `<div class="ap-note">可下載專案DuckDB，在SQL工具或第2份Notebook執行相同查詢。</div>`)}</div>`;
    } else {
        const catalog = apState.relations === "catalog";
        content = `<div class="ap-grid wide">${apCard(catalog ? "核心資料表目錄" : "從來源，走到可以分析的觀測值", catalog ? "選取資料表查看欄位、主鍵與外鍵" : "點選節點或搜尋資料表，右側詳情同步更新", `<input class="ap-field" id="apNodeSearch" placeholder="搜尋資料表或中文名稱" aria-label="搜尋資料表" value="${esc(apState.nodeQuery)}"><div class="ap-node-suggestions" id="apNodeSuggestions"></div>${catalog ? `<div id="apCatalogTable">${apCatalog()}</div>` : `<div class="ap-network" style="margin-top:16px">${schemaGraph()}</div>`}`, catalog ? "" : `<button class="btn" id="flowBtn">${state.flow ? "暫停連線" : "播放連線"}</button>`)}${apCard("選取的資料表", "真實筆數與資料庫定義", `<div id="nodeDetail">${nodeDetail()}</div>`)}</div>`;
    }
    return apPage(apHero("把分散的資料，接成一個故事", "以真實的主鍵、外鍵與核心表格，理解房源、評論、來源與東京節慶配對之間的關係。") + apControls("關聯線代表主外鍵，不是統計相關係數") + apTabs("relations", [ [ "graph", "互動關聯圖" ], [ "catalog", "資料表與欄位" ], [ "sql", "SQL與結果對照" ] ]) + content);
};

function apCatalog() {
    const q = apState.nodeQuery.toLowerCase(), entries = Object.entries(D.schema).filter(([n, t]) => !q || (n + " " + NODE_META[n][0]).toLowerCase().includes(q));
    return apSmallTable([ "資料表", "用途", "筆數" ], entries.map(([n, t]) => [ `<button data-node="${n}">${n}</button>`, NODE_META[n][0], num(t.rows) ]));
}

const AP_STEPS = [ [ "doc", "固定來源", "URL × SHA256", "保留每份來源檔的版本、網址與雜湊，區分快照日期、評論發布日期與住宿日期。2026後續評論載體只用來補足2023–2025發布紀錄。", "03_處理後資料/00_原始來源連結與清理紀錄.csv" ], [ "grid", "資料清理", "型態 × 去重", "ID使用文字；價格只接受正數有限值、累積評分保留1–5；缺值不填零。隔離晚於來源快照的評論觀測，再依城市＋評論ID合併去重。", "01_資料清理與建庫.ipynb" ], [ "nodes", "關聯式建庫", "主鍵 × 外鍵", "城市、快照、來源、房型、房東與行政區分表，房源觀測、月評論與個案配對以鍵值連接。小型專案DB保留報告所需資料。", "02_正規化資料庫/Fri-大數據Final_專案繳交版.duckdb" ], [ "chart", "SQL與指標", "DuckDB × Pandas", "SQL選定母體、配對與彙總；Pandas校正月份天數、建立活動指數與同房源比較。依資料覆蓋範圍決定能說到哪裡。", "02_分析圖表與報告.ipynb" ], [ "sun", "圖表與解讀", "靜態 × 互動", "Matplotlib、Seaborn與Plotly重現報告。網頁讀取相同來源的彙總；語意與逐主題情緒程式另提供老師自行啟用。", "03_NVIDIA語意分析_選用.ipynb" ] ];

function apSources() {
    const all = [ ...D.referenceSources.map(r => ({
        ...r,
        kind: "房源代表快照"
    })), ...(D.reviewCarrierSources || []).map(r => ({
        ...r,
        kind: "評論回補載體"
    })) ], q = apState.sourceQuery.toLowerCase(), rows = all.filter(r => !q || (CN[r.city] + " " + r.city + " " + r.snapshot + " " + r.kind).toLowerCase().includes(q));
    return apSmallTable([ "城市", "快照版本", "用途", "來源" ], rows.map(r => [ CN[r.city], r.snapshot, r.kind, `<a href="${esc(r.source_url)}" target="_blank" rel="noopener">原始檔案</a>` ]));
}

methods = function() {
    let content;
    if (apState.methods === "sources") content = `<div class="ap-grid">${apCard("固定版本來源", "搜尋城市、年份或用途；2026只用於評論回補", `<input class="ap-field" id="apSourceSearch" placeholder="搜尋東京、2025、評論回補…" aria-label="搜尋來源版本" value="${esc(apState.sourceQuery)}"><div id="apSourcesTable">${apSources()}</div><div class="ap-note">完整來源清單、SHA256與清理筆數另附於繳交包。舊版本房源檔可能由固定GitHub鏡像保存，已保留實際網址。</div>`)}${apCard("資料檔與程式各自保存", "一般查看網頁，不需要API金鑰", `${D.files.databaseUrl ? `<a class="ap-download" href="${esc(D.files.databaseUrl)}" download><div><strong>正規化專案DuckDB</strong><small>約45.6MB · 代表房源、月統計與480則文字樣本</small></div>${icon("download")}</a>` : "<div class=\"ap-note\">完整資料庫與逐筆評論另存研究專案。本網頁提供互動圖表、彙總 CSV 匯出與來源核對。</div>"}${D.files.fullReviewsUrl ? `<a class="ap-download" href="${esc(D.files.fullReviewsUrl)}" download><div><strong>全部保留評論Parquet</strong><small>${num(D.audit.total)}則 · 約144.7MB</small></div>${icon("download")}</a>` : '<div class="ap-note">完整逐筆評論另存研究專案；本網頁提供彙總圖表與 CSV 匯出。</div>'}<a class="ap-download" href="data/資料完整性回補核對.json" download><div><strong>回補來源與完整性核對</strong><small>JSON · 來源雜湊與新舊筆數</small></div>${icon("download")}</a><div class="ap-note">完整評論檔不含評論者姓名與帳號；保留評論不是全市場普查。</div>`)}</div>`; else if (apState.methods === "coverage") content = `<div class="ap-stats">${apStat("回補後保留評論", num(D.audit.total), "則", "原母體 " + num(D.audit.old_total) + " 則")}${apStat("本次新增去重評論", "+" + num(D.audit.added_total), "則", "只保留2023–2025發布年份。", "gold")}${apStat("城市 × 年份 × 月份", "72 / 72", "", "兩城均涵蓋至2025/12/31。")}</div><div class="ap-grid equal">${apCard("六個城市年度，實際觀測到幾天？", "日期皆有保留評論，不代表全市場評論一筆不漏", apSmallTable([ "城市", "發布年", "觀測天數", "最後發布日" ], D.audit.observed_dates.map(r => [ CN[r.city], r.record_year, num(r.observed_review_dates), "12/31" ])))}${apCard("資料界線要一起保留", "時間涵蓋、資料留存與日曆價格是不同問題", `<div class="ap-key"><span>評論日期已補足</span><strong>是</strong></div><div class="ap-key"><span>等於全市場普查</span><strong>否</strong></div><div class="ap-key"><span>日曆歷史價格因此補足</span><strong>否</strong></div><div class="ap-key"><span>原37國資料庫被修改</span><strong>否</strong></div><p class="ap-copy">後續快照可能遺漏已刪除房源，所以採保留聯集；跨年評論成長不能直接當成市場成長。每日價格仍只用東京2023做深入案例。</p>`)}</div>`; else {
        const step = AP_STEPS[apState.step];
        content = `<div class="ap-flow-steps">${AP_STEPS.map(([i, title, sub], index) => `<button class="ap-flow-step ${index === apState.step ? "active" : ""}" data-ap-step="${index}">${icon(i)}<strong>${title}</strong><span>${sub}</span></button>`).join("")}</div><div class="ap-grid">${apCard(step[1] + "，做了什麼？", step[2], `<div class="ap-big-story">${step[1]}</div><p class="ap-copy">${step[3]}</p><div class="ap-method-file">${step[4]}</div><div class="ap-note">繳交包只有3份自含程式Notebook；主要分析36個程式格已在本機精簡交件環境重跑通過。NVIDIA與原始來源下載的選用分支預設關閉。</div>`)}${apCard("老師與組員常問的問題", "點選展開閱讀", `<details class="ap-faq"><summary>研究2023–2025，為什麼來源有2026？</summary><p>2026是後續評論載體的快照日期。程式只保留發布於2023–2025的評論，未把2026房源刊登價混入研究。</p></details><details class="ap-faq"><summary>網頁是不是裝了全部原始資料？</summary><p>網頁載入圖表需要的彙總。完整145MB評論Parquet及46MB專案DB分開保存，避免瀏覽器一次載入大量原文。</p></details><details class="ap-faq"><summary>為什麼不做兩城完整四季房價排名？</summary><p>歷史日曆價格的覆蓋不一致，紐約沒有有效的歷史逐日報價；不能用評論回補取代價格資料。</p></details><details class="ap-faq"><summary>NVIDIA的結果在哪裡？</summary><p>本次只提交可由老師自行啟用的程式，沒有呼叫API。現在顯示的是詞彙提及，不是模型情緒或抱怨率。</p></details>`)}</div>`;
    }
    return apPage(apHero("每個結論，都能回到資料來源", "從版本、清理、建表到圖表，讓組員與老師看得懂，也能依程式重現。") + apTabs("methods", [ [ "process", "資料分析流程" ], [ "coverage", "回補與完整性" ], [ "sources", "來源與檔案" ] ]) + content);
};

function apModal(title, body) {
    $("#sourceModal .modal-head h2").textContent = title;
    $("#sourceContent").innerHTML = body;
    $("#sourceModal").showModal();
}

const apSourcesBase = showSources;

showSources = function() {
    apSourcesBase();
    $("#sourceModal .modal-head h2").textContent = "資料來源與研究範圍";
};

function apSaveCsv(rows, name) {
    if (!rows.length) {
        toast("目前沒有可匯出的資料");
        return;
    }
    const keys = Object.keys(rows[0]), quote = v => '"' + String(v ?? "").replace(/"/g, '""') + '"', text = "\ufeff" + [ keys.map(quote).join(","), ...rows.map(r => keys.map(k => quote(r[k])).join(",")) ].join("\r\n");
    apDownload(text, name, "text/csv;charset=utf-8");
    toast("已匯出 " + rows.length + " 列資料");
}

function apDownload(text, name, type = "text/plain;charset=utf-8") {
    const url = URL.createObjectURL(new Blob([ text ], {
        type: type
    })), a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
}

function apExport() {
    let rows, name;
    if (state.view === "christmas") {
        if (apState.christmas === "quotes") {
            rows = [ D.cases[apState.event] ];
            name = "東京2023_" + rows[0].event;
        } else if (apState.christmas === "text") {
            rows = apTopicPeriods().map(r => ({
                city: state.city,
                record_year: state.year,
                topic: apState.topic,
                ...r
            }));
            name = CN[state.city] + "_" + state.year + "_" + apState.topic;
        } else {
            rows = D.december.filter(r => r.city === state.city && r.record_year === state.year);
            name = CN[state.city] + "_" + state.year + "_十二月比較";
        }
    } else if (state.view === "seasons") {
        rows = state.month ? months().filter(r => r.month_num === state.month) : D.seasonal.filter(r => r.city === state.city && r.record_year === state.year);
        name = CN[state.city] + "_" + state.year + "_評論活動";
    } else if (state.view === "market") {
        rows = apState.market === "districts" ? apDistrictRows() : [ annual() ];
        name = CN[state.city] + "_" + state.year + "_住宿資料";
    } else if (state.view === "relations") {
        const q = apSql();
        rows = q.rows.map(row => Object.fromEntries(q.headers.map((k, i) => [ k, row[i] ])));
        name = "SQL對照_" + apState.query;
    } else {
        rows = D.audit.observed_dates;
        name = "評論日期完整性";
    }
    apSaveCsv(rows, name + ".csv");
}

document.addEventListener("click", e => {
    const month = e.target.closest("[data-ap-month]");
    if (month) {
        state.month = +month.dataset.apMonth;
        state.year = +month.dataset.apRecordyear;
        state.season = seasonOf(state.month);
        render();
        return;
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.apTab) {
        apState[b.dataset.apGroup] = b.dataset.apTab;
        render();
        return;
    }
    if (b.dataset.apCount) {
        apState.countMode = b.dataset.apCount;
        render();
        return;
    }
    if (b.dataset.apEvent != null) {
        apState.event = +b.dataset.apEvent;
        render();
        return;
    }
    if (b.dataset.apTopic) {
        apState.topic = b.dataset.apTopic;
        render();
        return;
    }
    if (b.dataset.apSeasonMetric) {
        apState.seasonMetric = b.dataset.apSeasonMetric;
        render();
        return;
    }
    if (b.dataset.apToggleYear) {
        const y = +b.dataset.apToggleYear;
        if (apState.years.includes(y)) {
            if (apState.years.length === 1) {
                toast("至少保留一條年度曲線");
                return;
            }
            apState.years = apState.years.filter(x => x !== y);
        } else apState.years = [ ...apState.years, y ].sort();
        render();
        return;
    }
    if (b.hasAttribute("data-ap-clear-month")) {
        state.month = null;
        render();
        return;
    }
    if (b.dataset.apStep != null) {
        apState.step = +b.dataset.apStep;
        render();
        return;
    }
    if (b.dataset.apQuery) {
        apState.query = b.dataset.apQuery;
        render();
        return;
    }
    if (b.dataset.apPage) {
        apState.districtPage = Math.max(0, apState.districtPage + (b.dataset.apPage === "next" ? 1 : -1));
        $("#apDistrictTable").innerHTML = apDistrictTable();
        return;
    }
    if (b.dataset.apField) {
        const c = D.schema[state.node].columns.find(c => c.name === b.dataset.apField);
        apModal(c.name, `<p><b>型態：</b> ${esc(c.type)}</p><p>${AP_FIELD_INFO[c.name] || "此欄位的型態與鍵值依DuckDB資料表定義保存。"}</p><p><b>是否主鍵：</b> ${D.schema[state.node].primary_key.includes(c.name) ? "是" : "否"}</p>`);
        return;
    }
    if (b.dataset.apCaseDetail) {
        const labels = {
            increase_share: "報價較高",
            unchanged_share: "基本持平",
            decrease_share: "報價較低"
        }, r = D.cases[apState.event];
        apModal(labels[b.dataset.apCaseDetail], `<p>${esc(r.event)}有 ${pct(r[b.dataset.apCaseDetail])} 房源屬於此組。</p><p>漲跌率＝（活動期同房源價格中位數／前兩週同星期價格中位數−1）×100。</p><p>基本持平為變化不超過正負0.01百分點；不是價格完全相同或因果效果。</p>`);
        return;
    }
    switch (b.dataset.apAction) {
      case "export":
        apExport();
        break;

      case "export-districts":
        apSaveCsv(apDistrictRows(), CN[state.city] + "_" + state.year + "_區域篩選.csv");
        break;

      case "download-sql":
        apDownload(apSql().sql, "查詢_" + apState.query + ".sql");
        break;

      case "case-method":
        apModal("東京同房源配對方法", "<p>選固定東京2023-06-29快照；活動期與前14天相同星期均完整有有效價格才納入。對同一房源的兩段報價中位數計算漲跌率。</p><p>同房源配對、活動天數及快照日期都保留；價格不是成交，也不能分離節慶的獨立因果效果。</p>");
        break;

      case "explain":
        apModal("指標怎麼計算？", "<p><b>日均評論：</b>評論發布量／完整月份或季節天數。</p><p><b>活動指數：</b>月份日均／同城同年完整月份加權日均×100。</p><p><b>房型供給：</b>代表快照房型觀測數／全部房源觀測，包含缺價格的房源。</p><p><b>內容提及率：</b>含主題詞的文字評論數／文字評論分母；一則可提多主題，不等於抱怨率。</p>");
        break;
    }
});

document.addEventListener("change", e => {
    if (e.target.hasAttribute("data-ap-year")) {
        state.year = +e.target.value;
        state.month = null;
        apState.districtPage = 0;
        render();
    }
    if (e.target.id === "apDistrictSort") {
        apState.districtSort = e.target.value;
        apState.districtPage = 0;
        $("#apDistrictTable").innerHTML = apDistrictTable();
    }
});

document.addEventListener("input", e => {
    if (e.target.id === "apDistrictSearch") {
        apState.districtQuery = e.target.value;
        apState.districtPage = 0;
        $("#apDistrictTable").innerHTML = apDistrictTable();
    }
    if (e.target.id === "apNights") {
        apState.nights = +e.target.value;
        const a = annual();
        $("#apBudgetValue").innerHTML = (a.currency === "JPY" ? "¥" : "$") + num(a.median_price * apState.nights, Number.isInteger(a.median_price * apState.nights) ? 0 : 1) + "<small>" + apState.nights + " 晚</small>";
    }
    if (e.target.id === "apSourceSearch") {
        apState.sourceQuery = e.target.value;
        $("#apSourcesTable").innerHTML = apSources();
    }
    if (e.target.id === "apNodeSearch") {
        apState.nodeQuery = e.target.value;
        const q = e.target.value.toLowerCase(), matches = Object.keys(D.schema).filter(n => (n + " " + NODE_META[n][0]).toLowerCase().includes(q));
        $$(".schema-node").forEach(n => {
            n.classList.toggle("ap-dim", q.length > 0 && !matches.includes(n.dataset.node));
            n.classList.toggle("ap-hit", q.length > 0 && matches.includes(n.dataset.node));
        });
        $("#apNodeSuggestions").innerHTML = q ? matches.map(n => `<button data-node="${n}">${NODE_META[n][0]}</button>`).join("") : "";
        if ($("#apCatalogTable")) $("#apCatalogTable").innerHTML = apCatalog();
    }
});

document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-ap-month]")) {
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent("click", {
            bubbles: true
        }));
    }
});

const apCsvBase = csvDownload;

csvDownload = function() {
    if (state.view === "overview") apCsvBase(); else apExport();
};

const apRenderBase = render;

render = function() {
    if (state.view === "seasons" && state.month !== null && seasonOf(state.month) !== state.season) state.month = null;
    apRenderBase();
};

if (titles[location.hash.slice(1)]) state.view = location.hash.slice(1);

render();