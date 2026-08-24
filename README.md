# Not So Pythagoras

An interactive constant-curvature geometry lab by
[Denis Joly](https://github.com/Denis-Joly).

[Explore the live experiment](https://denis-joly.github.io/not_so_pythagoras/)

![Not So Pythagoras: right triangles in negatively curved, Euclidean, and positively curved geometries](public/og.png)

## The question that started it

I encountered this as a deceptively simple brain teaser: if two shortest-path
legs meet at 90°, must the route joining their endpoints obey Pythagoras? The
interesting part is the assumption the question leaves unstated. A Euclidean
triangle in 3D remains planar; the theorem changes only when distance is
measured intrinsically in a geometry with nonzero curvature.

The site turns that hidden assumption into a control. Visitors make a
prediction, hold two leg lengths and the right angle fixed, then change only
the curvature and watch the minimizing route respond.

## What it demonstrates

The familiar relation `a² + b² = c²` is exact in Euclidean geometry. This
experiment keeps two intrinsic geodesic legs perpendicular, varies the constant
Gaussian curvature `K`, and compares the minimizing route `c(K)` with the
Euclidean prediction.

- Negative curvature: `c² > a² + b²`
- Zero curvature: `c² = a² + b²`
- Positive curvature: `c² < a² + b²`
- A synchronized graph shows the signed difference from the flat prediction.
- Adjustable leg lengths reveal how curvature and triangle scale interact.

## Model and scope

The lab uses the three simply connected, two-dimensional model geometries of
constant Gaussian curvature: the sphere, Euclidean plane, and hyperbolic plane.
The lengths `a`, `b`, and `c` are intrinsic distances within the geometry, not
straight chords through a surrounding 3D space.

A single scalar `K` does not describe a general surface whose curvature varies
from point to point. The negative-curvature saddle is also explicitly
schematic: routes and distances are calculated from the exact hyperbolic metric
and then drawn on an illustrative saddle.

A geodesic is locally straight and need not always be globally minimizing.
Within this experiment's parameter range, every displayed edge is the unique
shortest geodesic segment joining its endpoints.

## Mathematics

For curvature radius `R = 1 / √|K|`, the right-triangle cosine laws are:

- Sphere, `K > 0`: `cos(c/R) = cos(a/R) cos(b/R)`
- Plane, `K = 0`: `c² = a² + b²`
- Hyperbolic plane, `K < 0`: `cosh(c/R) = cosh(a/R) cosh(b/R)`

Both curved laws approach the Euclidean theorem smoothly as `K → 0`. The
implementation uses a second-order expansion near zero to avoid floating-point
cancellation.

## Verification

The geometry module has deterministic tests for:

- exact agreement with Pythagoras at `K = 0`;
- symmetry under exchanging `a` and `b`;
- the expected sign of the curved-versus-flat difference;
- agreement with both constant-curvature cosine laws;
- continuity and numerical stability near the Euclidean limit;
- angle sums above or below 180° according to curvature; and
- the unique minimizing spherical regime across the complete control range.

The release workflow also requires a clean dependency audit, lint pass, Sites
production build, and GitHub Pages static export.

## Accessibility

The experiment is keyboard-operable, uses explicit control labels and live
textual readings alongside the canvases, exposes preset selection state, and
respects reduced-motion preferences. A skip link leads directly to the
experiment, and chart information remains available without relying on color.

## Implementation

Built with React, TypeScript, Next.js, Vinext, and the Canvas API. The same
source produces a Cloudflare-compatible Sites build and a static GitHub Pages
export. GitHub Actions are pinned to immutable commit SHAs and run with the
minimum permissions needed for Pages deployment.

## Run locally

Requires Node.js 22.13 or later.

```bash
npm ci
npm run dev
```

Run the quality checks:

```bash
npm test
npm run lint
npm audit
npm run build
GITHUB_PAGES=true npm run build:pages
```

## Deployment

Pushes to `main` are built and deployed to GitHub Pages by the checked-in
workflow. The public URL is:

<https://denis-joly.github.io/not_so_pythagoras/>

## References

- John G. Ratcliffe, *Foundations of Hyperbolic Manifolds*, 3rd ed.
  [Springer](https://link.springer.com/book/10.1007/978-3-030-31597-9)
- John M. Lee, *Riemannian Manifolds: An Introduction to Curvature*.
  [Springer](https://link.springer.com/book/10.1007/b98852)
- Manfredo P. do Carmo, *Differential Geometry of Curves and Surfaces*, revised
  2nd ed. [Dover](https://store.doverpublications.com/products/9780486806990)

## Author and license

Concept and direction by [Denis Joly](https://github.com/Denis-Joly).
Developed with assistance from OpenAI Codex.

Released under the [MIT License](LICENSE).
