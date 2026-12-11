"use client";

import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as echarts from "echarts";

export interface EChartBoxHandle {
  captureSnapshot: () => string;
  resize: () => void;
}

interface EChartBoxProps {
  id: string;
  option: echarts.EChartsOption | ((chart: echarts.ECharts) => echarts.EChartsOption) | null;
  className?: string;
}

export const EChartBox = forwardRef<EChartBoxHandle, EChartBoxProps>(function EChartBox(
  { id, option, className },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      if (!chartRef.current || chartRef.current.isDisposed()) return "";
      try {
        return chartRef.current.getDataURL({
          type: "jpeg",
          pixelRatio: 1.6,
          backgroundColor: "#f4f4f4",
        });
      } catch {
        return "";
      }
    },
    resize: () => {
      if (chartRef.current && !chartRef.current.isDisposed()) {
        chartRef.current.resize();
      }
    },
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el);
    chartRef.current = chart;

    let timer: number | undefined;
    const handleResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!chart.isDisposed()) chart.resize();
      }, 160);
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
      if (!chart.isDisposed()) chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || chart.isDisposed() || !option) return;
    const resolved = typeof option === "function" ? option(chart) : option;
    chart.setOption(resolved, true);
  }, [option]);

  return <div id={id} ref={containerRef} className={className} />;
});
