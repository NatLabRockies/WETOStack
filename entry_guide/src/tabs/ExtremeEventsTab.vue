<script setup lang="ts">
import { nextTick, markRaw } from 'vue';
import { Background } from '@vue-flow/background';
import { VueFlow, useVueFlow } from '@vue-flow/core';

import DecisionNode from '../DecisionNode.vue';
import ToolNode from '../ToolNode.vue';
import DecisionEdge from '../DecisionEdge.vue';
import SummaryPanel from '../SummaryPanel.vue';
import StateControls from '../StateControls.vue';
import { toggleState, setReachable } from '../utils';
import { useLayout } from '../Layout';
import { nodes, edges } from '../data/extreme-events';

setReachable(nodes.value, edges.value, "1");

const { onNodeClick, fitView } = useVueFlow();

onNodeClick((event) => {
    if (event.node.type === 'decision' && event.node.data.reachable) {
        toggleState(nodes.value, edges.value, event.node.id);
    }
});

const { layout } = useLayout();

async function layoutGraph(direction: string) {
    nodes.value = layout(nodes.value, edges.value, direction);
    await nextTick();
    fitView();
}
</script>

<template>
    <h2>Simulate Extreme Events</h2>
    <p>
        Start with wildfire, smoke, dust or grid-fire impacts, then flooding, then atmosphere-only events.
        Click a reachable decision to toggle Yes / No and follow the green path.
    </p>
    <p>
        ERF, FLARE and FLUME are WETO-supported, high-fidelity tools with full HPC/GPU support.
        Coupled workflows require event-specific setup; review the selected workflow's build notes and limitations.
    </p>

    <div class="vueflow_container">
        <VueFlow :nodes="nodes" :edges="edges" :edgeTypes="{ decisionEdge: markRaw(DecisionEdge) }"
            @nodes-initialized="layoutGraph('TD')">
            <StateControls />
            <SummaryPanel />

            <template #node-decision>
                <DecisionNode />
            </template>
            <template #node-tool>
                <ToolNode />
            </template>
            <template #node-guidance>
                <ToolNode />
            </template>
            <template #edge-decision>
                <DecisionEdge />
            </template>

            <Background />
        </VueFlow>
    </div>
</template>
