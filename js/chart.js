/* ==========================================================
==chart：ECharts 圖表（需先載入 js/vendor/echarts.min.js、main.js）
========================================================== */

/* ========== 共用：顏色、數字格式、初始化、捲動到畫面才播放 ========== */
const chartKit = (function () {
  // 顏色取自 base.css 的變數，與專案一致
  const css = getComputedStyle(document.documentElement);
  const color = function (name) { return css.getPropertyValue(name).trim(); };

  const colors = {
    theme: color('--theme'),
    orange: color('--orange'),
    gray: color('--txt-gray'),
    black: color('--black'),
    white: color('--white')
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const charts = [];

  // 千分位
  function fmt(n) {
    return n.toLocaleString('en-US');
  }

  // tooltip 前方的色點
  function dot(c) {
    return '<span style="display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:50%;background:' + c + ';"></span>';
  }

  // 建立圖表並統一處理 resize
  function init(el) {
    const chart = echarts.init(el);
    charts.push(chart);
    return chart;
  }

  // 捲動到畫面時才執行一次（沒有 ScrollTrigger 時直接執行）
  function onView(el, fn) {
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.create({ trigger: el, start: 'top 80%', once: true, onEnter: fn });
    } else {
      fn();
    }
  }

  // 共用的基本設定，各圖表再覆寫
  const base = {
    animation: !reduce,
    animationDuration: 1200,
    textStyle: { fontFamily: "'Noto Sans TC', sans-serif", fontSize: 18 }
  };

  window.addEventListener('resize', function () {
    charts.forEach(function (chart) { chart.resize(); });
  });

  // 好讀刻度：上限留 15% 給頂端數值，分 2 或 3 格取上限最貼近資料者
  function niceStep(raw) {
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).find(function (k) { return k >= raw; });
  }
  function pickTicks(max) {
    return [2, 3].map(function (p) { return { parts: p, step: niceStep(max * 1.15 / p) }; })
      .sort(function (x, y) { return x.step * x.parts - y.step * y.parts || y.parts - x.parts; })[0];
  }

  // 全站數值軸樣式：主色軸線、灰色點狀格線、灰色刻度字 16（窄版 12）；回傳軸設定與刻度字所需寬度（自行估算，不靠 containLabel）
  function valueAxis(max, narrow) {
    const t = pickTicks(max);
    let w = 0;
    for (let i = 0; i <= t.parts; i++) w = Math.max(w, fmt(+(t.step * i).toFixed(6)).length * (narrow ? 7 : 9) + 16);
    return {
      width: w,
      axis: {
        type: 'value',
        min: 0,
        max: t.step * t.parts,
        interval: t.step,
        axisLine: { show: true, lineStyle: { color: colors.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { fontSize: narrow ? 12 : 16, color: colors.gray, formatter: function (v) { return fmt(+v.toFixed(6)); } },
        splitLine: { lineStyle: { type: 'dotted', color: colors.gray, opacity: .5 } }
      }
    };
  }

  return { colors: colors, reduce: reduce, fmt: fmt, dot: dot, init: init, onView: onView, base: base, valueAxis: valueAxis };
})();

/* ========== 營運績效圖：長條圖用 ECharts、圓環用 CSS conic-gradient ========== */
(function () {
  const wrap = document.querySelector('.perf-chart');
  if (!wrap || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const fmt = chartKit.fmt;
  const rings = wrap.querySelectorAll('.perf-ring');

  const years = ['2024', '2025'];
  const revenue = [1654400, 2367772];
  const profit = [582807, 678521];

  // 疊加長條：下段 theme＝營收－稅後淨利，上段 orange＝稅後淨利（與圓環同色），頂端再疊一個 0 高度的長條顯示營收總額
  const bar = wrap.querySelector('.perf-bar');
  function build() {
  const narrow = bar.clientWidth < 420;
  // 刻度字寬（3,000,000 共 9 字）＋左側直式「營業收入」
  const labelW = 9 * (narrow ? 7 : 9) + 16;
  return Object.assign({}, chartKit.base, {
    grid: { left: labelW + 32, right: 24, top: 16, bottom: 48 },
    // 滑鼠移到年份上顯示營業收入與稅後淨利；confine 讓提示框不超出圖表，避免頁面出現橫向卷軸
    tooltip: {
      trigger: 'axis',
      confine: true,
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
      textStyle: { color: c.black, fontSize: 16 },
      formatter: function (params) {
        const i = params[0].dataIndex;
        return '<b>' + years[i] + '</b><br>' +
          chartKit.dot(c.theme) + '營業收入：' + fmt(revenue[i]) + '<br>' +
          chartKit.dot(c.orange) + '稅後淨利：' + fmt(profit[i]);
      }
    },
    xAxis: {
      type: 'category',
      data: years,
      axisLine: { lineStyle: { color: c.theme, width: 1 } },
      axisTick: { show: false },
      axisLabel: {
        margin: 16,
        fontSize: 18,
        fontFamily: 'Jost',
        fontWeight: 700,
        color: c.theme
      }
    },
    yAxis: {
      type: 'value',
      max: 3000000,
      interval: 600000,
      name: '營\n業\n收\n入',
      nameLocation: 'middle',
      nameRotate: 0,
      nameGap: labelW + 12,
      nameTextStyle: { fontSize: 18, lineHeight: 28, color: c.theme },
      axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
      axisTick: { show: false },
      axisLabel: { fontSize: narrow ? 12 : 16, color: c.gray, formatter: function (v) { return fmt(v); } },
      splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
    },
    series: [
      {
        type: 'bar',
        stack: 'total',
        barWidth: 64,
        itemStyle: { color: c.theme },
        data: revenue.map(function (v, i) { return v - profit[i]; })
      },
      {
        type: 'bar',
        stack: 'total',
        label: {
          show: true,
          position: 'insideBottom',
          distance: 16,
          color: c.black,
          fontSize: 18,
          formatter: function (p) { return fmt(p.value); }
        },
        itemStyle: { color: c.orange },
        data: profit
      },
      {
        type: 'bar',
        stack: 'total',
        silent: true,
        label: {
          show: true,
          position: 'top',
          distance: 16,
          color: c.black,
          fontSize: 18,
          formatter: function (p) { return fmt(revenue[p.dataIndex]); }
        },
        data: [0, 0]
      }
    ]
  });
  }

  const chart = chartKit.init(bar);
  let drawn = false;
  window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });

  chartKit.onView(wrap, function () {
    drawn = true;
    chart.setOption(build());
    rings.forEach(function (ring) {
      const pct = parseFloat(ring.dataset.pct);
      if (chartKit.reduce || typeof gsap === 'undefined') {
        ring.style.setProperty('--p', pct);
      } else {
        gsap.fromTo(ring, { '--p': 0 }, { '--p': pct, duration: 1.2, ease: 'power2.out' });
      }
    });
  });
})();

/* ========== 年度採購分析：三張圓餅圖（governance_4） ==========
   圖 1 theme + 淺藍、圖 2 orange + 淺橘；圖 3 用柔和色（藍、紫取自同頁 .purchase 的色環色），
   4 色順序已用 dataviz 驗證器檢查相鄰色（含首尾相接）一般與色弱皆可分辨；
   淺色扇形對背景對比不足 3:1，所以每塊都直接標上名稱與百分比 */
(function () {
  const pies = document.querySelectorAll('.buy-pie');
  if (!pies.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const css = getComputedStyle(document.documentElement);
  const color = function (name) { return css.getPropertyValue(name).trim(); };
  const surface = color('--white'); // 圖表放在白底卡片上，扇形縫用白色

  // inside: true 的扇形把標籤放在扇形內（大塊的中性灰），其餘拉線標在外面
  const data = {
    port: [
      { name: '運輸交貨', value: 20, color: c.theme },
      { name: '就港供應', value: 80, color: color('--light-blue'), inside: true }
    ],
    local: [
      { name: '本地', value: 2, color: c.orange },
      { name: '非本地', value: 98, color: color('--light-orange'), inside: true }
    ],
    items: [
      { name: '物料', value: 29, color: '#6999C1' },
      { name: '備品', value: 31, color: color('--soft-orange') },
      { name: '油品', value: 30, color: '#7676AA' },
      { name: '塢修', value: 10, color: color('--green') }
    ]
  };

  const label = function (p) { return p.name + p.value + '%'; };
  // 圖上標籤改兩行（名稱／百分比），寬度約減半，圓可以畫大一點
  const label2 = function (p) { return p.name + '\n' + p.value + '%'; };

  // 半徑：左右各預留 110px 給外側標籤（兩行後最寬「運輸交貨」約 76px + 引線 20 + 間距），上下各留 60px
  function pieRadius(el) {
    return Math.max(80, Math.min(el.clientWidth / 2 - 110, el.clientHeight / 2 - 60));
  }

  pies.forEach(function (el) {
    const rows = data[el.dataset.pie];
    if (!rows) return;

    const option = Object.assign({}, chartKit.base, {
      tooltip: {
        trigger: 'item',
        confine: true,
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (p) { return chartKit.dot(p.color) + label(p); }
      },
      series: [{
        type: 'pie',
        radius: 100, // 實際值由 pieRadius 依容器寬高計算
        center: ['50%', '50%'],
        startAngle: 90,
        // 扇形之間 2px 背景色縫
        itemStyle: { borderColor: surface, borderWidth: 2 },
        // 外側標籤緊跟在短引線後（8 + 12），配合 pieRadius 預留的標籤寬度，文字不會被切掉也不會變「…」
        label: { color: c.black, fontSize: 18, lineHeight: 24, formatter: label2, overflow: 'none' },
        labelLine: { length: 8, length2: 12, lineStyle: { color: c.theme, width: .5 } },
        emphasis: { scaleSize: 6 },
        data: rows.map(function (r) {
          const item = { name: r.name, value: r.value, itemStyle: { color: r.color } };
          if (r.inside) item.label = { position: 'inside' };
          return item;
        })
      }]
    });

    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () {
      drawn = true;
      option.series[0].radius = pieRadius(el);
      chart.setOption(option);
    });

    // 寬度改變時重算半徑（chartKit 只負責 chart.resize）
    window.addEventListener('resize', function () {
      if (drawn) chart.setOption({ series: [{ radius: pieRadius(el) }] });
    });
  });
})();

/* ========== 年度採購分析：2024 / 2025 各品項採購比例長條圖（governance_4） ==========
   規則沿用營運績效長條圖：theme / orange、theme 色座標軸、點狀格線、axis tooltip、直角長條 */
(function () {
  const el = document.querySelector('.buy-bar');
  if (!el || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const items = ['油品', '備品', '物料', '塢修'];
  const series = [
    { name: '2024', color: c.theme, data: [33, 23, 39, 5] },
    { name: '2025', color: c.orange, data: [30, 31, 29, 10] }
  ];

  const option = Object.assign({}, chartKit.base, {
    grid: { left: 64, right: 24, top: 72, bottom: 48 },
    // 兩個系列，圖例放右上
    legend: {
      top: 24,
      right: 24,
      itemWidth: 16,
      itemHeight: 16,
      itemGap: 24,
      icon: 'circle',
      textStyle: { fontSize: 18, fontFamily: 'Jost', fontWeight: 700, color: c.black }
    },
    tooltip: {
      trigger: 'axis',
      confine: true,
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
      textStyle: { color: c.black, fontSize: 16 },
      formatter: function (params) {
        return '<b>' + params[0].name + '</b><br>' + params.map(function (p) {
          return chartKit.dot(p.color) + p.seriesName + '：' + p.value + '%';
        }).join('<br>');
      }
    },
    xAxis: {
      type: 'category',
      data: items,
      axisLine: { lineStyle: { color: c.theme, width: 1 } },
      axisTick: { show: false },
      axisLabel: { margin: 16, fontSize: 16, color: c.theme }
    },
    yAxis: {
      type: 'value',
      max: 50,
      interval: 10,
      axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
      axisLabel: { fontSize: 16, color: c.gray, formatter: '{value}%' },
      splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
    },
    series: series.map(function (s) {
      return {
        type: 'bar',
        name: s.name,
        // 不固定寬度：依每個品項分到的寬度自動縮放，最寬 40，手機才不會擠到隔壁品項
        barMaxWidth: 40,
        barGap: '30%',
        itemStyle: { color: s.color },
        label: {
          show: true,
          position: 'top',
          distance: 8,
          color: c.black,
          fontSize: 16,
          formatter: '{c}%'
        },
        data: s.data
      };
    })
  });

  // 窄容器（手機）：字級縮小、左右留白縮小，繪圖區才夠寬
  function fit() {
    const narrow = el.clientWidth < 576;
    const label = { fontSize: narrow ? 12 : 16, distance: narrow ? 4 : 8 };
    return {
      grid: { left: narrow ? 40 : 64, right: narrow ? 8 : 24 },
      // 手機圖例置中，避免靠右時被裁切
      legend: narrow
        ? { left: 'center', right: 'auto', itemGap: 16, textStyle: { fontSize: 14 } }
        : { left: 'auto', right: 24, itemGap: 24, textStyle: { fontSize: 18 } },
      xAxis: { axisLabel: { fontSize: narrow ? 14 : 16, margin: narrow ? 8 : 16 } },
      yAxis: { axisLabel: { fontSize: narrow ? 12 : 16 } },
      series: series.map(function () { return { barGap: narrow ? '15%' : '30%', label: label }; })
    };
  }

  const chart = chartKit.init(el);
  let drawn = false;
  chartKit.onView(el, function () {
    drawn = true;
    chart.setOption(option);
    chart.setOption(fit());
  });

  window.addEventListener('resize', function () {
    if (drawn) chart.setOption(fit());
  });
})();

/* ========== 員工滿意度調查：各項平均分數直條圖（social_2） ==========
   客戶不喜歡橫式，改直條（由高到低、左到右）；高於整體平均 theme、低於整體平均 orange，灰色底軌表示滿分 5，虛線為整體平均；
   窄容器（手機）項目名稱改直排、柱頂數值轉 90 度，11 根才放得下；平均線文字改放右上角 */
(function () {
  const el = document.querySelector('.survey-bar');
  if (!el || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const css = getComputedStyle(document.documentElement);
  const track = css.getPropertyValue('--gray').trim();

  const avg = 3.76;
  // 由高到低，左到右
  const items = [
    ['LINE 群組溝通', 3.96],
    ['辦公室安全', 3.92],
    ['辦公室環境', 3.90],
    ['官方溝通', 3.88],
    ['公司活動', 3.88],
    ['硬體效能', 3.86],
    ['行政資源', 3.86],
    ['永續措施', 3.73],
    ['茶點/零食飲品', 3.57],
    ['行政流程', 3.39],
    ['會議空間', 2.84]
  ];
  const names = items.map(function (r) { return r[0]; });
  const fix2 = function (v) { return v.toFixed(2); };
  // 直排：中文一字一行，英文單字（LINE）不拆
  const vertical = function (t) { return t.replace(/\s+/g, '').match(/[A-Za-z]+|./g).join('\n'); };

  // 高於、低於平均拆成兩個系列（不屬於該系列的項目填 '-'），同一個 stack 讓兩者落在同一位置，tooltip 才能顯示所屬分組
  const groups = [
    { name: '高於整體平均', color: c.theme, test: function (v) { return v >= avg; } },
    { name: '低於整體平均', color: c.orange, test: function (v) { return v < avg; } }
  ];

  function build() {
    const narrow = el.clientWidth < 576;
    const f = narrow ? 13 : 16;
    return Object.assign({}, chartKit.base, {
      grid: { left: narrow ? 8 : 16, right: narrow ? 8 : 16, top: 40, bottom: 8, containLabel: true },
      graphic: narrow ? [{
        type: 'group',
        right: 8,
        top: 4,
        children: [
          { type: 'line', shape: { x1: 0, y1: 9, x2: 20, y2: 9 }, style: { stroke: c.theme, lineWidth: 1, lineDash: [4, 3] } },
          { type: 'text', left: 26, top: 0, style: { text: '整體平均：' + fix2(avg), fill: c.theme, fontSize: 13 } }
        ]
      }] : [],
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          const p = params.filter(function (x) { return x.value !== '-'; })[0];
          return '<b>' + p.name + '</b><br>' + chartKit.dot(p.color) + p.seriesName + '：' + fix2(p.value);
        }
      },
      xAxis: {
        type: 'category',
        data: names,
        axisLine: { lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: narrow
          ? { interval: 0, margin: 8, fontSize: f, lineHeight: 16, color: c.theme, formatter: vertical }
          : { interval: 0, margin: 12, fontSize: f, lineHeight: 22, color: c.theme, width: 84, overflow: 'break' }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 5,
        interval: 1,
        axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
        axisLabel: { margin: narrow ? 8 : 12, fontSize: narrow ? 12 : 16, color: c.gray },
        splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
      },
      series: groups.map(function (g, i) {
        const s = {
          type: 'bar',
          name: g.name,
          stack: 'score',
          barMaxWidth: narrow ? 14 : 32,
          itemStyle: { color: g.color },
          label: narrow
            ? { show: true, position: 'top', rotate: 90, align: 'left', verticalAlign: 'middle', distance: 6, color: c.black, fontSize: 12, fontFamily: 'Jost', textBorderColor: '#fff', textBorderWidth: 3, formatter: function (p) { return fix2(p.value); } }
            : { show: true, position: 'top', distance: 6, color: c.black, fontSize: 16, fontFamily: 'Jost', textBorderColor: '#fff', textBorderWidth: 3, formatter: function (p) { return fix2(p.value); } },
          data: items.map(function (r) { return g.test(r[1]) ? r[1] : '-'; })
        };
        // 底軌與平均線只掛在第一個系列，避免重複繪製
        if (i === 0) {
          s.showBackground = true;
          s.backgroundStyle = { color: track };
          s.markLine = {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed', color: c.theme, width: 1 },
            // 窄版虛線上的字會壓到柱頂數值，改在右上角另標（graphic）
            label: { show: !narrow, position: 'insideEndTop', distance: 4, fontSize: 16, color: c.theme, formatter: '整體平均：' + fix2(avg) },
            data: [{ yAxis: avg }]
          };
        }
        return s;
      })
    });
  }

  const chart = chartKit.init(el);
  let drawn = false;
  chartKit.onView(el, function () {
    drawn = true;
    chart.setOption(build());
  });

  window.addEventListener('resize', function () {
    if (drawn) chart.setOption(build());
  });
})();

/* ========== 用水量：取水量、排水量、耗水量分組長條圖（environment_3，船隻 data-water="fleet"、辦公大樓 data-water="office"） ==========
   規則沿用採購比例長條圖：theme 色座標軸、點狀格線、axis tooltip、直角長條；
   取水 theme、排水 orange、耗水 green（三色已用 dataviz 驗證器檢查：色弱可分辨；green 對白底不足 3:1，故每根都標數值）
   數值保留原始小數位數，以字串顯示；長條較窄，標籤轉 90 度放在長條上方 */
(function () {
  if (typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const green = getComputedStyle(document.documentElement).getPropertyValue('--green').trim();
  const years = ['2023', '2024', '2025'];
  // 依序：取水量、排水量、耗水量；max、step 為 y 軸上限與刻度間距（上限需留直式標籤的高度）
  const sets = {
    fleet: { max: 0.04, step: 0.01, data: [['0.020472', '0.02487', '0.02160'], ['0.000452', '0.00201', '0.00230'], ['0.02002', '0.02286', '0.01930']] },
    office: { max: 0.08, step: 0.02, data: [['0.0423', '0.045', '0.050'], ['0.042', '0.045', '0.050'], ['0', '0', '0']] }
  };

  document.querySelectorAll('.water-bar').forEach(function (el) {
    const set = sets[el.dataset.water];
    if (!set) return;
    const series = [
      { name: '取水量', color: c.theme, data: set.data[0] },
      { name: '排水量', color: c.orange, data: set.data[1] },
      { name: '耗水量', color: green, data: set.data[2] }
    ];

    // containLabel 已把年份標籤算進繪圖範圍，下方只留 8，讓註解貼近圖表；圖例貼齊頂端，上方不留白
    const option = Object.assign({}, chartKit.base, {
      grid: { left: 24, right: 24, top: 64, bottom: 8, containLabel: true },
      legend: {
        top: 0,
        right: 24,
        itemWidth: 16,
        itemHeight: 16,
        itemGap: 24,
        icon: 'circle',
        textStyle: { fontSize: 16, color: c.black }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          const i = params[0].dataIndex;
          return '<b>' + years[i] + ' 年</b>（百萬公升）<br>' + series.map(function (s) {
            return chartKit.dot(s.color) + s.name + '：' + s.data[i];
          }).join('<br>');
        }
      },
      xAxis: {
        type: 'category',
        data: years,
        axisLine: { lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { margin: 16, fontSize: 16, fontFamily: 'Jost', color: c.theme }
      },
      yAxis: {
        type: 'value',
        name: '百萬公升',
        nameGap: 24,
        nameTextStyle: { fontSize: 16, color: c.gray, align: 'left' },
        max: set.max,
        interval: set.step,
        axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
        axisLabel: { fontSize: 16, color: c.gray },
        splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
      },
      series: series.map(function (s) {
        return {
          type: 'bar',
          name: s.name,
          // 不固定寬度：依每年分到的寬度自動縮放，最寬 40，手機才不會擠到隔壁年份
          barMaxWidth: 40,
          barGap: '30%',
          itemStyle: { color: s.color },
          label: {
            show: true,
            position: 'top',
            rotate: 90,
            align: 'left',
            verticalAlign: 'middle',
            distance: 8,
            color: c.black,
            fontSize: 16,
            fontFamily: 'Jost',
            formatter: function (p) { return s.data[p.dataIndex]; }
          },
          data: s.data.map(Number)
        };
      })
    });

    // 窄容器（手機）：字級縮小、左右留白縮小、圖例改置中，繪圖區才夠寬
    function fit() {
      const narrow = el.clientWidth < 576;
      const label = { fontSize: narrow ? 12 : 16, distance: narrow ? 4 : 8 };
      return {
        grid: { left: narrow ? 8 : 24, right: narrow ? 8 : 24 },
        legend: narrow
          ? { left: 'center', right: 'auto', itemGap: 12, itemWidth: 12, itemHeight: 12, textStyle: { fontSize: 14 } }
          : { left: 'auto', right: 24, itemGap: 24, itemWidth: 16, itemHeight: 16, textStyle: { fontSize: 16 } },
        xAxis: { axisLabel: { fontSize: narrow ? 14 : 16, margin: narrow ? 8 : 16 } },
        yAxis: { axisLabel: { fontSize: narrow ? 12 : 16 }, nameTextStyle: { fontSize: narrow ? 12 : 16 } },
        series: series.map(function () { return { barGap: narrow ? '15%' : '30%', label: label }; })
      };
    }

    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () {
      drawn = true;
      chart.setOption(option);
      chart.setOption(fit());
    });

    window.addEventListener('resize', function () {
      if (drawn) chart.setOption(fit());
    });
  });
})();

/* ========== 辦公室工作者：性別 × 年齡 橫向堆疊長條（social_1） ==========
   規則沿用採購比例長條圖：theme 色座標軸、點狀格線、axis tooltip、直角長條；
   台灣高雄（全職）theme、馬紹爾群島（兼職）orange；數值 0（原表「–」）不顯示標籤 */
(function () {
  const el = document.querySelector('.staff-bar');
  if (!el || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const names = ['女性 30歲以下', '女性 30-50歲', '女性 51歲以上', '男性 30歲以下', '男性 30-50歲', '男性 51歲以上'];
  const series = [
    { name: '台灣高雄（全職）59 人', color: c.theme, data: [7, 26, 3, 2, 14, 7], label: { position: 'inside', color: c.white } },
    { name: '馬紹爾群島（兼職）3 人', color: c.orange, data: [1, 0, 0, 0, 2, 0], label: { position: 'right', color: c.orange } }
  ];

  const option = Object.assign({}, chartKit.base, {
    grid: { left: 8, right: 32, top: 72, bottom: 8, containLabel: true },
    legend: {
      top: 16,
      left: 'center',
      itemWidth: 16,
      itemHeight: 16,
      itemGap: 24,
      icon: 'circle',
      textStyle: { fontSize: 16, color: c.black }
    },
    tooltip: {
      trigger: 'axis',
      confine: true,
      axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
      textStyle: { color: c.black, fontSize: 16 },
      formatter: function (params) {
        const i = params[0].dataIndex;
        const total = series.reduce(function (sum, s) { return sum + s.data[i]; }, 0);
        return '<b>' + names[i] + '：' + total + ' 人</b><br>' + series.map(function (s) {
          return chartKit.dot(s.color) + s.name.replace(/\s*\d+ 人$/, '') + '：' + (s.data[i] || '–');
        }).join('<br>');
      }
    },
    xAxis: {
      type: 'value',
      max: 30,
      interval: 10,
      axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
      axisLabel: { fontSize: 16, color: c.gray },
      splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: names,
      axisLine: { lineStyle: { color: c.theme, width: 1 } },
      axisTick: { show: false },
      axisLabel: { margin: 16, fontSize: 16, color: c.theme }
    },
    series: series.map(function (s) {
      return {
        type: 'bar',
        name: s.name,
        stack: 'staff',
        barWidth: 24,
        itemStyle: { color: s.color },
        label: Object.assign({
          show: true,
          fontSize: 16,
          fontFamily: 'Jost',
          formatter: function (p) { return p.value ? p.value : ''; }
        }, s.label),
        data: s.data
      };
    })
  });

  // 窄容器（手機）：字級縮小、圖例改兩行
  function fit() {
    const narrow = el.clientWidth < 576;
    const f = narrow ? 14 : 16;
    return {
      grid: { top: narrow ? 72 : 56 },
      legend: { top: narrow ? 0 : 8, orient: narrow ? 'vertical' : 'horizontal', textStyle: { fontSize: f } },
      xAxis: { axisLabel: { fontSize: f } },
      yAxis: { axisLabel: { fontSize: f, margin: narrow ? 8 : 16 } },
      series: [{ label: { fontSize: f } }, { label: { fontSize: f } }]
    };
  }

  const chart = chartKit.init(el);
  let drawn = false;
  chartKit.onView(el, function () {
    drawn = true;
    chart.setOption(option);
    chart.setOption(fit());
  });

  window.addEventListener('resize', function () {
    if (drawn) chart.setOption(fit());
  });
})();

/* ========== 非員工（船員）工作者：年齡環圈圖（social_1） ==========
   越南籍、皆為男性；中心顯示總人數，扇形外側標名稱與人數 */
(function () {
  const el = document.querySelector('.crew-pie');
  if (!el || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const css = getComputedStyle(document.documentElement);
  const rows = [
    { name: '30歲以下', value: 90, color: '#6999C1' },
    { name: '30-50歲', value: 250, color: c.theme },
    { name: '51歲以上', value: 16, color: css.getPropertyValue('--soft-orange').trim() }
  ];
  const total = rows.reduce(function (sum, r) { return sum + r.value; }, 0);

  // 左右各預留 80px 給外側兩行標籤，上下各留 40px；內圈 70%，中心文字才放得下
  function radius() {
    const r = Math.max(80, Math.min(el.clientWidth / 2 - 80, el.clientHeight / 2 - 40));
    return [Math.round(r * .7), r];
  }

  const option = Object.assign({}, chartKit.base, {
    tooltip: {
      trigger: 'item',
      confine: true,
      textStyle: { color: c.black, fontSize: 16 },
      formatter: function (p) { return chartKit.dot(p.color) + p.name + '：' + p.value + ' 人（' + p.percent + '%）'; }
    },
    // 中心：總人數＋國籍性別
    graphic: [{
      type: 'text',
      left: 'center',
      top: 'middle',
      style: {
        text: '{n|' + total + '}{u|人}\n{t|越南籍・男性}',
        textAlign: 'center',
        rich: {
          n: { fontSize: 32, fontFamily: 'Jost', fontWeight: 700, color: c.theme, lineHeight: 36 },
          u: { fontSize: 14, color: c.theme, padding: [8, 0, 0, 2] },
          t: { fontSize: 14, color: c.gray, lineHeight: 24 }
        }
      }
    }],
    series: [{
      type: 'pie',
      radius: [60, 100], // 實際值由 radius() 依容器寬高計算
      center: ['50%', '50%'],
      startAngle: 90,
      itemStyle: { borderColor: c.white, borderWidth: 2 },
      label: {
        color: c.black,
        fontSize: 16,
        lineHeight: 22,
        overflow: 'none',
        formatter: function (p) { return p.name + '\n' + p.value + ' 人'; }
      },
      labelLine: { length: 8, length2: 12, lineStyle: { color: c.theme, width: .5 } },
      emphasis: { scaleSize: 6 },
      data: rows.map(function (r) { return { name: r.name, value: r.value, itemStyle: { color: r.color } }; })
    }]
  });

  const chart = chartKit.init(el);
  let drawn = false;
  chartKit.onView(el, function () {
    drawn = true;
    option.series[0].radius = radius();
    chart.setOption(option);
  });

  window.addEventListener('resize', function () {
    if (drawn) chart.setOption({ series: [{ radius: radius() }] });
  });
})();

/* ========== 近三年員工職別分布：主管／非主管兩張並排的分組長條圖（social_1，年度頁籤切換） ==========
   顏色只代表性別（男 theme、女 orange），職別用左右兩張小圖區分，每根長條頂端直接標人數；
   兩張圖 y 軸共用同一上限 30（三個年度相同），長條高度可直接互相比較；
   手機版兩張圖改上下排列（.rank-bar 高度於 767 以下加高）；
   圖表放在 stake-panel 內，隱藏時寬度為 0，所以第一次顯示時才建立，切換頁籤後再 resize */
(function () {
  const els = document.querySelectorAll('.rank-bar');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const ages = ['30歲以下', '30-50歲', '51歲以上'];
  // 依序：男主管、男非主管、女主管、女非主管（各年齡層人數，原表「–」為 0）
  const data = {
    2023: [[0, 6, 4], [3, 10, 1], [0, 2, 1], [7, 16, 2]],
    2024: [[0, 5, 5], [6, 8, 1], [0, 2, 1], [9, 19, 3]],
    2025: [[0, 5, 5], [2, 11, 2], [0, 2, 1], [8, 24, 2]]
  };
  const roles = [{ name: '主管人員', max: 30, interval: 10 }, { name: '非主管人員', max: 30, interval: 10 }];
  const genders = [{ name: '男性', color: c.theme }, { name: '女性', color: c.orange }];

  function build(el) {
    const d = data[el.dataset.year];
    const axisLine = { show: true, lineStyle: { color: c.theme, width: 1 } };

    return Object.assign({}, chartKit.base, {
      // 兩張小圖的標題（含該職別合計），位置在 fit() 設定
      title: roles.map(function (role, r) {
        const sum = d[r].concat(d[r + 2]).reduce(function (a, b) { return a + b; }, 0);
        return {
          text: role.name + '  {n|' + sum + '}{u| 人}',
          textAlign: 'center',
          textStyle: {
            fontSize: 18,
            fontWeight: 700,
            color: c.theme,
            rich: {
              n: { fontSize: 22, fontFamily: 'Jost', fontWeight: 700, color: c.theme },
              u: { fontSize: 16, color: c.theme }
            }
          }
        };
      }),
      legend: {
        bottom: 0,
        left: 'center',
        data: genders.map(function (g) { return g.name; }),
        itemWidth: 16,
        itemHeight: 16,
        itemGap: 24,
        icon: 'circle',
        textStyle: { fontSize: 16, color: c.black }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          const r = params[0].seriesIndex < 2 ? 0 : 1;
          const i = params[0].dataIndex;
          return '<b>' + roles[r].name + '・' + ages[i] + '</b>' + genders.map(function (g, k) {
            return '<br>' + chartKit.dot(g.color) + g.name + '：' + (d[k * 2 + r][i] || '–');
          }).join('');
        }
      },
      grid: roles.map(function () { return { containLabel: true }; }),
      xAxis: roles.map(function (role, r) {
        return {
          type: 'category',
          gridIndex: r,
          data: ages,
          axisLine: { lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: 16, color: c.theme }
        };
      }),
      yAxis: roles.map(function (role, r) {
        return {
          type: 'value',
          gridIndex: r,
          max: role.max,
          interval: role.interval,
          axisLine: axisLine,
          axisLabel: { fontSize: 16, color: c.gray },
          splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
        };
      }),
      // 系列順序：主管男、主管女、非主管男、非主管女
      series: [].concat.apply([], roles.map(function (role, r) {
        return genders.map(function (g, k) {
          return {
            type: 'bar',
            name: g.name,
            xAxisIndex: r,
            yAxisIndex: r,
            barMaxWidth: 40,
            barGap: '20%',
            itemStyle: { color: g.color },
            label: {
              show: true,
              position: 'top',
              distance: 6,
              color: g.color,
              fontSize: 16,
              fontWeight: 700,
              fontFamily: 'Jost'
            },
            data: d[k * 2 + r]
          };
        });
      }))
    });
  }

  // 桌機：兩張圖左右並排；窄容器（手機）：上下排列、字級縮小
  function fit(el) {
    const narrow = el.clientWidth < 576;
    const h = el.clientHeight;
    const titleH = 40;
    const legendH = 40;
    if (!narrow) {
      return {
        title: [{ left: '25%', top: 0 }, { left: '75%', top: 0 }],
        grid: [
          { left: 8, right: '53%', top: titleH + 16, bottom: legendH },
          { left: '53%', right: 8, top: titleH + 16, bottom: legendH }
        ],
        legend: { textStyle: { fontSize: 16 } }
      };
    }
    const half = (h - legendH) / 2;
    return {
      title: [{ left: '50%', top: 0 }, { left: '50%', top: half }],
      grid: [
        { left: 8, right: 8, top: titleH, height: half - titleH - 32 },
        { left: 8, right: 8, top: half + titleH, height: half - titleH - 32 }
      ],
      legend: { textStyle: { fontSize: 14 } }
    };
  }

  const charts = [];

  function draw(el) {
    if (el.offsetWidth === 0) return; // 所在頁籤還沒顯示
    let item = charts.find(function (x) { return x.el === el; });
    if (!item) {
      item = { el: el, chart: chartKit.init(el) };
      charts.push(item);
      item.chart.setOption(build(el));
    } else {
      item.chart.resize();
    }
    item.chart.setOption(fit(el));
  }

  els.forEach(function (el) {
    chartKit.onView(el.closest('.stake-panels'), function () { draw(el); });
  });

  // 切換年度頁籤後（main.js 先切換 hidden），畫出或重算新顯示的圖表
  const group = els[0].closest('.stake-panels').parentElement;
  group.querySelectorAll('.stake-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      requestAnimationFrame(function () { els.forEach(draw); });
    });
  });

  window.addEventListener('resize', function () {
    charts.forEach(function (x) { if (x.el.offsetWidth) x.chart.setOption(fit(x.el)); });
  });
})();

/* ========== 新進／離職人員資料：年齡組×性別分組長條（social_1 .turn-bar，年度頁籤切換） ==========
   data-kind="hire"／"leave"；男 theme、女 orange（同職別圖），柱頂標人數，比率放在提示框；
   人數與比率照原表，原表「–」人數畫 0、不標數字，比率提示框照寫「–」（2024 新進 30-50 歲男性 1 人、比率原表為「–」，照原表）；
   兩組六張圖 y 軸共用上限 8，年度間可直接比較；圖表在隱藏頁籤內寬度為 0，第一次顯示時才建立 */
(function () {
  const els = document.querySelectorAll('.turn-bar');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const ages = ['30歲以下', '30-50歲', '51歲以上'];
  const genders = [{ name: '男性', color: c.theme }, { name: '女性', color: c.orange }];
  // 每年：[男性人數, 男性比率, 女性人數, 女性比率]，依年齡組順序
  const data = {
    hire: {
      rate: '新進率',
      2023: [[2, 1, 0], ['3.85', '1.92', '–'], [2, 4, 0], ['3.85', '7.69', '–']],
      2024: [[3, 1, 0], ['5.08', '–', '–'], [2, 6, 1], ['3.39', '10.17', '1.69']],
      2025: [[0, 2, 1], ['–', '3.23', '1.61'], [1, 5, 1], ['1.61', '8.06', '1.61']]
    },
    leave: {
      rate: '離職率',
      2023: [[0, 2, 0], ['–', '3.85', '–'], [1, 5, 0], ['1.92', '9.62', '–']],
      2024: [[0, 2, 0], ['–', '3.39', '–'], [0, 4, 0], ['–', '6.78', '–']],
      2025: [[3, 0, 0], ['4.84', '–', '–'], [1, 1, 2], ['1.61', '1.61', '3.23']]
    }
  };

  function build(el) {
    const set = data[el.dataset.kind];
    const d = set[el.dataset.year];
    const narrow = el.clientWidth < 576;
    return Object.assign({}, chartKit.base, {
      legend: {
        bottom: 0,
        left: 'center',
        data: genders.map(function (g) { return g.name; }),
        itemWidth: 16,
        itemHeight: 16,
        itemGap: 24,
        icon: 'circle',
        textStyle: { fontSize: narrow ? 14 : 16, color: c.black }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          const i = params[0].dataIndex;
          return '<b>' + ages[i] + '</b>' + genders.map(function (g, k) {
            const n = d[k * 2][i];
            const r = d[k * 2 + 1][i];
            return '<br>' + chartKit.dot(g.color) + g.name + '：' + (n || '–') + (n ? ' 人' : '') + '，' + set.rate + ' ' + r + (r === '–' ? '' : '%');
          }).join('');
        }
      },
      grid: { left: 8, right: 8, top: 32, bottom: 48, containLabel: true },
      xAxis: {
        type: 'category',
        data: ages,
        axisLine: { lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { margin: 12, fontSize: narrow ? 14 : 16, color: c.theme }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 8,
        interval: 2,
        axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { fontSize: narrow ? 12 : 16, color: c.gray },
        splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
      },
      series: genders.map(function (g, k) {
        return {
          type: 'bar',
          name: g.name,
          barMaxWidth: 40,
          barGap: '20%',
          itemStyle: { color: g.color },
          label: {
            show: true,
            position: 'top',
            distance: 6,
            color: g.color,
            fontSize: 16,
            fontWeight: 700,
            fontFamily: 'Jost',
            formatter: function (p) { return p.value ? p.value : ''; }
          },
          data: d[k * 2]
        };
      })
    });
  }

  const charts = [];

  function draw(el) {
    if (el.offsetWidth === 0) return; // 所在頁籤還沒顯示
    let item = charts.find(function (x) { return x.el === el; });
    if (!item) {
      item = { el: el, chart: chartKit.init(el) };
      charts.push(item);
    } else {
      item.chart.resize();
    }
    item.chart.setOption(build(el));
  }

  // 新進、離職各一組頁籤，分別處理
  const groups = [];
  els.forEach(function (el) {
    const panels = el.closest('.stake-panels');
    if (groups.indexOf(panels) === -1) groups.push(panels);
  });
  groups.forEach(function (panels) {
    const mine = Array.prototype.filter.call(els, function (el) { return panels.contains(el); });
    chartKit.onView(panels, function () { mine.forEach(draw); });
    panels.parentElement.querySelectorAll('.stake-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        requestAnimationFrame(function () { mine.forEach(draw); });
      });
    });
  });

  window.addEventListener('resize', function () {
    charts.forEach(function (x) { if (x.el.offsetWidth) x.chart.setOption(build(x.el)); });
  });
})();

/* ========== 育嬰留停：六項人數橫向堆疊長條（social_2 .parental-bar，年度頁籤切換） ==========
   男 theme、女 orange；段內標人數，柱尾標合計，原表「–」的項目沒有柱子、柱尾標「–」；
   三個年度 x 軸共用上限 6；圖表在隱藏頁籤內寬度為 0，第一次顯示時才建立 */
(function () {
  const els = document.querySelectorAll('.parental-bar');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const items = [
    '符合育嬰留停申請資格人數A',
    '當年度實際申請育嬰留停人數B',
    '當年度育嬰留停應復職人數C',
    '當年度育嬰留停實際復職人數D',
    '前一年度育嬰留停實際復職人數E',
    '前一年度育嬰留停復職後持續工作一年人數F'
  ];
  const genders = [{ name: '男性', color: c.theme }, { name: '女性', color: c.orange }];
  // 每年：[男性, 女性, 合計]，依 A–F 順序；0 代表原表「–」
  const data = {
    2023: [[2, 0, 0, 0, 0, 0], [3, 1, 1, 0, 0, 0], [5, 1, 1, 0, 0, 0]],
    2024: [[2, 0, 0, 0, 0, 0], [4, 0, 0, 0, 0, 0], [6, 0, 0, 0, 0, 0]],
    2025: [[2, 0, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0], [4, 0, 0, 0, 0, 0]]
  };
  const show = function (v) { return v ? String(v) : '–'; };

  function build(el) {
    const d = data[el.dataset.year];
    const narrow = el.clientWidth < 576;
    return Object.assign({}, chartKit.base, {
      legend: {
        bottom: 0,
        left: 'center',
        data: genders.map(function (g) { return g.name; }),
        itemWidth: 16,
        itemHeight: 16,
        itemGap: 24,
        icon: 'circle',
        textStyle: { fontSize: narrow ? 14 : 16, color: c.black }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          const i = params[0].dataIndex;
          return '<b>' + items[i] + '</b>' + genders.map(function (g, k) {
            return '<br>' + chartKit.dot(g.color) + g.name + '：' + show(d[k][i]);
          }).join('') + '<br>合計：' + show(d[2][i]);
        }
      },
      grid: { left: 8, right: 40, top: 0, bottom: 72, containLabel: true },
      yAxis: {
        type: 'category',
        data: items,
        inverse: true,
        axisLine: { lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        // 窄版名稱限寬換行
        axisLabel: narrow
          ? { margin: 12, fontSize: 13, color: c.theme, width: 120, overflow: 'break', lineHeight: 18 }
          : { margin: 12, fontSize: 16, color: c.theme }
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: 6,
        interval: 2,
        axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { fontSize: narrow ? 12 : 16, color: c.gray },
        splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
      },
      series: genders.map(function (g, k) {
        return {
          type: 'bar',
          name: g.name,
          stack: 'parental',
          barMaxWidth: 28,
          itemStyle: { color: g.color },
          label: {
            show: true,
            position: 'inside',
            color: '#fff',
            fontSize: 14,
            fontWeight: 700,
            fontFamily: 'Jost',
            formatter: function (p) { return p.value ? p.value : ''; }
          },
          data: d[k]
        };
      }).concat([{
        // 柱尾合計：疊在最後、寬度 0 的透明段，只用來放標籤
        type: 'bar',
        name: '合計',
        stack: 'parental',
        silent: true,
        itemStyle: { color: 'transparent' },
        label: {
          show: true,
          position: 'right',
          distance: 8,
          color: c.black,
          fontSize: 16,
          fontWeight: 700,
          fontFamily: 'Jost',
          formatter: function (p) { return show(d[2][p.dataIndex]); }
        },
        tooltip: { show: false },
        data: d[2].map(function () { return 0; })
      }])
    });
  }

  const charts = [];

  function draw(el) {
    if (el.offsetWidth === 0) return; // 所在頁籤還沒顯示
    let item = charts.find(function (x) { return x.el === el; });
    if (!item) {
      item = { el: el, chart: chartKit.init(el) };
      charts.push(item);
    } else {
      item.chart.resize();
    }
    item.chart.setOption(build(el));
  }

  const panels = els[0].closest('.stake-panels');
  chartKit.onView(panels, function () { els.forEach(draw); });
  panels.parentElement.querySelectorAll('.stake-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      requestAnimationFrame(function () { els.forEach(draw); });
    });
  });

  window.addEventListener('resize', function () {
    charts.forEach(function (x) { if (x.el.offsetWidth) x.chart.setOption(build(x.el)); });
  });
})();

/* ========== 非擔任主管職務之全時員工薪資資訊：四張小長條圖（social_2） ==========
   人數、薪資總額、平均數、中位數各一張，三個年度；另有經營績效與員工薪酬連結 4 張（link-*，民國年，set.years）；年份色同全站：2023、2024 theme，2025 orange；
   每根長條頂端標數值（千分位），與前一年度的增減寫在卡片標題下方；
   第四輪加 y 軸（全站樣式：主色軸線、灰色點狀格線、灰色刻度字 16，窄版 12），刻度自算整數間距 */
(function () {
  const els = document.querySelectorAll('.pay-bar');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  // 年份色同全站：前兩年 theme、2025 orange
  const yearColors = [c.theme, c.theme, c.orange];
  const years = ['2023', '2024', '2025'];
  const data = {
    count: { unit: '人', values: [45, 44, 50] },
    total: { unit: '仟元', values: [37632, 43484, 50431] },
    avg: { unit: '仟元', values: [836, 988, 1009] },
    median: { unit: '仟元', values: [773, 902, 904] },
    // 經營績效與員工薪酬連結（民國 112–114 年，由舊到新；最新一年 orange；112、113 照原截圖，114 取自 2025 報告書：稅前淨利 p.9 財務表、薪資 p.52 薪資表）
    'link-profit': { unit: '仟元', years: ['112年', '113年', '114年'], values: [519031, 605715, 711522] },
    'link-total': { unit: '仟元', years: ['112年', '113年', '114年'], values: [37632, 43484, 50431] },
    'link-avg': { unit: '仟元', years: ['112年', '113年', '114年'], values: [836, 988, 1009] },
    'link-median': { unit: '仟元', years: ['112年', '113年', '114年'], values: [773, 902, 904] }
  };

  els.forEach(function (el) {
    const set = data[el.dataset.pay];
    if (!set) return;
    const max = Math.max.apply(null, set.values);
    // 上限至少留 15% 給頂端數值；分 2 或 3 格，取上限較貼近資料的一種
    function niceStep(raw) {
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      return [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).find(function (k) { return k >= raw; });
    }
    const pick = [2, 3].map(function (p) { return { parts: p, step: niceStep(max * 1.15 / p) }; })
      .sort(function (x, y) { return x.step * x.parts - y.step * y.parts || y.parts - x.parts; })[0];

    function build() {
      const narrow = el.clientWidth < 420;
      // 刻度字寬自行估算（數字約 0.6em），不靠 containLabel
      let labelW = 0;
      for (let i = 0; i <= pick.parts; i++) labelW = Math.max(labelW, chartKit.fmt(pick.step * i).length * (narrow ? 7 : 9) + 16);
      return Object.assign({}, chartKit.base, {
        grid: { left: labelW, right: 8, top: 40, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
          textStyle: { color: c.black, fontSize: 16 },
          formatter: function (params) {
            const p = params[0];
            return '<b>' + p.name + (set.years ? '' : ' 年') + '</b><br>' + chartKit.dot(p.color) + chartKit.fmt(p.value) + ' ' + set.unit;
          }
        },
        xAxis: {
          type: 'category',
          data: set.years || years,
          axisLine: { lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: 16, fontFamily: 'Jost', color: c.theme }
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: pick.step * pick.parts,
          interval: pick.step,
          axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { fontSize: narrow ? 12 : 16, color: c.gray, formatter: function (v) { return chartKit.fmt(v); } },
          splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
        },
        series: [{
          type: 'bar',
          barMaxWidth: 40,
          label: {
            show: true,
            position: 'top',
            distance: 6,
            fontSize: narrow ? 14 : 16,
            fontFamily: 'Jost',
            fontWeight: 700,
            color: c.black,
            formatter: function (p) { return chartKit.fmt(p.value); }
          },
          data: set.values.map(function (v, i) {
            return { value: v, itemStyle: { color: yearColors[i] } };
          })
        }]
      });
    }

    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
  });
})();

/* ========== 公平績效考核：每職類男女兩個圓環（social_4 .review-ring） ==========
   data-role＝職類名稱；男 theme、女 orange，比例照原表（三職類男女皆 100%），圓環中央標百分比、下方標性別；
   提示框寫原表項目名稱 */
(function () {
  const els = document.querySelectorAll('.review-ring');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const track = 'rgba(0, 0, 0, .08)';
  const data = {
    '管理職': [100, 100],
    '非管理職': [100, 100],
    '直接人員(船員)': [100, 100]
  };
  const genders = [
    { name: '男性', item: '接受考核的男性員工比例(%)', color: c.theme, x: '27%' },
    { name: '女性', item: '接受考核的女性員工比例(%)', color: c.orange, x: '73%' }
  ];

  els.forEach(function (el) {
    const role = el.dataset.role;
    const values = data[role];
    if (!values) return;

    function build() {
      const narrow = el.clientWidth < 300;
      return Object.assign({}, chartKit.base, {
        tooltip: {
          trigger: 'item',
          confine: true,
          textStyle: { color: c.black, fontSize: 16 },
          formatter: function (p) {
            if (p.name === 'rest') return '';
            const g = genders[p.seriesIndex];
            return '<b>' + role + '</b><br>' + chartKit.dot(g.color) + g.item + '：' + values[p.seriesIndex];
          }
        },
        title: genders.map(function (g) {
          return {
            text: g.name,
            left: g.x,
            bottom: 0,
            textAlign: 'center',
            textStyle: { fontSize: narrow ? 14 : 16, fontWeight: 400, color: c.black }
          };
        }),
        series: genders.map(function (g, i) {
          const v = values[i];
          return {
            type: 'pie',
            center: [g.x, '44%'],
            radius: ['56%', '74%'],
            startAngle: 90,
            avoidLabelOverlap: false,
            emphasis: { scale: false },
            label: {
              show: true,
              position: 'center',
              formatter: function () { return '{n|' + v + '}{u|%}'; },
              rich: {
                n: { fontSize: narrow ? 24 : 28, fontFamily: 'Jost', fontWeight: 700, color: g.color },
                u: { fontSize: narrow ? 14 : 16, fontFamily: 'Jost', fontWeight: 700, color: g.color, padding: [6, 0, 0, 2] }
              }
            },
            labelLine: { show: false },
            data: [
              { value: v, name: g.name, itemStyle: { color: g.color } },
              { value: 100 - v, name: 'rest', itemStyle: { color: track }, tooltip: { show: false }, label: { show: false } }
            ]
          };
        })
      });
    }

    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
  });
})();

/* ========== 職業傷害：可記錄之職業傷害數／比率小長條（social_3 .injury-mini，辦公室、船隊各兩張） ==========
   data-injury="office-count"／"office-rate"／"fleet-count"／"fleet-rate"；年份色同全站：2023、2024 theme，2025 orange；
   數值照原表字串標在柱頂，原表「–」不畫柱子、在軸上標「–」；件數軸固定 0–2（整數），比率軸用全站自動刻度 */
(function () {
  const els = document.querySelectorAll('.injury-mini');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const yearColors = [c.theme, c.theme, c.orange];
  const years = ['2023', '2024', '2025'];
  const data = {
    'office-count': { unit: '人次', values: ['–', '1', '1'] },
    'office-rate': { unit: '%', values: ['–', '10.76', '10.07'] },
    'fleet-count': { unit: '人次', values: ['1', '1', '1'] },
    'fleet-rate': { unit: '%', values: ['2.125', '2.004', '1.29'] }
  };

  els.forEach(function (el) {
    const set = data[el.dataset.injury];
    if (!set) return;
    const nums = set.values.map(function (v) { return v === '–' ? 0 : parseFloat(v); });
    const isCount = set.unit === '人次';

    function build() {
      const narrow = el.clientWidth < 420;
      let axis, labelW;
      if (isCount) {
        axis = Object.assign({}, chartKit.valueAxis(1, narrow).axis, { min: 0, max: 2, interval: 1 });
        labelW = narrow ? 24 : 28;
      } else {
        const y = chartKit.valueAxis(Math.max.apply(null, nums), narrow);
        axis = y.axis;
        labelW = y.width;
      }
      return Object.assign({}, chartKit.base, {
        grid: { left: labelW, right: 8, top: 32, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
          textStyle: { color: c.black, fontSize: 16 },
          formatter: function (params) {
            const p = params[0];
            const v = set.values[p.dataIndex];
            return '<b>' + p.name + ' 年</b><br>' + chartKit.dot(yearColors[p.dataIndex]) + v + (v === '–' ? '' : ' ' + set.unit);
          }
        },
        xAxis: {
          type: 'category',
          data: years,
          axisLine: { lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: 16, fontFamily: 'Jost', color: c.theme }
        },
        yAxis: axis,
        series: [{
          type: 'bar',
          barMaxWidth: 40,
          label: {
            show: true,
            position: 'top',
            distance: 6,
            fontSize: narrow ? 14 : 16,
            fontFamily: 'Jost',
            fontWeight: 700,
            color: c.black,
            formatter: function (p) { return set.values[p.dataIndex]; }
          },
          data: nums.map(function (v, i) {
            return { value: v, itemStyle: { color: yearColors[i] } };
          })
        }]
      });
    }

    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
  });
})();

/* ========== 職業傷害：總經歷工時長條圖（social_3，辦公室 data-hour="office"、船隊 data-hour="fleet"） ==========
   男 theme、女 orange（同 social_1 職別圖），性別堆疊；長條頂端標合計；船隊皆為男性，只畫男性 */
(function () {
  const els = document.querySelectorAll('.hour-bar');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const years = ['2023', '2024', '2025'];
  const sets = {
    office: [{ name: '男性', color: c.theme, data: [41348, 41085, 40973] }, { name: '女性', color: c.orange, data: [46598, 51855, 58380] }],
    fleet: [{ name: '男性', color: c.theme, data: [470680, 498960, 779640] }]
  };

  els.forEach(function (el) {
    const series = sets[el.dataset.hour];
    if (!series) return;
    const total = years.map(function (y, i) {
      return series.reduce(function (sum, s) { return sum + s.data[i]; }, 0);
    });

    function build() {
    // 窄螢幕：柱內數字縮小、長條加寬，避免數字超出長條
    const narrow = el.clientWidth < 420;
    const y = chartKit.valueAxis(Math.max.apply(null, total), narrow);
    return Object.assign({}, chartKit.base, {
      grid: { left: y.width, right: 8, top: 56, bottom: 36 },
      legend: {
        top: 8,
        right: 0,
        data: series.map(function (s) { return s.name; }),
        itemWidth: 14,
        itemHeight: 14,
        itemGap: 16,
        icon: 'circle',
        textStyle: { fontSize: 16, color: c.black }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          const i = params[0].dataIndex;
          return '<b>' + years[i] + ' 年：' + chartKit.fmt(total[i]) + ' 小時</b>' + series.map(function (s) {
            return '<br>' + chartKit.dot(s.color) + s.name + '：' + chartKit.fmt(s.data[i]);
          }).join('');
        }
      },
      xAxis: {
        type: 'category',
        data: years,
        axisLine: { lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { margin: 12, fontSize: 16, fontFamily: 'Jost', color: c.theme }
      },
      yAxis: y.axis,
      series: series.map(function (s) {
        return {
          type: 'bar',
          name: s.name,
          stack: 'hours',
          barMaxWidth: 56,
          barWidth: narrow ? '60%' : undefined,
          itemStyle: { color: s.color },
          // 各段數值標在段內，最上段另外在頂端標合計
          label: {
            show: true,
            position: 'inside',
            color: c.white,
            fontSize: narrow ? 12 : 14,
            fontFamily: 'Jost',
            formatter: function (p) { return series.length > 1 ? chartKit.fmt(p.value) : ''; }
          },
          data: s.data
        };
      }).concat([{
        type: 'bar',
        stack: 'hours',
        silent: true,
        tooltip: { show: false },
        label: {
          show: true,
          position: 'top',
          distance: 6,
          color: c.black,
          fontSize: 16,
          fontWeight: 700,
          fontFamily: 'Jost',
          formatter: function (p) { return chartKit.fmt(total[p.dataIndex]); }
        },
        data: [0, 0, 0]
      }])
    });
    }

    const chart = chartKit.init(el);
    let drawn = false;
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
  });
})();

/* ========== 教育訓練統計（social_4） ==========
   learn-bar：2025 年教育訓練統計四張小圖（總人數、受訓總時數、平均受訓時數、受訓費用），x 軸管理職／非管理職，男 theme、女 orange；
   course-bar：開課數據三張小圖（總受訓時數、總受訓人數、受訓人均時數），x 軸三類課程，主管 theme、非主管 orange（專案色）；course-pie 專業職能 theme／通識系列 orange／法規更新 green；
   course-pie：各類課程數與占比圓環；每根長條頂端標數值，圖例寫在 HTML（.chart-legend） */
(function () {
  if (typeof echarts === 'undefined') return;
  const c = chartKit.colors;
  const blue = '#6999C1';
  const green = getComputedStyle(document.documentElement).getPropertyValue('--green').trim();

  const learn = {
    cats: ['管理職', '非管理職'],
    series: [{ name: '男性', color: c.theme }, { name: '女性', color: c.orange }],
    // 每個指標：[男性：管理職、非管理職]、[女性：管理職、非管理職]
    data: {
      count: { unit: '人', values: [[10, 14], [3, 34]] },
      hours: { unit: '小時', values: [[136, 301.5], [85, 712.5]] },
      avg: { unit: '小時 / 人', values: [[13.6, 21.54], [28.33, 20.96]] },
      cost: { unit: '元', values: [[19786, 26345], [11688, 89726]] }
    }
  };
  const course = {
    cats: ['專業職能', '通識系列', '法規更新'],
    series: [{ name: '主管', color: c.theme }, { name: '非主管', color: c.orange }],
    data: {
      hours: { unit: '小時', values: [[90.5, 19, 33], [308.5, 98, 137.5]] },
      count: { unit: '人', values: [[12, 12, 13], [37, 40, 46]] },
      avg: { unit: '小時', values: [[7.5, 1.6, 2.5], [8.3, 2.5, 3]] }
    }
  };

  // 一張長條圖，上方切換鈕（aria-controls 指向此圖）換指標
  function bar(el, set) {
    if (!set.data[el.dataset.metric]) return;
    function build() {
    const d = set.data[el.dataset.metric];
    const max = Math.max.apply(null, d.values.flat());
    const narrow = el.clientWidth < 300;
    const y = chartKit.valueAxis(max, el.clientWidth < 420);
    return Object.assign({}, chartKit.base, {
      grid: { left: y.width, right: 0, top: 32, bottom: 32 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (params) {
          return '<b>' + params[0].name + '</b>' + params.map(function (p) {
            return '<br>' + chartKit.dot(p.color) + p.seriesName + '：' + chartKit.fmt(p.value) + ' ' + d.unit;
          }).join('');
        }
      },
      xAxis: {
        type: 'category',
        data: set.cats,
        axisLine: { lineStyle: { color: c.theme, width: 1 } },
        axisTick: { show: false },
        axisLabel: { margin: 12, fontSize: el.clientWidth < 420 ? 14 : 16, color: c.theme, interval: 0 }
      },
      yAxis: y.axis,
      series: set.series.map(function (s, i) {
        return {
          type: 'bar',
          name: s.name,
          // 同組兩根長條拉開，頂端數值才不會相連
          barMaxWidth: 56,
          barGap: '60%',
          barCategoryGap: '16%',
          itemStyle: { color: s.color },
          label: {
            show: true,
            position: 'top',
            distance: 6,
            fontSize: narrow ? 12 : el.clientWidth < 420 ? 13 : 15,
            fontFamily: 'Jost',
            fontWeight: 700,
            color: c.black,
            formatter: function (p) { return chartKit.fmt(p.value); }
          },
          data: d.values[i]
        };
      })
    });
    }
    const chart = chartKit.init(el);
    let drawn = false;
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
    const chips = el.id ? document.querySelectorAll('[aria-controls="' + el.id + '"]') : [];
    chips.forEach(function (btn) {
      btn.addEventListener('click', function () {
        chips.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        el.dataset.metric = btn.dataset.metric;
        // 換指標時軸刻度也跟著換，不合併舊設定
        if (drawn) chart.setOption(build(), true);
      });
    });
  }

  document.querySelectorAll('.learn-bar').forEach(function (el) { bar(el, learn); });

  // 總人數：單一圓環分 4 塊，男藍色系／女橘色系，管理職深色、非管理職淺色；標原表人數（不標百分比、不標合計）
  document.querySelectorAll('.learn-pie').forEach(function (el) {
    const v = learn.data.count.values;
    const items = [
      { name: '管理職男性', value: v[0][0], color: c.theme },
      { name: '管理職女性', value: v[1][0], color: c.orange },
      { name: '非管理職男性', value: v[0][1], color: blue },
      { name: '非管理職女性', value: v[1][1], color: '#ED9B4A' }
    ];
    const option = Object.assign({}, chartKit.base, {
      tooltip: {
        trigger: 'item',
        confine: true,
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (p) { return chartKit.dot(p.color) + p.name + '：' + p.value + ' 人'; }
      },
      legend: {
        bottom: 0,
        left: 'center',
        // 固定寬度讓圖例兩兩一排（管理職一排、非管理職一排）
        width: 230,
        itemWidth: 12,
        itemHeight: 12,
        itemGap: 12,
        icon: 'circle',
        textStyle: { fontSize: 14, color: c.black }
      },
      series: [{
        type: 'pie',
        radius: ['34%', '72%'],
        center: ['50%', '40%'],
        itemStyle: { borderColor: c.white, borderWidth: 2 },
        label: { show: true, position: 'inside', color: c.white, fontSize: 15, fontFamily: 'Jost', fontWeight: 700, formatter: '{c}' },
        labelLine: { show: false },
        data: items.map(function (x) { return { name: x.name, value: x.value, itemStyle: { color: x.color } }; })
      }]
    });
    const chart = chartKit.init(el);
    chartKit.onView(el, function () { chart.setOption(option); });
  });
  document.querySelectorAll('.course-bar').forEach(function (el) { bar(el, course); });

  // 各類課程數：專業職能 11 門 61%、通識系列 3 門 17%、法規更新 4 門 22%
  document.querySelectorAll('.course-pie').forEach(function (el) {
    const items = [
      { name: '專業職能', value: 11, pct: 61, color: c.theme },
      { name: '通識系列', value: 3, pct: 17, color: c.orange },
      { name: '法規更新', value: 4, pct: 22, color: green }
    ];
    const option = Object.assign({}, chartKit.base, {
      tooltip: {
        trigger: 'item',
        confine: true,
        textStyle: { color: c.black, fontSize: 16 },
        formatter: function (p) {
          return chartKit.dot(p.color) + p.name + '：' + p.value + ' 門（' + p.data.pct + '%）';
        }
      },
      legend: {
        bottom: 0,
        left: 'center',
        itemWidth: 12,
        itemHeight: 12,
        itemGap: 12,
        icon: 'circle',
        textStyle: { fontSize: 14, color: c.black }
      },
      series: [{
        type: 'pie',
        // 圓環加厚，最小的 17% 區塊也放得下兩行標籤
        radius: ['34%', '78%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: c.white, borderWidth: 2 },
        label: {
          show: true,
          position: 'inside',
          color: c.white,
          fontSize: 14,
          fontFamily: 'Jost',
          fontWeight: 700,
          lineHeight: 16,
          formatter: function (p) { return p.value + '\n' + p.data.pct + '%'; }
        },
        labelLine: { show: false },
        data: items.map(function (x) {
          return { name: x.name, value: x.value, pct: x.pct, itemStyle: { color: x.color } };
        })
      }]
    });
    const chart = chartKit.init(el);
    chartKit.onView(el, function () { chart.setOption(option); });
  });
})();

/* ========== 能源消耗量（environment_2） ==========
   辦公室、船隊一律用專案色 theme＋orange，生質燃油 green（原船隊淺一階 #6999C1＋soft-orange，客戶要求改回專案色）
   mini-col：三年度小長條（environment_2、4、5 共用；第四輪取代無軸的 mini-bar），數值寫在 HTML，見下方；
   energy-pie：environment_2 能源總消耗量圓環＋年度切換 */
(function () {
  if (typeof echarts === 'undefined') return;
  const c = chartKit.colors;
  const css = getComputedStyle(document.documentElement);
  const green = css.getPropertyValue('--green').trim();
  const years = ['2023', '2024', '2025'];
  const axis = {
    type: 'category',
    data: years,
    axisLine: { lineStyle: { color: c.theme, width: 1 } },
    axisTick: { show: false },
    axisLabel: { margin: 12, fontSize: 16, fontFamily: 'Jost', color: c.theme }
  };
  const shadow = { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } };

  /* ---------- mini-col：三年度長條（environment_2、4、5），y 軸刻度＋虛線格線，柱頂標原表字串 ----------
     data-values／data-labels 多組以 ; 分隔（分組長條），data-colors（theme、orange）、data-names 對應各組；
     單組時 2025 用 orange；y 軸自 0 起 */
  const tokens = { theme: c.theme, orange: c.orange };
  const grid = '#DDE3E9';
  document.querySelectorAll('.mini-col').forEach(function (el) {
    const values = el.dataset.values.split(';').map(function (v) { return v.split(',').map(Number); });
    const labels = el.dataset.labels.split(';').map(function (v) { return v.split('|'); });
    const colors = (el.dataset.colors || 'theme').split(',').map(function (k) { return tokens[k]; });
    const names = el.dataset.names ? el.dataset.names.split(';') : [''];
    const single = values.length === 1;
    // 年份不同（如 environment_4 總排放量只有 2023、2024）時加 data-years
    const ys = el.dataset.years ? el.dataset.years.split(',') : years;
    const max = Math.max.apply(null, [].concat.apply([], values));
    // 自算整數刻度：上限至少留 15% 給點上的數值；分兩格或三格，取上限較貼近資料的一種
    function niceStep(raw) {
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      return [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).find(function (k) { return k >= raw; });
    }
    const opts = [2, 3].map(function (p) { return { parts: p, step: niceStep(max * 1.15 / p) }; })
      .sort(function (x, y) { return x.step * x.parts - y.step * y.parts || y.parts - x.parts; });
    const parts = opts[0].parts;
    const step = opts[0].step;
    const tick = function (v) { return v === 0 ? '0' : chartKit.fmt(+v.toPrecision(6)); };
    // 刻度字寬自行估算（Jost 12px 約 7px／字），不靠 containLabel，避免字型尚未載入時量錯被裁切
    // data-axis="line"：試做全站既有樣式（同 environment_3 用水量：主色 y 軸線、灰色點狀格線、灰色刻度字 16，窄版 12）
    const lined = el.dataset.axis === 'line';
    let labelW = 0;
    function measure() {
      const per = lined ? (el.clientWidth < 420 ? 7 : 9) : 7;
      labelW = 0;
      for (let i = 0; i <= parts; i++) labelW = Math.max(labelW, tick(step * i).length * per + 20);
    }
    // 數值字級依每格寬度自動縮放（Jost 粗體數字約 0.64em／字），容器變窄時相鄰數值才不會疊在一起
    const longest = Math.max.apply(null, [].concat.apply([], labels).map(function (t) { return t.length; }));
    function build() {
      measure();
      const slot = (el.clientWidth - labelW - 16) / ys.length / (single ? 1 : values.length);
      const fs = Math.max(10, Math.min(15, Math.floor((slot - 4) / (longest * .64))));
      return Object.assign({}, chartKit.base, {
        grid: { left: labelW, right: 16, top: 32, bottom: 32 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: shadow,
          textStyle: { color: c.black, fontSize: 16 },
          formatter: function (params) {
            return '<b>' + params[0].name + ' 年</b>' + params.map(function (p) {
              return '<br>' + chartKit.dot(colors[p.seriesIndex]) + (names[p.seriesIndex] ? names[p.seriesIndex] + '：' : '') + labels[p.seriesIndex][p.dataIndex];
            }).join('');
          }
        },
        // 年份一律顯示（窄時 ECharts 會自動隔一個省略 2024）
        xAxis: Object.assign({}, axis, { data: ys, axisLabel: Object.assign({}, axis.axisLabel, { interval: 0 }) }),
        yAxis: {
          type: 'value',
          min: 0,
          max: step * parts,
          interval: step,
          axisLine: lined ? { show: true, lineStyle: { color: c.theme, width: 1 } } : { show: false },
          axisTick: { show: false },
          axisLabel: lined
            ? { fontSize: el.clientWidth < 420 ? 12 : 16, color: c.gray, formatter: tick }
            : { fontSize: 12, fontFamily: 'Jost', color: '#8A96A3', formatter: tick },
          splitLine: { lineStyle: lined ? { type: 'dotted', color: c.gray, opacity: .5 } : { color: grid, type: 'dashed' } }
        },
        series: values.map(function (data, s) {
          return {
            type: 'bar',
            name: names[s],
            barMaxWidth: single ? 40 : 36,
            barGap: '20%',
            label: {
              show: true,
              position: 'top',
              distance: 6,
              fontSize: fs,
              fontFamily: 'Jost',
              fontWeight: 700,
              color: c.black,
              formatter: function (p) { return labels[s][p.dataIndex]; }
            },
            data: data.map(function (v, i) {
              return { value: v, itemStyle: { color: single && ys[i] === '2025' ? c.orange : colors[s] } };
            })
          };
        })
      });
    }
    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
    // 視窗縮放後重算字級（chartKit 只負責 resize 畫布）
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
  });

  /* ---------- energy-pie：能源總消耗量圓環（辦公室：電力＋汽油；船隊：燃料油＋柴油＋生質燃油） ----------
     上方 .year-chips 切換年度（預設 2025）；中心標原表合計 GJ；扇形外側標名稱與原表數值，百分比放 tooltip；
     原表「–」（生質燃油 2023、2024）不畫 */
  const pies = {
    office: {
      total: ['475.13', '426.99', '408.90'],
      series: [
        { name: '電力', color: c.theme, data: [379.01, 309.03, 292.70], labels: ['379.01', '309.03', '292.70'] },
        { name: '汽油', color: c.orange, data: [96.12, 117.96, 116.20], labels: ['96.12', '117.96', '116.20'] }
      ]
    },
    fleet: {
      total: ['1,103,229.41', '1,232,731', '1,516,180.54'],
      series: [
        { name: '燃料油', color: c.theme, data: [1018357.07, 1079757, 1273282.74], labels: ['1,018,357.07', '1,079,757', '1,273,282.74'] },
        { name: '柴油', color: c.orange, data: [84872.34, 152973, 215936.82], labels: ['84,872.34', '152,973', '215,936.82'] },
        { name: '生質燃油', color: green, data: [0, 0, 26960.98], labels: ['–', '–', '26,960.98'] }
      ]
    }
  };

  document.querySelectorAll('.energy-pie').forEach(function (el) {
    const set = pies[el.dataset.pie];
    if (!set) return;
    const chips = el.parentElement.querySelectorAll('.year-chips .risk-chip');
    const chart = chartKit.init(el);
    let year = 2;
    let drawn = false;

    // 桌機：左右各留 104px 給外側兩行標籤；窄版：標籤改圖下圖例，左右只留 16px、下方留圖例高度；內圈 64%，中心放合計
    function radius(narrow) {
      const side = narrow ? 16 : 104;
      const r = Math.max(64, Math.min(el.clientWidth / 2 - side, (el.clientHeight - (narrow ? 96 : 0)) / 2 - 40, 150));
      return [Math.round(r * .64), r];
    }

    function option() {
      const narrow = el.clientWidth < 420;
      return Object.assign({}, chartKit.base, {
        tooltip: {
          trigger: 'item',
          confine: true,
          textStyle: { color: c.black, fontSize: 16 },
          formatter: function (p) { return '<b>' + years[year] + ' 年</b><br>' + chartKit.dot(p.color) + p.name + '：' + set.series[p.dataIndex].labels[year] + ' GJ（' + p.percent + '%）'; }
        },
        legend: {
          show: narrow,
          bottom: 0,
          left: 'center',
          orient: 'vertical',
          icon: 'circle',
          itemWidth: 12,
          itemHeight: 12,
          itemGap: 8,
          selectedMode: false,
          textStyle: { fontSize: 14, color: c.black },
          formatter: function (name) {
            const s = set.series.find(function (x) { return x.name === name; });
            return s.labels[year] === '–' ? name + '：–' : name + '：' + s.labels[year];
          },
          data: set.series.filter(function (s) { return s.labels[year] !== '–'; }).map(function (s) { return s.name; })
        },
        graphic: [{
          type: 'text',
          left: 'center',
          top: narrow ? (el.clientHeight - 96) / 2 - 22 : 'middle',
          style: {
            text: '{n|' + set.total[year] + '}\n{u|GJ}',
            textAlign: 'center',
            rich: {
              n: { fontSize: set.total[year].length > 8 ? (narrow ? 16 : 18) : 26, fontFamily: 'Jost', fontWeight: 700, color: c.theme, lineHeight: 30 },
              u: { fontSize: 14, color: c.gray, lineHeight: 20 }
            }
          }
        }],
        series: [{
          type: 'pie',
          radius: radius(narrow),
          center: ['50%', narrow ? (el.clientHeight - 96) / 2 : '50%'],
          startAngle: 90,
          // 生質燃油扇形很小，拉線標籤避免重疊
          avoidLabelOverlap: true,
          minShowLabelAngle: 0,
          itemStyle: { borderColor: c.white, borderWidth: 2 },
          label: {
            show: !narrow,
            color: c.black,
            fontSize: narrow ? 13 : 15,
            lineHeight: narrow ? 18 : 20,
            overflow: 'none',
            formatter: function (p) { return '{t|' + p.name + '}\n{v|' + set.series[p.dataIndex].labels[year] + '}'; },
            rich: {
              t: { fontSize: narrow ? 13 : 15, color: c.black, lineHeight: narrow ? 18 : 20 },
              v: { fontSize: narrow ? 13 : 15, fontFamily: 'Jost', fontWeight: 700, color: c.black, lineHeight: narrow ? 18 : 20 }
            }
          },
          labelLine: { show: !narrow, length: 10, length2: 14, lineStyle: { color: c.theme, width: .5 } },
          emphasis: { scaleSize: 6 },
          // 原表「–」的年度給 '-'（不畫扇形但保留 dataIndex 對應）
          data: set.series.map(function (s) {
            return { name: s.name, value: s.labels[year] === '–' ? '-' : s.data[year], itemStyle: { color: s.color } };
          })
        }]
      });
    }

    function draw() {
      drawn = true;
      chips.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.year === year)); });
      chart.setOption(option(), true);
    }

    chips.forEach(function (b) {
      b.addEventListener('click', function () { year = +b.dataset.year; draw(); });
    });
    chartKit.onView(el, draw);
    window.addEventListener('resize', function () { if (drawn) chart.setOption(option(), true); });
  });
})();

/* ========== 非有害廢棄物（environment_5） ==========
   waste-bar（辦公大樓）：橫條圖，各項目 2024 theme、2025 orange 兩條並列；數值寫在 HTML
   （data-items 項目、data-a／data-b 數值、data-*-labels 原表字串、data-*-ways 處理方式，皆以 | 或 , 分隔）；
   原表「–」「x」畫成 0 並照原字串標示，滑鼠提示附處理方式；第四輪加底部數值軸（全站樣式） */
(function () {
  if (typeof echarts === 'undefined') return;
  const c = chartKit.colors;
  document.querySelectorAll('.waste-bar').forEach(function (el) {
    const d = el.dataset;
    const items = d.items.split('|');
    const sets = [
      { name: '2024年', color: c.theme, values: d.a.split(',').map(Number), labels: d.aLabels.split('|'), ways: d.aWays.split('|') },
      { name: '2025年', color: c.orange, values: d.b.split(',').map(Number), labels: d.bLabels.split('|'), ways: d.bWays.split('|') }
    ];
    const max = Math.max.apply(null, sets[0].values.concat(sets[1].values));
    // 數值軸整數刻度：分 3 或 4 格，取上限較貼近資料的一種
    function niceStep(raw) {
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      return [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).find(function (k) { return k >= raw; });
    }
    const pick = [3, 4].map(function (p) { return { parts: p, step: niceStep(max / p) }; })
      .sort(function (x, y) { return x.step * x.parts - y.step * y.parts; })[0];
    const tick = function (v) { return v === 0 ? '0' : String(+v.toPrecision(6)); };
    function build() {
      const narrow = el.clientWidth < 420;
      // 中文標籤寬度以字數估算，避免 containLabel 量測不準把首字切掉
      const fs = narrow ? 13 : 15;
      const labelW = Math.max.apply(null, items.map(function (t) { return t.length; })) * fs + 8;
      return Object.assign({}, chartKit.base, {
        grid: { left: labelW + 12, right: narrow ? 48 : 64, top: 8, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
          textStyle: { color: c.black, fontSize: 15 },
          formatter: function (params) {
            const i = params[0].dataIndex;
            return '<b>' + items[i] + '</b>' + sets.map(function (s) {
              return '<br>' + chartKit.dot(s.color) + s.name + '：' + s.labels[i] + ' ' + d.unit + '（' + s.ways[i] + '）';
            }).join('');
          }
        },
        xAxis: {
          type: 'value',
          min: 0,
          max: pick.step * pick.parts,
          interval: pick.step,
          axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { fontSize: narrow ? 12 : 16, color: c.gray, formatter: tick },
          splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
        },
        yAxis: {
          type: 'category',
          inverse: true,
          data: items,
          axisLine: { lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: fs, color: c.black }
        },
        series: sets.map(function (s) {
          return {
            name: s.name,
            type: 'bar',
            barMaxWidth: 24,
            barGap: '30%',
            barCategoryGap: '30%',
            itemStyle: { color: s.color },
            label: {
              show: true,
              position: 'right',
              distance: 6,
              fontSize: narrow ? 12 : 14,
              fontFamily: 'Jost',
              fontWeight: 700,
              color: s.color,
              formatter: function (p) { return s.labels[p.dataIndex]; }
            },
            data: s.values
          };
        })
      });
    }
    const chart = chartKit.init(el);
    chartKit.onView(el, function () { chart.setOption(build()); });
  });

  /* ---------- waste-stack：船端非有害廢棄物，每項一條堆疊橫條（現場 theme＋離場 orange），年度切換 ----------
     data-on／data-off 兩年以 ; 分隔，*-labels 原表字串、*-ways 處理方式（滑鼠提示）；右端標「現場值　離場值」（同色）；
     兩年共用同一個 x 軸上限，切換年度時長度可直接比較 */
  document.querySelectorAll('.waste-stack').forEach(function (el) {
    const d = el.dataset;
    const items = d.items.split('|');
    const split = function (v, sep) { return v.split(';').map(function (x) { return x.split(sep); }); };
    const on = { values: split(d.on, ',').map(function (r) { return r.map(Number); }), labels: split(d.onLabels, '|'), ways: split(d.onWays, '|') };
    const off = { values: split(d.off, ',').map(function (r) { return r.map(Number); }), labels: split(d.offLabels, '|'), ways: split(d.offWays, '|') };
    const yearNames = ['2024年', '2025年'];
    let max = 0;
    on.values.forEach(function (r, y) { r.forEach(function (v, i) { max = Math.max(max, v + off.values[y][i]); }); });
    function niceStep(raw) {
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      return [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).find(function (k) { return k >= raw; });
    }
    const pick = [3, 4].map(function (p) { return { parts: p, step: niceStep(max / p) }; })
      .sort(function (x, y) { return x.step * x.parts - y.step * y.parts; })[0];
    const chips = el.parentElement.querySelectorAll('.year-chips .risk-chip');
    const chart = chartKit.init(el);
    let year = 1;
    let drawn = false;

    function build() {
      const narrow = el.clientWidth < 420;
      const fs = narrow ? 13 : 15;
      const vs = narrow ? 12 : 14;
      const labelW = Math.max.apply(null, items.map(function (t) { return t.length; })) * fs + 8;
      // 右端數值寬度：Jost 粗體數字約 0.66em／字；桌機兩值同一行（間隔 16px），窄版上下兩行
      const rightW = narrow
        ? Math.max.apply(null, items.map(function (t, i) { return Math.max(on.labels[year][i].length, off.labels[year][i].length); })) * vs * .66 + 20
        : Math.max.apply(null, items.map(function (t, i) { return on.labels[year][i].length + off.labels[year][i].length; })) * vs * .66 + 40;
      return Object.assign({}, chartKit.base, {
        grid: { left: labelW + 12, right: rightW, top: 8, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
          textStyle: { color: c.black, fontSize: 15 },
          formatter: function (params) {
            const i = params[0].dataIndex;
            return '<b>' + yearNames[year] + '　' + items[i] + '</b>'
              + '<br>' + chartKit.dot(c.theme) + '現場：' + on.labels[year][i] + ' ' + d.unit + '（' + on.ways[year][i] + '）'
              + '<br>' + chartKit.dot(c.orange) + '離場：' + off.labels[year][i] + ' ' + d.unit + '（' + off.ways[year][i] + '）';
          }
        },
        xAxis: {
          type: 'value',
          min: 0,
          max: pick.step * pick.parts,
          interval: pick.step,
          axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { fontSize: narrow ? 12 : 16, color: c.gray },
          splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
        },
        yAxis: {
          type: 'category',
          inverse: true,
          data: items,
          axisLine: { lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: fs, color: c.black }
        },
        series: [
          { name: '現場', type: 'bar', stack: 'w', barMaxWidth: 28, itemStyle: { color: c.theme }, data: on.values[year] },
          {
            name: '離場',
            type: 'bar',
            stack: 'w',
            barMaxWidth: 28,
            itemStyle: { color: c.orange },
            label: {
              show: true,
              position: 'right',
              distance: 8,
              fontFamily: 'Jost',
              fontWeight: 700,
              fontSize: vs,
              formatter: function (p) { return '{a|' + on.labels[year][p.dataIndex] + '}' + (narrow ? '\n' : '') + '{b|' + off.labels[year][p.dataIndex] + '}'; },
              rich: {
                a: { color: c.theme, fontSize: vs, fontFamily: 'Jost', fontWeight: 700, lineHeight: vs + 4, padding: [0, narrow ? 0 : 16, 0, 0] },
                b: { color: c.orange, fontSize: vs, fontFamily: 'Jost', fontWeight: 700, lineHeight: vs + 4 }
              }
            },
            data: off.values[year]
          }
        ]
      });
    }

    function draw() {
      drawn = true;
      chips.forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.year === year)); });
      chart.setOption(build(), true);
    }
    chips.forEach(function (b) {
      b.addEventListener('click', function () { year = +b.dataset.year; draw(); });
    });
    chartKit.onView(el, draw);
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build(), true); });
  });
})();

/* ========== 船舶稽核／檢查類別統計（governance_5） ==========
   audit-bar[data-audit="count"]：件數 2024 theme／2025 orange 並排；[data-audit="ng"]：2025 不合格項目 orange */
(function () {
  if (typeof echarts === 'undefined') return;
  const c = chartKit.colors;
  const items = ['PSC', 'Flag ASI', '外部稽核', '內部稽核'];
  const sets = {
    count: [
      { name: '2024年', color: c.theme, data: [29, 11, 4, 11] },
      { name: '2025年', color: c.orange, data: [39, 14, 6, 14] }
    ],
    ng: [
      { name: '2025年', color: c.orange, data: [50, 9, 5, 75] }
    ]
  };
  document.querySelectorAll('.audit-bar').forEach(function (el) {
    const series = sets[el.dataset.audit];
    if (!series) return;
    function build() {
      const narrow = el.clientWidth < 420;
      const y = chartKit.valueAxis(Math.max.apply(null, series.map(function (s) { return Math.max.apply(null, s.data); })), narrow);
      return Object.assign({}, chartKit.base, {
        grid: { left: y.width, right: 8, top: 32, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
          textStyle: { color: c.black, fontSize: 15 },
          formatter: function (params) {
            return '<b>' + params[0].name + '</b>' + params.map(function (p) {
              return '<br>' + chartKit.dot(p.color) + p.seriesName + '：' + p.value;
            }).join('');
          }
        },
        xAxis: {
          type: 'category',
          data: items,
          axisLine: { lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: narrow ? 13 : 15, color: c.theme, interval: 0 }
        },
        yAxis: y.axis,
        series: series.map(function (s) {
          return {
            name: s.name,
            type: 'bar',
            barMaxWidth: 40,
            barGap: '30%',
            itemStyle: { color: s.color },
            label: {
              show: true,
              position: 'top',
              distance: 6,
              fontSize: narrow ? 13 : 15,
              fontFamily: 'Jost',
              fontWeight: 700,
              color: c.black
            },
            data: s.data
          };
        })
      });
    }
    const chart = chartKit.init(el);
    let drawn = false;
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
  });
})();

/* ========== 財務資訊（report_2） ==========
   fin-chart[data-fin="pl"]：損益五項橫向分組長條，2023 #6999C1／2024 theme／2025 orange，數值標在柱尾
   [data-fin="bs"]：負債總計（#6999C1）＋權益總計（theme）橫向堆疊，數值標在段內
   [data-fin="eps"]：每股盈餘折線（元），2025 點用 orange
   數值皆照原表（仟元；每股盈餘為元） */
(function () {
  if (typeof echarts === 'undefined') return;
  const c = chartKit.colors;
  const blueLight = '#6999C1';
  const years = ['2023', '2024', '2025'];
  // 年份色同全站：前兩年 theme、2025 orange（blueLight 只給負債總計）
  const yearColors = [c.theme, c.theme, c.orange];
  const fmt = function (v) { return Number(v).toLocaleString('en-US'); };
  const tip = {
    trigger: 'axis',
    confine: true,
    axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
    textStyle: { color: c.black, fontSize: 15 }
  };
  const catAxis = {
    type: 'category',
    axisLine: { lineStyle: { color: c.theme, width: 1 } },
    axisTick: { show: false },
    axisLabel: { margin: 12, fontSize: 16, color: c.theme }
  };
  // 數值軸：同全站既有樣式（主色軸線、灰色點狀格線、灰色刻度字 16，窄版 12）；extra.axisLabel 另外合併
  function valAxis(extra, narrow) {
    extra = extra || {};
    const label = Object.assign({ fontSize: narrow ? 12 : 16, color: c.gray, formatter: function (v) { return fmt(v); } }, extra.axisLabel || {});
    return Object.assign({
      type: 'value',
      axisLine: { show: true, lineStyle: { color: c.theme, width: 1 } },
      axisTick: { show: false },
      splitLine: { lineStyle: { type: 'dotted', color: c.gray, opacity: .5 } }
    }, extra, { axisLabel: label });
  }
  const builders = {
    pl: function (narrow) {
      const items = ['營業收入', '營業毛利', '營業利益', '稅前淨利', '本期稅後淨利'];
      const data = [
        [1337660, 610234, 512396, 519031, 424402],
        [1654400, 761990, 676069, 605715, 582807],
        [2367772, 984277, 850544, 711522, 678521]
      ];
      return Object.assign({}, chartKit.base, {
        grid: { left: narrow ? 96 : 112, right: narrow ? 72 : 88, top: 0, bottom: 32 },
        tooltip: Object.assign({}, tip, {
          formatter: function (params) {
            return '<b>' + params[0].name + '</b>' + params.map(function (p) {
              return '<br>' + chartKit.dot(p.color) + p.seriesName + '：' + fmt(p.value);
            }).join('');
          }
        }),
        yAxis: Object.assign({}, catAxis, { data: items, inverse: true, axisLabel: Object.assign({}, catAxis.axisLabel, { fontSize: narrow ? 13 : 15 }) }),
        xAxis: valAxis({ max: 2500000, interval: narrow ? 1250000 : 500000 }, narrow),
        series: years.map(function (y, i) {
          return {
            name: y,
            type: 'bar',
            barMaxWidth: 20,
            barGap: '20%',
            barCategoryGap: '30%',
            itemStyle: { color: yearColors[i] },
            label: {
              show: true,
              position: 'right',
              distance: 6,
              fontSize: narrow ? 12 : 14,
              fontFamily: 'Jost',
              fontWeight: 700,
              color: c.black,
              formatter: function (p) { return fmt(p.value); }
            },
            data: data[i]
          };
        })
      });
    },
    bs: function (narrow) {
      const sets = [
        { name: '負債總計', color: blueLight, data: [2730305, 4196182, 6223071] },
        { name: '權益總計', color: c.theme, data: [6202780, 8041373, 8818978] }
      ];
      return Object.assign({}, chartKit.base, {
        // 窄版（手機）堆疊段太窄放不下數值，改兩條並排、數值標在柱尾
        grid: { left: 56, right: narrow ? 80 : 4, top: 0, bottom: 32 },
        tooltip: Object.assign({}, tip, {
          formatter: function (params) {
            return '<b>' + params[0].name + ' 年</b>' + params.map(function (p) {
              return '<br>' + chartKit.dot(p.color) + p.seriesName + '：' + fmt(p.value);
            }).join('');
          }
        }),
        yAxis: Object.assign({}, catAxis, { data: years, inverse: true, axisLabel: Object.assign({}, catAxis.axisLabel, { fontFamily: 'Jost' }) }),
        // 上限＝2025 年合計，長條撐滿寬度，2023 負債段才放得下數值
        xAxis: valAxis(narrow ? { max: 10000000, interval: 5000000 } : { max: 16000000, interval: 8000000, axisLabel: { alignMaxLabel: 'right' } }, narrow),
        series: sets.map(function (s, i) {
          return {
            name: s.name,
            type: 'bar',
            stack: narrow ? undefined : 'bs',
            barMaxWidth: narrow ? 20 : 32,
            barGap: '20%',
            itemStyle: { color: s.color },
            label: {
              show: true,
              // 桌機堆疊：負債段靠左起排（2023 段較窄，置中會被裁切）
              position: narrow ? 'right' : (i === 0 ? 'insideLeft' : 'inside'),
              distance: 8,
              fontSize: 12,
              fontFamily: 'Jost',
              fontWeight: 700,
              color: narrow ? c.black : '#fff',
              formatter: function (p) { return fmt(p.value); }
            },
            data: s.data
          };
        })
      });
    },
    eps: function (narrow) {
      const values = [1.69, 1.92, 2.01];
      return Object.assign({}, chartKit.base, {
        grid: { left: 8, right: 24, top: 32, bottom: 0, containLabel: true },
        tooltip: Object.assign({}, tip, {
          axisPointer: { type: 'line', lineStyle: { color: 'rgba(0, 0, 0, .1)' } },
          formatter: function (params) {
            return '<b>' + params[0].name + ' 年</b><br>' + chartKit.dot(params[0].color) + '每股盈餘：' + values[params[0].dataIndex].toFixed(2);
          }
        }),
        xAxis: Object.assign({}, catAxis, { data: years, boundaryGap: true, axisLabel: Object.assign({}, catAxis.axisLabel, { fontFamily: 'Jost' }) }),
        yAxis: valAxis({ min: 1.4, max: 2.2, interval: 0.2, axisLabel: { formatter: function (v) { return v.toFixed(2); } } }, narrow),
        series: [{
          type: 'line',
          symbol: 'circle',
          symbolSize: 12,
          lineStyle: { color: c.theme, width: 3 },
          label: {
            show: true,
            position: 'top',
            distance: 10,
            fontSize: 15,
            fontFamily: 'Jost',
            fontWeight: 700,
            color: c.black,
            formatter: function (p) { return values[p.dataIndex].toFixed(2); }
          },
          data: values.map(function (v, i) {
            return { value: v, itemStyle: { color: yearColors[i === 2 ? 2 : 1] } };
          })
        }]
      });
    }
  };
  document.querySelectorAll('.fin-chart').forEach(function (el) {
    const build = builders[el.dataset.fin];
    if (!build) return;
    const chart = chartKit.init(el);
    chartKit.onView(el, function () { chart.setOption(build(el.clientWidth < 420)); });
  });
})();

/* ========== 財務資訊其餘四項：小長條卡（report_2 .fin-mini，同 social_2 pay-bar 樣式） ==========
   營業外收入及支出、本期綜合損益總額、股利、員工薪資各一張，三個年度（仟元，照原表）；
   年份色同全站：2023、2024 theme，2025 orange；負值照原表加括號，柱子往零軸下方畫、數值標在柱底 */
(function () {
  const els = document.querySelectorAll('.fin-mini');
  if (!els.length || typeof echarts === 'undefined') return;

  const c = chartKit.colors;
  const yearColors = [c.theme, c.theme, c.orange];
  const years = ['2023', '2024', '2025'];
  const data = {
    nonop: { values: [6635, -70354, -139022], min: -200000, max: 50000, step: 50000 },
    income: { values: [406795, 1037795, 371717] },
    dividend: { values: [148786, 156271, 165167] },
    salary: { values: [301578, 379194, 448913] }
  };
  const money = function (v) { return v < 0 ? '(' + chartKit.fmt(-v) + ')' : chartKit.fmt(v); };

  els.forEach(function (el) {
    const set = data[el.dataset.mini];
    if (!set) return;

    function build() {
      const narrow = el.clientWidth < 420;
      // 全為正值用全站自動刻度；營業外收支有負值，刻度寫死
      let axis, labelW;
      if (set.min === undefined) {
        const y = chartKit.valueAxis(Math.max.apply(null, set.values), narrow);
        axis = y.axis;
        labelW = y.width;
      } else {
        const base = chartKit.valueAxis(set.max, narrow).axis;
        axis = Object.assign({}, base, {
          min: set.min,
          max: set.max,
          interval: set.step,
          axisLabel: Object.assign({}, base.axisLabel, { formatter: function (v) { return money(v); } })
        });
        labelW = money(set.min).length * (narrow ? 7 : 9) + 16;
      }
      return Object.assign({}, chartKit.base, {
        grid: { left: labelW, right: 8, top: 40, bottom: 36 },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(0, 0, 0, .04)' } },
          textStyle: { color: c.black, fontSize: 16 },
          formatter: function (params) {
            const p = params[0];
            return '<b>' + p.name + ' 年</b><br>' + chartKit.dot(p.color) + money(p.value) + ' 仟元';
          }
        },
        // 年份軸固定在圖底（有負值時不跟著零軸跑到中間）
        xAxis: {
          type: 'category',
          data: years,
          axisLine: { onZero: false, lineStyle: { color: c.theme, width: 1 } },
          axisTick: { show: false },
          axisLabel: { margin: 12, fontSize: 16, fontFamily: 'Jost', color: c.theme }
        },
        yAxis: axis,
        series: [{
          type: 'bar',
          barMaxWidth: 40,
          label: {
            show: true,
            position: 'top',
            distance: 6,
            fontSize: narrow ? 14 : 16,
            fontFamily: 'Jost',
            fontWeight: 700,
            color: c.black,
            formatter: function (p) { return money(p.value); }
          },
          data: set.values.map(function (v, i) {
            const item = { value: v, itemStyle: { color: yearColors[i] } };
            if (v < 0) item.label = { position: 'bottom' };
            return item;
          })
        }]
      });
    }

    const chart = chartKit.init(el);
    let drawn = false;
    chartKit.onView(el, function () { drawn = true; chart.setOption(build()); });
    window.addEventListener('resize', function () { if (drawn) chart.setOption(build()); });
  });
})();
