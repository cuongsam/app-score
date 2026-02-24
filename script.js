let players = [], rounds = [], mainType = 'toi';
let valPhu = 1, valToi = 2;
let selChinhIdx = -1, selPhuIdx = -1;
let numPlayers = 4;
const PAGE_SIZE = 5;
let currentPage = 1; // 1 = newest

function changeN(d) {
    numPlayers = Math.max(2, Math.min(10, numPlayers + d));
    document.getElementById('n-display').textContent = numPlayers;
    renderPlayerInputs();
}

function renderPlayerInputs() {
    const c = document.getElementById('player-inputs');
    const vals = [...c.querySelectorAll('input')].map(i => i.value);
    c.innerHTML = '';
    for (let i = 0; i < numPlayers; i++) {
        c.innerHTML += `<div class="pname-row"><span>${i + 1}.</span><input type="text" placeholder="Người ${i + 1}" id="pname-${i}" value="${vals[i] || ''}"/></div>`;
    }
}

function startGame() {
    valPhu = +document.getElementById('val-phu').value || 1;
    valToi = +document.getElementById('val-toi').value || 2;
    players = [];
    for (let i = 0; i < numPlayers; i++) {
        const v = document.getElementById(`pname-${i}`)?.value?.trim();
        players.push(v || `P${i + 1}`);
    }
    rounds = []; selChinhIdx = -1; selPhuIdx = -1; mainType = 'toi'; currentPage = 1;
    document.getElementById('page-setup').classList.add('hidden');
    document.getElementById('page-game').classList.remove('hidden');
    buildGrids();
    renderAll();
    saveToLocalStorage();
}

function selectType(t) {
    mainType = t;
    document.getElementById('opt-toi').className = 'type-opt' + (t === 'toi' ? ' sel-toi' : '');
    document.getElementById('opt-giet').className = 'type-opt' + (t === 'giet' ? ' sel-giet' : '');
    document.getElementById('label-chinh').textContent = t === 'toi' ? 'Người Tới' : 'Người Giết';
    // reset chinh highlight
    selChinhIdx = -1;
    document.querySelectorAll('#radio-chinh .p-btn').forEach(el => el.className = 'p-btn');
}

function gridCols(n) { return n <= 4 ? 'cols-2' : 'cols-3'; }

function buildGrids() {
    ['radio-chinh', 'radio-phu'].forEach(id => {
        const g = document.getElementById(id);
        g.className = 'p-grid ' + gridCols(players.length);
        g.innerHTML = players.map((p, i) => `<div class="p-btn" data-idx="${i}" onclick="selectPlayer('${id}',${i})">${p}</div>`).join('');
    });
    selChinhIdx = -1; selPhuIdx = -1;
}

function selectPlayer(gid, idx) {
    if (gid === 'radio-chinh') {
        selChinhIdx = idx;
        document.querySelectorAll('#radio-chinh .p-btn').forEach(el => el.className = 'p-btn');
        const cls = mainType === 'giet' ? 'p-btn sel-giet' : 'p-btn sel-toi';
        document.querySelector(`#radio-chinh [data-idx="${idx}"]`).className = cls;
    } else {
        selPhuIdx = idx;
        document.querySelectorAll('#radio-phu .p-btn').forEach(el => el.className = 'p-btn');
        document.querySelector(`#radio-phu [data-idx="${idx}"]`).className = 'p-btn sel-phu';
    }
}

function addRound() {
    if (selChinhIdx < 0) {
        showModal('⚠️', 'Chọn người Tới / Giết!', 'alert');
        return;
    }
    if (selPhuIdx < 0) {
        showModal('⚠️', 'Chọn người Cá Nước!', 'alert');
        return;
    }
    const cIdx = selChinhIdx, pIdx = selPhuIdx;
    const n = players.length;
    const mainVal = mainType === 'giet' ? valToi * 2 : valToi;
    const delta = new Array(n).fill(0);
    let cs = 0;
    for (let i = 0; i < n; i++)
        if (i !== cIdx) {
            delta[i] -= mainVal; cs += mainVal;
        }
    delta[cIdx] += cs;
    let ps = 0;
    for (let i = 0; i < n; i++)
        if (i !== pIdx) {
            delta[i] -= valPhu;
            ps += valPhu;
        }
    delta[pIdx] += ps;
    rounds.push({ type: mainType, chinh: cIdx, phu: pIdx, delta });
    // reset
    selChinhIdx = -1; selPhuIdx = -1;
    mainType = 'toi';
    document.getElementById('opt-toi').className = 'type-opt sel-toi';
    document.getElementById('opt-giet').className = 'type-opt';
    document.getElementById('label-chinh').textContent = 'Người Tới';
    document.querySelectorAll('.p-btn').forEach(el => el.className = 'p-btn');
    currentPage = 1;
    renderAll();
    saveToLocalStorage();
}

function computeTotals() {
    const t = new Array(players.length).fill(0);
    rounds.forEach(r => r.delta.forEach((d, i) => t[i] += d));
    return t;
}

function totalPages() { return Math.max(1, Math.ceil(rounds.length / PAGE_SIZE)); }

function changePage(d) {
    currentPage = Math.max(1, Math.min(totalPages(), currentPage + d));
    renderTable();
}

function renderTable() {
    const n = players.length;
    const tp = totalPages();
    // page 1 = most recent rows
    const reversed = [...rounds].reverse();
    const start = (currentPage - 1) * PAGE_SIZE;
    const slice = reversed.slice(start, start + PAGE_SIZE);

    const head = document.getElementById('score-head');
    const body = document.getElementById('score-body');
    const foot = document.getElementById('score-foot');

    head.innerHTML = '<th>Ván</th>' + players.map(p => `<th>${p}</th>`).join('');
    body.innerHTML = '';

    // Hiển thị điểm từng ván (delta) thay vì cộng dồn
    slice.forEach(r => {
        const ri = rounds.indexOf(r); // original index
        const cols = r.delta.map(v => {
            const cls = v > 0 ? 'positive' : v < 0 ? 'negative' : 'zero';
            return `<td class="${cls}">${v > 0 ? '+' : ''}${v}</td>`;
        }).join('');
        body.innerHTML += `<tr><td class="van-col">${ri + 1}</td>${cols}</tr>`;
    });

    const totals = computeTotals();
    foot.innerHTML = '<td class="van-col">∑</td>' + totals.map(v => {
        const cls = v > 0 ? 'positive' : v < 0 ? 'negative' : 'zero';
        return `<td class="${cls}">${v > 0 ? '+' : ''}${v}</td>`;
    }).join('');

    // pagination info
    const total = rounds.length;
    const from = total - (currentPage - 1) * PAGE_SIZE;
    const to = Math.max(1, total - (Math.min(currentPage * PAGE_SIZE, total)) + 1);
    document.getElementById('pg-info').textContent = total > 0 ? `Ván ${to}–${from} / ${total}` : 'Chưa có ván';
    document.getElementById('pg-prev').disabled = currentPage >= tp;
    document.getElementById('pg-next').disabled = currentPage <= 1;

    const sum = totals.reduce((a, b) => a + b, 0);
    const msg = document.getElementById('check-msg');
    msg.className = 'check-err';
    msg.textContent = sum !== 0 ? `⚠️ Tổng lệch ${sum} — có lỗi!` : '';
}

function renderHistory() {
    const hist = document.getElementById('history-list');
    if (rounds.length === 0) { hist.innerHTML = '<p style="color:#a8b2d8;font-size:.82rem">Chưa có ván nào.</p>'; return; }
    hist.innerHTML = [...rounds].reverse().map((r, ri_rev) => {
        const ri = rounds.length - 1 - ri_rev;
        const badge = r.type === 'giet' ? '<span class="badge b-giet">Giết</span>' : '<span class="badge b-toi">Tới</span>';
        const chips = r.delta.map((d, i) => {
            const cls = d > 0 ? 'c-pos' : d < 0 ? 'c-neg' : 'c-zero';
            return `<span class="chip ${cls}">${players[i]}: ${d > 0 ? '+' : ''}${d}</span>`;
        }).join('');
        return `<div class="round-item t-${r.type}">
      <div class="ri-head">${badge} <span>Ván ${ri + 1}</span> <span class="badge b-phu">Cá nước: ${players[r.phu]}</span></div>
      <div style="font-size:.78rem;color:#a8b2d8;margin-bottom:4px">Thắng: <b style="color:#fff">${players[r.chinh]}</b></div>
      <div class="chips">${chips}</div>
    </div>`;
    }).join('');
}

function renderAll() {
    document.getElementById('round-num').textContent = rounds.length + 1;
    renderTable();
    renderHistory();
}

function toggleHistory() {
    const c = document.getElementById('history-content');
    const b = document.getElementById('hist-btn');
    c.classList.toggle('open');
    b.textContent = c.classList.contains('open') ? '📋 Ẩn lịch sử ▴' : '📋 Xem lịch sử ▾';
}

function undoRound() {
    if (!rounds.length) return;
    showModal('🗑️', 'Xóa ván cuối?', 'confirm', () => {
        rounds.pop();
        currentPage = 1;
        renderAll();
        saveToLocalStorage();
    });
}

function resetGame() {
    showModal('🔄', 'Reset toàn bộ?', 'confirm', () => {
        document.getElementById('page-game').classList.add('hidden');
        document.getElementById('page-setup').classList.remove('hidden');
        renderPlayerInputs();
        localStorage.removeItem('scoreAppData');
    });
}

// LocalStorage Functions
function saveToLocalStorage() {
    const data = {
        players,
        rounds,
        valPhu,
        valToi,
        numPlayers,
        currentPage,
        mainType,
        selChinhIdx,
        selPhuIdx
    };
    localStorage.setItem('scoreAppData', JSON.stringify(data));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('scoreAppData');
    if (!saved) return false;
    try {
        const data = JSON.parse(saved);
        if (data.players && data.players.length > 0) {
            players = data.players;
            rounds = data.rounds || [];
            valPhu = data.valPhu || 1;
            valToi = data.valToi || 2;
            numPlayers = data.numPlayers || players.length;
            currentPage = data.currentPage || 1;
            mainType = data.mainType || 'toi';
            selChinhIdx = data.selChinhIdx || -1;
            selPhuIdx = data.selPhuIdx || -1;
            
            document.getElementById('n-display').textContent = numPlayers;
            document.getElementById('val-phu').value = valPhu;
            document.getElementById('val-toi').value = valToi;
            
            document.getElementById('page-setup').classList.add('hidden');
            document.getElementById('page-game').classList.remove('hidden');
            buildGrids();
            renderAll();
            return true;
        }
    } catch (e) {
        console.error('Error loading data:', e);
    }
    return false;
}

// Thêm người chơi mới vào giữa chừng
function addNewPlayer() {
    showModal('👤', 'Nhập tên người chơi mới:', 'input', (newName) => {
        if (!newName || !newName.trim()) {
            showModal('⚠️', 'Tên không hợp lệ!', 'alert');
            return;
        }
        
        players.push(newName.trim());
        numPlayers = players.length;
        
        // Cập nhật tất cả các ván cũ - thêm delta = 0 cho người mới
        rounds.forEach(r => {
            r.delta.push(0);
        });
        
        buildGrids();
        renderAll();
        saveToLocalStorage();
        showModal('✅', `Đã thêm ${newName.trim()} vào game!`, 'alert');
    });
}

// Custom Modal Functions
function showModal(icon, message, type, onConfirm) {
    const modal = document.getElementById('custom-modal');
    const modalIcon = document.getElementById('modal-icon');
    const modalMessage = document.getElementById('modal-message');
    const modalButtons = document.getElementById('modal-buttons');

    modalIcon.textContent = icon;
    
    if (type === 'input') {
        modalMessage.innerHTML = `
            <div style="margin-bottom: 8px; color: #eee;">${message}</div>
            <input type="text" id="modal-input" placeholder="Nhập tên..." 
                   style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #0f3460; 
                          background: #0f3460; color: #eee; font-size: 1rem;" />
        `;
        modalButtons.innerHTML = `
            <button class="modal-btn modal-btn-cancel" onclick="closeModal()">Hủy</button>
            <button class="modal-btn modal-btn-yes" onclick="confirmInputModal()">Xác nhận</button>
        `;
        window.modalConfirmCallback = onConfirm;
        
        // Auto focus vào input sau khi modal hiển thị
        setTimeout(() => {
            const input = document.getElementById('modal-input');
            if (input) {
                input.focus();
                // Cho phép Enter để submit
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') confirmInputModal();
                });
            }
        }, 100);
    } else {
        modalMessage.textContent = message;
        
        if (type === 'alert') {
            modalButtons.innerHTML = '<button class="modal-btn modal-btn-ok" onclick="closeModal()">OK</button>';
        } else if (type === 'confirm') {
            modalButtons.innerHTML = `
                <button class="modal-btn modal-btn-cancel" onclick="closeModal()">Hủy</button>
                <button class="modal-btn modal-btn-yes" onclick="confirmModal()">Xác nhận</button>
            `;
            window.modalConfirmCallback = onConfirm;
        }
    }

    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('custom-modal');
    modal.classList.remove('show');
    window.modalConfirmCallback = null;
}

function confirmModal() {
    if (window.modalConfirmCallback) {
        window.modalConfirmCallback();
    }
    closeModal();
}

function confirmInputModal() {
    const input = document.getElementById('modal-input');
    const value = input ? input.value : '';
    if (window.modalConfirmCallback) {
        window.modalConfirmCallback(value);
    }
    closeModal();
}

renderPlayerInputs();

// Load data from localStorage on page load
window.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
});