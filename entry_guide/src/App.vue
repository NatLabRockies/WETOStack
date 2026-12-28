<script setup lang="ts">

import Tabs from './Tabs.vue';
import type { TabItem } from './types';
import ControlsTab from './tabs/ControlsTab.vue';
import CostsTab from './tabs/CostsTab.vue';
import DataTab from './tabs/DataTab.vue';
import DesignTab from './tabs/DesignTab.vue';
import ExtremeEventsTab from './tabs/ExtremeEventsTab.vue';
import MetoceanTab from './tabs/MetoceanTab.vue';
import PerformanceTab from './tabs/PerformanceTab.vue';

const tabList: TabItem[] = [
    { title: 'Controls', component: ControlsTab },
    { title: 'Costs', component: CostsTab },
    { title: 'Data', component: DataTab },
    { title: 'Design', component: DesignTab },
    { title: 'Extreme Events', component: ExtremeEventsTab },
    { title: 'Metocean', component: MetoceanTab },
    { title: 'Performance', component: PerformanceTab }
];

</script>

<template>
    <div class="app">
        <h1>Entry Guide</h1>
        <p> Navigate the WETO Stack Entry Guide by toggling the switches below to select the software for your task </p>
        <p> Legend: HF / MF / LF = High / Medium / Low Fidelity </p>
        <div class="tab_container">
            <Tabs :tabs="tabList">
                <template #default="{ activeTab }: { activeTab: TabItem }">
                    <component :is="activeTab.component" />
                </template>
            </Tabs>
        </div>
    </div>
</template>

<style scoped>
.app {
    text-align: center;
    height: 100vh;
}

.tab_container {
    width: 80vw;
    text-align: center;
}
</style>
