import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom'
import Lab1 from './Lab1.jsx'
import { formatPrice, products } from './products.js'
import { StoreProvider } from './StoreProvider.jsx'
import { useStore } from './store-context.js'
import './App.css'

function StoreLayout({ user }) {
  const { cart, theme, toggleTheme } = useStore()
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0)

  return (
    <div className="store" data-theme={theme} lang="ru">
      <header className="store-header">
        <nav className="store-nav" aria-label="Главное меню">
          <NavLink to="/" end>Каталог</NavLink>
          <NavLink to="/cart">Корзина ({count})</NavLink>
          {user ? <NavLink to="/dashboard">Личный кабинет</NavLink> : <NavLink to="/login">Вход</NavLink>}
          <button type="button" onClick={toggleTheme}>
            {theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
          </button>
        </nav>
      </header>
      <main className="store-content">
        <Outlet />
      </main>
    </div>
  )
}

function ProductCard({ product, quantity, onAdd }) {
  const { name, photo, price } = product

  return (
    <article className="store-card">
      <img src={`https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=680&h=420&q=80`} alt={name} />
      <div className="store-card-info">
        <h2>{name}</h2>
        <p className="store-price">{formatPrice.format(price)}</p>
        <output aria-label={`В корзине: ${name}`}>В корзине: {quantity}</output>
        <button type="button" onClick={onAdd}>В корзину</button>
      </div>
    </article>
  )
}

function Catalog() {
  const { cart, addProduct } = useStore()
  const navigate = useNavigate()

  return (
    <>
      <div className="store-page-heading">
        <h1>Каталог товаров</h1>
        {Object.keys(cart).length > 0 && (
          <button type="button" onClick={() => navigate('/cart')}>Перейти в корзину</button>
        )}
      </div>
      <div className="store-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            quantity={cart[product.id] ?? 0}
            onAdd={() => addProduct(product.id)}
          />
        ))}
      </div>
    </>
  )
}

function Cart() {
  const { cart, removeProduct } = useStore()
  const items = products.filter(({ id }) => cart[id] > 0)
  const total = items.reduce((sum, { id, price }) => sum + price * cart[id], 0)

  return (
    <>
      <h1>Корзина</h1>
      {items.length === 0 ? (
        <p>Корзина пуста. <Link to="/">Перейти в каталог</Link></p>
      ) : (
        <ul className="store-cart">
          {items.map(({ id, name, price }) => (
            <li key={id}>
              <div>
                <h2>{name}</h2>
                <p>{formatPrice.format(price)} × {cart[id]}</p>
              </div>
              <strong>{formatPrice.format(price * cart[id])}</strong>
              <button type="button" aria-label={`Удалить: ${name}`} onClick={() => removeProduct(id)}>
                Удалить
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="store-total" aria-live="polite">Итого: {formatPrice.format(total)}</p>
    </>
  )
}

async function authRequest(route, data, signal) {
  const response = await fetch('/api/auth/' + route, {
    signal,
    ...(data === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

function Login({ user, setUser }) {
  const navigate = useNavigate()
  const [registering, setRegistering] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setPending(true)
    setFeedback(null)

    try {
      const result = await authRequest(registering ? 'register' : 'login', { email, password })
      if (registering) {
        setRegistering(false)
        setPassword('')
        setFeedback({ message: 'Аккаунт создан. Войдите с вашим паролем.' })
      } else {
        setUser(result.user)
        navigate('/dashboard', { replace: true })
      }
    } catch (error) {
      setFeedback({ error: true, message: error.message })
    } finally {
      setPending(false)
    }
  }

  if (user === undefined) return <p role="status">Проверяем сеанс…</p>
  if (user) return <Navigate to="/dashboard" replace />

  return (
    <>
      <h1>{registering ? 'Регистрация' : 'Вход'}</h1>
      <form className="store-form" onSubmit={submit}>
        <label>
          Электронная почта
          <input type="email" autoComplete="username" maxLength={254} required value={email}
            onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          Пароль
          <input type="password" autoComplete={registering ? 'new-password' : 'current-password'}
            minLength={8} maxLength={128} required value={password}
            onChange={(event) => setPassword(event.target.value)} />
        </label>
        {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
        <div className="store-actions">
          <button type="submit" disabled={pending}>{registering ? 'Зарегистрироваться' : 'Войти'}</button>
          <button type="button" disabled={pending} onClick={() => {
            setRegistering(!registering)
            setFeedback(null)
            setPassword('')
          }}>
            {registering ? 'У меня есть аккаунт' : 'Создать аккаунт'}
          </button>
        </div>
      </form>
    </>
  )
}

function Dashboard({ user, setUser }) {
  const navigate = useNavigate()
  const [feedback, setFeedback] = useState('')
  const [pending, setPending] = useState(false)

  async function signOut() {
    setPending(true)
    setFeedback('')
    try {
      await authRequest('logout', {})
      setUser(null)
      navigate('/login', { replace: true })
    } catch (error) {
      setFeedback(error.message)
    } finally {
      setPending(false)
    }
  }

  if (user === undefined) return <p role="status">Проверяем сеанс…</p>
  if (!user) return <Navigate to="/login" replace />

  return (
    <>
      <h1>Личный кабинет</h1>
      <div className="store-form">
        <p>Электронная почта: {user.email}</p>
        {feedback && <p role="alert">{feedback}</p>}
        <button type="button" disabled={pending} onClick={signOut}>Выйти</button>
      </div>
    </>
  )
}

function App() {
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    const controller = new AbortController()
    authRequest('session', undefined, controller.signal)
      .then(({ user }) => setUser(user))
      .catch(() => {
        if (!controller.signal.aborted) setUser(null)
      })
    return () => controller.abort()
  }, [])

  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          <Route path="/lab1" element={<Lab1 />} />
          <Route element={<StoreLayout user={user} />}>
            <Route index element={<Catalog />} />
            <Route path="cart" element={<Cart />} />
            <Route path="login" element={<Login user={user} setUser={setUser} />} />
            <Route path="dashboard" element={<Dashboard user={user} setUser={setUser} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </StoreProvider>
    </BrowserRouter>
  )
}

export default App
