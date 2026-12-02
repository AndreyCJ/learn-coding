async function fetchWithRetries(url, { retryCount, timeout }) {
  let errorMsg = null;

  const tryFetch = () => {
    const abortController = new AbortController()
    const timer = setTimeout(() => {
      errorMsg = 'Time is out'
      abortController.abort({ msg: 'Time is out' })
    }, timeout)

    return new Promise((res, rej) => {
      fetch(url, { signal: abortController.signal }).then(v => {
        clearTimeout(timer)
        res(v.json())
      }).catch(e => rej(e))
    })
  }

  for (let i = 0; i < retryCount; i++) {
    try {
      console.log(`fetching #${i + 1}`)
      return await tryFetch()
    } catch (e) {
      errorMsg = e.msg || 'Something went wrong'
    }
  }

  if (errorMsg) {
    throw new Error(errorMsg)
  }
}

function retryFetch(url, { retryCount, timeout }) {
  const controller = new AbortController();
  const promise = fetch(url, { signal: controller.signal });

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  return promise
    .then(res => {
      if (res.status === 200) {
        clearTimeout(timeoutId)
        return res.json();
      } else {
        throw new Error('HTTP Error');
      }
    })
    .catch(err => {
      if (retryCount > 1) {
        return retryFetch(url, { retryCount: --retryCount, timeout });
      } else {
        return err;
      }
    })
}

fetchWithRetries('https://jsonplaceholder.typicode.com/posts/1', { retryCount: 3, timeout: 1000 }).then(v => console.log(v))
// retryFetch('https://jsonplaceholder.typicode.com/posts/1', { retryCount: 3, timeout: 100 }).then(v => console.log(v))