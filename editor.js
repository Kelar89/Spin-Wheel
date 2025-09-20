document.addEventListener('DOMContentLoaded', () => {
    const editorTitle = document.getElementById('editor-title');
    const wheelTitleInput = document.getElementById('wheel-title-input');
    const nameInput = document.getElementById('name-input');
    const addNameBtn = document.getElementById('add-name-btn');
    const participantsListEl = document.getElementById('participants-list');
    const saveWheelBtn = document.getElementById('save-wheel-btn');

    let participants = [];
    let editingWheelId = null;

    // Helper aman untuk localStorage
    const getWheels = () => {
        try {
            return JSON.parse(localStorage.getItem('spinWheels')) || [];
        } catch (e) {
            console.error('Gagal membaca localStorage', e);
            return [];
        }
    };
    const saveWheels = (wheels) => {
        try {
            localStorage.setItem('spinWheels', JSON.stringify(wheels));
        } catch (e) {
            console.error('Gagal menyimpan ke localStorage', e);
            alert('Gagal menyimpan data. Pastikan browser mendukung localStorage.');
        }
    };

    // Render daftar peserta ke dalam list
    const renderParticipants = () => {
        participantsListEl.innerHTML = '';
        participants.forEach((name, index) => {
            const tag = document.createElement('div');
            tag.className = 'participant-tag';
            // Logika disederhanakan: semua nama sekarang bisa dihapus
            tag.innerHTML = `<span>${name}</span><span class="remove-tag" data-index="${index}">&times;</span>`;
            participantsListEl.appendChild(tag);
        });
    };

    // Cek apakah halaman ini dalam mode edit
    const params = new URLSearchParams(window.location.search);
    editingWheelId = params.get('edit');

    if (editingWheelId) {
        editorTitle.textContent = 'Edit Undian';
        const wheels = getWheels();
        const wheelToEdit = wheels.find((w) => w.id == editingWheelId);
        if (wheelToEdit && Array.isArray(wheelToEdit.participants)) {
            wheelTitleInput.value = wheelToEdit.title;
            participants = [...wheelToEdit.participants];
        }
    }

    // Event listener untuk tombol 'Tambah'
    addNameBtn.addEventListener('click', () => {
        const name = (nameInput.value || '').trim();
        if (!name) {
            nameInput.focus();
            return;
        }

        const lower = name.toLowerCase();

        // Cek duplikat
        if (participants.some((p) => p.toLowerCase() === lower)) {
            alert('Nama sudah ada di dalam daftar.');
            nameInput.value = '';
            nameInput.focus();
            return;
        }

        participants.push(name);
        nameInput.value = '';
        renderParticipants();
        nameInput.focus();
    });

    // Tambah peserta saat menekan 'Enter'
    nameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addNameBtn.click();
        }
    });

    // Event listener untuk menghapus peserta
    participantsListEl.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-tag')) {
            const index = parseInt(e.target.dataset.index, 10);
            if (isNaN(index)) return;

            // Logika disederhanakan: hapus nama berdasarkan index tanpa pengecualian
            participants.splice(index, 1);
            renderParticipants();
        }
    });

    // Event listener untuk tombol 'Simpan'
    saveWheelBtn.addEventListener('click', () => {
        const title = (wheelTitleInput.value || '').trim();
        if (!title) {
            alert('Judul undian tidak boleh kosong.');
            wheelTitleInput.focus();
            return;
        }
        
        // Hapus duplikat sebelum menyimpan
        const seen = new Set();
        const uniqueParticipants = participants.filter((p) => {
            const key = p.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        participants = uniqueParticipants;


        if (participants.length < 2) {
            alert('Minimal harus ada 2 peserta untuk memulai undian.');
            return;
        }

        let wheels = getWheels();
        if (editingWheelId) {
            // Mode Edit: Cari dan perbarui undian yang ada
            const wheelIndex = wheels.findIndex((w) => w.id == editingWheelId);
            if (wheelIndex > -1) {
                wheels[wheelIndex].title = title;
                wheels[wheelIndex].participants = participants;
            }
        } else {
            // Mode Baru: Buat undian baru
            const newWheel = {
                id: Date.now(),
                title: title,
                participants: participants,
            };
            wheels.push(newWheel);
        }

        saveWheels(wheels);
        window.location.href = 'index.html'; // Kembali ke halaman utama
    });

    // Render daftar peserta saat halaman pertama kali dimuat
    renderParticipants();
});