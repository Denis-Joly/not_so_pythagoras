# Not So Pythagoras

An interactive geometry experiment showing how the shortest route across a
curved surface departs from the Euclidean prediction `a² + b² = c²`.

The lab keeps two geodesic legs at a right angle and lets visitors vary their
lengths and the Gaussian curvature `K`. It uses the exact constant-curvature
right-triangle laws for spherical, Euclidean, and hyperbolic geometry.

## Run locally

```bash
npm install
npm run dev
```

## Build

The default production build targets OpenAI Sites:

```bash
npm run build
```

The static export used by GitHub Pages is:

```bash
GITHUB_PAGES=true npm run build:pages
```

Pushing `main` deploys the `out` directory to
`https://denis-joly.github.io/not_so_pythagoras/` through the checked-in GitHub
Actions workflow.
