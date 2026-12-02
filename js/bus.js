class Bus {
	constructor() {
		this.listeners = new Map();
	}

	on(event, handler) {
		console.info('subscribing event - ', event);
		if (!this.listeners.has(event)) {
			this.listeners.set(event, new Set())
		}

		this.listeners.get(event).add(handler);
	}

	off(event, handler) {
		console.info('unsubscribing event - ', event);
		if (this.listeners.has(event)) {
			this.listeners.get(event).delete(handler);
		}
	}

	emit(event, ...data) {
		console.info('emitting event - ', event);
		this.listeners.get(event)?.forEach(handler => handler(...data));
	}
}

const bus = new Bus();

bus.on('say', console.log);
bus.on('multiply', (a, b) => console.log(a * b));

bus.emit('say', 'saying test');
bus.emit('multiply', 2, 3);

