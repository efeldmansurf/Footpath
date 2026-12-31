# Plan: add Kyoto City Bus to Footpath

Written 2026-12-31. Status: **waiting for an ODPT developer key.** Nothing below is built yet.

## Owner's steps
1. Register at https://developer.odpt.org/signup (write "Individual" if no affiliation).
2. Read the Basic License, terms of use and developer guideline: https://developer.odpt.org/terms
3. When approved, tell Claude: "I have the ODPT key, follow KYOTO-BUS-PLAN.md."
   Do not paste the key into chat or commit it.

## Rules the app must follow
From a third-party summary (https://github.com/buspilot-org/server/issues/216).
The Japanese licence text governs and has not been checked here; re-read it before building.
- Never commit the key, the GTFS files, or anything derived from them in reusable form (public repo).
- Show data only inside the app. No export of timetable data (check JSON/CSV exports).
- Credit the Public Transportation Open Data Center.
- Show a no-guarantee note and the owner's contact address; say not to contact the operator.
- Show the date the data was downloaded; update within a week of a change notice.
- Do not alter line colours or logos.
- The repo's MIT licence covers code only, not this data. Say so in the README.

## Dataset
- `kyoto_municipal_transportation_kyoto_city_bus_gtfs` (Basic License, static timetables, no realtime).
- File seen in the summary covers 2026-10-27 to 2027-03-31; check for a newer one.
- Kyoto Bus (`kyoto_bus_all_lines`) is a different company. Kyoto subway has a different licence. Both out of scope.

## Build steps
1. **Test the download first** from the live site: does api.odpt.org allow a browser request, and how big is the file? (Both unverified.)
   - If it works: key box in the app, stored only in the browser (like the Google key).
   - If blocked: user downloads the zip and loads it into the app with a file picker.
2. Unzip with JSZip (already loaded), parse stops, routes, trips, stop_times, calendar, calendar_dates, translations if present.
3. Store in IndexedDB, not localStorage (size). Add a "delete bus data" button.
4. Find direct buses: stops within the max-walk-to-stop setting at both ends, same trip in that order,
   service running on the itinerary's weekday, next departure after arrival time.
   Time = walk + wait + ride + walk. Transfers are a later step.
5. Show the result in each leg's "Bus" option (time, distance, route number, stop names, departure).
   Clickable to draw on the map (use shapes.txt if present, else connect the stops).
6. In Kyoto, use this before suggesting a taxi. Keep the current fallback message when no data is loaded.
7. Add attribution, note, contact address and data date.

## Testing and release
- Test with a small made-up GTFS fixture (never real data in the repo).
- Owner checks a few legs against Google Maps in the browser.
- Push to `main` only when the owner says so.

## Still needed from the owner
- A contact email to show in the app (a separate one is a good idea; it will be public).
- A real example leg in Kyoto (stop names or bus number) to check against.
