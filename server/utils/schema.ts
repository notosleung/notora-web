import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

// 用户表：存账号信息
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  securityQuestion: text('security_question').notNull(),
  securityAnswer: text('security_answer').notNull(),
  avatar: text('avatar'), // 头像地址
  createdAt: timestamp('created_at').defaultNow(),
})

// 文章表：文章信息，关联作者（用户id）
export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  // 这里的 content 存的就是从编辑器拿到的原始 Markdown 字符串，允许为空
  content: text('content'),
  // 关联作者：这行代码建立了 Notora 的权限基础
  authorId: integer('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().$onUpdate(() => new Date()),
})
