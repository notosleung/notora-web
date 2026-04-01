import {
  defineConfig,
  presetAttributify,
  presetIcons,
  presetTypography,
  presetWebFonts,
  presetWind3,
  transformerVariantGroup,
} from 'unocss'

export default defineConfig({
  presets: [
    presetWind3(),
    presetAttributify(),
    presetTypography(),
    presetIcons({
      extraProperties: {
        'display': 'inline-block',
        'height': '1.3em',
        'width': '1.3em',
        'vertical-align': 'text-bottom',
      },
    }),
    presetWebFonts({
      provider: 'google',
      fonts: {
        // 定义正文字体 (Sans)
        sans: 'Inter:400,600,700',
        // 定义笔记内容字体 (Serif) - 更有书写感
        serif: 'Noto Serif SC:400,700',
        // 定义代码/编辑器字体 (Mono)
        mono: ['Fira Code', 'Fira Mono:400,700'],
      },
    }),
  ],
  transformers: [
    transformerVariantGroup(), // 必须开启这个，才能识别变体前缀
  ],
  shortcuts: {
    'btn-primary-floating': `
      px-8 py-3 rounded-full flex items-center gap-2
      transition-all duration-300 ease-out
      
      /* 基础配色：浅色模式用 600 (深)，深色模式用 500 (标准) */
      bg-primary-600 text-black op-70 dark:bg-primary-500 dark:text-white
      
      /* 阴影效果：利用下划线避免属性化模式报错 */
      shadow-lg shadow-primary_30
      
      /* Hover 交互：上浮、变色、阴影扩散 */
      hover:-translate-y-1 hover:op-100
      hover:bg-primary-700 dark:hover:bg-primary-400
      hover:shadow-xl hover:shadow-primary_40
    `,
    // 'text-link': `
    //   border-b border-b-solid border-b-gray hover:border-b-black  dark:hover:border-b-white
    //   hover:text-black text-gray-500 dark:text-inherit dark:hover:text-white
    // `,
    'text-link': `
      underline underline-gray hover:underline-black dark:hover:underline-white underline-offset-4
      text-gray-500 dark:text-inherit hover:text-black dark:hover:text-white
    `,
    'form-item': `
      bg-transparent px-4 py-3 rounded-xl outline-none
      transition-all duration-400 ease-in-out
      ring-1 ring-black/5 dark:ring-white/5 focus:ring-black dark:focus:ring-white
    `,
    'form-round-button': `
      flex items-center justify-center gap-2.5
      w-full px-8 py-3 rounded-full
      bg-transparent text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white
      border 
      transition-all duration-300 ease-out cursor-pointer
      hover:-translate-y-1 
      hover:shadow-lg
    `,
    'username-dropdown-menu': `m-block-0 m-inline-0 p-block-0 p-inline-0 rounded-[3px] border-solid border-[1px] border-b-gray`,
    'username-dropdown-menu-item': `list-none text-3.5 text-black dark:text-gray p-block-1 p-inline-2.5 cursor-pointer lh-4 dark:hover:bg-zinc-800 hover:bg-slate-200`,
  },
})
