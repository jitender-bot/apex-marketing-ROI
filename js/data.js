// Seedable random number generator for consistent data across loads
function createRandom(seed) {
  return function() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate the mock dataset representing the [ROI_DM].[dbo].[marketing_roi_dataset] table
export function generateMarketingData() {
  const random = createRandom(42); // fixed seed
  const channels = ['Search', 'Social Media', 'Email', 'Affiliate', 'Referral', 'Display'];
  
  const dataset = [];
  const totalCampaigns = 120;
  
  // Dates spanning 2025-01-01 to 2026-06-30
  const baseStartDate = new Date('2025-01-01').getTime();
  const timeSpan = new Date('2026-06-01').getTime() - baseStartDate;
  
  for (let i = 1; i <= totalCampaigns; i++) {
    const campaignId = `CAMP-${1000 + i}`;
    
    // Choose channel
    const channel = channels[Math.floor(random() * channels.length)];
    
    // Campaign Start Date
    const startMs = baseStartDate + (random() * timeSpan);
    const startDateObj = new Date(startMs);
    // Campaign Duration in days (7 to 90 days)
    let durationDays = Math.floor(7 + random() * 83);
    
    // Specific adjustment for duration rankings (Query 7: longest-running campaigns)
    // Let's make a few campaigns extremely long
    if (i === 12) durationDays = 145; // CAMP-1012
    if (i === 45) durationDays = 132; // CAMP-1045
    if (i === 78) durationDays = 128; // CAMP-1078
    if (i === 95) durationDays = 120; // CAMP-1095
    if (i === 110) durationDays = 115; // CAMP-1110

    const endDateObj = new Date(startDateObj.getTime() + durationDays * 24 * 60 * 60 * 1000);
    
    // Format dates as YYYY-MM-DD
    const formatDate = (d) => d.toISOString().split('T')[0];
    const startDate = formatDate(startDateObj);
    const endDate = formatDate(endDateObj);
    
    // Spend between $2,000 and $100,000
    const spend = Math.round(2000 + random() * 98000);
    
    // Clicks & Impressions
    // Impressions: 20,000 to 1,500,000
    const impressions = Math.round(20000 + random() * 1480000);
    
    // Clicks based on channel's typical Click-Through Rate (CTR)
    // Typical CTR: Search (3-5%), Social (1.5-3%), Email (2-4%), Affiliate (1-2%), Referral (1.5-4%), Display (0.4-1%)
    let baseCtr = 0.02;
    if (channel === 'Search') baseCtr = 0.04;
    else if (channel === 'Email') baseCtr = 0.03;
    else if (channel === 'Social Media') baseCtr = 0.022;
    else if (channel === 'Affiliate') baseCtr = 0.015;
    else if (channel === 'Referral') baseCtr = 0.028;
    else if (channel === 'Display') baseCtr = 0.007;
    
    // Add noise to CTR
    const ctr = Math.max(0.001, baseCtr + (random() - 0.5) * 0.01);
    const clicks = Math.round(impressions * ctr);
    
    // Conversions based on typical Conversion Rate (CR)
    // Typical CR: Search (3-6%), Social (1.5-4%), Email (4-8%), Affiliate (1.5-3%), Referral (2-5%), Display (0.5-1.5%)
    let baseCr = 0.03;
    if (channel === 'Search') baseCr = 0.045;
    else if (channel === 'Email') baseCr = 0.06;
    else if (channel === 'Social Media') baseCr = 0.028;
    else if (channel === 'Affiliate') baseCr = 0.022;
    else if (channel === 'Referral') baseCr = 0.04;
    else if (channel === 'Display') baseCr = 0.01;
    
    // Add noise to CR
    const cr = Math.max(0.002, baseCr + (random() - 0.5) * 0.02);
    const conversions = Math.round(clicks * cr);
    
    // Revenue factor based on channel, with noise and ROI settings
    // Some channels perform better. We also introduce anomalies.
    let roiMultiplier = 1.35; // base 35% ROI
    if (channel === 'Search') roiMultiplier = 1.65; // +65%
    else if (channel === 'Email') roiMultiplier = 1.85; // +85%
    else if (channel === 'Social Media') roiMultiplier = 1.15; // +15%
    else if (channel === 'Display') roiMultiplier = 0.75; // -25% (often loss-making)
    else if (channel === 'Affiliate') roiMultiplier = 1.25; // +25%
    
    // Introduce custom variations for specific campaigns
    let revenue = Math.round(spend * (roiMultiplier + (random() - 0.5) * 0.9));
    
    // Specific adjustments for SQL Query 8: Loss-making campaigns (spend > revenue)
    if (i % 8 === 0) {
      // Force loss
      revenue = Math.round(spend * (0.4 + random() * 0.4)); // 20% to 60% loss
    }
    
    // Specific adjustments for SQL Query 13: Anomaly campaigns
    // (Top 10% of revenue but bottom 10% of conversion rate)
    // Let's create two highly notable anomalies:
    if (i === 57) {
      // Force high revenue, very low conversion rate (high spend, low CTR but big purchase size)
      // Actually we need to make conversion_rate = conversions / clicks bottom 10%.
      // Let's make impressions = 2,000,000, clicks = 100,000, conversions = 100 (CR = 0.1%), spend = 80,000, revenue = 400,000
      dataset.push({
        Campaign_ID: 'CAMP-1057',
        Start_Date: '2025-05-10',
        End_Date: '2025-07-15',
        Spend: 85000,
        Revenue: 480000,
        Clicks: 95000,
        Impressions: 1900000,
        Conversions: 85, // CR = 0.089% (very low)
        Channel: 'Display'
      });
      continue;
    }
    if (i === 104) {
      // Another anomaly: Top 10% revenue, Bottom 10% conversion rate
      dataset.push({
        Campaign_ID: 'CAMP-1104',
        Start_Date: '2026-02-01',
        End_Date: '2026-04-10',
        Spend: 90000,
        Revenue: 510000,
        Clicks: 120000,
        Impressions: 2400000,
        Conversions: 96, // CR = 0.08% (very low)
        Channel: 'Social Media'
      });
      continue;
    }
    
    // Avoid double counting Campaign IDs
    dataset.push({
      Campaign_ID: campaignId,
      Start_Date: startDate,
      End_Date: endDate,
      Spend: spend,
      Revenue: revenue,
      Clicks: clicks,
      Impressions: impressions,
      Conversions: conversions,
      Channel: channel
    });
  }
  
  return dataset;
}
