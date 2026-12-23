# Interval Timer

Offline interval timer for the phone. Live at `/games/intervaltimer/`. On iPhone, use Share > Add to Home Screen to install it.

## Basic timer

Set active, rest, exercises, sets, set break and get ready, then press Start.

Three quick high beeps mark the halfway point of every active period, in the basic timer and in templates. Active periods of 12 seconds or less skip it, because it would run into the 5-second countdown.

While a workout runs, **−5s** and **+5s** next to the progress bar shorten or lengthen the current period (active, rest, set break or get ready), also while paused. Only that one period changes; later ones and the saved settings stay the same. −5s is off during the last 5 seconds.

Turn the phone on its side for a two-column view: clock on the left, workout info and buttons on the right. With a template, it also shows the tips while you work and the exercise after the coming rest.

If iOS cuts the sound after you switch apps, lock the screen or take a call, the timer brings it back on your next tap. While it is off, the screen says so.

## Workout templates

Tap **Templates** at the top of the basic timer.

- **Run one:** pick a template, check the exercises, press Start. While you work, the screen shows the current exercise and its moves. During get ready and every break, it shows the exercise coming up, with tips.
- **Create one:** tap **New template**, set the times, add exercises, save. For a station with several moves done back to back, type one move per line. Text after a colon is a tip shown during the break: `Pull-ups: Leave 3 reps in the tank`.
- **Change one:** open it and tap **Edit**. Built-in templates open as a copy.
- **Back up or move one:** **Save to file** writes a `.json` file. **Load from file** on the templates screen adds it on another device.

Templates you create are stored in the browser on that device only.

The two built-in Pareto Workout templates (60 s on / 60 s off and 20 s on / 20 s off) follow the SpoonfedStudy "Pareto Workout" cheat sheet. As in the basic timer, there is no rest after the last exercise, so the 60 s version takes 9:00 plus get ready.

## Template file format

Times are in seconds. `moves` and `cue` are optional. A file can hold one template or an array of them.

```json
{
  "name": "Example",
  "active": 60,
  "rest": 60,
  "sets": 1,
  "setBreak": 60,
  "prep": 10,
  "list": [
    {"name": "Station 1", "moves": [
      {"name": "Pull-ups", "cue": "Leave 3 reps in the tank"},
      {"name": "Dead hang"}
    ]},
    {"name": "Plank"}
  ]
}
```

## Publishing a change

Raise the version number in `sw.js` whenever `index.html` changes, or phones keep the old copy. After an update, open the app twice: the first open fetches the new version, the second shows it.
