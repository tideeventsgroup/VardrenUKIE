"use client";
import * as React from "react";
import { suite, type EmployeeLite, type SuiteApps } from "./client";

type Directory = { employees: EmployeeLite[]; sites: { id: string; name: string }[]; me: EmployeeLite | null; canPick: boolean };
const Context = React.createContext<Directory>({ employees: [], sites: [], me: null, canPick: false });

/** The people and sites the signed-in person may choose from, loaded once and shared by every form. */
export function DirectoryProvider({ home, children }: { home: SuiteApps; children: React.ReactNode }) {
  const [employees, setEmployees] = React.useState<EmployeeLite[]>([]);
  const [canPick, setCanPick] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    suite<EmployeeLite[]>("employees.list", { status: ["active", "onboarding"] }).then((list) => { if (live) { setEmployees(list); setCanPick(true); } }).catch(() => { if (live) { setEmployees(home.employee ? [home.employee] : []); setCanPick(false); } });
    return () => { live = false; };
  }, [home.employee]);
  const value = React.useMemo(() => ({ employees, sites: home.sites, me: home.employee, canPick }), [employees, home.sites, home.employee, canPick]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useDirectory = () => React.useContext(Context);
