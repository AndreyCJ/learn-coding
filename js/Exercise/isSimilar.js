// Задача. Проверить, совпадают ли массивы чисел.

function isSimilar(arr1, arr2) {
  if (!Array.isArray(arr1) || !Array.isArray(arr2)) {
    throw new Error('Both arguments must be arrays');
  }

  if (arr1.length !== arr2.length) {
    return false
  }

  arr1.sort((a, b) => a - b)
  arr2.sort((a, b) => a - b)

  const res = arr1.every((num, i) => num === arr2[i])

  return res
}

const originalArr = [5, 2, 1]

console.log('originalArr before', originalArr)

isSimilar(originalArr, [1, 5, 2]) // === true

console.log('originalArr after', originalArr)