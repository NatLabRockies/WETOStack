
import { ref } from 'vue'
import type { Node, Edge } from '@vue-flow/core'


// Export nodes
export const nodes = ref<Node[]>([
    {
        id: "1",
        type: "decision",
        data: {
            a: "Turbine",
            b: "Farm",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },
    {
        id: "2",
        type: "decision",
        data: {
            a: "Turbine",
            b: "Blade",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },
    {
        id: "3",
        type: "decision",
        data: {
            a: "2-D Sections",
            b: "3-D Blade",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },
    {
        id: "4",
        type: "decision",
        data: {
            a: "Detailed",
            b: "Conceptual",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },
    {
        id: "5",
        type: "decision",
        data: {
            a: "Time-Domain",
            b: "Freq-Domain",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },
    {
        id: "6",
        type: "decision",
        data: {
            a: "Steady-State",
            b: "Time-Domain",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },
    {
        id: "7",
        type: "decision",
        data: {
            a: "With floating lines/cables",
            b: "Without",
            state: null,
            reachable: false
        },
        position: { x: 0, y: 0},
    },


    {
        id: "8",
        data: {
            label: "pyNuMAD (HF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "9",
        data: {
            label: "WISDEM (LF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "10",
        data: {
            label: "WEIS (MF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "11",
        data: {
            label: "RAFT (LF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "12",
        data: {
            label: "WindSE (MF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "13",
        data: {
            label: "Ard (MF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "14",
        data: {
            label: "FAD (LF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "15",
        data: {
            label: "FLORIS (LF)",
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "16",
        data: {
            label: "SONATA",
            summary: "Rotor-blade design framework for composite geometry, layups and cross-sectional structural analysis. SONATA calls b3_secfem directly as a supporting 2-D section solver; choose SONATA for the framework workflow or b3_secfem for direct section-property analysis.",
            buildNotes: "Follow the SONATA repository's environment and installation instructions; its documented installation supports Linux and macOS. Provision the b3_secfem solver environment for this section-analysis workflow.",
            limitations: "This recommendation covers 2-D blade sections, not a full-blade dynamic simulation. The direct SONATA-to-b3_secfem relationship does not imply b3_secfem integration with other turbine tools.",
            links: [
                { label: "SONATA repository / installation", url: "https://github.com/NLRWindSystems/sonata" },
                { label: "Supporting section solver: b3_secfem", url: "https://github.com/NLRWindSystems/b3_secfem" },
            ],
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },
    {
        id: "17",
        data: {
            label: "b3_secfem",
            summary: "Static 2-D finite-element cross-section solver for composite blades and wings. Computes 6×6 stiffness (K) and mass (M) matrices, shear / tension / elastic / mass centres, and stress/strain recovery. It is a supporting model called directly by SONATA and can also be used through its Python API or CLI.",
            buildNotes: "FEniCSx (dolfinx ≥ 0.9) is the production path; serial MFEM is an independent cross-check backend. Python ≥ 3.11 and separately provisioned FEniCSx/PETSc/MPI dependencies are needed. Owner-supported platforms are Linux, macOS, Windows and HPC, but MFEM packaging is Linux-only. Execution is CPU-only, single MPI rank; HPC use means independent section jobs, not a distributed single solve.",
            limitations: "Static section properties and recovery only: no dynamic or full-blade simulation, GPU execution, or distributed single-section solve. MFEM has multi-region / recovery limitations; complex-airfoil shear and torsion require mesh-convergence checks. There is no b3_secfem integration with WISDEM, WEIS or OpenFAST yet.",
            links: [
                { label: "b3_secfem repository / setup / backend limitations", url: "https://github.com/NLRWindSystems/b3_secfem" },
                { label: "b3_secfem documentation source", url: "https://github.com/NLRWindSystems/b3_secfem/blob/main/docs/index.mdx" },
                { label: "Calling framework: SONATA", url: "https://github.com/NLRWindSystems/sonata" },
            ],
            reachable: false
        },
        position: { x: 0, y: 0},
        type: "tool",
    },

]);

// Export edges
export const edges = ref<Edge[]>([
    { id: "e1-2", source: "1", target: "2", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e2-3", source: "2", target: "3", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e3-16", source: "3", target: "16", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e3-17", source: "3", target: "17", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e3-8", source: "3", target: "8", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e2-4", source: "2", target: "4", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e4-5", source: "4", target: "5", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e4-9", source: "4", target: "9", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e5-10", source: "5", target: "10", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e5-11", source: "5", target: "11", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e1-6", source: "1", target: "6", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e6-7", source: "6", target: "7", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e6-12", source: "6", target: "12", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e6-13", source: "6", target: "13", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e7-13a", source: "7", target: "13", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e7-14", source: "7", target: "14", label: "a", type: "decisionEdge", data: { reachable: false } },
    { id: "e7-13b", source: "7", target: "13", label: "b", type: "decisionEdge", data: { reachable: false } },
    { id: "e7-15", source: "7", target: "15", label: "b", type: "decisionEdge", data: { reachable: false } },
]);
