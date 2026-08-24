export const CURVATURE_LIMIT = 0.65;
export const FLAT_EPSILON = 0.005;

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

/**
 * The minimizing side opposite a right angle in a two-dimensional geometry
 * of constant Gaussian curvature.
 */
export function curvedHypotenuse(
  a: number,
  b: number,
  curvature: number,
) {
  const flatSquared = a * a + b * b;

  // A series expansion avoids cancellation around the Euclidean limit.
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

export function angleSum(
  a: number,
  b: number,
  c: number,
  curvature: number,
) {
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
