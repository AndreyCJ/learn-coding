function debounce<T extends (...args: any[]) => void>(
  callback: T,
  delay: number
) {
  let timeoutId: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);

    timeoutId = setTimeout(() => {
      callback(...args);
    }, delay);
  };
}

const dSearch = debounce(() => console.log("Searching for:"), 100);

// Simulate typing with multiple calls to the debounced function
dSearch();
dSearch();
dSearch();

// const debounce = (
//   fn,
//   timeout
// ) => {
//   let timeoutId;
//   return () => {
//     clearTimeout(timeoutId);
//     timeoutId = setTimeout(fn, timeout);
//   };
// };

// const dSearch = debounce(() => console.log('HUUUUUUUUUY'), 1000);

// debounce(() => console.log('HUUUUUUUUUY'), 1000)()
// debounce(() => console.log('HUUUUUUUUUY'), 1000)()
// debounce(() => console.log('HUUUUUUUUUY'), 1000)()

// for (let i = 0; i<10; i++) {
//  dSearch()
// }
