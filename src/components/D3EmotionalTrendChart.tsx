import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { DailyReflection } from '../types';
import { Sparkles, Heart, Sun, Feather } from 'lucide-react';

interface D3EmotionalTrendChartProps {
  reflections: DailyReflection[];
  days?: number;
}

interface HoveredPoint {
  x: number;
  y: number;
  reflection: DailyReflection;
}

export const D3EmotionalTrendChart: React.FC<D3EmotionalTrendChartProps> = ({
  reflections,
  days = 30,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPoint | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 320 });

  // The selected window: today plus the days - 1 calendar days before it (local time)
  const windowStart = useMemo(() => d3.timeDay.offset(d3.timeDay.floor(new Date()), -(days - 1)), [days, reflections]);

  // Reflections inside that window, oldest first
  const chartData = useMemo(() => {
    const from = windowStart.getTime();
    return reflections
      .filter(r => typeof r.timestamp === 'number' && r.timestamp >= from)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [reflections, windowStart]);

  // Track container width changes responsively
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const w = containerRef.current.clientWidth;
        setDimensions({
          width: Math.max(340, w),
          height: Math.min(360, Math.max(260, Math.round(w * 0.38))),
        });
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Render D3 chart
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    // Always clear first, so an emptied journal (e.g. after locking) leaves no old drawing behind
    svg.selectAll('*').remove();
    if (chartData.length === 0) return;

    const { width, height } = dimensions;
    // Narrow screens show just the number on the left axis, wide ones the full label
    const compactLabels = width < 560;
    const margin = { top: 30, right: 35, bottom: 45, left: compactLabels ? 36 : 132 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    if (innerWidth <= 0 || innerHeight <= 0) return;

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Definitions: Gradients and Glow filters
    const defs = svg.append('defs');

    // 1. Soothing Peaceful Line Gradient (Muted Sage -> Warm Honey Ochre -> Dusty Rose)
    const lineGradient = defs
      .append('linearGradient')
      .attr('id', 'pranaLineGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');

    lineGradient.append('stop').attr('offset', '0%').attr('stop-color', '#2BA59A'); // Muted sage peace
    lineGradient.append('stop').attr('offset', '50%').attr('stop-color', '#F59E0B'); // Warm honey abundance
    lineGradient.append('stop').attr('offset', '100%').attr('stop-color', '#EC6A9C'); // Dusty rose glow

    // 2. Area Under Curve Gradient with soft subtle opacity
    const areaGradient = defs
      .append('linearGradient')
      .attr('id', 'pranaAreaGradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    areaGradient.append('stop').attr('offset', '0%').attr('stop-color', '#EC6A9C').attr('stop-opacity', 0.22);
    areaGradient.append('stop').attr('offset', '50%').attr('stop-color', '#F59E0B').attr('stop-opacity', 0.10);
    areaGradient.append('stop').attr('offset', '100%').attr('stop-color', '#2BA59A').attr('stop-opacity', 0.00);

    // Scales
    const xScale = d3
      .scaleTime()
      .domain([windowStart, new Date(Math.max(Date.now(), chartData[chartData.length - 1].timestamp))])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain([1, 5.2]) // 1 to 5 with breathing room for 5 (bliss)
      .range([innerHeight, 0]);

    // Horizontal Calm Guidelines
    const levels = [1, 2, 3, 4, 5];
    const levelLabels: Record<number, string> = {
      5: '5 · Radiant Bliss',
      4: '4 · Harmonious Flow',
      3: '3 · Centered Calm',
      2: '2 · Gentle Rest',
      1: '1 · Seeking Light',
    };

    levels.forEach((lvl) => {
      const y = yScale(lvl);
      g.append('line')
        .attr('x1', 0)
        .attr('y1', y)
        .attr('x2', innerWidth)
        .attr('y2', y)
        .attr('stroke', 'currentColor')
        .attr('class', 'text-stone-200/80 dark:text-stone-800/80')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', lvl === 3 || lvl === 5 ? '4 4' : '2 6');

      // Left axis label
      g.append('text')
        .attr('x', -10)
        .attr('y', y + 3.5)
        .attr('text-anchor', 'end')
        .attr('class', 'text-[10px] font-mono fill-stone-500 dark:fill-stone-400 font-medium')
        .text(compactLabels ? String(lvl) : levelLabels[lvl] || lvl);
    });

    // 30-Day Mean Reference Guideline
    const avgScore = d3.mean(chartData, (d) => d.moodRating) || 4.2;
    const avgY = yScale(avgScore);
    g.append('line')
      .attr('x1', 0)
      .attr('y1', avgY)
      .attr('x2', innerWidth)
      .attr('y2', avgY)
      .attr('stroke', '#F59E0B')
      .attr('stroke-width', 1.2)
      .attr('stroke-dasharray', '5 5')
      .attr('stroke-opacity', 0.6);

    g.append('text')
      .attr('x', innerWidth - 6)
      .attr('y', avgY - 6)
      .attr('text-anchor', 'end')
      .attr('class', 'text-[10px] font-mono fill-stone-600 dark:fill-stone-400 font-medium')
      .text(`${days}-Day Average: ${avgScore.toFixed(2)} / 5`);

    // D3 Area Generator
    const areaGenerator = d3
      .area<DailyReflection>()
      .x((d) => xScale(new Date(d.timestamp)))
      .y0(innerHeight)
      .y1((d) => yScale(d.moodRating))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(chartData)
      .attr('fill', 'url(#pranaAreaGradient)')
      .attr('d', areaGenerator);

    // D3 Line Generator
    const lineGenerator = d3
      .line<DailyReflection>()
      .x((d) => xScale(new Date(d.timestamp)))
      .y((d) => yScale(d.moodRating))
      .curve(d3.curveMonotoneX);

    // Crisp soothing primary line
    g.append('path')
      .datum(chartData)
      .attr('fill', 'none')
      .attr('stroke', 'url(#pranaLineGradient)')
      .attr('stroke-width', 2.4)
      .attr('stroke-linecap', 'round')
      .attr('d', lineGenerator);

    // Individual Node Dots along the trajectory
    chartData.forEach((d) => {
      const cx = xScale(new Date(d.timestamp));
      const cy = yScale(d.moodRating);

      // Harmonious earth tones based on score
      const dotColor = d.moodRating >= 5 ? '#EC6A9C' : d.moodRating === 4 ? '#F59E0B' : '#2BA59A';

      g.append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', 4)
        .attr('fill', dotColor)
        .attr('stroke', '#ffffff')
        .attr('stroke-width', 1.8)
        .attr('class', 'transition-transform cursor-pointer');
    });

    // X-Axis (Date intervals)
    // Evenly spaced day ticks. (d3's automatic ticks add one at every month
    // boundary, which made labels like "Oct 31" and "Nov 01" collide.)
    const tickCount = Math.min(8, Math.max(3, Math.floor(innerWidth / 80)));
    const [startDate, endDate] = xScale.domain();
    const spanDays = Math.max(1, d3.timeDay.count(startDate, endDate));
    const step = Math.max(1, Math.ceil(spanDays / (tickCount - 1)));
    const tickValues = d3.range(0, spanDays + 1, step).map(i => d3.timeDay.offset(d3.timeDay.ceil(startDate), i))
      .filter(d => d <= endDate);
    const xAxis = d3
      .axisBottom<Date>(xScale)
      .tickValues(tickValues)
      .tickFormat((d) => d3.timeFormat('%b %d')(d as Date))
      .tickSize(0)
      .tickPadding(12);

    const xAxisGroup = g
      .append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis);

    xAxisGroup.select('.domain').remove();
    xAxisGroup.selectAll('text').attr('class', 'text-[11px] font-mono fill-stone-600 dark:fill-stone-400 font-medium');

    // Interactive Overlay for Mouse / Touch Hover
    const bisectDate = d3.bisector<DailyReflection, Date>((d) => new Date(d.timestamp)).center;

    svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair')
      .on('mousemove touchmove', function (event) {
        const [mx] = d3.pointer(event, this);
        const adjX = mx - margin.left;
        if (adjX < 0 || adjX > innerWidth) return;

        const xDate = xScale.invert(adjX);
        const index = bisectDate(chartData, xDate);
        const d = chartData[index];
        if (!d) return;

        const cx = xScale(new Date(d.timestamp)) + margin.left;
        const cy = yScale(d.moodRating) + margin.top;

        setHoveredPoint({
          x: cx,
          y: cy,
          reflection: d,
        });
      })
      .on('mouseleave touchend', function () {
        setHoveredPoint(null);
      });
  }, [chartData, dimensions, windowStart, days]);

  return (
    <div className="space-y-4">
      {/* Visual Chart Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-stone-500 dark:bg-stone-400" />
          <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
            30-Day Emotional Trajectory (D3.js Monotone Curve)
          </span>
        </div>

        {/* Legend: Peace, Abundance, Glow */}
        <div className="flex items-center gap-4 text-xs font-medium text-stone-600 dark:text-stone-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2BA59A]" />
            <span>Tranquil Peace</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            <span>Golden Abundance</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EC6A9C]" />
            <span>Beauty &amp; Radiance</span>
          </div>
        </div>
      </div>

      {/* Responsive Chart Container with Floating Tooltip */}
      <div
        ref={containerRef}
        className="relative w-full rounded-2xl bg-stone-50/70 dark:bg-stone-900/60 border border-stone-200/90 dark:border-stone-800/90 p-2 sm:p-4 shadow-xs overflow-hidden"
      >
        {chartData.length < 2 && (
          <div className="absolute inset-0 z-10 flex items-center justify-center p-6 text-center">
            <p className="max-w-sm text-sm text-stone-600 dark:text-stone-400 bg-white/80 dark:bg-stone-900/80 rounded-xl px-4 py-3">
              {chartData.length === 0
                ? reflections.length > 0
                  ? `No check-ins in the last ${days} days. Your next one will start a new trend here.`
                  : 'Your mood trend will appear here after a couple of daily check-ins.'
                : reflections.length > 1
                  ? `Only one check-in in the last ${days} days. Pick a longer range to see more.`
                  : 'One check-in so far. Come back tomorrow to start seeing your trend.'}
            </p>
          </div>
        )}
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          className="w-full h-auto overflow-visible select-none"
        />

        {/* Dynamic Tooltip on Hover / Touch */}
        {hoveredPoint && (
          <div
            style={{
              left: `${Math.min(dimensions.width - 240, Math.max(16, hoveredPoint.x - 110))}px`,
              top: `${Math.max(12, hoveredPoint.y - 125)}px`,
            }}
            className="absolute z-20 pointer-events-none w-56 p-3 rounded-xl bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border border-stone-200 dark:border-stone-700 shadow-xl space-y-1.5 transition-all duration-75"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-stone-900 dark:text-stone-100 font-mono">
                {hoveredPoint.reflection.date}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold btn-sunrise shadow-xs text-white">
                {hoveredPoint.reflection.moodRating}.0 / 5
              </span>
            </div>

            <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 truncate">
              {hoveredPoint.reflection.primaryEmotion}
            </div>

            <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-2 italic leading-relaxed">
              "{hoveredPoint.reflection.morningIntention}"
            </p>

            <div className="pt-1 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-[10px] text-stone-600 dark:text-stone-400 font-mono">
              <span>{hoveredPoint.reflection.mindfulMinutes}m presence</span>
              <span>{hoveredPoint.reflection.affirmationsListened} affirmations</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
