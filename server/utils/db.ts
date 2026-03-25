import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'

export function useDb() {
  const config = useRuntimeConfig()

  // 防御性代码，若.env文件中没有配置DATABASE_URL，则抛出错误
  if (!config.databaseUrl) {
    throw new Error('❌ 数据库连接字符串未配置！请检查 .env 文件。')
  }

  // 这里的 databaseUrl 对应我们在 .env 里拉取的那个长字符串
  const sql = neon(config.databaseUrl)
  return drizzle(sql)
}
