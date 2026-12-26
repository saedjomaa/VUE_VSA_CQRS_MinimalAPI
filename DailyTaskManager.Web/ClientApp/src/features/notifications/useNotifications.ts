import { storeToRefs } from 'pinia'
import { notificationsApi, type TaskNotification } from '@/api/notifications'
import { useEventSource } from '@/composables/useEventSource'
import { useToast } from '@/plugins/toast'
import { useAuthStore } from '@/stores/auth'

/** Matches NotificationTypes in C#. The stream also sends "connected" and "heartbeat": nothing to show for those. */
const notificationTypes = ['task-created', 'task-status-changed', 'comment-added']

/** Shows a toast for every live notification while the user is logged in. Used ONCE, in App.vue. */
export function useNotifications(): void {
  const toast = useToast()
  const { isAuthenticated } = storeToRefs(useAuthStore())

  useEventSource(notificationsApi.openStream, {
    enabled: isAuthenticated,
    onEvent({ event, data }) {
      if (notificationTypes.includes(event)) {
        const notification = JSON.parse(data) as TaskNotification
        toast.info(`“${notification.taskTitle}”: ${notification.message}`)
      }
    },
  })
}
