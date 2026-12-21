/* Demo mode for previewing the pages without Google.
   It runs the real Code.gs in the browser, with a pretend Google Sheet and
   Calendar saved in this browser only. The real site never loads this file. */
(function () {
  var P = 'tutoringDemo:';
  function load(k, d) { try { var v = localStorage.getItem(P + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} }

  function Sheet(name) { this.name = name; }
  Sheet.prototype.data = function () { return load('sheet:' + this.name, []); };
  Sheet.prototype.getDataRange = function () {
    var d = this.data();
    return { getValues: function () { return d.length ? d : [['']]; } };
  };
  Sheet.prototype.clearContents = function () { save('sheet:' + this.name, []); return this; };
  Sheet.prototype.setFrozenRows = function () {};
  Sheet.prototype.getRange = function (r, c) {
    var sh = this;
    return {
      setNumberFormat: function () { return this; },
      setValues: function (vals) {
        var d = sh.data();
        vals.forEach(function (row, i) {
          d[r - 1 + i] = d[r - 1 + i] || [];
          row.forEach(function (v, j) { d[r - 1 + i][c - 1 + j] = v; });
        });
        save('sheet:' + sh.name, d);
        return this;
      }
    };
  };

  window.SpreadsheetApp = {
    getActiveSpreadsheet: function () {
      return {
        getSheetByName: function (n) { return load('sheet:' + n, null) ? new Sheet(n) : null; },
        insertSheet: function (n) { save('sheet:' + n, []); return new Sheet(n); },
        getUrl: function () { return ''; }
      };
    }
  };

  window.CalendarApp = {
    getCalendarById: function () {
      function ev(id) {
        return {
          getId: function () { return id; },
          setTitle: function (t) { var e = load('events', {}); e[id].title = t; save('events', e); },
          setDescription: function (t) { var e = load('events', {}); e[id].description = t; save('events', e); },
          deleteEvent: function () { var e = load('events', {}); delete e[id]; save('events', e); }
        };
      }
      return {
        getName: function () { return 'Demo calendar'; },
        createEvent: function (title, start, end, opt) {
          var e = load('events', {});
          var id = 'demo-' + Math.random().toString(36).slice(2, 10) + '@google.com';
          e[id] = { title: title, start: start.toISOString(), end: end.toISOString(), description: opt.description, location: opt.location };
          save('events', e);
          return ev(id);
        },
        getEventById: function (id) { return load('events', {})[id] ? ev(id) : null; }
      };
    }
  };

  function parts(d, tz) {
    var o = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return o;
  }
  window.Utilities = {
    formatDate: function (d, tz, f) {
      var p = parts(d, tz);
      return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute);
    },
    parseDate: function (s, tz) {
      var m = s.match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)/).slice(1).map(Number);
      var guess = Date.UTC(m[0], m[1] - 1, m[2], m[3], m[4]);
      var p = parts(new Date(guess), tz);
      var asUtc = Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute);
      return new Date(guess - (asUtc - guess));
    },
    getUuid: function () { return 'xxxxxxxx-xxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); }
  };
  window.MailApp = { sendEmail: function (to, subject, body) { var m = load('emails', []); m.push({ to: to, subject: subject, body: body }); save('emails', m); } };
  window.ScriptApp = { getProjectTriggers: function () { return []; } };
  window.LockService = { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } };
  window.Logger = { log: function (x) { console.log(x); } };

  window.__demoCall = function (name, args) {
    return new Promise(function (res, rej) {
      setTimeout(function () {
        try {
          var r = window[name].apply(null, args);
          res(r === undefined ? r : JSON.parse(JSON.stringify(r)));
        } catch (e) { rej(e); }
      }, 200);
    });
  };

  window.__demoReady = fetch('Code.gs').then(function (r) { return r.text(); }).then(function (code) {
    var s = document.createElement('script');
    s.textContent = code;
    document.head.appendChild(s);
    window.ADMIN_PASSWORD = 'demo';
    if (!load('sheet:Tutors', null)) {
      write_('Tutors', [
        { name: 'Maya Chen', grade: '6', periods: 'All', active: 'TRUE' },
        { name: 'Leo Park', grade: '6', periods: 'All', active: 'TRUE' },
        { name: 'Sofia Rossi', grade: '7', periods: 'All', active: 'TRUE' },
        { name: 'Ethan Brooks', grade: '8', periods: 'All', active: 'TRUE' },
        { name: 'Nora Kim', grade: '8', periods: 'All', active: 'TRUE' },
        { name: 'Owen Diaz', grade: 'Algebra', periods: 'All', active: 'TRUE' },
        { name: 'Ruby Patel', grade: 'Algebra', periods: '4, 5, 6', active: 'TRUE' }
      ]);
    }
    if (!load('sheet:Appointments', null)) {
      // A few past sessions so the Students, Tutor Hours and Raffle tabs have something to show.
      var past = [], d = today_();
      while (past.length < 12) { d = addDays_(d, -1); var w = weekday_(d); if (w && w !== 6) past.push(d); }
      var seed = [
        ['Jane', 'Doe', '7', 5, ['Sofia Rossi', 'Ethan Brooks', 'Owen Diaz', 'Nora Kim', 'Sofia Rossi'], 'Solving equations'],
        ['Marcus', 'Lee', 'Algebra', 4, ['Owen Diaz', 'Ruby Patel', 'Owen Diaz'], 'Slope and graphing lines'],
        ['Priya', 'Shah', '6', 6, ['Maya Chen', 'Leo Park'], 'Dividing fractions'],
        ['Tom', 'Vega', '8', 7, ['Nora Kim', 'Ethan Brooks', 'Nora Kim', 'Ethan Brooks'], 'Pythagorean theorem']
      ];
      var rows = [], n = 0;
      seed.forEach(function (st) {
        st[4].forEach(function (tutor, i) {
          rows.push({ id: 'seed' + (n++), date: past[(i * 2 + n) % past.length], period: st[3], grade: st[2], first: st[0], last: st[1],
                      topic: st[5], tutor: tutor, signedUp: past[past.length - 1] + ' 08:00', eventId: 'demo', attended: '' });
        });
      });
      write_('Appointments', rows);
    }
    var bar = document.getElementById('demoBar');
    if (bar) {
      bar.className = 'demo';
      bar.innerHTML = 'Preview only: sign-ups here are saved in this browser, not in Google. Admin passcode: <b>demo</b> <button type="button">Reset preview</button>';
      bar.querySelector('button').addEventListener('click', function () {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf(P) === 0) localStorage.removeItem(k); });
        try { sessionStorage.removeItem('tutorAdminPw'); } catch (e) {}
        location.reload();
      });
    }
  });
})();
