const chatBox = document.getElementById("chat-box");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const menuToggleButton = document.getElementById("menu-toggle");
const sidebarCloseButton = document.getElementById("sidebar-close");
const clearChatButton = document.getElementById("clear-chat");
const saveProfileButton = document.getElementById("save-profile");

const majorInput = document.getElementById("major");
const interestInput = document.getElementById("interest");
const methodInput = document.getElementById("method");
const titleInput = document.getElementById("title");

const quickPromptButtons = document.querySelectorAll(".quick-prompt");
const formButtons = [saveProfileButton, clearChatButton, ...quickPromptButtons, chatForm.querySelector('button[type="submit"]')];
let serverReady = false;

let conversation = JSON.parse(localStorage.getItem("dosenVirtualConversation")) || [];
let profile = JSON.parse(localStorage.getItem("dosenVirtualProfile")) || {
  major: "",
  interest: "",
  method: "",
  title: "",
};

function isMobileViewport() {
  return window.innerWidth <= 900;
}

function openSidebar() {
  if (!isMobileViewport()) {
    return;
  }

  document.body.classList.add("sidebar-open");
  sidebarBackdrop.hidden = false;
  menuToggleButton.setAttribute("aria-expanded", "true");
}

function closeSidebar() {
  document.body.classList.remove("sidebar-open");
  sidebarBackdrop.hidden = true;
  menuToggleButton.setAttribute("aria-expanded", "false");
}

function syncSidebarWithViewport() {
  if (isMobileViewport()) {
    if (!document.body.classList.contains("sidebar-open")) {
      sidebarBackdrop.hidden = true;
    }

    return;
  }

  closeSidebar();
}

function saveConversation() {
  localStorage.setItem("dosenVirtualConversation", JSON.stringify(conversation));
}

function saveProfile() {
  profile = {
    major: majorInput.value.trim(),
    interest: interestInput.value.trim(),
    method: methodInput.value.trim(),
    title: titleInput.value.trim(),
  };

  localStorage.setItem("dosenVirtualProfile", JSON.stringify(profile));
  appendMessage("bot", buildProfileSavedMessage(), false, true);
  userInput.focus();
  closeSidebar();
}

function loadProfile() {
  majorInput.value = profile.major || "";
  interestInput.value = profile.interest || "";
  methodInput.value = profile.method || "";
  titleInput.value = profile.title || "";
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeBotHtml(html) {
  const template = document.createElement("template");
  template.innerHTML = html;

  const allowedTags = new Set([
    "A",
    "B",
    "BLOCKQUOTE",
    "BR",
    "CODE",
    "DIV",
    "EM",
    "H3",
    "H4",
    "HR",
    "LI",
    "OL",
    "P",
    "PRE",
    "STRONG",
    "TABLE",
    "TBODY",
    "TD",
    "TH",
    "THEAD",
    "TR",
    "UL",
  ]);

  const allowedAttributes = {
    A: new Set(["href", "target", "rel"]),
    TH: new Set(["colspan", "rowspan"]),
    TD: new Set(["colspan", "rowspan"]),
  };

  const nodes = template.content.querySelectorAll("*");

  nodes.forEach((node) => {
    if (!allowedTags.has(node.tagName)) {
      node.replaceWith(document.createTextNode(node.textContent || ""));
      return;
    }

    [...node.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const isAllowed = allowedAttributes[node.tagName]?.has(name);

      if (!isAllowed) {
        node.removeAttribute(attribute.name);
      }
    });

    if (node.tagName === "A") {
      const href = node.getAttribute("href") || "";
      const safeHref = href.startsWith("http://") || href.startsWith("https://");

      if (!safeHref) {
        node.removeAttribute("href");
      } else {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
  });

  return template.innerHTML.trim();
}

function renderBubbleContent(bubble, role, text, asHtml = false) {
  if (role === "bot" && asHtml) {
    bubble.innerHTML = sanitizeBotHtml(text);
    return;
  }

  bubble.innerHTML = escapeHtml(text).replaceAll("\n", "<br>");
}

function appendMessage(role, text, save = false, asHtml = false) {
  const message = document.createElement("div");
  message.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "MHS" : "DV";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  renderBubbleContent(bubble, role, text, asHtml);

  message.appendChild(avatar);
  message.appendChild(bubble);
  chatBox.appendChild(message);

  chatBox.scrollTop = chatBox.scrollHeight;

  if (save) {
    conversation.push({
      role: role === "bot" ? "model" : "user",
      text,
    });

    saveConversation();
  }

  return bubble;
}

function renderSavedConversation() {
  conversation.forEach((message) => {
    const isBot = message.role === "model";
    appendMessage(isBot ? "bot" : "user", message.text, false, isBot);
  });
}

function buildProfileSavedMessage() {
  const hasTitle = Boolean(profile.title);
  const hasInterest = Boolean(profile.interest);
  const nextStep = hasTitle
    ? '<p><strong>Profil mahasiswa berhasil disimpan.</strong> Saya akan menggunakan informasi tersebut sebagai konteks bimbingan skripsi Anda.</p><p><strong>Langkah berikutnya:</strong> klik menu cepat <strong>"Bantu Bab 1"</strong> atau tanyakan <em>"Tolong evaluasi judul sementara saya"</em>.</p>'
    : hasInterest
      ? '<p><strong>Profil mahasiswa berhasil disimpan.</strong> Saya akan menggunakan informasi tersebut sebagai konteks bimbingan skripsi Anda.</p><p><strong>Langkah berikutnya:</strong> klik menu cepat <strong>"Buat Judul Skripsi"</strong> atau tanyakan <em>"Bantu buatkan 5 judul skripsi dari minat saya"</em>.</p>'
      : '<p><strong>Profil mahasiswa berhasil disimpan.</strong> Saya akan menggunakan informasi tersebut sebagai konteks bimbingan skripsi Anda.</p><p><strong>Langkah berikutnya:</strong> klik menu cepat <strong>"Cari Topik Skripsi"</strong> atau tanyakan <em>"Bantu tentukan topik skripsi yang cocok untuk saya"</em>.</p>';

  return nextStep;
}

function appendLoadingMessage() {
  const message = document.createElement("div");
  message.className = "message bot";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = "DV";

  const bubble = document.createElement("div");
  bubble.className = "bubble loading-bubble";
  bubble.innerHTML = `
    <div class="loading-indicator" aria-live="polite">
      <span class="loading-text">Dosen Virtual sedang menyusun arahan akademik</span>
      <span class="loading-dots" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </span>
    </div>
  `;

  message.appendChild(avatar);
  message.appendChild(bubble);
  chatBox.appendChild(message);
  chatBox.scrollTop = chatBox.scrollHeight;

  return bubble;
}

function setUiBusy(isBusy) {
  userInput.disabled = isBusy || !serverReady;

  formButtons.forEach((button) => {
    if (button) {
      button.disabled = isBusy || !serverReady;
    }
  });
}

async function waitForServerReadiness() {
  setUiBusy(true);

  while (!serverReady) {
    try {
      const response = await fetch("/api/status", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.ready) {
        serverReady = true;
        setUiBusy(false);
        return;
      }
    } catch (error) {}

    await new Promise((resolve) => {
      setTimeout(resolve, 3000);
    });
  }
}

function buildMessageWithProfile(userMessage) {
  return `
Profil mahasiswa:
- Jurusan/Program Studi: ${profile.major || "Belum diisi"}
- Minat Topik: ${profile.interest || "Belum diisi"}
- Metode Penelitian: ${profile.method || "Belum ditentukan"}
- Judul Sementara: ${profile.title || "Belum ada"}

Pertanyaan mahasiswa:
${userMessage}
`;
}

async function sendMessage(userMessage) {
  appendMessage("user", userMessage, true);
  closeSidebar();
  setUiBusy(true);
  const thinkingBubble = appendLoadingMessage();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);

  try {
    const conversationForApi = [
      ...conversation.slice(0, -1),
      {
        role: "user",
        text: buildMessageWithProfile(userMessage),
      },
    ];

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        conversation: conversationForApi,
      }),
    });

    clearTimeout(timeoutId);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || data.error || "Terjadi kesalahan pada server.");
    }

    const botReply = data.result || "Maaf, belum ada respons dari Dosen Virtual.";

    thinkingBubble.classList.remove("loading-bubble");
    renderBubbleContent(thinkingBubble, "bot", botReply, true);

    conversation.push({
      role: "model",
      text: botReply,
    });

    saveConversation();
  } catch (error) {
    thinkingBubble.classList.remove("loading-bubble");
    const errorMessage = error.name === "AbortError"
      ? "Permintaan ke server melebihi batas waktu 60 detik. Coba ulangi atau periksa koneksi server dan Gemini API."
      : escapeHtml(error.message || "Terjadi kesalahan yang tidak diketahui.");

    renderBubbleContent(
      thinkingBubble,
      "bot",
      `<p>Maaf, terjadi kendala saat menghubungi Dosen Virtual.</p><p>${errorMessage}</p>`,
      true
    );
    console.error(error);
  } finally {
    clearTimeout(timeoutId);
    setUiBusy(false);
    userInput.focus();
  }
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!serverReady) {
    return;
  }

  const message = userInput.value.trim();

  if (!message) {
    return;
  }

  userInput.value = "";
  await sendMessage(message);
});

quickPromptButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    if (!serverReady) {
      return;
    }

    const prompt = button.dataset.prompt;
    await sendMessage(prompt);
  });
});

menuToggleButton.addEventListener("click", () => {
  if (document.body.classList.contains("sidebar-open")) {
    closeSidebar();
    return;
  }

  openSidebar();
});

sidebarBackdrop.addEventListener("click", closeSidebar);
sidebarCloseButton.addEventListener("click", closeSidebar);

window.addEventListener("resize", syncSidebarWithViewport);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSidebar();
  }
});

saveProfileButton.addEventListener("click", saveProfile);

clearChatButton.addEventListener("click", async () => {
  const result = await Swal.fire({
    title: "Hapus seluruh chat?",
    html: "<p>Riwayat percakapan yang sudah dihapus tidak bisa dikembalikan.</p>",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Ya, hapus",
    cancelButtonText: "Batal",
    reverseButtons: true,
    focusCancel: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#475569",
  });

  if (!result.isConfirmed) {
    return;
  }

  localStorage.removeItem("dosenVirtualConversation");
  conversation = [];

  chatBox.innerHTML = "";

  appendMessage(
    "bot",
    "<p>Riwayat chat sudah dihapus.</p><p>Silakan mulai bimbingan baru dengan Dosen Virtual.</p>",
    false,
    true
  );

  await Swal.fire({
    title: "Berhasil dihapus",
    text: "Riwayat chat telah dibersihkan.",
    icon: "success",
    timer: 1600,
    showConfirmButton: false,
  });
});

loadProfile();
renderSavedConversation();
syncSidebarWithViewport();
waitForServerReadiness();
