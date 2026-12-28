import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

async function loadTypeScriptModules() {
    // Keep emitted modules under node_modules so bare imports resolve existing dependencies.
    const directory = await mkdtemp(fileURLToPath(new URL('../node_modules/.design-test-', import.meta.url)));
    try {
        const modules = [];
        for (const [source, output] of [
            ['../src/data/design.ts', 'design.mjs'],
            ['../src/utils.ts', 'utils.mjs'],
        ]) {
            const sourceUrl = new URL(source, import.meta.url);
            const { outputText } = ts.transpileModule(await readFile(sourceUrl, 'utf8'), {
                fileName: fileURLToPath(sourceUrl),
                compilerOptions: {
                    module: ts.ModuleKind.ESNext,
                    target: ts.ScriptTarget.ES2022,
                },
            });
            const outputPath = join(directory, output);
            await writeFile(outputPath, outputText);
            modules.push(await import(pathToFileURL(outputPath).href));
        }
        return modules;
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
}

const [{ nodes, edges }, { setReachable, toggleState }] = await loadTypeScriptModules();
const sectionToolIds = ['16', '17'];

function freshGraph() {
    return {
        nodes: JSON.parse(JSON.stringify(nodes.value)),
        edges: JSON.parse(JSON.stringify(edges.value)),
    };
}

function selectedToolIds(graph) {
    return graph.nodes.filter((node) => node.type === 'tool' && node.data.reachable).map((node) => node.id);
}

function reachableNodeIds(graph) {
    return graph.nodes.filter((node) => node.data.reachable).map((node) => node.id);
}

function choose(graph, id, state) {
    const node = graph.nodes.find((candidate) => candidate.id === id);
    while (node.data.state !== state) {
        toggleState(graph.nodes, graph.edges, id);
    }
}

function assertNoSectionTools(graph) {
    assert.ok(sectionToolIds.every((id) => !selectedToolIds(graph).includes(id)));
    assert.ok(graph.edges.filter((edge) => sectionToolIds.includes(edge.target)).every((edge) => !edge.data.reachable));
}

test('node and edge IDs are unique, endpoints are valid, and tool nodes are terminal', () => {
    const graph = freshGraph();
    const nodeIds = new Set(graph.nodes.map((node) => node.id));
    assert.equal(nodeIds.size, graph.nodes.length);
    assert.equal(new Set(graph.edges.map((edge) => edge.id)).size, graph.edges.length);
    assert.ok(nodeIds.has('1'), 'the shared utilities require root ID 1');
    for (const edge of graph.edges) {
        assert.ok(nodeIds.has(edge.source), `unknown source ${edge.source}`);
        assert.ok(nodeIds.has(edge.target), `unknown target ${edge.target}`);
        assert.equal(edge.type, 'decisionEdge');
        assert.ok(['a', 'b'].includes(edge.label));
        assert.equal(edge.data.reachable, false);
        assert.equal(graph.nodes.find((node) => node.id === edge.source).type, 'decision');
    }
    for (const node of graph.nodes) {
        assert.equal(node.data.reachable, false);
        assert.deepEqual(node.position, { x: 0, y: 0 });
        const outgoing = graph.edges.filter((edge) => edge.source === node.id);
        if (node.type === 'decision') {
            assert.equal(node.data.state, null);
            assert.ok(outgoing.some((edge) => edge.label === 'a'));
            assert.ok(outgoing.some((edge) => edge.label === 'b'));
        } else {
            assert.equal(node.type, 'tool');
            assert.equal(outgoing.length, 0);
        }
    }
});

test('all original nodes and edges remain unchanged except the 2-D section continuation', () => {
    const graph = freshGraph();
    assert.deepEqual(graph.nodes.map((node) => node.id), Array.from({ length: 17 }, (_, index) => String(index + 1)));
    assert.deepEqual(graph.nodes.filter((node) => node.type === 'decision').map((node) => [node.data.a, node.data.b]), [
        ['Turbine', 'Farm'],
        ['Turbine', 'Blade'],
        ['2-D Sections', '3-D Blade'],
        ['Detailed', 'Conceptual'],
        ['Time-Domain', 'Freq-Domain'],
        ['Steady-State', 'Time-Domain'],
        ['With floating lines/cables', 'Without'],
    ]);
    assert.deepEqual(graph.nodes.filter((node) => Number(node.id) >= 8 && Number(node.id) <= 15).map((node) => node.data), [
        'pyNuMAD (HF)', 'WISDEM (LF)', 'WEIS (MF)', 'RAFT (LF)',
        'WindSE (MF)', 'Ard (MF)', 'FAD (LF)', 'FLORIS (LF)',
    ].map((label) => ({ label, reachable: false })));
    // These are regression expectations for existing edges, not a second graph implementation.
    assert.deepEqual(graph.edges.filter((edge) => !sectionToolIds.includes(edge.target)).map((edge) => [
        edge.id, edge.source, edge.target, edge.label,
    ]), [
        ['e1-2', '1', '2', 'a'],
        ['e2-3', '2', '3', 'b'],
        ['e3-8', '3', '8', 'b'],
        ['e2-4', '2', '4', 'a'],
        ['e4-5', '4', '5', 'a'],
        ['e4-9', '4', '9', 'b'],
        ['e5-10', '5', '10', 'a'],
        ['e5-11', '5', '11', 'b'],
        ['e1-6', '1', '6', 'b'],
        ['e6-7', '6', '7', 'a'],
        ['e6-12', '6', '12', 'b'],
        ['e6-13', '6', '13', 'b'],
        ['e7-13a', '7', '13', 'a'],
        ['e7-14', '7', '14', 'a'],
        ['e7-13b', '7', '13', 'b'],
        ['e7-15', '7', '15', 'b'],
    ]);
    assert.deepEqual(graph.edges.filter((edge) => sectionToolIds.includes(edge.target)).map((edge) => [
        edge.id, edge.source, edge.target, edge.label,
    ]), [
        ['e3-16', '3', '16', 'a'],
        ['e3-17', '3', '17', 'a'],
    ]);
    assert.ok(!graph.edges.some((edge) => edge.id === 'e3-4'));
});

test('routing is acyclic and every node is structurally reachable from the root', () => {
    const graph = freshGraph();
    const visited = new Set();
    const active = new Set();
    function visit(id) {
        assert.ok(!active.has(id), `cycle at ${id}`);
        if (visited.has(id)) return;
        active.add(id);
        for (const edge of graph.edges.filter((candidate) => candidate.source === id)) {
            visit(edge.target);
        }
        active.delete(id);
        visited.add(id);
    }
    visit('1');
    assert.equal(visited.size, graph.nodes.length);
});

test('an unanswered graph exposes only the root and recommends no tools', () => {
    const graph = freshGraph();
    setReachable(graph.nodes, graph.edges, '1');
    assert.deepEqual(reachableNodeIds(graph), ['1']);
    assert.deepEqual(selectedToolIds(graph), []);
    assert.ok(graph.edges.every((edge) => !edge.data.reachable));
});

test('Turbine → Blade → 2-D Sections recommends both section tools with no generic turbine continuation', () => {
    const graph = freshGraph();
    setReachable(graph.nodes, graph.edges, '1');
    choose(graph, '1', 'a');
    choose(graph, '2', 'b');
    assert.deepEqual(selectedToolIds(graph), [], 'blade dimension must be answered first');
    choose(graph, '3', 'a');
    assert.deepEqual(reachableNodeIds(graph), ['1', '2', '3', '16', '17']);
    assert.deepEqual(selectedToolIds(graph), sectionToolIds);
    assert.deepEqual(graph.nodes.filter((node) => node.type === 'tool' && node.data.reachable).map((node) => node.data.label), [
        'SONATA', 'b3_secfem',
    ]);
    assert.deepEqual(graph.edges.filter((edge) => edge.data.reachable).map((edge) => edge.id), [
        'e1-2', 'e2-3', 'e3-16', 'e3-17',
    ]);
    assert.ok(!graph.nodes.find((node) => node.id === '4').data.reachable);
    assert.ok(!graph.nodes.find((node) => node.id === '5').data.reachable);
});

const otherRoutes = [
    { title: '3-D blade', choices: [['1', 'a'], ['2', 'b'], ['3', 'b']], ids: ['1', '2', '3', '8'], tools: ['8'] },
    { title: 'conceptual turbine', choices: [['1', 'a'], ['2', 'a'], ['4', 'b']], ids: ['1', '2', '4', '9'], tools: ['9'] },
    { title: 'detailed time-domain turbine', choices: [['1', 'a'], ['2', 'a'], ['4', 'a'], ['5', 'a']], ids: ['1', '2', '4', '5', '10'], tools: ['10'] },
    { title: 'detailed frequency-domain turbine', choices: [['1', 'a'], ['2', 'a'], ['4', 'a'], ['5', 'b']], ids: ['1', '2', '4', '5', '11'], tools: ['11'] },
    { title: 'time-domain farm keeps WindSE and Ard', choices: [['1', 'b'], ['6', 'b']], ids: ['1', '6', '12', '13'], tools: ['12', '13'] },
    { title: 'steady-state farm with floating lines keeps Ard and FAD', choices: [['1', 'b'], ['6', 'a'], ['7', 'a']], ids: ['1', '6', '7', '13', '14'], tools: ['13', '14'] },
    { title: 'steady-state farm without floating lines keeps Ard and FLORIS', choices: [['1', 'b'], ['6', 'a'], ['7', 'b']], ids: ['1', '6', '7', '13', '15'], tools: ['13', '15'] },
];

for (const route of otherRoutes) {
    test(`existing routing preserved: ${route.title}`, () => {
        const graph = freshGraph();
        route.choices.forEach(([id, state]) => choose(graph, id, state));
        assert.deepEqual(reachableNodeIds(graph), route.ids);
        assert.deepEqual(selectedToolIds(graph), route.tools);
        assertNoSectionTools(graph);
    });
}

test('all 128 decision combinations preserve intended recommendations and reachable decisions', () => {
    for (let combination = 0; combination < 128; combination++) {
        const graph = freshGraph();
        const states = Array.from({ length: 7 }, (_, index) => (combination & (1 << index)) ? 'b' : 'a');
        states.forEach((state, index) => {
            graph.nodes.find((node) => node.id === String(index + 1)).data.state = state;
        });
        setReachable(graph.nodes, graph.edges, '1');
        const [system, component, dimension, detail, domain, farmDomain, floating] = states;
        let decisions;
        let tools;
        if (system === 'a') {
            if (component === 'b') {
                decisions = ['1', '2', '3'];
                tools = dimension === 'a' ? sectionToolIds : ['8'];
            } else if (detail === 'b') {
                decisions = ['1', '2', '4'];
                tools = ['9'];
            } else {
                decisions = ['1', '2', '4', '5'];
                tools = domain === 'a' ? ['10'] : ['11'];
            }
        } else if (farmDomain === 'b') {
            decisions = ['1', '6'];
            tools = ['12', '13'];
        } else {
            decisions = ['1', '6', '7'];
            tools = floating === 'a' ? ['13', '14'] : ['13', '15'];
        }
        const context = `combination ${states.join('')}`;
        assert.deepEqual(selectedToolIds(graph), tools, context);
        assert.deepEqual(reachableNodeIds(graph), [...decisions, ...tools], context);
        if (!(system === 'a' && component === 'b' && dimension === 'a')) {
            assertNoSectionTools(graph);
        }
        for (const edge of graph.edges) {
            const source = graph.nodes.find((node) => node.id === edge.source);
            const target = graph.nodes.find((node) => node.id === edge.target);
            assert.equal(edge.data.reachable, source.data.reachable && edge.label === source.data.state, `${context}: ${edge.id}`);
            if (edge.data.reachable) assert.ok(target.data.reachable, `${context}: ${edge.target}`);
        }
    }
});

test('switching blade, turbine and farm branches clears stale recommendations and edges', () => {
    const graph = freshGraph();
    [['1', 'a'], ['2', 'a'], ['4', 'a'], ['5', 'a']].forEach(([id, state]) => choose(graph, id, state));
    assert.deepEqual(selectedToolIds(graph), ['10']);
    choose(graph, '2', 'b');
    assert.deepEqual(reachableNodeIds(graph), ['1', '2', '3']);
    assert.deepEqual(selectedToolIds(graph), []);
    assert.ok(!graph.edges.find((edge) => edge.id === 'e5-10').data.reachable);
    choose(graph, '3', 'a');
    assert.deepEqual(selectedToolIds(graph), sectionToolIds);
    choose(graph, '3', 'b');
    assert.deepEqual(selectedToolIds(graph), ['8']);
    assertNoSectionTools(graph);
    choose(graph, '3', 'a');
    choose(graph, '2', 'a');
    assert.deepEqual(selectedToolIds(graph), ['10'], 'previous detailed turbine answers remain valid');
    assertNoSectionTools(graph);
    choose(graph, '2', 'b');
    assert.deepEqual(selectedToolIds(graph), sectionToolIds);
    choose(graph, '1', 'b');
    assert.deepEqual(reachableNodeIds(graph), ['1', '6']);
    assert.deepEqual(selectedToolIds(graph), []);
    assertNoSectionTools(graph);
    choose(graph, '6', 'b');
    assert.deepEqual(selectedToolIds(graph), ['12', '13']);
    choose(graph, '6', 'a');
    choose(graph, '7', 'a');
    assert.deepEqual(selectedToolIds(graph), ['13', '14']);
    choose(graph, '7', 'b');
    assert.deepEqual(selectedToolIds(graph), ['13', '15']);
    choose(graph, '1', 'a');
    assert.deepEqual(reachableNodeIds(graph), ['1', '2', '3', '16', '17']);
    assert.deepEqual(selectedToolIds(graph), sectionToolIds);
    assert.deepEqual(graph.edges.filter((edge) => edge.data.reachable).map((edge) => edge.id), [
        'e1-2', 'e2-3', 'e3-16', 'e3-17',
    ]);
});

test('clearing decisions removes both section recommendations and all stale edges', () => {
    const graph = freshGraph();
    [['1', 'a'], ['2', 'b'], ['3', 'a']].forEach(([id, state]) => choose(graph, id, state));
    assert.deepEqual(selectedToolIds(graph), sectionToolIds);
    graph.nodes.filter((node) => node.type === 'decision').forEach((node) => { node.data.state = null; });
    setReachable(graph.nodes, graph.edges, '1');
    assert.deepEqual(reachableNodeIds(graph), ['1']);
    assert.deepEqual(selectedToolIds(graph), []);
    assert.ok(graph.edges.every((edge) => !edge.data.reachable));
});

test('section summaries distinguish the framework and static solver without invented fidelity or integrations', () => {
    const graph = freshGraph();
    const sonata = graph.nodes.find((node) => node.id === '16').data;
    const b3 = graph.nodes.find((node) => node.id === '17').data;
    assert.equal(sonata.label, 'SONATA');
    assert.equal(b3.label, 'b3_secfem');
    assert.match(sonata.summary, /design framework/);
    assert.match(sonata.summary, /SONATA calls b3_secfem directly/);
    assert.match(b3.summary, /Static 2-D finite-element cross-section solver/);
    assert.match(b3.summary, /6×6 stiffness \(K\) and mass \(M\) matrices/);
    assert.match(b3.summary, /shear \/ tension \/ elastic \/ mass centres/);
    assert.match(b3.summary, /stress\/strain recovery/);
    assert.match(b3.summary, /supporting model called directly by SONATA/);
    assert.match(b3.buildNotes, /FEniCSx \(dolfinx ≥ 0\.9\) is the production path/);
    assert.match(b3.buildNotes, /serial MFEM is an independent cross-check backend/);
    assert.match(b3.buildNotes, /Owner-supported platforms are Linux, macOS, Windows and HPC/);
    assert.match(b3.buildNotes, /MFEM packaging is Linux-only/);
    assert.match(b3.buildNotes, /CPU-only, single MPI rank/);
    assert.match(b3.buildNotes, /independent section jobs, not a distributed single solve/);
    assert.match(b3.limitations, /no dynamic or full-blade simulation, GPU execution, or distributed single-section solve/);
    assert.match(b3.limitations, /MFEM has multi-region \/ recovery limitations/);
    assert.match(b3.limitations, /mesh-convergence checks/);
    assert.match(b3.limitations, /no b3_secfem integration with WISDEM, WEIS or OpenFAST yet/);
    for (const data of [sonata, b3]) {
        assert.ok(data.summary);
        assert.ok(data.buildNotes);
        assert.ok(data.limitations);
        assert.ok(data.links.some((link) => link.url === 'https://github.com/NLRWindSystems/sonata'));
        assert.ok(data.links.some((link) => link.url === 'https://github.com/NLRWindSystems/b3_secfem'));
        assert.ok(data.links.every((link) => link.label && new URL(link.url).protocol === 'https:'));
    }
    assert.ok(b3.links.some((link) => link.url === 'https://github.com/NLRWindSystems/b3_secfem/blob/main/docs/index.mdx'));
});
