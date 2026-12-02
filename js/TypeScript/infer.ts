// Вытаскиваем тип элементов из массива
type UnwrapArray<T> = T extends (infer R) [] ? R : never;

type Num = UnwrapArray<number[]>; // number
type Str = UnwrapArray<string[]>; // string
type Nope = UnwrapArray<string>; // never потому что не массив



