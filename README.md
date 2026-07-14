# Marketing ROI Analytics Dashboard

This project contains both the **analytical SQL queries** to analyze a marketing campaign ROI dataset, and a **modern, interactive Web Analytics Dashboard** built to visualize and explore the query insights.

---

## 📊 Interactive Web Dashboard Features

The dashboard converts the SQL queries into a clean, modern financial-style user interface:
* **Overview KPIs**: Total Investment, Gross Revenue, Overall Portfolio ROI, and Avg Conversion Rate.
* **SQL Query Inspector**: Every widget and table has an inline `SQL` badge that opens a lightbox revealing the exact SQL Server query code from this project driving the calculation.
* **Interactive Filters**: Dynamic filtering by Acquisition Channel, Campaign ID, and Campaign start/end dates.
* **GenAI Executive Briefing**: Automated leadership summary explaining overall margins, flagging budget waste, and highlighting conversion leakages.
* **Campaign Explorer**: Sorting and searching of campaigns, campaign durations, and ROI ranks within channels.
* **Channel Analytics**: Comparison tables for CTR and Conversion Rates, channel revenue share donut charts, and best campaign listings per channel.
* **Diagnostics Panel**: Highlighting loss-making campaigns, checkout anomalies (top 10% revenue but bottom 10% conversion rate), and spend-to-revenue efficiency ratios.
* **Exports**: Export the filtered campaign list to **CSV** or download the visual dashboard snapshot to **PDF Brief**.

---

## 🗂️ Project Structure

```
Marketing-Roi-Sql-Queries/
├── marketing roi sql.sql       # Database creation and 16 analytics queries
├── index.html                  # Main dashboard layout
├── styles.css                  # Custom Vanilla CSS styling system (Inter font)
├── package.json                # Project dependencies and serve scripts
├── js/
│   ├── data.js                 # Seeded mock dataset generator (120 campaigns)
│   ├── queries.js              # JavaScript equivalent of the 16 SQL queries
│   ├── insights.js             # Diagnostic alerts and narrative builder
│   └── app.js                  # Main controller (charts, filters, sorting, exports)
└── README.md                   # Project documentation
```

---

## 🚀 How to Run the Web App

1. Make sure you have [Node.js](https://nodejs.org/) installed.
2. In your terminal, navigate to this project folder.
3. Install and start the server:
   ```bash
   npm run dev
   ```
4. Open the browser to the local server URL printed in the console (usually `http://127.0.0.1:3000`).

---

## 📋 SQL Project Questions Covered

The `marketing roi sql.sql` file covers the following questions:

1. Calculate overall ROI percentage.
2. Calculate ROI percentage for each campaign.
3. Find the top 5 campaigns with the highest ROI.
4. Calculate the average Click-Through Rate (CTR) for each channel.
5. Show the monthly trend of total spend vs revenue.
6. Find the conversion rate per channel and rank channels by performance.
7. List the 10 longest-running campaigns based on duration.
8. Identify all loss-making campaigns where spend is greater than revenue.
9. Compute the cumulative spend and cumulative revenue over time.
10. Determine the percentage revenue contribution of each channel.
11. For each channel, find the best-performing campaign by ROI.
12. Find the top 3 channels by ROI in each month.
13. Identify campaigns that are in the top 10% of revenue but bottom 10% of conversion rate.
14. Calculate the average campaign duration (in days) per channel and compare them.
15. Use a window function to rank campaigns by ROI within each channel.
16. Find the spend-to-revenue efficiency ratio (spend per $1 of revenue) for each campaign, and list the least efficient campaigns.
