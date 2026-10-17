// logger.js - Logger centralizado para el proyecto Dielsa-Rentec
// Patrón extraído de OXEN Produccion (app.js / logger.js)

const LOG_LEVELS: Record<string, number> = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const CURRENT_LEVEL = LOG_LEVELS.INFO;

function formatTime() {
  return new Date().toISOString();
}

function log(level: string, levelName: string, ...args: any[]) {
  if (LOG_LEVELS[level] < CURRENT_LEVEL) return;
  const timestamp = formatTime();
  const prefix = `[${timestamp}] [${levelName}]`;
  if (level === 'ERROR') {
    console.error(prefix, ...args);
  } else if (level === 'WARN') {
    console.warn(prefix, ...args);
  } else {
    console.log(prefix, ...args);
  }
}

const Logger = {
  debug: (...args: any[]) => log('DEBUG', 'DEBUG', ...args),
  info: (...args: any[]) => log('INFO', 'INFO', ...args),
  warn: (...args: any[]) => log('WARN', 'WARN', ...args),
  error: (...args: any[]) => log('ERROR', 'ERROR', ...args),
};

if (typeof window !== 'undefined') {
  (window as any).Logger = Logger;
}

export default Logger;
export { Logger };
