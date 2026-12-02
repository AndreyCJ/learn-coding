"use strict";

const keepThisWord = true;

const asyncFunction = () => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (keepThisWord) {
        resolve("This man likes to keep his word");
      } else {
        reject("The man doesn't want to keep his word");
      }
    }, 3000);
  });
};

const asyncFunction2 = () => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (keepThisWord) {
        resolve("It's the second promise");
      } else {
        reject("The man doesn't want to keep his word");
      }
    }, 3000);
  });
};

const basicAsyncFunction = () => {
  console.log("basic async func: ");

  Promise.resolve(1)
    .then(() => console.log(1))
    .catch(() => console.log(2))
    .then(() => console.log(3));
  Promise.reject(2)
    .then(() => console.log(4))
    .then(() => console.log(5))
    .catch(() => console.log(6))
    .then(() => console.log(7));
};

asyncFunction()
  .then((val) => {
    console.log("Yeah, " + val);
    return asyncFunction2();
  })
  .then((val) => {
    console.log("YEP COCK - " + val);
  });

console.log("this code is async");

basicAsyncFunction();

