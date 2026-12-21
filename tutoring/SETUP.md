# Peer Tutoring Sign-up: setup

- **Student sign-up page:** `tutoring/index.html` on the class website (the **Peer Tutoring** tab on the home page links to it).
- **Admin page (passcode):** `tutoring/admin.html` on the class website. It is not linked anywhere, so bookmark it.

The pages save everything through a free Google Apps Script attached to a Google Sheet.
The Sheet stores appointments, tutors, milestones, raffle drawings and the tutor hours log,
and the script adds every appointment to the Google Calendar.

Until step 4 is done, both pages run as a **preview**: sign-ups only save in that browser,
and the admin passcode is `demo`.

**Do these steps while signed in to the Google account that owns the tutoring calendar**
(lotitoschuh.a@deerparkschools.org). If someone else sets it up, the calendar owner first shares
the calendar with them with **"Make changes to events"**
(Google Calendar → Settings → the calendar → Share with specific people).

## 1. Make the Sheet and the script
1. Make a new Google Sheet, for example "Peer Tutoring Sign-ups".
2. In the Sheet, click **Extensions → Apps Script**.
3. Delete everything in `Code.gs` and paste in all of [`Code.gs`](Code.gs).
4. At the top of `Code.gs`, change `ADMIN_PASSWORD` to your own passcode.
   You can also change the school name, calendar, contact email, the email that gets the
   5-session alerts (`NOTIFY_EMAIL`) and the period times there.
5. Click the gear (**Project Settings**) and set the time zone to **(GMT-05:00) Eastern Time - New York**.
6. Click **Save** (the disk icon).

## 2. Give permission
1. In the function menu at the top, pick **setup** and click **Run**.
2. Click **Review permissions**, pick your account and click **Allow**.
   (Google asks because the script edits the Sheet and Calendar, sends the milestone emails
   and runs a check every afternoon.)
3. The log at the bottom should say `Calendar found`.

## 3. Publish it
1. Click **Deploy → New deployment**, then the gear next to "Select type" → **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
   (This lets the class website talk to it. Students never see Google, and the admin data
   still needs the passcode.)
3. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

## 4. Connect the website
Put the Web app URL in [`config.js`](config.js) between the quotes:

```js
window.TUTORING_API_URL = 'https://script.google.com/macros/s/.../exec';
```

(Or send the URL to Claude and it will do this step.)

## 5. Add your tutors
Open the admin page, type your passcode, go to **Tutors** and add tutors one at a time
or paste a list (one per line: `Name, grade`). Click **Save tutors**. You can change tutors any time.

## Changing the script later
After pasting in new code, click **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
The URL stays the same.

## How it works
- Each lunch period has 2 spots per grade (6th, 7th, 8th and Algebra) each school day.
  On the admin page you can change the number of spots, how many school days ahead students
  can sign up, and add days with no tutoring.
- Each new sign-up gets the next tutor in rotation who can work with that grade, comes that
  lunch period and isn't already booked that period:
  - 6th grade tutors: 6th graders
  - 7th grade tutors: 7th graders
  - 8th grade tutors: 8th and 7th graders
  - Algebra tutors: Algebra and 7th grade students

  (Change `CAN_TUTOR` at the top of `Code.gs` to change these rules.)
- If no tutor is free, the appointment is "Unassigned". Pick a tutor on the Appointments tab, or
  click **Assign tutors to unassigned appointments** on the Settings tab.
- Changing a tutor updates the calendar event. Canceling deletes it and opens the spot again.
- A session counts as done once its lunch period is over, unless you click **Mark no-show**.
- **Students tab:** sessions per student. When a student reaches 5 (then 10, 15…) sessions they
  show up at the top with a **Teacher told** checkbox, and an email goes to `NOTIFY_EMAIL`.
- **Raffle tab:** pick the quarter's dates. Each session is one ticket with the student's name.
  **Draw a winner** picks a random ticket, and every drawing is saved.
- **Tutor Hours tab:** each session counts as 30 minutes of community service. The Sheet's
  **Tutor Hours** and **Session Log** tabs have the same numbers for printing (updated every afternoon,
  or with the **Update the Google Sheet tabs** button).
