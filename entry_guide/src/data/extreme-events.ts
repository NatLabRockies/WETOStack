import { ref } from 'vue'
import type { Node, Edge } from '@vue-flow/core'

export const nodes = ref<Node[]>([
    {
        id: "1",
        type: "decision",
        data: {
            a: "Wildfire / smoke / dust / grid-fire impacts? Yes",
            b: "No",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
    {
        id: "2",
        type: "decision",
        data: {
            a: "Flooding / inundation? Yes",
            b: "No",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
    {
        id: "3",
        type: "decision",
        data: {
            a: "Atmospheric extreme events only? Yes",
            b: "No",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
    {
        id: "4",
        type: "tool",
        data: {
            label: "ERF–FLARE (HF)",
            summary: "Coupled atmosphere–fire/smoke workflow: ERF supplies the atmosphere; FLARE simulates fire and smoke with two-way heat, moisture and smoke feedback. Optional dust/air-quality modeling and tower/conductor modules address environmental hazards and fire impacts on critical grid infrastructure.",
            buildNotes: "FLARE requires the ERF library; it is not standalone. Optional dust/air-quality capabilities and tower/conductor modules depend on the selected build and configuration; check the FLARE repository for setup.",
            limitations: "Grid-impact scope is fire-related, not all severe-weather grid failures. Results are scenario simulations, not calibrated compliance findings or quantified reliability guarantees.",
            links: [
                { label: "FLARE GitHub (source and build guidance)", url: "https://github.com/erf-model/FLARE" },
                { label: "ERF documentation", url: "https://erf.readthedocs.io" }
            ],
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
    {
        id: "5",
        type: "tool",
        data: {
            label: "ERF–FLUME (HF)",
            summary: "Atmosphere-to-flood workflow: ERF supplies optional atmospheric forcing to FLUME, a 2D shallow-water solver for rainfall, river flooding and coastal inundation.",
            buildNotes: "ERF atmosphere → FLUME flood forcing is optional and must be configured for the coupled workflow. FLUME can also run standalone with prescribed forcing; check its documentation for build and coupling setup.",
            limitations: "The recommended forcing is one-way from atmosphere to flood, not two-way flood–atmosphere feedback. A 2D shallow-water simulation does not establish calibrated compliance or quantified infrastructure reliability.",
            links: [
                { label: "FLUME documentation", url: "https://erf-model.github.io/FLUME/" },
                { label: "FLUME GitHub", url: "https://github.com/erf-model/FLUME" },
                { label: "ERF documentation", url: "https://erf.readthedocs.io" }
            ],
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
    {
        id: "6",
        type: "tool",
        data: {
            label: "ERF (HF)",
            summary: "Atmospheric extreme-event simulation when fire/smoke/dust, grid-fire impacts and flooding are not the target processes.",
            buildNotes: "Use the ERF atmosphere build and configure the physics, forcing and resolution for your event. Optional fire or flood workflows are not needed for this atmosphere-only pathway; follow ERF's build documentation.",
            limitations: "Atmospheric results alone do not model fire, inundation or grid failures, and do not establish calibrated compliance or quantified reliability.",
            links: [
                { label: "ERF documentation", url: "https://erf.readthedocs.io" }
            ],
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
    {
        id: "7",
        type: "guidance",
        data: {
            label: "No matching Extreme Events workflow",
            summary: "Other hazard tasks need a hazard-specific model and expert review. This pathway does not recommend a tool for general grid failures, structural damage or other hazards outside atmosphere, fire/smoke/dust and flooding. Use Metocean for general environmental simulation, or Design/Performance for turbine and farm tasks; do not treat those tabs as hazard certification.",
            reachable: false
        },
        position: { x: 0, y: 0 },
    },
]);

// The shared utilities use a = Yes, b = No and start at node "1".
export const edges = ref<Edge[]>([
    { id: "e1-4", source: "1", target: "4", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e1-2", source: "1", target: "2", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e2-5", source: "2", target: "5", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e2-3", source: "2", target: "3", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e3-6", source: "3", target: "6", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e3-7", source: "3", target: "7", label: "b", type: "decisionEdge", data: { reachable: false } },
]);
