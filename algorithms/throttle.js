/*
Напиши свою реализацию функции throttle(func, delay).

Throttle ограничивает частоту вызова функции func: она выполняется
не чаще одного раза в delay миллисекунд, даже если обёртку вызывают
гораздо чаще.
Первый вызов выполняется сразу, а последующие в течение delay —
игнорируются (вариант: откладываются до конца интервала).

Примеры:
const log = throttle((msg) => console.log(msg), 500);
log("a");   // сразу выведет "a"
log("ab");  // (игнорируется)
log("abc"); // (игнорируется)
// через 500мс следующий вызов снова выполнится сразу
*/

function throttle(cb, delay) {
  let delayId;
  let canFire = true;

  return (...args) => {
    if (!delayId) {
      delayId = setTimeout(() => {
        canFire = true;
        delayId = null;
      }, delay);
    }

    if (canFire) {
      canFire = false;
      cb.apply(this, args);
    }
  };
}

// or this one
// function throttle(cb, delay) {
//   let canFire = true;
//
//   return (...args) => {
//     if (!canFire) return;
//
//     canFire = false;
//     cb.apply(this, args);
//
//     setTimeout(() => {
//       canFire = true;
//     }, delay);
//   };
// }

// 1. Первый вызов выполняется сразу, повторы внутри окна игнорируются
const log = throttle((msg) => console.log(msg), 500);
log("a"); // сразу выведет "a"
log("ab"); // (игнорируется)
log("abc"); // (игнорируется)

// 2. Серия быстрых вызовов подряд — сработает только первый
const logBurst = throttle((msg) => console.log("burst:", msg), 500);
logBurst(1); // сразу: "burst: 1"
logBurst(2); // (игнорируется)
logBurst(3); // (игнорируется)
logBurst(4); // (игнорируется)
logBurst(5); // (игнорируется)

setTimeout(() => {
  logBurst("after the delay, 6"); // снова сразу: "idle: much later"
}, 501);

// 3. Аргументы получает первый вызов окна
const logArgs = throttle((a, b) => console.log("args:", a, b), 500);
logArgs("first", 1); // сразу: "args: first 1"
logArgs("second", 2); // (игнорируется, свои аргументы не передаёт)
