import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'

export function useDb() {
  const config = useRuntimeConfig()

  if (!config.databaseUrl) {
    throw new Error('缺少服务端环境变量 NUXT_DATABASE_URL')
  }

  const sql = neon(config.databaseUrl)
  return drizzle(sql)
}
