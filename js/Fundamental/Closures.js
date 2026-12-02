function genericFunction() {
  const food = "waffle";
  return function innerFunction() {
    return "I like " + food;
  };
}

console.log(genericFunction()());

// for (var i = 0; i < 3; i++) {
//   console.log(i);
//   setTimeout(() => {
//     console.log(i);
//   }, 500);
// }

// ---

// let x = 10;

// function printX() {
//   console.log(x);
// }
// function run() {
//   let x = 20;
//   printX();
// }

// run();

// ---

function hi() {
  function say() {
    var name = "John";
    let middleName = "J.";

    {
      let surname = "Doe";
      console.log(`Hi, ${name} ${middleName} ${surname}`);
    }
  }

  return say();
}

hi();

