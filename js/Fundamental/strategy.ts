class Test {
  private grettings: string = 'hello from test class';
  public someVar: string;

  constructor(str: string) {
    this.someVar = str;
  }
}


const test1 = new Test('1');
const test2 = new Test('2');

console.log(test1.someVar, test2.someVar);
console.log(test1 === test2, test1 === test1, test2 === test2);
