/* HERHEALTH - JavaScript Interactivity */
document.addEventListener("DOMContentLoaded", () => {
    setActiveNavigation();
    setupArticleFilters();
    setupSelfCareTools();
    setupContactForm();
    setupNewsletterForm();
});

function setActiveNavigation() {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("header nav a").forEach((link) => {
        if (link.getAttribute("href") === currentPage) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        }
    });
}

function setupArticleFilters() {
    const cards = document.querySelectorAll(".article-card");
    const searchInput = document.getElementById("article-search");
    const buttons = document.querySelectorAll("[data-filter]");
    const resultCount = document.getElementById("article-result-count");
    if (!cards.length || !searchInput) return;

    let category = "all";
    function applyFilters() {
        const keyword = searchInput.value.trim().toLocaleLowerCase("id");
        let visible = 0;
        cards.forEach((card) => {
            const matchesCategory = category === "all" || card.dataset.category === category;
            const matchesText = card.textContent.toLocaleLowerCase("id").includes(keyword);
            const show = matchesCategory && matchesText;
            card.hidden = !show;
            if (show) visible++;
        });
        if (resultCount) resultCount.textContent = `${visible} artikel ditemukan.`;
    }

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            category = button.dataset.filter;
            buttons.forEach((item) => {
                item.classList.remove("is-active");
                item.setAttribute("aria-pressed", "false");
            });
            button.classList.add("is-active");
            button.setAttribute("aria-pressed", "true");
            applyFilters();
        });
    });
    searchInput.addEventListener("input", applyFilters);
    applyFilters();
}

function setupSelfCareTools() {
    const checklist = document.getElementById("care-checklist");
    const waterInput = document.getElementById("water-count");
    const reflection = document.getElementById("reflection");
    const bodyNote = document.getElementById("body-note");
    const moodForm = document.getElementById("mood-form");
    if (!checklist && !waterInput && !reflection) return;

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const key = `herhealth-selfcare-${today}`;

    function readData() {
        try { return JSON.parse(localStorage.getItem(key)) || {}; }
        catch { return {}; }
    }
    function saveData(data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch {
            const status = document.getElementById("daily-status");
            if (status) status.textContent = "Penyimpanan browser tidak tersedia.";
            return false;
        }
    }

    const saved = readData();

    const historyKey = "herhealth-history";
    const historyList = document.getElementById("history-list");

    function readHistory() {
        try { return JSON.parse(localStorage.getItem(historyKey)) || []; }
        catch { return []; }
    }

    function addHistory() {
        const data = readData();
        const moodLabels = { happy: "Senang", calm: "Tenang", tired: "Lelah", sad: "Sedih", anxious: "Cemas" };
        const entry = {
            time: new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }),
            mood: moodLabels[data.mood] || "-",
            water: Number.isFinite(data.water) ? data.water : 0,
            done: Object.values(data.checklist || {}).filter(Boolean).length,
            note: data.reflection || ""
        };
        const history = readHistory();
        history.unshift(entry);
        try { localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 30))); } catch {}
        renderHistory();
    }

    function renderHistory() {
        if (!historyList) return;
        const history = readHistory();
        historyList.innerHTML = "";
        if (!history.length) {
            const empty = document.createElement("li");
            empty.textContent = "Belum ada riwayat. Simpan catatan atau refleksi untuk memulai.";
            historyList.appendChild(empty);
            return;
        }
        history.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = `${item.time} — Mood: ${item.mood}, Air: ${item.water} gelas, Checklist: ${item.done} kegiatan` + (item.note ? `. Catatan: ${item.note}` : "");
            historyList.appendChild(li);
        });
    }

    document.getElementById("clear-history")?.addEventListener("click", () => {
        try { localStorage.removeItem(historyKey); } catch {}
        renderHistory();
    });
    renderHistory();

    if (checklist) {
        checklist.querySelectorAll('input[type="checkbox"]').forEach((box) => {
            box.checked = Boolean(saved.checklist?.[box.value]);
            box.addEventListener("change", () => {
                const data = readData();
                data.checklist = data.checklist || {};
                data.checklist[box.value] = box.checked;
                saveData(data);
            });
        });
    }

    if (waterInput) {
        waterInput.value = Number.isFinite(saved.water) ? saved.water : 0;
        const waterStatus = document.getElementById("water-status");
        const updateWater = (amount) => {
            const next = Math.max(0, (Number(waterInput.value) || 0) + amount);
            waterInput.value = next;
            const data = readData();
            data.water = next;
            saveData(data);
            if (waterStatus) waterStatus.textContent = `Tercatat ${next} gelas hari ini. Sesuaikan dengan kebutuhan tubuhmu.`;
        };
        waterInput.addEventListener("change", () => {
            const value = Math.max(0, Number(waterInput.value) || 0);
            waterInput.value = value;
            const data = readData();
            data.water = value;
            saveData(data);
            if (waterStatus) waterStatus.textContent = `Jumlah diperbarui menjadi ${value} gelas.`;
        });
        document.getElementById("water-plus")?.addEventListener("click", () => updateWater(1));
        document.getElementById("water-minus")?.addEventListener("click", () => updateWater(-1));
    }

    if (reflection) reflection.value = saved.reflection || "";
    if (bodyNote) bodyNote.value = saved.bodyNote || "";

    document.getElementById("save-reflection")?.addEventListener("click", () => {
        const data = readData();
        data.reflection = reflection?.value || "";
        if (saveData(data)) {
            addHistory();
            const status = document.getElementById("reflection-status");
            if (status) status.textContent = "Catatan berhasil disimpan di browser ini.";
        }
    });

    document.getElementById("clear-reflection")?.addEventListener("click", () => {
        if (!reflection) return;
        reflection.value = "";
        const data = readData();
        data.reflection = "";
        saveData(data);
        const status = document.getElementById("reflection-status");
        if (status) status.textContent = "Catatan refleksi telah dihapus.";
    });

    if (moodForm && saved.mood) {
        const mood = moodForm.querySelector(`input[name="mood"][value="${saved.mood}"]`);
        if (mood) mood.checked = true;
    }

    moodForm?.addEventListener("change", () => {
        const data = readData();
        data.mood = moodForm.querySelector('input[name="mood"]:checked')?.value || "";
        saveData(data);
    });

    document.getElementById("save-daily")?.addEventListener("click", () => {
        const data = readData();
        data.bodyNote = bodyNote?.value || "";
        data.mood = moodForm?.querySelector('input[name="mood"]:checked')?.value || "";
        if (saveData(data)) {
            addHistory();
            const status = document.getElementById("daily-status");
            if (status) status.textContent = "Refleksi hari ini berhasil disimpan di browser ini.";
        }
    });
}

function setupContactForm() {
    const form = document.getElementById("contact-form");
    const status = document.getElementById("contact-status");
    if (!form) return;
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        const name = document.getElementById("full-name")?.value.trim() || "teman";
        if (status) status.textContent = `Terima kasih, ${name}! Formulir berhasil divalidasi. Ini masih simulasi, pesan belum dikirim ke server.`;
        form.reset();
    });
}

function setupNewsletterForm() {
    const form = document.getElementById("newsletter-form");
    const email = document.getElementById("newsletter-email");
    const status = document.getElementById("newsletter-status");
    if (!form || !email) return;
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!email.checkValidity()) {
            email.reportValidity();
            return;
        }
        if (status) status.textContent = "Terima kasih! Email berhasil divalidasi. Fitur berlangganan sungguhan memerlukan backend.";
        form.reset();
    });
}
