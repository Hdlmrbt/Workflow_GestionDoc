const DEFAULT_WEBHOOK_URL = "http://localhost:5678/webhook-test/demande-admin";
const STORAGE_URL_KEY = "n8n_demandes_webhook_url";
const STORAGE_HISTORY_KEY = "n8n_demandes_history";

const PRESETS = {
  attestation_paye: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204398",
    demande: "Bonjour, je souhaite obtenir une attestation de scolarité pour l'année universitaire 2025-2026."
  },
  attestation_non_paye: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204399",
    demande: "Bonjour, merci de bien vouloir me délivrer une attestation de scolarité."
  },
  releve_deja_delivre: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204398",
    demande: "Bonjour, je demande mon relevé de notes du semestre S1 de l'année universitaire 2025-2026."
  },
  releve_a_recuperer: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204399",
    demande: "Bonjour, je souhaite recevoir mon relevé de notes pour le semestre S1 de l'année 2025-2026."
  },
  releve_en_cours: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204398",
    demande: "Bonjour, pouvez-vous m'envoyer mon relevé de notes du semestre S1 pour l'année universitaire 2026-2027 ?"
  },
  convention: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204398",
    demande: "Bonjour, je souhaite faire signer ma convention de stage chez Capgemini du 01/04/2026 au 30/09/2026."
  },
  autre: {
    nom: "Houda Lamrabet",
    email: "houdalamrabet104@gmail.com",
    num: "204398",
    demande: "Bonjour, je voudrais changer de groupe de TD et aussi avoir un justificatif d'absence pour mardi."
  }
};

const CATEGORY_LABELS = {
  attestation_scolarite: "Attestation de scolarité",
  releve_notes: "Relevé de notes",
  convention_stage: "Convention de stage",
  autre: "Autre / Non reconnue"
};

const webhookUrlInput = document.getElementById("webhookUrl");
const toggleModeBtn = document.getElementById("toggleModeBtn");
const form = document.getElementById("requestForm");
const submitBtn = document.getElementById("submitBtn");
const resetBtn = document.getElementById("resetBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const statusPill = document.getElementById("statusPill");
const resultEmpty = document.getElementById("resultEmpty");
const resultLoading = document.getElementById("resultLoading");
const resultError = document.getElementById("resultError");
const resultContent = document.getElementById("resultContent");
const historyList = document.getElementById("historyList");

// Init webhook URL
webhookUrlInput.value = localStorage.getItem(STORAGE_URL_KEY) || DEFAULT_WEBHOOK_URL;
updateModeButtonLabel();

webhookUrlInput.addEventListener("input", () => {
  localStorage.setItem(STORAGE_URL_KEY, webhookUrlInput.value.trim());
  updateModeButtonLabel();
});

toggleModeBtn.addEventListener("click", () => {
  const current = webhookUrlInput.value.trim();
  if (current.includes("/webhook-test/")) {
    webhookUrlInput.value = current.replace("/webhook-test/", "/webhook/");
  } else if (current.includes("/webhook/")) {
    webhookUrlInput.value = current.replace("/webhook/", "/webhook-test/");
  }
  localStorage.setItem(STORAGE_URL_KEY, webhookUrlInput.value.trim());
  updateModeButtonLabel();
});

function updateModeButtonLabel() {
  const url = webhookUrlInput.value.trim();
  toggleModeBtn.textContent = url.includes("/webhook-test/") ? "Mode : Test" : "Mode : Prod";
}

// Presets
document.querySelectorAll(".chip[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    document.getElementById("nomComplet").value = p.nom;
    document.getElementById("email").value = p.email;
    document.getElementById("numEtudiant").value = p.num;
    document.getElementById("demande").value = p.demande;
  });
});

resetBtn.addEventListener("click", () => {
  form.reset();
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_HISTORY_KEY);
  renderHistory();
});

// Submit
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const url = webhookUrlInput.value.trim();
  if (!url) {
    showError("URL Webhook manquante", "Renseigne l'URL du Webhook n8n en haut à droite.");
    return;
  }

  const payload = {
    "Nom complet": document.getElementById("nomComplet").value.trim(),
    "Email": document.getElementById("email").value.trim(),
    "N° étudiant": document.getElementById("numEtudiant").value.trim(),
    "Votre demande": document.getElementById("demande").value.trim()
  };

  if (!payload["Nom complet"] || !payload["Email"] || !payload["N° étudiant"] || !payload["Votre demande"]) {
    showError("Champs incomplets", "Merci de remplir tous les champs obligatoires.");
    return;
  }

  setLoading(true);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text };
    }

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} — ${data.message || text || "Erreur renvoyée par n8n"}`
      );
    }

    renderResult(data);
    saveToHistory(payload, data);
  } catch (err) {
    const isNetworkError = err instanceof TypeError || /Failed to fetch/i.test(err.message);
    showError(
      "Impossible de contacter n8n",
      isNetworkError
        ? "Vérifie que : 1) n8n est démarré, 2) en Mode Test tu as cliqué sur « Execute workflow » dans n8n (ou activé le workflow en Mode Prod), 3) le nœud Webhook autorise CORS (Allowed Origins: *)."
        : err.message
    );
  } finally {
    setLoading(false);
  }
});

function setLoading(isLoading) {
  submitBtn.disabled = isLoading;
  submitBtn.querySelector(".btn-text").textContent = isLoading
    ? "Traitement en cours..."
    : "Envoyer au workflow n8n";
  submitBtn.querySelector(".spinner").classList.toggle("hidden", !isLoading);

  if (isLoading) {
    resultEmpty.classList.add("hidden");
    resultError.classList.add("hidden");
    resultContent.classList.add("hidden");
    resultLoading.classList.remove("hidden");
    setPill("En cours...", "badge-neutral");
  } else {
    resultLoading.classList.add("hidden");
  }
}

function setPill(label, cls) {
  statusPill.textContent = label;
  statusPill.className = `badge ${cls}`;
}

function showError(title, detail) {
  resultEmpty.classList.add("hidden");
  resultContent.classList.add("hidden");
  resultError.classList.remove("hidden");
  resultError.innerHTML = `<strong>${escapeHtml(title)}</strong>${escapeHtml(detail)}`;
  setPill("Erreur", "badge-danger");
}

function renderResult(data) {
  resultEmpty.classList.add("hidden");
  resultError.classList.add("hidden");
  resultContent.classList.remove("hidden");

  const isAuto = data.route === "auto";
  setPill(isAuto ? "Traitement auto" : "Validation humaine", isAuto ? "badge-success" : "badge-warning");

  document.getElementById("resId").textContent = data.ID || "Reçu par n8n";

  const routeBadge = document.getElementById("resRoute");
  routeBadge.textContent = data.route ? (isAuto ? "Route : Auto" : "Route : Humain") : "Exécuté";
  routeBadge.className = `badge ${isAuto ? "badge-success" : "badge-warning"}`;

  const cat = data["Catégorie"] || data.categorie || "—";
  document.getElementById("resCategorie").textContent = CATEGORY_LABELS[cat] || cat;
  document.getElementById("resService").textContent = data["Service"] || "—";
  document.getElementById("resUrgence").textContent = data["Urgence"] || "—";

  const conf = typeof data["Confiance"] === "number" ? data["Confiance"] : Number(data["Confiance"]);
  if (!Number.isNaN(conf) && data["Confiance"] !== undefined) {
    const pct = Math.round(conf * 100);
    document.getElementById("resConfiance").textContent = `${pct}%`;
    document.getElementById("resConfianceBar").style.width = `${Math.min(100, Math.max(0, pct))}%`;
  } else {
    document.getElementById("resConfiance").textContent = "—";
    document.getElementById("resConfianceBar").style.width = "0%";
  }

  document.getElementById("resStatut").textContent = data["Statut"] || data.message || "Workflow déclenché avec succès.";
  document.getElementById("resResume").textContent = data["Résumé"] || "—";

  const motifsBlock = document.getElementById("resMotifsBlock");
  if (data["Motifs"]) {
    motifsBlock.classList.remove("hidden");
    document.getElementById("resMotifs").textContent = data["Motifs"];
  } else {
    motifsBlock.classList.add("hidden");
  }

  const detailsBlock = document.getElementById("resDetailsBlock");
  const detailsContainer = document.getElementById("resDetails");
  detailsContainer.innerHTML = "";
  const details = data.details && typeof data.details === "object" ? data.details : {};
  const entries = Object.entries(details).filter(([, v]) => v && String(v).trim() !== "");
  if (entries.length) {
    detailsBlock.classList.remove("hidden");
    entries.forEach(([k, v]) => {
      const tag = document.createElement("span");
      tag.className = "detail-tag";
      tag.textContent = `${k}: ${v}`;
      detailsContainer.appendChild(tag);
    });
  } else {
    detailsBlock.classList.add("hidden");
  }

  document.getElementById("resRawJson").textContent = JSON.stringify(data, null, 2);
}

function saveToHistory(payload, response) {
  const list = getHistory();
  list.unshift({
    at: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    payload,
    response
  });
  localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(list.slice(0, 15)));
  renderHistory();
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function renderHistory() {
  const list = getHistory();
  if (!list.length) {
    historyList.innerHTML = '<p class="muted">Aucun test envoyé pour le moment.</p>';
    return;
  }

  historyList.innerHTML = "";
  list.forEach((item) => {
    const div = document.createElement("div");
    div.className = "history-item";
    const cat = item.response?.["Catégorie"] || "—";
    const id = item.response?.ID || item.payload["N° étudiant"];
    const isAuto = item.response?.route === "auto";
    div.innerHTML = `
      <div class="history-item-top">
        <strong>${escapeHtml(id)} · ${escapeHtml(CATEGORY_LABELS[cat] || cat)}</strong>
        <span class="badge ${isAuto ? "badge-success" : "badge-warning"}">${isAuto ? "Auto" : "Humain"}</span>
      </div>
      <div class="history-item-meta">${escapeHtml(item.at)} — ${escapeHtml(item.payload["N° étudiant"])} · ${escapeHtml(item.payload["Nom complet"])}</div>
    `;
    div.addEventListener("click", () => renderResult(item.response));
    historyList.appendChild(div);
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

renderHistory();
