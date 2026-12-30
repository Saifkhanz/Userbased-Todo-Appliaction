<script setup>
import { validDay, taskFields } from '../domain.mjs'
import { locale, t } from '../i18n'
import { ref, nextTick } from 'vue'
const props = defineProps({ today: String, task: { type: Object, required: true }, busy: Boolean, updateTask: { type: Function, required: true } })
const emit = defineEmits(['update', 'remove'])
const editing = ref(false)
const text = ref('')

const dueDate = ref('')
const priority = ref('normal')
const editor = ref(null)
const editButton = ref(null)

async function edit() {
  text.value = props.task.content
  dueDate.value = validDay(props.task.dueDate) ? props.task.dueDate : ''
  priority.value = props.task.priority === 'high' ? 'high' : 'normal'
  editing.value = true
  await nextTick()
  editor.value?.focus()
}

async function close() {
  editing.value = false
  await nextTick()
  editButton.value?.focus()
}

async function save() {
  const fields = taskFields(text.value, dueDate.value, priority.value)
  if (!fields || props.busy) return
  if (await props.updateTask(props.task.id, fields)) close()
  else editor.value?.focus()
}

function confirmDelete() {
  if (window.confirm(t('confirm', { task: props.task.content }))) emit('remove')
}
</script>

<template>
  <li>
    <form v-if="editing" @submit.prevent="save" @keydown.esc="!busy && close()">
      <input ref="editor" :readonly="busy" v-model="text" maxlength="4096" :aria-label="t('edit')" required>
      <div class="options">
        <label>{{ t('due') }}<input v-model="dueDate" type="date" min="1000-01-01" max="9999-12-31" :disabled="busy"></label>
        <label>{{ t('priority') }}
          <select v-model="priority" :disabled="busy">
            <option value="normal">{{ t('normal') }}</option>
            <option value="high">{{ t('high') }}</option>
          </select>
        </label>
      </div>
      <v-btn type="submit" variant="text" :disabled="busy || !text.trim()">{{ t('save') }}</v-btn>
      <v-btn type="button" :disabled="busy" variant="text" @click="close">{{ t('cancel') }}</v-btn>
    </form>
    <template v-else>
      <button type="button" :aria-label="t('done') + ' ' + task.content"
        :aria-pressed="task.done" :disabled="busy" @click="emit('update', { done: !task.done })">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path v-if="task.done" d="m8 12 3 3 5-6"/></svg>
      </button>
      <div class="details">
        <span :class="{ done: task.done }">{{ task.content }}</span>
        <div v-if="task.priority === 'high' || validDay(task.dueDate)" class="badges">
          <strong v-if="task.priority === 'high'">{{ t('high') }}</strong>
          <time v-if="validDay(task.dueDate)" :datetime="task.dueDate" :class="{ late: !task.done && task.dueDate < today }">
            {{ !task.done && task.dueDate < today ? t('overdue') : t('due') }}
            {{ new Date(task.dueDate + 'T12:00:00').toLocaleDateString(locale) }}
          </time>
        </div>
      </div>
      <button type="button" :aria-label="t('star') + ' ' + task.content"
        :aria-pressed="task.favorite" :disabled="busy" @click="emit('update', { favorite: !task.favorite })">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :fill="task.favorite ? 'currentColor' : 'none'" d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z"/></svg>
      </button>
      <button ref="editButton" type="button" :aria-label="t('edit') + ' ' + task.content" :disabled="busy" @click="edit">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/></svg>
      </button>
      <button type="button" :aria-label="t('remove') + ' ' + task.content" :disabled="busy" @click="confirmDelete">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>
      </button>
    </template>
  </li>
</template>

<style scoped>
li, form { display: flex; align-items: center; width: 100%; }
li { padding: 12px 6px; }
li + li { border-top: 1px solid #e3ebea; }
form { gap: 10px; flex-wrap: wrap; padding: 10px; }
form > input, .options { flex-basis: 100%; }
.details { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.badges { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; font-size: 13px; }
strong, time { padding: 3px 8px; border-radius: 6px; background: #e4f3ee; color: #19584e; }
strong { background: #fff1cc; color: #784208; }
.late { color: #972b31; background: #ffeded; }
.done { text-decoration: line-through; color: #586973; }
button:not(.v-btn) { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 10px; }
button:not(.v-btn):hover { background: #e6f2ef; }
button:disabled { opacity: .6; }
svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
@media (max-width: 460px) {
  li, form { flex-wrap: wrap; }
  .details { flex-basis: 100%; margin-bottom: 6px; }
  .details { order: -1; padding: 0 10px; }
}
.v-btn, button { box-shadow: none; color: #42615f; }
[aria-pressed=true] { color: #007568; }
</style>
