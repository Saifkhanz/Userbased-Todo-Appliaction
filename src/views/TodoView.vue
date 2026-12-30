<script setup>
import { taskFields } from '../domain.mjs'
import { computed, ref } from 'vue'
import { locale, setLanguage, t } from '../i18n'
import TaskRow from '../components/newList.vue'
import { signOut } from 'firebase/auth'
import { getDatabase, get, ref as path } from 'firebase/database'
import { auth, app } from '../firebase'
import { useTasks } from '../store/todoStore'
import { useUserStore } from '../store/userStore'

const props = defineProps({ uid: { type: String, required: true } })
const profileError = ref('')
const input = ref(null)
const account = useUserStore()
const { today, tasks, visible, search, filter, loading, busy, failed, error, add, update, remove } = useTasks(props.uid)
const draft = ref('')
const dueDate = ref('')
const priority = ref('normal')
const completed = computed(() => tasks.value.filter(task => task.done).length)
const views = ['all', 'today', 'open', 'high', 'favorite', 'done']
const name = ref('')
const avatar = ref('')
get(path(getDatabase(app), 'user/' + props.uid)).then(snapshot => {
  const profile = snapshot.val() || {}
  name.value = [profile.firstName, profile.lastName].filter(Boolean).join(' ')
  if (/^data:image\/(png|jpeg|webp);base64,/.test(profile.image)) avatar.value = profile.image
}).catch(() => { profileError.value = 'profileError' })

async function submit() {
  const fields = taskFields(draft.value, dueDate.value, priority.value)
  if (fields && await add(fields)) {
    priority.value = 'normal'
    dueDate.value = ''
    input.value?.focus()
    draft.value = ''
    filter.value = 'all'
    search.value = ''
  }
}

async function logout() {
  try {
    await signOut(auth)
  } catch {
    error.value = 'logoutError'
  }
}
</script>

<template>
  <section class="workspace">
    <header>
      <strong class="brand">✓ My Tasks</strong>
      <select :value="locale" :aria-label="t('language')" @change="setLanguage($event.target.value)">
        <option value="en">English</option>
        <option value="hi">हिंदी</option>
      </select>
      <img v-if="avatar" :src="avatar" width="32" height="32" alt="">
      <span class="text-truncate">{{ name }}</span>
      <v-btn variant="text" @click="logout">{{ t('logout') }}</v-btn>
    </header>
    <section class="summary">
      <div>
        <p class="day">{{ new Date(today + 'T12:00:00').toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' }) }}</p>
        <h1>{{ t('title') }}</h1>
      </div>
      <div class="meter">
        <p role="status">{{ t('progress', { done: completed, total: tasks.length }) }}</p>
        <progress :aria-label="t('done')" :value="completed" :max="tasks.length || 1"></progress>
      </div>
    </section>
    <form class="panel composer" @submit.prevent="submit">
      <div class="row">
        <span class="plus" aria-hidden="true">+</span>
        <input ref="input" v-model="draft" maxlength="4096" :aria-label="t('newTask')" :placeholder="t('hint')" :readonly="busy" :disabled="failed" required>
        <button v-if="draft" type="button" :disabled="busy" :aria-label="t('clear')" @click="draft = ''; input.focus()">×</button>
      </div>
      <div class="options">
        <label>{{ t('due') }}<input v-model="dueDate" type="date" min="1000-01-01" max="9999-12-31" :disabled="busy || failed"></label>
        <label>{{ t('priority') }}
          <select v-model="priority" :disabled="busy || failed">
            <option value="normal">{{ t('normal') }}</option>
            <option value="high">{{ t('high') }}</option>
          </select>
        </label>
        <v-btn type="submit" color="teal-darken-3" size="large" :disabled="busy || failed || !draft.trim()">{{ t('add') }}</v-btn>
      </div>
    </form>
    <div class="tools">
      <div class="views" role="group" :aria-label="t('filter')">
        <button v-for="view in views" :key="view" type="button" :aria-pressed="filter === view" @click="filter = view">
          {{ t(view === 'favorite' ? 'favorites' : view) }}
        </button>
      </div>
      <input v-model="search" type="search" :placeholder="t('search')" :aria-label="t('search')">
    </div>
    <p v-if="filter === 'today'" class="mb-3">{{ t('todayHint') }}</p>
    <p v-if="profileError" role="alert">{{ t(profileError) }}</p>
    <p v-if="account.warning" role="alert">{{ t(account.warning) }}</p>
    <p v-if="failed" role="alert">{{ t('loadError') }}</p>
    <p v-if="error" role="alert">{{ t(error) }}</p>
    <v-progress-linear v-if="loading" :aria-label="t('loading')" indeterminate color="teal" />
    <ul v-else class="panel">
      <li v-if="!visible.length && !error && !failed" class="pa-6 text-center" role="status">
        {{ tasks.length ? t('none') : t('empty') }}
      </li>
      <TaskRow v-for="task in visible" :key="task.id" :task="task" :today="today" :busy="busy" :update-task="update"
        @update="update(task.id, $event)" @remove="remove(task.id)" />
    </ul>
  </section>
</template>

<style scoped>
.workspace { max-width: 980px; margin: auto; padding: 22px clamp(14px, 4vw, 40px) 64px; }
header, .row, .tools, .views, .summary { display: flex; align-items: center; gap: 10px; }
header, .tools, .views, .summary { flex-wrap: wrap; }
header { margin-bottom: 30px; }
.brand { margin-right: auto; white-space: nowrap; }
img { border-radius: 50%; object-fit: cover; }
.summary { justify-content: space-between; background: linear-gradient(115deg,#103e40,#12665e); color: white; padding: 28px 6% 52px; border-radius: 24px; }
.day { color: #b8f5e4; font-weight: 500; }
h1 { font-size: clamp(30px,5vw,42px); letter-spacing: -.025em; }
.meter { min-width: 180px; }
progress { width: 100%; height: 12px; accent-color: #70edc9; }
.composer { margin: -28px 3% 28px; padding: 14px 22px 20px; box-shadow: 0 8px 24px #14393910; }
.row { border-bottom: 1px solid #dbe8e6; padding-bottom: 8px; margin-bottom: 14px; }
.plus { color: #00695c; font-size: 26px; }
.composer .row input { flex: 1; min-width: 0; border: 0; font-size: 18px; }
.row button { min-width: 40px; font-size: 24px; }
.tools { justify-content: space-between; margin: 16px 0; }
.tools input { min-width: 0; flex: 1; max-width: 240px; }
.views { gap: 4px; }
.views button { padding: 10px 12px; border-radius: 12px; font-size: 14px; font-weight: 600; }
.views button:hover { background: #d8eeea; }
.views [aria-pressed=true], .views [aria-pressed=true]:hover { background: #114d49; color: white; }
select { appearance: auto; }
ul { list-style: none; }
@media(max-width: 740px) {
  .tools input { flex-basis: 100%; max-width: none; }
  .composer { padding: 12px; }
  .meter { flex-basis: 100%; }
  .views button { flex: 1 0 28%; }
  header { margin-bottom: 16px; }
}
</style>
