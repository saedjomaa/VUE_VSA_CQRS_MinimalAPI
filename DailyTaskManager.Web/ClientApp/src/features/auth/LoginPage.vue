<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toApiError, type ApiError } from '@/api/apiError'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseInput from '@/components/inputs/BaseInput.vue'
import { vFocus } from '@/directives/focus'
import { useToast } from '@/plugins/toast'
import { safeRedirect } from '@/router/redirect'
import { useAuthStore } from '@/stores/auth'
import AuthCard from './AuthCard.vue'

const auth = useAuthStore()
const toast = useToast()
const route = useRoute()
const router = useRouter()

// reactive(): one object whose properties are all reactive. Good for a form: form.email, form.password.
const form = reactive({ email: '', password: '' })

const error = ref<ApiError | null>(null)
const isSubmitting = ref(false)

async function submit(): Promise<void> {
  isSubmitting.value = true
  error.value = null

  try {
    await auth.login(form)
    // Back to the page the guard sent us away from (?redirect=...), or the dashboard.
    await router.replace(safeRedirect(route.query.redirect))
    toast.success(`Welcome back, ${auth.user?.fullName}.`)
  } catch (caught) {
    error.value = toApiError(caught)
    form.password = ''
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <AuthCard title="Log in">
    <!-- @submit.prevent: handle the form in JavaScript; .prevent stops the browser from reloading the page. -->
    <form novalidate @submit.prevent="submit">
      <!-- A general error (wrong password, locked account, too many attempts, server down). -->
      <!-- @close: BaseAlert's ✕ was clicked. We clear the error, so the v-if hides the alert. -->
      <BaseAlert v-if="error && !error.isValidation" dismissible @close="error = null">
        {{ error.detail ?? error.title }}
      </BaseAlert>

      <!-- v-focus: the cursor starts in the email field. v-model works on our component like on an <input>. -->
      <BaseInput
        v-model="form.email"
        v-focus
        label="Email"
        type="email"
        autocomplete="username"
        required
        :error="error?.fieldError('email')"
      />
      <BaseInput
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="current-password"
        required
        :error="error?.fieldError('password')"
      />

      <button type="submit" class="submit" :disabled="isSubmitting">
        {{ isSubmitting ? 'Logging in…' : 'Log in' }}
      </button>
    </form>

    <template #footer>
      No account yet?
      <!-- Keep ?redirect, so after registering the user still lands where they wanted to go. -->
      <RouterLink :to="{ name: 'register', query: route.query }">Create one</RouterLink>
    </template>
  </AuthCard>
</template>
