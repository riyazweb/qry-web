const serverInput = document.getElementById("server-url");
const userInput = document.getElementById("username");
const textInput = document.getElementById("text-input");
const statusEl = document.getElementById("status");
const clipsEl = document.getElementById("clips");

const DEFAULT_SERVER = "http://localhost:3000";

function getBase() {
  return (serverInput.value.trim() || DEFAULT_SERVER).replace(/\/+$/, "");
}

function getUser() {
  return userInput.value.trim();
}

function savePrefs() {
  chrome.storage?.local.set({
    qryServerUrl: getBase(),
    qryUsername: getUser(),
  });
}

async function fetchClips() {
  const user = getUser();
  if (!user) {
    clipsEl.innerHTML = '<div style="color:#777;font-size:12px;">Enter your username above.</div>';
    return;
  }
  try {
    const res = await fetch(`${getBase()}/data/${encodeURIComponent(user)}`);
    const data = await res.json();
    const entries = Object.entries(data).reverse();
    if (!entries.length) {
      clipsEl.innerHTML = '<div style="color:#777;font-size:12px;">No clips yet.</div>';
      return;
    }
    clipsEl.innerHTML = "";
    for (const [id, raw] of entries) {
      const box = document.createElement("div");
      box.className = "clip";
      let display = raw;
      let downloadUrl = null;
      if (raw.startsWith("{")) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.type === "file") {
            display = `📎 ${parsed.filename}${parsed.text ? "\n" + parsed.text : ""}`;
            downloadUrl = `${getBase()}${parsed.downloadUrl || parsed.url + "?download=1"}`;
          }
        } catch {}
      }
      const idDiv = document.createElement("div");
      idDiv.className = "clip-id";
      idDiv.textContent = id;
      const bodyDiv = document.createElement("div");
      bodyDiv.style.whiteSpace = "pre-wrap";
      bodyDiv.style.wordBreak = "break-word";
      bodyDiv.textContent = display;

      const actions = document.createElement("div");
      actions.className = "clip-actions";
      if (downloadUrl) {
        const dlBtn = document.createElement("a");
        dlBtn.href = downloadUrl;
        dlBtn.target = "_blank";
        dlBtn.className = "link-btn";
        dlBtn.textContent = "Download";
        actions.appendChild(dlBtn);
      } else {
        const copyBtn = document.createElement("button");
        copyBtn.className = "link-btn";
        copyBtn.textContent = "Copy";
        copyBtn.onclick = async () => {
          await navigator.clipboard.writeText(raw);
          copyBtn.textContent = "Copied!";
          setTimeout(() => (copyBtn.textContent = "Copy"), 1200);
        };
        actions.appendChild(copyBtn);
      }
      box.appendChild(idDiv);
      box.appendChild(bodyDiv);
      box.appendChild(actions);
      clipsEl.appendChild(box);
    }
  } catch {
    clipsEl.innerHTML =
      '<div style="color:#dc2626;font-size:12px;">Cannot reach server. Check Server URL.</div>';
  }
}

document.getElementById("send-btn").addEventListener("click", async () => {
  const user = getUser();
  if (!user) {
    statusEl.textContent = "Enter your username first.";
    userInput.focus();
    return;
  }
  const text = textInput.value.trim();
  if (!text) {
    statusEl.textContent = "Enter text first.";
    return;
  }
  savePrefs();
  const clipId = Math.random().toString(16).slice(2, 10);
  statusEl.textContent = "Sending…";
  try {
    const res = await fetch(
      `${getBase()}/post/${encodeURIComponent(user)}/${clipId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      }
    );
    if (!res.ok) throw new Error("HTTP " + res.status);
    textInput.value = "";
    statusEl.textContent = "✅ Sent!";
    fetchClips();
  } catch (err) {
    statusEl.textContent = "Failed: " + err.message;
  }
});

document.getElementById("send-tab").addEventListener("click", () => {
  chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs?.[0]?.url) {
      textInput.value = tabs[0].url;
    }
  });
});

document.getElementById("open-full").addEventListener("click", () => {
  const user = getUser();
  window.open(user ? `${getBase()}/u/${encodeURIComponent(user)}` : getBase(), "_blank");
});

document.getElementById("refresh-btn").addEventListener("click", () => {
  savePrefs();
  fetchClips();
});

serverInput.addEventListener("change", () => {
  savePrefs();
  fetchClips();
});
userInput.addEventListener("change", () => {
  savePrefs();
  fetchClips();
});

if (chrome.storage?.local) {
  chrome.storage.local.get(["qryServerUrl", "qryUsername"], (res) => {
    serverInput.value = res.qryServerUrl || DEFAULT_SERVER;
    userInput.value = res.qryUsername || "";
    fetchClips();
  });
} else {
  serverInput.value = DEFAULT_SERVER;
  userInput.value = "";
  fetchClips();
}
