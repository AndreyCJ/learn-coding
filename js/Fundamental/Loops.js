(function () {
  function foo() {
    for (i = 0; i < 3; i++) {
      console.log(i);
    }
  }

  for (i = 0; i < 3; i++) {
    foo();
  }
})();

console.log("i", i);
