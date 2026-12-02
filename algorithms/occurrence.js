/*
Дан массив чисел. Необходимо вернуть новый массив, содержащий уникальные элементы,
отсортированные по частоте встречаемости (от наиболее частых к наименее частым).
Если частота одинаковая, порядок не важен.

Примеры:
sortByFrequency([1, 1, 2, 2, 2, 5, 5, 5, 2, 7]);
// [2, 5, 1, 7]  (2 встречается 4 раза, 5 — 3 раза, 1 — 2 раза, 7 — 1 раз)

sortByFrequency([4, 4, 4, 3, 3, 1]);
// [4, 3, 1]
*/

function sortByFrequency(arr) {
  // your code here
  const freqMap = new Map();

  for (const num of arr) {
    freqMap.set(num, (freqMap.get(num) ?? 0) + 1);
  }

  return Array.from(freqMap.keys()).sort((a, b) => {
    return freqMap.get(b) - freqMap.get(a);
  });
}

console.log(sortByFrequency([1, 1, 2, 2, 2, 5, 5, 5, 2, 7]));
console.log(sortByFrequency([4, 4, 4, 3, 3, 1]));
