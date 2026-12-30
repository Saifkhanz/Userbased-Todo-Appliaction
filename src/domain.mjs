export function taskRedirect(uid, requestedId) {
  if (!uid) return { name: 'home' }
  if (uid !== requestedId) return { name: 'todoview', params: { id: uid } }
  return true
}

export function localDay(date = new Date()) {
  const pad = n => String(n).padStart(2, '0')
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

export function validDay(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value)
}

export function taskFields(content, dueDate, priority) {
  if (!content.trim() || (dueDate && !validDay(dueDate))) return null
  return { content: content.trim(), dueDate: dueDate || null, priority: priority === 'high' ? 'high' : 'normal' }
}

export function visibleTasks(tasks, filter, search, today = localDay()) {
  const term = (search ?? '').trim().toLowerCase()
  const result = tasks.filter(task => {
    if (typeof task.content !== 'string' || !task.content.toLowerCase().includes(term)) return false
    if (filter === 'today') return !task.done && validDay(task.dueDate) && task.dueDate <= today
    if (filter === 'high') return !task.done && task.priority === 'high'
    if (filter === 'open') return !task.done
    return filter === 'all' || task[filter] === true
  })
  if (filter === 'today') result.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  return result
}

export function sessionRedirect(uid, route) {
  if (route.name === 'todoview') return taskRedirect(uid, route.params.id)
  if (uid && ['home', 'signup'].includes(route.name)) {
    return { name: 'todoview', params: { id: uid } }
  }
  return true
}

export function subscribeTasks(subscribe, receive, fail) {
  let active = true
  const stop = subscribe(snapshot => {
    if (active) receive(snapshot.docs.map(item => ({ ...item.data(), id: item.id })))
  }, () => {
    if (active) fail()
  })
  return () => {
    if (!active) return
    active = false
    stop()
  }
}
