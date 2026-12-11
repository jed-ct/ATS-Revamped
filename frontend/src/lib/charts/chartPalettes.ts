import type * as echarts from "echarts";
import type {
  AnnualGraduatePoint,
  CollegeStat,
  DegreeStat,
  DegreeTypeStat,
  EmploymentStatusStat,
  LatinHonorStat,
} from "@/types/analytics";

export const CHART_BG = "#f4f4f4";

export const CHART_PALETTES = {
  yellow: ["#a37018", "#FFAD0F", "#ffd694"],
  terracottaFive: ["#890a00", "#c95338", "#df8162", "#ecac99", "#f8d7d0"],
  green: ["#094424", "#1b5e36", "#2f7a49", "#4f9762", "#7ab57d", "#a9d198"],
  upColors: ["#db8b00", "#B43C25", "#2c8442"],
  // Exact 18-stop gradient from shared/js/home-analytics.js & analytics-handler.js
  degreeGradient: [
    "#094424",
    "#0f5a30",
    "#1a7037",
    "#2c8442",
    "#4a9854",
    "#69ac69",
    "#89bf80",
    "#a9d198",
    "#c8e0af",
    "#f8d7d0",
    "#f2c2b5",
    "#ecac99",
    "#e6967d",
    "#df8162",
    "#d76a4d",
    "#c95338",
    "#b43c25",
    "#890a00",
  ],
};

function formatChartLabel(text: string, maxCharsPerLine: number, maxLines: number): string {
  if (!text) return "";
  const words = String(text).split(" ");
  let lines: string[] = [];
  let currentLine = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if ((currentLine + word).length > maxCharsPerLine) {
      if (currentLine.length > 0) {
        lines.push(currentLine.trim());
        currentLine = `${word} `;
      } else {
        lines.push(`${word.substring(0, maxCharsPerLine - 1)}-`);
        currentLine = `${word.substring(maxCharsPerLine - 1)} `;
      }
    } else {
      currentLine += `${word} `;
    }
  }
  if (currentLine) lines.push(currentLine.trim());

  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let lastLine = lines[lines.length - 1];
    if (lastLine.length > maxCharsPerLine - 3) {
      lastLine = lastLine.substring(0, maxCharsPerLine - 3);
    }
    lines[lines.length - 1] = `${lastLine}...`;
  }

  return lines.join("\n");
}

function emptyStateTitle(show: boolean): echarts.TitleComponentOption {
  return {
    show,
    text: "No data available for the selected filters.",
    left: "center",
    top: "center",
    textStyle: {
      color: "#6a6a6a",
      fontSize: 14,
      fontWeight: 500,
      fontFamily: "Outfit, sans-serif",
    },
  };
}

export function buildAnnualGraduatesOption(data: AnnualGraduatePoint[]): echarts.EChartsOption {
  const isEmpty = data.length === 0;
  return {
    backgroundColor: CHART_BG,
    title: emptyStateTitle(isEmpty),
    tooltip: {
      trigger: "axis",
      extraCssText: "z-index: 990 !important;",
      confine: true,
      transitionDuration: 0.2,
      backgroundColor: "#ffffff",
      borderColor: "#b43c25",
      borderWidth: 1,
      textStyle: { color: "#6D6F72", fontFamily: "Outfit, sans-serif", fontSize: 12 },
    },
    grid: { top: 12, bottom: 10, left: 10, right: 25, containLabel: true },
    xAxis: {
      type: "category",
      data: data.map((d) => String(d.yearGraduated)),
      boundaryGap: false,
      axisLabel: {
        interval: data.length > 12 ? 3 : "auto",
        color: "#6a6a6a",
        fontFamily: "Outfit, sans-serif",
        fontSize: 11,
      },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: "#dddddd" } },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value",
      min: 0,
      minInterval: 1,
      axisLabel: { color: "#6a6a6a", fontFamily: "Outfit, sans-serif", fontSize: 11 },
      axisTick: { show: false },
      axisLine: { show: false },
      splitLine: { lineStyle: { color: "#eceff3", type: "dashed" } },
    },
    series: isEmpty
      ? []
      : [
          {
            name: "Total Graduates",
            type: "line",
            smooth: 0.35,
            symbol: "circle",
            symbolSize: 9,
            data: data.map((d) => d.count),
            itemStyle: { color: "#b43c25" },
            lineStyle: { color: "#b43c25", width: 2, cap: "round", join: "round" },
            areaStyle: { color: "rgba(180, 60, 37, 0.10)" },
            emphasis: { focus: "series" },
          },
        ],
  };
}

/**
 * Exact port of the custom right-side colored ECharts graphic legend from
 * shared/js/home-analytics.js and shared/js/analytics-handler.js.
 */
export function buildDegreeDistributionOption(
  data: DegreeStat[],
  compact = false
): (chart: echarts.ECharts) => echarts.EChartsOption {
  return (chart: echarts.ECharts) => {
    const isEmpty = data.length === 0;
    const palette = CHART_PALETTES.degreeGradient;
    const programs = data.map((d) => d.degreeName || "Unknown Program");
    const counts = data.map((d) => d.count);

    const barColors = programs.map((_, idx) => {
      const t = programs.length <= 1 ? 0 : idx / (programs.length - 1);
      const pIdx = Math.round(t * (palette.length - 1));
      return palette[pIdx];
    });

    const width = chart.getWidth() || 400;
    const isMobile = compact || width <= 430;
    const isTablet = !isMobile && width <= 760;

    const numColumns = programs.length > (compact ? 10 : 12) ? 2 : 1;
    const itemsPerCol = Math.max(1, Math.ceil(programs.length / numColumns));
    const baseTextWidth = isMobile ? 96 : isTablet ? 124 : 152;
    const legendTextWidth = numColumns === 2 ? Math.round(baseTextWidth * 0.72) : baseTextWidth;
    const legendIconSize = isMobile ? 6 : 8;
    const lineHeight = isMobile ? 9 : 11;
    const itemSpacing = isMobile ? 3 : 4;
    const columnGap = isMobile ? 6 : 10;
    const singleColWidth = legendIconSize + 5 + legendTextWidth;
    const legendPanelWidth = singleColWidth * numColumns + columnGap * (numColumns - 1);

    let currentLegendY = 0;
    let currentColumn = 0;

    const legendGraphics = programs.map((program, index) => {
      if (index > 0 && index % itemsPerCol === 0) {
        currentColumn++;
        currentLegendY = 0;
      }

      const maxChars = numColumns === 2 ? (isMobile ? 16 : 18) : isMobile ? 22 : 28;
      const formattedText = formatChartLabel(program, maxChars, 2);
      const numLines = formattedText.split("\n").length;
      const xOffset = currentColumn * (singleColWidth + columnGap);
      const groupHeight = Math.max(legendIconSize, numLines * lineHeight);

      const group = {
        type: "group" as const,
        y: currentLegendY,
        x: xOffset,
        children: [
          {
            type: "rect" as const,
            shape: { x: 0, y: 0, width: singleColWidth, height: groupHeight },
            style: { fill: "rgba(0, 0, 0, 0.01)" },
            tooltip: {
              show: true,
              confine: true,
              padding: 0,
              borderWidth: 0,
              backgroundColor: "transparent",
              extraCssText: "box-shadow: none; z-index: 990 !important;",
              formatter: () => {
                const color = barColors[index] || "#d9d9d9";
                const count = counts[index] || 0;
                return `<div style="background-color:#ffffff;border:1px solid ${color};border-radius:4px;padding:8px 10px;box-shadow:0 2px 6px rgba(0,0,0,0.15);pointer-events:none;font-family:Outfit,sans-serif;font-size:12px;"><div style="font-weight:700;color:#333;">${program}</div><div style="color:#555;margin-top:2px;">Graduates: <strong>${count}</strong></div></div>`;
              },
            },
            onmouseover: () => {
              if (!chart.isDisposed()) {
                chart.dispatchAction({ type: "highlight", seriesIndex: 0, dataIndex: index });
              }
            },
            onmouseout: () => {
              if (!chart.isDisposed()) {
                chart.dispatchAction({ type: "downplay", seriesIndex: 0, dataIndex: index });
              }
            },
          },
          {
            type: "rect" as const,
            shape: { x: 0, y: 1.5, width: legendIconSize, height: legendIconSize, r: 1 },
            style: { fill: barColors[index] },
            silent: true,
          },
          {
            type: "text" as const,
            style: {
              x: legendIconSize + 4,
              y: 0,
              text: formattedText,
              fill: "#6a6a6a",
              font: `${isMobile ? 8 : 10}px Outfit, sans-serif`,
              lineHeight,
              width: legendTextWidth,
              verticalAlign: "top" as const,
            },
            silent: true,
          },
        ],
      };

      currentLegendY += groupHeight + itemSpacing;
      return group;
    });

    const grid = isMobile
      ? { top: 16, bottom: 12, left: 32, right: legendPanelWidth + 10, containLabel: false }
      : isTablet
        ? { top: 18, bottom: 12, left: 36, right: legendPanelWidth + 14, containLabel: false }
        : { top: 20, bottom: 14, left: 40, right: legendPanelWidth + 18, containLabel: false };

    return {
      backgroundColor: CHART_BG,
      title: emptyStateTitle(isEmpty),
      tooltip: {
        show: true,
        trigger: "item",
        confine: true,
        extraCssText: "z-index: 990 !important;",
        backgroundColor: "#ffffff",
        borderWidth: 1,
        textStyle: { color: "#333", fontFamily: "Outfit, sans-serif", fontSize: 12 },
        formatter: (params: unknown) => {
          const p = params as { name?: string; value?: number; color?: string };
          return `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${p.color};margin-right:6px;"></span><strong>${p.name}</strong><br/>Graduates: <strong>${p.value}</strong>`;
        },
      },
      grid,
      graphic: isEmpty
        ? []
        : [
            {
              type: "group",
              right: isMobile ? 4 : 8,
              top: isMobile ? 8 : 12,
              children: legendGraphics,
            },
          ],
      xAxis: {
        type: "category",
        data: programs,
        axisLabel: { show: false },
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#dddddd" } },
      },
      yAxis: {
        type: "value",
        min: 0,
        minInterval: 1,
        axisLabel: { color: "#6a6a6a", fontFamily: "Outfit, sans-serif", fontSize: isMobile ? 10 : 11 },
        axisTick: { show: false },
        axisLine: { show: false },
        splitLine: { lineStyle: { color: "#eceff3", type: "dashed" } },
      },
      series: isEmpty
        ? []
        : [
            {
              name: "Graduates",
              type: "bar",
              barMaxWidth: isMobile ? 22 : 30,
              barCategoryGap: isMobile ? "42%" : "34%",
              data: data.map((d, idx) => ({
                name: d.degreeName,
                value: d.count,
                itemStyle: {
                  color: barColors[idx],
                  borderRadius: [4, 4, 0, 0],
                },
              })),
            },
          ],
    };
  };
}

export function buildDonutOption(
  items: Array<{ name: string; value: number }>,
  palette: string[],
  isMobile: boolean
): echarts.EChartsOption {
  const isEmpty = items.length === 0;
  return {
    backgroundColor: CHART_BG,
    color: palette,
    title: emptyStateTitle(isEmpty),
    tooltip: {
      trigger: "item",
      extraCssText: "z-index: 990 !important;",
      confine: true,
      formatter: "<strong>{b}</strong><br/>Count: <strong>{c}</strong> ({d}%)",
      textStyle: { fontFamily: "Outfit, sans-serif", fontSize: 12 },
    },
    legend: isMobile
      ? {
          type: "scroll",
          orient: "horizontal",
          bottom: 4,
          left: "center",
          textStyle: { fontFamily: "Outfit, sans-serif", fontSize: 11, color: "#333" },
        }
      : {
          type: "scroll",
          orient: "vertical",
          right: 12,
          top: "middle",
          itemWidth: 12,
          itemHeight: 12,
          textStyle: { fontFamily: "Outfit, sans-serif", fontSize: 12, color: "#333" },
        },
    series: isEmpty
      ? []
      : [
          {
            type: "pie",
            radius: isMobile ? ["38%", "64%"] : ["42%", "70%"],
            center: isMobile ? ["50%", "44%"] : ["36%", "50%"],
            avoidLabelOverlap: true,
            itemStyle: { borderColor: CHART_BG, borderWidth: 2 },
            label: { show: false },
            emphasis: { label: { show: false }, scaleSize: 6 },
            data: items,
          },
        ],
  };
}

export function buildEmploymentStatusOption(
  data: EmploymentStatusStat[]
): echarts.EChartsOption {
  const sorted = [...data].sort((a, b) => a.count - b.count);
  const isEmpty = sorted.length === 0;
  const palette = CHART_PALETTES.green;

  return {
    backgroundColor: CHART_BG,
    title: emptyStateTitle(isEmpty),
    tooltip: {
      trigger: "item",
      extraCssText: "z-index: 990 !important;",
      confine: true,
      formatter: "<strong>{b}</strong><br/>Alumni: <strong>{c}</strong>",
      textStyle: { fontFamily: "Outfit, sans-serif", fontSize: 12 },
    },
    grid: { top: 18, right: 44, bottom: 20, left: 130 },
    xAxis: {
      type: "value",
      minInterval: 1,
      axisLabel: { color: "#555", fontFamily: "Outfit, sans-serif", fontSize: 11 },
      splitLine: { lineStyle: { color: "rgba(0,0,0,0.06)" } },
    },
    yAxis: {
      type: "category",
      data: sorted.map((d) => d.employmentStatus),
      axisLabel: { color: "#333", fontFamily: "Outfit, sans-serif", fontSize: 12 },
      axisLine: { lineStyle: { color: "#ccc" } },
    },
    series: isEmpty
      ? []
      : [
          {
            type: "bar",
            barMaxWidth: 26,
            data: sorted.map((d, idx) => ({
              value: d.count,
              itemStyle: {
                color: palette[(sorted.length - 1 - idx) % palette.length],
                borderRadius: [0, 8, 8, 0],
              },
            })),
            label: {
              show: true,
              position: "right",
              color: "#333",
              fontWeight: 600,
              fontFamily: "Outfit, sans-serif",
            },
          },
        ],
  };
}

export function mapLatinHonorsToDonut(data: LatinHonorStat[]) {
  return data.map((d) => ({ name: d.latinHonor, value: d.count }));
}

export function mapDegreeTypesToDonut(data: DegreeTypeStat[]) {
  return data.map((d) => ({ name: d.degreeTypeName, value: d.count }));
}

export function mapCollegesToDonut(data: CollegeStat[]) {
  return data.map((d) => ({ name: d.collegeName, value: d.count }));
}
