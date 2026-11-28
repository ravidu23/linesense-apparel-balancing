# StitchLine Command Center

Build a high-tech, enterprise-grade Industrial IoT & AI Supervisor Command Dashboard for an Apparel Manufacturing Sewing Line. Use a sleek, modern dark-slate theme (#0F172A background, #1E293B cards) with crisp typography, subtle borders, and glowing status indicators (Emerald for optimal, Amber for warning, Rose-Red for bottleneck). Include a top navigation bar with tabs to switch between "Supervisor Dashboard", "Worker Station", and "Admin & SMV Setup".

On the "Supervisor Dashboard" view, include:

1. Top KPI Row (4 cards): 

   - "Line Efficiency": 84.2% (+3.1% trend badge)

   - "Active Operators": 18 / 20

   - "Current Style & SMV": Polo T-Shirt #ST-402 | SMV: 14.5 mins (Day 2 of Style Changeover - Learning Curve Active)

   - "Daily Output": 840 / 1,200 pcs (70% progress bar)

2. Live Sewing Line Heat-Map (Main Center Visual):

   - Display a horizontal production flow of 12 connected machine stations (M-01 to M-12, e.g., Collar Attach, Sleeve Hem, Side Seam).

   - Show each station as an interactive card displaying: Machine ID, Operation Name, Worker Name, Cycle Time (e.g., 42s), and WIP Bundles queued.

   - Make Station M-05 (Sleeve Attach - Operator: Nimal) glow with a pulsing red border showing "11 Bundles Queued (CRITICAL WIP)" and predicted cycle time spike.

3. Prescriptive AI Optimization Panel (Right/Bottom Left):

   - Display a high-priority predictive alert card: "XGBoost Prediction: Severe Bottleneck at M-05 within 45 mins (89% Probability)."

   - Below it, show the Genetic Algorithm Recommendation box: "Suggested Action: Reallocate Kamal Perera (Skill Level 5/5, Fatigue: 1/2 shifts used) from Line 2 (M-03) to Line 1 (M-05). Expected Efficiency Gain: +6.4%."

   - Include interactive "Accept & Notify" (green) and "Ignore" (outline) buttons. Clicking "Accept" should show a toast notification and update M-05 status to stabilizing.

4. GenAI Supervisor Copilot (Right Sidebar Chat Widget):

   - A clean AI chat interface titled "Line Copilot AI" with pre-populated realistic Q&A (e.g., User: "Why is M-05 slowing down?" AI: "Due to Day-2 Style Changeover on thick pique cotton fabric, actual cycle time is 18% above SMV.") and a working input box with quick-prompt chips.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4f4ae37b-ed15-59d6-a001-f29e760ceef7).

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
