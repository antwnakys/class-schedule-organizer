# 📅 Class Schedule Organizer

A clean, dependency-free web app that turns your university class schedule into a calendar you can import anywhere.

- Add each class with its **meeting days, times, location, and instructor**.
- Mark **breaks & holidays** (single days or ranges like spring break) to skip.
- Set your **semester date range** and **export the whole schedule as a `.ics` calendar file**.
- Import the file into **Google Calendar**, **Apple Calendar**, or **Outlook** — each class becomes a weekly recurring event for the full semester, with holidays automatically excluded.

Includes a **light/dark mode toggle** and **automatic saving** — your entries and theme are remembered in your browser between visits (via `localStorage`). Nothing is uploaded anywhere; the calendar file is built entirely in your browser.

## How the calendar export works

The app builds a standard [iCalendar](https://en.wikipedia.org/wiki/ICalendar) (`.ics`) file. Each class becomes one `VEVENT` with a weekly recurrence rule:

```
RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR;UNTIL=20261211T235959
```

The event starts on the first matching day on or after your semester start, repeats on each selected weekday, and stops at the semester end date.

Breaks and holidays are excluded with `EXDATE`, so a class that meets MWF automatically skips those weekdays during, say, spring break:

```
EXDATE:20260309T100000,20260311T100000,20260313T100000
```

## Running it

It's plain HTML/CSS/JS — just open `index.html` in a browser. To serve locally:

```bash
python3 -m http.server
# then visit http://localhost:8000
```

## Deploying to GitHub Pages

Push to a repo, then in **Settings → Pages** set the source to your default branch (root). Your site goes live at `https://<username>.github.io/<repo>/`.

## Tech

No frameworks, no build step, no dependencies — vanilla `index.html`, `styles.css`, and `script.js`.
