<template>
  <div
    flex="~ col"
    items-center
    justify-center
    py-20
    text-center
  >
    <h3
      text-xl
      font-semibold
      text-gray-900
      dark:text-gray-100
      mb-2
    >
      还没有笔记
    </h3>

    <p
      text-gray-500
      max-w-xs
      mb-8
      leading-relaxed
    >
      记录你的第一个灵感，让思想在 Notora 中流淌。
    </p>

    <!-- <NuxtLink
      to="/posts/new"
      flex items-center gap-2
      px-6 py-2
      bg-primary
      text-black
      rounded-full
      hover:bg-primary-600
      transition-all
      shadow-lg shadow-primary-200
      dark:shadow-none dark:text-white
    >
      <div i-ri-add-line />
      新建笔记
    </NuxtLink> -->
    <NuxtLink to="/posts/new" btn-primary-floating flex items-center gap-2 border border-solid rounded-full px-10 py-3 hover:shadow-lg>
      <div i-ri-add-line />
      <span>新建笔记</span>
    </NuxtLink>
  </div>
</template>
