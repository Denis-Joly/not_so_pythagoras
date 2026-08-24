import assert from 'node:assert/strict';
import test from 'node:test';
import {
  angleSum,
  CURVATURE_LIMIT,
  curvedHypotenuse,
} from '../lib/geometry.ts';

const legs = [0.45, 0.72, 1.08, 1.31, 1.55];
const curvatures = [-0.65, -0.4, -0.1, 0, 0.1, 0.4, 0.65];

test('the Euclidean case is exactly Pythagorean', () => {
  for (const a of legs) {
    for (const b of legs) {
      assert.ok(
        Math.abs(curvedHypotenuse(a, b, 0) - Math.hypot(a, b)) < 1e-14,
      );
    }
  }
});

test('the distance is symmetric in the two perpendicular legs', () => {
  for (const a of legs) {
    for (const b of legs) {
      for (const curvature of curvatures) {
        assert.ok(
          Math.abs(
            curvedHypotenuse(a, b, curvature) -
              curvedHypotenuse(b, a, curvature),
          ) < 1e-12,
        );
      }
    }
  }
});

test('curvature changes the distance in the expected direction', () => {
  for (const a of legs) {
    for (const b of legs) {
      const flat = Math.hypot(a, b);
      assert.ok(curvedHypotenuse(a, b, -CURVATURE_LIMIT) > flat);
      assert.ok(curvedHypotenuse(a, b, CURVATURE_LIMIT) < flat);
    }
  }
});

test('computed distances satisfy the constant-curvature cosine laws', () => {
  for (const a of legs) {
    for (const b of legs) {
      for (const curvature of curvatures.filter((value) => value !== 0)) {
        const c = curvedHypotenuse(a, b, curvature);
        const q = Math.sqrt(Math.abs(curvature));
        const residual =
          curvature > 0
            ? Math.cos(c * q) - Math.cos(a * q) * Math.cos(b * q)
            : Math.cosh(c * q) - Math.cosh(a * q) * Math.cosh(b * q);
        assert.ok(Math.abs(residual) < 1e-12);
      }
    }
  }
});

test('the Euclidean limit is continuous and numerically stable', () => {
  const a = 1.08;
  const b = 0.92;
  const flat = Math.hypot(a, b);
  const below = curvedHypotenuse(a, b, -1e-9);
  const above = curvedHypotenuse(a, b, 1e-9);
  assert.ok(Math.abs(below - flat) < 1e-9);
  assert.ok(Math.abs(above - flat) < 1e-9);
  assert.ok(below > above);
});

test('angle sums follow the sign of curvature', () => {
  const a = 1.08;
  const b = 0.92;
  const negativeC = curvedHypotenuse(a, b, -0.5);
  const positiveC = curvedHypotenuse(a, b, 0.5);
  assert.ok(angleSum(a, b, negativeC, -0.5) < 180);
  assert.equal(angleSum(a, b, Math.hypot(a, b), 0), 180);
  assert.ok(angleSum(a, b, positiveC, 0.5) > 180);
});

test('the spherical controls stay within the unique minimizing regime', () => {
  for (const a of legs) {
    for (const b of legs) {
      const c = curvedHypotenuse(a, b, CURVATURE_LIMIT);
      const scaledLongestEdge = Math.max(a, b, c) * Math.sqrt(CURVATURE_LIMIT);
      assert.ok(scaledLongestEdge < Math.PI / 2);
    }
  }
});
