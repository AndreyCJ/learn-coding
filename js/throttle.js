function throttle(cb, time = 100) {
  let isTimerActive = false

  return () => {
    if (isTimerActive) {
      return
    }

    isTimerActive = true

    cb()

    setTimeout(() => {
      isTimerActive = false
    }, time)
  }
}

const dSearch = throttle(() => console.log("throttling for:"), 200);

dSearch();
dSearch();
dSearch();
dSearch();
dSearch();
dSearch();
dSearch();
dSearch();
dSearch();

dSearch();
dSearch();
dSearch();

setTimeout(dSearch, 300)
dSearch();
dSearch();
dSearch();
setTimeout(dSearch, 600)