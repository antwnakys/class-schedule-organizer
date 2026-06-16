// ---------- Theme toggle (persisted) ----------
const themeToggle = document.getElementById('themeToggle');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'light' ? '☀️' : '🌙';
  localStorage.setItem('scheduleTheme', theme);
}

applyTheme(localStorage.getItem('scheduleTheme') || 'dark');

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
});

// ---------- Helpers ----------
function showResult(el, html, type) {
  el.innerHTML = html;
  el.className = 'result show ' + type;
}

// Days of the week. `ics` is the iCalendar BYDAY code; `js` is JS getDay() (0 = Sun).
const DAYS = [
  { label: 'Mon', ics: 'MO', js: 1 },
  { label: 'Tue', ics: 'TU', js: 2 },
  { label: 'Wed', ics: 'WE', js: 3 },
  { label: 'Thu', ics: 'TH', js: 4 },
  { label: 'Fri', ics: 'FR', js: 5 },
  { label: 'Sat', ics: 'SA', js: 6 },
  { label: 'Sun', ics: 'SU', js: 0 }
];

const STORAGE_KEY = 'classScheduleState';
const classList = document.getElementById('classList');

// ---------- A class card ----------
function addClass(data = {}) {
  const card = document.createElement('div');
  card.className = 'class-card';

  const dayPills = DAYS.map(d =>
    `<span class="day-pill ${(data.days || []).includes(d.ics) ? 'on' : ''}" data-day="${d.ics}">${d.label}</span>`
  ).join('');

  card.innerHTML = `
    <button class="remove" title="Remove class">×</button>
    <div class="class-grid">
      <div class="field full" style="margin:0">
        <label>Class name</label>
        <input type="text" class="c-name" placeholder="e.g. Calculus I" value="${data.name || ''}" />
      </div>
      <div class="field" style="margin:0">
        <label>Location</label>
        <input type="text" class="c-location" placeholder="e.g. Hall B, Room 204" value="${data.location || ''}" />
      </div>
      <div class="field" style="margin:0">
        <label>Instructor (optional)</label>
        <input type="text" class="c-instructor" placeholder="e.g. Dr. Smith" value="${data.instructor || ''}" />
      </div>
      <div class="field" style="margin:0">
        <label>Start time</label>
        <input type="time" class="c-start" value="${data.start || ''}" />
      </div>
      <div class="field" style="margin:0">
        <label>End time</label>
        <input type="time" class="c-end" value="${data.end || ''}" />
      </div>
      <div class="field full" style="margin:0">
        <label>Days</label>
        <div class="days">${dayPills}</div>
      </div>
    </div>`;

  card.querySelector('.remove').addEventListener('click', () => { card.remove(); saveState(); });
  card.querySelectorAll('input').forEach(i => i.addEventListener('input', saveState));
  card.querySelectorAll('.day-pill').forEach(p =>
    p.addEventListener('click', () => { p.classList.toggle('on'); saveState(); }));

  classList.appendChild(card);
}

document.getElementById('addClass').addEventListener('click', () => { addClass(); saveState(); });

// ---------- A break / holiday row ----------
const holidayList = document.getElementById('holidayList');

function addHoliday(data = {}) {
  const row = document.createElement('div');
  row.className = 'holiday-row';
  row.innerHTML = `
    <div class="h-name">
      <label>Name (optional)</label>
      <input type="text" class="h-name-input" placeholder="e.g. Spring break" value="${data.name || ''}" />
    </div>
    <div class="h-from-wrap">
      <label>From</label>
      <input type="date" class="h-from" value="${data.from || ''}" />
    </div>
    <div class="h-to-wrap">
      <label>To (optional)</label>
      <input type="date" class="h-to" value="${data.to || ''}" />
    </div>
    <button class="remove" title="Remove break">×</button>`;

  row.querySelector('.remove').addEventListener('click', () => { row.remove(); saveState(); });
  row.querySelectorAll('input').forEach(i => i.addEventListener('input', saveState));
  holidayList.appendChild(row);
}

document.getElementById('addHoliday').addEventListener('click', () => { addHoliday(); saveState(); });

// ---------- Persistence ----------
function readClasses() {
  return [...classList.querySelectorAll('.class-card')].map(card => ({
    name: card.querySelector('.c-name').value.trim(),
    location: card.querySelector('.c-location').value.trim(),
    instructor: card.querySelector('.c-instructor').value.trim(),
    start: card.querySelector('.c-start').value,
    end: card.querySelector('.c-end').value,
    days: [...card.querySelectorAll('.day-pill.on')].map(p => p.dataset.day)
  }));
}

function readHolidays() {
  return [...holidayList.querySelectorAll('.holiday-row')].map(row => ({
    name: row.querySelector('.h-name-input').value.trim(),
    from: row.querySelector('.h-from').value,
    to: row.querySelector('.h-to').value
  }));
}

function saveState() {
  const state = {
    semesterStart: document.getElementById('semesterStart').value,
    semesterEnd: document.getElementById('semesterEnd').value,
    classes: readClasses(),
    holidays: readHolidays()
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

['semesterStart', 'semesterEnd'].forEach(id =>
  document.getElementById(id).addEventListener('input', saveState));

// ---------- ICS export ----------
// Pad a number to 2 digits.
const pad = n => String(n).padStart(2, '0');

// Format a Date as a floating local date-time: YYYYMMDDTHHMMSS
function fmtLocal(date) {
  return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate()) +
    'T' + pad(date.getHours()) + pad(date.getMinutes()) + '00';
}

// Find the first date on/after `from` whose weekday is in `jsDays`.
function firstOccurrence(from, jsDays) {
  const d = new Date(from);
  for (let i = 0; i < 7; i++) {
    if (jsDays.includes(d.getDay())) return d;
    d.setDate(d.getDate() + 1);
  }
  return from;
}

// Parse a YYYY-MM-DD input into a local Date at midnight.
function parseDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Escape text per RFC 5545 (commas, semicolons, backslashes, newlines).
function esc(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
}

// Expand break/holiday entries into a list of individual local Dates (midnight).
// A blank end date means a single day; a range is inclusive of both ends.
function expandHolidays(holidays) {
  const dates = [];
  holidays.forEach(h => {
    if (!h.from) return;
    const start = parseDate(h.from);
    const end = h.to ? parseDate(h.to) : new Date(start);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d));
    }
  });
  return dates;
}

function buildIcs(semesterStart, semesterEnd, classes, holidays) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Class Schedule Organizer//EN',
    'CALSCALE:GREGORIAN'
  ];

  const skipDates = expandHolidays(holidays || []);

  const startDate = parseDate(semesterStart);
  const end = parseDate(semesterEnd);
  // UNTIL is inclusive; push to end of the final day so the last class is kept.
  end.setHours(23, 59, 59);
  const until = fmtLocal(end);
  const stamp = fmtLocal(new Date());

  classes.forEach((c, idx) => {
    const selected = DAYS.filter(d => c.days.includes(d.ics));
    const jsDays = selected.map(d => d.js);
    const first = firstOccurrence(startDate, jsDays);

    const [sh, sm] = c.start.split(':').map(Number);
    const [eh, em] = c.end.split(':').map(Number);

    const dtStart = new Date(first);
    dtStart.setHours(sh, sm, 0);
    const dtEnd = new Date(first);
    dtEnd.setHours(eh, em, 0);

    const byday = selected.map(d => d.ics).join(',');
    const desc = [c.instructor && ('Instructor: ' + c.instructor)]
      .filter(Boolean).join('\n');

    // Exclude any holiday that lands on a day this class meets, at the class's
    // start time (EXDATE values must match the DTSTART time-of-day).
    const exdates = skipDates
      .filter(d => jsDays.includes(d.getDay()))
      .map(d => {
        const x = new Date(d);
        x.setHours(sh, sm, 0);
        return fmtLocal(x);
      });

    lines.push(
      'BEGIN:VEVENT',
      'UID:class-' + idx + '-' + Date.now() + '@class-schedule-organizer',
      'DTSTAMP:' + stamp,
      'DTSTART:' + fmtLocal(dtStart),
      'DTEND:' + fmtLocal(dtEnd),
      'RRULE:FREQ=WEEKLY;BYDAY=' + byday + ';UNTIL=' + until,
      exdates.length ? 'EXDATE:' + exdates.join(',') : null,
      'SUMMARY:' + esc(c.name),
      c.location ? 'LOCATION:' + esc(c.location) : null,
      desc ? 'DESCRIPTION:' + esc(desc) : null,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  // CRLF line endings per spec; drop the nulls we skipped above.
  return lines.filter(l => l !== null).join('\r\n');
}

document.getElementById('exportIcs').addEventListener('click', () => {
  const result = document.getElementById('exportResult');
  const semesterStart = document.getElementById('semesterStart').value;
  const semesterEnd = document.getElementById('semesterEnd').value;
  const classes = readClasses();

  if (!semesterStart || !semesterEnd) {
    return showResult(result, 'Set both semester start and end dates first.', 'warn');
  }
  if (parseDate(semesterEnd) < parseDate(semesterStart)) {
    return showResult(result, 'The semester end date is before the start date.', 'warn');
  }

  const valid = classes.filter(c => c.name && c.start && c.end && c.days.length);
  if (valid.length === 0) {
    return showResult(result, 'Add at least one class with a name, time, and at least one day.', 'warn');
  }

  const ics = buildIcs(semesterStart, semesterEnd, valid, readHolidays());
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'class-schedule.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  const skipped = classes.length - valid.length;
  const note = skipped > 0
    ? `<br><small style="color:var(--text-dim)">${skipped} incomplete class${skipped === 1 ? '' : 'es'} skipped (missing name, time, or days).</small>`
    : '';
  showResult(result,
    `<span class="big">Calendar exported! 🎉</span>Downloaded <strong>class-schedule.ics</strong> with ${valid.length} class${valid.length === 1 ? '' : 'es'}. Import it into your calendar app.${note}`,
    'good');
});

// ---------- Restore saved state, or seed a starter class ----------
(function init() {
  const saved = loadState();
  if (saved) {
    document.getElementById('semesterStart').value = saved.semesterStart || '';
    document.getElementById('semesterEnd').value = saved.semesterEnd || '';
    (saved.classes && saved.classes.length ? saved.classes : [{}]).forEach(addClass);
    (saved.holidays || []).forEach(addHoliday);
  } else {
    addClass({ name: '', days: ['MO', 'WE', 'FR'] });
  }
})();
