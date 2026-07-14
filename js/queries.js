// Analytics engine mapping the 16 SQL queries to JavaScript equivalents

// Helper: Calculate campaign ROI
export function getCampaignROI(c) {
  if (c.Spend === 0) return 0;
  return ((c.Revenue - c.Spend) / c.Spend) * 100;
}

// Helper: Calculate campaign duration in days
export function getCampaignDuration(c) {
  const start = new Date(c.Start_Date);
  const end = new Date(c.End_Date);
  const diffTime = Math.abs(end - start);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// 1. Calculate overall ROI percentage
export function query1_OverallROI(data) {
  const totalSpend = data.reduce((sum, c) => sum + c.Spend, 0);
  const totalRevenue = data.reduce((sum, c) => sum + c.Revenue, 0);
  if (totalSpend === 0) return 0;
  const netProfit = totalRevenue - totalSpend;
  return parseFloat(((netProfit / totalSpend) * 100).toFixed(2));
}

// 2. Calculate ROI percentage for each campaign
export function query2_CampaignROI(data) {
  return data.map(c => ({
    Campaign_ID: c.Campaign_ID,
    Channel: c.Channel,
    Spend: c.Spend,
    Revenue: c.Revenue,
    ROI: parseFloat(getCampaignROI(c).toFixed(2))
  }));
}

// 3. Find the top 5 campaigns with the highest ROI
export function query3_Top5Campaigns(data) {
  const rois = query2_CampaignROI(data);
  return rois.sort((a, b) => b.ROI - a.ROI).slice(0, 5);
}

// 4. Calculate the average click-through rate (CTR) for each channel
export function query4_ChannelCTR(data) {
  const channelMetrics = {};
  data.forEach(c => {
    if (!channelMetrics[c.Channel]) {
      channelMetrics[c.Channel] = { clicks: 0, impressions: 0 };
    }
    channelMetrics[c.Channel].clicks += c.Clicks;
    channelMetrics[c.Channel].impressions += c.Impressions;
  });

  return Object.keys(channelMetrics).map(channel => {
    const { clicks, impressions } = channelMetrics[channel];
    const ctr = impressions > 0 ? (clicks * 100) / impressions : 0;
    return {
      Channel: channel,
      CTR: parseFloat(ctr.toFixed(2))
    };
  });
}

// 5. Show the monthly trend of total spend vs revenue
export function query5_MonthlyTrend(data) {
  const monthlyData = {};
  data.forEach(c => {
    const date = new Date(c.End_Date);
    const year = date.getFullYear();
    const month = date.getMonth() + 1; // 1-indexed
    const key = `${year}-${String(month).padStart(2, '0')}`;
    
    if (!monthlyData[key]) {
      monthlyData[key] = { year, month, totalSpend: 0, totalRevenue: 0 };
    }
    monthlyData[key].totalSpend += c.Spend;
    monthlyData[key].totalRevenue += c.Revenue;
  });

  return Object.keys(monthlyData)
    .sort()
    .map(key => monthlyData[key]);
}

// 6. Find the conversion rate per channel and rank channels by performance
export function query6_ChannelConversionRate(data) {
  const channelMetrics = {};
  data.forEach(c => {
    if (!channelMetrics[c.Channel]) {
      channelMetrics[c.Channel] = { conversions: 0, clicks: 0 };
    }
    channelMetrics[c.Channel].conversions += c.Conversions;
    channelMetrics[c.Channel].clicks += c.Clicks;
  });

  const channelsList = Object.keys(channelMetrics).map(channel => {
    const { conversions, clicks } = channelMetrics[channel];
    const cr = clicks > 0 ? (conversions * 100) / clicks : 0;
    return {
      Channel: channel,
      ConversionRate: parseFloat(cr.toFixed(2))
    };
  });

  // Sort descending by CR
  channelsList.sort((a, b) => b.ConversionRate - a.ConversionRate);

  // Dense Rank
  let rank = 1;
  for (let i = 0; i < channelsList.length; i++) {
    if (i > 0 && channelsList[i].ConversionRate < channelsList[i - 1].ConversionRate) {
      rank++;
    }
    channelsList[i].Rank = rank;
  }
  return channelsList;
}

// 7. List the 10 longest-running campaigns based on campaign duration
export function query7_LongestCampaigns(data) {
  return data
    .map(c => ({
      Campaign_ID: c.Campaign_ID,
      Channel: c.Channel,
      Start_Date: c.Start_Date,
      End_Date: c.End_Date,
      Duration: getCampaignDuration(c)
    }))
    .sort((a, b) => b.Duration - a.Duration)
    .slice(0, 10);
}

// 8. Identify all loss-making campaigns where spend is greater than revenue
export function query8_LossMakingCampaigns(data) {
  return data
    .filter(c => c.Spend > c.Revenue)
    .map(c => ({
      Campaign_ID: c.Campaign_ID,
      Channel: c.Channel,
      Spend: c.Spend,
      Revenue: c.Revenue,
      Loss: c.Spend - c.Revenue,
      ROI: parseFloat(getCampaignROI(c).toFixed(2))
    }))
    .sort((a, b) => b.Loss - a.Loss); // worst losses first
}

// 9. Compute the cumulative spend and cumulative revenue over time
export function query9_CumulativeMetrics(data) {
  // Sort campaigns by End_Date
  const sorted = [...data].sort((a, b) => new Date(a.End_Date) - new Date(b.End_Date));
  
  let cumSpend = 0;
  let cumRevenue = 0;
  
  return sorted.map(c => {
    cumSpend += c.Spend;
    cumRevenue += c.Revenue;
    return {
      Campaign_ID: c.Campaign_ID,
      End_Date: c.End_Date,
      CumSpend: cumSpend,
      CumRevenue: cumRevenue
    };
  });
}

// 10. Determine the percentage revenue contribution of each channel
export function query10_ChannelRevenueContribution(data) {
  const totalRevenue = data.reduce((sum, c) => sum + c.Revenue, 0);
  const channelRevenue = {};
  
  data.forEach(c => {
    if (!channelRevenue[c.Channel]) {
      channelRevenue[c.Channel] = 0;
    }
    channelRevenue[c.Channel] += c.Revenue;
  });

  return Object.keys(channelRevenue).map(channel => {
    const rev = channelRevenue[channel];
    const percentage = totalRevenue > 0 ? (rev * 100) / totalRevenue : 0;
    return {
      Channel: channel,
      Revenue: rev,
      ContributionPercentage: parseFloat(percentage.toFixed(2))
    };
  }).sort((a, b) => b.Revenue - a.Revenue);
}

// 11. For each channel, find the best-performing campaign by ROI
export function query11_BestCampaignPerChannel(data) {
  // SQL Query actually ranks by: ROUND((spend * 100/revenue), 2) ASC (equivalent to highest ROI)
  // Let's implement that logic!
  const channelGroups = {};
  data.forEach(c => {
    if (!channelGroups[c.Channel]) {
      channelGroups[c.Channel] = [];
    }
    const ratio = c.Revenue > 0 ? (c.Spend * 100) / c.Revenue : Infinity;
    channelGroups[c.Channel].push({
      Campaign_ID: c.Campaign_ID,
      Channel: c.Channel,
      Spend: c.Spend,
      Revenue: c.Revenue,
      ROI: parseFloat(getCampaignROI(c).toFixed(2)),
      Ratio: parseFloat(ratio.toFixed(2))
    });
  });

  const bestCampaigns = [];
  Object.keys(channelGroups).forEach(channel => {
    // Sort by ratio ASC (lower ratio means higher ROI)
    const campaigns = channelGroups[channel];
    campaigns.sort((a, b) => a.Ratio - b.Ratio);
    if (campaigns.length > 0) {
      bestCampaigns.push(campaigns[0]);
    }
  });

  return bestCampaigns;
}

// 12. Find the top 3 channels by ROI in each month
export function query12_Top3ChannelsPerMonth(data) {
  // First group spend/revenue by channel + month
  const grouped = {};
  data.forEach(c => {
    const date = new Date(c.End_Date);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;
    
    if (!grouped[monthKey]) {
      grouped[monthKey] = {};
    }
    if (!grouped[monthKey][c.Channel]) {
      grouped[monthKey][c.Channel] = { Spend: 0, Revenue: 0 };
    }
    grouped[monthKey][c.Channel].Spend += c.Spend;
    grouped[monthKey][c.Channel].Revenue += c.Revenue;
  });

  const result = [];
  Object.keys(grouped).sort().forEach(monthKey => {
    const channelsInMonth = [];
    const channelsData = grouped[monthKey];
    
    Object.keys(channelsData).forEach(channel => {
      const { Spend, Revenue } = channelsData[channel];
      const roi = Spend > 0 ? ((Revenue - Spend) / Spend) * 100 : 0;
      // SQL uses ROUND((spend * 100/revenue), 2) for ROI ordered by ROUND((revenue - spend * 100/revenue) DESC) which is equivalent
      channelsInMonth.push({
        Channel: channel,
        ROI: parseFloat(roi.toFixed(2)),
        Spend,
        Revenue
      });
    });

    // Sort channels by ROI descending
    channelsInMonth.sort((a, b) => b.ROI - a.ROI);
    
    // Rank top 3
    channelsInMonth.slice(0, 3).forEach((item, index) => {
      result.push({
        Month: monthKey,
        Channel: item.Channel,
        ROI: item.ROI,
        Rank: index + 1
      });
    });
  });

  return result;
}

// 13. Identify campaigns that are in the top 10% of revenue but bottom 10% of conversion rate
export function query13_AnomalyCampaigns(data) {
  if (data.length === 0) return [];
  
  const campaigns = data.map(c => {
    const cr = c.Clicks > 0 ? (c.Conversions * 100) / c.Clicks : 0;
    return {
      Campaign_ID: c.Campaign_ID,
      Channel: c.Channel,
      Revenue: c.Revenue,
      ConversionRate: parseFloat(cr.toFixed(2)),
      Spend: c.Spend,
      ROI: parseFloat(getCampaignROI(c).toFixed(2))
    };
  });

  // Calculate thresholds
  // 90th percentile of revenue
  const revenues = campaigns.map(c => c.Revenue).sort((a, b) => a - b);
  const index90 = Math.floor(revenues.length * 0.9);
  const revenue90th = revenues[index90];

  // 10th percentile of conversion rate
  const crs = campaigns.map(c => c.ConversionRate).sort((a, b) => a - b);
  const index10 = Math.floor(crs.length * 0.1);
  const cr10th = crs[index10];

  return campaigns.filter(c => c.Revenue >= revenue90th && c.ConversionRate <= cr10th);
}

// 14. Calculate the average campaign duration (in days) per channel and compare them
export function query14_AvgCampaignDurationPerChannel(data) {
  const channelData = {};
  data.forEach(c => {
    if (!channelData[c.Channel]) {
      channelData[c.Channel] = [];
    }
    channelData[c.Channel].push(getCampaignDuration(c));
  });

  const averages = Object.keys(channelData).map(channel => {
    const durations = channelData[channel];
    const avg = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    return {
      Channel: channel,
      AvgDuration: parseFloat(avg.toFixed(1))
    };
  });

  // Rank by average duration descending
  averages.sort((a, b) => b.AvgDuration - a.AvgDuration);
  
  return averages.map((item, index) => ({
    ...item,
    Rank: index + 1
  }));
}

// 15. Use a window function to rank campaigns by ROI within each channel
export function query15_RankCampaignsByROIWithinChannel(data) {
  const channelGroups = {};
  data.forEach(c => {
    if (!channelGroups[c.Channel]) {
      channelGroups[c.Channel] = [];
    }
    channelGroups[c.Channel].push({
      Campaign_ID: c.Campaign_ID,
      Channel: c.Channel,
      ROI: parseFloat(getCampaignROI(c).toFixed(2))
    });
  });

  const result = [];
  Object.keys(channelGroups).forEach(channel => {
    const list = channelGroups[channel];
    // Sort by ROI ASC (matching the SQL "ORDER BY ROI" which defaults to ASC)
    list.sort((a, b) => a.ROI - b.ROI);
    
    list.forEach((item, index) => {
      result.push({
        ...item,
        Rank: index + 1
      });
    });
  });

  return result;
}

// 16. Find the spend-to-revenue efficiency ratio (spend per $1 of revenue) and list the least efficient (ratio >= 1)
export function query16_EfficiencyRatio(data) {
  return data
    .map(c => {
      const ratio = c.Revenue > 0 ? c.Spend / c.Revenue : Infinity;
      return {
        Campaign_ID: c.Campaign_ID,
        Channel: c.Channel,
        Spend: c.Spend,
        Revenue: c.Revenue,
        EfficiencyRatio: parseFloat(ratio.toFixed(4))
      };
    })
    .filter(c => c.EfficiencyRatio >= 1.0)
    .sort((a, b) => b.EfficiencyRatio - a.EfficiencyRatio);
}
