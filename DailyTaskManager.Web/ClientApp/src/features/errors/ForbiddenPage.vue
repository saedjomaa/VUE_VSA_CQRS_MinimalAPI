<script setup lang="ts">
/** /forbidden — "we know who you are, but this page is not for you". The router guard sends the user here. */
</script>

<template>
  <section class="forbidden">
    <h1>403</h1>
    <p>You don't have access to this page. It is for administrators only.</p>
    <RouterLink :to="{ name: 'dashboard' }">Back to the dashboard</RouterLink>
  </section>
</template>

<style scoped>
.forbidden {
  padding-block: 4rem;
  text-align: center;
}

h1 {
  color: var(--color-heading);
  font-size: 4rem;
}

p {
  margin-block-end: 1rem;
  color: var(--color-text-muted);
}
</style>
