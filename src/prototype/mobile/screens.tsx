"use client";
import { RecordsHub, More } from "./hub";
import { Documents } from "../documents/library";
import { ShiftFolder } from "./shift";
import type * as React from "react";
import { Home, Launcher, SearchScreen, Activity, Profile } from "./home";
import { Notebook, NotebookNew, NotebookEntry } from "./notebook";
import { IncidentList, IncidentDetail, IncidentNew } from "./incidents";
import { IntelFeed, IntelDetail, Exclusions, ExclusionDetail, Cases } from "./records";
import { RecordsSearch, RecordView, RecordNew, PropertyStore, ReviewQueue, Problems, ProblemView } from "../records/rms";
import { EvidenceList, EvidenceItem, EvidenceNew } from "../evidence/vault";
import { Tasks, Briefings, Handover, Patrols, SiteInfo, FormsLibrary, Safety, Comms, Chat, Occurrence, Crowd } from "./ops";
import { AppScreen } from "./app-screen";
import { MedicalDashboard, MedicalSummary, EprfList, Eprf } from "../medical/medical";

/** Screen registry for the mobile app's internal navigation stack. */
export const screens: Record<string, React.ComponentType> = {
  "records-hub": RecordsHub, more: More, shift: ShiftFolder, home: Home, search: SearchScreen, activity: Activity, profile: Profile, launcher: Launcher,
  notebook: Notebook, "notebook-new": NotebookNew, "notebook-entry": NotebookEntry,
  incidents: IncidentList, incident: IncidentDetail, "incident-new": IncidentNew,
  records: RecordsSearch, record: RecordView, "record-new": RecordNew, property: PropertyStore, reviews: ReviewQueue, problems: Problems, problem: ProblemView,
  persons: RecordsSearch, vehicles: RecordsSearch, intel: IntelFeed, "intel-detail": IntelDetail,
  exclusions: Exclusions, exclusion: ExclusionDetail, evidence: EvidenceList, "evidence-item": EvidenceItem, "evidence-new": EvidenceNew, cases: Cases,
  tasks: Tasks, briefings: Briefings, handover: Handover, patrols: Patrols, "site-info": SiteInfo, documents: Documents, forms: FormsLibrary,
  safety: Safety, comms: Comms, chat: Chat, occurrence: Occurrence, crowd: Crowd,
  app: AppScreen, medical: MedicalDashboard, "medical-summary": MedicalSummary, "eprf-list": EprfList, eprf: Eprf,
};
