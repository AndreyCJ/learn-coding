// Идея Vue 3 reactive:
// 1. Есть объект state
// 2. Мы оборачиваем его в Proxy, который перехватывает чтение (get) и запись (set)
// 3. При чтении (get) — автоматически трекаем зависимость: запоминаем какой effect читает это свойство
// 4. При записи (set) — запускаем все эффекты, которые зависят от этого свойства
// 5. Итого: effect() сам определяет свои зависимости, ничего подписывать вручную не нужно

let activeEffect = null

// target -> Map<key, Set<effect>>
const targetMap = new WeakMap()

function track(target, key) {
  if (!activeEffect) return

  let depsMap = targetMap.get(target)
  if (!depsMap) {
    depsMap = new Map()
    targetMap.set(target, depsMap)
  }

  let deps = depsMap.get(key)
  if (!deps) {
    deps = new Set()
    depsMap.set(key, deps)
  }

  deps.add(activeEffect)
}

function trigger(target, key) {
  const depsMap = targetMap.get(target)
  if (!depsMap) return

  const deps = depsMap.get(key)
  if (deps) {
    deps.forEach(effect => effect())
  }
}

function reactive(target) {
  if (typeof target !== 'object' || target === null) {
    return target
  }

  const handler = {
    get(target, key, receiver) {
      track(target, key)

      const result = Reflect.get(target, key, receiver)

      // глубокая реактивность: если значение — объект, делаем реактивным на лету
      if (typeof result === 'object' && result !== null) {
        return reactive(result)
      }

      return result
    },

    set(target, key, value, receiver) {
      const oldValue = target[key]
      const result = Reflect.set(target, key, value, receiver)

      if (oldValue !== value) {
        trigger(target, key)
      }

      return result
    }
  }

  return new Proxy(target, handler)
}

function effect(fn) {
  activeEffect = fn
  fn()
  activeEffect = null
}


// === ДЕМО ===

const state = reactive({
  count: 0,
  user: {
    name: 'Alice'
  }
})

// effect автоматически трекает state.count
effect(() => {
  console.log('effect1 — count:', state.count)
})

// effect трекает вложенный объект
effect(() => {
  console.log('effect2 — user.name:', state.user.name)
})

console.log('--- state.count = 1 ---')
state.count = 1

console.log('--- state.count = 1 (дубликат, effect не запустится) ---')
state.count = 1

console.log('--- state.count = 2 ---')
state.count = 2

console.log('--- state.user.name = Bob ---')
state.user.name = 'Bob'

// новый ключ — Proxy ловит set, даже если ключа раньше не было
console.log('--- state.newKey = 42 ---')
state.newKey = 42
