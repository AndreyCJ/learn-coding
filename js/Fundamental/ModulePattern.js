const COMM = (function communication() {
  let greeting = 'Hello ',
      goodbye = 'Bye bye ';

  const getGreet = () => {
    const d = new Date();
    if (d.toLocaleTimeString().includes('AM')) {
      greeting = 'Good morning ';
    } else if(d.toLocaleTimeString().includes('PM')) {
      greeting = 'Good day '
    }
    return greeting;
  };

  const greet = name => {
    console.log(`${getGreet() + name}`);
  };
  
  const goodbyes = name => {
    console.log(`${goodbye + name}`)
  };

  return {
    greet,
    goodbyes
  };
})();

COMM.greet('Andrey')

debugger