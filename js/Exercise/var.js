var b = 50;

function k() {
    console.log('1:', b); //

    if (true) {
        console.log('2:', b);
        var b = 150;
        console.log('3:', b);

        if (true) {
            var b = 200;
            console.log('4:', b);
        }

        console.log('5:', b);
    }

    console.log('6:', b);

    const fn = () => {
        console.log('7:', b);
    };
    fn();
}

k();
