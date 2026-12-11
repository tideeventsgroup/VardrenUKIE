import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, ClipboardCheck, FileSignature, Lock, MessagesSquare, Radio, Settings2, ShieldCheck, Smartphone, UsersRound, Building2, Store, Ticket, ArrowRight, FolderLock, WifiOff, ScrollText } from "lucide-react";
import { ButtonLink, Container, Eyebrow, Heading, Lead, Section } from "@/components/marketing/ui";
import { ConsoleMock, IntegrityMock, OfflineMock, PhoneMock } from "@/components/marketing/visuals";

export const metadata: Metadata = {
  title: "Operational software for UK security companies",
  description: "Opero gives security companies one secure platform for incidents, evidence, witness statements, handovers and control room operations. One officer. One device. One platform.",
};

const problems = [
  { title: "Paper notebooks and photos", body: "Handwritten notes are hard to search, easy to lose and slow to turn into something a client or a court can use." },
  { title: "Messaging apps and spreadsheets", body: "Evidence in personal phones, incidents in chat threads and handovers in a spreadsheet leave you without a single, reliable record." },
  { title: "Tools that stop at the control room", body: "Control sees one picture and officers see another. Supervisors chase updates by phone instead of seeing them as they happen." },
];

const modules = [
  { icon: Smartphone, name: "Opero Mobile", body: "A focused workspace on the officer’s own device: notebook, incidents, patrols, handover and an emergency alert within reach." },
  { icon: Radio, name: "Opero Command", body: "A live operational picture for control rooms and supervisors, so everyone works from the same record." },
  { icon: FolderLock, name: "Opero Evidence", body: "Evidence is hashed on upload, originals stay locked, and every action is added to the chain of custody." },
  { icon: FileSignature, name: "Witness statements", body: "Statements follow the wording rules for the site’s jurisdiction and can be shared with a witness by private link to sign or query." },
  { icon: MessagesSquare, name: "Opero Connect", body: "Direct messages, groups and announcements tied to your sites, with files and read receipts kept inside your organisation." },
  { icon: Settings2, name: "Opero Admin", body: "Roles, sites, members, retention and integrations managed by your own administrators, without a call to a vendor." },
];

const audiences = [
  { icon: Building2, title: "Contract guarding", body: "Run many sites and clients from one platform, with each officer seeing only the sites they are assigned to." },
  { icon: Store, title: "Retail and loss prevention", body: "Record incidents, person and vehicle information and exclusions consistently, and package evidence for the police." },
  { icon: Ticket, title: "Events and door supervision", body: "Event control logs, briefings, zones, medical coordination and emergency escalation in one place." },
  { icon: UsersRound, title: "Control rooms", body: "Dispatch and monitor incidents, welfare checks and communications without re-keying anything from paper." },
];

const steps = [
  { n: "01", title: "Capture it once", body: "Officers record incidents, notes, photos and statements on their device with guided forms. Records are saved as they type." },
  { n: "02", title: "Control it live", body: "Supervisors and control see updates as they arrive, review and approve through workflows you configure, and keep everyone informed." },
  { n: "03", title: "Close it out properly", body: "Evidence, statements and the audit trail stay together, ready for the client, the police or your own review." },
];

const controls = [
  "Sign-in with authenticator-app two-factor verification",
  "Role-based access, limited to the sites a person works at",
  "Eight-hour sessions, with sign-out of other devices",
  "Private evidence storage with short-lived access links",
  "Audit history for sensitive actions and approvals",
  "Retention review you schedule. No automatic deletion",
];

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden bg-(--opero-midnight-navy)">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_80%_-10%,rgba(37,99,235,0.35),transparent),radial-gradient(40rem_24rem_at_0%_100%,rgba(96,165,250,0.12),transparent)]" />
        <Container className="relative grid items-center gap-14 py-20 sm:py-28 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Eyebrow tone="dark">Operational software for security companies</Eyebrow>
            <Heading as="h1" tone="dark" className="mt-5">Empowering the frontline.</Heading>
            <Lead tone="dark" className="mt-6 max-w-xl">Opero gives your officers, supervisors and control room one secure platform for incidents, evidence, witness statements and handovers. Captured once, on the officer’s device, and ready when the client or the police ask for it.</Lead>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/contact" arrow>Request a demo</ButtonLink>
              <ButtonLink href="/platform" variant="secondaryDark">Explore the platform</ButtonLink>
            </div>
            <p className="mt-6 text-sm text-slate-400">One officer. One device. One platform.</p>
          </div>
          <div className="relative flex flex-col items-center gap-6 lg:items-end">
            <ConsoleMock />
            <div className="lg:-mt-16 lg:mr-auto lg:-translate-x-6"><PhoneMock /></div>
          </div>
        </Container>
      </section>

      <Section>
        <div className="max-w-2xl">
          <Eyebrow>The problem</Eyebrow>
          <Heading className="mt-3">Your records are only as good as where they live.</Heading>
          <Lead className="mt-4">Most security companies run on a mix of notebooks, messaging apps and spreadsheets. It works until someone needs the full story.</Lead>
        </div>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {problems.map((item) => (
            <li key={item.title} className="rounded-2xl border border-slate-200 bg-(--opero-cloud-grey) p-6">
              <h3 className="text-lg font-semibold text-(--opero-midnight-navy)">{item.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{item.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="grey">
        <div className="max-w-2xl">
          <Eyebrow>The platform</Eyebrow>
          <Heading className="mt-3">Everything a shift needs, in one place.</Heading>
          <Lead className="mt-4">Opero covers the operational record from the first note to the final approval, with each part built to work with the others.</Lead>
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(({ icon: Icon, name, body }) => (
            <li key={name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex size-11 items-center justify-center rounded-xl bg-(--blue-50) text-(--opero-signal-blue)"><Icon className="size-5" aria-hidden /></span>
              <h3 className="mt-5 text-lg font-semibold text-(--opero-midnight-navy)">{name}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{body}</p>
            </li>
          ))}
        </ul>
        <Link href="/platform" className="mt-10 inline-flex items-center gap-2 font-semibold text-(--opero-signal-blue) hover:underline">See every module <ArrowRight className="size-4" aria-hidden /></Link>
      </Section>

      <Section>
        <div className="max-w-2xl">
          <Eyebrow>How it works</Eyebrow>
          <Heading className="mt-3">From the first note to the final sign-off.</Heading>
        </div>
        <ol className="mt-12 grid gap-8 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.n} className="border-t-2 border-(--opero-signal-blue) pt-5">
              <p className="font-brand text-sm font-extrabold text-(--opero-signal-blue)">{step.n}</p>
              <h3 className="mt-2 text-xl font-semibold text-(--opero-midnight-navy)">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="navy">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow tone="dark">Evidence you can stand behind</Eyebrow>
            <Heading tone="dark" className="mt-3">Originals stay untouched. Every step is recorded.</Heading>
            <Lead tone="dark" className="mt-4">Files are fingerprinted with a SHA-256 hash when they are uploaded and can be re-checked at any time. Copies are separate records linked back to the original, and sharing with the police is approved, time-limited and revocable.</Lead>
            <ul className="mt-6 grid gap-3 text-slate-200">
              {["Chain of custody for every viewing, copy and share", "Integrity check on demand against the stored hash", "Supervisor approval before anything is disclosed"].map((item) => (
                <li key={item} className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-(--opero-light-blue)" aria-hidden />{item}</li>
              ))}
            </ul>
          </div>
          <IntegrityMock />
        </div>
      </Section>

      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <OfflineMock />
          <div>
            <Eyebrow>Built for the real world</Eyebrow>
            <Heading className="mt-3">Plant rooms and basements don’t have signal. Your records still need to be saved.</Heading>
            <Lead className="mt-4">Operational records are encrypted and queued on the device, survive a reload and are sent automatically when the connection comes back. If someone else has updated the same record, you choose which version stands. Nothing is overwritten silently.</Lead>
            <ul className="mt-6 grid gap-3 text-slate-700">
              <li className="flex gap-3"><WifiOff className="mt-0.5 size-5 shrink-0 text-(--opero-signal-blue)" aria-hidden />Pending records are visible so nothing goes missing</li>
              <li className="flex gap-3"><Lock className="mt-0.5 size-5 shrink-0 text-(--opero-signal-blue)" aria-hidden />Encrypted on the device and tied to the person’s account</li>
            </ul>
          </div>
        </div>
      </Section>

      <Section tone="grey">
        <div className="max-w-2xl">
          <Eyebrow>Who it’s for</Eyebrow>
          <Heading className="mt-3">Designed around how UK security companies work.</Heading>
        </div>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {audiences.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-5 rounded-2xl border border-slate-200 bg-white p-6">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-(--opero-midnight-navy) text-white"><Icon className="size-5" aria-hidden /></span>
              <div><h3 className="text-lg font-semibold text-(--opero-midnight-navy)">{title}</h3><p className="mt-1 leading-relaxed text-slate-600">{body}</p></div>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <Eyebrow>Security and control</Eyebrow>
            <Heading className="mt-3">You decide who sees what.</Heading>
            <Lead className="mt-4">Sensitive records such as medical, safeguarding and statements are protected by permissions your organisation controls, with the actions that matter written to an audit history.</Lead>
            <ButtonLink href="/security" variant="secondaryLight" arrow className="mt-8">How Opero protects your data</ButtonLink>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {controls.map((item, index) => {
              const Icon = [Lock, UsersRound, ClipboardCheck, FolderLock, ScrollText, BellRing][index];
              return (
                <li key={item} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4 text-[15px] leading-snug text-slate-700">
                  <Icon className="mt-0.5 size-5 shrink-0 text-(--opero-signal-blue)" aria-hidden />{item}
                </li>
              );
            })}
          </ul>
        </div>
      </Section>

      <section className="bg-(--opero-signal-blue)">
        <Container className="flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="font-brand text-3xl font-extrabold tracking-tight text-white sm:text-4xl">See Opero on your own sites.</h2>
            <p className="mt-3 text-lg text-blue-100">Tell us about your operation and we’ll show you how it would work for your officers and your control room.</p>
          </div>
          <ButtonLink href="/contact" className="bg-white text-(--opero-midnight-navy) hover:bg-slate-100" arrow>Request a demo</ButtonLink>
        </Container>
      </section>
    </>
  );
}
