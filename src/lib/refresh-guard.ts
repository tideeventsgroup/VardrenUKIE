/** Accept a remote snapshot only if no writes or conflicts appeared since the request began. */
export function canApplySnapshot<T>(current:T[],acknowledged:T[],expected:T[],inFlight:boolean,hasConflicts:boolean):boolean{
  return !inFlight&&!hasConflicts&&current===expected&&acknowledged===expected;
}
