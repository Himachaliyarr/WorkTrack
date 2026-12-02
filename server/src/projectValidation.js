export function isValidProjectClientId(value){
  return typeof value==='string'&&/^[a-f\d]{24}$/i.test(value);
}

export function filterValidProjectClientIds(values){
  return [...new Set(values.filter(isValidProjectClientId))];
}
