// 扩展H3EventContext，增加auth，后续在使用auth时可以出现提示词
declare module 'h3' {
  interface H3EventContext {
    // 定义我们要注入到 context 中的对象结构
    auth?: {
      userId: number
      username?: string // 如果你以后决定在 JWT 里也存 username 的话
    }
  }
}

// 必须导出一个空对象，确保文件被视为模块
export {}
