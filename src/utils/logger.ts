type Env = {
  LOG_LEVEL?: string
}

export function createLogger(env?: Env) {
  const logLevels = ['debug', 'info', 'warn', 'error'] as const
  const currentLevel = env?.LOG_LEVEL?.toLowerCase() || 'info'
  const currentLevelIndex = logLevels.indexOf(currentLevel as typeof logLevels[number]) || 0

  return {
    debug: (meta: Record<string, any>, message: string) => currentLevelIndex <= 0 && console.debug(JSON.stringify({ level: 'debug', message, ...meta, timestamp: new Date().toISOString() })),
    info: (meta: Record<string, any>, message: string) => currentLevelIndex <= 1 && console.info(JSON.stringify({ level: 'info', message, ...meta, timestamp: new Date().toISOString() })),
    warn: (meta: Record<string, any>, message: string) => currentLevelIndex <= 2 && console.warn(JSON.stringify({ level: 'warn', message, ...meta, timestamp: new Date().toISOString() })),
    error: (meta: Record<string, any>, message: string) => console.error(JSON.stringify({ level: 'error', message, ...meta, timestamp: new Date().toISOString() })),
  }
}