import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'

const deriveKey = promisify(scrypt)
const sessionAge = 7 * 24 * 60 * 60
const cookieName = 'p8_session'
const emptySalt = Buffer.alloc(16)
const emptyHash = Buffer.alloc(64)

function send(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(data))
}

async function readCredentials(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    return null
  }

  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size <= 4096) chunks.push(chunk)
  }
  if (size > 4096) return null

  try {
    const data = JSON.parse(Buffer.concat(chunks).toString())
    const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : ''
    const password = typeof data?.password === 'string' ? data.password : ''
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
    if (password.length < 8 || password.length > 128) return null
    return { email, password }
  } catch {
    return null
  }
}

function digest(token) {
  return createHash('sha256').update(token).digest('hex')
}

function readSession(request) {
  return /(?:^|;\s*)p8_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.cookie ?? '')?.[1]
}

function writeSession(request, response, token, maxAge) {
  const secure = request.socket.encrypted ? '; Secure' : ''
  response.setHeader(
    'Set-Cookie',
    cookieName + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + maxAge + secure,
  )
}

function openDatabase() {
  const directory = resolve(process.env.P8_AUTH_DATA_DIR || resolve(homedir(), '.p8-react'))
  mkdirSync(directory, { recursive: true })
  const database = new DatabaseSync(resolve(directory, 'accounts.sqlite'))
  database.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      email TEXT PRIMARY KEY,
      salt BLOB NOT NULL,
      password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      email TEXT NOT NULL REFERENCES users(email),
      expires_at INTEGER NOT NULL
    );
  `)

  return {
    database,
    insertUser: database.prepare('INSERT OR IGNORE INTO users VALUES (?, ?, ?)'),
    findUser: database.prepare('SELECT email, salt, password_hash FROM users WHERE email = ?'),
    insertSession: database.prepare('INSERT INTO sessions VALUES (?, ?, ?)'),
    findSession: database.prepare('SELECT email FROM sessions WHERE token_hash = ? AND expires_at > ?'),
    deleteSession: database.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    expireSessions: database.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
  }
}

function sameOrigin(request) {
  const origin = request.headers.origin
  const protocol = request.socket.encrypted ? 'https:' : 'http:'
  return request.headers['sec-fetch-site'] !== 'cross-site'
    && (!origin || origin === protocol + '//' + request.headers.host)
}

function mountApi(server) {
  let store
  const attempts = new Map()
  const attemptWindow = 60_000
  server.httpServer?.once('close', () => store?.database.close())

  server.middlewares.use('/api/auth', async (request, response) => {
    try {
      const route = request.url?.split('?')[0]
      const token = readSession(request)
      const now = Math.floor(Date.now() / 1000)

      if (request.method === 'GET' && route === '/session') {
        if (token) store ??= openDatabase()
        const user = token ? store.findSession.get(digest(token), now) : null
        return send(response, 200, { user: user ?? null })
      }

      if (request.method !== 'POST') return send(response, 404, { error: 'Запрос не найден.' })
      if (!sameOrigin(request)) return send(response, 403, { error: 'Запрос отклонён.' })

      if (route === '/logout') {
        if (token) {
          store ??= openDatabase()
          store.deleteSession.run(digest(token))
        }
        writeSession(request, response, '', 0)
        return send(response, 200, { user: null })
      }

      if (route !== '/register' && route !== '/login') {
        return send(response, 404, { error: 'Запрос не найден.' })
      }

      const time = Date.now()
      for (const [address, attempt] of attempts) {
        if (time >= attempt.until) attempts.delete(address)
      }
      const address = request.socket.remoteAddress ?? 'local'
      const attempt = attempts.get(address) ?? { count: 0, until: time + attemptWindow }
      if (attempt.count >= 20) {
        return send(response, 429, { error: 'Слишком много попыток. Повторите через минуту.' })
      }
      attempt.count += 1
      attempts.set(address, attempt)

      const credentials = await readCredentials(request)
      if (!credentials) {
        return send(response, 400, { error: 'Введите корректную почту и пароль от 8 до 128 символов.' })
      }
      store ??= openDatabase()
      const { email, password } = credentials

      if (route === '/register') {
        const salt = randomBytes(16)
        const hash = await deriveKey(password, salt, 64)
        if (!store.insertUser.run(email, salt, hash).changes) {
          return send(response, 409, { error: 'Этот адрес уже зарегистрирован.' })
        }
        return send(response, 201, { registered: true })
      }

      const user = store.findUser.get(email)
      const hash = await deriveKey(password, user?.salt ?? emptySalt, 64)
      if (!timingSafeEqual(hash, user?.password_hash ?? emptyHash) || !user) {
        return send(response, 401, { error: 'Неверная почта или пароль.' })
      }

      store.expireSessions.run(now)
      if (token) store.deleteSession.run(digest(token))
      const newToken = randomBytes(32).toString('hex')
      store.insertSession.run(digest(newToken), user.email, now + sessionAge)
      writeSession(request, response, newToken, sessionAge)
      return send(response, 200, { user: { email: user.email } })
    } catch (error) {
      server.config.logger.error(error.message)
      if (!response.headersSent) send(response, 500, { error: 'Ошибка сервера авторизации.' })
    }
  })
}

export function authApi() {
  return {
    name: 'p8-auth',
    configureServer: mountApi,
    configurePreviewServer: mountApi,
  }
}
