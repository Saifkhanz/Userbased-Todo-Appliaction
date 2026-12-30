<script setup>
import { sessionUid } from './router'
</script>

<template>
  <v-app>
    <v-main>
      <router-view v-if="$route.name !== 'todoview' || sessionUid === $route.params.id"
        :key="$route.path" />
    </v-main>
  </v-app>
</template>

<style>
.v-main { background: #f2f7f6; color: #193336; }
.panel { background: white; border: 1px solid #dae6e4; border-radius: 18px; box-shadow: 0 12px 40px #19333609; }
.brand { color: #00695c; font-size: 20px; }
.v-main input, .v-main select { padding: 11px; background: white; border: 1px solid #778e8b; border-radius: 9px; }
.v-main :focus-visible { outline: 3px solid #008579; outline-offset: 2px; }
[role=alert] { color: #982828; padding: 10px 0; }
a { color: #00695c; }
.options { display: flex; align-items: end; flex-wrap: wrap; gap: 12px; }
.options label { flex: 1 1 150px; min-width: 0; font-size: 13px; color: #335652; font-weight: 600; }
.options input, .options select { display: block; width: 100%; appearance: auto; margin-top: 4px; font-size: 16px; min-height: 46px; color: #193336; font-weight: 400; }
@media(max-width: 560px) { .options .v-btn { flex: 1 1 100%; } }
</style>
