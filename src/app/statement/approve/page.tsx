import type { Metadata } from "next";
import { StatementApproval } from "./statement-approval";
export const metadata: Metadata = { title:"Review witness statement", referrer:"no-referrer",robots:{index:false,follow:false} };
export default function ApprovalPage() { return <StatementApproval />; }
