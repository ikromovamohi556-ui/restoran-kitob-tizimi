let allItems = [];
let allMoods = [];
let myBook = JSON.parse(localStorage.getItem('gastroMyBook')) || [];
let selectedMood = 'all';
let currentRole = localStorage.getItem('gastroRole') || 'user';

const CATEGORY_LABELS = {
    milliy_tarix: 'Milliy taomlar tarixi',
    sayohat_gid: 'Gastronomik gid',
    fine_dining: 'Michelin & Fine Dining',
    biznes: 'Restoran biznesi'
};

const BUDGET_LABELS = {
    hamyonbop: 'Hamyonbop',
    ortacha: "O'rtacha",
    premium: 'Premium'
};

function setRole(role) {
    currentRole = role;
    localStorage.setItem('gastroRole', role);

    const userBtn = document.getElementById('roleUserBtn');
    const editorBtn = document.getElementById('roleEditorBtn');
    const badge = document.getElementById('activeRoleBadge');

    if (role === 'editor') {
        editorBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 text-white shadow transition';
        userBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200 transition';
        badge.innerHTML = '🛡️ Rol: <b>Muharrir / Admin</b>';
        badge.className = 'text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800';
    } else {
        userBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-600 text-white shadow transition';
        editorBtn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-200 transition';
        badge.innerHTML = '👤 Rol: <b>Foydalanuvchi</b>';
        badge.className = 'text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-800';
    }

    renderEditorMoods();
    renderEditorResources();
    renderEditorMenus();
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
        btn.classList.remove('bg-amber-600', 'text-white', 'shadow-md');
        btn.classList.add('text-slate-600', 'hover:bg-amber-50');
    });

    const el = document.getElementById(tabId);
    if (el) el.classList.add('active');

    const activeBtn = document.querySelector(`[data-tab="${tabId}"]`);
    if (activeBtn) {
        activeBtn.classList.add('bg-amber-600', 'text-white', 'shadow-md');
        activeBtn.classList.remove('text-slate-600', 'hover:bg-amber-50');
    }

    if (tabId === 'section-book') {
        renderBookBuilder();
    } else if (tabId === 'section-editor') {
        populateEditorSelects();
        renderEditorMoods();
        renderEditorResources();
        renderEditorMenus();
    } else if (tabId === 'section-about') {
        loadStats();
    }
}

async function fetchMoods() {
    const res = await fetch('/api/moods');
    if (!res.ok) return;
    allMoods = await res.json();

    if (selectedMood !== 'all' && !allMoods.some(m => m.slug === selectedMood)) {
        selectedMood = 'all';
    }

    renderMoodButtons();
    populateEditorSelects();
    renderEditorMoods();
}

function renderMoodButtons() {
    const container = document.getElementById('moodButtonsGrid');
    if (!container) return;

    container.innerHTML = allMoods.map(m => {
        const isActive = selectedMood === m.slug ? 'active' : '';
        return `
            <button type="button" onclick="selectMood('${m.slug}', this)" class="mood-btn bg-white rounded-2xl p-4 text-center ${isActive}">
                <div class="text-3xl mb-1">${m.emoji}</div>
                <div class="text-xs font-bold text-slate-800">${m.name}</div>
                <div class="text-[11px] text-slate-400">${m.tagline}</div>
            </button>
        `;
    }).join('');
}

function selectMood(slug, element) {
    if (selectedMood === slug) {
        selectedMood = 'all';
        element.classList.remove('active');
    } else {
        selectedMood = slug;
        document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('active'));
        element.classList.add('active');
    }
    fetchRecommendations();
}

function resetFilters() {
    selectedMood = 'all';
    document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('regionFilter').value = 'all';
    document.getElementById('categoryFilter').value = 'all';
    document.getElementById('budgetFilter').value = 'all';
    document.getElementById('searchInput').value = '';
    fetchRecommendations();
}

async function fetchRecommendations() {
    const payload = {
        region: document.getElementById('regionFilter').value,
        category: document.getElementById('categoryFilter').value,
        budget: document.getElementById('budgetFilter').value,
        mood: selectedMood,
        query: document.getElementById('searchInput').value
    };

    const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await res.json();
    allItems = data.items || [];

    // Saqlangan kitobdagi elementlarning menyularini ham yangilab turish
    myBook = myBook.map(bItem => {
        const fresh = allItems.find(x => x.id === bItem.id);
        return fresh ? { ...fresh, userNote: bItem.userNote || "" } : bItem;
    });
    saveBook();

    renderCards(allItems, Boolean(data.fallback));
    updateBadgeCount();
    populateEditorSelects();
    renderEditorResources();
    renderEditorMenus();
}

function renderCards(items, isFallback = false) {
    const grid = document.getElementById('resultsGrid');
    document.getElementById('resultCount').innerText = `${items.length} ta kitob tavsiya etildi`;

    const notice = document.getElementById('fallbackNotice');
    if (notice) {
        if (isFallback) {
            notice.classList.remove('hidden');
            notice.innerHTML = `<i class="fas fa-sparkles mr-1.5"></i> Tanlangan filtrlarga 100% mos keluvchi yozuv kam bo'lsa-da, sizga <b>eng yaqin va yuqori reytingli kitoblar</b> avtomatik tavsiya qilindi.`;
        } else {
            notice.classList.add('hidden');
        }
    }

    grid.innerHTML = '';

    items.forEach(item => {
        const isAdded = myBook.some(b => b.id === item.id);
        const regionBadge = item.region === "O'zbekiston"
            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
            : "bg-indigo-100 text-indigo-800 border-indigo-200";

        const menuPreview = (item.menus || []).slice(0, 2).map(m =>
            `<li class="text-xs text-slate-700 flex justify-between"><span>• ${m.dish_name}</span><span class="text-amber-700 font-semibold">${m.price_info}</span></li>`
        ).join('');

        grid.innerHTML += `
            <div class="gastro-card bg-white rounded-2xl p-6 flex flex-col justify-between">
                <div>
                    <div class="flex justify-between items-start mb-4">
                        <div class="flex items-center space-x-2.5">
                            <span class="text-3xl bg-amber-50 p-2.5 rounded-xl border border-amber-100">${item.image_emoji}</span>
                            <div>
                                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full border ${regionBadge}">${item.region}</span>
                                <p class="text-xs text-slate-500 mt-1">${item.mood_emoji} ${item.mood_name}</p>
                            </div>
                        </div>
                        <div class="text-right">
                            <span class="inline-block bg-amber-500 text-white text-xs font-extrabold px-2.5 py-1 rounded-lg shadow-sm">
                                ${item.match_score}% mos
                            </span>
                            <p class="text-amber-500 font-bold text-xs mt-1"><i class="fas fa-star"></i> ${item.rating}</p>
                        </div>
                    </div>

                    <h4 class="text-lg font-bold text-slate-900 leading-snug mb-1">${item.book_title}</h4>
                    <p class="text-xs text-slate-500 mb-3"><i class="fas fa-pen-nib mr-1"></i>Muallif: ${item.author}</p>

                    <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-3">
                        <p class="text-xs font-bold text-amber-700 uppercase tracking-wider"><i class="fas fa-utensils mr-1"></i> Restoran</p>
                        <p class="text-sm font-bold text-slate-800 mt-0.5">${item.restaurant}</p>
                        <p class="text-xs text-slate-600 mt-1"><b>Mashhur taom:</b> ${item.signature_dish}</p>
                        <div class="mt-2 pt-2 border-t border-slate-200/80">
                            <p class="text-[11px] font-bold text-slate-500 uppercase mb-1">Menyudan namunalar (${(item.menus || []).length}):</p>
                            <ul class="space-y-0.5">${menuPreview || '<li class="text-xs text-slate-400">Menyu kiritilmagan</li>'}</ul>
                        </div>
                    </div>

                    <p class="text-sm text-slate-600 leading-relaxed mb-4">${item.description}</p>
                </div>

                <div class="grid grid-cols-1 gap-2">
                    <button onclick="toggleBookItem(${item.id})" class="w-full py-2.5 rounded-xl font-bold text-sm transition flex items-center justify-center space-x-2 ${isAdded ? 'bg-emerald-600 text-white shadow' : 'bg-slate-900 text-white hover:bg-amber-600'}">
                        <i class="fas ${isAdded ? 'fa-check-circle' : 'fa-book-medical'}"></i>
                        <span>${isAdded ? "Kitobga qo'shilgan" : "Kitobga bob sifatida qo'shish"}</span>
                    </button>
                    <button onclick="openDetailModal(${item.id})" class="w-full py-2 rounded-xl font-bold text-xs bg-amber-50 text-amber-800 hover:bg-amber-100 transition">
                        <i class="fas fa-utensils mr-1"></i> To'liq menyu va batafsil ko'rish
                    </button>
                </div>
            </div>
        `;
    });
}

function openDetailModal(id) {
    const item = allItems.find(i => i.id === id);
    if (!item) return;

    const isAdded = myBook.some(b => b.id === item.id);
    const menusHtml = (item.menus || []).length > 0
        ? item.menus.map(m => `
            <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex justify-between items-start gap-3">
                <div>
                    <p class="text-sm font-bold text-slate-900">${m.dish_name} <span class="text-xs font-semibold text-amber-700">(${m.course_type})</span></p>
                    <p class="text-xs text-slate-600 mt-0.5">${m.notes || ''}</p>
                </div>
                <span class="text-xs font-extrabold bg-white px-2.5 py-1 rounded-lg border border-amber-200 text-amber-900 shrink-0">${m.price_info}</span>
            </div>
        `).join('')
        : `<p class="text-xs text-slate-400 italic">Bu kitob/restoran uchun hali menyu qo'shilmagan.</p>`;

    document.getElementById('detailModalBody').innerHTML = `
        <div class="flex items-center space-x-3 mb-4">
            <span class="text-4xl bg-amber-50 p-3 rounded-2xl border border-amber-100">${item.image_emoji}</span>
            <div>
                <span class="text-xs font-extrabold uppercase px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">${item.region} • ${item.match_score}% mos</span>
                <h3 class="text-xl font-extrabold text-slate-900 mt-1">${item.book_title}</h3>
                <p class="text-xs text-slate-500">Muallif: ${item.author} | ${item.mood_emoji} ${item.mood_name} | ⭐ ${item.rating}</p>
            </div>
        </div>
        <div class="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-1.5 text-sm mb-4">
            <p><b>Restoran:</b> ${item.restaurant}</p>
            <p><b>Oshxona turi:</b> ${item.cuisine}</p>
            <p><b>Yo'nalish:</b> ${CATEGORY_LABELS[item.category] || item.category}</p>
            <p><b>Byudjet:</b> ${BUDGET_LABELS[item.budget] || item.budget}</p>
        </div>
        <p class="text-sm text-slate-700 leading-relaxed mb-4">${item.description}</p>

        <div class="mb-5">
            <h4 class="text-sm font-extrabold text-slate-900 mb-2"><i class="fas fa-concierge-bell text-amber-600 mr-1.5"></i>Kitobga biriktirilgan menyular</h4>
            <div class="space-y-2 max-h-56 overflow-y-auto pr-1">${menusHtml}</div>
        </div>

        <div class="flex justify-end space-x-2">
            <button onclick="closeDetailModal()" class="px-4 py-2 rounded-xl text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200">Yopish</button>
            <button onclick="toggleBookItem(${item.id}); closeDetailModal();" class="px-5 py-2 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700">
                ${isAdded ? "Kitobdan olib tashlash" : "Shaxsiy kitobga qo'shish"}
            </button>
        </div>
    `;
    document.getElementById('detailModal').classList.remove('hidden');
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.add('hidden');
}

// --- KITOB KONSTRUKTORI (MENYULAR BILAN BIRGA) ---
function toggleBookItem(id) {
    const idx = myBook.findIndex(b => b.id === id);
    if (idx > -1) {
        myBook.splice(idx, 1);
    } else {
        const item = allItems.find(i => i.id === id);
        if (item) {
            myBook.push({ ...item, userNote: "" });
        }
    }
    saveBook();
    renderCards(allItems);
    updateBadgeCount();
    if (document.getElementById('section-book').classList.contains('active')) {
        renderBookBuilder();
    }
}

function saveBook() {
    localStorage.setItem('gastroMyBook', JSON.stringify(myBook));
}

function updateBadgeCount() {
    document.getElementById('bookCount').innerText = myBook.length;
}

function renderBookBuilder() {
    const container = document.getElementById('selectedChapters');
    const titleVal = document.getElementById('customBookTitle').value;
    const authorVal = document.getElementById('customBookAuthor').value;

    document.getElementById('previewTitle').innerText = titleVal || "Mening Gastronomik Kitobim";
    document.getElementById('previewAuthor').innerText = authorVal ? `Tuzuvchi: ${authorVal}` : "GastroBook AI foydalanuvchisi";

    if (myBook.length === 0) {
        container.innerHTML = `
            <div class="text-center py-12 text-slate-400">
                <i class="fas fa-book-open text-4xl mb-3 text-amber-300"></i>
                <p class="font-bold text-slate-600">Hozircha kitobingizda boblar yo'q</p>
                <p class="text-xs mt-1">"1. Emotsiya & Tavsiya" bo'limidan kitob qo'shing — uning menyulari ham avtomatik kitobga tushadi.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = myBook.map((item, idx) => {
        const menusList = (item.menus || []).length > 0
            ? `<ul class="mt-2 space-y-1 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <li class="font-extrabold text-amber-800 uppercase mb-1">Restoran menyusi:</li>
                ${item.menus.map(m => `<li>• <b>${m.dish_name}</b> (${m.course_type}) — <i>${m.price_info}</i>${m.notes ? `: ${m.notes}` : ''}</li>`).join('')}
               </ul>`
            : '';

        return `
            <div class="bg-white p-5 rounded-2xl border border-amber-200 shadow-sm">
                <div class="flex justify-between items-center no-print mb-2">
                    <span class="bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-md">${idx + 1}-BOB</span>
                    <div class="space-x-1">
                        <button onclick="moveChapter(${idx}, -1)" class="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded"><i class="fas fa-arrow-up"></i></button>
                        <button onclick="moveChapter(${idx}, 1)" class="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded"><i class="fas fa-arrow-down"></i></button>
                        <button onclick="removeChapter(${idx})" class="px-2 py-1 text-xs bg-red-50 text-red-600 hover:bg-red-100 rounded"><i class="fas fa-trash"></i></button>
                    </div>
                </div>
                <h4 class="text-lg font-bold text-slate-900">${item.image_emoji} ${idx + 1}-bob. ${item.book_title}</h4>
                <p class="text-xs text-slate-500 mb-2">Muallif: ${item.author} | Hudud: ${item.region} | ${item.mood_emoji} ${item.mood_name}</p>
                <div class="bg-amber-50/70 p-3 rounded-xl text-sm mb-2">
                    <p><b>Restoran:</b> ${item.restaurant} (${item.cuisine})</p>
                </div>
                <p class="text-sm text-slate-700">${item.description}</p>
                ${menusList}
                <div class="mt-3 pt-3 border-t border-slate-100">
                    <label class="text-xs font-bold text-slate-500 no-print block mb-1">Shaxsiy eslatma:</label>
                    <input type="text" value="${item.userNote || ''}" onchange="updateNote(${idx}, this.value)" placeholder="Masalan: Shu menyudagi taomni tatib ko'rish..." class="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 no-print">
                    ${item.userNote ? `<p class="hidden print:block text-sm italic text-amber-800 mt-1">📝 Eslatma: ${item.userNote}</p>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function moveChapter(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= myBook.length) return;
    [myBook[index], myBook[target]] = [myBook[target], myBook[index]];
    saveBook();
    renderBookBuilder();
}

function removeChapter(index) {
    myBook.splice(index, 1);
    saveBook();
    updateBadgeCount();
    renderBookBuilder();
    renderCards(allItems);
}

function updateNote(index, text) {
    myBook[index].userNote = text;
    saveBook();
}

function downloadTextBook() {
    if (myBook.length === 0) {
        alert("Avval kitobga kamida 1 ta bob qo'shing!");
        return;
    }
    const title = document.getElementById('customBookTitle').value || "Mening Gastronomik Kitobim";
    const author = document.getElementById('customBookAuthor').value || "GastroBook AI foydalanuvchisi";
    let content = `=== ${title.toUpperCase()} ===\nTuzuvchi: ${author}\n\n`;

    myBook.forEach((item, i) => {
        content += `${i + 1}-BOB: ${item.book_title}\n`;
        content += `Hudud: ${item.region} | Restoran: ${item.restaurant}\n`;
        content += `Tavsif: ${item.description}\n`;
        if (item.menus && item.menus.length > 0) {
            content += `Menyular:\n`;
            item.menus.forEach(m => {
                content += `  - ${m.dish_name} [${m.course_type}] (${m.price_info}) ${m.notes || ''}\n`;
            });
        }
        if (item.userNote) content += `Eslatma: ${item.userNote}\n`;
        content += `--------------------------------------------------\n\n`;
    });

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Mening_Gastro_Kitobim.txt";
    link.click();
}

// --- MUHARRIR / ADMIN: EMOTSIYALAR, KITOBLAR VA MENYULAR CRUD ---
function showEditorAlert(text, isError = false) {
    const box = document.getElementById('editorMessage');
    if (!box) return;
    box.className = isError
        ? 'mb-6 p-3.5 rounded-2xl text-xs font-bold bg-red-100 text-red-800 border border-red-200'
        : 'mb-6 p-3.5 rounded-2xl text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200';
    box.innerText = text;
    box.classList.remove('hidden');
}

function populateEditorSelects() {
    const newResMood = document.getElementById('newMoodSlug');
    if (newResMood) {
        newResMood.innerHTML = allMoods.map(m => `<option value="${m.slug}">${m.emoji} ${m.name}</option>`).join('');
    }

    const menuResSelect = document.getElementById('menuResourceSelect');
    if (menuResSelect) {
        const currentVal = menuResSelect.value;
        menuResSelect.innerHTML = allItems.map(r => `<option value="${r.id}">${r.book_title} — ${r.restaurant}</option>`).join('');
        if (currentVal && allItems.some(r => String(r.id) === String(currentVal))) {
            menuResSelect.value = currentVal;
        }
    }
}

// Emotsiya qo'shish va tahrirlash
async function saveMoodForm(event) {
    event.preventDefault();
    if (currentRole !== 'editor') setRole('editor');

    const editId = document.getElementById('editMoodId').value;
    const payload = {
        role: 'editor',
        name: document.getElementById('moodNameInput').value,
        emoji: document.getElementById('moodEmojiInput').value,
        tagline: document.getElementById('moodTaglineInput').value,
        slug: document.getElementById('moodSlugInput').value
    };

    const url = editId ? `/api/moods/${editId}` : '/api/moods';
    const method = editId ? 'PUT' : 'POST';

    const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return showEditorAlert(data.error || "Xatolik", true);

    showEditorAlert(data.message);
    cancelMoodEdit();
    await fetchMoods();
    await fetchRecommendations();
}

function startEditMood(id) {
    const m = allMoods.find(x => x.id === id);
    if (!m) return;
    document.getElementById('editMoodId').value = m.id;
    document.getElementById('moodNameInput').value = m.name;
    document.getElementById('moodEmojiInput').value = m.emoji;
    document.getElementById('moodTaglineInput').value = m.tagline;
    document.getElementById('moodSlugInput').value = m.slug;
    document.getElementById('moodSubmitBtn').innerText = "Emotsiyani saqlash";
}

function cancelMoodEdit() {
    document.getElementById('editMoodId').value = '';
    document.getElementById('moodForm').reset();
    document.getElementById('moodEmojiInput').value = '😊';
    document.getElementById('moodSubmitBtn').innerText = "Emotsiya qo'shish";
}

async function deleteMoodById(id) {
    if (currentRole !== 'editor') return alert("Avval Muharrir rolini tanlang.");
    const res = await fetch(`/api/moods/${id}?role=editor`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return showEditorAlert(data.error || "O'chirishda xato", true);

    showEditorAlert(data.message);
    await fetchMoods();
    await fetchRecommendations();
}

function renderEditorMoods() {
    const container = document.getElementById('editorMoodsList');
    if (!container) return;
    container.innerHTML = allMoods.map(m => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 gap-2">
            <div class="text-xs">
                <span class="font-extrabold text-slate-900">${m.emoji} ${m.name}</span>
                <span class="text-slate-400">(${m.slug})</span>
                <p class="text-slate-500">${m.tagline}</p>
            </div>
            <div class="flex space-x-1 shrink-0">
                <button onclick="startEditMood(${m.id})" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200">Tahrir</button>
                <button onclick="deleteMoodById(${m.id})" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-100 text-red-700 hover:bg-red-200">O'chir</button>
            </div>
        </div>
    `).join('');
}

// Kitob va restoran qo'shish
async function submitNewResource(event) {
    event.preventDefault();
    if (currentRole !== 'editor') setRole('editor');

    const payload = {
        role: 'editor',
        book_title: document.getElementById('newBookTitle').value,
        author: document.getElementById('newAuthor').value,
        region: document.getElementById('newRegion').value,
        category: document.getElementById('newCategory').value,
        mood_slug: document.getElementById('newMoodSlug').value,
        budget: document.getElementById('newBudget').value,
        rating: document.getElementById('newRating').value,
        image_emoji: document.getElementById('newEmoji').value,
        restaurant: document.getElementById('newRestaurant').value,
        cuisine: document.getElementById('newCuisine').value,
        signature_dish: document.getElementById('newDish').value,
        description: document.getElementById('newDescription').value
    };

    const res = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return showEditorAlert(data.error || "Xatolik", true);

    showEditorAlert(data.message);
    event.target.reset();
    document.getElementById('newRating').value = '4.8';
    document.getElementById('newEmoji').value = '🍽️';
    await fetchRecommendations();
}

async function deleteResourceById(id) {
    if (currentRole !== 'editor') return alert("Avval Muharrir rolini tanlang.");
    const res = await fetch(`/api/resources/${id}?role=editor`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return showEditorAlert(data.error || "O'chirishda xato", true);

    myBook = myBook.filter(b => b.id !== id);
    saveBook();
    showEditorAlert(data.message);
    await fetchRecommendations();
}

function renderEditorResources() {
    const listContainer = document.getElementById('editorResourcesList');
    if (!listContainer) return;

    listContainer.innerHTML = allItems.map(item => `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-slate-200 bg-slate-50">
            <div>
                <p class="text-sm font-bold text-slate-900">${item.image_emoji} ${item.book_title}</p>
                <p class="text-xs text-slate-600">${item.restaurant} • ${item.mood_emoji} ${item.mood_name} • Menyular: ${(item.menus || []).length} ta</p>
            </div>
            <button onclick="deleteResourceById(${item.id})" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-red-600 text-white hover:bg-red-700 shrink-0">
                <i class="fas fa-trash mr-1"></i> O'chirish
            </button>
        </div>
    `).join('');
}

// Menyu CRUD
async function saveMenuForm(event) {
    event.preventDefault();
    if (currentRole !== 'editor') setRole('editor');

    const editMenuId = document.getElementById('editMenuId').value;
    const payload = {
        role: 'editor',
        resource_id: document.getElementById('menuResourceSelect').value,
        dish_name: document.getElementById('menuDishInput').value,
        course_type: document.getElementById('menuCourseInput').value,
        price_info: document.getElementById('menuPriceInput').value,
        notes: document.getElementById('menuNotesInput').value
    };

    const url = editMenuId ? `/api/menus/${editMenuId}` : '/api/menus';
    const method = editMenuId ? 'PUT' : 'POST';

    const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return showEditorAlert(data.error || "Xatolik", true);

    showEditorAlert(data.message);
    cancelMenuEdit();
    await fetchRecommendations();
}

function startEditMenu(resourceId, menuId) {
    const resItem = allItems.find(r => r.id === resourceId);
    if (!resItem) return;
    const m = (resItem.menus || []).find(x => x.id === menuId);
    if (!m) return;

    document.getElementById('editMenuId').value = m.id;
    document.getElementById('menuResourceSelect').value = resItem.id;
    document.getElementById('menuDishInput').value = m.dish_name;
    document.getElementById('menuCourseInput').value = m.course_type;
    document.getElementById('menuPriceInput').value = m.price_info;
    document.getElementById('menuNotesInput').value = m.notes || '';
    document.getElementById('menuSubmitBtn').innerText = "Menyuni saqlash";
}

function cancelMenuEdit() {
    document.getElementById('editMenuId').value = '';
    document.getElementById('menuDishInput').value = '';
    document.getElementById('menuPriceInput').value = '';
    document.getElementById('menuNotesInput').value = '';
    document.getElementById('menuSubmitBtn').innerText = "Menyu qo'shish";
}

async function deleteMenuById(menuId) {
    if (currentRole !== 'editor') return alert("Avval Muharrir rolini tanlang.");
    const res = await fetch(`/api/menus/${menuId}?role=editor`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) return showEditorAlert(data.error || "O'chirishda xato", true);

    showEditorAlert(data.message);
    await fetchRecommendations();
}

function renderEditorMenus() {
    const container = document.getElementById('editorMenusList');
    if (!container) return;

    const selectedResId = Number(document.getElementById('menuResourceSelect')?.value || (allItems[0]?.id ?? 0));
    const targetRes = allItems.find(r => r.id === selectedResId) || allItems[0];

    if (!targetRes) {
        container.innerHTML = `<p class="text-xs text-slate-400">Kitoblar mavjud emas.</p>`;
        return;
    }

    const menus = targetRes.menus || [];
    if (menus.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-400 italic">"${targetRes.book_title}" uchun hali menyu qo'shilmagan.</p>`;
        return;
    }

    container.innerHTML = menus.map(m => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-amber-50/50 border border-amber-200/80 gap-2">
            <div class="text-xs">
                <p class="font-extrabold text-slate-900">${m.dish_name} <span class="text-amber-700 font-semibold">(${m.course_type})</span></p>
                <p class="text-slate-600">Narx/holat: <b>${m.price_info}</b> ${m.notes ? `• ${m.notes}` : ''}</p>
            </div>
            <div class="flex space-x-1 shrink-0">
                <button onclick="startEditMenu(${targetRes.id}, ${m.id})" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200">Tahrir</button>
                <button onclick="deleteMenuById(${m.id})" class="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-100 text-red-700 hover:bg-red-200">O'chir</button>
            </div>
        </div>
    `).join('');
}

async function loadStats() {
    const res = await fetch('/api/stats');
    if (!res.ok) return;
    const st = await res.json();
    document.getElementById('statTotal').innerText = st.total;
    document.getElementById('statMenus').innerText = st.menus;
    document.getElementById('statMoods').innerText = st.moods;
    document.getElementById('statRating').innerText = st.avg_rating;
}

document.addEventListener('DOMContentLoaded', async () => {
    setRole(currentRole);
    await fetchMoods();
    await fetchRecommendations();
    await loadStats();
});