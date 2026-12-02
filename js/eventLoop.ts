// const promise = new Promise((resolve, reject) => {
//   console.log(1);
//   setTimeout(() => {
//     console.log("timeout started");
//     resolve("Resolved promise");
//     console.log("timeout ended");
//   }, 1000);
//   console.log(2);
// });

// promise.then((message) => {
//   console.log(message);
// });

// console.log(4);

// ---

/*

1
macro(2)
micro(3)
macro(micro(4))
micro(5)
6
macro(7)

result: 1, 6, 3, 5, 2, 4, 7

*/

console.log(1);
setTimeout(() => console.log(2));
Promise.reject(3).catch(console.log);
new Promise((resolve) => setTimeout(resolve)).then(() => console.log(4));
Promise.resolve(5).then(console.log);
console.log(6);
setTimeout(() => console.log(7), 0);
