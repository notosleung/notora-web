import type { H3Event } from 'h3'

import { Buffer } from 'node:buffer'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import process from 'node:process'
import { SignJWT } from 'jose'

/**
 * 将明文密码转换为 盐.哈希 格式
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}.${hash}`
}

/**
 * 验证明文密码与数据库存储的 盐.哈希 是否匹配
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split('.')

  // 如果 salt 或 hash 不存在，说明数据库里的数据格式非法
  if (!salt || !hash) {
    return false
  }

  const hashToVerify = scryptSync(password, salt, 64).toString('hex')

  // 使用 timingSafeEqual 防止计时攻击 (Timing Attack)
  // 这能确保无论匹配成功与否，消耗的时间都基本一致，让黑客无法通过耗时推测密码长度
  return timingSafeEqual(Buffer.from(hash), Buffer.from(hashToVerify))
}

// 定义 User 类型
interface User {
  id: number | string
  username?: string
}
/**
 * 签发并存入 JWT 令牌，能在后端记住用户
 */
export async function createSession(user: User, event: H3Event) {
  const { jwtSecret } = useRuntimeConfig(event)
  if (!jwtSecret) {
    throw new Error('缺少服务端环境变量 NUXT_JWT_SECRET')
  }

  // 签发 JWT 令牌
  const secret = new TextEncoder().encode(jwtSecret)
  const token = await new SignJWT({ sub: String(user?.id) })
    .setProtectedHeader({ alg: 'HS256' }) // 使用 HS256 算法
    .setIssuedAt()
    .setExpirationTime(`${24 * 7}h`) // 令牌 7 天内有效
    .sign(secret)

  // 将令牌存入 HttpOnly Cookie
  setCookie(event, 'notora_auth_token', token, {
    path: '/', // 确保全站可用
    httpOnly: true, // 关键：JS 脚本无法读取，防御 XSS 攻击
    secure: process.env.NODE_ENV === 'production', // 仅在 HTTPS 下传输（生产环境）
    sameSite: 'lax', // 防御 CSRF 攻击
    maxAge: 60 * 60 * 24 * 7, // 3 天有效（秒）
  })
}
