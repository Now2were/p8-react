export const products = [
  { id: 'headphones', name: 'Беспроводные наушники', price: 5490, photo: '1585298723682-7115561c51b7' },
  { id: 'keyboard', name: 'Механическая клавиатура', price: 6490, photo: '1724308509041-1ce0103bf5e1' },
  { id: 'camera', name: 'Беззеркальная камера', price: 42990, photo: '1701382334837-d3a98fff1770' },
  { id: 'watch', name: 'Умные часы', price: 11990, photo: '1624096104992-9b4fa3a279dd' },
  { id: 'speaker', name: 'Портативная колонка', price: 3990, photo: '1589003077984-894e133dabab' },
]

export const formatPrice = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
})
