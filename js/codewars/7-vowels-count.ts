export class Kata {
  static vowels: string[] = ["a", "e", "i", "o", "u"];

  static getCount(str: string): number {
    let count: number = 0;

    for (const char of str) {
      this.vowels.includes(char) && count++;
    }

    return count;
  }
}

class AnotherKataSoluion {
  static getCount(str: string) {
    return [...str].filter((char) => "aeiou".includes(char)).length;
  }
}

const testString = "abracadabra";

console.log(Kata.getCount(testString));
console.log(AnotherKataSoluion.getCount(testString));
