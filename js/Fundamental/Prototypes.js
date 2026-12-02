const objProto = {
  greet() {
    console.log(`${this.greeting} from _proto_`);
  },
};

const Greeting = function (term) {
  this.greeting = term;
};

Greeting.prototype = objProto;

const obj1 = new Greeting('Hello');

const obj2 = Object.create(objProto);

obj2.greeting = 'Hey';

const obj3 = {
  greeting: 'Hello ',
};

Object.setPrototypeOf(obj3, objProto);

obj3.greet();
debugger;
