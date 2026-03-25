import process from 'node:process'
import { defineConfig } from 'drizzle-kit'

const dbUrl = process.env.DATABASE_URL // 从 .env 读取连接字符串
if (!dbUrl) {
  throw new Error('DATABASE_URL is not defined in .env file') // 如果没有配置DATABASE_URL，抛出错误
}

export default defineConfig({
  schema: './server/utils/schema.ts', // 告诉它表定义在哪
  out: './drizzle', // 生成的迁移文件放哪
  dialect: 'postgresql', // 数据库类型
  dbCredentials: {
    url: dbUrl,
  },
})
