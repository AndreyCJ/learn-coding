/*
Напиши свою реализацию функции debounce(func, delay).

Debounce откладывает вызов функции func до тех пор, пока не пройдёт
delay миллисекунд с момента последнего вызова обёртки.
Если за это время происходит новый вызов, таймер сбрасывается и начинается заново.

Примеры:
const log = debounce((msg) => console.log(msg), 500);
log("a");   // (игнорируется)
log("ab");  // (игнорируется)
log("abc"); // через 500мс выведет "abc"
*/

function debounce(cb, delay) {
  let timerId;

  return (...args) => {
    clearTimeout(timerId);

    timerId = setTimeout(() => {
      cb.apply(this, args);
    }, delay);
  };
}

const log = debounce((msg) => console.log(msg), 500);
log("a"); // (игнорируется)
log("ab"); // (игнорируется)
log("abc"); // через 500мс выведет "abc"
