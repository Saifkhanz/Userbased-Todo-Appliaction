import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  getFirestore, connectFirestoreEmulator, collection, doc, setDoc, updateDoc,
  deleteDoc, getDocFromServer, getDocsFromServer, orderBy, query, writeBatch
} from 'firebase/firestore'
import {
  getDatabase, connectDatabaseEmulator, ref, get, set, update, remove, goOffline
} from 'firebase/database'

// Never import the application's Firebase configuration or use an ambient project.
const projectId = 'demo-my-tasks'
const enabled = process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:8080' &&
  process.env.FIREBASE_DATABASE_EMULATOR_HOST === '127.0.0.1:9000'
const options = { skip: enabled ? false : 'Requires both loopback emulators', timeout: 30000 }

function client(t, uid) {
  const app = initializeApp({
    projectId, databaseURL: 'http://127.0.0.1:9000?ns=' + projectId + '-default-rtdb'
  }, randomUUID())
  const mock = uid ? { mockUserToken: { sub: uid } } : {}
  const tasks = getFirestore(app)
  const profiles = getDatabase(app)
  connectFirestoreEmulator(tasks, '127.0.0.1', 8080, mock)
  connectDatabaseEmulator(profiles, '127.0.0.1', 9000, mock)
  t.after(async () => {
    goOffline(profiles)
    await deleteApp(app)
  })
  return { tasks, profiles }
}

const denied = operation => assert.rejects(operation, error =>
  error.code === 'permission-denied' || error.code === 'PERMISSION_DENIED' ||
  /permission[_ ]denied/i.test(error.message))

test('Firestore isolates task queries, documents and atomic writes', options, async t => {
  const uid = randomUUID()
  const owner = client(t, uid).tasks
  const path = 'USER/' + uid + '/TODOS'
  const task = doc(owner, path, 'sample')
  const legacy = { content: 'Read', date: 1, done: false, favorite: false }
  await setDoc(task, legacy)
  await updateDoc(task, { done: true })
  await updateDoc(task, { priority: 'high', dueDate: '2028-02-29' })
  await updateDoc(task, { dueDate: null })
  assert.equal((await getDocFromServer(task)).data().done, true)
  assert.equal((await getDocsFromServer(query(collection(owner, path), orderBy('date', 'desc')))).size, 1)
  for (const id of [null, randomUUID()]) {
    const other = client(t, id).tasks
    const target = doc(other, path, 'sample')
    await denied(getDocFromServer(target))
    await denied(getDocsFromServer(collection(other, path)))
    await denied(setDoc(doc(other, path, 'foreign'), legacy))
    await denied(updateDoc(target, { favorite: true }))
    await denied(deleteDoc(target))
  }
  for (const fields of [{ date: 2 }, { content: '  ' }, { content: 'x'.repeat(4097) },
    { done: 1 }, { favorite: 'yes' }, { priority: 'urgent' }, { dueDate: 'tomorrow' }, { uid }]) {
    await denied(updateDoc(task, fields))
  }
  await denied(setDoc(doc(owner, path, 'bad'), { content: 'incomplete' }))
  await denied(setDoc(doc(owner, 'USER', uid), legacy))
  await denied(setDoc(doc(task, 'private', 'child'), legacy))
  const batch = writeBatch(owner)
  batch.update(task, { done: false })
  batch.set(doc(owner, 'USER/other/TODOS/sample'), legacy)
  await denied(batch.commit())
  assert.equal((await getDocFromServer(task)).data().done, true)
  await deleteDoc(task)
})

test('Realtime Database isolates profiles and denies cross-owner fan-out', options, async t => {
  const uid = randomUUID()
  const owner = client(t, uid).profiles
  const path = 'user/' + uid
  const profile = ref(owner, path)
  const fields = { firstName: 'Test', lastName: '', phoneNumber: '', image: '' }
  await set(profile, fields)
  await update(profile, { image: 'data:image/png;base64,AAAA' })
  assert.equal((await get(profile)).val().firstName, 'Test')
  await denied(get(ref(owner, 'user')))
  await denied(get(ref(owner)))
  for (const id of [null, randomUUID()]) {
    const other = client(t, id).profiles
    const target = ref(other, path)
    await denied(get(target))
    await denied(get(ref(other, path + '/firstName')))
    await denied(set(target, fields))
    await denied(update(target, { firstName: 'Changed' }))
    await denied(remove(target))
  }
  for (const input of [{ role: 'admin' }, { phoneNumber: 12 }, { firstName: null },
    { lastName: 'x'.repeat(129) }, { image: 'https://example.invalid/photo' }]) {
    await denied(update(profile, input))
  }
  await denied(update(ref(owner), { [path + '/firstName']: 'Changed', 'user/other': fields }))
  assert.equal((await get(profile)).val().firstName, 'Test')
  await remove(profile)
})
