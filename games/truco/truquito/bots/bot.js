export const find = (legal, type, call)=>legal.find((a)=>a.type === type && (call === undefined || a.type === 'envido' && a.call === call));
