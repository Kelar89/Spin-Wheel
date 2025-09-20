document.addEventListener('DOMContentLoaded', () => {
    const wheelList = document.getElementById('wheel-list');
    const emptyMessage = document.getElementById('empty-list-message');

    const getWheels = () => JSON.parse(localStorage.getItem('spinWheels')) || [];
    const saveWheels = (wheels) => localStorage.setItem('spinWheels', JSON.stringify(wheels));

    // FUNGSI BARU: Untuk menggambar roda mini di daftar
    const drawMiniWheel = (canvas, participants) => {
        const ctx = canvas.getContext('2d');
        const numSegments = participants.length;
        const radius = canvas.width / 2;
        const colors = ['#FFC107', '#FF9800', '#F44336', '#E91E63'];
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (numSegments === 0) return;

        const arcSize = (2 * Math.PI) / numSegments;
        for (let i = 0; i < numSegments; i++) {
            ctx.beginPath();
            ctx.fillStyle = colors[i % colors.length];
            ctx.moveTo(radius, radius);
            ctx.arc(radius, radius, radius, i * arcSize, (i + 1) * arcSize);
            ctx.lineTo(radius, radius);
            ctx.fill();
        }
    };

    const renderWheels = () => {
        const wheels = getWheels();
        wheelList.innerHTML = '';

        if (wheels.length === 0) {
            emptyMessage.style.display = 'block';
        } else {
            emptyMessage.style.display = 'none';
            wheels.forEach(wheel => {
                const wheelItem = document.createElement('div');
                wheelItem.className = 'list-item';
                wheelItem.setAttribute('data-id', wheel.id); // Untuk klik navigasi
                wheelItem.innerHTML = `
                    <div class="mini-wheel-container">
                        <canvas id="mini-wheel-${wheel.id}" width="120" height="120"></canvas>
                    </div>
                    <div class="list-item-info">
                        <a>${wheel.title}</a>
                        <p>${wheel.participants.length} peserta</p>
                    </div>
                    <div class="list-item-actions">
                        <button class="edit-btn" data-id="${wheel.id}" title="Edit">⚙️</button> <button class="delete-btn" data-id="${wheel.id}" title="Hapus">&#128465;</button>
                    </div>
                `;
                wheelList.appendChild(wheelItem);

                // Gambar roda mininya
                const miniCanvas = document.getElementById(`mini-wheel-${wheel.id}`);
                if (miniCanvas) {
                    drawMiniWheel(miniCanvas, wheel.participants);
                }
            });
        }
    };

    wheelList.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (button) { // Jika yang diklik adalah tombol edit/hapus
            e.stopPropagation(); // Hentikan event agar tidak pindah halaman
            const id = button.dataset.id;
            if (button.classList.contains('edit-btn')) {
                window.location.href = `editor.html?edit=${id}`;
            } else if (button.classList.contains('delete-btn')) {
                if (confirm('Apakah Anda yakin ingin menghapus undian ini?')) {
                    let wheels = getWheels();
                    wheels = wheels.filter(wheel => wheel.id != id);
                    saveWheels(wheels);
                    renderWheels();
                }
            }
            return;
        }

        const listItem = e.target.closest('.list-item');
        if (listItem) { // Jika yang diklik adalah area item list
            const id = listItem.dataset.id;
            window.location.href = `wheel.html?id=${id}`;
        }
    });

    renderWheels();
});

// Loading screen
window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    const appContainer = document.getElementById('app-container');
    
    setTimeout(() => {
        if (loader) loader.style.display = 'none';
        if (appContainer) appContainer.classList.remove('hidden');
    }, 500);
});