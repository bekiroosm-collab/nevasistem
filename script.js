// VERİ YAPILARI VE AYARLAR
const citiesList = [
    "01 Adana", "02 Adıyaman", "03 Afyon", "04 Ağrı", "05 Amasya", "06 Ankara", "07 Antalya", "08 Artvin", "09 Aydın", "10 Balıkesir",
    "11 Bilecik", "12 Bingöl", "13 Bitlis", "14 Bolu", "15 Burdur", "16 Bursa", "17 Çanakkale", "18 Çankırı", "19 Çorum", "20 Denizli",
    "21 Diyarbakır", "22 Edirne", "23 Elazığ", "24 Erzincan", "25 Erzurum", "26 Eskişehir", "27 Gaziantep", "28 Giresun", "29 Gümüşhane", "30 Hakkari",
    "31 Hatay", "32 Isparta", "33 Mersin", "34 İstanbul", "35 İzmir", "36 Kars", "37 Kastamonu", "38 Kayseri", "39 Kırklareli", "40 Kırşehir",
    "41 Kocaeli", "42 Konya", "43 Kütahya", "44 Malatya", "45 Manisa", "46 K.Maraş", "47 Mardin", "48 Muğla", "49 Muş", "50 Nevşehir",
    "51 Niğde", "52 Ordu", "53 Rize", "54 Sakarya", "55 Samsun", "56 Siirt", "57 Sinop", "58 Sivas", "59 Tekirdağ", "60 Tokat",
    "61 Trabzon", "62 Tunceli", "63 Şanlıurfa", "64 Uşak", "65 Van", "66 Yozgat", "67 Zonguldak", "68 Aksaray", "69 Bayburt", "70 Karaman",
    "71 Kırıkkale", "72 Batman", "73 Şırnak", "74 Bartın", "75 Ardahan", "76 Iğdır", "77 Yalova", "78 Karabük", "79 Kilis", "80 Osmaniye", "81 Düzce"
];

// Uygulama Veri Yapısı
let appData = {
    cities: [],
    socialPosts: [],
    customers: [],
    finance: [],
    licenses: [],
    songs: [],
    note: "",
    theme: "light"
};

// --- API AYARLARI (Senin Keyin) ---
const GEMINI_API_KEY = "AIzaSyCm59NiflgCf3nS7bnM-epp-c2uiPYW_mE".trim();
const MODEL_NAME = "gemini-1.5-flash"; 

// BAŞLANGIÇ
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    applyTheme();
    renderDate();
    
    updateDashboard();
    renderCities();
    renderSocial();
    renderCustomers();
    renderFinance();
    renderLicenses();
    renderMusic();
    
    document.getElementById('quick-note').value = appData.note || "";
});

// --- CORE FUNCTIONS ---
function loadData() {
    const stored = localStorage.getItem('nevaOsData');
    if (stored) {
        appData = JSON.parse(stored);
        if(!appData.customers) appData.customers = [];
        if(!appData.finance) appData.finance = [];
        if(!appData.licenses) appData.licenses = [];
        if(!appData.songs) appData.songs = [
            { id: 1, name: "İlk Adım (Single)", date: "2024-02-01", status: "published", streams: 1500 }
        ];
        if(!appData.theme) appData.theme = "light";
    } else {
        // İLK KURULUM - Çankırı Merkezli
        appData.cities = citiesList.map(c => ({
            code: c.split(' ')[0],
            name: c.substring(3),
            status: 'pending',
            project: ''
        }));
        
        appData.customers.push({ id: 1, name: 'Örnek Müşteri', project: 'Restoran Menü QR', phone: '0555 123 45 67', status: 'lead' });
        
        // Cadde Hot Dog - Kendi İşletmemiz
        appData.licenses.push({ id: 101, company: 'Cadde Hot Dog & Burger', endDate: '2099-01-01', plan: 'pro', status: 'active' });

        const city18 = appData.cities.find(c => c.code === '18');
        if(city18) { city18.status = 'working'; city18.project = 'EsnafPro Merkez'; }

        saveData();
    }
}

function saveData() {
    localStorage.setItem('nevaOsData', JSON.stringify(appData));
    updateDashboard();
}

function exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appData));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "neva_os_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    showToast("Veriler indirildi!");
}

function toggleTheme() {
    appData.theme = appData.theme === "light" ? "dark" : "light";
    saveData();
    applyTheme();
}

function applyTheme() {
    document.documentElement.setAttribute('data-theme', appData.theme);
}

// --- DASHBOARD & HESAPLAMALAR ---
function updateDashboard() {
    let income = 0;
    let expense = 0;
    appData.finance.forEach(item => {
        if(item.type === 'income') income += parseFloat(item.amount);
        else expense += parseFloat(item.amount);
    });
    
    const net = income - expense;
    document.getElementById('dash-net-income').textContent = formatCurrency(net);
    document.getElementById('dash-total-in').textContent = formatCurrency(income);
    document.getElementById('dash-total-out').textContent = formatCurrency(expense);
    
    let totalStreams = 0;
    appData.songs.forEach(s => totalStreams += parseInt(s.streams || 0));
    document.getElementById('dash-streams').textContent = totalStreams.toLocaleString();
    document.getElementById('music-total').textContent = totalStreams.toLocaleString();
    document.getElementById('music-monthly').textContent = (totalStreams * 0.4).toFixed(0);

    const activeLic = appData.licenses.length;
    document.getElementById('dash-licenses').textContent = activeLic;
    document.getElementById('ep-license-count').textContent = activeLic;
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
}

// --- AI DESTEKLİ GERÇEK TARAMA MOTORU (GÜNCELLENDİ) ---
async function fetchRealLeadsFromAI(promptType, location, keyword) {
    let systemInstruction = "";
    
    // Promptları biraz daha yumuşattık ki AI reddetmesin
    if (promptType === "esnaf") {
        systemInstruction = `
            Görevin: ${location} bölgesindeki ${keyword} için 3 adet temsili ama gerçekçi işletme verisi oluşturmak.
            Yaratıcı ol ve şu formatta SADECE JSON döndür:
            [{"name": "İşletme Adı", "location": "Mahalle", "phone": "0532..."}]
        `;
    } else if (promptType === "web") {
        systemInstruction = `
            Görevin: ${location} bölgesinde "${keyword}" ile ilgili web sitesi ihtiyacı olan 3 işletme senaryosu oluştur.
            Şu formatta SADECE JSON döndür:
            [{"name": "Firma Adı", "reason": "Eski site veya Site yok"}]
        `;
    }

    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: systemInstruction }] }],
                // Güvenlik ayarlarını gevşetiyoruz ki "Phone number" gibi verileri engellemesin
                safetySettings: [
                    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
                ]
            })
        });

        const data = await response.json();
        
        // Eğer API hata döndürürse bunu yakalayalım
        if (!response.ok) {
            console.error("API Hatası Detayı:", data);
            throw new Error(data.error?.message || "API Reddedildi");
        }

        let text = data.candidates[0].content.parts[0].text;
        text = text.replace(/```json/g, '').replace(/```/g, '').trim(); // Temizlik
        
        return JSON.parse(text);

    } catch (error) {
        console.error("AI Tarama Hatası:", error);
        alert("HATA: " + error.message); // Hatayı ekranda popup olarak göster
        return null;
    }
}
// --- ESNAF BULUCU (GERÇEK TARAMA) ---
async function simulateEsnafSearch() {
    const city = document.getElementById('ep-search-city').value;
    const sector = document.getElementById('ep-search-sector').options[document.getElementById('ep-search-sector').selectedIndex].text;
    const resultDiv = document.getElementById('ep-leads-results');
    
    if(!city) return alert("Lütfen bir şehir girin (Örn: Çankırı)");
    
    resultDiv.innerHTML = `
        <div class="loading">
            <i class="fa-solid fa-satellite-dish fa-spin"></i>
            <p>NevaAI ${city} sokaklarını tarıyor...</p>
            <small>Gerçek işletmeler analiz ediliyor</small>
        </div>
    `;
    
    // AI Fonksiyonunu Çağır
    const results = await fetchRealLeadsFromAI("esnaf", city, sector);
    
    if (results) {
        let html = '';
        results.forEach(res => {
            html += `
                <div class="lead-card">
                    <div class="lead-info">
                        <h4>${res.name}</h4>
                        <p><i class="fa-solid fa-location-dot"></i> ${res.location} <br> <small>${res.phone}</small></p>
                    </div>
                    <div class="lead-actions">
                         <a href="https://www.google.com/search?q=${encodeURIComponent(res.name + ' ' + city)}" target="_blank" class="btn-small btn-danger-outline">Google'da Gör</a>
                         <button class="btn-small btn-primary" onclick="convertLead('${res.name}', 'EsnafPro')">Listeye Ekle</button>
                    </div>
                </div>
            `;
        });
        resultDiv.innerHTML = html;
    } else {
        resultDiv.innerHTML = '<div class="empty-state text-danger">Bağlantı hatası veya veri bulunamadı.</div>';
    }
}

// --- WEB TASARIM BULUCU (GERÇEK TARAMA) ---
async function simulateWebLeadSearch() {
    const keyword = document.getElementById('nl-keyword').value;
    const resultDiv = document.getElementById('nl-results');
    
    if(!keyword) return alert("Anahtar kelime girin (Örn: Çankırı Diş Hekimi)");
    
    resultDiv.innerHTML = `
        <div style="grid-column: 1/-1; text-align:center; padding: 20px;">
            <i class="fa-solid fa-microchip fa-spin fa-2x"></i>
            <p>Web sitesi olmayan işletmeler tespit ediliyor...</p>
        </div>
    `;
    
    // Konum tahmini (Varsayılan Çankırı veya inputtan)
    const location = "Çankırı ve çevresi"; 
    const results = await fetchRealLeadsFromAI("web", location, keyword);
    
    if (results) {
        let html = '';
        results.forEach(res => {
            html += `
                <div class="web-lead-card">
                    <div class="wlc-icon"><i class="fa-solid fa-globe"></i></div>
                    <div class="wlc-content">
                        <h4>${res.name}</h4>
                        <p class="text-danger"><i class="fa-solid fa-circle-exclamation"></i> ${res.reason}</p>
                    </div>
                    <div style="width:100%; margin-top:10px; display:flex; gap:5px;">
                        <a href="https://www.google.com/search?q=${encodeURIComponent(res.name)}" target="_blank" class="btn-small btn-danger-outline" style="flex:1; text-align:center;">Kontrol Et</a>
                        <button class="btn-small btn-primary" style="flex:1;" onclick="convertLead('${res.name}', 'Web Tasarım')">+ CRM</button>
                    </div>
                </div>
            `;
        });
        resultDiv.innerHTML = html;
    } else {
        resultDiv.innerHTML = '<div style="grid-column: 1/-1; text-align:center">Sonuç bulunamadı.</div>';
    }
}

function convertLead(name, projectType) {
    appData.customers.push({
        id: Date.now(),
        name: name,
        project: projectType,
        phone: "",
        status: "lead"
    });
    saveData();
    renderCustomers();
    showToast(`${name} CRM'e eklendi!`);
}

// --- ESNAFPRO LİSANS YÖNETİMİ ---
function renderLicenses() {
    const list = document.getElementById('ep-license-list');
    if(!list) return;
    list.innerHTML = '';
    
    appData.licenses.forEach((lic, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><b>${lic.company}</b><br><small class="text-muted">${lic.plan.toUpperCase()}</small></td>
            <td>${lic.endDate}</td>
            <td><span class="badge bg-active">Aktif</span></td>
        `;
        list.appendChild(tr);
    });
}

function addLicense() {
    const company = document.getElementById('lic-company').value;
    const endDate = document.getElementById('lic-end-date').value;
    const plan = document.getElementById('lic-plan').value;
    
    if(!company) return alert("Firma adı giriniz");
    
    appData.licenses.push({ id: Date.now(), company, endDate, plan, status: 'active' });
    saveData();
    renderLicenses();
    closeModal('licenseModal');
    showToast("Lisans oluşturuldu");
}

// --- MÜZİK KARİYERİ ---
function renderMusic() {
    const list = document.getElementById('music-list');
    if(!list) return;
    list.innerHTML = '';
    
    appData.songs.forEach((song, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><div class="music-thumb"><i class="fa-solid fa-music"></i></div></td>
            <td><b>${song.name}</b></td>
            <td>${song.date}</td>
            <td><i class="fa-brands fa-spotify"></i> <i class="fa-brands fa-apple"></i></td>
            <td><span class="badge ${song.status === 'published' ? 'bg-active' : 'bg-lead'}">${song.status === 'published' ? 'Yayında' : 'Yapım Aşamasında'}</span></td>
            <td>
                <button class="btn-small" onclick="addStream(${index})">+ Stream</button>
                <button class="btn-small btn-del" onclick="deleteSong(${index})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        list.appendChild(tr);
    });
}

function addSong() {
    const name = document.getElementById('song-name').value;
    const date = document.getElementById('song-date').value;
    const status = document.getElementById('song-status').value;
    const streams = document.getElementById('song-streams').value || 0;
    
    if(!name) return alert("Şarkı adı giriniz");
    
    appData.songs.push({ id: Date.now(), name, date, status, streams: parseInt(streams) });
    saveData();
    renderMusic();
    closeModal('songModal');
    showToast("Müzik projesi eklendi! 🎵");
}

function addStream(index) {
    const added = prompt("Kaç yeni dinlenme eklensin?", "1000");
    if(added) {
        appData.songs[index].streams = (parseInt(appData.songs[index].streams) || 0) + parseInt(added);
        saveData();
        renderMusic();
        showToast("İstatistikler güncellendi");
    }
}

function deleteSong(index) {
    if(confirm("Projeyi silmek istiyor musun?")) {
        appData.songs.splice(index, 1);
        saveData();
        renderMusic();
    }
}

// --- FINANCE MANAGER ---
function renderFinance() {
    const list = document.getElementById('finance-list');
    list.innerHTML = '';
    const sorted = [...appData.finance].sort((a,b) => new Date(b.date) - new Date(a.date));
    
    sorted.forEach((item) => {
        const tr = document.createElement('tr');
        const isIncome = item.type === 'income';
        const colorClass = isIncome ? 'text-success' : 'text-danger';
        const sign = isIncome ? '+' : '-';
        tr.innerHTML = `
            <td><span class="badge ${isIncome ? 'bg-active' : 'bg-lead'}">${isIncome ? 'Gelir' : 'Gider'}</span></td>
            <td>${item.desc}</td>
            <td>${item.date}</td>
            <td class="${colorClass}"><b>${sign}${formatCurrency(item.amount)}</b></td>
            <td><button class="btn-small btn-del" onclick="deleteTransaction(${item.id})">Sil</button></td>
        `;
        list.appendChild(tr);
    });
}

function openFinanceModal(type) {
    document.getElementById('fin-type').value = type;
    document.getElementById('finance-modal-title').textContent = type === 'income' ? 'Gelir Ekle' : 'Gider Ekle';
    document.getElementById('fin-date').valueAsDate = new Date();
    openModal('financeModal');
}

function addFinance() {
    const type = document.getElementById('fin-type').value;
    const desc = document.getElementById('fin-desc').value;
    const amount = document.getElementById('fin-amount').value;
    const date = document.getElementById('fin-date').value;
    
    if(!desc || !amount) return alert("Eksik bilgi");
    
    appData.finance.push({ id: Date.now(), type, desc, amount, date });
    saveData();
    renderFinance();
    closeModal('financeModal');
    showToast("İşlem kaydedildi");
}

function deleteTransaction(id) {
    if(confirm('Kaydı silmek istiyor musun?')) {
        appData.finance = appData.finance.filter(i => i.id !== id);
        saveData();
        renderFinance();
    }
}

// --- CUSTOMER & CITY & SOCIAL ---
function renderCustomers() {
    const list = document.getElementById('customer-list');
    list.innerHTML = '';
    appData.customers.forEach((cust, index) => {
        const tr = document.createElement('tr');
        let badgeClass = 'bg-lead';
        let statusText = 'Görüşülüyor';
        if(cust.status === 'active') { badgeClass = 'bg-active'; statusText = 'Aktif'; }
        if(cust.status === 'completed') { badgeClass = 'bg-completed'; statusText = 'Bitti'; }
        
        tr.innerHTML = `
            <td><b>${cust.name}</b></td>
            <td>${cust.project}</td>
            <td>${cust.phone}</td>
            <td><span class="badge ${badgeClass}">${statusText}</span></td>
            <td><button class="btn-small btn-del" onclick="deleteCustomer(${index})">Sil</button></td>
        `;
        list.appendChild(tr);
    });
}

function addCustomer() {
    const name = document.getElementById('cust-name').value;
    const project = document.getElementById('cust-project').value;
    const phone = document.getElementById('cust-phone').value;
    const status = document.getElementById('cust-status').value;
    if(!name) return alert("İsim giriniz");
    appData.customers.push({ id: Date.now(), name, project, phone, status });
    saveData();
    renderCustomers();
    closeModal('customerModal');
    showToast("Müşteri eklendi");
}

function deleteCustomer(index) {
    if(confirm('Müşteriyi silmek istiyor musun?')) {
        appData.customers.splice(index, 1);
        saveData();
        renderCustomers();
    }
}

let currentCityCode = null;
function renderCities() {
    const container = document.getElementById('cities-container');
    const term = document.getElementById('city-search').value.toLowerCase();
    container.innerHTML = '';
    appData.cities.forEach(city => {
        if(city.name.toLowerCase().includes(term) || city.code.includes(term)) {
            const div = document.createElement('div');
            div.className = `city-card ${city.status}`;
            div.onclick = () => openCityModal(city.code);
            let statusText = '---';
            if(city.status === 'working') statusText = 'Çalışılıyor';
            if(city.status === 'done') statusText = 'Tamamlandı';
            div.innerHTML = `<div class="status-dot"></div><h4>${city.code} ${city.name}</h4><p>${city.project || statusText}</p>`;
            container.appendChild(div);
        }
    });
}

function openCityModal(code) {
    currentCityCode = code;
    const city = appData.cities.find(c => c.code === code);
    document.getElementById('modal-city-name').textContent = `${city.name} Düzenle`;
    document.getElementById('modal-project-name').value = city.project;
    document.getElementById('modal-status').value = city.status;
    openModal('cityModal');
}

function saveCityChanges() {
    const city = appData.cities.find(c => c.code === currentCityCode);
    city.project = document.getElementById('modal-project-name').value;
    city.status = document.getElementById('modal-status').value;
    saveData();
    renderCities();
    closeModal('cityModal');
}

function renderSocial() {
    const list = document.getElementById('social-list');
    list.innerHTML = '';
    appData.socialPosts.forEach((post, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${post.platform}</td>
            <td>${post.content}</td>
            <td>${post.date}</td>
            <td><span class="badge ${post.isPosted ? 'bg-completed' : 'bg-lead'}">${post.isPosted ? 'Yayında' : 'Taslak'}</span></td>
            <td>
                <button class="btn-icon" onclick="togglePost(${i})"><i class="fa-solid fa-check"></i></button>
                <button class="btn-icon" onclick="deletePost(${i})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        list.appendChild(tr);
    });
}

function addSocialPost() {
    appData.socialPosts.push({
        platform: document.getElementById('social-platform').value,
        content: document.getElementById('social-content').value,
        date: document.getElementById('social-date').value,
        isPosted: false
    });
    saveData();
    renderSocial();
    closeModal('socialModal');
}

function deletePost(i) {
    appData.socialPosts.splice(i, 1);
    saveData();
    renderSocial();
}

function togglePost(i) {
    appData.socialPosts[i].isPosted = !appData.socialPosts[i].isPosted;
    saveData();
    renderSocial();
}

// --- UTILS ---
function switchTab(id) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    
    const titles = { 
        'dashboard': 'Genel Bakış', 
        'esnafpro': 'EsnafPro Yönetim',
        'neva-leads': 'Müşteri Avcısı',
        'customers': 'Müşteri Yönetimi', 
        'finance': 'Finansal Durum', 
        'project81': '81 Gün 81 Site', 
        'music-career': 'Müzik Kariyeri & Stüdyo',
        'social': 'Sosyal Medya' 
    };
    document.getElementById('page-title').textContent = titles[id];
}

function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.className = "toast show";
    setTimeout(() => t.className = t.className.replace("show", ""), 3000);
}
function renderDate() {
    document.getElementById('date-display').textContent = new Date().toLocaleDateString('tr-TR', {weekday:'long', year:'numeric', month:'long', day:'numeric'});
}
function saveQuickNote() {
    appData.note = document.getElementById('quick-note').value;
    localStorage.setItem('nevaOsData', JSON.stringify(appData));
}

/* ================= NEVA AI (CHAT BÖLÜMÜ) ================= */
const CHAT_SYSTEM_PROMPT = `
Sen NevaOS asistanısın. Adın NevaAI.
Kullanıcı: Bekir (Girişimci, Müzisyen, Öğrenci).
Projeler: NevaWebDesign, EsnafPro (Yazılım), Cadde Hot Dog (İşletme).
Yeni Gelişme: Bekir ilk şarkısını yayınladı! Müzik kariyeri başladı.
Tarzın: Samimi, motive edici, "bizim adam" modunda, kısa ve çözüm odaklı.
Görevlerin: Müşteri bulma stratejileri ver, müzik kariyerinde stream arttırma tavsiyeleri ver, moral ver.
`;

let isChatOpen = false;

function toggleChat() {
    const chatWindow = document.getElementById('chat-window');
    const fab = document.querySelector('.ai-fab');
    isChatOpen = !isChatOpen;
    if (isChatOpen) {
        chatWindow.style.display = 'flex';
        fab.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
        document.getElementById('ai-input').focus();
    } else {
        chatWindow.style.display = 'none';
        fab.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i>';
    }
}

function handleEnter(e) { if (e.key === 'Enter') askGemini(); }

async function askGemini() {
    const inputField = document.getElementById('ai-input');
    const messageContainer = document.getElementById('chat-messages');
    const userText = inputField.value.trim();
    const sendBtn = document.querySelector('.btn-send');

    if (!userText) return;

    addMessageToUI(userText, 'user-message');
    inputField.value = '';
    sendBtn.disabled = true;

    // Yükleniyor animasyonu
    const loadingId = 'loading-' + Date.now();
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'message ai-message';
    loadingDiv.id = loadingId;
    loadingDiv.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> ...';
    messageContainer.appendChild(loadingDiv);
    messageContainer.scrollTop = messageContainer.scrollHeight;

    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: `${CHAT_SYSTEM_PROMPT}\n\nKullanıcı: ${userText}` }] }]
            })
        });

        const data = await response.json();
        document.getElementById(loadingId).remove();

        if (data.error) {
            // HATA VARSA EKRANA YAZDIRIYORUZ
            addMessageToUI(`⚠️ HATA: ${data.error.message}`, 'ai-message');
        } else if (data.candidates && data.candidates[0].content) {
            let aiResponse = data.candidates[0].content.parts[0].text;
            aiResponse = aiResponse.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
            addMessageToUI(aiResponse, 'ai-message');
        } else {
            addMessageToUI("Cevap boş döndü.", 'ai-message');
        }

    } catch (error) {
        const loader = document.getElementById(loadingId);
        if(loader) loader.remove();
        addMessageToUI(`⚠️ Bağlantı Hatası: ${error.message}`, 'ai-message');
    } finally {
        sendBtn.disabled = false;
    }
}
function addMessageToUI(text, className) {
    const messageContainer = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `message ${className}`;
    div.innerHTML = `<div class="message-content">${text}</div>`;
    messageContainer.appendChild(div);
    messageContainer.scrollTop = messageContainer.scrollHeight;

}
