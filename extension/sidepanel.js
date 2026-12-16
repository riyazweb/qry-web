const BASE_URL = "https://qryboard.vercel.app/";
const frame = document.getElementById("qry-frame");

document.getElementById("reload-btn").addEventListener("click", () => {
  frame.src = BASE_URL;
});

document.getElementById("open-tab-btn").addEventListener("click", () => {
  chrome.tabs.create({ url: BASE_URL });
});

document.getElementById("send-tab-btn").addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tabUrl = tabs?.[0]?.url;
    if (tabUrl) {
      frame.src = `${BASE_URL}?text=${encodeURIComponent(tabUrl)}`;
    }
  });
});
