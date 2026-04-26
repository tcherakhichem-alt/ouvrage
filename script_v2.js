/* 
   CALCUL DES INFILTRATIONS SOUS LES OUVRAGES HYDRAUTECHNIQUES
   Version: 2.1 (Auto-Segments)
*/

console.log("Script version 2.1 loaded. Ready.");

// Data
let segments = [5.0, 3.5, 4.0, 3.5, 5.0];
let synthesisChart = null;

// Tab Switching
function switchTab(tabId) {
    document.querySelectorAll('.method-content').forEach(c => c.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    const targetTab = document.getElementById(tabId);
    if (targetTab) targetTab.classList.add('active');
    
    if (window.event && window.event.currentTarget) {
        window.event.currentTarget.classList.add('active');
    }
}

// Initializers
document.addEventListener('DOMContentLoaded', () => {
    console.log("DOM Fully Loaded.");
    initSelectors();
    lucide.createIcons();
});

function initSelectors() {
    const varSelect = document.getElementById('variante-select');
    if (!varSelect) return;
    
    varSelect.innerHTML = '';
    for (let i = 1; i <= 35; i++) {
        const opt = document.createElement('option');
        opt.value = i.toString();
        opt.textContent = `Variante ${i}`;
        varSelect.appendChild(opt);
    }
    
    varSelect.selectedIndex = 0;
    loadDatabaseEntry();
}

function loadDatabaseEntry() {
    const gSelect = document.getElementById('groupe-select');
    const vSelect = document.getElementById('variante-select');
    if (!gSelect || !vSelect) return;

    const g = gSelect.value;
    const v = vSelect.value;
    
    if (typeof DATABASE === 'undefined') {
        console.error("DATABASE global object not found!");
        return;
    }

    if (DATABASE[g] && DATABASE[g][v]) {
        const entry = DATABASE[g][v];
        document.getElementById('nature_sol').value = entry.nature || "";
        document.getElementById('k_perm').value = entry.k;
        document.getElementById('h1').value = entry.h1;
        document.getElementById('h2').value = entry.h2;
        document.getElementById('radier_b').value = entry.b;
        document.getElementById('substratum_t').value = entry.t === 999 ? 100 : entry.t;
        document.getElementById('porosity_n').value = entry.n || 0.3;
        document.getElementById('gamma_soil').value = entry.gamma || 1.7;
        document.getElementById('bligh_c').value = entry.c;
        document.getElementById('variant-display').textContent = `Groupe ${g} - Variante ${v}`;
        
        calculateAll();
    }
}

function renderSegments() {
    const container = document.getElementById('segments-container');
    if (!container) return;
    container.innerHTML = '';
    segments.forEach((s, i) => {
        const div = document.createElement('div');
        div.className = 'segment-item';
        div.innerHTML = `<span>Seg ${i}:</span> <input type="number" value="${s.toFixed(2)}" readonly style="background: rgba(255,255,255,0.05); color: var(--text-secondary);">`;
        container.appendChild(div);
    });
}

function addSegment() {
    segments.push(5.0);
    renderSegments();
}

function calculateAll() {
    console.log("Calculations triggered...");
    
    const setT = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
        else console.warn(`ID not found: ${id}`);
    };

    try {
        const getV = (id) => {
            const el = document.getElementById(id);
            if (!el) { console.error(`Input #${id} missing!`); return NaN; }
            return parseFloat(el.value);
        };

        const H1 = getV('h1');
        const H2 = getV('h2');
        const K = getV('k_perm');
        const B = getV('radier_b');
        const T = getV('substratum_t');
        const gb = getV('gamma_concrete');
        const ns_safety = getV('safety_factor');
        const gs = getV('gamma_soil');
        const C_bligh = getV('bligh_c');
        const Nd = getV('nd_bands');
        const Np = getV('np_bands');

        if (isNaN(H1) || isNaN(H2) || isNaN(K)) {
            console.error("Missing critical inputs for calculation.");
            return;
        }

        const deltaH = Math.max(0, H1 - H2);
        const gw = 1.0;

        // 1. Pré-dimensionnement
        const Lar = 1.0 * H1;
        const tar1 = 0.5;
        const tar2 = 0.75 + 0.05 * H1;
        const Lr = 3.0 * H1;
        const tr1 = 0.30 * H1;
        const tr2 = 0.15 * H1;
        const L_total = Lar + Lr;
        const Sp = 0.05 * L_total;
        const S1 = tr2 + 0.5;
        const S2 = tr2 + 0.5;

        setT('val-lar', Lar.toFixed(2));
        setT('val-tar', `${tar1.toFixed(2)} / ${tar2.toFixed(2)}`);
        setT('val-lr', Lr.toFixed(2));
        setT('val-tr', `${tr1.toFixed(2)} / ${tr2.toFixed(2)}`);
        setT('val-ltotal', L_total.toFixed(2));
        setT('val-para', `${Sp.toFixed(2)} / ${S1.toFixed(2)} / ${S2.toFixed(2)}`);

        // Update segments based on user's latest pt-by-pt formulas
        const sin45 = Math.sin(Math.PI / 4);
        const pt1 = tr2 + Sp;
        const pt2 = S2;
        const pt3 = Sp / sin45;
        // Updated pt4 formula: 2*Lr - [(pt3-pt2) + (pt5-pt6) + 2*Sp]
        // Note: sqrt((Sp/sin45)^2 - Sp^2) is mathematically equal to Sp
        const pt5 = pt3;
        const pt6 = S1;
        const pt4 = 2 * Lr - ((pt3 - pt2) + (pt5 - pt6) + 2 * Sp);
        
        const pt7 = Math.abs(tr1 - tar2);
        const pt8 = Math.sqrt(Math.pow(tar2 - tar1, 2) + Math.pow(Lar, 2));
        const pt9 = tar1;

        segments = [pt1, pt2, pt3, pt4, pt5, pt6, pt7, pt8, pt9];
        renderSegments();

        // 2. Methode de Bligh
        const Lrcd = segments.reduce((a, b) => a + b, 0);
        const Imoy_bligh = deltaH / Lrcd;
        const Q_bligh = K * Imoy_bligh * T * B;

        setT('res-bligh-lrcd', Lrcd.toFixed(2));
        setT('res-bligh-imoy', Imoy_bligh.toFixed(4));
        setT('res-bligh-q', Q_bligh.toFixed(4));

        const tbody = document.getElementById('bligh-table-body');
        if (tbody) {
            tbody.innerHTML = '';
            let cumul = 0;
            const coef_t = ns_safety * (gw / (gb - gw));
            segments.forEach((seg, i) => {
                cumul += seg;
                const hx = cumul * Imoy_bligh;
                const tx = coef_t * hx;
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${i+1}</td><td>${seg.toFixed(2)}</td><td>${cumul.toFixed(2)}</td><td>${hx.toFixed(3)}</td><td>${tx.toFixed(3)}</td>`;
                tbody.appendChild(tr);
            });
        }

        // 3. Methode de Tchougaev
        const ratio = L_total / tr1;
        let Tact = ratio > 5 ? 0.5 * L_total : L_total * (0.2 + 0.06 * ratio);
        const Tcal = Math.min(Tact, T);
        const xi_E = 0.528, xi_43 = 0.732, xi_32 = 0.067, xi_21 = 2.353, xi_s = 0.565;
        const sum_xi = xi_E + xi_43 + xi_32 + xi_21 + xi_s;
        const Ictrl_tch = deltaH / (Tcal * sum_xi);
        const Q_tch = K * (deltaH / sum_xi) * B;

        setT('res-tch-tact', Tact.toFixed(2));
        setT('res-tch-sumxi', sum_xi.toFixed(3));
        setT('res-tch-ictrl', Ictrl_tch.toFixed(4));
        setT('res-tch-q', Q_tch.toFixed(4));

        // 4. Bligh-Tchougaev
        const Lvirt = Lrcd + 2 * 0.44 * Tcal;
        const Imoy_bt = deltaH / Lvirt;
        const Q_bt = K * Imoy_bt * T * B;
        setT('res-bt-lvirt', Lvirt.toFixed(2));
        setT('res-bt-imoy', Imoy_bt.toFixed(4));
        setT('res-bt-q', Q_bt.toFixed(4));

        // 5. Reseau
        const M = Nd / Np;
        const dh_net = deltaH / Np;
        const Q_net = K * (deltaH / Np) * Nd * B;
        setT('res-net-m', M.toFixed(4));
        setT('res-net-dh', dh_net.toFixed(4));
        setT('res-net-q', Q_net.toFixed(4));

        // 6. Synthesis
        const results = [
            { name: 'Bligh', q: Q_bligh },
            { name: 'Tchougaev', q: Q_tch },
            { name: 'Bligh-Tchougaev', q: Q_bt },
            { name: 'Réseau Hydrodynamique', q: Q_net }
        ];
        
        const avg_final = (Q_bligh + Q_bt) / 2;
        const synthBody = document.getElementById('synthesis-table-body');
        if (synthBody) {
            synthBody.innerHTML = '';
            results.forEach(res => {
                const diff = ((res.q - avg_final) / avg_final * 100).toFixed(2);
                const tr = document.createElement('tr');
                tr.innerHTML = `<td>${res.name}</td><td>${res.q.toFixed(4)}</td><td style="color: ${Math.abs(diff) < 20 ? '#4ade80' : '#f87171'}">${diff}%</td>`;
                synthBody.appendChild(tr);
            });
        }
        setT('final-avg-q', avg_final.toFixed(4) + ' m³/j');

        updateSynthesisChart(results);
        drawScheme(Lar, Lr, tar1, tar2, tr1, tr2, Sp, S1, S2);
        
        console.log("Calculations successfully completed.");
    } catch (e) {
        console.error("Critical Runtime Error:", e);
    }
}

function updateSynthesisChart(results) {
    const canvas = document.getElementById('synthesis-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (synthesisChart) synthesisChart.destroy();
    synthesisChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: results.map(r => r.name),
            datasets: [{
                label: 'Débit d\'infiltration (m³/j)',
                data: results.map(r => r.q),
                backgroundColor: ['#38bdf8', '#8b5cf6', '#f43f5e', '#22c55e']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function drawScheme(Lar, Lr, tar1, tar2, tr1, tr2, Sp, S1, S2) {
    const canvas = document.getElementById('scheme-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width = canvas.parentElement.clientWidth;
    const h = canvas.height = 400;
    
    ctx.clearRect(0, 0, w, h);
    
    // Scale parameters
    const totalL = Lar + Lr + 10;
    const scale = (w - 100) / totalL;
    const startX = 50;
    const baselineY = h - 80;
    
    const h1_val = parseFloat(document.getElementById('h1').value) || 6;
    const h2_val = parseFloat(document.getElementById('h2').value) || 3;

    // 1. Draw structure (White)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    // Avant-radier
    ctx.moveTo(startX, baselineY);
    ctx.lineTo(startX + Lar * scale, baselineY);
    
    // Central Wall
    const wallX = startX + Lar * scale;
    ctx.lineTo(wallX, baselineY - 180);
    ctx.lineTo(wallX + 15, baselineY - 180);
    ctx.lineTo(wallX + 15, baselineY);
    
    // Radier
    ctx.lineTo(startX + (Lar + Lr) * scale, baselineY);
    ctx.stroke();

    // 2. Water Levels (Blue)
    ctx.strokeStyle = '#38bdf8';
    ctx.setLineDash([5, 5]);
    
    // Upstream
    const waterY1 = baselineY - (h1_val * 15);
    ctx.beginPath();
    ctx.moveTo(startX - 20, waterY1);
    ctx.lineTo(wallX, waterY1);
    ctx.stroke();
    
    // Downstream
    const waterY2 = baselineY - (h2_val * 15);
    ctx.beginPath();
    ctx.moveTo(wallX + 15, waterY2);
    ctx.lineTo(startX + (Lar + Lr + 10) * scale, waterY2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Piezometric Line (Red)
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wallX - 5, waterY1 + 5);
    ctx.lineTo(startX + (Lar + Lr) * scale, waterY2 + 5);
    ctx.stroke();

    // 4. Dimensions (Green)
    ctx.strokeStyle = '#4ade80';
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px Arial';

    // H1 Arrow
    drawArrow(ctx, wallX - 25, baselineY, wallX - 25, waterY1);
    ctx.fillText(h1_val.toFixed(2), wallX - 55, (baselineY + waterY1) / 2);

    // H2 Arrow
    drawArrow(ctx, wallX + 40, baselineY, wallX + 40, waterY2);
    ctx.fillText(h2_val.toFixed(2), wallX + 50, (baselineY + waterY2) / 2);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px Outfit';
    ctx.fillText("SCHÉMA D'INFILTRATION (CAD STYLE)", 10, 30);
}

function drawArrow(ctx, fromx, fromy, tox, toy) {
    const headlen = 8;
    const dx = tox - fromx;
    const dy = toy - fromy;
    const angle = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(fromx, fromy);
    ctx.lineTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle - Math.PI / 6), toy - headlen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(tox, toy);
    ctx.lineTo(tox - headlen * Math.cos(angle + Math.PI / 6), toy - headlen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
}
