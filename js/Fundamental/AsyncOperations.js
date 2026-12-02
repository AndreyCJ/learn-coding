// const getData = new Promise((resolve, reject) => {
//   setTimeout(() => {
//     const data = {
//       wheels: 4,
//       doors: 4,
//       mirrors: 3,
//       engine: '2JZ-GTE'
//     }
//     resolve(data);
//   }, 2000);
// });

// getData
//   .then(data => console.log(data))
//   .catch(err => console.log('huy', err));


// Async / Await
const delay = ms => new Promise(r => setTimeout(() => r(), ms));

const url = 'https://jsonplaceholder.typicode.com/todos';

// function fetchTodos() {
//   console.log('Fetching started....');
//   return delay(2000)
//     .then(() => fetch(url))
//     .then(response => response.json())
//     .catch(err => console.log(err));
// };

// fetchTodos()
//   .then(data => {
//     console.log('Data: ', data);
//   });

async function AsyncTodos() {
  console.log('Fetching has been started');
  try {
    await delay(2000);
    const response = await fetch(url);
    const data = await response.json();
    console.log(data);
  } catch(e) {
    console.log('Error: ', e);
  }
}

AsyncTodos();