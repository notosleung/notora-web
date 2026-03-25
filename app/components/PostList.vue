<template>
  <div class="flex flex-col border-t border-gray-100 dark:border-white/5">
    <div
      v-for="post in posts"
      :key="post.id"
      class="group cursor-pointer flex items-center justify-between my-3 border-b border-gray-50 dark:border-white/5 hover:text-black dark:hover:text-white"
      @click="handleClickItem(post.id)"
    >
      <div class="min-w-0">
        <span class="text-3.5 font-mono opacity-50 mr-2 uppercase tracking-tighter">
          {{ formatDate(post.createdAt) }}
        </span>
        <span class="text-gray-500 dark:text-inherit hover:border-b-black hover:text-black dark:hover:border-b-white dark:hover:text-white">
          {{ post.title || '无标题笔记' }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// 自动导入 utils 里的 formatDate
defineProps<{
  posts: any[]
}>()

async function handleClickItem(postId: number) {
  await navigateTo(`/posts/${postId}`)
}
</script>
