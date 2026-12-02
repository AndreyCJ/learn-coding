function task1() {
  console.log("TASK #1");

  const p = Promise.reject();
  p.then(() => console.log("5"))
    .catch(() => console.log("6"))
    .then(() => console.log("7"));
  p.catch(() => console.log("10"))
    .then(() => console.log("11"))
    .catch(() => console.log("12"));
}

function task2() {
  console.log("TASK #2");

  Promise.resolve().then(() => {
    console.log(1); // mic #1
  });

  (async () => {
    console.log(2);
    const x = await Promise.resolve(3); // mic #2
    // await execution stops the following code in that async fucntion {
    console.log(x);
    const y = await Promise.resolve(4); // mic #4
    console.log(y);

    const z = await Promise.resolve(7); // mic #
    console.log(z);
    // }
  })();

  Promise.resolve().then(() => {
    console.log(5); // mic #3
  });

  Promise.resolve().then(() => {
    console.log(6); // mic #3
  });

  // s - task 2, 2
  // micro - 1, 3, 5, 6, 4, 7
}

function task3() {
  Promise.resolve()
    .then(() => console.log(1))
    .then(() => console.log(2))
    .catch(() => console.log(3))
    .then(() => console.log(4));

  Promise.reject()
    .then(() => console.log(5))
    .then(() => console.log(6))
    .catch(() => console.log(7))
    .then(() => console.log(8));
}

function task4() {
  console.log(1);
  setTimeout(() => console.log(2));
  Promise.reject(3).catch(console.log);
  new Promise((resolve) => setTimeout(resolve)).then(() => console.log(4));
  Promise.resolve(5).then(console.log);
  console.log(6);
  setTimeout(() => console.log(7), 0);
}

task3();
