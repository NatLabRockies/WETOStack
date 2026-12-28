# Vue 3 + TypeScript + Vite

This template should help get you started developing with Vue 3 and TypeScript in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about the recommended Project Setup and IDE Support in the [Vue Docs TypeScript Guide](https://vuejs.org/guide/typescript/overview.html#project-setup).

## Extreme Events pathway

The dedicated **Extreme Events** tab recommends coupled workflows:

- Wildfire, smoke, dust, or critical-grid-infrastructure fire impacts: **ERF–FLARE**.
- Flooding/inundation: **ERF–FLUME**.
- Atmospheric extreme events only: **ERF**.
- Other hazard tasks receive no-match guidance rather than an unsupported recommendation.

FLARE requires the ERF library and supports two-way fire–atmosphere feedback. FLUME's
ERF forcing is optional and one-way; FLUME can also run standalone. Workflow summaries
provide source links, optional build requirements, and model limitations. Existing
Metocean and other decision graphs are unchanged.

The graph lives in `src/data/extreme-events.ts`, its view in `src/tabs/ExtremeEventsTab.vue`,
and regression tests in `tests/extreme-events.test.mjs`. Onboarding decisions and evidence
are in [the FLARE record](../software_attributes/onboarding/flare.md).

```sh
npm ci
npm test
npm run build
```

Tests use the existing TypeScript compiler to load the actual graph and routing utilities;
no native Node TypeScript-import support or additional test dependency is required. They
check graph integrity, all decision combinations, no-match guidance, and stale-selection
clearing. The production build is in `dist/`; the deployment workflow places it in
`docs/_static/entry_guide` before Sphinx builds the site.

## Design: 2-D blade sections

**Design → Turbine → Blade → 2-D Sections** recommends both
[SONATA](https://github.com/NLRWindSystems/sonata), the rotor-blade design framework,
and [b3_secfem](https://github.com/NLRWindSystems/b3_secfem), its directly called supporting
section solver. These are terminal recommendations, replacing only the former generic
Detailed/Conceptual turbine continuation; 3-D blade, turbine and farm routing is unchanged.
Neither new label assigns a fidelity class.

b3_secfem computes static FEM section stiffness/mass (K/M) matrices, centres and stress/strain
recovery. FEniCSx is the production path; serial MFEM provides an independent cross-check
with some multi-region/recovery limitations and Linux-only packaging. The owner supports
Linux, macOS, Windows and HPC, subject to solver dependency setup. Execution is CPU-only
and single MPI rank: HPC use runs independent section jobs, not a distributed single solve.
This is not a dynamic/full-blade or GPU solver, and b3_secfem has no WISDEM, WEIS or OpenFAST
integration yet. Summary-panel details include setup, limitations and source links.

`tests/design.test.mjs` loads the actual `src/data/design.ts` graph and shared routing
utilities with the same TypeScript transpile harness as the Extreme Events tests. `npm test`
checks graph integrity, all 128 decision combinations, both section leaves, unchanged
multi-tool recommendations elsewhere, and stale-selection clearing.
