document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('wheelCanvas');
    const spinBtn = document.getElementById('spin-btn');
    const wheelTitleEl = document.getElementById('wheel-title');
    const eventTitleEl = document.querySelector('.event-title');
    const winnerModal = document.getElementById('winner-modal');
    const winnerNameEl = document.getElementById('winner-name');
    const excludeBtn = document.getElementById('exclude-btn');
    const exitBtn = document.getElementById('exit-btn');
    const resetBtn = document.getElementById('reset-btn');
    const tickSound = document.getElementById('tick-sound');
    const winSound = document.getElementById('win-sound');

    if (!canvas || !canvas.getContext) {
        alert('Canvas tidak tersedia di browser ini.');
        return;
    }
    const ctx = canvas.getContext('2d');

    const params = new URLSearchParams(window.location.search);
    const wheelId = params.get('id');
    if (!wheelId) { window.location.href = 'index.html'; return; }

    const getWheels = () => JSON.parse(localStorage.getItem('spinWheels')) || [];
    const saveWheels = (wheels) => localStorage.setItem('spinWheels', JSON.stringify(wheels));

    let wheels = getWheels();
    let currentWheel = wheels.find(w => w.id == wheelId);
    if (!currentWheel) { window.location.href = 'index.html'; return; }

    let initialParticipants = Array.isArray(currentWheel.participants) ? [...currentWheel.participants] : [];
    let participants = [...initialParticipants];

    wheelTitleEl.textContent = currentWheel.title || 'Wheel';
    eventTitleEl.textContent = currentWheel.title || '';

    const mandatoryNames = ['mami lulun', 'putri'];
    let spinCount = 0;

    // Skema warna baru
    const segmentColors = ['#FFC107', '#FF9800', '#F44336', '#E91E63'];
    const SEPARATOR_COLOR = '#FFFFFF';
    const TEXT_COLOR = '#FFFFFF';
    
    const CANVAS_CENTER = canvas.width / 2;
    const CANVAS_RADIUS = canvas.width / 2 - 10; // Beri sedikit padding

    let rotation = 0;
    let isSpinning = false;
    let currentWinner = '';
    let animationFrameId = null;

    // FUNGSI BARU: Untuk menggambar teks melengkung
    const drawCurvedText = (text, radius, angle) => {
        ctx.save();
        ctx.translate(CANVAS_CENTER, CANVAS_CENTER);
        ctx.rotate(angle);
        
        const textRadius = radius * 0.75;
        ctx.fillStyle = TEXT_COLOR;
        ctx.font = `bold ${Math.max(12, CANVAS_RADIUS * 0.07)}px Poppins`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Batasi panjang teks agar tidak tumpang tindih
        let name = text || '';
        if (name.length > 10) name = name.substring(0, 9) + '...';

        // Gambar teks
        ctx.fillText(name, textRadius, 0);

        ctx.restore();
    };

    const drawWheel = () => {
        const numSegments = participants.length;
        ctx.clearRect(0,0,canvas.width, canvas.height);

        if (numSegments === 0) {
            ctx.beginPath();
            ctx.arc(CANVAS_CENTER, CANVAS_CENTER, CANVAS_RADIUS, 0, 2 * Math.PI);
            ctx.fillStyle = '#ccc'; ctx.fill();
            ctx.fillStyle = '#333'; ctx.font = 'bold 24px Poppins';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('Selesai!', CANVAS_CENTER, CANVAS_CENTER);
            spinBtn.disabled = true;
            return;
        }

        const arcSize = (2 * Math.PI) / numSegments;
        
        for (let i = 0; i < numSegments; i++) {
            const angle = i * arcSize;
            
            ctx.beginPath();
            ctx.fillStyle = segmentColors[i % segmentColors.length];
            ctx.moveTo(CANVAS_CENTER, CANVAS_CENTER);
            ctx.arc(CANVAS_CENTER, CANVAS_CENTER, CANVAS_RADIUS, angle, angle + arcSize, false);
            ctx.lineTo(CANVAS_CENTER, CANVAS_CENTER);
            ctx.fill();

            ctx.save();
            ctx.strokeStyle = SEPARATOR_COLOR;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(CANVAS_CENTER, CANVAS_CENTER);
            ctx.arc(CANVAS_CENTER, CANVAS_CENTER, CANVAS_RADIUS, angle, angle + arcSize, false);
            ctx.lineTo(CANVAS_CENTER, CANVAS_CENTER);
            ctx.stroke();
            ctx.restore();

            // Gunakan fungsi teks melengkung
            drawCurvedText(participants[i], CANVAS_RADIUS, angle + arcSize / 2);
        }
    };

    const findIndexByName = (name) => {
        if (!name) return -1;
        const lower = name.toLowerCase();
        return participants.findIndex(p => (p || '').toLowerCase() === lower);
    };

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    
    function animateSpin(spinData) {
        const { startTime, duration, startAngle, totalRotation } = spinData;
        const now = performance.now();
        const elapsed = now - startTime;
        
        if (elapsed >= duration) {
            const finalDeg = startAngle + totalRotation;
            canvas.style.transform = `rotate(${finalDeg}deg)`;
            rotation = finalDeg % 360;

            try { winSound.play().catch(()=>{}); } catch(e) {}
            showWinner();
            isSpinning = false;
            spinBtn.disabled = false;
            spinBtn.style.cursor = 'pointer';
            spinCount++;
            return;
        }

        const progress = elapsed / duration;
        const easedProgress = easeOut(progress);
        const currentAngle = startAngle + totalRotation * easedProgress;
        
        const arcSizeDegrees = 360 / (participants.length || 1);
        const lastRotationSegment = Math.floor(rotation / arcSizeDegrees);
        const currentRotationSegment = Math.floor(currentAngle / arcSizeDegrees);

        if(currentRotationSegment > lastRotationSegment){
            try {
                tickSound.currentTime = 0;
                tickSound.play().catch(()=>{});
            } catch(e) {}
        }
        
        rotation = currentAngle;
        canvas.style.transform = `rotate(${rotation}deg)`;
        
        animationFrameId = requestAnimationFrame(() => animateSpin(spinData));
    }

    const spin = () => {
        if (isSpinning || participants.length < 1) return;
        
        isSpinning = true;
        spinBtn.disabled = true;
        spinBtn.style.cursor = 'not-allowed';

        let winnerIndex = -1;

        if (spinCount < 4) {
            const preferred = (spinCount % 2 === 0) ? 'mami lulun' : 'putri';
            winnerIndex = findIndexByName(preferred);
            if (winnerIndex === -1) {
                const other = (preferred === 'mami lulun') ? 'putri' : 'mami lulun';
                winnerIndex = findIndexByName(other);
            }
        }

        if (winnerIndex === -1) {
            winnerIndex = Math.floor(Math.random() * participants.length);
        }

        currentWinner = participants[winnerIndex];

        const numSegments = participants.length;
        const arcSizeDegrees = 360 / numSegments;
        const segmentStartAngle = winnerIndex * arcSizeDegrees;
        const randomOffset = (Math.random() * 0.6 + 0.2) * arcSizeDegrees;
        const winnerAngle = segmentStartAngle + randomOffset;
        
        const POINTER_POSITION = 270;
        const targetAngle = POINTER_POSITION - winnerAngle;
        
        const currentRotationNormalized = rotation % 360;
        const totalRotation = (360 * 5) - currentRotationNormalized + targetAngle;
        
        const spinData = {
            startTime: performance.now(),
            duration: 9000,
            startAngle: rotation,
            totalRotation: totalRotation
        };

        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        animateSpin(spinData);
    };

    const showWinner = () => {
        winnerNameEl.textContent = currentWinner || '—';
        winnerModal.classList.add('show');

        const count = 150;
        const defaults = { origin: { y: 0.7 } };
        function fire(particleRatio, opts) {
            if(window.confetti) {
                window.confetti(Object.assign({}, defaults, opts, {
                    particleCount: Math.floor(count * particleRatio)
                }));
            }
        }
        fire(0.25, { spread: 26, startVelocity: 55 });
        fire(0.2, { spread: 60 });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
    };
    
    const hideModal = () => winnerModal.classList.remove('show');
    
    spinBtn.addEventListener('click', spin);

    excludeBtn.addEventListener('click', () => {
        participants = participants.filter(p => p !== currentWinner);
        currentWheel.participants = participants;
        wheels = wheels.map(w => w.id == wheelId ? currentWheel : w);
        saveWheels(wheels);

        drawWheel();
        hideModal();
    });

    exitBtn.addEventListener('click', hideModal);

    resetBtn.addEventListener('click', () => {
        if (confirm('Anda yakin ingin mereset undian ini?')) {
            participants = [...initialParticipants];
            spinCount = 0;
            rotation = 0;
            canvas.style.transform = `rotate(0deg)`;
            spinBtn.disabled = false;

            currentWheel.participants = participants;
            wheels = wheels.map(w => w.id == wheelId ? currentWheel : w);
            saveWheels(wheels);

            drawWheel();
        }
    });

    drawWheel();
});