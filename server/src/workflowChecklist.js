const featureSections={
  'Facebook Page Optimization':{section:'Social profile optimization'},
  'Instagram Profile Optimization':{section:'Social profile optimization'},
  'LinkedIn Company Profile Optimization':{section:'Social profile optimization'},
  'YouTube Channel Optimization':{section:'Social profile optimization',scope:'youtube'},
  'Business details and profile':{section:'Google Business Profile',scope:'googleBusinessProfile'},
  'Photos, services and business hours':{section:'Google Business Profile',scope:'googleBusinessProfile'},
  'Reviews and responses':{section:'Google Business Profile',scope:'googleBusinessProfile'},
  'Content plan and calendar':{section:'Monthly content'},
  'Copy and creative production':{section:'Monthly content'},
  'Client approvals':{section:'Monthly content'},
  'Scheduling and publishing':{section:'Monthly content'},
  'Campaign setup and budget':{section:'Meta Ads',scope:'metaAds'},
  'Monitoring and optimization':{section:'Meta Ads',scope:'metaAds'},
  'Spend, leads, CPL and creative tracking':{section:'Meta Ads',scope:'metaAds'},
  'Performance and insights review':{section:'Monthly performance report'},
  'Prepare monthly report':{section:'Monthly performance report'},
  'Share report with client':{section:'Monthly performance report'},
  'Verify planned and published content':{section:'Final client review'},
  'Verify Meta Ads results':{section:'Final client review',scope:'metaAds'},
  'Client status and next-month priorities':{section:'Final client review'}
};

const legacyFeatureLabels={
  facebookProfile:'Facebook Page Optimization',
  instagramProfile:'Instagram Profile Optimization',
  linkedinProfile:'LinkedIn Company Profile Optimization',
  youtubeProfile:'YouTube Channel Optimization',
  gbpInformation:'Business details and profile',
  gbpPhotos:'Photos, services and business hours',
  gbpReviews:'Reviews and responses',
  contentCalendar:'Content plan and calendar',
  contentProduction:'Copy and creative production',
  clientApproval:'Client approvals',
  contentScheduling:'Scheduling and publishing',
  contentPublishing:'Verify planned and published content',
  adsSetup:'Campaign setup and budget',
  adsOptimization:'Monitoring and optimization',
  adsReview:'Spend, leads, CPL and creative tracking',
  analyticsReview:'Performance and insights review',
  reportPrepared:'Prepare monthly report',
  reportShared:'Share report with client',
  contentVerified:'Verify planned and published content',
  adsVerified:'Verify Meta Ads results',
  reportVerified:'Client status and next-month priorities',
  clientStatusReviewed:'Client status and next-month priorities'
};

function mergeStatus(current,next){
  if(current==='completed'||next==='completed')return 'completed';
  if(current==='na'||next==='na')return 'na';
  return 'pending';
}

export function createWorkflowItems(scope={},projects=[],previousItems=[]){
  const projectStatuses=new Map();
  const featureStatuses=new Map();
  previousItems.forEach(item=>{
    if(!['pending','completed','na'].includes(item.status))return;
    const projectId=item.key?.includes(':')?item.key.slice(0,item.key.lastIndexOf(':')):null;
    if(projectId){
      const identity=`${projectId}:${item.label}`;
      projectStatuses.set(identity,mergeStatus(projectStatuses.get(identity),item.status));
      return;
    }
    const feature=legacyFeatureLabels[item.key]||item.label;
    featureStatuses.set(feature,mergeStatus(featureStatuses.get(feature),item.status));
  });

  return projects.flatMap(project=>{
    const features=project.plan?.features||[];
    return features.map((feature,index)=>{
      const definition=featureSections[feature]||{section:'Other plan deliverables'};
      const identity=`${project._id}:${feature}`;
      return {
        key:`${project._id}:${index}`,
        section:definition.section,
        label:feature,
        projectName:project.title,
        planName:project.plan.name,
        scope:definition.scope,
        status:definition.scope&&scope[definition.scope]===false
          ?'na'
          :projectStatuses.get(identity)||featureStatuses.get(feature)||'pending'
      };
    });
  });
}
