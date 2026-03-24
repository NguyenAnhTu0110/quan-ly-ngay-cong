// Các elements DOM - Form & Hiển thị
const monthDisplay = document.getElementById('month-display');
const monthlyTotalSalary = document.getElementById('monthly-total-salary');
const datePicker = document.getElementById('date-picker');
const btnToday = document.getElementById('btn-today');
const hourlyWageSelect = document.getElementById('hourly-wage');
const shiftSelect = document.getElementById('shift');
const customTimeGroup = document.getElementById('custom-time-group');
const displayHours = document.getElementById('display-hours');
const displaySalary = document.getElementById('display-salary');
const salaryForm = document.getElementById('salary-form');
const historyList = document.getElementById('history-list');

// Elements cho custom time
const startHour = document.getElementById('start-hour');
const startMinute = document.getElementById('start-minute');
const endHour = document.getElementById('end-hour');
const endMinute = document.getElementById('end-minute');

// Elements DOM - Bộ lọc
const filterDate = document.getElementById('filter-date');
const filterShift = document.getElementById('filter-shift');
const btnClearFilter = document.getElementById('btn-clear-filter');

// Trạng thái ứng dụng (State)
let currentHours = 5; 
let currentWage = parseInt(hourlyWageSelect.value); // Lấy mức lương khởi tạo
let selectedDate = new Date(); // Mặc định là hôm nay
let workHistory = JSON.parse(localStorage.getItem('salaryHistory')) || [];

// --- KHỞI TẠO OPTIONS ---
function generateTimeOptions() {
    let hourOptions = '';
    for (let i = 0; i < 24; i++) {
        hourOptions += `<option value="${i}">${i.toString().padStart(2, '0')}</option>`;
    }
    let minuteOptions = '';
    for (let i = 0; i < 60; i += 5) { 
        minuteOptions += `<option value="${i}">${i.toString().padStart(2, '0')}</option>`;
    }
    startHour.innerHTML = hourOptions; endHour.innerHTML = hourOptions;
    startMinute.innerHTML = minuteOptions; endMinute.innerHTML = minuteOptions;
    startHour.value = '8'; endHour.value = '17';
}

// --- TIỆN ÍCH XỬ LÝ NGÀY THÁNG ---
function formatDateForInput(dateObj) {
    const y = dateObj.getFullYear();
    const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const d = dateObj.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getSelectedDateStrings() {
    const dStr = `${selectedDate.getDate().toString().padStart(2, '0')}/${(selectedDate.getMonth() + 1).toString().padStart(2, '0')}/${selectedDate.getFullYear()}`;
    const mStr = `${(selectedDate.getMonth() + 1).toString().padStart(2, '0')}/${selectedDate.getFullYear()}`;
    return { dateStr: dStr, monthYearStr: mStr };
}

// --- RENDER GIAO DIỆN & TÍNH TOÁN ---
function initData() {
    generateTimeOptions();
    setToday();

    // Giới hạn ngày chọn tối đa (max) là ngày hôm nay trên form thêm mới
    const today = new Date();
    datePicker.max = formatDateForInput(today);
}

function setToday() {
    selectedDate = new Date();
    datePicker.value = formatDateForInput(selectedDate);
    updateDateDependents();
}

function updateDateDependents() {
    const { monthYearStr } = getSelectedDateStrings();
    monthDisplay.textContent = monthYearStr;
    renderHistory();
    calculateMonthlyTotal();
}

// Tính tổng tiền lương của toàn bộ tháng đang chọn
function calculateMonthlyTotal() {
    const { monthYearStr } = getSelectedDateStrings();
    const total = workHistory
        .filter(record => record.monthYear === monthYearStr)
        .reduce((sum, record) => sum + record.salary, 0);
    monthlyTotalSalary.textContent = total.toLocaleString('vi-VN');
}

// Render lịch sử kết hợp với logic lọc
function renderHistory() {
    historyList.innerHTML = '';
    const { monthYearStr } = getSelectedDateStrings();

    // 1. Lọc lịch sử theo tháng CỦA NGÀY ĐANG CHỌN trên Form
    let currentMonthHistory = workHistory.filter(record => record.monthYear === monthYearStr);

    // 2. Áp dụng Lọc theo Ngày (từ bộ lọc)
    if (filterDate.value) {
        const [y, m, d] = filterDate.value.split('-');
        const formattedFilterDate = `${d}/${m}/${y}`;
        currentMonthHistory = currentMonthHistory.filter(record => record.dateStr === formattedFilterDate);
    }

    // 3. Áp dụng Lọc theo Ca (từ bộ lọc)
    if (filterShift.value !== 'all') {
        currentMonthHistory = currentMonthHistory.filter(record => record.shiftId === filterShift.value);
    }

    // Xếp mới nhất lên đầu
    currentMonthHistory.sort((a, b) => b.id - a.id); 

    // Giao diện khi mảng trống
    if (currentMonthHistory.length === 0) {
        historyList.innerHTML = '<li style="text-align:center; color:#888; padding: 1rem;">Không tìm thấy lịch sử làm việc.</li>';
        return;
    }

    // Render từng item
    currentMonthHistory.forEach(record => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.innerHTML = `
            <span class="date">${record.dateStr}</span>
            <strong>Ca:</strong> ${record.shiftName} <br>
            <strong>Lương/Giờ:</strong> ${(record.wage || 25000).toLocaleString('vi-VN')}đ <br>
            <strong>Tổng:</strong> <span style="color:var(--danger-color); font-weight:bold;">${record.salary.toLocaleString('vi-VN')} VNĐ</span> <br>
            <button class="btn-delete-history" onclick="deleteRecord(${record.id})">Xóa ca này</button>
        `;
        historyList.appendChild(li);
    });
}

function updateDisplay() {
    displayHours.textContent = currentHours;
    displaySalary.textContent = (currentHours * currentWage).toLocaleString('vi-VN');
}

function calculateCustomHours() {
    const sH = parseInt(startHour.value), sM = parseInt(startMinute.value);
    const eH = parseInt(endHour.value), eM = parseInt(endMinute.value);
    
    let diff = (eH + eM / 60) - (sH + sM / 60);
    if (diff < 0) diff += 24; 
    
    currentHours = Math.round(diff * 10) / 10;
    updateDisplay();
}

// --- HÀM XÓA BẢN GHI ---
window.deleteRecord = function(id) {
    if(confirm("Bạn có chắc chắn muốn xóa ca làm việc này?")) {
        workHistory = workHistory.filter(record => record.id !== id);
        localStorage.setItem('salaryHistory', JSON.stringify(workHistory));
        updateDateDependents(); // Render lại giao diện
    }
}

// --- LẮNG NGHE SỰ KIỆN FORM ---

datePicker.addEventListener('change', (e) => {
    if(e.target.value) {
        const [y, m, d] = e.target.value.split('-');
        selectedDate = new Date(y, m - 1, d);
        updateDateDependents();
    }
});

btnToday.addEventListener('click', setToday);

hourlyWageSelect.addEventListener('change', (e) => {
    currentWage = parseInt(e.target.value);
    updateDisplay();
});

shiftSelect.addEventListener('change', (e) => {
    if (e.target.value === 'custom') {
        customTimeGroup.style.display = 'flex';
        calculateCustomHours();
    } else {
        customTimeGroup.style.display = 'none';
        currentHours = parseFloat(e.target.options[e.target.selectedIndex].dataset.hours);
        updateDisplay();
    }
});

[startHour, startMinute, endHour, endMinute].forEach(el => {
    el.addEventListener('change', calculateCustomHours);
});

document.getElementById('btn-cancel').addEventListener('click', () => {
    salaryForm.reset();
    currentWage = parseInt(hourlyWageSelect.value); 
    shiftSelect.dispatchEvent(new Event('change'));
    setToday(); 
});

salaryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (currentHours <= 0) { alert("Thời gian không hợp lệ!"); return; }

    const todayObj = new Date();
    todayObj.setHours(0, 0, 0, 0); 
    const selectedObj = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
    
    if (selectedObj > todayObj) {
        alert("Lỗi: Bạn không thể chấm công cho ngày trong tương lai!");
        return;
    }

    const { dateStr, monthYearStr } = getSelectedDateStrings();
    const shiftId = shiftSelect.value;
    
    const isDuplicate = workHistory.some(record => record.dateStr === dateStr && record.shiftId === shiftId);
    if (isDuplicate) {
        alert(`Lỗi: Ngày ${dateStr} bạn đã lưu ${shiftId === 'custom' ? 'Ca Tự Điền' : 'Ca này'} rồi!`);
        return;
    }

    let shiftName = shiftSelect.options[shiftSelect.selectedIndex].text;
    if (shiftId === 'custom') {
        const formatTime = (h, m) => `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        shiftName = `Tự điền (${formatTime(startHour.value, startMinute.value)} - ${formatTime(endHour.value, endMinute.value)})`;
    }

    const newRecord = {
        id: Date.now(),
        dateStr: dateStr,
        monthYear: monthYearStr,
        shiftId: shiftId,
        shiftName: shiftName,
        hours: currentHours,
        wage: currentWage,
        salary: currentHours * currentWage
    };

    workHistory.push(newRecord);
    localStorage.setItem('salaryHistory', JSON.stringify(workHistory));

    updateDateDependents(); 
    alert("Lưu thành công!");
    
    shiftSelect.value = "ca1";
    shiftSelect.dispatchEvent(new Event('change'));
});

// --- LẮNG NGHE SỰ KIỆN BỘ LỌC ---
filterDate.addEventListener('change', renderHistory);
filterShift.addEventListener('change', renderHistory);

btnClearFilter.addEventListener('click', () => {
    filterDate.value = '';
    filterShift.value = 'all';
    renderHistory(); // Trả lại danh sách gốc của tháng
});

// Khởi chạy
initData();