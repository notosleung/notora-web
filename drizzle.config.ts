import process from 'node:process'
import { config as loadEnv } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

const envFile = process.env.NOTORA_WEB_ENV_FILE

if (!envFile) {
  throw new Error('没有设置 NOTORA_WEB_ENV_FILE')
}

const result = loadEnv({
  path: envFile,
})

if (result.error) {
  throw result.error
}

const dbUrl = process.env.NUXT_DATABASE_URL // 从 .env 读取连接字符串
if (!dbUrl) {
  throw new Error('NUXT_DATABASE_URL is not defined in .env/.env.example file') // 如果没有配置NUXT_DATABASE_URL，抛出错误
}

export default defineConfig({
  schema: './server/utils/schema.ts', // 告诉它表定义在哪
  out: './drizzle', // 生成的迁移文件放哪
  dialect: 'postgresql', // 数据库类型
  dbCredentials: {
    url: dbUrl,
  },
})
