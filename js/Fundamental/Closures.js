function genericFunction() {
  const food = 'waffle';
  return function innerFunction() {
    return 'I like ' + food;
  };
}


console.log(genericFunction()());