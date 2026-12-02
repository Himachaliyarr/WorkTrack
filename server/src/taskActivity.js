export function getTaskActivityMessage(message,changes){
  if(typeof message==='string'&&message.trim())return message.trim();
  const changedFields=Object.keys(changes).filter(key=>changes[key]!==undefined);
  if(!changedFields.length)return null;
  return changedFields.every(key=>key==='status'||key==='progress')
    ?'Task progress updated'
    :'Task details updated';
}
