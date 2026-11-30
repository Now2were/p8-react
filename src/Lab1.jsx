import { useState } from 'react'

import { formatPrice, products } from './products.js'

function ProductCard({ name, price, image, quantity, onAdd }) {
  return (
    <article className="product-card">
      <img className="product-photo" src={image} alt={name} />
      <div className="product-details">
        <h2>{name}</h2>
        <p className="product-price">{formatPrice.format(price)}</p>
        <output className="product-quantity" aria-label={`В корзине: ${name}`}>
          В корзине: {quantity}
        </output>
        <button type="button" aria-label="Добавить в корзину" onClick={onAdd}>
          +
        </button>
      </div>
    </article>
  )
}

function App() {
  const [quantities, setQuantities] = useState({})

  function addProduct(id) {
    setQuantities((current) => ({
      ...current,
      [id]: (current[id] ?? 0) + 1,
    }))
  }

  return (
    <main className="catalog" lang="ru">
      <style>{catalogStyles}</style>
      <h1>Каталог товаров</h1>
      <div className="product-grid">
        {products.map(({ id, name, price, photo }) => (
          <ProductCard
            key={id}
            name={name}
            price={price}
            image={`https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=680&h=420&q=80`}
            quantity={quantities[id] ?? 0}
            onAdd={() => addProduct(id)}
          />
        ))}
      </div>
    </main>
  )
}

const catalogStyles = `
  body {
    background: #eaf5ff;
  }

  #root {
    width: 100%;
    border: 0;
    text-align: left;
  }

  .catalog {
    box-sizing: border-box;
    width: min(100%, 1140px);
    margin-inline: auto;
    padding: clamp(24px, 5vw, 56px) clamp(16px, 4vw, 40px);
    color-scheme: light;
    color: #000;
    font-family: initial;
  }

  .catalog h1 {
    margin: 0 0 22px;
    color: inherit;
    font-size: clamp(30px, 5vw, 48px);
    font-family: inherit;
    font-weight: bold;
    line-height: 1.12;
    letter-spacing: -0.03em;
    text-align: center;
  }

  .product-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    justify-items: center;
    gap: 20px;
  }

  .product-card {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    width: min(100%, 340px);
    aspect-ratio: 6 / 7;
    overflow: hidden;
    border: 1px solid #000;
    background: #fff;
    text-align: center;
  }

  .product-photo {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    background-color: #d5ebff;
  }

  .product-details {
    display: grid;
    justify-items: center;
    align-content: end;
    gap: 3px;
    width: 88%;
    margin-inline: auto;
    padding-block: 12px 16px;
  }

  .product-details h2 {
    display: grid;
    align-content: end;
    min-height: 2lh;
    margin: 0;
    color: inherit;
    font-size: 17px;
    font-family: inherit;
    font-weight: bold;
    line-height: 1.15;
  }

  .product-price {
    font-size: 22px;
    font-weight: bold;
  }

  .product-quantity {
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }

  .product-card button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 1px solid currentColor;
    border-radius: 0;
    background: #8ac3ff;
    cursor: pointer;
  }
`

export default App
