// Идея:
// 1. Есть объект state
// 2. Мы заменяем его свойства через Object.defineProperty, который позволяет реагировать на чтение и запись и выполнять side effects
// 3. В getter отслеживаем чтение
// 4. В setter уведомляем подписчиков об изменении

let activeEffect = null;

function reactive(data) {
  if (typeof data !== 'object' || data === null) {
    throw new Error('provide an object')
  }

  // key -> Set<fn> — подписчики на изменение свойства
  const subscribers = new Map()
  let state = {}

  Object.keys(data).forEach((k) => {
    let value = data[k];

    Object.defineProperty(state, k, {
      get() {
        // при чтении — вызываем activeEffect, передавая ему ключ
        if (activeEffect) {
          activeEffect(value, k)
        }
        return value
      },
      set(v) {
        if (v === value) {
          return
        }

        value = v

        const effects = subscribers.get(k)

        console.log('effects', effects)

        if (effects) {
          effects.forEach(fn => fn(value, k))
        }
      }
    })
  })

  state.subscribe = (key, fn) => {
    if (!subscribers.has(key)) {
      subscribers.set(key, new Set())
    }
    subscribers.get(key).add(fn)
  }

  state.unsubscribe = (key, fn) => {
    if (subscribers.has(key)) {
      subscribers.get(key).delete(fn)
    }
  }

  state.watch = (source, callback, options = { init: true }) => {
    const deps = new Set()
    const cleanups = []

    // Phase 1: запускаем source чтобы собрать зависимости
    // activeEffect вызывается в getter при чтении reactive-свойства
    activeEffect = (value, key) => deps.add(key)
    const sourceValue = source()
    activeEffect = null

    // Phase 2: подписываемся на изменения собранных зависимостей
    deps.forEach(key => {
      const handler = () => {
        const newValue = source()
        callback(newValue)
      }
      state.subscribe(key, handler)
      cleanups.push(() => state.unsubscribe(key, handler))
    })

    // Phase 3: если init: true — вызываем callback сразу
    if (options.init) {
      callback(sourceValue)
    }

    return () => cleanups.forEach(fn => fn())
  }

  return state
}


const s = reactive({
  name: 'Huy',
  cards: [{ title: 'cal' }],
  version: 1
})

// init: true (default) — callback запустится сразу + при changes
s.watch(() => s.version, (v) => {
  console.log('effect1 (init:true) version:', v)
})

// init: false — callback НЕ запустится сразу, только при changes
s.watch(() => s.version, (v) => {
  console.log('effect2 (init:false) version:', v)
}, { init: false })

// init: false — callback НЕ запустится сразу, только при changes
s.watch(() => s.name, (v) => {
  console.log('watch name (init:false) version:', v)
}, { init: false })


console.log('--- s.version = 67 ---')
s.version = 67

console.log('--- s.version = 42 ---')
s.version = 42

s.name = 'Aboba'


