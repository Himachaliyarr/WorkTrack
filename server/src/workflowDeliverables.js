export const deliverableKeys=['reels','carousel','staticPosts','stories','gmbPosts','adVideos'];

export function createWorkflowDeliverables(targets={},current={}){
  return Object.fromEntries(deliverableKeys.map(key=>[key,{
    planned:targets[key]??current[key]?.planned??0,
    completed:current[key]?.completed??0
  }]));
}

export function updateWorkflowDeliverables(current,updates){
  if(!updates||typeof updates!=='object'||Array.isArray(updates)){
    return {error:'Deliverables must be an object'};
  }
  const deliverables=createWorkflowDeliverables({},current);
  for(const key of Object.keys(updates)){
    if(!deliverableKeys.includes(key))return {error:`Unknown deliverable: ${key}`};
    const change=updates[key];
    if(!change||typeof change!=='object'||Array.isArray(change)){
      return {error:`${key} must include planned or completed counts`};
    }
    for(const count of ['planned','completed']){
      if(change[count]===undefined)continue;
      const value=Number(change[count]);
      if(!Number.isInteger(value)||value<0){
        return {error:`${key} ${count} must be a non-negative whole number`};
      }
      deliverables[key][count]=value;
    }
  }
  return {deliverables};
}
