<template>
  <div class="min-h-80">
    <div v-if="!pending && posts?.length === 0" class="py-32 text-center">
      <EmptyState v-if="posts.length === 0" />
    </div>

    <PostList
      v-else
      :posts="posts"
    />
  </div>
</template>

<script setup lang="ts">
const toast = useToast()
const { data: posts, pending, error }: any = await useFetch('/api/posts')
if (error.value) {
  const displayMessage = error.value?.data?.message || error.value?.message
  toast.error(displayMessage)
}
definePageMeta({ layout: 'default', middleware: 'auth' })
</script>
