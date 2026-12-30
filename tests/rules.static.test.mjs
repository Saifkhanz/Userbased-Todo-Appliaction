import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const config = JSON.parse(read('firebase.json'))

// Structural regression checks only. The emulator suite tests actual decisions.
test('local config selects both rule files and loopback emulators', () => {
  assert.equal(config.firestore.rules, 'firestore.rules')
  assert.equal(config.database.rules, 'database.rules.json')
  for (const [service, port] of [['firestore', 8080], ['database', 9000]]) {
    assert.deepEqual(config.emulators[service], { host: '127.0.0.1', port })
  }
})

test('all Firestore grants require ownership at exactly the task path', () => {
  const rules = read(config.firestore.rules).replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ')
  assert.deepEqual(rules.match(/match [^ ]+/g), [
    'match /databases/{database}/documents', 'match /USER/{uid}/TODOS/{taskId}'
  ])
  assert.ok(rules.includes('function isOwner() { return request.auth != null && request.auth.uid == uid; }'))
  assert.deepEqual(rules.match(/allow [^;]+;/g), [
    'allow get, list, delete: if isOwner();',
    'allow create: if isOwner() && validTask(request.resource.data);',
    'allow update: if isOwner() && validTask(request.resource.data) && request.resource.data.date == resource.data.date;'
  ])
  assert.ok(rules.includes("task.get('priority', 'normal')"))
  assert.ok(rules.includes("task.get('dueDate', null)"))
  assert.ok(rules.includes("task.keys().hasOnly(required.concat(['dueDate', 'priority']))"))
})

test('profile ownership is the only Realtime Database grant, including ancestors', () => {
  const { rules } = JSON.parse(read(config.database.rules))
  const grants = {}
  function visit(node, path) {
    for (const [key, value] of Object.entries(node)) {
      if (key === '.read' || key === '.write') grants[path + '/' + key] = value
      else if (typeof value === 'object') visit(value, path + '/' + key)
    }
  }
  visit(rules, '')
  const owner = 'auth != null && auth.uid === $uid'
  assert.deepEqual(grants, {
    '/.read': false, '/.write': false,
    '/user/$uid/.read': owner, '/user/$uid/.write': owner
  })
  const profile = rules.user.$uid
  assert.equal(profile.$other['.validate'], false)
  for (const field of ['firstName', 'lastName', 'phoneNumber', 'image']) {
    assert.match(profile[field]['.validate'], /newData\.isString\(\)/)
  }
})
