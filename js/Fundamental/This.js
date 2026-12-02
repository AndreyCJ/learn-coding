
const obj1 = {
  name: 'obj1',
  fun() {
    console.log(this)
  }
}

const obj2 = {
  name: 'obj2',
  fun: obj1.fun
}

// setTimeout(obj1.fun, 1000);

const obj322 = {
  name: 'obj322',
  thisIsRegular() {
    function test() {
      console.log(this);
    };
    test();
  }
};

obj322.thisIsRegular();

debugger