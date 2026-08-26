"use strict";

const counter = document.getElementById("counter");
const increment = document.getElementById("increment");
let incrementChain = chrome.storage.local.get({counter: 0}).then(({counter: value}) => {
  counter.value = String(value);
});
increment.addEventListener("click", () => {
  const updateCounter = async () => {
    const {counter: storedValue} = await chrome.storage.local.get({counter: 0});
    const value = Number(storedValue) + 1;
    await chrome.storage.local.set({counter: value});
    counter.value = String(value);
  };
  incrementChain = incrementChain.then(updateCounter, updateCounter);
});
