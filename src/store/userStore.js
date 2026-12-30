import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { auth, app } from '../firebase'

export const useUserStore = defineStore('authUser', () => {
  const router = useRouter()
  const warning = ref('')

  async function authenticate(email, password, profile) {
    const signIn = profile ? createUserWithEmailAndPassword : signInWithEmailAndPassword
    const { user } = await signIn(auth, email, password)
    warning.value = ''
    if (profile) {
      try {
        const { getDatabase, ref: path, set } = await import('firebase/database')
        await set(path(getDatabase(app), 'user/' + user.uid), profile)
      } catch {
        warning.value = 'profileWarning'
      }
    }
    if (auth.currentUser?.uid === user.uid) {
      await router.replace({ name: 'todoview', params: { id: user.uid } })
    }
  }

  return { authenticate, warning }
})
