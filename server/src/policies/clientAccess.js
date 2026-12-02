export function buildClientReadFilter(user,clientId){
  const filter=clientId?{_id:clientId}:{};
  if(user.role!=='admin')filter.accountManager=user._id;
  return filter;
}
