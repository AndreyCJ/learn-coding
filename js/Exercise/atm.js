// Банкомат

let limits = {
  5000: 5,
  1000: 1,
  500: 5,
  100: 5,
}

function atm(summ, limits) {
  const limitSumm = Object.entries(limits).map(([key, value]) => {
    return key * value
  }).reduce((a, b) => a + b)

  const denominations = Object.keys(limits).map(Number).sort((a, b) => b - a)


  if (limitSumm < summ) {
    console.log('not enough money')
    return
  }

  const sorted = Object.entries(limits).sort((a, b) => b[0] - a[0])
  const result = {}
  let remaining = summ

  // console.log(limitSumm, denominations, sorted)

  for (const [nominal, available] of sorted) {
    const denom = Number(nominal)

    console.log('denom', denom, available)
    const needed = Math.min(available, Math.floor(remaining / denom))

    console.log('needed', needed)

    if (needed > 0) {
      result[denom] = needed
      limits[denom] -= needed
      remaining -= denom * needed
    }
  }

  if (remaining !== 0) {
    console.log('cannot dispense exact amount')
    return
  }

  console.log(result)
  return result
}

atm(15600, limits) // return { 5000: 3, 500: 1, 100: 1 } + Мутация limits
