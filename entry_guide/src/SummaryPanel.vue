<script setup lang="ts">
import { computed } from 'vue'
import { Panel, useVueFlow } from '@vue-flow/core'
import type { Node } from '@vue-flow/core'

const { nodes } = useVueFlow()

// Find all nodes that are end type="tool" and reachable=true
const softwareList = computed(() => {
  return nodes.value.filter((node: Node) => node.type === 'tool' && node.data.reachable === true)
})

const guidanceList = computed(() => {
  return nodes.value.filter((node: Node) => node.type === 'guidance' && node.data.reachable === true)
})

</script>

<template>
  <Panel position="top-left">
    <div class="summary-panel">
      <h2>Software List</h2>
      <ul class="software-list">
        <li v-for="software in softwareList" :key="software.id">
          {{ software.data.label }}
          <div v-if="software.data.summary" class="summary-details">
            <p>{{ software.data.summary }}</p>
            <p v-if="software.data.buildNotes"><strong>Build / optional setup:</strong> {{ software.data.buildNotes }}</p>
            <p v-if="software.data.limitations"><strong>Limitations:</strong> {{ software.data.limitations }}</p>
            <ul v-if="software.data.links">
              <li v-for="link in software.data.links" :key="link.url">
                <a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.label }}</a>
              </li>
            </ul>
          </div>
        </li>
      </ul>
      <div v-for="guidance in guidanceList" :key="guidance.id" class="summary-details" role="status">
        <strong>{{ guidance.data.label }}</strong>
        <p>{{ guidance.data.summary }}</p>
      </div>
    </div>
  </Panel>
</template>

<style scoped>
.summary-panel {
  padding: 16px;
  background-color: #f9f9f9;
  border: 2px solid #28a745;
  border-radius: 8px;
  text-align: left;
}
.software-list {
  font-size: 1em;
}
.software-list li:hover {
  background-color: #e0ffe0;
}
.summary-details {
  max-width: 24rem;
  max-height: 40vh;
  overflow-y: auto;
  text-transform: none;
}
.summary-details p {
  margin: 0.5em 0;
}
</style>
