export function buildProjectReadFilter(user,assignedClientIds=[],projectId){
  const filter=projectId?{_id:projectId}:{};
  if(user.role!=='admin')filter.client={$in:assignedClientIds};
  return filter;
}
