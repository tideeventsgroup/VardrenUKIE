# Motorola Solutions Pronto: findings for Vardren

Researched 5 December 2026 from Motorola Solutions' public material, UK force case studies and trade press. This note captures what Pronto does for frontline officers and what Vardren should learn from it. Vardren follows Pronto's workflows but does not copy Motorola's visual design, icons or branding.

## What Pronto is

Pronto is a mobile policing platform built in Glasgow and used by UK forces including Police Scotland, West Yorkshire, Wiltshire, Cumbria and Surrey and Sussex. It puts an officer's shift onto one handheld device: notebook, checks, forms, statements and evidence, with the data flowing back to force systems without re-keying.

## Capabilities that matter to frontline officers

1. **Electronic pocket notebook (e-notebook).** The officer starts the shift in the app and records all shift activity there: typed or handwritten notes and photographs, all time and date stamped and fully auditable. Police Scotland's Tayside division logged 1.86 million shifts started and 2.2 million notebook entries in its first period of use.
2. **One search, many sources.** A single search box queries several back-office systems at once instead of the officer radioing a control room and waiting. Police Scotland saw calls to its national enquiry unit fall sharply.
3. **Enter once, reuse everywhere.** Data captured once auto-populates later forms and processes, with mandatory fields and pick lists to cut errors and duplication.
4. **Smart forms and business processes.** Many processes (stop and search, roads policing, tickets, witness statements) live in one app, and some forms can be printed at the scene.
5. **Offline first.** Officers keep working with no signal; activity syncs automatically when coverage returns. One action can send information to several systems.
6. **Evidence and audit trail.** Every record is stamped, auditable and stored securely for evidential and management use. Later releases link body-worn video directly so footage is tagged automatically rather than uploaded and tagged by hand.
7. **Supervisor oversight.** "Pronto Manager" gives supervisors access to officers' notebook records for review.
8. **Measured time savings.** Police Scotland estimated 673,274 officer hours a year saved, mainly from less travel back to station, fewer call-backs and no double-keying. Surrey and Sussex cut driver identification at the roadside from 16 minutes to 5.

## What this means for Vardren

| Pronto lesson | How Vardren applies it (private and retail security) |
|---|---|
| The shift is the unit of work | Officer home is built around the current shift: site, duty status, tasks, briefings, and a notebook timeline that starts when the shift starts. |
| Notebook is the spine | The notebook is the default record. Incidents, sightings and statements can be created from a notebook entry without re-entering anything. Finalised entries lock; corrections are separate amendments. |
| One search box | Universal search across Vardren's own records only (persons, vehicles, incidents, exclusions, intelligence, notebook, evidence, documents). It must never imply access to PNC, DVLA or other police databases. |
| Enter once | Shared record pickers and auto-fill: a person, vehicle or location captured once is selected, not retyped, in later forms. |
| Offline is normal, not an error | Retail stockrooms and car parks have poor signal. Every write shows a clear local, queued, syncing, synced or failed state. Nothing unsynced is ever shown as submitted. |
| Audit by default | Every record shows who, when and what changed, with a visible audit trail and chain of custody for evidence. |
| Supervisors see the frontline | Supervisor review queues for notebooks, incidents and intelligence in Vardren Command and the desktop portal. |
| Measure time saved | The desktop overview should report operational value (reports completed in shift, time to submit), which is how Pronto sells itself to forces and how Vardren can sell itself to retailers. |

## Where Vardren deliberately differs

- **Audience and law.** Vardren serves security officers and retail crime teams working under UK GDPR, the Data Protection Act 2018 and SIA licensing, not police powers. Criminal offence data is handled with access restrictions, justification prompts and retention rules.
- **No police systems.** No PNC, DVLA, CHS, facial recognition or person tracking. Information is labelled by source organisation and reliability, and allegations are kept distinct from verified facts.
- **Multi-tenant.** Contractors and retailers share intelligence across organisations with controlled distribution, which a single-force tool does not need.
- **Own visual language.** Vardren uses its own palette (Midnight Navy, Signal Blue), Inter and JetBrains Mono, and Lucide icons. Workflows and generic policing terms follow Pronto (Kyle, 7 Dec 2026); Motorola's screens, icons and branding are not copied.

## Deeper research, 7 December 2026

Kyle asked for Vardren to work like Pronto. This section collects everything public about how Pronto behaves. **Confirmed** means a public source states it. **Inferred** means it is our reading of a source, or common UK practice, and needs checking with someone who uses Pronto day to day. Motorola does not publish screenshots, training manuals or screen layouts, so exact screen design is not verifiable from public sources. Vardren copies the workflows, not Motorola's visual design, names or branding.

### Shift and folders
- **Confirmed:** the mobile client has a **Shift folder**, a **Tasks folder**, a notifications area and a map view of assigned incidents (G-Cloud 14 service definition).
- **Confirmed:** an **end-of-shift reminder** warns about unfinished documents. Shifts stay on the device for **30 days**.
- **Confirmed:** forms can be **handed over** to another user, with the full control history kept. Motorola calls this "Document handover" (an unfinished form is passed to another officer to finalise).
- **Confirmed:** draft data is saved and encrypted on the device until submitted.
- **Inferred:** the officer starts the shift in the app and everything they create sits in that shift's folder.

### Pocket notebook (ePNB)
- **Confirmed:** notebook forms are **Text Entry, Person, Vehicle, Location, Organisation and Property**. Every entry is auto-stamped with date, time and location (G-Cloud 14).
- **Confirmed:** entries hold typed or handwritten notes, photographs and signatures. They are time and date stamped and fully auditable.
- **Confirmed:** supervisors and managers can read officers' notebooks through **Pronto Manager**.

### Forms and validation
- **Confirmed:** field colours are **yellow with an asterisk** for a mandatory field not yet complete, **white** for optional and **red** for invalid. Section headers are **grey** when not required and **yellow** when mandatory information is missing.
- **Confirmed:** validation happens in real time as the officer types. Pre-submission checks apply the receiving system's rules.
- **Confirmed:** field types are free text, picklist (including multi-select and "learn terms"), date and time, yes/no, location (eastings/northings), number, signature, photograph, sketch, fingerprint and barcode or plate scan.
- **Confirmed:** forms support **multiple officers**: one primary officer, plus secondary officers who add persons, vehicles and property.
- **Confirmed:** data captured once (for example from a search) copies automatically into later forms ("smart linking").

### Statements
- **Confirmed:** the electronic witness statement follows the NPIA electronic witness statement business rules, including **locking the statement in blocks of 10 lines**.
- **Confirmed:** the witness or a responsible person reviews the statement and signs electronically. The statement is then locked, can be printed as a PDF, and goes straight to the case file.
- **Confirmed:** a **continuation statement** can be created from an existing one. Structured data is copied over and a cross-referenced log entry is made automatically.
- **Confirmed:** **remote (telephone) witness statements**. The officer takes the statement by phone, and the witness gets a link by email to a secure portal with a unique reference, where they **sign or reject** it. The signed statement then appears in the officer's pocket notebook and in the records system. Usage reportedly reached about 500 a day.
- **Confirmed (Police Scotland):** statements once written in a notebook and transcribed are now typed directly into Pronto, with mandatory fields and pick-lists. Dictation exists, but officers check the text with the witness because of dialect.

### Search
- **Confirmed:** a single **POLE entry** (person, object, location, event) searches several systems at once, and results can fill form fields.
- **Vardren difference:** Vardren searches only its own records. It never implies access to PNC, CHS, DVLA or any other police system.

### Tasks, incidents and supervision
- **Confirmed:** tasks are assigned to a user, a group or a geofence, and can close manually or expire automatically.
- **Confirmed:** officers can **self-assign or self-deploy** to incidents and change status from the device. Arriving in a geofence prompts a status update.
- **Confirmed:** supervisors (sergeants and inspectors) can **check and return forms**, create tasks and run reports. Workflow states move "forwards" and "backwards".
- **Confirmed:** "Golden Hour" actions are created automatically when a crime is classified (Lancashire).

### Sync and offline
- **Confirmed:** the client keeps a local secure database. By default uploads are queued after **30 seconds of inactivity** and downloads run **every 30 minutes**. There is a **manual sync button**. Searches need a connection.
- **Confirmed:** session and inactivity timeouts, and biometric sign-on.

### Body-worn video
- **Confirmed:** body-worn camera clips can be viewed and linked to any Pronto form in the field. An end-of-shift prompt for untagged evidential footage was planned.

### What Vardren now does (7 December 2026)
- A Shift folder shows every document from this shift: what needs action, what is waiting for someone else, and what has been submitted. Documents can be handed over to a colleague on the same site.
- End shift checks for unfinished documents first and keeps the shift on the device for 30 days.
- Notebook entry types match Pronto: Text entry, Person, Vehicle, Location, Organisation, Property, each auto-stamped.
- Smart forms use the yellow, white and red field states and yellow or grey section markers.
- Statements can be taken in person or by telephone. A telephone statement sends a link so the witness can sign or reject it, and the result comes back as a notification. Read-back shows the text locked in numbered blocks of 10 lines. A continuation statement can be started from a submitted one.
- The status strip shows the last sync time and has a manual Sync button.
- A document a supervisor returns shows in the officer's Shift folder as Returned, with the reason, ready to correct or hand over.

### Still unverified (need a Pronto user to confirm)
- Exact screen layouts, menu order, icons and home screen arrangement.
- Whether Police Scotland's build uses the same statement page and 10-line rules as England and Wales.
- The exact wording of prompts, buttons and status names on the device.
- How a shift is started and ended on screen.

### Additional sources
- [Pronto G-Cloud 14 service definition (Crown Commercial Service)](https://assets.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-14/documents/581292/843953428343808-service-definition-document-2024-05-03-1013.pdf)
- [Pronto data sheet](https://www.motorolasolutions.com/content/dam/msi/docs/en-xu/public-safety/pronto-datasheet.pdf)
- [Pronto electronic witness statement](https://www.motorolasolutions.com/content/dam/msi/docs/en-xu/public-safety/pronto_electronic_witness_statement.pdf)
- [Pronto roads policing module](https://www.motorolasolutions.com/content/dam/msi/docs/en-xu/public-safety/pronto_roads_policing_module.pdf)
- [Policing Insight: Optimising investigations with Pronto](https://policinginsight.com/feature/advertisement/optimising-investigations-with-pronto/)
- [Lancashire Constabulary VB400 and Pronto case study](https://www.motorolasolutions.com/content/dam/msi/docs/en-xu/public-safety/Pronto_VB400_Lancashire_Constabulary_Case_Study.pdf)
- [West Yorkshire PCC: digital mobile policing (2019)](https://westyorkshire-pcc.gov.uk/sites/default/files/2019-11/item_5_-_digital_mobile_policing.pdf)
- [Computer Weekly: How Police Scotland deployed mobile comms](https://www.computerweekly.com/news/252520612/How-Police-Scotland-deployed-mobile-comms-for-integrated-services)
- [BAPCO 2017: Airwave Pronto presentation](https://www.motorolasolutions.com/content/dam/msi/docs/en-xu/events/bapco2017_pronto_david_robinson.pdf)
- [Motorola: remote telephone statements (2020)](https://www.motorolasolutions.com/newsroom/press-releases/motorola-solutions-provides-new-features-to-its-pronto-mobile-solution-to-h.html)

## Vardren Evidence (7 December 2026)

Kyle first asked for Axon evidence links, then said "no build my own version in the system". Vardren now has its own evidence store, **Vardren Evidence**, and does not link out to Axon. The Axon research below is kept because it shows what police and retailers expect from a digital evidence system.

### How Axon Evidence works (public sources)
- **Confirmed:** each item has a details page with **ID, Title, Categories, Assigned to and Recorded on**, plus Uploaded by, Uploaded on, Tags, Evidence group and Description. Retention follows the category. There are Notes, Markers and clips, Redaction and Cases tabs (Axon help: evidence details page).
- **Confirmed:** the **audit trail** is a chronological, immutable record of every view, update, share, case addition and deletion. It is exported as a PDF from the evidence page (Axon help: audit trail).
- **Confirmed:** items can be shared internally or with an **external share link**, and cases can be shared with partners such as the CPS with metadata and audit information (Axon help; G-Cloud 14 listing).
- **Confirmed:** files carry a forensic SHA hash and UK data is hosted in the United Kingdom (NBCC retailer guidance; G-Cloud 14).
- **Confirmed:** retailers and the public can submit CCTV and images through a secure request link (Axon Citizen / public evidence submission). The files go into the agency's evidence with full audit trail and chain of custody (NBCC; Police Magazine, 2017).
- **Confirmed (Pronto):** Pronto links body-worn video to any form in the field over Bluetooth, and an end-of-shift prompt for untagged evidential footage was planned (Lancashire case study).
- **Inferred:** a security company would use its own Axon Evidence tenant, or links shared by the force. Vardren cannot see police Axon tenants.

### What Vardren Evidence does (prototype, mock data only)
- **One store for everything:** body-worn video, CCTV exports, photos, audio, receipts and documents, each with an Vardren evidence ID (`EVD-<site>-NNNN`). Originals are hashed (SHA-256) on upload and never changed.
- **Details:** title, incident, categories, recorded on, recorded by, source device, size, retention and hash, with a **Verify integrity** check.
- **Categories and retention:** Evidential keeps the item until the case closes plus 6 years; other categories 13 months; untagged items are deleted after 31 days. All retention periods are placeholders for Kyle to set.
- **Chain of custody:** every view, tag, link, redaction, share, revoke and integrity check is logged with time and person. It can be exported as a custody report.
- **Viewer:** a play and scrub bar showing camera time.
- **Redaction:** blur faces, number plates or screens, mute audio, or trim. This makes a working copy (`EVD-…-W1`) linked to the original; the original is unchanged.
- **Sharing with police:** a secure, time-limited link for one named officer, with force, police reference, 7, 14 or 30 day expiry, and view-only or download. Officers request it; supervisors approve and send; shares can be revoked.
- **Request footage:** a secure upload link to a store, venue or member of the public. Files arrive in Vardren Evidence hashed and tagged to the incident.
- **Where evidence appears:** incident Overview (by tag), notebook entries (explicit link), statement productions or exhibits ("I can identify …, held in Vardren Evidence as EVD-QGT-0096, labelled SJL/1"), and the shift folder. End of shift warns about untagged body-worn video.
- **Desktop portal:** an Evidence table with categories, share counts and the chain of custody.
- **Code:** `src/prototype/evidence/vault.tsx`, data in `src/services/mock/data/ops.ts` (`Evidence`, `EvidenceShare`), service contract `EvidenceService`.

### Still to decide for a real build
- Where media is stored, encryption, and UK data residency.
- How body-worn cameras dock and upload (vendor SDK or docking station export).
- Retention periods per client and per category, and the legal basis (UK GDPR, CCTV code of practice).
- How police receive shares: a link to Vardren, or export to the force's own system.

### Axon sources
- [Axon help: evidence details page](https://www.axon.com/help/axon-evidence/software/axon-evidence/evidence/manage-evidence/evidence-details-page.htm)
- [Axon help: audit trail](https://www.axon.com/help/axon-evidence/software/axon-evidence/audit-trail/audit-trail.htm)
- [Axon Evidence on G-Cloud 14](https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud-14/services/235501581421077)
- [National Business Crime Centre: DEMS guidance for retailers (2022)](https://nbcc.police.uk/images/2023/News%202023/DEMS%20Retailer%20Document_Final_2022.pdf)
- [Police Magazine: Axon public evidence submission](https://www.policemag.com/articles/axon-public-evidence-submission)

## Police records systems: NEC Connect and Niche RMS (7 December 2026)

Kyle asked for Vardren to be built using NEC's police records management system and Niche RMS as the model, for security companies and their officers only (not police). Kyle confirmed first aid and event security stay, as things security officers do.

Both vendors publish marketing pages only; detailed screens and data models are not public. Sources are the vendor pages, NEC's G-Cloud listing and product catalogue, and Niche's response to a New York State RMS tender. Points marked **Confirmed** are stated in those sources; **Inferred** are our reading.

### What the two systems do
- **Confirmed (NEC):** one "Person, Object, Location and Event (POLE)" data store; records grouped into "problems"; officers "alerted to duplicates" at the point of entry; "each new record gets to work immediately, triggering tasks"; record-level security with flags; auditing; match and merge; decision trees; notifications; native mobile (Connect Go) that works offline and syncs; Power BI reporting and mapping; partner access "without the need for a police account"; Proactive Management Plans with objectives and action plans for groups of events, people or locations; property managed "from seizure to disposal" with a fully audited transaction log.
- **Confirmed (Niche):** modules for investigation, general incidents, custody, intelligence, property and evidence, case preparation, vulnerability and forensics; "persistent identifiers"; review and approval; workflow inboxes; body-worn video linked to reports; open APIs. From the tender response: flags on any record type, shown in red wherever the record appears, with start and expiry dates and a reminder to the owner; cautions on master index records shown in search results; personal and unit task lists that supervisors can see; task workflow templates; unlimited reports linked to one incident; files attached to people, addresses, vehicles and property; 350+ standard reports and scheduled report runs; property check-in and check-out to storage locations with signatures.
- **Inferred:** both centre on a master index (one record per real person, vehicle, place or item) with every event linking to it by role. Search quality (sounds-like, partial matches) and duplicate merging are what keep that index useful.

### What Vardren adopted, adapted or left out
**Adopted (security-company version):**
- **Vardren Records:** one record per person, vehicle, location, organisation and item of property (POLE plus organisation), linked by role (Subject, Complainer, Witness, Staff member, Vehicle used, Location of incident, Store, Item recovered…) to incidents, notebook entries, statements, evidence, exclusions and intelligence.
- **Warning flags:** Violence towards staff, Excluded, Weapon seen, Vulnerable, Repeat location, Known to police, Staff safety. They show on every screen where the record appears, even to officers who cannot open a restricted record, and expire unless reviewed.
- **Duplicate check at entry and merge:** "sounds like" matching while typing a new record or a person on an incident; supervisors merge and the old reference points to the survivor.
- **Record-level security and audit:** people and vehicles involved as subjects are restricted to retail crime officers and supervisors; every view, link, flag and merge is logged.
- **Supervisor review queue:** submitted incidents and exclusions wait for a supervisor, with automatic checks (people linked, CCTV held, property booked in, statement outstanding). Approve or return with a note.
- **Tasks triggered by records:** approving a theft creates "Ask the store for CCTV within 1 hour", "Check Vardren Records", "Consider an exclusion notice" and a client report entry.
- **Problem solving plans:** repeat issues (e.g. fragrance theft in the east mall) with objectives, actions, linked incidents and records.
- **Property:** lost, recovered and seized items with storage location, seal number, check-out, return to owner, hand to police and disposal, each signed for.
- **Reports:** client incident summary, repeat locations, flags due for review, property in store, records awaiting review, possible duplicates.

**Adapted:** police "crime recording" becomes incidents; "custody" becomes detentions and handover to police inside the incident; "partner access" becomes secure links for police and clients (already in Vardren Evidence); "missing person" stays as the existing lost child and welfare forms.

**Left out (police-only):** custody suites and PACE, charging and case files for prosecutors, court results, warrants, forensics, crime classification rules (NCRS, Home Office Counting Rules), and national police systems (PNC, PND).

### Not verified
- How NEC and Niche screens look or exact field lists (no public screenshots or manuals).
- Whether security firms may hold the same data police do: people records with flags are criminal offence data under UK GDPR and need a lawful basis, an appropriate policy document and short retention. Needs Kyle's data protection advice before a real build.
- The "sounds like" match in the prototype is a simple Soundex; a real build needs a proper fuzzy match.

### RMS sources
- [NEC: police records management system](https://www.necsws.com/sectors/public-safety/police-records-management-system/)
- [NEC Connect (Ireland page)](https://www.necsws.com/ireland/solutions/operational-police-software/police-records-management-system)
- [NEC Connect catalogue (PDF)](https://www.necsws.com/wp-content/uploads/2022/11/Connect-Catalogue.pdf)
- [NEC Connect SaaS on G-Cloud](https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud/services/899802019200944)
- [NEC: what are police records management systems](https://www.necsws.com/article/public-safety/what-are-police-records-management-systems)
- [Niche RMS](https://nicherms.com/) and [Niche platform](https://nicherms.com/platform/)
- [Niche response to New York State RMS requirements (PDF)](https://online.ogs.ny.gov/purchase/snt/awardnotes/7360022802RFQ18-02_E_RMS_Attachment1.pdf)
- [East Midlands Niche update, Leicestershire Police and Crime Panel (PDF)](https://democracy.leics.gov.uk/documents/s114830/Niche.pdf)

## Sources

- [Pronto application overview (PDF)](https://aem-cloud-prod-cdn.motorolasolutions.com/content/dam/msi/docs/en-xu/public-safety/pronto_application_overview.pdf)
- [Pronto Police Scotland case study (PDF)](https://aem-cloud-prod-cdn.motorolasolutions.com/content/dam/msi/docs/en-xu/public-safety/Pronto_Police_Scotland_Case_Study.pdf)
- [Computer Weekly: Motorola enhances mobile policing workflows with next-gen Pronto](https://www.computerweekly.com/news/252475063/Motorola-enhances-mobile-policing-workflows-with-next-gen-Pronto)
- [Motorola Solutions Pronto product page](https://www.motorolasolutions.com/en_xu/products/command-center-software/field-response-and-reporting/pronto.html)
- [Police Scotland to deploy Pronto (press release, 2019)](https://motorolasolutions.com/newsroom/press-releases/police-scotland-to-deploy-motorola-solutions-pronto-leading-digital-policin.html)
