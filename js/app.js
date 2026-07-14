import { generateMarketingData } from './data.js';
import {
  query1_OverallROI,
  query2_CampaignROI,
  query3_Top5Campaigns,
  query4_ChannelCTR,
  query5_MonthlyTrend,
  query6_ChannelConversionRate,
  query7_LongestCampaigns,
  query8_LossMakingCampaigns,
  query10_ChannelRevenueContribution,
  query11_BestCampaignPerChannel,
  query12_Top3ChannelsPerMonth,
  query13_AnomalyCampaigns,
  query14_AvgCampaignDurationPerChannel,
  query15_RankCampaignsByROIWithinChannel,
  query16_EfficiencyRatio
} from './queries.js';
import { generateGenAIInsights } from './insights.js';

// --- SQL Snippets Map for Modal Popup ---
const sqlSnippets = {
  1: `-- Write a query to calculate overall ROI percentage.
WITH revenue AS (
  SELECT SUM(revenue) AS total_revenue, SUM(spend) AS total_investment
  FROM [ROI_DM].[dbo].[marketing_roi_dataset]
),
profit AS (
  SELECT (total_revenue - total_investment) AS net_profit, total_investment
  FROM revenue
)
SELECT CAST(ROUND((net_profit / total_investment) * 100.0, 2) AS VARCHAR(10)) + '%' AS ROI_PERCENTAGE
FROM profit;`,
  
  2: `-- Write a query to calculate ROI percentage for each campaign.
SELECT campaign_ID, ROUND(((revenue - spend) / spend) * 100.0, 2) AS ROI
FROM [ROI_DM].[dbo].[marketing_roi_dataset];`,
  
  3: `-- Find the top 5 campaigns with the highest ROI.
SELECT TOP 5 
	campaign_ID,
	ROUND(((revenue-spend) /spend)*100.0,2) AS ROI
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
ORDER BY ROI DESC;`,
  
  4: `-- Calculate the average click-through rate (CTR) for each channel.
SELECT 
	Channel,
	SUM(Clicks)*100/SUM(Impressions) AS CTR
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY Channel;`,
  
  5: `-- Show the monthly trend of total spend vs revenue.
select 
	YEAR(end_date) as year, 
	MONTH(end_date) AS month, sum(spend) AS total_spend,
	sum(revenue) AS total_revenue
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY MONTH(end_date), YEAR(end_date)
ORDER BY year ASC, month ASC;`,
  
  6: `-- Find the conversion rate per channel and rank channels by performance.
SELECT 
	channel,
	SUM(conversions)*100/SUM(clicks) AS coversion_rate,
	DENSE_RANK() OVER(ORDER BY SUM(conversions)*100/SUM(clicks)) AS rnk
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY Channel;`,
  
  7: `-- List the 10 longest running campaigns based on campaign duration.
SELECT TOP 10 
	CAMPAIGN_ID, Start_Date,
	End_Date, 
	DATEDIFF(DAY,Start_Date,End_Date) AS duration
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
ORDER BY duration DESC;`,
  
  8: `-- Identify all loss-making campaigns where spend is greater than revenue.
SELECT 
	Campaign_ID,
	spend,
	Revenue
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
where spend > revenue;`,
  
  9: `-- Compute the cumulative spend and cumulative revenue over time.
SELECT Campaign_ID, end_date,
	SUM(spend) OVER(ORDER BY end_date) AS cum_spend,
	SUM(Revenue) OVER(ORDER BY end_date) AS cum_revenue
FROM [ROI_DM].[dbo].[marketing_roi_dataset];`,
  
  10: `-- Determine the percentage revenue contribution of each channel.
SELECT channel,
	SUM(REVENUE) AS revenue,
	SUM(SUM(Revenue)) OVER() AS REV_CONT_TOTAL,
	SUM(Revenue) * 100.0 / SUM(SUM(Revenue)) OVER() AS REV_CONT_PER
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY channel;`,
  
  11: `-- For each channel, find the best performing campaign by ROI.
SELECT channel, Campaign_ID FROM
	(
	SELECT channel,
		campaign_id,
		ROUND((spend * 100/revenue),2) AS ROI,
		RANK() OVER(partition by channel ORDER BY ROUND((spend * 100/revenue),2)) AS BEST_PERF
	FROM [ROI_DM].[dbo].[marketing_roi_dataset]
	) RNK
WHERE BEST_PERF=1;`,
  
  12: `-- Find the top 3 channels by ROI in each month.
SELECT month, year, Channel FROM
	(
		SELECT MONTH(end_date) AS month, YEAR(end_date) as year, Channel,
		ROUND((spend * 100/revenue),2) AS ROI,
		RANK() OVER (PARTITION BY YEAR(end_date), month(end_date) ORDER BY ROUND((revenue - spend * 100/revenue),2) DESC) AS rnk	
		FROM [ROI_DM].[dbo].[marketing_roi_dataset]
	) t
WHERE rnk IN (1,2,3);`,
  
  13: `-- Identify campaigns in the top 10% of revenue but bottom 10% of conversion rate.
WITH con_rate AS (
    SELECT 
        Campaign_ID,
        Revenue,
        (Conversions * 100.0 / Clicks) AS conversion_rate
    FROM [ROI_DM].[dbo].[marketing_roi_dataset]
),
thresholds AS (
    SELECT 
        PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY Revenue) OVER() AS revenue_90th,
        PERCENTILE_CONT(0.1) WITHIN GROUP (ORDER BY conversion_rate) OVER() AS cr_10th
    FROM con_rate
)
SELECT 
    c.Campaign_ID,
    c.Revenue,
    c.conversion_rate
FROM con_rate c
CROSS JOIN thresholds t
WHERE c.Revenue >= t.revenue_90th
  AND c.conversion_rate <= t.cr_10th;`,
  
  14: `-- Calculate the average campaign duration (in days) per channel and compare them.
SELECT 
	channel, 
	AVG(DATEDIFF(DAY,start_date,end_date)) AS avg_camp_duration,
	RANK() OVER(ORDER BY AVG(DATEDIFF(DAY,start_date,end_date)) DESC) AS position
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY channel;`,
  
  15: `-- Use a window function to rank campaigns by ROI within each channel.
SELECT channel,
	campaign_id,
	RANK() OVER(PARTITION BY channel order BY ROI) AS rnk
	FROM
(
SELECT channel,
	campaign_id,
	(((revenue-spend)/spend)*100.0) AS ROI
	FROM [ROI_DM].[dbo].[marketing_roi_dataset]
) t;`,
  
  16: `-- Find the spend-to-revenue efficiency ratio (spend per $1 of revenue) for each campaign, and list the least efficient campaigns.
SELECT campaign_id,
	(spend/revenue) AS spend_to_revenue_efficiency_ratio
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
WHERE (spend/revenue)>=1
ORDER BY spend_to_revenue_efficiency_ratio DESC;`
};

const queryDescriptions = {
  1: "Calculates the overall marketing portfolio Return on Investment (ROI) by netting total revenue against total spends.",
  2: "Computes the ROI percentage for every active campaign individually.",
  3: "Retrieves the five campaigns that returned the highest percentage returns on marketing spend.",
  4: "Summarizes the overall Click-Through Rate (CTR) for each marketing channel to assess placement quality.",
  5: "Charts the monthly historical breakdown of total marketing spend compared to generated sales revenue.",
  6: "Determines click-to-conversion rates and ranks each channel using the dense ranking SQL window function.",
  7: "Sorts campaigns by duration in days to list the top 10 longest-running initiatives.",
  8: "Queries for underperforming campaigns where total advertising spend exceeded sales revenue.",
  9: "Plots chronological cumulative marketing spend and sales revenue growth curve charts.",
  10: "Aggregates the sales revenue shares generated by each marketing channel as percentages of the whole portfolio.",
  11: "Runs partition ranks to select the best campaign (based on cost ratio efficiency) inside each marketing channel.",
  12: "Filters the top three performing channels within each individual calendar month of the campaign timeline.",
  13: "Detects leaky funnel campaign anomalies (high revenue contribution but in the bottom 10th percentile for conversion rate).",
  14: "Compares average campaign running times in days for each channel, ranked by length.",
  15: "Ranks campaigns by ROI within their specific channel grouping using partition window functions.",
  16: "Calculates unit customer acquisition ratios to list the least efficient campaigns (where spend per $1 of revenue is &ge; $1)."
};

// --- App State ---
const rawData = generateMarketingData();
let filteredData = [...rawData];

const state = {
  activeTab: 'overview',
  filters: {
    channel: 'all',
    startDate: '2025-01-01',
    endDate: '2026-06-30',
    search: ''
  },
  sort: {
    column: 'ROI',
    direction: 'desc' // 'asc' or 'desc'
  },
  charts: {} // Store ApexCharts instances
};

// --- Helper Functions ---
const formatCurrency = (val) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(val);
};

// --- Core App Logic ---

function applyFilters() {
  filteredData = rawData.filter(c => {
    // Channel filter
    if (state.filters.channel !== 'all' && c.Channel !== state.filters.channel) {
      return false;
    }
    // Start date filter
    if (c.Start_Date < state.filters.startDate) {
      return false;
    }
    // End date filter
    if (c.End_Date > state.filters.endDate) {
      return false;
    }
    // Search filter
    if (state.filters.search) {
      const searchLower = state.filters.search.toLowerCase();
      if (!c.Campaign_ID.toLowerCase().includes(searchLower) && !c.Channel.toLowerCase().includes(searchLower)) {
        return false;
      }
    }
    return true;
  });
}

function updateKPIs() {
  const totalSpend = filteredData.reduce((sum, c) => sum + c.Spend, 0);
  const totalRevenue = filteredData.reduce((sum, c) => sum + c.Revenue, 0);
  const overallROI = query1_OverallROI(filteredData);
  
  // Total Clicks & Conversions
  const clicks = filteredData.reduce((sum, c) => sum + c.Clicks, 0);
  const conversions = filteredData.reduce((sum, c) => sum + c.Conversions, 0);
  const avgCR = clicks > 0 ? (conversions * 100) / clicks : 0;
  
  document.getElementById('kpi-spend').innerText = formatCurrency(totalSpend);
  document.getElementById('kpi-revenue').innerText = formatCurrency(totalRevenue);
  document.getElementById('kpi-roi').innerText = `${overallROI}%`;
  document.getElementById('kpi-cr').innerText = `${avgCR.toFixed(2)}%`;
  
  // ROI Badge styling based on positivity
  const roiMeta = document.getElementById('kpi-roi-trend');
  if (overallROI > 0) {
    roiMeta.className = "kpi-trend-up";
    roiMeta.innerHTML = `<i class="lucide-trending-up"></i> Profitable Portfolio`;
  } else if (overallROI < 0) {
    roiMeta.className = "kpi-trend-down";
    roiMeta.innerHTML = `<i class="lucide-trending-down"></i> Operating at Loss`;
  } else {
    roiMeta.className = "";
    roiMeta.innerHTML = `Break Even`;
  }
}

// Render dynamic insights
function updateInsights() {
  const insights = generateGenAIInsights(filteredData, rawData);
  
  // Executive Summary Card
  const summaryEl = document.getElementById('ai-narrative-summary');
  if (summaryEl) {
    summaryEl.innerHTML = insights.summary;
  }
  
  // Findings Alerts list
  const findingsEl = document.getElementById('ai-findings-container');
  if (findingsEl) {
    if (insights.findings.length === 0) {
      findingsEl.innerHTML = `<div class="empty-state"><i class="lucide-ban"></i><p>No alerts triggered.</p></div>`;
    } else {
      findingsEl.innerHTML = insights.findings.map(f => `
        <div class="finding-item finding-${f.type}">
          <div class="finding-icon">
            <i class="lucide-${f.type === 'success' ? 'check-circle' : f.type === 'warning' ? 'alert-triangle' : f.type === 'danger' ? 'x-octagon' : 'info'}"></i>
          </div>
          <div class="finding-content">
            <div class="finding-title">${f.title}</div>
            <div class="finding-desc">${f.text}</div>
          </div>
        </div>
      `).join('');
    }
  }
  
  // Recommendations List
  const recsEl = document.getElementById('ai-recommendations-container');
  if (recsEl) {
    if (insights.recommendations.length === 0) {
      recsEl.innerHTML = `<p style="font-size:0.88rem; color:var(--text-muted);">No suggestions available.</p>`;
    } else {
      recsEl.innerHTML = insights.recommendations.map(r => `
        <div class="rec-item">
          <i class="lucide-chevron-right"></i>
          <div>${r}</div>
        </div>
      `).join('');
    }
  }
}

// Render Active Tab Content
function renderActiveTab() {
  const tab = state.activeTab;
  
  // Hide all sections, show active
  document.querySelectorAll('.dashboard-section').forEach(s => s.classList.remove('active'));
  const activeSec = document.getElementById(`section-${tab}`);
  if (activeSec) activeSec.classList.add('active');
  
  // Highlight navigation
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`.nav-link[data-tab="${tab}"]`);
  if (activeLink) activeLink.classList.add('active');

  // Update header text based on active tab
  const headers = {
    overview: { title: "Executive ROI Analytics Dashboard", subtitle: "High-level overview of portfolio returns, historical trends, and top performers." },
    campaigns: { title: "Campaign Performance Explorer", subtitle: "Detailed database search, multi-column sorting, and channel cohort performance rankings." },
    channels: { title: "Channel Optimization Analytics", subtitle: "Conversion rates, traffic patterns, and contribution analysis per acquisition channel." },
    insights: { title: "GenAI Analytics & Insights Panel", subtitle: "Automated executive briefings, loss-making segments, and conversion funnel anomalies." }
  };
  
  if (headers[tab]) {
    document.getElementById('page-title').innerText = headers[tab].title;
    document.getElementById('page-subtitle').innerText = headers[tab].subtitle;
  }
  
  // Render specific tab charts & tables
  if (tab === 'overview') {
    renderOverviewTab();
  } else if (tab === 'campaigns') {
    renderCampaignExplorerTab();
  } else if (tab === 'channels') {
    renderChannelAnalyticsTab();
  } else if (tab === 'insights') {
    renderInsightsTab();
  }
}

// --- OVERVIEW TAB RENDERING ---
function renderOverviewTab() {
  // Query 5: Monthly Spend vs Revenue Trend
  const monthlyTrend = query5_MonthlyTrend(filteredData);
  const categories = monthlyTrend.map(m => m.key);
  const spends = monthlyTrend.map(m => m.totalSpend);
  const revenues = monthlyTrend.map(m => m.totalRevenue);

  const trendChartOptions = {
    series: [
      { name: 'Total Spend', type: 'column', data: spends },
      { name: 'Gross Revenue', type: 'line', data: revenues }
    ],
    chart: {
      height: 350,
      type: 'line',
      toolbar: { show: false },
      fontFamily: 'Inter, sans-serif'
    },
    stroke: { width: [0, 3], curve: 'smooth' },
    colors: ['#006FCF', '#10B981'],
    plotOptions: { bar: { columnWidth: '50%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    legend: { show: true, position: 'top', horizontalAlign: 'right' },
    xaxis: { categories: categories },
    yaxis: [
      { title: { text: 'Spends ($)' }, labels: { formatter: (val) => `$${(val/1000).toFixed(0)}k` } },
      { opposite: true, title: { text: 'Revenue ($)' }, labels: { formatter: (val) => `$${(val/1000).toFixed(0)}k` } }
    ],
    tooltip: {
      shared: true,
      intersect: false,
      y: { formatter: (val) => formatCurrency(val) }
    },
    grid: { borderColor: '#f1f5f9' }
  };

  if (state.charts['monthlyTrend']) {
    state.charts['monthlyTrend'].destroy();
  }
  state.charts['monthlyTrend'] = new ApexCharts(document.querySelector("#monthly-trend-chart"), trendChartOptions);
  state.charts['monthlyTrend'].render();

  // Query 10: Percentage Revenue Contribution of each channel
  const channelContribution = query10_ChannelRevenueContribution(filteredData);
  const pieLabels = channelContribution.map(c => c.Channel);
  const pieSeries = channelContribution.map(c => c.Revenue);

  const pieOptions = {
    series: pieSeries,
    chart: {
      type: 'donut',
      height: 320,
      fontFamily: 'Inter, sans-serif'
    },
    labels: pieLabels,
    colors: ['#001A9C', '#006FCF', '#10B981', '#7C3AED', '#F59E0B', '#EF4444'],
    legend: { position: 'bottom', horizontalAlign: 'center' },
    dataLabels: { enabled: true, formatter: (val) => `${val.toFixed(1)}%` },
    tooltip: { y: { formatter: (val) => formatCurrency(val) } },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total Revenue',
              formatter: () => formatCurrency(pieSeries.reduce((a,b)=>a+b, 0))
            }
          }
        }
      }
    }
  };

  if (state.charts['channelShare']) {
    state.charts['channelShare'].destroy();
  }
  state.charts['channelShare'] = new ApexCharts(document.querySelector("#channel-contribution-chart"), pieOptions);
  state.charts['channelShare'].render();

  // Query 3: Top 5 Highest ROI Campaigns
  const topCampaigns = query3_Top5Campaigns(filteredData);
  const topCampTableBody = document.querySelector("#top-campaigns-table tbody");
  
  if (topCampaigns.length === 0) {
    topCampTableBody.innerHTML = `<tr><td colspan="6" class="empty-state">No matching campaigns found.</td></tr>`;
  } else {
    topCampTableBody.innerHTML = topCampaigns.map((c, idx) => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Channel}</td>
        <td>${formatCurrency(c.Spend)}</td>
        <td>${formatCurrency(c.Revenue)}</td>
        <td><span class="badge ${c.ROI >= 0 ? 'badge-success' : 'badge-danger'}">${c.ROI}%</span></td>
        <td><strong>Rank ${idx + 1}</strong></td>
      </tr>
    `).join('');
  }
}

// --- CAMPAIGN EXPLORER TAB RENDERING ---
function renderCampaignExplorerTab() {
  const explorerTbody = document.getElementById('explorer-tbody');
  
  // Apply Sort to filteredData
  const sortedCampaigns = [...filteredData].map(c => ({
    ...c,
    ROI: parseFloat(getCampaignROI(c).toFixed(2)),
    CR: parseFloat((c.Clicks > 0 ? (c.Conversions * 100) / c.Clicks : 0).toFixed(2))
  }));
  
  const col = state.sort.column;
  const dir = state.sort.direction;
  
  sortedCampaigns.sort((a, b) => {
    let valA = a[col];
    let valB = b[col];
    
    if (typeof valA === 'string') {
      return dir === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB);
    } else {
      return dir === 'desc' ? valB - valA : valA - valB;
    }
  });

  if (sortedCampaigns.length === 0) {
    explorerTbody.innerHTML = `<tr><td colspan="6" class="empty-state"><i class="lucide-ban"></i><p>No campaign records match the filters.</p></td></tr>`;
  } else {
    explorerTbody.innerHTML = sortedCampaigns.slice(0, 100).map(c => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Channel}</td>
        <td>${formatCurrency(c.Spend)}</td>
        <td>${formatCurrency(c.Revenue)}</td>
        <td><span class="badge ${c.ROI >= 0 ? 'badge-success' : 'badge-danger'}">${c.ROI}%</span></td>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <span>${c.CR}%</span>
            <div class="progress-bar-container" style="width: 50px;">
              <div class="progress-bar-fill" style="width: ${Math.min(c.CR * 5, 100)}%;"></div>
            </div>
          </div>
        </td>
      </tr>
    `).join('');
  }

  // Update Sorting headers look
  document.querySelectorAll('#campaigns-explorer-table th').forEach(th => {
    const colName = th.getAttribute('data-sort');
    const icon = th.querySelector('i');
    if (colName === state.sort.column) {
      icon.className = state.sort.direction === 'desc' ? 'lucide-chevron-down' : 'lucide-chevron-up';
      th.style.color = 'var(--primary-light)';
    } else {
      icon.className = 'lucide-chevrons-up-down';
      th.style.color = '';
    }
  });

  // Query 7: List the 10 longest running campaigns
  const longestCampaigns = query7_LongestCampaigns(filteredData);
  const longestCampTbody = document.querySelector("#longest-campaigns-table tbody");
  if (longestCampaigns.length === 0) {
    longestCampTbody.innerHTML = `<tr><td colspan="5" class="empty-state">No campaign records.</td></tr>`;
  } else {
    longestCampTbody.innerHTML = longestCampaigns.map(c => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Channel}</td>
        <td>${c.Start_Date}</td>
        <td>${c.End_Date}</td>
        <td><span class="badge badge-info">${c.Duration} Days</span></td>
      </tr>
    `).join('');
  }

  // Query 15: Rank campaigns by ROI within each channel
  const rankingChannel = document.getElementById('channel-ranking-selector').value;
  const channelRanks = query15_RankCampaignsByROIWithinChannel(filteredData);
  const filteredRanks = channelRanks.filter(c => c.Channel === rankingChannel);
  
  const rankTbody = document.querySelector("#channel-roi-rankings-table tbody");
  if (filteredRanks.length === 0) {
    rankTbody.innerHTML = `<tr><td colspan="3" class="empty-state">No rankings available.</td></tr>`;
  } else {
    // Show top 30
    rankTbody.innerHTML = filteredRanks.slice(0, 30).map(c => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td><span class="badge ${c.ROI >= 0 ? 'badge-success' : 'badge-danger'}">${c.ROI}%</span></td>
        <td><strong># ${c.Rank}</strong></td>
      </tr>
    `).join('');
  }
}

// --- CHANNEL ANALYTICS TAB RENDERING ---
function renderChannelAnalyticsTab() {
  // Query 4: Average CTR for each channel
  const channelCTRs = query4_ChannelCTR(filteredData);
  const ctrLabels = channelCTRs.map(c => c.Channel);
  const ctrValues = channelCTRs.map(c => c.CTR);

  const ctrOptions = {
    series: [{ name: 'Average CTR (%)', data: ctrValues }],
    chart: {
      type: 'bar',
      height: 300,
      toolbar: { show: false },
      fontFamily: 'Inter, sans-serif'
    },
    plotOptions: { bar: { horizontal: true, barHeight: '55%', borderRadius: 4 } },
    colors: ['#006FCF'],
    dataLabels: { enabled: true, formatter: (val) => `${val}%` },
    xaxis: { categories: ctrLabels },
    grid: { borderColor: '#f1f5f9' }
  };

  if (state.charts['channelCTR']) state.charts['channelCTR'].destroy();
  state.charts['channelCTR'] = new ApexCharts(document.querySelector("#channel-ctr-chart"), ctrOptions);
  state.charts['channelCTR'].render();

  // Query 6: Conversion rate per channel and rank channels
  const channelCRs = query6_ChannelConversionRate(filteredData);
  const crLabels = channelCRs.map(c => c.Channel);
  const crValues = channelCRs.map(c => c.ConversionRate);

  const crOptions = {
    series: [{ name: 'Conversion Rate (%)', data: crValues }],
    chart: {
      type: 'bar',
      height: 300,
      toolbar: { show: false },
      fontFamily: 'Inter, sans-serif'
    },
    plotOptions: { bar: { horizontal: false, columnWidth: '45%', borderRadius: 4 } },
    colors: ['#10B981'],
    dataLabels: { enabled: true, formatter: (val) => `${val}%` },
    xaxis: { categories: crLabels },
    grid: { borderColor: '#f1f5f9' }
  };

  if (state.charts['channelCR']) state.charts['channelCR'].destroy();
  state.charts['channelCR'] = new ApexCharts(document.querySelector("#channel-conversion-chart"), crOptions);
  state.charts['channelCR'].render();

  // Query 14 & Query 10: Compile Channel summary table
  const avgDurations = query14_AvgCampaignDurationPerChannel(filteredData);
  const revenueContribs = query10_ChannelRevenueContribution(filteredData);
  
  const summaryTbody = document.querySelector("#channel-summary-table tbody");
  
  summaryTbody.innerHTML = revenueContribs.map(rc => {
    const ctrObj = channelCTRs.find(c => c.Channel === rc.Channel) || { CTR: 0 };
    const crObj = channelCRs.find(c => c.Channel === rc.Channel) || { ConversionRate: 0 };
    const durObj = avgDurations.find(c => c.Channel === rc.Channel) || { AvgDuration: 0, Rank: '-' };
    
    return `
      <tr>
        <td><strong>${rc.Channel}</strong></td>
        <td>${formatCurrency(rc.Revenue)}</td>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-weight:600;">${rc.ContributionPercentage}%</span>
            <div class="progress-bar-container" style="width: 60px;">
              <div class="progress-bar-fill" style="width: ${rc.ContributionPercentage}%; background-color: var(--primary);"></div>
            </div>
          </div>
        </td>
        <td>${ctrObj.CTR}%</td>
        <td><span class="badge badge-success">${crObj.ConversionRate}%</span></td>
        <td>${durObj.AvgDuration} Days</td>
        <td><strong>Rank ${durObj.Rank}</strong></td>
      </tr>
    `;
  }).join('');

  // Query 12: Top 3 channels by ROI in each month
  const topChannelsPerMonth = query12_Top3ChannelsPerMonth(filteredData);
  const monthlyChannelsTbody = document.querySelector("#channel-monthly-roi-table tbody");
  
  if (topChannelsPerMonth.length === 0) {
    monthlyChannelsTbody.innerHTML = `<tr><td colspan="4" class="empty-state">No month rankings.</td></tr>`;
  } else {
    monthlyChannelsTbody.innerHTML = topChannelsPerMonth.map(m => `
      <tr>
        <td><strong>${m.Month}</strong></td>
        <td>${m.Channel}</td>
        <td><span class="badge ${m.ROI >= 0 ? 'badge-success' : 'badge-danger'}">${m.ROI}%</span></td>
        <td><strong>Rank ${m.Rank}</strong></td>
      </tr>
    `).join('');
  }

  // Query 11: Best Campaign per channel by ROI
  const bestCampaignsPerChannel = query11_BestCampaignPerChannel(filteredData);
  const bestCampTbody = document.querySelector("#channel-best-campaigns-table tbody");
  
  bestCampTbody.innerHTML = bestCampaignsPerChannel.map(bc => `
    <tr>
      <td><strong>${bc.Channel}</strong></td>
      <td><strong>${bc.Campaign_ID}</strong></td>
      <td>${formatCurrency(bc.Spend)}</td>
      <td>${formatCurrency(bc.Revenue)}</td>
      <td><span class="badge badge-success">${bc.ROI}%</span></td>
    </tr>
  `).join('');
}

// --- INSIGHTS TAB RENDERING ---
function renderInsightsTab() {
  // Update AI narratives
  updateInsights();
  
  // Query 8: Loss-making campaigns (spend > revenue)
  const lossCampaigns = query8_LossMakingCampaigns(filteredData);
  const lossTbody = document.querySelector("#loss-making-table tbody");
  
  if (lossCampaigns.length === 0) {
    lossTbody.innerHTML = `<tr><td colspan="6" class="empty-state" style="color:var(--success);"><i class="lucide-check-circle"></i><p>Splendid! No loss-making campaigns in this cohort.</p></td></tr>`;
  } else {
    lossTbody.innerHTML = lossCampaigns.map(c => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Channel}</td>
        <td>${formatCurrency(c.Spend)}</td>
        <td>${formatCurrency(c.Revenue)}</td>
        <td style="color:var(--danger); font-weight:600;">-${formatCurrency(c.Loss)}</td>
        <td><span class="badge badge-danger">${c.ROI}%</span></td>
      </tr>
    `).join('');
  }

  // Query 13: Anomaly Campaigns
  const anomalies = query13_AnomalyCampaigns(filteredData);
  const anomalyTbody = document.querySelector("#anomaly-campaigns-table tbody");
  
  if (anomalies.length === 0) {
    anomalyTbody.innerHTML = `<tr><td colspan="5" class="empty-state">No checkout anomalies detected.</td></tr>`;
  } else {
    anomalyTbody.innerHTML = anomalies.map(c => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Channel}</td>
        <td><strong>${formatCurrency(c.Revenue)}</strong></td>
        <td><span class="badge badge-danger">${c.ConversionRate}%</span></td>
        <td><span class="badge badge-success">${c.ROI}%</span></td>
      </tr>
    `).join('');
  }

  // Query 16: Spend-to-Revenue Efficiency Ratio
  const ratios = query16_EfficiencyRatio(filteredData);
  const ratioTbody = document.querySelector("#efficiency-ratio-table tbody");
  
  if (ratios.length === 0) {
    ratioTbody.innerHTML = `<tr><td colspan="5" class="empty-state">All campaigns running efficiently.</td></tr>`;
  } else {
    ratioTbody.innerHTML = ratios.map(c => `
      <tr>
        <td><strong>${c.Campaign_ID}</strong></td>
        <td>${c.Channel}</td>
        <td>${formatCurrency(c.Spend)}</td>
        <td>${formatCurrency(c.Revenue)}</td>
        <td><span class="badge badge-warning">$${c.EfficiencyRatio}</span></td>
      </tr>
    `).join('');
  }
}

// --- CSV Export Logic ---
function exportToCSV() {
  if (filteredData.length === 0) {
    alert("No data available to export.");
    return;
  }
  
  // Format headers and rows
  const headers = ["Campaign_ID", "Channel", "Start_Date", "End_Date", "Spend", "Revenue", "Clicks", "Impressions", "Conversions", "ROI_Percentage", "Conversion_Rate_Percentage"];
  const rows = filteredData.map(c => {
    const roi = getCampaignROI(c).toFixed(2);
    const cr = c.Clicks > 0 ? ((c.Conversions * 100) / c.Clicks).toFixed(2) : 0;
    return [
      c.Campaign_ID,
      c.Channel,
      c.Start_Date,
      c.End_Date,
      c.Spend,
      c.Revenue,
      c.Clicks,
      c.Impressions,
      c.Conversions,
      roi,
      cr
    ];
  });
  
  let csvContent = "data:text/csv;charset=utf-8,";
  csvContent += headers.join(",") + "\r\n";
  rows.forEach(row => {
    csvContent += row.map(val => `"${val}"`).join(",") + "\r\n";
  });
  
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `apex_marketing_roi_${state.filters.channel}_${state.filters.startDate}_to_${state.filters.endDate}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// --- PDF Export Logic ---
function exportToPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');
  
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  
  // Show spinner or loader
  const pdfBtn = document.getElementById('export-pdf');
  const originalText = pdfBtn.innerHTML;
  pdfBtn.innerHTML = `<i class="lucide-refresh-cw" style="animation: spin 1s linear infinite;"></i><span>Generating...</span>`;
  pdfBtn.disabled = true;

  // Let's capture the dashboard workspace using html2canvas
  const captureElement = document.getElementById('capture-area');
  
  html2canvas(captureElement, {
    scale: 2, // High resolution
    useCORS: true,
    logging: false
  }).then(canvas => {
    const imgData = canvas.toDataURL('image/jpeg', 0.9);
    
    // Fit canvas aspect ratio to A4 page
    const imgWidth = width - 20; // 10mm margins
    const pageHeight = height;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 10; // margin top

    doc.addImage(imgData, 'JPEG', 10, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Handle multi-page captures
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      doc.addPage();
      doc.addImage(imgData, 'JPEG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }
    
    doc.save(`apex_executive_roi_brief_${state.filters.channel}_${state.filters.startDate}.pdf`);
    
    // Restore button
    pdfBtn.innerHTML = originalText;
    pdfBtn.disabled = false;
  }).catch(err => {
    console.error("PDF generation failed:", err);
    alert("Could not generate PDF. Please try again.");
    pdfBtn.innerHTML = originalText;
    pdfBtn.disabled = false;
  });
}

// --- SQL Code Modal Controllers ---
function openSqlModal(queryId) {
  const code = sqlSnippets[queryId] || "-- Query code not found";
  const title = `SQL Definition - Query ${queryId}`;
  const desc = queryDescriptions[queryId] || "Executes corresponding analytics calculation.";
  
  document.getElementById('modal-query-title').innerText = title;
  document.getElementById('modal-query-desc').innerText = desc;
  
  const codeEl = document.getElementById('modal-sql-code');
  codeEl.innerText = code;
  
  const modal = document.getElementById('sql-modal');
  modal.classList.add('active');
}

function closeSqlModal() {
  const modal = document.getElementById('sql-modal');
  modal.classList.remove('active');
}

// --- Event Listeners Bindings ---
function bindEvents() {
  // Navigation Tabs Switch
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const targetLink = e.currentTarget;
      state.activeTab = targetLink.getAttribute('data-tab');
      renderActiveTab();
    });
  });
  
  // Filter panel interactions
  document.getElementById('channel-filter').addEventListener('change', (e) => {
    state.filters.channel = e.target.value;
    applyFilters();
    updateKPIs();
    renderActiveTab();
  });
  
  document.getElementById('start-date-filter').addEventListener('change', (e) => {
    state.filters.startDate = e.target.value;
    applyFilters();
    updateKPIs();
    renderActiveTab();
  });
  
  document.getElementById('end-date-filter').addEventListener('change', (e) => {
    state.filters.endDate = e.target.value;
    applyFilters();
    updateKPIs();
    renderActiveTab();
  });

  document.getElementById('search-filter').addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    applyFilters();
    updateKPIs();
    renderActiveTab();
  });
  
  document.getElementById('reset-filters').addEventListener('click', () => {
    document.getElementById('channel-filter').value = 'all';
    document.getElementById('start-date-filter').value = '2025-01-01';
    document.getElementById('end-date-filter').value = '2026-06-30';
    document.getElementById('search-filter').value = '';
    
    state.filters = {
      channel: 'all',
      startDate: '2025-01-01',
      endDate: '2026-06-30',
      search: ''
    };
    
    applyFilters();
    updateKPIs();
    renderActiveTab();
  });
  
  // Modal controllers
  document.getElementById('modal-close').addEventListener('click', closeSqlModal);
  
  // Close modal when clicking outside modal-content
  window.addEventListener('click', (e) => {
    const modal = document.getElementById('sql-modal');
    if (e.target === modal) {
      closeSqlModal();
    }
  });
  
  // SQL Trigger clicks (delegate event to body)
  document.body.addEventListener('click', (e) => {
    if (e.target && e.target.classList.contains('sql-trigger')) {
      const qId = e.target.getAttribute('data-query');
      openSqlModal(parseInt(qId));
    }
  });
  
  // Copy SQL inside modal
  document.getElementById('sql-copy-btn').addEventListener('click', () => {
    const code = document.getElementById('modal-sql-code').innerText;
    navigator.clipboard.writeText(code).then(() => {
      const btn = document.getElementById('sql-copy-btn');
      btn.innerText = "Copied!";
      setTimeout(() => btn.innerText = "Copy SQL", 2000);
    });
  });

  // Column sorting on Campaign Explorer Table
  document.querySelectorAll('#campaigns-explorer-table th').forEach(th => {
    th.addEventListener('click', () => {
      const colName = th.getAttribute('data-sort');
      if (state.sort.column === colName) {
        // Toggle direction
        state.sort.direction = state.sort.direction === 'desc' ? 'asc' : 'desc';
      } else {
        state.sort.column = colName;
        state.sort.direction = 'desc'; // default desc
      }
      renderCampaignExplorerTab();
    });
  });

  // Channel Explorer Detail dropdown ranking switch
  document.getElementById('channel-ranking-selector').addEventListener('change', () => {
    renderCampaignExplorerTab();
  });

  // Exports
  document.getElementById('export-csv').addEventListener('click', exportToCSV);
  document.getElementById('export-pdf').addEventListener('click', exportToPDF);
}

// Add spinning keyframes inline in document head for the PDF export button loader
const style = document.createElement('style');
style.innerHTML = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  applyFilters();
  updateKPIs();
  bindEvents();
  renderActiveTab();
});
