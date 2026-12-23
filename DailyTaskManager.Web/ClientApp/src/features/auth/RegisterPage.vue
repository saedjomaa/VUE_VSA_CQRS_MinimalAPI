<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authApi } from '@/api/auth'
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

const form = reactive({ fullName: '', email: '', password: '' })

const error = ref<ApiError | null>(null)
const isSubmitting = ref(false)

// The email error: a field error from validation (400), or "already taken" (409), shown under the field.
const emailError = computed(() =>
  error.value?.code === 'Auth.EmailTaken'
    ? (error.value.detail ?? error.value.title)
    : error.value?.fieldError('email'),
)

async function submit(): Promise<void> {
  isSubmitting.value = true
  error.value = null

  try {
    await authApi.register(form)
    // The account exists: log in with the same email and password, so the user doesn't type them again.
    await auth.login({ email: form.email, password: form.password })
    await router.replace(safeRedirect(route.query.redirect))
    toast.success('Your account is ready.')
  } catch (caught) {
    error.value = toApiError(caught)
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <AuthCard title="Create an account">
    <form novalidate @submit.prevent="submit">
      <BaseAlert
        v-if="error && !error.isValidation && error.code !== 'Auth.EmailTaken'"
        dismissible
        @close="error = null"
      >
        {{ error.detail ?? error.title }}
      </BaseAlert>

      <BaseInput
        v-model="form.fullName"
        v-focus
        label="Full name"
        autocomplete="name"
        required
        :error="error?.fieldError('fullName')"
      />
      <BaseInput
        v-model="form.email"
        label="Email"
        type="email"
        autocomplete="email"
        required
        :error="emailError"
      />
      <BaseInput
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="new-password"
        required
        hint="At least 8 characters, with a lowercase letter and a digit."
        :error="error?.fieldError('password')"
      />

      <button type="submit" class="submit" :disabled="isSubmitting">
        {{ isSubmitting ? 'Creating…' : 'Create account' }}
      </button>
    </form>

    <template #footer>
      Already have an account?
      <RouterLink :to="{ name: 'login', query: route.query }">Log in</RouterLink>
    </template>
  </AuthCard>
</template>
