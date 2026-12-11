import type { Metadata } from "next";
import { ButtonLink, Container, Eyebrow, Heading, Lead, Section } from "@/components/marketing/ui";
import { catalogue, groupNames, type AppGroup } from "@/config/catalogue";

export const metadata: Metadata = {
  title: "Platform",
  description: "Every module in Opero: incidents, notebooks, evidence, statements, medical and welfare records, health and safety, and event control.",
};

const groupBlurbs: Record<AppGroup, string> = {
  core: "The everyday record: notes, incidents, tasks, patrols, handover and documents.",
  intel: "Intelligence reports, person and vehicle records, sightings, investigations and cases, with evidence and statements attached.",
  medical: "Medical incidents, welfare and safeguarding, restricted to people with the right qualification and permission.",
  security: "Access, keys, alarms and the records that follow physical interventions, ejections and searches.",
  safety: "Inspections, risk assessments, near misses, fire safety and RIDDOR review in one place.",
  events: "Event control logs, zones, capacity, briefings, escalation and debriefing.",
};

const order: AppGroup[] = ["core", "intel", "security", "medical", "safety", "events"];

export default function PlatformPage() {
  return (
    <>
      <section className="bg-(--opero-midnight-navy) py-20 sm:py-24">
        <Container>
          <Eyebrow tone="dark">Platform</Eyebrow>
          <Heading as="h1" tone="dark" className="mt-4 max-w-3xl">One platform for the whole operation.</Heading>
          <Lead tone="dark" className="mt-5 max-w-2xl">Officers use Opero Mobile, control rooms use Opero Command, and administrators configure the rest. They all read and write the same record, so what an officer saves is what control and supervisors see.</Lead>
        </Container>
      </section>

      <Section>
        <div className="grid gap-8 md:grid-cols-3">
          {[
            ["Opero Mobile", "The officer’s workspace on their own device. Guided forms, a notebook, incident reporting, patrol and handover, with an emergency alert always within reach."],
            ["Opero Command", "A live picture of incidents and communications for control rooms and supervisors, with review queues and approvals."],
            ["Opero Admin", "Organisation set-up for your administrators: sites, members, roles, retention, integrations and the evidence and approval rules."],
          ].map(([name, body]) => (
            <div key={name} className="rounded-2xl border border-slate-200 bg-(--opero-cloud-grey) p-6">
              <h2 className="text-xl font-semibold text-(--opero-midnight-navy)">{name}</h2>
              <p className="mt-2 leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="grey">
        <div className="max-w-2xl">
          <Eyebrow>Modules</Eyebrow>
          <Heading className="mt-3">Switch on what you use. Hide what you don’t.</Heading>
          <Lead className="mt-4">Your administrators decide which modules are available and who can use them. Every module below is part of the platform.</Lead>
        </div>
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {order.map((group) => {
            const apps = catalogue.filter((app) => app.group === group);
            return (
              <section key={group} aria-labelledby={`group-${group}`} className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 id={`group-${group}`} className="text-lg font-semibold text-(--opero-midnight-navy)">{groupNames[group]}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{groupBlurbs[group]}</p>
                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {apps.map(({ id, name, Icon }) => (
                    <li key={id} className="flex items-center gap-2.5 text-[15px] text-slate-700">
                      <Icon className="size-4 shrink-0 text-(--opero-signal-blue)" aria-hidden />{name}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-3">
          {[
            ["Roles that match your structure", "Security officers, supervisors, control room operators, medical responders, clinical leads and administrators each get the tools and permissions their job needs, and your administrators can adjust them."],
            ["Statements by jurisdiction", "Witness and officer statements follow the terminology and signing approach for Scotland, England, Wales or Northern Ireland, based on where the site is."],
            ["Connect your other systems", "Store integration credentials securely for rostering and other tools, and preview a roster before you rely on it."],
          ].map(([title, body]) => (
            <div key={title}>
              <h3 className="text-lg font-semibold text-(--opero-midnight-navy)">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      <section className="bg-(--opero-midnight-navy)">
        <Container className="flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center">
          <h2 className="max-w-xl font-brand text-3xl font-extrabold tracking-tight text-white">Want to see it working with your sites and roles?</h2>
          <ButtonLink href="/contact" arrow>Request a demo</ButtonLink>
        </Container>
      </section>
    </>
  );
}
