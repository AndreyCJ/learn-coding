// // Problem without apply
// function badDebounce(fn: Function, delay: number) {
//   let timeout: NodeJS.Timeout | undefined;
//   return function (...args: any[]) {
//     clearTimeout(timeout);
//     timeout = setTimeout(() => fn(...args), delay); // this lost!
//   };
// }

// // // Fix with apply
// function debounce(fn: Function, delay: number) {
//   let timeout: NodeJS.Timeout | undefined;
//   return function (...args: any[]) {
//     clearTimeout(timeout);
//     timeout = setTimeout(() => fn.apply(this, args), delay);
//   };
// }

// class Validator {
//   constructor() {
//     // @ts-ignore
//     this.errors = [] as string[];
//     console.log("im created");
//   }

//   // @ts-ignore
//   validate(event) {
//     console.log(this)
//     // @ts-ignore
//     console.log("Validating:", this.value); // TypeError: Cannot read this.value
//     // @ts-ignore
//     this.errors.push("Invalid");
//   }
// }

// const validator = new Validator();

// debounce(validator.validate, 300)();
// debounce(validator.validate, 1000)();

// badDebounce(validator.validate, 1500)();
// badDebounce(validator.validate, 2000)();

var a = 1;
const test = () => {
  a = 10;
  if (false) {
    var a = 20;
  }
};
test();
console.log(a); // из-за всплытия a = 20 будет в самом вверху

const object = {
  foo: 1,
};
console.log([
  "foo" in object, // ?
  "toString" in object, // ?
  object.hasOwnProperty("foo"), // ?
  object.hasOwnProperty("toString"), // ?
]);
