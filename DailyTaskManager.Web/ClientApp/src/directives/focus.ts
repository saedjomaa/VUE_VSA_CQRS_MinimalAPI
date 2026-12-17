import type { Directive } from 'vue'

/**
 * v-focus: puts the keyboard cursor in a field as soon as it appears on the page.
 *
 *   <input v-focus />          → focuses this input
 *   <BaseInput v-focus ... />  → focuses the input INSIDE the component (its root is a <div>)
 *
 * A custom directive is a small piece of code that works directly on a DOM element. Vue calls its "hooks" at
 * moments of the element's life, like a component's lifecycle: created, mounted, updated, unmounted...
 * Use one when you need the real element (focus, measuring, outside clicks), never to change data.
 *
 * In <script setup>, any imported variable named vSomething becomes the directive v-something.
 */
export const vFocus: Directive<HTMLElement> = {
  // mounted: the element is now in the page. Before that, focus() would do nothing.
  mounted(element) {
    const field = element.matches('input, textarea, select')
      ? element
      : element.querySelector<HTMLElement>('input, textarea, select')

    field?.focus()
  },
}
