'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

type Point3 = [number, number, number];
type Point2 = [number, number];

const CURVATURE_LIMIT = 0.65;
const FLAT_EPSILON = 0.005;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function curvedHypotenuse(a: number, b: number, curvature: number) {
  const flatSquared = a * a + b * b;

  if (Math.abs(curvature) * flatSquared < 1e-5) {
    const a2b2 = (a * b) ** 2;
    const curvedSquared =
      flatSquared -
      (curvature * a2b2) / 3 -
      (curvature * curvature * a2b2 * flatSquared) / 45;
    return Math.sqrt(Math.max(0, curvedSquared));
  }

  if (curvature > 0) {
    const rootK = Math.sqrt(curvature);
    const halfA = Math.sin(0.5 * a * rootK) ** 2;
    const halfB = Math.sin(0.5 * b * rootK) ** 2;
    const halfC = clamp(halfA + halfB - 2 * halfA * halfB, 0, 1);
    return (2 * Math.asin(Math.sqrt(halfC))) / rootK;
  }

  const rootK = Math.sqrt(-curvature);
  const halfA = Math.sinh(0.5 * a * rootK) ** 2;
  const halfB = Math.sinh(0.5 * b * rootK) ** 2;
  return (
    (2 * Math.asinh(Math.sqrt(halfA + halfB + 2 * halfA * halfB))) /
    rootK
  );
}

function angleSum(a: number, b: number, c: number, curvature: number) {
  if (Math.abs(curvature) < 1e-4) return 180;

  const q = Math.sqrt(Math.abs(curvature));
  const aq = a * q;
  const bq = b * q;
  const cq = c * q;

  if (curvature > 0) {
    const angleOppositeA = Math.acos(
      clamp(
        (Math.cos(aq) - Math.cos(bq) * Math.cos(cq)) /
          (Math.sin(bq) * Math.sin(cq)),
        -1,
        1,
      ),
    );
    const angleOppositeB = Math.acos(
      clamp(
        (Math.cos(bq) - Math.cos(aq) * Math.cos(cq)) /
          (Math.sin(aq) * Math.sin(cq)),
        -1,
        1,
      ),
    );
    return ((angleOppositeA + angleOppositeB + Math.PI / 2) * 180) / Math.PI;
  }

  const angleOppositeA = Math.acos(
    clamp(
      (Math.cosh(bq) * Math.cosh(cq) - Math.cosh(aq)) /
        (Math.sinh(bq) * Math.sinh(cq)),
      -1,
      1,
    ),
  );
  const angleOppositeB = Math.acos(
    clamp(
      (Math.cosh(aq) * Math.cosh(cq) - Math.cosh(bq)) /
        (Math.sinh(aq) * Math.sinh(cq)),
      -1,
      1,
    ),
  );
  return ((angleOppositeA + angleOppositeB + Math.PI / 2) * 180) / Math.PI;
}

function surfacePoint(x: number, y: number, curvature: number): Point3 {
  if (curvature > FLAT_EPSILON) {
    const radius = 1 / Math.sqrt(curvature);
    const radial = Math.hypot(x, y);
    if (radial < 1e-7) return [0, 0, 0];
    const scale = (radius * Math.sin(radial / radius)) / radial;
    return [
      x * scale,
      y * scale,
      radius * Math.cos(radial / radius) - radius,
    ];
  }

  if (curvature < -FLAT_EPSILON) {
    return [x, y, 0.22 * -curvature * (x * x - y * y)];
  }

  return [x, y, 0];
}

function hyperbolicRadialPoint(
  distance: number,
  axis: 'x' | 'y',
  curvature: number,
): Point3 {
  const radius = 1 / Math.sqrt(-curvature);
  const diskRadius = 2 * radius * Math.tanh(distance / (2 * radius));
  return surfacePoint(
    axis === 'x' ? diskRadius : 0,
    axis === 'y' ? diskRadius : 0,
    curvature,
  );
}

function trianglePoint(
  route: 'a' | 'b' | 'c',
  progress: number,
  a: number,
  b: number,
  c: number,
  curvature: number,
): Point3 {
  if (curvature > FLAT_EPSILON) {
    const radius = 1 / Math.sqrt(curvature);
    if (route === 'a') return surfacePoint(a * progress, 0, curvature);
    if (route === 'b') return surfacePoint(0, b * progress, curvature);

    const start: Point3 = [
      Math.sin(a / radius),
      0,
      Math.cos(a / radius),
    ];
    const end: Point3 = [
      0,
      Math.sin(b / radius),
      Math.cos(b / radius),
    ];
    const omega = c / radius;
    const sinOmega = Math.sin(omega);
    const startWeight = Math.sin((1 - progress) * omega) / sinOmega;
    const endWeight = Math.sin(progress * omega) / sinOmega;
    return [
      radius * (startWeight * start[0] + endWeight * end[0]),
      radius * (startWeight * start[1] + endWeight * end[1]),
      radius * (startWeight * start[2] + endWeight * end[2]) - radius,
    ];
  }

  if (curvature < -FLAT_EPSILON) {
    if (route === 'a') {
      return hyperbolicRadialPoint(a * progress, 'x', curvature);
    }
    if (route === 'b') {
      return hyperbolicRadialPoint(b * progress, 'y', curvature);
    }

    const radius = 1 / Math.sqrt(-curvature);
    const normalizedC = c / radius;
    const startWeight =
      Math.sinh((1 - progress) * normalizedC) / Math.sinh(normalizedC);
    const endWeight =
      Math.sinh(progress * normalizedC) / Math.sinh(normalizedC);
    const hyperboloidX =
      startWeight * radius * Math.sinh(a / radius);
    const hyperboloidY = endWeight * radius * Math.sinh(b / radius);
    const hyperboloidT =
      startWeight * radius * Math.cosh(a / radius) +
      endWeight * radius * Math.cosh(b / radius);
    const diskX = (2 * radius * hyperboloidX) / (hyperboloidT + radius);
    const diskY = (2 * radius * hyperboloidY) / (hyperboloidT + radius);
    return surfacePoint(diskX, diskY, curvature);
  }

  if (route === 'a') return [a * progress, 0, 0];
  if (route === 'b') return [0, b * progress, 0];
  return [a * (1 - progress), b * progress, 0];
}

function SurfaceCanvas({
  a,
  b,
  c,
  curvature,
}: {
  a: number;
  b: number;
  c: number;
  curvature: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animationFrame = 0;
    let startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * pixelRatio);
      canvas.height = Math.round(rect.height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const project = (point: Point3, width: number, height: number): Point2 => {
      const yaw = -Math.PI / 4;
      const pitch = Math.PI / 3.2;
      const rotatedX = Math.cos(yaw) * point[0] - Math.sin(yaw) * point[1];
      const rotatedY = Math.sin(yaw) * point[0] + Math.cos(yaw) * point[1];
      const viewY = Math.cos(pitch) * rotatedY - Math.sin(pitch) * point[2];
      const scale = Math.min(width / 4.8, height / 3.65);
      return [width * 0.5 + rotatedX * scale, height * 0.51 + viewY * scale];
    };

    const drawPolyline = (
      points: Point3[],
      width: number,
      height: number,
      stroke: string,
      lineWidth: number,
      dash: number[] = [],
    ) => {
      context.beginPath();
      points.forEach((point, index) => {
        const [x, y] = project(point, width, height);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.strokeStyle = stroke;
      context.lineWidth = lineWidth;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.setLineDash(dash);
      context.stroke();
      context.setLineDash([]);
    };

    const drawLabel = (
      text: string,
      point: Point3,
      width: number,
      height: number,
      tone: 'blue' | 'orange',
      offsetX: number,
      offsetY: number,
    ) => {
      const [x, y] = project(point, width, height);
      context.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      const textWidth = context.measureText(text).width;
      const boxX = x + offsetX - textWidth / 2 - 8;
      const boxY = y + offsetY - 12;
      context.fillStyle = 'rgba(247, 245, 239, .94)';
      context.beginPath();
      context.roundRect(boxX, boxY, textWidth + 16, 24, 7);
      context.fill();
      context.strokeStyle = tone === 'orange' ? '#d45f33' : '#2e6171';
      context.lineWidth = 1;
      context.stroke();
      context.fillStyle = tone === 'orange' ? '#9b3f20' : '#194a5b';
      context.textBaseline = 'middle';
      context.fillText(text, boxX + 8, boxY + 12.5);
    };

    const draw = (time: number) => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      context.clearRect(0, 0, width, height);

      const extent = 1.85;
      const steps = 44;
      const gridCount = 9;

      const vignette = context.createRadialGradient(
        width * 0.5,
        height * 0.42,
        10,
        width * 0.5,
        height * 0.48,
        width * 0.58,
      );
      vignette.addColorStop(0, 'rgba(255,255,255,.72)');
      vignette.addColorStop(1, 'rgba(223,218,204,.08)');
      context.fillStyle = vignette;
      context.fillRect(0, 0, width, height);

      for (let line = 0; line < gridCount; line += 1) {
        const fixed = -extent + (line / (gridCount - 1)) * extent * 2;
        const firstDirection: Point3[] = [];
        const secondDirection: Point3[] = [];
        for (let step = 0; step <= steps; step += 1) {
          const variable = -extent + (step / steps) * extent * 2;
          firstDirection.push(surfacePoint(fixed, variable, curvature));
          secondDirection.push(surfacePoint(variable, fixed, curvature));
        }
        const opacity = line === Math.floor(gridCount / 2) ? 0.3 : 0.15;
        drawPolyline(
          firstDirection,
          width,
          height,
          `rgba(31, 64, 70, ${opacity})`,
          line === Math.floor(gridCount / 2) ? 1.2 : 0.8,
        );
        drawPolyline(
          secondDirection,
          width,
          height,
          `rgba(31, 64, 70, ${opacity})`,
          line === Math.floor(gridCount / 2) ? 1.2 : 0.8,
        );
      }

      const buildRoute = (route: 'a' | 'b' | 'c') =>
        Array.from({ length: 65 }, (_, index) =>
          trianglePoint(route, index / 64, a, b, c, curvature),
        );

      const routeA = buildRoute('a');
      const routeB = buildRoute('b');
      const routeC = buildRoute('c');
      drawPolyline(routeA, width, height, 'rgba(255,255,255,.92)', 8);
      drawPolyline(routeB, width, height, 'rgba(255,255,255,.92)', 8);
      drawPolyline(routeC, width, height, 'rgba(255,255,255,.92)', 9);
      drawPolyline(routeA, width, height, '#2e6171', 3.5, [8, 5]);
      drawPolyline(routeB, width, height, '#2e6171', 3.5, [8, 5]);
      drawPolyline(routeC, width, height, '#d45f33', 4.5);

      const markerSize = 0.13;
      const marker = [
        trianglePoint('a', markerSize / a, a, b, c, curvature),
        surfacePoint(markerSize, markerSize, curvature),
        trianglePoint('b', markerSize / b, a, b, c, curvature),
      ];
      drawPolyline(marker, width, height, '#244e5b', 1.5);

      const origin = project([0, 0, 0], width, height);
      context.beginPath();
      context.arc(origin[0], origin[1], 4.5, 0, Math.PI * 2);
      context.fillStyle = '#173f4d';
      context.fill();
      context.strokeStyle = '#ffffff';
      context.lineWidth = 2;
      context.stroke();

      const movingProgress = reducedMotion.matches
        ? 0.62
        : ((time - startTime) % 4200) / 4200;
      const movingPoint = project(
        trianglePoint('c', movingProgress, a, b, c, curvature),
        width,
        height,
      );
      context.beginPath();
      context.arc(movingPoint[0], movingPoint[1], 5.5, 0, Math.PI * 2);
      context.fillStyle = '#f7f5ef';
      context.fill();
      context.strokeStyle = '#d45f33';
      context.lineWidth = 3;
      context.stroke();

      drawLabel(
        `a = ${a.toFixed(2)}`,
        trianglePoint('a', 0.53, a, b, c, curvature),
        width,
        height,
        'blue',
        -28,
        20,
      );
      drawLabel(
        `b = ${b.toFixed(2)}`,
        trianglePoint('b', 0.5, a, b, c, curvature),
        width,
        height,
        'blue',
        32,
        18,
      );
      drawLabel(
        `c = ${c.toFixed(3)}`,
        trianglePoint('c', 0.5, a, b, c, curvature),
        width,
        height,
        'orange',
        0,
        -28,
      );

      if (!reducedMotion.matches) {
        animationFrame = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw(startTime);
    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion.matches) draw(performance.now());
    });
    observer.observe(canvas);
    const handleMotionChange = () => {
      window.cancelAnimationFrame(animationFrame);
      startTime = performance.now();
      draw(startTime);
    };
    reducedMotion.addEventListener('change', handleMotionChange);

    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener('change', handleMotionChange);
      window.cancelAnimationFrame(animationFrame);
    };
  }, [a, b, c, curvature]);

  return (
    <canvas
      ref={canvasRef}
      className="surface-canvas"
      aria-label={`A right geodesic triangle with legs ${a.toFixed(2)} and ${b.toFixed(2)}. On curvature ${curvature.toFixed(2)}, its shortest surface route is ${c.toFixed(3)}.`}
      role="img"
    >
      A right geodesic triangle comparing its true shortest route with the flat
      Pythagorean prediction.
    </canvas>
  );
}

function CurvatureChart({
  a,
  b,
  curvature,
  onCurvatureChange,
}: {
  a: number;
  b: number;
  curvature: number;
  onCurvatureChange: (value: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flatC = Math.hypot(a, b);
  const currentC = curvedHypotenuse(a, b, curvature);
  const difference = currentC - flatC;
  const differencePercent = (difference / flatC) * 100;
  const displayedDifference = Math.abs(difference) < 0.0005 ? 0 : difference;

  const samples = useMemo(
    () =>
      Array.from({ length: 181 }, (_, index) => {
        const k =
          -CURVATURE_LIMIT +
          (index / 180) * CURVATURE_LIMIT * 2;
        return { k, c: curvedHypotenuse(a, b, k) };
      }),
    [a, b],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      const left = width < 560 ? 46 : 62;
      const right = 22;
      const top = 34;
      const bottom = 52;
      const plotWidth = width - left - right;
      const plotHeight = height - top - bottom;
      const values = samples.map((sample) => sample.c);
      const rawMin = Math.min(flatC, ...values);
      const rawMax = Math.max(flatC, ...values);
      const rawSpan = Math.max(rawMax - rawMin, 0.02);
      const yMin = rawMin - rawSpan * 0.24;
      const yMax = rawMax + rawSpan * 0.24;

      const xFor = (k: number) =>
        left +
        ((k + CURVATURE_LIMIT) / (CURVATURE_LIMIT * 2)) * plotWidth;
      const yFor = (distance: number) =>
        top + ((yMax - distance) / (yMax - yMin)) * plotHeight;

      context.fillStyle = '#f7f4ec';
      context.fillRect(left, top, plotWidth, plotHeight);
      context.font =
        '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      context.textBaseline = 'middle';
      context.lineWidth = 1;

      for (let index = 0; index <= 4; index += 1) {
        const distance = yMin + (index / 4) * (yMax - yMin);
        const y = yFor(distance);
        context.beginPath();
        context.moveTo(left, y);
        context.lineTo(left + plotWidth, y);
        context.strokeStyle = 'rgba(23, 55, 63, .12)';
        context.setLineDash(index === 0 || index === 4 ? [] : [2, 4]);
        context.stroke();
        context.setLineDash([]);
        context.fillStyle = '#687975';
        context.textAlign = 'right';
        context.fillText(distance.toFixed(3), left - 9, y);
      }

      [-CURVATURE_LIMIT, 0, CURVATURE_LIMIT].forEach((k) => {
        const x = xFor(k);
        context.beginPath();
        context.moveTo(x, top);
        context.lineTo(x, top + plotHeight);
        context.strokeStyle =
          k === 0 ? 'rgba(23, 55, 63, .35)' : 'rgba(23, 55, 63, .12)';
        context.setLineDash(k === 0 ? [4, 5] : []);
        context.stroke();
        context.setLineDash([]);
        context.fillStyle = '#687975';
        context.textAlign = k < 0 ? 'left' : k > 0 ? 'right' : 'center';
        const label = k === 0 ? '0' : `${k > 0 ? '+' : '−'}${Math.abs(k).toFixed(2)}`;
        context.fillText(label, x, top + plotHeight + 20);
      });

      const gapFill = context.createLinearGradient(
        left,
        0,
        left + plotWidth,
        0,
      );
      gapFill.addColorStop(0, 'rgba(46, 97, 113, .25)');
      gapFill.addColorStop(.48, 'rgba(46, 97, 113, .04)');
      gapFill.addColorStop(.52, 'rgba(212, 95, 51, .04)');
      gapFill.addColorStop(1, 'rgba(212, 95, 51, .25)');
      context.beginPath();
      samples.forEach((sample, index) => {
        const x = xFor(sample.k);
        const y = yFor(sample.c);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.lineTo(xFor(CURVATURE_LIMIT), yFor(flatC));
      context.lineTo(xFor(-CURVATURE_LIMIT), yFor(flatC));
      context.closePath();
      context.fillStyle = gapFill;
      context.fill();

      context.beginPath();
      context.moveTo(left, yFor(flatC));
      context.lineTo(left + plotWidth, yFor(flatC));
      context.strokeStyle = '#2e6171';
      context.lineWidth = 2;
      context.setLineDash([8, 6]);
      context.stroke();
      context.setLineDash([]);

      const curveStroke = context.createLinearGradient(
        left,
        0,
        left + plotWidth,
        0,
      );
      curveStroke.addColorStop(0, '#2e6171');
      curveStroke.addColorStop(.5, '#17373f');
      curveStroke.addColorStop(1, '#d45f33');
      context.beginPath();
      samples.forEach((sample, index) => {
        const x = xFor(sample.k);
        const y = yFor(sample.c);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.strokeStyle = curveStroke;
      context.lineWidth = 3.5;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.stroke();

      const currentX = xFor(curvature);
      const currentY = yFor(currentC);
      const flatY = yFor(flatC);
      context.beginPath();
      context.moveTo(currentX, top);
      context.lineTo(currentX, top + plotHeight);
      context.strokeStyle = 'rgba(23, 55, 63, .6)';
      context.lineWidth = 1.2;
      context.setLineDash([3, 5]);
      context.stroke();
      context.setLineDash([]);

      context.beginPath();
      context.moveTo(currentX, currentY);
      context.lineTo(currentX, flatY);
      context.strokeStyle = '#d45f33';
      context.lineWidth = 3;
      context.stroke();

      context.beginPath();
      context.arc(currentX, flatY, 5, 0, Math.PI * 2);
      context.fillStyle = '#f7f4ec';
      context.fill();
      context.strokeStyle = '#2e6171';
      context.lineWidth = 2.5;
      context.stroke();

      context.beginPath();
      context.arc(currentX, currentY, 6, 0, Math.PI * 2);
      context.fillStyle = '#d45f33';
      context.fill();
      context.strokeStyle = '#f7f4ec';
      context.lineWidth = 2.5;
      context.stroke();

      const labelText = `K ${curvature >= 0 ? '+' : '−'}${Math.abs(curvature).toFixed(2)}  ·  c ${currentC.toFixed(3)}`;
      context.font =
        '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      const labelWidth = context.measureText(labelText).width + 18;
      const labelX = clamp(
        currentX - labelWidth / 2,
        left + 5,
        left + plotWidth - labelWidth - 5,
      );
      const labelY = Math.max(top + 7, currentY - 37);
      context.fillStyle = '#17373f';
      context.beginPath();
      context.roundRect(labelX, labelY, labelWidth, 26, 4);
      context.fill();
      context.fillStyle = '#f9f6ed';
      context.textAlign = 'left';
      context.fillText(labelText, labelX + 9, labelY + 13.5);

      context.fillStyle = '#52666a';
      context.font =
        '700 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      context.textAlign = 'left';
      context.fillText('SURFACE DISTANCE c', left, 13);
      context.textAlign = 'center';
      context.fillText(
        'GAUSSIAN CURVATURE K (SURFACE-UNIT⁻²)',
        left + plotWidth / 2,
        height - 9,
      );
    };

    draw();
    let resizeFrame = 0;
    const observer = new ResizeObserver(() => {
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(draw);
    });
    observer.observe(canvas.parentElement ?? canvas);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(resizeFrame);
    };
  }, [curvature, currentC, flatC, samples]);

  const gapMessage =
    difference > 0.0005
      ? 'Pythagoras underestimates the route.'
      : difference < -0.0005
        ? 'Pythagoras overestimates the route.'
        : 'Pythagoras lands exactly on the route.';
  const gapClass =
    difference > 0.0005
      ? 'gap-negative'
      : difference < -0.0005
        ? 'gap-positive'
        : 'gap-flat';

  return (
    <section
      className={`curvature-chart-card ${gapClass}`}
      aria-labelledby="curvature-chart-title"
    >
      <header className="chart-header">
        <div>
          <p className="chart-kicker">Shortest path as a function of K</p>
          <h3 id="curvature-chart-title">Watch the flat prediction miss.</h3>
        </div>
        <div className="chart-legend" aria-label="Chart legend">
          <span><i className="chart-legend-curve" /> true geodesic c(K)</span>
          <span><i className="chart-legend-flat" /> Pythagorean prediction</span>
          <span><i className="chart-legend-gap" /> signed gap c(K) − flat</span>
        </div>
      </header>

      <div className="chart-layout">
        <figure className="chart-figure">
          <div className="chart-canvas-wrap">
            <canvas ref={canvasRef} className="curvature-chart-canvas" aria-hidden="true" />
            <input
              className="chart-scrubber"
              type="range"
              min={-CURVATURE_LIMIT}
              max={CURVATURE_LIMIT}
              step="0.01"
              value={curvature}
              aria-label="Explore the shortest-path chart by Gaussian curvature"
              onChange={(event) =>
                onCurvatureChange(Number(event.target.value))
              }
            />
          </div>
          <figcaption>
            Drag across the graph—or use the curvature control above—to move
            through K. The perpendicular geodesic legs a and b stay fixed;
            adjusting either one redraws the entire curve.
          </figcaption>
        </figure>

        <aside className="chart-reading" aria-label="Current chart reading">
          <p className="chart-reading-kicker">At K = {curvature.toFixed(2)}</p>
          <strong className="chart-current-distance">c = {currentC.toFixed(3)}</strong>
          <p className="chart-gap-message">{gapMessage}</p>

          <dl>
            <div>
              <dt>True surface route</dt>
              <dd>{currentC.toFixed(3)}</dd>
            </div>
            <div>
              <dt>Flat prediction</dt>
              <dd>{flatC.toFixed(3)}</dd>
            </div>
            <div className="chart-difference-row">
              <dt>Difference Δc</dt>
              <dd>{displayedDifference > 0 ? '+' : ''}{displayedDifference.toFixed(3)}</dd>
            </div>
          </dl>

          <div className="chart-percent-gap">
            <span>Difference from flat prediction</span>
            <strong>{formatSigned(differencePercent)}</strong>
          </div>
          <p className="chart-reading-note">
            c is the shortest path constrained to the surface—not a chord through
            the surrounding 3D space.
          </p>
        </aside>
      </div>

      <p className="sr-only" aria-live="polite">
        At curvature {curvature.toFixed(2)}, the true shortest route is{' '}
        {currentC.toFixed(3)} versus the Pythagorean prediction {flatC.toFixed(3)},
        a difference of {displayedDifference.toFixed(3)} surface units.
      </p>
    </section>
  );
}

function formatSigned(value: number, digits = 2) {
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(digits)}%`;
}

export default function Home() {
  const [curvature, setCurvature] = useState(0.42);
  const [a, setA] = useState(1.08);
  const [b, setB] = useState(0.92);

  const measurements = useMemo(() => {
    const c = curvedHypotenuse(a, b, curvature);
    const flatC = Math.hypot(a, b);
    const squaredResidual =
      ((c * c - a * a - b * b) / (a * a + b * b)) * 100;
    const distanceDifference = ((c - flatC) / flatC) * 100;
    const brokenRoute = a + b;
    return {
      c,
      flatC,
      brokenRoute,
      distanceDifference,
      squaredResidual,
      angleSum: angleSum(a, b, c, curvature),
      routeSaving: ((brokenRoute - c) / brokenRoute) * 100,
    };
  }, [a, b, curvature]);

  const mode =
    curvature > FLAT_EPSILON
      ? 'sphere'
      : curvature < -FLAT_EPSILON
        ? 'hyperbolic'
        : 'flat';
  const verdict =
    mode === 'sphere'
      ? 'The surface shortcut is shorter.'
      : mode === 'hyperbolic'
        ? 'The surface shortcut is longer.'
        : 'Pythagoras is exact here.';
  const comparison =
    mode === 'sphere'
      ? 'c² < a² + b²'
      : mode === 'hyperbolic'
        ? 'c² > a² + b²'
        : 'c² = a² + b²';

  const updateCurvature = (next: number) => {
    setCurvature(Math.abs(next) < 0.025 ? 0 : next);
  };

  const sliderPosition =
    ((curvature + CURVATURE_LIMIT) / (CURVATURE_LIMIT * 2)) * 100;

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Not So Pythagoras, home">
          <span className="brand-mark" aria-hidden="true">
            <span />
          </span>
          <span>Not So Pythagoras</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#experiment">Experiment</a>
          <a href="#why">Why it happens</a>
          <a className="nav-cta" href="#the-math">
            Show the math <span aria-hidden="true">↘</span>
          </a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">
            <span>Geometry lab</span>
            <span>Experiment 01</span>
          </p>
          <h1>
            When <em>a² + b²</em>
            <br />
            does not equal <em>c².</em>
          </h1>
          <p className="hero-intro">
            Pythagoras assumes flat space. Bend the geometry, measure along its
            surface, and the shortest route follows a different rule.
          </p>
        </div>
        <aside className="definition-card" aria-label="Key definition">
          <span className="definition-index">01</span>
          <p>
            <strong>Geodesic</strong>
            The shortest route between two points that stays on the surface.
          </p>
        </aside>
      </section>

      <section className="experiment-shell" id="experiment" aria-labelledby="experiment-title">
        <div className="experiment-heading">
          <div>
            <p className="section-kicker">The live experiment</p>
            <h2 id="experiment-title">Bend the metric.</h2>
          </div>
          <p>
            Keep the corner at 90°. Change Gaussian curvature <i>K</i>, then
            watch the true surface route <i>c</i> move away from the flat-space
            prediction.
          </p>
        </div>

        <div className={`simulator-card mode-${mode}`}>
          <div className="visual-panel">
            <div className="visual-toolbar">
              <span className="live-badge">
                <i aria-hidden="true" /> Live geometry
              </span>
              <span className="surface-badge">
                {mode === 'sphere'
                  ? 'Spherical surface'
                  : mode === 'hyperbolic'
                    ? 'Hyperbolic metric · saddle sketch'
                    : 'Euclidean plane'}
              </span>
            </div>
            <SurfaceCanvas
              a={a}
              b={b}
              c={measurements.c}
              curvature={curvature}
            />
            <div className="visual-footer">
              <div className="legend" aria-label="Route legend">
                <span><i className="legend-leg" /> legs a + b</span>
                <span><i className="legend-route" /> shortest route c</span>
              </div>
              <p>
                {mode === 'hyperbolic'
                  ? 'The saddle is a visual cue; the lengths use the exact constant-curvature metric.'
                  : 'All three lengths are measured along the surface.'}
              </p>
            </div>
          </div>

          <div className="control-panel">
            <div className="control-topline">
              <span>Gaussian curvature</span>
              <output htmlFor="curvature">K = {curvature.toFixed(2)}</output>
            </div>

            <div className="preset-row" aria-label="Curvature presets">
              <button
                type="button"
                className={mode === 'hyperbolic' ? 'active' : ''}
                onClick={() => setCurvature(-0.5)}
              >
                Saddle <small>K &lt; 0</small>
              </button>
              <button
                type="button"
                className={mode === 'flat' ? 'active' : ''}
                onClick={() => setCurvature(0)}
              >
                Flat <small>K = 0</small>
              </button>
              <button
                type="button"
                className={mode === 'sphere' ? 'active' : ''}
                onClick={() => setCurvature(0.5)}
              >
                Sphere <small>K &gt; 0</small>
              </button>
            </div>

            <label className="range-wrap" htmlFor="curvature">
              <span className="sr-only">Adjust Gaussian curvature</span>
              <input
                id="curvature"
                type="range"
                min={-CURVATURE_LIMIT}
                max={CURVATURE_LIMIT}
                step="0.01"
                value={curvature}
                onChange={(event) => updateCurvature(Number(event.target.value))}
                style={{ '--range-progress': `${sliderPosition}%` } as React.CSSProperties}
              />
              <span className="range-zero" aria-hidden="true" />
              <span className="range-labels" aria-hidden="true">
                <span>negative</span>
                <span>0</span>
                <span>positive</span>
              </span>
            </label>

            <div className="verdict" aria-live="polite" aria-atomic="true">
              <p>{verdict}</p>
              <strong>{comparison}</strong>
              <span>
                Pythagorean residual {formatSigned(measurements.squaredResidual)}
              </span>
            </div>

            <div className="metric-grid">
              <div className="metric-primary">
                <span>Actual shortest route</span>
                <strong>{measurements.c.toFixed(3)}</strong>
                <small>surface units</small>
              </div>
              <div>
                <span>Flat prediction</span>
                <strong>{measurements.flatC.toFixed(3)}</strong>
                <small>{formatSigned(measurements.distanceDifference)} error</small>
              </div>
              <div>
                <span>Walking both legs</span>
                <strong>{measurements.brokenRoute.toFixed(3)}</strong>
                <small>{measurements.routeSaving.toFixed(1)}% saved by c</small>
              </div>
              <div>
                <span>Triangle angle sum</span>
                <strong>{measurements.angleSum.toFixed(1)}°</strong>
                <small>{mode === 'sphere' ? 'more than 180°' : mode === 'hyperbolic' ? 'less than 180°' : 'exactly 180°'}</small>
              </div>
            </div>

            <details className="leg-controls">
              <summary>
                Adjust the triangle
                <span aria-hidden="true">+</span>
              </summary>
              <div className="leg-control-grid">
                <label htmlFor="leg-a">
                  <span>Leg a <output htmlFor="leg-a">{a.toFixed(2)}</output></span>
                  <input
                    id="leg-a"
                    type="range"
                    min="0.45"
                    max="1.55"
                    step="0.01"
                    value={a}
                    onChange={(event) => setA(Number(event.target.value))}
                  />
                </label>
                <label htmlFor="leg-b">
                  <span>Leg b <output htmlFor="leg-b">{b.toFixed(2)}</output></span>
                  <input
                    id="leg-b"
                    type="range"
                    min="0.45"
                    max="1.55"
                    step="0.01"
                    value={b}
                    onChange={(event) => setB(Number(event.target.value))}
                  />
                </label>
              </div>
            </details>
          </div>
        </div>
        <CurvatureChart
          a={a}
          b={b}
          curvature={curvature}
          onCurvatureChange={updateCurvature}
        />
        <p className="experiment-caption">
          <span aria-hidden="true">↳</span>
          There is no sudden breaking point. Any nonzero curvature changes a
          finite triangle; tiny triangles simply make the difference hard to see.
        </p>
      </section>

      <section className="why-section" id="why" aria-labelledby="why-title">
        <div className="why-lead">
          <p className="section-kicker">The quiet assumption</p>
          <h2 id="why-title">It is not 3D. It is curvature.</h2>
          <p>
            A triangle floating in ordinary three-dimensional space still lies
            in a flat plane, so Pythagoras survives. The rule changes only when
            travel is constrained to a surface with nonzero intrinsic curvature.
          </p>
        </div>
        <div className="insight-note">
          <span className="note-shape" aria-hidden="true" />
          <p>
            <strong>A cylinder is the useful trap.</strong>
            It looks bent in 3D, but it unrolls to a flat sheet without stretching.
            Its Gaussian curvature is zero, so local Pythagoras still works.
          </p>
        </div>
      </section>

      <section className="curvature-cards" aria-label="How curvature changes a right triangle">
        <article>
          <span className="card-number">01</span>
          <div className="mini-surface mini-saddle" aria-hidden="true"><i /><i /><i /></div>
          <p className="card-kicker">Negative curvature</p>
          <h3>Saddle</h3>
          <strong>c² &gt; a² + b²</strong>
          <p>Geodesics spread apart. The angle sum falls below 180°.</p>
        </article>
        <article className="flat-card">
          <span className="card-number">02</span>
          <div className="mini-surface mini-flat" aria-hidden="true"><i /><i /><i /></div>
          <p className="card-kicker">Zero curvature</p>
          <h3>Plane</h3>
          <strong>c² = a² + b²</strong>
          <p>The familiar theorem is exact. The angle sum is 180°.</p>
        </article>
        <article>
          <span className="card-number">03</span>
          <div className="mini-surface mini-sphere" aria-hidden="true"><i /><i /><i /></div>
          <p className="card-kicker">Positive curvature</p>
          <h3>Sphere</h3>
          <strong>c² &lt; a² + b²</strong>
          <p>Geodesics converge. The angle sum rises above 180°.</p>
        </article>
      </section>

      <section className="math-section" id="the-math" aria-labelledby="math-title">
        <div>
          <p className="section-kicker">Under the surface</p>
          <h2 id="math-title">One right angle. Three rules.</h2>
          <p>
            Here <i>R = 1 / √|K|</i> is the curvature radius. As <i>K</i> approaches
            zero, both curved formulas smoothly become the Euclidean theorem.
          </p>
        </div>
        <div className="formula-stack">
          <div>
            <span>K &gt; 0 · sphere</span>
            <code>cos(c/R) = cos(a/R) cos(b/R)</code>
          </div>
          <div>
            <span>K = 0 · plane</span>
            <code>c² = a² + b²</code>
          </div>
          <div>
            <span>K &lt; 0 · hyperbolic</span>
            <code>cosh(c/R) = cosh(a/R) cosh(b/R)</code>
          </div>
        </div>
      </section>

      <footer>
        <a className="brand footer-brand" href="#top">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>Not So Pythagoras</span>
        </a>
        <p>An open, interactive geometry experiment.</p>
        <a
          href="https://github.com/denis-joly/not_so_pythagoras"
          target="_blank"
          rel="noreferrer"
        >
          View on GitHub <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </main>
  );
}
