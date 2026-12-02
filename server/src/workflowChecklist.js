export const workflowChecklist=[
  {key:'facebookProfile',section:'Social profile optimization',label:'Facebook page details and profile are optimized'},
  {key:'instagramProfile',section:'Social profile optimization',label:'Instagram profile, bio and highlights are optimized'},
  {key:'linkedinProfile',section:'Social profile optimization',label:'LinkedIn company profile is optimized'},
  {key:'youtubeProfile',section:'Social profile optimization',label:'YouTube channel details and branding are optimized',scope:'youtube'},
  {key:'gbpInformation',section:'Google Business Profile',label:'Business information, services and contact details are accurate',scope:'googleBusinessProfile'},
  {key:'gbpPhotos',section:'Google Business Profile',label:'Photos, updates and business hours are reviewed',scope:'googleBusinessProfile'},
  {key:'gbpReviews',section:'Google Business Profile',label:'Customer reviews and responses are reviewed',scope:'googleBusinessProfile'},
  {key:'contentCalendar',section:'Monthly content',label:'Monthly content plan and calendar are prepared'},
  {key:'contentProduction',section:'Monthly content',label:'Content copy and creative assets are prepared'},
  {key:'clientApproval',section:'Monthly content',label:'Content is approved by the client'},
  {key:'contentScheduling',section:'Monthly content',label:'Approved content is scheduled'},
  {key:'contentPublishing',section:'Monthly content',label:'Content is published and deliverables are verified'},
  {key:'adsSetup',section:'Meta Ads',label:'Campaign setup, audience and budget are reviewed',scope:'metaAds'},
  {key:'adsOptimization',section:'Meta Ads',label:'Campaign performance is monitored and optimized',scope:'metaAds'},
  {key:'adsReview',section:'Meta Ads',label:'Spend, leads, CPL and best creative are recorded',scope:'metaAds'},
  {key:'analyticsReview',section:'Monthly performance report',label:'Monthly channel performance and insights are reviewed'},
  {key:'reportPrepared',section:'Monthly performance report',label:'Monthly performance report is prepared'},
  {key:'reportShared',section:'Monthly performance report',label:'Monthly performance report is shared with the client'},
  {key:'contentVerified',section:'Final client review',label:'Planned and published content totals are verified'},
  {key:'adsVerified',section:'Final client review',label:'Meta Ads delivery and results are verified',scope:'metaAds'},
  {key:'reportVerified',section:'Final client review',label:'Reporting and next-month priorities are reviewed'},
  {key:'clientStatusReviewed',section:'Final client review',label:'Final client status review is completed'}
];

export function createWorkflowItems(scope={}){
  return workflowChecklist.map(item=>({
    key:item.key,
    section:item.section,
    label:item.label,
    status:item.scope&&scope[item.scope]===false?'na':'pending'
  }));
}

export function excludedWorkflowKeys(scope={}){
  return new Set(workflowChecklist.filter(item=>item.scope&&scope[item.scope]===false).map(item=>item.key));
}
