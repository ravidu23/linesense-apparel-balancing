# StitchFlow Operator Station

Now build the "Worker Station" tab as a touch-friendly, high-contrast Tablet PWA interface designed for a sewing machine operator on the factory floor. Keep it uncluttered with large, easy-to-tap elements:

1. Header Bar:

   - Display Operator Profile ("Operator: Nimal Perera | Station: M-05 - Sleeve Attach | Style: #ST-402")

   - Include a live connection status badge: a toggleable "Online - Synced" (green) / "Offline Mode - 2 Scans Queued in IndexedDB" (amber) badge so we can demonstrate offline-first resilience.

2. Gamification & Live Target Tracker (Top Hero Section):

   - Show a large, motivating visual progress bar for "Today's Bundle Target: 18 / 24 Bundles (900 / 1,200 pcs)".

   - Display live personal efficiency score ("Current Efficiency: 92% - Great Pace!") and average cycle time per bundle ("14m 20s vs SMV 14m 30s").

3. Primary Action Area (Center):

   - A large, glowing QR/Barcode Scan simulator zone with a prominent "Scan Completed Bundle QR" button and an input field for manual Bundle ID entry (e.g., BND-2026-089).

   - Clicking the scan button should simulate scanning a bundle, play a visual success flash, increment the completed bundle count, and add the scan to a "Recent Scans Log" table below with exact millisecond timestamps.

4. Quick Issue Alert Button (Bottom):

   - A secondary red-outlined button: "Report Machine Issue / Thread Break" that opens a simple 1-tap modal (Needle Break, Tension Issue, Mechanic Needed) to alert the supervisor.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/cc12541b-81a5-4dd4-b3ec-f32b90e02ef8).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
