create database ROI_DM

SELECT *  FROM [ROI_DM].[dbo].[marketing_roi_dataset]

--Write a query to calculate ROI percentage.
WITH revenue AS(
SELECT SUM(revenue) AS total_revenue,SUM(spend) AS total_investment
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
),
profit AS (
SELECT (total_revenue-total_investment) AS net_profit,total_investment
FROM revenue
)
SELECT CAST(ROUND((net_profit/total_investment)*100.0,2) AS VARCHAR(10)) +'%' AS ROI_PERCENTAGE
FROM profit;

--Write a query to calculate ROI percentage for each campaign.
SELECT campaign_ID,ROUND(((revenue-spend) /spend)*100.0,2) AS ROI
FROM [ROI_DM].[dbo].[marketing_roi_dataset]

--Find the top 5 campaigns with the highest ROI.
SELECT TOP 5 
	campaign_ID,
	ROUND(((revenue-spend) /spend)*100.0,2) AS ROI
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
ORDER BY ROI DESC

--Calculate the average click-through rate (CTR) for each channel.
SELECT 
	Channel,
	SUM(Clicks)*100/SUM(Impressions) AS CTR
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY Channel

--Show the monthly trend of total spend vs revenue.
select 
	YEAR(end_date) as year, 
	MONTH(end_date) AS month,sum(spend) AS total_spend,
	sum(revenue) AS total_spend
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY MONTH(end_date), YEAR(end_date)
ORDER BY year ASC ,month ASC

--Find the conversion rate per channel and rank channels by performance.
SELECT 
	channel,
	SUM(conversions)*100/SUM(clicks) AS coversion_rate,
	DENSE_RANK() OVER(ORDER BY SUM(conversions)*100/SUM(clicks))
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY Channel

--List the 10 longest running campaigns based on campaign duration.
SELECT TOP 10 
	CAMPAIGN_ID,Start_Date,
	End_Date, 
	DATEDIFF(DAY,Start_Date,End_Date) AS duration
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
ORDER BY duration DESC

--Identify all loss-making campaigns where spend is greater than revenue.
SELECT 
	Campaign_ID,
	spend,
	Revenue
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
where spend>revenue

--Compute the cumulative spend and cumulative revenue over time.
SELECT Campaign_ID,end_date,
	SUM(spend) OVER(ORDER BY end_date) AS cum_spend,
	SUM(Revenue) OVER(ORDER BY  end_date) AS cum
FROM [ROI_DM].[dbo].[marketing_roi_dataset]

--Determine the percentage revenue contribution of each channel.
SELECT channel,
	SUM(REVENUE) AS revenue,
	SUM(SUM(Revenue)) OVER() AS REV_CONT_PER,
	SUM(Revenue) * 100.0 / SUM(SUM(Revenue)) OVER() AS REV_CONT_PER
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY channel

--For each channel, find the best performing campaign by ROI.
SELECT channel,Campaign_ID FROM
	(
	SELECT channel,
		campaign_id,
		ROUND((spend * 100/revenue),2) AS ROI,
		RANK() OVER(partition by channel ORDER BY ROUND((spend * 100/revenue),2)) AS BEST_PERF
	FROM [ROI_DM].[dbo].[marketing_roi_dataset]
	) RNK
WHERE BEST_PERF=1

--Find the top 3 channels by ROI in each month.
SELECT month, year,Channel FROM
	(
		SELECT MONTH(end_date) AS month, YEAR(end_date) as year,Channel,
		ROUND((spend * 100/revenue),2) AS ROI,
		RANK() OVER (PARTITION BY YEAR(end_date),month(end_date) ORDER BY ROUND((revenue-spend * 100/revenue),2)DESC) AS rnk	
		FROM [ROI_DM].[dbo].[marketing_roi_dataset]
	) t
WHERE rnk IN (1,2,3)

--Identify campaigns that are in the top 10% of revenue but bottom 10% of conversion rate.

WITH con_rate AS (
    SELECT 
        Campaign_ID,
        Revenue,
        (Conversions * 100.0 / Clicks)  AS conversion_rate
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
  AND c.conversion_rate <= t.cr_10th;

--Calculate the average campaign duration (in days) per channel and compare them.
SELECT 
	channel, 
	AVG(DATEDIFF(DAY,start_date,end_date)) AS avg_camp_duration,
	RANK() OVER(ORDER BY AVG(DATEDIFF(DAY,start_date,end_date))DESC) AS position
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
GROUP BY channel

--Use a window function to rank campaigns by ROI within each channel.
SELECT channel,
	campaign_id,
	RANK() OVER(PARTITION BY channel order BY ROI) AS rnk
	FROM
(
SELECT channel,
	campaign_id,
	(((revenue-spend)/spend)*100.0)  AS ROI
	FROM [ROI_DM].[dbo].[marketing_roi_dataset]
)t

--Find the spend-to-revenue efficiency ratio (spend per $1 of revenue) for each campaign, and list the least efficient campaigns.
SELECT campaign_id,
	(spend/revenue) AS spend_to_revenue_efficiency_ratio
FROM [ROI_DM].[dbo].[marketing_roi_dataset]
WHERE (spend/revenue)>=1
ORDER BY spend_to_revenue_efficiency_ratio DESC
