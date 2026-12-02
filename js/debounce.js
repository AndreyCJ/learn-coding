function debounce(callback, time = 100) {
  let timer;

  return () => {
    clearTimeout(timer)

    timer = setTimeout(() => {
      callback()
    }, time)
  }
}


const dSearch = debounce(() => console.log("Searching for:"), 100);

// Simulate typing with multiple calls to the debounced function
dSearch();
dSearch();
dSearch();
