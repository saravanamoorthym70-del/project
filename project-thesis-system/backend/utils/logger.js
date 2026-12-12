const out = (level, args) => (level === 'error' ? console.error : console.log)(`[${new Date().toISOString()}] ${level.toUpperCase()}`, ...args);
module.exports = { info: (...a) => out('info', a), warn: (...a) => out('warn', a), error: (...a) => out('error', a) };
