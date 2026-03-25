import process from 'node:process'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

// 1. 定义校验 Schema
const resetPasswordSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  answer: z.string().min(1, '请输入安全问题答案'),
  newPassword: z.string().min(6, '新密码格式错误'),
})

export default defineEventHandler(async (event) => {
  // 2. 校验并获取要更新的内容
  const result = await readValidatedBody(event, payload => resetPasswordSchema.safeParse(payload))
  if (!result.success) {
    // 这里的错误提示会优先取 zod 定义的 message
    throw createError({
      statusCode: 400,
      message: result.error?.issues[0]?.message || '数据格式错误',
    })
  }
  const { username, answer, newPassword } = result.data

  // 3. 通过 username 从数据库拿到 user，校验密保答案
  const db = useDb()
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.username, username))
    .limit(1)

  // 4. 校验密保答案
  if (!user || !verifyPassword(answer, user.securityAnswer)) {
    throw createError({
      statusCode: 401,
      message: '密保答案错误',
    })
  }

  // 5. 校验通过，给新密码加密，并更新数据库
  const hashedNewPassword = hashPassword(newPassword)
  const updatedRows = await db
    .update(users)
    .set({ password: hashedNewPassword })
    .where(eq(users.id, user.id))
    .returning()

  // 6. 如果没有更新到任何行
  if (updatedRows.length === 0) {
    throw createError({ statusCode: 401, message: '服务器校验失败' })
  }

  // 7. 安全操作：重置密码成功后，确保清除可能存在的旧登录态 Cookie
  // 这是一个好习惯，防止在登录状态下找回密码导致状态不一致
  deleteCookie(event, 'notora_auth_token', {
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  })

  // 8. 返回结果
  // 按照你之前的反馈，这里保持成功返回的结构统一
  return {
    success: true,
    message: '密码重置成功',
  }
})
