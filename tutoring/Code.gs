/****************************************************************
 * Lunch Math Tutoring Sign-up
 * Google Apps Script web app, attached to a Google Sheet.
 * Setup steps are in SETUP.md.
 ****************************************************************/

// ===== Change these to fit your school =====
var SCHOOL_NAME = 'Robert Frost Middle School';
var CALENDAR_ID = 'lotitoschuh.a@deerparkschools.org';   // Google Calendar that gets every appointment
var CONTACT_EMAIL = 'lotitoschuh.a@deerparkschools.org'; // shown to students under "Questions?"
var ADMIN_PASSWORD = 'change-this-passcode';             // passcode for the admin page
var LOCATION = 'Library';
var TIME_ZONE = 'America/New_York';
// Student groups. Students pick one of these when they sign up.
var GRADES = ['6', '7', '8', 'Algebra'];
var GRADE_LABELS = { '6': '6th grade', '7': '7th grade', '8': '8th grade', 'Algebra': 'Algebra' };
// Which students each kind of tutor can work with (tutor's group: student groups).
var CAN_TUTOR = {
  '6': ['6'],
  '7': ['7'],
  '8': ['8', '7'],
  'Algebra': ['Algebra', '7']
};
var PERIODS = [
  { period: 4, start: '10:20', end: '11:00' },
  { period: 5, start: '11:03', end: '11:43' },
  { period: 6, start: '11:46', end: '12:26' },
  { period: 7, start: '12:29', end: '13:09' },
  { period: 8, start: '13:12', end: '13:52' }
];
var DEFAULT_SPOTS_PER_GRADE = 2; // spots for each group (6th, 7th, 8th, Algebra) in each lunch period (the admin page can change it)
var DEFAULT_DAYS_AHEAD = 10;     // how many school days students can see (the admin page can change it)
var SESSION_MINUTES = 30;        // each tutoring session counts as this many minutes of community service
var MILESTONE_EVERY = 5;         // alert when a student has been tutored 5, 10, 15... times
var NOTIFY_EMAIL = 'lotitoschuh.a@deerparkschools.org'; // gets an email at each milestone ('' for no email)
// ===========================================

var TABLES = {
  Appointments: [['id', 'ID'], ['date', 'Date'], ['period', 'Period'], ['grade', 'Grade'],
                 ['first', 'First Name'], ['last', 'Last Name'], ['topic', 'Working On'],
                 ['tutor', 'Tutor'], ['signedUp', 'Signed Up'], ['eventId', 'Calendar Event ID'],
                 ['attended', 'Attendance']],
  Tutors: [['name', 'Name'], ['grade', 'Grade'], ['periods', 'Lunch Periods'], ['active', 'Active']],
  Settings: [['key', 'Setting'], ['value', 'Value']],
  Milestones: [['student', 'Student'], ['grade', 'Grade'], ['count', 'Sessions'], ['date', 'Reached On'], ['told', 'Teacher Told']],
  'Raffle Draws': [['drawnAt', 'Drawn At'], ['label', 'Raffle'], ['from', 'From'], ['to', 'To'],
                   ['winner', 'Winner'], ['tickets', 'Winner Tickets'], ['total', 'Total Tickets']],
  // These two tabs are filled in automatically every day (and from the admin page) so they can be printed.
  'Tutor Hours': [['name', 'Tutor'], ['grade', 'Grade'], ['sessions', 'Sessions'], ['hours', 'Hours']],
  'Session Log': [['date', 'Date'], ['period', 'Period'], ['student', 'Student'], ['grade', 'Grade'],
                  ['tutor', 'Tutor'], ['minutes', 'Minutes'], ['topic', 'Worked On']]
};

/* ---------- Web app ----------
   The sign-up and admin pages live on the class website (tutoring/index.html and
   tutoring/admin.html). They send requests here. */

function doGet() {
  return ContentService.createTextOutput('The peer tutoring sign-up is running.');
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse(e.postData.contents);
    var fn = API_[req.fn];
    if (!fn) throw new Error('Unknown request.');
    out = { ok: true, result: fn.apply(null, req.args || []) };
  } catch (err) {
    out = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the script editor. It makes the sheet tabs and asks for permission. */
function setup() {
  Object.keys(TABLES).forEach(sheet_);
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'dailyCheck'; });
  if (!has) ScriptApp.newTrigger('dailyCheck').timeBased().everyDays(1).atHour(15).create();
  var cal = cal_();
  Logger.log(cal ? 'Calendar found: ' + cal.getName() : 'Calendar NOT found. Check CALENDAR_ID and calendar sharing.');
}

/* ---------- Student side ---------- */

function getSignupInfo() {
  var settings = settings_();
  var appts = appointments_();
  var spots = spotsPerGrade_(settings);
  var count = {};
  appts.forEach(function (a) {
    var k = a.date + '|' + a.period + '|' + a.grade;
    count[k] = (count[k] || 0) + 1;
  });
  return {
    school: SCHOOL_NAME,
    contactEmail: CONTACT_EMAIL,
    location: LOCATION,
    grades: gradesOut_(),
    spotsPerGrade: spots,
    periods: PERIODS.map(periodOut_),
    dates: offeredDates_(settings).map(function (d) {
      var slots = {};
      PERIODS.forEach(function (p) {
        var open = {};
        GRADES.forEach(function (g) {
          open[g] = Math.max(0, spots - (count[d + '|' + p.period + '|' + g] || 0));
        });
        slots[p.period] = { past: isPast_(d, p.period), open: open };
      });
      return { date: d, label: dateLabel_(d), slots: slots };
    })
  };
}

function signUp(form) {
  form = form || {};
  var first = clean_(form.first, 40);
  var last = clean_(form.last, 40);
  var topic = clean_(form.topic, 300);
  var grade = String(form.grade || '');
  var period = Number(form.period);
  var date = String(form.date || '');
  if (!first || !last) throw new Error('Please type your first and last name.');
  if (GRADES.indexOf(grade) < 0) throw new Error('Please choose your grade.');
  if (!topic) throw new Error('Please tell us what you would like to work on.');
  var p = period_(period);
  if (!p) throw new Error('Please choose your lunch period.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var settings = settings_();
    if (offeredDates_(settings).indexOf(date) < 0) throw new Error('That date is not open for sign-ups. Please pick another date.');
    if (isPast_(date, period)) throw new Error('That lunch period has already started. Please pick another date.');
    var appts = appointments_();
    var taken = appts.filter(function (a) {
      return a.date === date && a.period === period && a.grade === grade;
    }).length;
    if (taken >= spotsPerGrade_(settings)) throw new Error('Sorry, the ' + GRADE_LABELS[grade] + ' spots for that day were just taken. Please pick another date.');
    var who = (first + ' ' + last).toLowerCase();
    var dup = appts.some(function (a) {
      return a.date === date && (a.first + ' ' + a.last).toLowerCase() === who;
    });
    if (dup) throw new Error('You are already signed up for ' + dateLabel_(date) + '. Please pick another date.');

    var appt = {
      id: Utilities.getUuid().slice(0, 8),
      date: date, period: period, grade: grade,
      first: first, last: last, topic: topic,
      tutor: pickTutor_(appts, tutors_(), settings, grade, period, date),
      signedUp: fmt_(new Date(), 'yyyy-MM-dd HH:mm'),
      eventId: ''
    };
    upsertEvent_(appt);
    appts.push(appt);
    saveAppointments_(appts);
    saveSettings_(settings);
    return { first: first, dateLabel: dateLabel_(date), period: periodOut_(p), location: LOCATION, topic: topic };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Admin side ---------- */

function adminLoad(pw) {
  checkAdmin_(pw);
  var milestones = withLock_(function () { return checkMilestones_(appointments_()); });
  var settings = settings_();
  var cal = cal_();
  var url = '';
  try { url = SpreadsheetApp.getActiveSpreadsheet().getUrl(); } catch (e) {}
  return {
    school: SCHOOL_NAME,
    grades: gradesOut_(),
    canTutor: CAN_TUTOR,
    periods: PERIODS.map(periodOut_),
    today: today_(),
    tutors: tutors_(),
    appointments: appointments_().map(function (a) {
      a.dateLabel = dateLabel_(a.date);
      a.done = isDone_(a);
      a.over = isOver_(a);
      return a;
    }),
    milestones: milestones,
    milestoneEvery: MILESTONE_EVERY,
    sessionMinutes: SESSION_MINUTES,
    notifyEmail: NOTIFY_EMAIL,
    draws: read_('Raffle Draws').reverse(),
    settings: {
      closedDates: closedDates_(settings),
      daysAhead: daysAhead_(settings),
      spotsPerGrade: spotsPerGrade_(settings)
    },
    calendarOk: !!cal,
    calendarId: CALENDAR_ID,
    sheetUrl: url
  };
}

function adminSaveTutors(pw, list) {
  checkAdmin_(pw);
  var seen = {};
  var rows = [];
  (list || []).forEach(function (t) {
    var name = clean_(t.name, 60);
    var grade = normGrade_(t.grade);
    if (!name) return;
    if (GRADES.indexOf(grade) < 0) throw new Error('Pick a grade for ' + name + '.');
    if (seen[name.toLowerCase()]) throw new Error(name + ' is on the list twice.');
    seen[name.toLowerCase()] = true;
    var periods = (t.periods || []).map(Number).filter(function (n) { return period_(n); });
    if (!periods.length) throw new Error('Check at least one lunch period for ' + name + '.');
    rows.push({
      name: name,
      grade: grade,
      periods: periods.length === PERIODS.length ? 'All' : periods.join(', '),
      active: t.active === false ? 'FALSE' : 'TRUE'
    });
  });
  withLock_(function () { write_('Tutors', rows); });
  return adminLoad(pw);
}

function adminSetTutor(pw, id, tutorName) {
  checkAdmin_(pw);
  withLock_(function () {
    var appts = appointments_();
    var a = find_(appts, id);
    tutorName = String(tutorName || '');
    if (tutorName) {
      var t = tutors_().filter(function (x) { return x.name === tutorName; })[0];
      if (!t) throw new Error('That tutor is not on the tutor list.');
      if (!canTutor_(t, a.grade)) throw new Error(t.name + ' (' + GRADE_LABELS[t.grade] + ') cannot tutor ' + GRADE_LABELS[a.grade] + ' students.');
    }
    a.tutor = tutorName;
    upsertEvent_(a);
    saveAppointments_(appts);
  });
  return adminLoad(pw);
}

function adminCancel(pw, id) {
  checkAdmin_(pw);
  withLock_(function () {
    var appts = appointments_();
    var a = find_(appts, id);
    deleteEvent_(a);
    saveAppointments_(appts.filter(function (x) { return x.id !== id; }));
  });
  return adminLoad(pw);
}

function adminSaveSettings(pw, s) {
  checkAdmin_(pw);
  s = s || {};
  var days = Math.round(Number(s.daysAhead));
  var spots = Math.round(Number(s.spotsPerGrade));
  if (!(days >= 1 && days <= 60)) throw new Error('Days ahead should be a number from 1 to 60.');
  if (!(spots >= 1 && spots <= 20)) throw new Error('Spots per grade should be a number from 1 to 20.');
  var closed = (s.closedDates || []).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
  withLock_(function () {
    var settings = settings_();
    settings['Days ahead'] = String(days);
    settings['Spots per grade'] = String(spots);
    settings['Closed dates'] = closed.join(', ');
    saveSettings_(settings);
  });
  return adminLoad(pw);
}

/** Gives a tutor to every upcoming appointment that has none (in rotation). */
function adminFillUnassigned(pw) {
  checkAdmin_(pw);
  var filled = 0, left = 0;
  withLock_(function () {
    var appts = appointments_();
    var tutors = tutors_();
    var settings = settings_();
    var today = today_();
    appts.forEach(function (a) {
      if (a.tutor || a.date < today) return;
      a.tutor = pickTutor_(appts, tutors, settings, a.grade, a.period, a.date);
      if (a.tutor) { filled++; upsertEvent_(a); } else { left++; }
    });
    saveAppointments_(appts);
    saveSettings_(settings);
  });
  var data = adminLoad(pw);
  data.message = filled + ' appointment' + (filled === 1 ? '' : 's') + ' got a tutor.' +
    (left ? ' ' + left + ' still need one (no free tutor in that grade and period).' : '');
  return data;
}

/** Adds every upcoming appointment that is missing from the calendar, and updates the rest. */
function adminSyncCalendar(pw) {
  checkAdmin_(pw);
  var cal = cal_();
  if (!cal) throw new Error('The calendar could not be opened. Check CALENDAR_ID and that this account can edit it.');
  var ok = 0, bad = 0;
  withLock_(function () {
    var appts = appointments_();
    var today = today_();
    appts.forEach(function (a) {
      if (a.date < today) return;
      if (upsertEvent_(a, cal)) ok++; else bad++;
    });
    saveAppointments_(appts);
  });
  var data = adminLoad(pw);
  data.message = ok + ' upcoming appointment' + (ok === 1 ? ' is' : 's are') + ' on the calendar.' + (bad ? ' ' + bad + ' could not be added.' : '');
  return data;
}

/** Marks a past appointment as a no-show (value 'No-show') or as attended (value ''). */
function adminSetAttendance(pw, id, value) {
  checkAdmin_(pw);
  withLock_(function () {
    var appts = appointments_();
    find_(appts, id).attended = value === 'No-show' ? 'No-show' : '';
    saveAppointments_(appts);
    updateLogSheets_(appts);
  });
  return adminLoad(pw);
}

function adminSetTold(pw, student, count, told) {
  checkAdmin_(pw);
  withLock_(function () {
    var rows = read_('Milestones');
    rows.forEach(function (m) {
      if (m.student.toLowerCase() === String(student).toLowerCase() && Number(m.count) === Number(count)) m.told = told ? 'Yes' : '';
    });
    write_('Milestones', rows);
  });
  return adminLoad(pw);
}

function adminUpdateSheets(pw) {
  checkAdmin_(pw);
  withLock_(function () { updateLogSheets_(appointments_()); });
  var data = adminLoad(pw);
  data.message = 'The Tutor Hours and Session Log tabs in the Google Sheet are up to date.';
  return data;
}

/** Draws a raffle winner. Every completed session from `from` to `to` is one ticket. */
function adminDraw(pw, opts) {
  checkAdmin_(pw);
  opts = opts || {};
  var from = String(opts.from || ''), to = String(opts.to || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) throw new Error('Pick a start date and an end date for the raffle.');
  var label = clean_(opts.label, 60) || ('Raffle ' + from + ' to ' + to);
  var result = withLock_(function () {
    var draws = read_('Raffle Draws');
    var skip = {};
    if (opts.skipWinners) draws.forEach(function (d) { if (d.from === from && d.to === to) skip[d.winner.toLowerCase()] = true; });
    var tickets = raffleTickets_(appointments_(), from, to).filter(function (t) { return !skip[t.name.toLowerCase()]; });
    var pool = [];
    tickets.forEach(function (t) { for (var i = 0; i < t.tickets; i++) pool.push(t); });
    if (!pool.length) throw new Error('There are no tickets for those dates' + (opts.skipWinners ? ' (after leaving out past winners).' : '.'));
    var w = pool[Math.floor(Math.random() * pool.length)];
    draws.push({ drawnAt: fmt_(new Date(), 'yyyy-MM-dd HH:mm'), label: label, from: from, to: to,
                 winner: w.name, tickets: w.tickets, total: pool.length });
    write_('Raffle Draws', draws);
    return { winner: w.name, grade: w.grade, tickets: w.tickets, total: pool.length,
             names: tickets.map(function (t) { return t.name; }) };
  });
  var data = adminLoad(pw);
  data.draw = result;
  return data;
}

/** Runs every afternoon (set up by setup()): milestone emails and the printable log tabs. */
function dailyCheck() {
  withLock_(function () {
    var appts = appointments_();
    checkMilestones_(appts);
    updateLogSheets_(appts);
  });
}

/* ---------- Logs, milestones and raffle ---------- */

function isOver_(a) {
  var today = today_();
  return a.date < today || (a.date === today && nowTime_() >= period_(a.period).end);
}

function isDone_(a) { return a.attended !== 'No-show' && isOver_(a); }

function studentName_(a) { return a.first + ' ' + a.last; }

/** Records each student who has reached 5, 10, 15... sessions, and emails about new ones. */
function checkMilestones_(appts) {
  var rows = read_('Milestones');
  var have = {};
  rows.forEach(function (m) { have[m.student.toLowerCase() + '|' + Number(m.count)] = true; });
  var counts = {};
  appts.forEach(function (a) {
    if (!isDone_(a)) return;
    var k = studentName_(a).toLowerCase();
    counts[k] = counts[k] || { name: studentName_(a), grade: a.grade, n: 0 };
    counts[k].n++;
    counts[k].grade = a.grade;
  });
  var fresh = [];
  Object.keys(counts).forEach(function (k) {
    var c = counts[k];
    for (var m = MILESTONE_EVERY; m <= c.n; m += MILESTONE_EVERY) {
      if (have[k + '|' + m]) continue;
      var row = { student: c.name, grade: c.grade, count: m, date: today_(), told: '' };
      rows.push(row);
      fresh.push(row);
    }
  });
  if (fresh.length) {
    write_('Milestones', rows);
    if (NOTIFY_EMAIL) {
      try {
        MailApp.sendEmail(NOTIFY_EMAIL,
          'Math tutoring: ' + fresh.length + ' student' + (fresh.length === 1 ? '' : 's') + ' reached a tutoring milestone',
          'These students have now been tutored ' + MILESTONE_EVERY + ' (or more) times. You can let their teachers know about a homework pass or extra credit.\n\n' +
          fresh.map(function (r) { return '- ' + r.student + ' (' + GRADE_LABELS[r.grade] + '): ' + r.count + ' sessions'; }).join('\n') +
          '\n\nMark them as "Teacher told" on the admin page, Students tab.');
      } catch (e) { console.log('Email error: ' + e); }
    }
  }
  return rows.map(function (m) {
    return { student: m.student, grade: normGrade_(m.grade), count: Number(m.count), date: m.date, told: m.told === 'Yes' };
  });
}

function raffleTickets_(appts, from, to) {
  var by = {};
  appts.forEach(function (a) {
    if (!isDone_(a) || a.date < from || a.date > to) return;
    var k = studentName_(a).toLowerCase();
    by[k] = by[k] || { name: studentName_(a), grade: a.grade, tickets: 0 };
    by[k].tickets++;
  });
  return Object.keys(by).map(function (k) { return by[k]; });
}

function updateLogSheets_(appts) {
  var tutors = {};
  tutors_().forEach(function (t) { tutors[t.name.toLowerCase()] = { name: t.name, grade: t.grade, sessions: 0 }; });
  var log = [];
  appts.forEach(function (a) {
    if (!isDone_(a) || !a.tutor) return;
    var k = a.tutor.toLowerCase();
    tutors[k] = tutors[k] || { name: a.tutor, grade: '', sessions: 0 };
    tutors[k].sessions++;
    log.push({ date: a.date, period: a.period, student: studentName_(a), grade: GRADE_LABELS[a.grade] || a.grade,
               tutor: a.tutor, minutes: SESSION_MINUTES, topic: a.topic });
  });
  write_('Tutor Hours', Object.keys(tutors).map(function (k) {
    var t = tutors[k];
    return { name: t.name, grade: GRADE_LABELS[t.grade] || t.grade, sessions: t.sessions, hours: t.sessions * SESSION_MINUTES / 60 };
  }).sort(function (x, y) { return x.name < y.name ? -1 : 1; }));
  write_('Session Log', log);
}

/* ---------- Tutor rotation ---------- */

function pickTutor_(appts, tutors, settings, grade, period, date) {
  var list = tutors.filter(function (t) {
    return t.active && canTutor_(t, grade) && t.periods.indexOf(period) >= 0;
  });
  if (!list.length) return '';
  var busy = {};
  appts.forEach(function (a) {
    if (a.date === date && a.period === period && a.tutor) busy[a.tutor.toLowerCase()] = true;
  });
  var key = 'Last tutor, ' + GRADE_LABELS[grade];
  var last = String(settings[key] || '').toLowerCase();
  var start = 0;
  list.forEach(function (t, i) { if (t.name.toLowerCase() === last) start = i + 1; });
  for (var i = 0; i < list.length; i++) {
    var t = list[(start + i) % list.length];
    if (!busy[t.name.toLowerCase()]) {
      settings[key] = t.name;
      return t.name;
    }
  }
  return '';
}

/* ---------- Google Calendar ---------- */

function cal_() {
  try { return CalendarApp.getCalendarById(CALENDAR_ID); } catch (e) { return null; }
}

function eventTitle_(a) {
  return 'Math tutoring P' + a.period + ' (' + GRADE_LABELS[a.grade] + '): ' + a.first + ' ' + a.last +
    (a.tutor ? ' with ' + a.tutor : '');
}

function eventDescription_(a) {
  var p = period_(a.period);
  return 'Student: ' + a.first + ' ' + a.last + '\n' +
    'Grade: ' + GRADE_LABELS[a.grade] + '\n' +
    'Lunch period: ' + a.period + ' (' + timeLabel_(p.start) + ' to ' + timeLabel_(p.end) + ')\n' +
    'Tutor: ' + (a.tutor || 'not assigned yet') + '\n' +
    'Wants to work on: ' + a.topic;
}

function upsertEvent_(a, cal) {
  cal = cal || cal_();
  if (!cal) return false;
  try {
    var ev = a.eventId ? cal.getEventById(a.eventId) : null;
    if (ev) {
      ev.setTitle(eventTitle_(a));
      ev.setDescription(eventDescription_(a));
    } else {
      var p = period_(a.period);
      ev = cal.createEvent(eventTitle_(a), instant_(a.date, p.start), instant_(a.date, p.end),
        { description: eventDescription_(a), location: LOCATION });
      a.eventId = ev.getId();
    }
    return true;
  } catch (e) {
    console.log('Calendar error: ' + e);
    return false;
  }
}

function deleteEvent_(a) {
  if (!a.eventId) return;
  try {
    var cal = cal_();
    var ev = cal && cal.getEventById(a.eventId);
    if (ev) ev.deleteEvent();
  } catch (e) {
    console.log('Calendar error: ' + e);
  }
}

/* ---------- Data (Google Sheet tabs) ---------- */

function appointments_() {
  return read_('Appointments').map(function (a) {
    a.period = Number(a.period);
    a.grade = normGrade_(a.grade);
    return a;
  }).sort(function (x, y) {
    return x.date < y.date ? -1 : x.date > y.date ? 1 : (x.period - y.period) || (GRADES.indexOf(x.grade) - GRADES.indexOf(y.grade)) || (x.signedUp < y.signedUp ? -1 : 1);
  });
}

function saveAppointments_(appts) { write_('Appointments', appts); }

function tutors_() {
  return read_('Tutors').map(function (t) {
    var nums = (String(t.periods).match(/\d+/g) || []).map(Number).filter(function (n) { return period_(n); });
    return {
      name: t.name,
      grade: normGrade_(t.grade),
      periods: nums.length ? nums : PERIODS.map(function (p) { return p.period; }),
      active: !/^(false|no|n|0)$/i.test(String(t.active).trim())
    };
  }).filter(function (t) { return t.name; });
}

function settings_() {
  var o = {};
  read_('Settings').forEach(function (r) { if (r.key) o[r.key] = r.value; });
  return o;
}

function saveSettings_(o) {
  write_('Settings', Object.keys(o).map(function (k) { return { key: k, value: o[k] }; }));
}

function closedDates_(s) {
  return String(s['Closed dates'] || '').split(/[,\s]+/).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); });
}
function daysAhead_(s) { return Number(s['Days ahead']) || DEFAULT_DAYS_AHEAD; }
function spotsPerGrade_(s) { return Number(s['Spots per grade']) || DEFAULT_SPOTS_PER_GRADE; }

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    var f = TABLES[name];
    sh.getRange(1, 1, 1, f.length).setValues([f.map(function (x) { return x[1]; })]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function read_(name) {
  var f = TABLES[name];
  var vals = sheet_(name).getDataRange().getValues();
  if (vals.length < 2) return [];
  var head = vals[0].map(function (h) { return String(h).trim(); });
  var idx = f.map(function (x) { return head.indexOf(x[1]); });
  return vals.slice(1).filter(function (r) {
    return r.some(function (c) { return String(c).trim() !== ''; });
  }).map(function (r) {
    var o = {};
    f.forEach(function (x, i) {
      var v = idx[i] >= 0 ? r[idx[i]] : '';
      if (v instanceof Date) v = fmt_(v, x[0] === 'date' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
      o[x[0]] = v === null || v === undefined ? '' : String(v).trim();
    });
    return o;
  });
}

function write_(name, rows) {
  var f = TABLES[name];
  var sh = sheet_(name);
  var data = [f.map(function (x) { return x[1]; })].concat(rows.map(function (o) {
    return f.map(function (x) { return o[x[0]] === undefined || o[x[0]] === null ? '' : String(o[x[0]]); });
  }));
  sh.clearContents();
  var range = sh.getRange(1, 1, data.length, f.length);
  range.setNumberFormat('@'); // keep dates and numbers as plain text
  range.setValues(data);
}

/* ---------- Helpers ---------- */

function checkAdmin_(pw) {
  if (String(pw || '') !== String(ADMIN_PASSWORD)) throw new Error('That passcode is not right.');
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function find_(appts, id) {
  var a = appts.filter(function (x) { return x.id === id; })[0];
  if (!a) throw new Error('That appointment was not found. It may have been canceled.');
  return a;
}

function clean_(s, max) {
  return String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function normGrade_(g) {
  var s = String(g || '').trim();
  if (/alg/i.test(s)) return 'Algebra';
  var m = s.match(/\d+/);
  return m ? m[0] : s;
}

function canTutor_(tutor, studentGrade) {
  return (CAN_TUTOR[tutor.grade] || []).indexOf(studentGrade) >= 0;
}

function gradesOut_() {
  return GRADES.map(function (g) { return { id: g, label: GRADE_LABELS[g] }; });
}

function period_(n) {
  return PERIODS.filter(function (p) { return p.period === Number(n); })[0];
}

function periodOut_(p) {
  return { period: p.period, start: p.start, end: p.end, label: timeLabel_(p.start) + ' – ' + timeLabel_(p.end) };
}

function offeredDates_(settings) {
  var closed = closedDates_(settings);
  var want = daysAhead_(settings);
  var out = [];
  var d = today_();
  for (var i = 0; i < 90 && out.length < want; i++) {
    var wd = weekday_(d);
    if (wd !== 0 && wd !== 6 && closed.indexOf(d) < 0) out.push(d);
    d = addDays_(d, 1);
  }
  return out;
}

function isPast_(date, period) {
  var today = today_();
  if (date < today) return true;
  return date === today && nowTime_() >= period_(period).start;
}

function fmt_(d, f) { return Utilities.formatDate(d, TIME_ZONE, f); }
function today_() { return fmt_(new Date(), 'yyyy-MM-dd'); }
function nowTime_() { return fmt_(new Date(), 'HH:mm'); }
function instant_(date, hhmm) { return Utilities.parseDate(date + ' ' + hhmm, TIME_ZONE, 'yyyy-MM-dd HH:mm'); }
function pad_(n) { return (n < 10 ? '0' : '') + n; }

function utcDate_(s) {
  var p = s.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2]));
}
function weekday_(s) { return utcDate_(s).getUTCDay(); }
function addDays_(s, n) {
  var d = utcDate_(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.getUTCFullYear() + '-' + pad_(d.getUTCMonth() + 1) + '-' + pad_(d.getUTCDate());
}
function dateLabel_(s) {
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var d = utcDate_(s);
  return days[d.getUTCDay()] + ', ' + months[d.getUTCMonth()] + ' ' + d.getUTCDate();
}
function timeLabel_(hhmm) {
  var p = hhmm.split(':').map(Number);
  var h = p[0] % 12 || 12;
  return h + ':' + pad_(p[1]) + (p[0] < 12 ? ' AM' : ' PM');
}

/* The only functions the web pages can call. */
var API_ = {
  getSignupInfo: getSignupInfo,
  signUp: signUp,
  adminLoad: adminLoad,
  adminSaveTutors: adminSaveTutors,
  adminSetTutor: adminSetTutor,
  adminCancel: adminCancel,
  adminSaveSettings: adminSaveSettings,
  adminFillUnassigned: adminFillUnassigned,
  adminSyncCalendar: adminSyncCalendar,
  adminSetAttendance: adminSetAttendance,
  adminSetTold: adminSetTold,
  adminUpdateSheets: adminUpdateSheets,
  adminDraw: adminDraw
};
