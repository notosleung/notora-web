import antfu from '@antfu/eslint-config'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  antfu({
    vue: {
    // Enable or disable specific rules
      overrides: {
        'vue/block-order': ['error', {
          order: [['template', 'script'], 'style'],
        }],
        'no-console': 'off',
        'vue/no-v-text-v-html-on-component': ['error', {
          allow: ['router-link', 'nuxt-link'],
          ignoreElementNamespaces: false,
        }],
      },
    },
  }),
)
