export const clientLimits={questionBytes:5*1048576,questionImportBytes:8*1048576,questionExpandedBytes:32*1048576};
export function configureLimits(values){for(const key of Object.keys(clientLimits))if(Number.isSafeInteger(values?.[key])&&values[key]>0)clientLimits[key]=values[key];}
