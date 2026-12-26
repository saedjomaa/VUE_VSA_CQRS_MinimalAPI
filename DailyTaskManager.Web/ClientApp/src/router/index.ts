import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

/**
 * Extra information on a route ("meta"). Declaring it here gives every route's meta TypeScript types.
 * Same rule as the API: every page needs a login, unless it says otherwise.
 */
declare module 'vue-router' {
  interface RouteMeta {
    /** Open without a login (login, register, the 404 page). */
    public?: boolean
    /** Only for visitors who are NOT logged in: a logged-in user is sent to the dashboard. */
    guestOnly?: boolean
    /** Only for users with the Admin role. */
    requiresAdmin?: boolean
  }
}

const router = createRouter({
  // HTML5 history: real addresses like /projects/42 (no "#"). A refresh asks the server for /projects/42;
  // the API's SPA fallback (phase 31) answers with index.html and this router shows the right page.
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      name: 'dashboard',
      // Lazy loading: "() => import(...)" loads the page's code only when it is first visited.
      // Vite builds every page into its own small file, so the first load stays small.
      component: () => import('@/features/dashboard/DashboardPage.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/features/auth/LoginPage.vue'),
      meta: { public: true, guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/features/auth/RegisterPage.vue'),
      meta: { public: true, guestOnly: true },
    },
    {
      path: '/projects',
      name: 'projects',
      component: () => import('@/features/projects/ProjectsPage.vue'),
    },
    {
      // ":id" is a route parameter: /projects/01a2... → id = "01a2...".
      // props: true passes it to the page as a prop (defineProps<{ id: string }>()).
      path: '/projects/:id',
      component: () => import('@/features/projects/ProjectDetailsPage.vue'),
      props: true,
      // NESTED routes: ProjectDetailsPage draws the project's header and tabs, and has its own <RouterView />;
      // the child that matches the rest of the address is shown there. Changing tabs keeps the parent alive.
      // A child path has no "/" in front: 'tasks' is added to the parent's → /projects/:id/tasks.
      // The parent has no name: its default child (path '') is what "project-details" opens.
      children: [
        {
          path: '',
          name: 'project-details',
          component: () => import('@/features/projects/ProjectOverviewTab.vue'),
        },
        {
          path: 'tasks',
          name: 'project-tasks',
          component: () => import('@/features/projects/ProjectTasksTab.vue'),
        },
        {
          path: 'settings',
          name: 'project-settings',
          component: () => import('@/features/projects/ProjectSettingsTab.vue'),
        },
      ],
    },
    {
      path: '/tasks/:id',
      name: 'task-details',
      component: () => import('@/features/tasks/TaskDetailsPage.vue'),
      props: true,
    },
    {
      path: '/tags',
      name: 'tags',
      component: () => import('@/features/tags/TagsPage.vue'),
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/features/admin/AdminUsersPage.vue'),
      meta: { requiresAdmin: true },
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: () => import('@/features/errors/ForbiddenPage.vue'),
    },
    {
      // Catch-all, LAST: any address no route above matched. pathMatch keeps the whole path.
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/features/errors/NotFoundPage.vue'),
      meta: { public: true },
    },
  ],
})

/**
 * Navigation guard: runs BEFORE every navigation (a link, router.push, typing an address, the first load).
 * It answers by returning:
 *   - nothing / true  → go on to the page;
 *   - another route   → go there instead (a redirect);
 *   - false           → stay where you are.
 *
 * The guard only decides what the USER SEES. The real protection is the API: even if someone opens a page
 * by changing the code in their browser, every API call without a valid token still gets 401.
 */
router.beforeEach((to) => {
  const auth = useAuthStore()

  // 1) A protected page without a login → the login page, remembering where the user wanted to go.
  if (!to.meta.public && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  // 2) Login/register while already logged in → nothing to do there.
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  // 3) An admin page without the Admin role → "you don't have access" (the API would answer 403 anyway).
  if (to.meta.requiresAdmin && !auth.isAdmin) {
    return { name: 'forbidden' }
  }
})

export default router
