export default defineEventHandler(async (_event) => {
  try {
    const db = useDb()

    // 尝试查询 users 表（假设你 schema 里有这个表）
    // select() 不加参数默认查所有字段
    const result = await db.select().from(users).limit(1)

    return {
      status: 'online',
      message: 'Notora 数据库连接成功！',
      data: result,
    }
  }
  catch (error: any) {
    // 如果连接失败，会在这里捕获
    return {
      status: 'offline',
      error: error.message,
    }
  }
})
