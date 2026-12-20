# Lunch Math Tutoring Sign-up: setup

The site runs as a free Google Apps Script web app attached to a Google Sheet.
The Sheet stores the appointments, tutors and settings, and every appointment
is added to the Google Calendar automatically.

**Do these steps while signed in to the Google account that owns the tutoring
calendar** (lotitoschuh.a@deerparkschools.org). If someone else sets it up, the
calendar owner first shares the calendar with them with
**"Make changes to events"** (Calendar → Settings → the calendar → Share with specific people).

## 1. Make the Sheet and the script
1. Make a new Google Sheet, for example "Math Tutoring Sign-ups".
2. In the Sheet, click **Extensions → Apps Script**.
3. Delete everything in `Code.gs` and paste in all of [`Code.gs`](Code.gs).
4. At the top of `Code.gs`, change `ADMIN_PASSWORD` to your own password.
   (You can also change the school name, calendar, contact email and period times there.)
5. Click **+ → HTML**, name the file `index` and paste in all of [`index.html`](index.html).
6. Click **+ → HTML** again, name it `admin` and paste in all of [`admin.html`](admin.html).
7. Click the gear (**Project Settings**) and set the time zone to **(GMT-05:00) Eastern Time - New York**.
8. Click **Save**.

## 2. Give permission
1. In the function menu at the top, pick **setup** and click **Run**.
2. Click **Review permissions**, pick your account and click **Allow**.
   (Google asks because the script edits your Sheet and Calendar.)
3. The log at the bottom should say `Calendar found`. The Sheet now has
   Appointments, Tutors and Settings tabs.

## 3. Publish it
1. Click **Deploy → New deployment**, then the gear next to "Select type" → **Web app**.
2. Execute as: **Me**. Who has access: **Anyone within deerparkschools.org**
   (students sign in with their school Google accounts).
3. Click **Deploy** and copy the **Web app URL**.

- **Student sign-up page:** the Web app URL.
- **Admin page:** the Web app URL with `?page=admin` added to the end.

Post the student link in Google Classroom or on a Google Site. (On a Google Site,
use Insert → Embed → By URL, or just a button that links to it.)

## 4. Add your tutors
Open the admin page, sign in with your password, go to the **Tutors** tab and
add tutors one at a time or paste a list (one per line: `Name, grade`).
Click **Save tutors**. You can come back and change tutors any time.

## Making changes later
After you paste in new code, click **Deploy → Manage deployments → ✏️ Edit →
Version: New version → Deploy**. The links stay the same.

## How it works
- Each lunch period has 2 spots per grade (6th, 7th, 8th and Algebra) each school day.
  The admin page can change the number of spots, how many school days ahead
  students can sign up, and days with no tutoring.
- Each new sign-up gets the next tutor in rotation who can work with that grade,
  comes that lunch period and isn't already booked that period:
  - 6th grade tutors: 6th graders
  - 7th grade tutors: 7th graders
  - 8th grade tutors: 8th and 7th graders
  - Algebra tutors: Algebra and 7th grade students
  (Change `CAN_TUTOR` at the top of `Code.gs` to change these rules.)
- If no tutor is free, the appointment is saved as "Unassigned". Pick a tutor on
  the admin page, or click **Assign tutors to unassigned appointments**.
- Changing a tutor on the admin page updates the calendar event. Canceling an
  appointment deletes the event and opens the spot again.
