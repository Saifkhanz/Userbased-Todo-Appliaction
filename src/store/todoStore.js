import { computed, onScopeDispose, ref } from 'vue'
import { getFirestore, collection, query, orderBy, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore'
import { auth, app } from '../firebase'
import { visibleTasks, subscribeTasks, localDay } from '../domain.mjs'

// Each mounted workspace owns exactly one subscription.
export function useTasks(uid) {
  const tasks = ref([])
  const search = ref('')
  const filter = ref('all')
  const loading = ref(true)
  const error = ref('')
  const busy = ref(false)
  const today = ref(localDay())
  const timer = setInterval(() => { today.value = localDay() }, 60000)
  onScopeDispose(() => clearInterval(timer))
  const visible = computed(() => visibleTasks(tasks.value, filter.value, search.value, today.value))
  const list = collection(getFirestore(app), 'USER', uid, 'TODOS')
  const failed = ref(false)
  const source = query(list, orderBy('date', 'desc'))
  const stop = subscribeTasks((next, fail) => onSnapshot(source, next, fail), rows => {
    tasks.value = rows
    loading.value = false
  }, () => {
    loading.value = false
    failed.value = true
    tasks.value = []
  })
  onScopeDispose(stop)

  async function write(operation) {
    if (failed.value || busy.value || auth.currentUser?.uid !== uid) return false
    busy.value = true
    error.value = ''
    try {
      await operation()
      return true
    } catch {
      error.value = 'saveError'
      return false
    } finally {
      busy.value = false
    }
  }

  function add(fields) {
    return write(() => addDoc(list, {
      ...fields, date: Date.now(), done: false, favorite: false
    }))
  }

  const update = (id, fields) => write(() => updateDoc(doc(list, id), fields))
  const remove = id => write(() => deleteDoc(doc(list, id)))
  return { today, tasks, visible, search, filter, loading, busy, failed, error, add, update, remove }
}
