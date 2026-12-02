const STRING = "папаратник";
const NUMBERS_ARR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 1, 3, 5, 15];
const HASH_TABLE = {
  п: 2,
  а: 3,
  р: 1,
  т: 1,
  н: 1,
  и: 1,
  к: 1,
};

const findUniqueElementsSet = <T>(arr: T[]): T[] => {
  const set = new Set(arr);
  console.log("Set:", set);
  return Array.from(set);
};

// console.log("string uniqueElementsSet: ", findUniqueElementsSet(STRING.split("")));
// console.log("numbers uniqueElementsSet: ", findUniqueElementsSet(NUMBERS_ARR));

function findRecurringElements<T>(arr: T[]): T[] {
  const counts = new Map<T, number>();
  const recurringItems = new Set<T>();

  console.log("counts before:", counts);

  for (const item of arr) {
    // Count occurrences
    counts.set(item, (counts.get(item) || 0) + 1);

    // If an item has occurred more than once, add it to the set
    if (counts.get(item)! > 1) {
      recurringItems.add(item);
    }
  }

  console.log("counts after:", counts);

  return Array.from(recurringItems);
}

function findRecurringElementsNoMap<T extends string | number | symbol>(
  arr: T[],
): T[] {
  const counts: Record<T, number> = {} as Record<T, number>;
  const recurringItems: T[] = [];

  for (const item of arr) {
    // Count occurrences using object property access
    counts[item] = (counts[item] || 0) + 1;
  }

  // Iterate over the counts object to find items that occurred more than once
  for (const item in counts) {
    if (counts[item] > 1) {
      recurringItems.push(item as T);
    }
  }

  return recurringItems;
}

function findeUniqueElementsNoSet<T extends string | number | symbol>(
  arr: T[],
): T[] {
  const uniqueElements: T[] = [];
  const counts: Record<T, number> = {} as Record<T, number>;

  for (const item of arr) {
    counts[item] = counts[item] ? counts[item] + 1 : 1;
  }

  for (const item in counts) {
    if (counts[item] === 1) {
      uniqueElements.push(item as T);
    }
  }

  return uniqueElements;
}

// console.log(
//   "string recurringElements: ",
//   findRecurringElements(STRING.split("")),
// );
// console.log("numbers recurringElements: ", findRecurringElements(NUMBERS_ARR));
//
console.log(
  "string findeUniqueElementsNoSet: ",
  findeUniqueElementsNoSet(["test", "mest", "test"]),
);
