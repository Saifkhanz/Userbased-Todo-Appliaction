import test from 'node:test'
import { translate } from '../src/messages.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { localDay, validDay, taskFields, taskRedirect, visibleTasks, sessionRedirect, subscribeTasks } from '../src/domain.mjs'

test('translated messages reorder counts and preserve literal task text', () => {
  const load = lang => JSON.parse(readFileSync(new URL('../src/locales/' + lang + '.json', import.meta.url), 'utf8'))
  const catalogs = { en: load('en'), hi: load('hi') }
  const counts = { done: 0, total: 3 }
  assert.equal(translate(catalogs, 'en', 'progress', counts), '0 of 3 completed')
  assert.equal(translate(catalogs, 'hi', 'progress', counts), '3 में से 0 पूर्ण')
  const task = '$& {done} <b> @ |'
  assert.equal(translate(catalogs, 'hi', 'confirm', { task }), '“' + task + '” हटाएँ?')
  assert.equal(translate(catalogs, 'unknown', 'loginError'), catalogs.en.loginError)
  assert.equal(translate(catalogs, 'en', 'missingKey'), 'missingKey')
})

test('signed-out visitors return to login', () => {
  assert.deepEqual(taskRedirect(null, 'a'), { name: 'home' })
})

test('only the current account can keep its task URL', () => {
  assert.equal(taskRedirect('a', 'a'), true)
  assert.deepEqual(taskRedirect('a', 'b'), { name: 'todoview', params: { id: 'a' } })
})

test('search combines with live filters without modifying source data', () => {
  const tasks = [
    { content: 'Read book', done: false, favorite: true },
    { content: 'Read mail', done: true, favorite: false }
  ]
  assert.deepEqual(visibleTasks(tasks, 'favorite', ' READ '), [tasks[0]])
  assert.deepEqual(visibleTasks(tasks, 'done', 'book'), [])
  assert.deepEqual(visibleTasks(tasks, 'all', null), tasks)
  const next = tasks.map(task => ({ ...task, done: true }))
  assert.deepEqual(visibleTasks(next, 'done', 'book'), [next[0]])
  assert.equal(tasks[0].done, false)
})

test('restored sessions return to their own workspace, including from the login page', () => {
  const target = { name: 'todoview', params: { id: 'alice' } }
  assert.deepEqual(sessionRedirect('alice', { name: 'home' }), target)
  assert.equal(sessionRedirect('alice', target), true)
  assert.deepEqual(sessionRedirect('bob', target), { name: 'todoview', params: { id: 'bob' } })
  assert.deepEqual(sessionRedirect(null, target), { name: 'home' })
  assert.equal(sessionRedirect(null, { name: 'signup' }), true)
})

test('one listener delivers authoritative IDs and ignores callbacks after cleanup', () => {
  let next, fail
  let stops = 0
  let subscriptions = 0
  const received = []
  const dispose = subscribeTasks((onRows, onError) => {
    subscriptions++
    next = onRows
    fail = onError
    return () => { stops++ }
  }, rows => received.push(rows), () => received.push('error'))
  next({ docs: [{ id: 'real', data: () => ({ id: 'stale', content: 'Read' }) }] })
  next({ docs: [] })
  fail()
  dispose()
  dispose()
  next({ docs: [] })
  fail()
  assert.equal(subscriptions, 1)
  assert.equal(stops, 1)
  assert.deepEqual(received, [[{ id: 'real', content: 'Read' }], [], 'error'])
})

test('invalid task content cannot break search', () => {
  assert.deepEqual(visibleTasks([{}, { content: null }], 'all', 'x'), [])
})

test('Hindi and English catalogs match keys and interpolation parameters', () => {
  const catalog = lang => JSON.parse(readFileSync(new URL('../src/locales/' + lang + '.json', import.meta.url), 'utf8'))
  const en = catalog('en')
  const hi = catalog('hi')
  const params = value => (value.match(/\{\w+\}/g) || []).sort()
  assert.deepEqual(Object.keys(hi).sort(), Object.keys(en).sort())
  for (const key of Object.keys(en)) {
    assert.ok(en[key].trim() && hi[key].trim(), key)
    assert.deepEqual(params(hi[key]), params(en[key]), key)
  }
})

test('date-only values use local calendar days and reject impossible dates', () => {
  assert.equal(localDay(new Date(2028, 1, 29, 23, 59)), '2028-02-29')
  assert.ok(validDay('2028-02-29'))
  for (const day of ['2027-02-29', '2027-13-01', null, 'today', '2027-1-1']) {
    assert.equal(validDay(day), false)
  }
})

test('today includes overdue open tasks in date order without mutating the list', () => {
  const rows = ['2027-01-02', '2027-01-03', '2027-01-01', null, 'bad'].map(dueDate => ({ content: 'Call', dueDate }))
  rows.push({ content: 'Call', dueDate: '2027-01-02', done: true })
  const expected = [rows[2], rows[0]]
  assert.deepEqual(visibleTasks(rows, 'today', 'CALL', '2027-01-02'), expected)
  assert.equal(rows[0].dueDate, '2027-01-02')
})

test('legacy tasks remain searchable and high priority excludes completed tasks', () => {
  const legacy = { content: 'Read', favorite: true }
  const high = { content: 'Read again', priority: 'high' }
  const list = [legacy, high, { ...high, done: true }]
  assert.deepEqual(visibleTasks(list, 'open', 'read'), [legacy, high])
  assert.deepEqual(visibleTasks(list, 'high', ''), [high])
  assert.deepEqual(visibleTasks(list, 'favorite', ''), [legacy])
})

test('editing can clear the date without replacing completion, favorite or creation time', () => {
  const fields = taskFields('  Plan  ', '', 'normal')
  assert.deepEqual(fields, { content: 'Plan', dueDate: null, priority: 'normal' })
  assert.equal(taskFields(' ', '', 'high'), null)
  assert.equal(taskFields('Plan', '2027-02-30', 'high'), null)
  assert.equal(taskFields('Plan', '2027-02-28', 'high').priority, 'high')
})
