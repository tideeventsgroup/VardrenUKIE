"use client";
import { LiveAdministration } from "./admin-live";

/** Company administration. Everything here reads and writes the signed-in company's own settings. */
export function AdminApp() { return <LiveAdministration />; }
