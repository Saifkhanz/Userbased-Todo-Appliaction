import { ref } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase'
import { sessionRedirect } from '../domain.mjs'
import Login from '../views/login.vue'
import Signup from '../views/signup.vue'
const TodoView = () => import('../views/TodoView.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: Login },
    { path: '/signup', name: 'signup', component: Signup },
    { path: '/new/:id', redirect: to => ({ name: 'todoview', params: to.params }) },
    { path: '/todoview/:id', name: 'todoview', component: TodoView, props: () => ({ uid: sessionUid.value }) }
  ]
})

export const sessionUid = ref(null)
const ready = new Promise(resolve => {
  onAuthStateChanged(auth, user => {
    sessionUid.value = user?.uid ?? null
    resolve()
    const route = router.currentRoute.value
    if (route.name !== 'todoview') return
    const target = sessionRedirect(sessionUid.value, route)
    if (target !== true) router.replace(target)
  })
})

async function checkSession(to) {
  await ready
  return sessionRedirect(auth.currentUser?.uid, to)
}

router.beforeEach(checkSession)
// The active account can change while the task bundle is loading.
router.beforeResolve(checkSession)

export default router
