/*******************
 * مفاتيح التخزين
 *******************/
const LS_STUD = 'target_students_v3';
const LS_TEACH = 'target_teachers_v3';

/*******************
 * الحالة العامة
 *******************/
let students = [];
let teachers = [];
let editingStudentIndex = null;
let editingTeacherIndex = null;

/*******************
 * أدوات مساعدة
 *******************/
const $ = (id) => document.getElementById(id);

const fmt = (n) => `${(+n || 0).toFixed(0)} ج`;
const toNumber = (v) => parseFloat(String(v || '').replace(/[^\d.]/g, '')) || 0;

const dateOnly = (d) => {
  if (!d) return '';
  // إذا كانت بالفعل بصيغة YYYY-MM-DD، رجّعها
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(d))) return String(d);
  const dt = new Date(d);
  if (isNaN(dt)) return String(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const inRange = (dateStr, fromStr, toStr) => {
  if (!dateStr) return false;
  const d = dateOnly(dateStr);
  if (fromStr && d < fromStr) return false;
  if (toStr && d > toStr) return false;
  return true;
};

/*******************
 * تحميل/حفظ البيانات
 *******************/
function loadData() {
  try {
    students = JSON.parse(localStorage.getItem(LS_STUD) || '[]');
    teachers = JSON.parse(localStorage.getItem(LS_TEACH) || '[]');
  } catch {
    students = [];
    teachers = [];
  }
}

function saveData() {
  localStorage.setItem(LS_STUD, JSON.stringify(students));
  localStorage.setItem(LS_TEACH, JSON.stringify(teachers));
}

/*******************
 * التابات والتنقل
 *******************/
function renderTabs() {
  const tabsData = [
    { id: 'dashboard', label: 'لوحة التحكم' },
    { id: 'students', label: 'الطلاب' },
    { id: 'teachers', label: 'المدرسين' },
    { id: 'reports', label: 'التقارير' }
  ];
  const tabsEl = $('tabs');
  tabsEl.innerHTML = tabsData
    .map(t => `<button class="tab" id="tab-${t.id}" onclick="showTab('${t.id}')">${t.label}</button>`)
    .join('');
}

function showTab(id) {
  document.querySelectorAll('section.card').forEach(sec => sec.style.display = 'none');
  const el = $(id);
  if (el) el.style.display = 'block';

  // تحديد التاب النشط
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
  const btn = $(`tab-${id}`);
  if (btn) btn.classList.add('active');

  // تحديثات حسب التاب
  if (id === 'dashboard') updateDashboard();
  if (id === 'students') {
    fillTeachersSelect('s_teacher');
    renderStudentsTable();
  }
  if (id === 'teachers') renderTeachersTable();
  if (id === 'reports') {
    fillTeachersSelect('r_teacher');
    renderReports(); // يظهر التقارير فور دخول التاب
  }
}

/*******************
 * لوحة التحكم (التقارير السريعة)
 *******************/
function updateDashboard() {
  const today = dateOnly(new Date());
  const nowMonth = dateOnly(new Date()).slice(0,7); // YYYY-MM
  let todayTotal = 0, todayCenter = 0, todayTeachers = 0;
  let monthTotal = 0, monthCenter = 0, monthTeachers = 0;

  students.forEach(s => {
    const amt = toNumber(s.amount);
    const centerPct = Math.min(Math.max(toNumber(s.centerShare || 50), 0), 100);
    const centerShare = amt * (centerPct / 100);
    const teacherShare = amt - centerShare;

    if (dateOnly(s.paymentDate) === today) {
      todayTotal += amt;
      todayCenter += centerShare;
      todayTeachers += teacherShare;
    }
    if (dateOnly(s.paymentDate).slice(0,7) === nowMonth) {
      monthTotal += amt;
      monthCenter += centerShare;
      monthTeachers += teacherShare;
    }
  });

  $('todayTotal').textContent = fmt(todayTotal);
  $('todayCenter').textContent = fmt(todayCenter);
  $('todayTeachers').textContent = fmt(todayTeachers);

  $('monthTotal').textContent = fmt(monthTotal);
  $('monthCenter').textContent = fmt(monthCenter);
  $('monthTeachers').textContent = fmt(monthTeachers);
}

/*******************
 * المدرسون
 *******************/
function renderTeachersTable() {
  const search = ($('t_search')?.value || '').trim().toLowerCase();
  const filtered = teachers.filter(t =>
    (t.name || '').toLowerCase().includes(search) ||
    (t.subject || '').toLowerCase().includes(search)
  );

  const rows = filtered.map((t, i) => `
    <tr>
      <td>${t.name || ''}</td>
      <td>${t.phone || ''}</td>
      <td>${t.subject || ''}</td>
      <td class="actions">
        <button onclick="editTeacher(${teachers.indexOf(t)})">✏️ تعديل</button>
        <button onclick="deleteTeacher(${teachers.indexOf(t)})">🗑️ حذف</button>
      </td>
    </tr>
  `).join('');

  $('teachersTable').innerHTML = `
    <table>
      <thead>
        <tr><th>الاسم</th><th>الموبايل</th><th>المادة</th><th>إجراءات</th></tr>
      </thead>
      <tbody>${rows || `<tr><td colspan="4" class="muted">لا توجد بيانات</td></tr>`}</tbody>
    </table>
  `;
}

function openTeacherForm() {
  editingTeacherIndex = null;
  $('teacherFormTitle').textContent = 'إضافة مدرس';
  $('t_name').value = '';
  $('t_phone').value = '';
  $('t_subject').value = '';
  $('teacherFormCard').style.display = 'block';
}

function saveTeacher() {
  const t = {
    name: $('t_name').value.trim(),
    phone: $('t_phone').value.trim(),
    subject: $('t_subject').value.trim(),
  };

  if (!t.name) { alert('من فضلك أدخل اسم المدرس'); return; }

  if (editingTeacherIndex === null) teachers.push(t);
  else teachers[editingTeacherIndex] = t;

  saveData();
  $('teacherFormCard').style.display = 'none';
  renderTeachersTable();
  fillTeachersSelect('s_teacher');
  fillTeachersSelect('r_teacher');
}

function editTeacher(idx) {
  const t = teachers[idx];
  if (!t) return;
  editingTeacherIndex = idx;
  $('teacherFormTitle').textContent = 'تعديل مدرس';
  $('t_name').value = t.name || '';
  $('t_phone').value = t.phone || '';
  $('t_subject').value = t.subject || '';
  $('teacherFormCard').style.display = 'block';
}

function deleteTeacher(idx) {
  const name = teachers[idx]?.name || '';
  if (!confirm(`حذف المدرس "${name}"؟`)) return;

  // فك الربط من الطلاب المرتبطين بالمدرس
  const removedName = teachers[idx]?.name;
  students = students.map(s => (s.teacher === removedName ? { ...s, teacher: '' } : s));

  teachers.splice(idx, 1);
  saveData();
  renderTeachersTable();
  fillTeachersSelect('s_teacher');
  fillTeachersSelect('r_teacher');
  renderStudentsTable();
  updateDashboard();
}

/*******************
 * ملء قائمة المدرسين لأي select
 *******************/
function fillTeachersSelect(selectId = 's_teacher') {
  const sel = $(selectId);
  if (!sel) return;
  const opts = ['<option value="">— اختر المدرس —</option>']
    .concat(teachers.map(t => `<option value="${t.name}">${t.name}</option>`));
  sel.innerHTML = opts.join('');
}

/*******************
 * الطلاب
 *******************/
function renderStudentsTable() {
  const search = ($('s_search')?.value || '').trim().toLowerCase();
  const filtered = students.filter(s =>
    (s.name || '').toLowerCase().includes(search) ||
    (s.code || '').toLowerCase().includes(search)
  );

  const rows = filtered.map(s => {
    const idx = students.indexOf(s);
    return `
      <tr>
        <td>${s.name || ''}</td>
        <td>${s.code || ''}</td>
        <td>${s.level || ''}</td>
        <td>${s.subject || ''}</td>
        <td>${s.teacher || ''}</td>
        <td>${dateOnly(s.paymentDate) || ''}</td>
        <td>${fmt(s.amount)}</td>
        <td>${(s.centerShare ?? 50)}%</td>
        <td class="actions">
          <button onclick="editStudent(${idx})">✏️ تعديل</button>
          <button onclick="deleteStudent(${idx})">🗑️ حذف</button>
        </td>
      </tr>
    `;
  }).join('');

  $('studentsTable').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>الاسم</th><th>الكود</th><th>المرحلة</th><th>المادة</th>
          <th>المدرس</th><th>تاريخ الدفع</th><th>المبلغ</th><th>نسبة السنتر</th><th>إجراءات</th>
        </tr>
      </thead>
      <tbody>${rows || `<tr><td colspan="9" class="muted">لا توجد بيانات</td></tr>`}</tbody>
    </table>
  `;
}

function openStudentForm() {
  editingStudentIndex = null;
  $('studentFormTitle').textContent = 'إضافة طالب';
  $('s_name').value = '';
  $('s_code').value = '';
  $('s_phone').value = '';
  $('s_level').value = '';
  $('s_subject').value = '';
  fillTeachersSelect('s_teacher');
  $('s_teacher').value = '';
  $('s_paymentDate').value = dateOnly(new Date());
  $('s_amount').value = '';
  $('s_centerShare').value = '50';
  $('studentFormCard').style.display = 'block';
}

function saveStudent() {
  const st = {
    name: $('s_name').value.trim(),
    code: $('s_code').value.trim(),
    phone: $('s_phone').value.trim(),
    level: $('s_level').value.trim(),
    subject: $('s_subject').value.trim(),
    teacher: $('s_teacher').value.trim(),
    paymentDate: dateOnly($('s_paymentDate').value || new Date()),
    amount: toNumber($('s_amount').value),
    centerShare: Math.min(Math.max(toNumber($('s_centerShare').value || 50), 0), 100),
  };

  if (!st.name || !st.code) { alert('من فضلك أدخل اسم الطالب وكوده.'); return; }

  if (editingStudentIndex === null) students.push(st);
  else students[editingStudentIndex] = st;

  saveData();
  $('studentFormCard').style.display = 'none';
  renderStudentsTable();
  updateDashboard();
}

function editStudent(idx) {
  const s = students[idx];
  if (!s) return;
  editingStudentIndex = idx;
  $('studentFormTitle').textContent = 'تعديل طالب';
  $('s_name').value = s.name || '';
  $('s_code').value = s.code || '';
  $('s_phone').value = s.phone || '';
  $('s_level').value = s.level || '';
  $('s_subject').value = s.subject || '';
  fillTeachersSelect('s_teacher');
  $('s_teacher').value = s.teacher || '';
  $('s_paymentDate').value = dateOnly(s.paymentDate) || '';
  $('s_amount').value = s.amount || '';
  $('s_centerShare').value = s.centerShare ?? 50;
  $('studentFormCard').style.display = 'block';
}

function deleteStudent(idx) {
  const name = students[idx]?.name || '';
  if (!confirm(`حذف الطالب "${name}"؟`)) return;
  students.splice(idx, 1);
  saveData();
  renderStudentsTable();
  updateDashboard();
}

/*******************
 * التصدير CSV عام
 *******************/
function toCSV(arr) {
  if (!arr.length) return '';
  const headers = Object.keys(arr[0]);
  const escape = (v) => {
    const s = String(v ?? '');
    if (s.includes('"') || s.includes(',') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = arr.map(o => headers.map(h => escape(o[h])).join(','));
  return headers.join(',') + '\n' + rows.join('\n');
}

function download(name, content, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function exportCSV(type) {
  const data = type === 'students' ? students : teachers;
  if (!data.length) { alert('لا توجد بيانات للتصدير'); return; }
  download(`${type}.csv`, toCSV(data), 'text/csv');
}

function exportAllCSV() {
  let any = false;
  if (students.length) { download('students.csv', toCSV(students), 'text/csv'); any = true; }
  if (teachers.length) { download('teachers.csv', toCSV(teachers), 'text/csv'); any = true; }
  if (!any) alert('لا توجد بيانات للتصدير');
}

/*******************
 * التقارير (فلترة، جداول، ملخص)
 *******************/
function getReportFilteredStudents() {
  const from = $('r_from')?.value || '';
  const to = $('r_to')?.value || '';
  const teacher = ($('r_teacher')?.value || '').trim();
  const subject = ($('r_subject')?.value || '').trim().toLowerCase();

  return students.filter(s => {
    // فحص التاريخ
    if (from || to) {
      if (!inRange(dateOnly(s.paymentDate), from || '', to || '')) return false;
    }
    if (teacher && s.teacher !== teacher) return false;
    if (subject && !(String(s.subject || '').toLowerCase().includes(subject))) return false;
    return true;
  });
}

function renderReports() {
  const filtered = getReportFilteredStudents();

  // جدول المعاملات
  const rows = filtered.map(s => {
    const centerPct = Math.min(Math.max(toNumber(s.centerShare || 50), 0), 100);
    const centerShare = (toNumber(s.amount) * centerPct / 100) || 0;
    const teacherShare = toNumber(s.amount) - centerShare;
    return `
      <tr>
        <td>${dateOnly(s.paymentDate)}</td>
        <td>${s.name || ''}</td>
        <td>${s.code || ''}</td>
        <td>${s.subject || ''}</td>
        <td>${s.teacher || ''}</td>
        <td>${fmt(s.amount)}</td>
        <td>${centerPct}%</td>
        <td>${fmt(centerShare)}</td>
        <td>${fmt(teacherShare)}</td>
      </tr>
    `;
  }).join('');

  $('reportsTable').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>تاريخ</th><th>طالب</th><th>كود</th><th>المادة</th><th>المدرس</th>
          <th>المبلغ</th><th>نسبة السنتر</th><th>نصيب السنتر</th><th>نصيب المدرس</th>
        </tr>
      </thead>
      <tbody>${rows || `<tr><td colspan="9" class="muted">لا توجد معاملات للفترة</td></tr>`}</tbody>
    </table>
  `;

  // ملخص حسابي
  let total = 0, centerTotal = 0, teacherTotal = 0;
  filtered.forEach(s => {
    const amt = toNumber(s.amount);
    const cPct = Math.min(Math.max(toNumber(s.centerShare || 50), 0), 100);
    const c = amt * cPct / 100;
    total += amt;
    centerTotal += c;
    teacherTotal += (amt - c);
  });

  $('reportTotal').textContent = fmt(total);
  $('reportCenter').textContent = fmt(centerTotal);
  $('reportTeachers').textContent = fmt(teacherTotal);
  $('reportCount').textContent = filtered.length;

  renderTeacherSummary(filtered);
  renderSubjectSummary(filtered);
}

function renderTeacherSummary(filtered) {
  const map = {};
  filtered.forEach(s => {
    const name = s.teacher || 'غير معين';
    if (!map[name]) map[name] = { amount: 0, center: 0, teacher: 0 };
    const amt = toNumber(s.amount);
    const cPct = Math.min(Math.max(toNumber(s.centerShare || 50), 0), 100);
    const c = amt * cPct / 100;
    map[name].amount += amt;
    map[name].center += c;
    map[name].teacher += (amt - c);
  });

  const rows = Object.keys(map).map(name => {
    const v = map[name];
    return `<tr>
      <td>${name}</td>
      <td>${fmt(v.amount)}</td>
      <td>${fmt(v.center)}</td>
      <td>${fmt(v.teacher)}</td>
    </tr>`;
  }).join('');

  $('teacherSummaryTable').innerHTML = `
    <table>
      <thead><tr><th>المدرس</th><th>الإجمالي</th><th>نصيب السنتر</th><th>نصيب المدرس</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="muted">لا توجد بيانات</td></tr>`}</tbody>
    </table>
  `;
}

function renderSubjectSummary(filtered) {
  const map = {};
  filtered.forEach(s => {
    const name = s.subject || 'غير محدد';
    if (!map[name]) map[name] = { amount: 0, count: 0 };
    const amt = toNumber(s.amount);
    map[name].amount += amt;
    map[name].count += 1;
  });

  const rows = Object.keys(map).map(name => {
    const v = map[name];
    return `<tr>
      <td>${name}</td>
      <td>${fmt(v.amount)}</td>
      <td>${v.count}</td>
    </tr>`;
  }).join('');

  $('subjectSummaryTable').innerHTML = `
    <table>
      <thead><tr><th>المادة</th><th>الإجمالي</th><th>عدد الدفعات</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="3" class="muted">لا توجد بيانات</td></tr>`}</tbody>
    </table>
  `;
}

function exportReportCSV() {
  const filtered = getReportFilteredStudents();
  if (!filtered.length) { alert('لا توجد بيانات للتصدير'); return; }

  // نحول كل عنصر لصف CSV بخصائص واضحة
  const csvArray = filtered.map(s => ({
    date: dateOnly(s.paymentDate),
    student: s.name,
    code: s.code,
    subject: s.subject,
    teacher: s.teacher,
    amount: s.amount,
    centerSharePct: s.centerShare,
    centerShareAmount: (toNumber(s.amount) * (toNumber(s.centerShare || 50)/100)).toFixed(2),
    teacherShareAmount: (toNumber(s.amount) - (toNumber(s.amount) * (toNumber(s.centerShare || 50)/100))).toFixed(2)
  }));

  download('report.csv', toCSV(csvArray), 'text/csv');
}

/*******************
 * تهيئة أولية و event listeners
 *******************/
window.addEventListener('load', () => {
  // جبنا الداتا
  loadData();

  // رندر التابات والصفحات
  renderTabs();
  fillTeachersSelect('s_teacher');
  fillTeachersSelect('r_teacher');
  renderStudentsTable();
  renderTeachersTable();
  showTab('dashboard');

  // أزرار فلترة التقارير
  $('r_apply')?.addEventListener('click', () => renderReports());
  $('r_reset')?.addEventListener('click', () => {
    $('r_from').value = '';
    $('r_to').value = '';
    $('r_teacher').value = '';
    $('r_subject').value = '';
    renderReports();
  });
  $('r_export')?.addEventListener('click', () => exportReportCSV());

  // Enter في النماذج يحفظ
  $('studentFormCard')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveStudent(); }
  });
  $('teacherFormCard')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); saveTeacher(); }
  });
});


if(localStorage.getItem("loggedIn") !== "true"){
  window.location.href = "login.html";
}

function logout(){
  localStorage.setItem("loggedIn", "false");
  window.location.href = "login.html";
}



