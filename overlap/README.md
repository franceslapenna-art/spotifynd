# Overlap

A planner for two people living between London and Chilliwack, BC: a countdown, call times, fares both ways, dates to do apart, and places to go. It is one page, `index.html`, hosted as a Claude artifact.

- Shared data uses the artifact's `db` capability, in one collection called `overlap`. Opened as a plain file, it saves in that browser only.
- Live fares use the Kiwi.com connector's `search-flight` tool, one call per day and direction.
- BC stopped changing its clocks in March 2026, so the page works out Chilliwack time as UTC-7 itself instead of trusting the browser.
