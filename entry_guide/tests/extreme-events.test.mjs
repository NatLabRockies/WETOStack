import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

async function loadTypeScriptModules() {
    // Keep emitted modules under node_modules so bare imports resolve existing dependencies.
    const directory = await mkdtemp(fileURLToPath(new URL('../node_modules/.extreme-events-test-', import.meta.url)));
    try {
        const modules = [];
        for (const [source, output] of [
            ['../src/data/extreme-events.ts', 'extreme-events.mjs'],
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

function freshGraph() {
    return {
        nodes: JSON.parse(JSON.stringify(nodes.value)),
        edges: JSON.parse(JSON.stringify(edges.value)),
    };
}

function selectedTools(graph) {
    return graph.nodes.filter((node) => node.type === 'tool' && node.data.reachable);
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

test('node and edge IDs are unique and every edge has valid endpoints', () => {
    const graph = freshGraph();
    const nodeIds = new Set(graph.nodes.map((node) => node.id));
    assert.equal(nodeIds.size, graph.nodes.length);
    assert.equal(new Set(graph.edges.map((edge) => edge.id)).size, graph.edges.length);
    assert.ok(nodeIds.has('1'), 'the shared utilities require root ID 1');
    for (const edge of graph.edges) {
        assert.ok(nodeIds.has(edge.source), `unknown source ${edge.source}`);
        assert.ok(nodeIds.has(edge.target), `unknown target ${edge.target}`);
        assert.equal(edge.type, 'decisionEdge');
        assert.equal(edge.data.reachable, false);
    }
});

test('every decision has exactly one Yes and one No branch; outcomes are terminal', () => {
    const graph = freshGraph();
    assert.equal(graph.nodes.filter((node) => node.type === 'decision').length, 3);
    for (const node of graph.nodes) {
        const outgoing = graph.edges.filter((edge) => edge.source === node.id);
        if (node.type === 'decision') {
            assert.deepEqual(outgoing.map((edge) => edge.label).sort(), ['a', 'b']);
            assert.match(node.data.a, /\? Yes$/);
            assert.equal(node.data.b, 'No');
            assert.equal(node.data.state, null);
        } else {
            assert.equal(outgoing.length, 0);
        }
    }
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

test('an unanswered graph exposes only the root and recommends no software', () => {
    const graph = freshGraph();
    setReachable(graph.nodes, graph.edges, '1');
    assert.deepEqual(reachableNodeIds(graph), ['1']);
    assert.deepEqual(selectedTools(graph), []);
    assert.ok(graph.edges.every((edge) => !edge.data.reachable));
});

const routes = [
    { title: 'wildfire, smoke, dust or grid-fire impacts', states: ['a'], ids: ['1', '4'], label: 'ERF–FLARE (HF)' },
    { title: 'flooding after rejecting fire/smoke', states: ['b', 'a'], ids: ['1', '2', '5'], label: 'ERF–FLUME (HF)' },
    { title: 'atmospheric extreme events only', states: ['b', 'b', 'a'], ids: ['1', '2', '3', '6'], label: 'ERF (HF)' },
    { title: 'other hazards receive no-match guidance', states: ['b', 'b', 'b'], ids: ['1', '2', '3', '7'], label: null },
];

for (const route of routes) {
    test(`correct outcome: ${route.title}`, () => {
        const graph = freshGraph();
        setReachable(graph.nodes, graph.edges, '1');
        route.states.forEach((state, index) => choose(graph, String(index + 1), state));
        assert.deepEqual(reachableNodeIds(graph), route.ids);
        assert.deepEqual(selectedTools(graph).map((node) => node.data.label), route.label ? [route.label] : []);
        assert.equal(graph.edges.filter((edge) => edge.data.reachable).length, route.states.length);
        const guidance = graph.nodes.filter((node) => node.type === 'guidance' && node.data.reachable);
        assert.equal(guidance.length, route.label ? 0 : 1);
        if (!route.label) {
            assert.match(guidance[0].data.summary, /hazard-specific model and expert review/);
        }
    });
}

test('all eight decision combinations produce exactly the intended single outcome', () => {
    for (const fire of ['a', 'b']) {
        for (const flood of ['a', 'b']) {
            for (const atmosphere of ['a', 'b']) {
                const graph = freshGraph();
                [fire, flood, atmosphere].forEach((state, index) => {
                    graph.nodes.find((node) => node.id === String(index + 1)).data.state = state;
                });
                setReachable(graph.nodes, graph.edges, '1');
                const expected = fire === 'a' ? '4' : flood === 'a' ? '5' : atmosphere === 'a' ? '6' : '7';
                const outcomes = graph.nodes.filter((node) => node.type !== 'decision' && node.data.reachable);
                assert.deepEqual(outcomes.map((node) => node.id), [expected]);
                for (const edge of graph.edges.filter((candidate) => candidate.data.reachable)) {
                    assert.ok(graph.nodes.find((node) => node.id === edge.source).data.reachable);
                    assert.ok(graph.nodes.find((node) => node.id === edge.target).data.reachable);
                    assert.equal(edge.label, graph.nodes.find((node) => node.id === edge.source).data.state);
                }
            }
        }
    }
});

test('switching branches clears stale software, guidance and edge reachability', () => {
    const graph = freshGraph();
    setReachable(graph.nodes, graph.edges, '1');
    choose(graph, '1', 'a');
    assert.deepEqual(selectedTools(graph).map((node) => node.id), ['4']);

    choose(graph, '1', 'b');
    assert.deepEqual(reachableNodeIds(graph), ['1', '2']);
    assert.deepEqual(selectedTools(graph), []);
    assert.ok(!graph.edges.find((edge) => edge.id === 'e1-4').data.reachable);

    choose(graph, '2', 'a');
    assert.deepEqual(selectedTools(graph).map((node) => node.id), ['5']);
    choose(graph, '2', 'b');
    assert.deepEqual(selectedTools(graph), []);
    choose(graph, '3', 'a');
    assert.deepEqual(selectedTools(graph).map((node) => node.id), ['6']);
    choose(graph, '3', 'b');
    assert.deepEqual(selectedTools(graph), []);
    assert.ok(graph.nodes.find((node) => node.id === '7').data.reachable);

    choose(graph, '1', 'a');
    assert.deepEqual(reachableNodeIds(graph), ['1', '4']);
    assert.deepEqual(selectedTools(graph).map((node) => node.id), ['4']);
    assert.deepEqual(graph.edges.filter((edge) => edge.data.reachable).map((edge) => edge.id), ['e1-4']);
});

test('clearing decisions and recomputing reachability clears the selected outcome', () => {
    for (const route of routes) {
        const graph = freshGraph();
        route.states.forEach((state, index) => choose(graph, String(index + 1), state));
        graph.nodes.forEach((node) => { node.data.state = null; });
        setReachable(graph.nodes, graph.edges, '1');
        assert.deepEqual(reachableNodeIds(graph), ['1']);
        assert.deepEqual(selectedTools(graph), []);
        assert.ok(graph.edges.every((edge) => !edge.data.reachable));
    }
});

test('coupled tool summaries include accurate scope, optional setup, limitations and source links', () => {
    const graph = freshGraph();
    const tools = graph.nodes.filter((node) => node.type === 'tool');
    assert.deepEqual(tools.map((node) => node.data.label), ['ERF–FLARE (HF)', 'ERF–FLUME (HF)', 'ERF (HF)']);
    for (const tool of tools) {
        assert.ok(tool.data.summary);
        assert.ok(tool.data.buildNotes);
        assert.match(tool.data.limitations, /compliance/);
        assert.match(tool.data.limitations, /reliability/);
        assert.ok(tool.data.links.some((link) => link.url === 'https://erf.readthedocs.io'));
    }
    const flare = tools.find((node) => node.id === '4').data;
    assert.match(flare.summary, /two-way heat, moisture and smoke feedback/);
    assert.match(flare.summary, /tower\/conductor modules/);
    assert.match(graph.nodes.find((node) => node.id === '1').data.a, /Wildfire \/ smoke \/ dust \/ grid-fire impacts/);
    assert.match(flare.buildNotes, /requires the ERF library; it is not standalone/);
    assert.match(flare.buildNotes, /Optional dust\/air-quality/);
    assert.match(flare.limitations, /not all severe-weather grid failures/);
    assert.equal(flare.links[0].url, 'https://github.com/erf-model/FLARE');
    const flume = tools.find((node) => node.id === '5').data;
    assert.match(flume.summary, /optional atmospheric forcing/);
    assert.match(flume.summary, /2D shallow-water solver for rainfall, river flooding and coastal inundation/);
    assert.match(flume.buildNotes, /FLUME can also run standalone with prescribed forcing/);
    assert.match(flume.limitations, /one-way from atmosphere to flood, not two-way flood–atmosphere feedback/);
    assert.deepEqual(flume.links.slice(0, 2).map((link) => link.url), [
        'https://erf-model.github.io/FLUME/',
        'https://github.com/erf-model/FLUME',
    ]);
});

test('App wires the dedicated tab and preserves all existing tab entries', async () => {
    const app = await readFile(new URL('../src/App.vue', import.meta.url), 'utf8');
    assert.match(app, /import ExtremeEventsTab from '\.\/tabs\/ExtremeEventsTab\.vue'/);
    for (const title of ['Controls', 'Costs', 'Data', 'Design', 'Extreme Events', 'Metocean', 'Performance']) {
        assert.ok(app.includes(`{ title: '${title}', component: ${title.replaceAll(' ', '')}Tab }`));
    }
});
