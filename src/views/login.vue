<script>
export default { name: 'LoginView' }
</script>

<script setup>
import { ref } from 'vue'
import { useUserStore } from '../store/userStore'
import { locale, setLanguage, t } from '../i18n'

const props = defineProps({ signup: Boolean })
const store = useUserStore()
const email = ref('')
const password = ref('')
const first = ref('')
const last = ref('')
const phone = ref('')
const photo = ref(null)
const loading = ref(false)
const error = ref('')

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function submit() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    let profile
    if (props.signup) {
      const file = photo.value.files[0]
      if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1048576)) {
        error.value = 'photoError'
        return
      }
      profile = {
        firstName: first.value, lastName: last.value, phoneNumber: phone.value,
        image: file ? await readPhoto(file) : ''
      }
    }
    await store.authenticate(email.value, password.value, profile)
  } catch {
    password.value = ''
    error.value = props.signup ? 'signupError' :
      'loginError'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section>
    <form class="panel" @submit.prevent="submit">
      <header>
        <strong class="brand">✓ My Tasks</strong>
        <select :value="locale" :aria-label="t('language')" @change="setLanguage($event.target.value)">
          <option value="en">English</option>
          <option value="hi">हिंदी</option>
        </select>
      </header>
      <h1>{{ signup ? t('create') : t('welcome') }}</h1>
      <template v-if="signup">
        <label>{{ t('first') }}<input v-model.trim="first" maxlength="128" autocomplete="given-name"></label>
        <label>{{ t('last') }}<input v-model.trim="last" maxlength="128" autocomplete="family-name"></label>
        <label>{{ t('phone') }}<input v-model.trim="phone" maxlength="64" type="tel" autocomplete="tel"></label>
        <label>{{ t('photo') }}<input ref="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>
      </template>
      <label>{{ t('app_email') }}<input v-model.trim="email" type="email" autocomplete="email" required></label>
      <label>{{ t('app_password') }}
        <input v-model="password" type="password" :minlength="signup ? 6 : undefined"
          :autocomplete="signup ? 'new-password' : 'current-password'" required>
      </label>
      <p v-if="error" role="alert">{{ t(error) }}</p>
      <v-btn type="submit" color="teal-darken-3" size="large" :loading="loading" :disabled="loading">
        {{ signup ? t('create') : t('signIn') }}
      </v-btn>
      <router-link :to="signup ? '/' : '/signup'">
        {{ signup ? t('registered') : t('register') }}
      </router-link>
    </form>
  </section>
</template>

<style scoped>
section { min-height: 100vh; display: grid; place-items: center; padding: 18px; }
form { width: min(100%, 420px); min-width: 0; display: grid; gap: 18px; padding: clamp(18px, 5vw, 36px); }
header { display: flex; justify-content: space-between; align-items: center; }
input { display: block; width: 100%; margin-top: 5px; }
label { min-width: 0; font-size: 14px; }
a { text-align: center; }
</style>
