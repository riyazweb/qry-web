const BASE_URL = "https://qryboard.vercel.app/";
const frame = document.getElementById("qry-frame");
const zoomBtn = document.getElementById("zoom-btn");
let zoomedOut = true;

zoomBtn.addEventListener("click", () => {
  zoomedOut = !zoomedOut;
  frame.classList.toggle("zoom-100", !zoomedOut);
  zoomBtn.textContent = zoomedOut ? "Zoom: Fit" : "Zoom: 100%";
});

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

document.getElementById("sidepanel-btn").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.windowId && chrome.sidePanel?.open) {
      await chrome.sidePanel.open({ windowId: tab.windowId });
      window.close();
    }
  } catch (err) {
    console.error("Failed to open side panel:", err);
  }
});
