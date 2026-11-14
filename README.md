# Juan Etinger Advisory Portfolio Dashboard

A responsive, static website for weekly total-portfolio reporting in USD.

## Run locally
Open `index.html` in a modern browser. No build step or dependencies are required.

## Deploy
Upload this folder to any static website host, or push it to a GitHub repository and connect that repository to your hosting provider. The entry page is `index.html`.

## Features
- Weekly records with Sunday reporting cadence
- Beginning value, contributions, withdrawals, ending value
- Cash-flow-adjusted gain/loss and simple weekly return
- Portfolio value trend chart and report history
- Edit/delete records, CSV export, print/save as PDF
- Copyable client email summary

## Data and privacy
Records are stored in browser `localStorage` on the device/browser where they are entered. They are not uploaded to a server, shared between devices, or protected by user accounts. Clearing browser data may erase records. This starter version is best for a single trusted operator and should not be used as a multi-client production system without authentication, secure server-side storage, backups, and appropriate access controls.

## Calculation
Weekly gain/loss = ending value - beginning value - contributions + withdrawals.
Weekly return = weekly gain/loss / beginning value.
This is a simple cash-flow-adjusted weekly calculation, not a time-weighted or money-weighted return calculation.
