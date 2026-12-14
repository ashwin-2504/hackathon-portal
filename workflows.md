# PravaraHack — Product Workflows, Business Rules & Implementation Specification

> **Purpose:** This document defines the intended product behavior and the rules an implementation agent must follow when auditing, correcting, and extending PravaraHack.
>
> **Institutional context:** Pravara Rural Engineering College (PREC), Loni, Maharashtra.
>
> **Product goal:** Provide one reliable platform where students can discover collegiate hackathons, understand eligibility, register individually or in teams, collaborate, submit projects, receive event updates, and view outcomes; organizers can create and operate events; authorized judges can evaluate submissions; and institutional administrators can oversee the platform.
>
> **Important:** This is a desired-behavior specification, not proof that the current repository implements every item. The agent MUST inspect the actual codebase and distinguish existing behavior from missing, incorrect, partially implemented, and proposed behavior.

---

## 0. Mandatory Instructions for the Coding Agent

### 0.1 Repository-first rule

Before editing anything:

1. Inspect the repository structure, `package.json`, framework configuration, Prisma schema and migrations, authentication configuration, route handlers, server actions, components, tests, environment-variable examples, and seed scripts.
2. Read the current implementation of every route and action related to the workflows in this document.
3. Trace each important flow end to end: UI → client validation → server action/API → authentication and authorization → database mutation → response → cache invalidation or notification → resulting UI.
4. Record the observed behavior. Do not treat statements in this document or an older workflow document as proof of implementation.
5. Identify mismatches, regressions, security issues, data-integrity risks, dead code, and missing functionality before changing code.
6. Preserve existing working behavior and the current visual design system unless a change is necessary to satisfy a rule in this specification or the user explicitly requests a redesign.

### 0.2 Source-of-truth hierarchy

When sources conflict, use this order:

1. Explicit product requirements confirmed by the project owner.
2. This document's **MUST** rules, except where marked as a decision requiring confirmation.
3. Existing database constraints and migrations, after verifying whether they are intentional and correct.
4. Existing code behavior, which may be the defect being fixed.
5. Older documentation, comments, demo data, screenshots, or assumed behavior.

Do not silently preserve a bug just because the old documentation calls it implemented. Do not silently introduce a major product decision that is marked unresolved.

### 0.3 Required audit report before substantial implementation

Produce a concise audit with:

- Route and module inventory.
- Data model and relationship inventory.
- Authentication and authorization findings.
- Workflow/state-machine findings.
- Critical defects, ranked by severity.
- Missing or contradictory business rules.
- A proposed implementation sequence and migration risks.
- Each finding labeled `CONFIRMED`, `PARTIAL`, `MISSING`, `DEFECT`, or `NEEDS DECISION`.

After the audit, proceed with safe, unambiguous fixes. Ask for clarification only when a genuinely unresolved product decision would materially affect data models, permissions, or user-facing commitments. Do not ask about details that can be safely inferred from existing project conventions.

### 0.4 Safe implementation rules

- Do not replace large files or rebuild modules wholesale without understanding their dependencies.
- Do not remove routes, schema fields, data, or UI controls merely because they are not mentioned here.
- Do not create a second implementation of a workflow when a shared service/action already exists.
- Put business-critical validation on the server. Client validation is for usability, not security.
- Use database transactions and constraints for invariants that must hold under concurrency.
- Validate all external input with the project's existing validation library or a consistent schema-validation approach.
- Never trust client-supplied `userId`, role, team membership, event ownership, score, status, or permission claims.
- Avoid exposing passwords, session tokens, join codes where not needed, private contact information, or internal administrative data in logs and public responses.
- Never use demo credentials or seeded privileged accounts in production.
- Never claim a feature is real-time unless the transport and invalidation strategy actually provide that behavior.
- Never claim a QR pass, email, push notification is operational unless the end-to-end implementation exists and is tested.
- Make migrations backward-compatible where practical; document any unavoidable data migration and rollback strategy.
- Do not disable security checks to make a UI path work.

### 0.5 Definition of completion

A workflow is not complete merely because a page renders. It is complete only when:

1. The authorized actor can perform the intended action.
2. Unauthorized actors are rejected on the server.
3. Inputs are validated and normalized.
4. Database invariants remain valid under duplicate requests and concurrent actions.
5. Success and failure states are understandable in the UI.
6. Relevant pages, counters, and notifications update using a documented strategy.
7. Tests cover the primary path, permission failures, invalid inputs, and relevant race conditions.
8. The implementation and this document agree.

---

## 1. Product Scope and Core Principles

### 1.1 Primary user goals

- Discover hackathons from one central catalog.
- Understand eligibility, dates, format, team size, tracks, prizes, rules, judging criteria, and venue before registering.
- Register solo or create/join a team without duplicate or inconsistent records.
- Manage a team and its project submission.
- Get timely, trustworthy updates about schedules, venue changes, deadlines, and urgent announcements.
- Check in at an in-person event through a verifiable participant pass.
- Allow assigned judges to score submissions consistently and fairly.
- Give organizers an operational view of participants, teams, submissions, announcements, attendance, and judging progress.
- Give platform administrators controlled oversight and an audit trail.

### 1.2 Product principles

1. **One authoritative record:** Each participant's registration, team membership, submission, attendance, and judging record must have a clear database source of truth.
2. **Public discovery, protected actions:** Public visitors may browse public event information. Mutations and private participant data require authentication and authorization.
3. **Least privilege:** A role grants only the actions needed for that role, within the relevant event or committee scope.
4. **Explicit lifecycle:** State transitions must be deliberate, validated, and auditable.
5. **No false promises:** Prizes, equipment, mentors, and venue access are confirmed only if organizers have actually committed to them and the platform communicates the terms accurately.
6. **Accessible by default:** Workflows must be keyboard accessible, understandable on mobile, and usable with screen readers.
7. **Recoverable operations:** Repeated requests, network failures, stale pages, and operator mistakes should not silently corrupt state.
8. **Clear ownership:** Every committee and event has a defined set of authorized managers; judges are assigned explicitly.

### 1.3 Event formats

The product may support:

- `IN_PERSON`: physical venue and attendance/check-in requirements.
- `ONLINE`: remote participation; physical desk check-in is not applicable unless a separate requirement is configured.
- `HYBRID`: remote and in-person participation, with the applicable attendance rules clearly specified.

### 1.4 Audience / eligibility

The current concept includes:

- `INTERNAL_ONLY`: limited to eligible students from PREC.
- `ALL_COLLEGES`: open to eligible students from other institutions as well as PREC students, subject to the published event rules.

Do not infer eligibility only from the UI. Every registration attempt must be checked server-side against the event's configured eligibility rules.

The labels above are not a substitute for a future extensible eligibility model. If the codebase already supports additional eligibility rules, preserve them and document their precedence.

---

## 2. Roles, Identity and Authorization

### 2.1 Keep identity dimensions separate

The system must not conflate these concepts:

- **Platform role:** broad account-level privilege, such as `STUDENT`, `FACULTY`, or `ADMIN` if these are the repository's actual enum values.
- **Institutional affiliation:** whether the user is an internal PREC student or an external participant, plus verified institution details where applicable.
- **Committee membership role:** the user's permissions within one specific committee.
- **Event assignment:** the user's permissions for one specific hackathon, such as organizer, check-in operator, mentor, or judge.
- **Team membership role:** the user's role within one specific team, such as leader or member.

A person may hold multiple scoped roles. One role must not automatically imply another. For example, being `FACULTY` does not by itself assign someone as a judge for every event; being a student does not automatically make them an organizer; and being a team leader does not grant access to event administration.

### 2.2 Role definitions

Use existing enum names if already established. If the current schema uses different names, map these concepts to the schema rather than introducing duplicate enums unnecessarily.

#### Guest
- Browse public event catalog and public event detail pages.
- Read public rules, schedules, tracks, prizes, and public announcements.
- Cannot register, view private participant information, submit projects, check in participants, manage events, or score submissions.

#### Authenticated participant
- Manage their own profile and registrations, within policy.
- Register for eligible events while registration is open.
- Create or join a team if the event permits it.
- View private details only for events they are registered for or otherwise authorized to access.
- View and update team/project information only within their permitted team role and event phase.
- Cannot view another participant's private pass, contact details, or registration record unless their scoped role requires it.

#### Team leader
- Perform all permitted participant actions for their own team.
- View and manage team membership according to event rules.
- Share the team's join code.
- Manage the team's submission if the product policy gives submission ownership to the leader.
- Cannot alter another team's membership, submission, scores, or registration.
- Cannot bypass team capacity, eligibility, or event deadlines.

#### Team member
- View their own team's roster and submission.
- Contribute to the project and edit submission fields only if the configured collaboration policy allows it.
- Cannot change the leader, remove other members, or transfer team ownership unless explicitly permitted.

#### Committee coordinator
- Access only assigned committees/events and the operational actions explicitly granted to coordinators.
- May perform participant check-in if assigned that capability.
- Must not automatically gain authority to create events, change judging assignments, edit event rules, or change committee ownership.

#### Committee co-manager
- Create and manage events only within their committee scope and the actions explicitly granted by the product.
- May manage event content and operational phases if assigned.
- Cannot transfer committee ownership or grant themselves higher privileges.

#### Committee owner
- Manage committee membership and roles within policy.
- Transfer committee ownership using a validated atomic operation.
- Manage events owned by that committee.
- Cannot bypass platform-admin restrictions, audit requirements, or event integrity rules.

#### Assigned judge
- View only the event's judging workspace and submissions they are authorized to evaluate.
- Submit and revise their own scores while the judging phase permits it.
- Cannot alter another judge's scores, alter submissions, register as a participant through judge privileges, or modify event lifecycle unless separately authorized.
- Assignment must be explicit and scoped to the event. General authentication or a `FACULTY` role is insufficient.

#### Platform administrator
- Perform platform-level management and oversight according to a narrowly defined admin policy.
- Access privileged actions only through server-side checks.
- Sensitive actions must be audited.
- Administrative access must not silently fabricate judge scores, participant check-ins, or event outcomes.

### 2.3 Authorization requirements

For every protected server action/API route, evaluate:

1. Is the requester authenticated?
2. Does the target resource exist?
3. Is the resource in the requester's authorized scope?
4. Does the requester's current role permit this exact action?
5. Is the resource in a lifecycle state that allows the action?
6. Are all submitted values valid and consistent with database state?

Reject by default when any condition fails. Do not rely on hidden buttons, route middleware alone, or client-side role checks.

### 2.4 Committee ownership transfer

- Only the current owner may initiate transfer.
- The target must be an existing eligible member of the same committee.
- The operation must be atomic: the target becomes owner and the previous owner is assigned the configured successor role, if that is the product's policy.
- A failure must leave the original ownership unchanged.
- Prevent two concurrent transfers from producing multiple owners or no owner.
- Record actor, target, committee, timestamp, and outcome in the audit log.
- If the target is already the owner, reject as a no-op with a clear response.
- A committee must not become ownerless unless the product explicitly supports a separate archived/unowned state.

### 2.5 Account and institutional verification

- Validate email format and normalize email consistently, typically by trimming whitespace and applying the application's chosen case-normalization policy.
- Enforce unique account email at the database level.
- Hash passwords with a maintained password-hashing library and appropriate parameters. Never store or log plaintext passwords.
- Validate PRN/roll number format according to institutional rules, but do not invent a format without confirmation from existing code or institutional policy.
- Do not claim that an institution, student, PRN, or college ID is verified merely because a user entered the value.
- If institution suggestions are provided, treat suggestions as convenience data, not proof of enrollment.
- Rate-limit account creation and login attempts where supported by the deployment architecture.
- Return generic authentication errors where needed to reduce account enumeration.
- Production must not expose quick-fill demo credentials or publicly usable seeded privileged accounts.

---

## 3. Domain Model and Data Integrity

### 3.1 Inspect before changing the schema

The earlier workflow document references models resembling `User`, `Committee`, `CommitteeMember`, `Hackathon`, `Registration`, `Team`, `TeamMember`, `Submission`, `JudgeScore`, and `Announcement`. Confirm the actual Prisma schema and migrations before using these names. Preserve existing model naming unless a necessary migration is justified.

### 3.2 Required conceptual relationships

At minimum, verify how the database represents:

- User accounts and sessions.
- User institutional profile and verification status.
- Committees and committee memberships.
- Hackathons and the owning committee.
- Event tracks, prizes, schedule milestones, rules, FAQs, and custom questions.
- Registrations and their status.
- Teams, team membership, leader identity, and join codes.
- Project submissions and their owning event/team or participant.
- Judge assignments and individual judge scores.
- Announcements and their publication/pinning state.
- Check-in/attendance events.
- Audit history for privileged and operational actions.

These are conceptual requirements, not a demand to create every model blindly. Use existing structures where they correctly represent the behavior. Avoid overloading unrelated JSON fields when normalized relations are needed for integrity, queryability, or permissions.

### 3.3 Database invariants

Enforce as much as possible through unique constraints, foreign keys, check constraints, and transactions:

- Account email is unique.
- A user cannot have duplicate registrations for the same hackathon.
- A user cannot be a member of the same team more than once.
- A team join code is unique within the intended scope. Global uniqueness is acceptable if existing behavior and indexes support it; otherwise use a scoped unique constraint and always validate event ownership.
- A team belongs to exactly one hackathon.
- A registration's team, if present, belongs to the same hackathon as the registration.
- A submission must belong to a valid event and to a valid team or individual registration according to the event's participation mode.
- A judge has at most one current score per submission unless the product explicitly supports multiple rubric rounds.
- Score values are within configured bounds.
- Committee membership uniqueness is enforced per user and committee.
- An event's slug is unique in the route scope.
- An event cannot have an invalid date range.
- Team capacity cannot be exceeded by concurrent joins.
- A user cannot register for an event that is closed, cancelled, or otherwise unavailable.

Where database constraints cannot express an invariant directly, enforce it in a transaction with appropriate locking or conditional updates, and test concurrency.

### 3.4 Registration and team data model caution

A registration and a team membership represent different facts. Avoid relying on two independent writable records without a transaction and consistency checks. If both `Registration.teamId` and `TeamMember` exist, create/update/delete them atomically and test that they never disagree. Define how a participant changes teams, leaves a team, or is removed. Do not invent a transfer flow that could allow a user to remain registered twice or bypass capacity.

### 3.5 QR pass security

- A pass must use a sufficiently unpredictable, non-sequential token or signed opaque identifier.
- A short display label is not a security credential.
- Do not encode personal information or authorization claims directly into a publicly readable QR code.
- A QR scan must resolve server-side to the registration and event, validate status, and enforce operator permission.
- Passes must be revocable or invalidated if the registration is cancelled/rejected.
- Do not mark a registration checked in merely because a QR image is displayed or a code is entered into an unprotected client form.

---

## 4. State Machines and Lifecycle Rules

### 4.1 Hackathon lifecycle

The current document mentions `DRAFT`, `PUBLISHED`, `REGISTRATION_OPEN`, `HACKING_LIVE`, `JUDGING`, and `COMPLETED`. Confirm the actual enum and determine whether `PUBLISHED` means publicly visible but not yet open for registration. Do not keep two statuses that mean the same thing without a defined distinction.

Recommended conceptual lifecycle:

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PUBLISHED: publish event details
    PUBLISHED --> REGISTRATION_OPEN: open registration
    REGISTRATION_OPEN --> HACKING_LIVE: start event
    HACKING_LIVE --> JUDGING: freeze submissions and begin evaluation
    JUDGING --> COMPLETED: finalize results
    DRAFT --> CANCELLED: cancel draft
    PUBLISHED --> CANCELLED: cancel before registration
    REGISTRATION_OPEN --> CANCELLED: cancel event
    HACKING_LIVE --> CANCELLED: emergency cancellation with explicit policy
    JUDGING --> CANCELLED: exceptional cancellation with explicit policy
    COMPLETED --> [*]
    CANCELLED --> [*]
```

This diagram is the target policy, not a claim that `CANCELLED` currently exists. The agent must inspect the enum and propose the smallest safe schema change if cancellation is absent. Do not add a new status without updating all status checks, filters, forms, seed data, tests, and UI labels.

#### State meanings

- `DRAFT`: editable by authorized organizers; not listed publicly unless a private preview is intentionally supported; no participant registration.
- `PUBLISHED`: public event details are visible; registration is not yet open. This state is useful only if publication and registration opening are separate actions.
- `REGISTRATION_OPEN`: eligible participants can register, subject to dates, capacity, and event rules.
- `HACKING_LIVE`: the event is underway; team operations and submissions are permitted according to deadlines and event configuration.
- `JUDGING`: submission content is frozen by default; assigned judges may evaluate. Any exception for late edits must be explicit, auditable, and consistently enforced.
- `COMPLETED`: results are finalized and the event is read-only except for explicitly permitted post-event corrections or archival actions.
- `CANCELLED`: event will not proceed or has been terminated. New registrations and submissions are disabled. Existing participants must receive a clear status/notice and any next-step instructions.

#### Transition guards

- Only an authorized event manager or platform administrator may change event status.
- Validate transitions against an explicit transition map; do not accept any enum value from the client.
- Opening registration requires the minimum required public event fields, valid dates, team-size configuration, eligibility rules, and any mandatory rules/terms.
- Starting the event requires the configured event to be eligible to start. If registration dates are advisory rather than authoritative, define that policy explicitly.
- Entering judging freezes submission mutation on the server, not only by hiding the form.
- Completing an event requires the configured judging/results policy to be satisfied, or an explicit authorized override with a reason.
- Reject invalid backward transitions such as `COMPLETED → REGISTRATION_OPEN` unless a separate, audited reopening procedure is designed.
- Every transition records actor, prior state, new state, timestamp, and optional reason.
- Concurrent transitions must not overwrite each other silently. Use conditional updates or transactions.

### 4.2 Registration lifecycle

The earlier document includes `PENDING`, `ACCEPTED`, `CHECKED_IN`, and `REJECTED`. Inspect whether capacity/waitlist/cancellation behavior is required. Do not assume registration is always automatically accepted.

Recommended conceptual lifecycle:

```mermaid
stateDiagram-v2
    [*] --> PENDING: registration submitted if approval is required
    [*] --> ACCEPTED: automatic admission if configured
    PENDING --> ACCEPTED: authorized approval
    PENDING --> REJECTED: authorized rejection
    ACCEPTED --> CHECKED_IN: verified arrival for in-person attendance
    CHECKED_IN --> ACCEPTED: authorized correction with reason
    PENDING --> WITHDRAWN: participant withdraws
    ACCEPTED --> WITHDRAWN: participant withdraws if policy permits
    REJECTED --> [*]
    WITHDRAWN --> [*]
    CHECKED_IN --> [*]
```

`WITHDRAWN` is proposed, not assumed to exist. If withdrawal is not supported, the UI must not imply it is. Decide whether a checked-in participant can be withdrawn and how that affects attendance records.

Rules:

- Registration must verify authentication, event existence, event state, registration window, eligibility, event capacity, duplicate registration, and participation mode.
- The default may be automatic `ACCEPTED` if that is the established product behavior. If so, record that as an explicit policy and ensure capacity is enforced atomically.
- `CHECKED_IN` is an attendance fact and should not be used as a generic registration status for online events unless the event has a defined attendance mechanism.
- A rejected or withdrawn registration must not retain an active team membership unless the team policy explicitly allows a pending/removed member state.
- Do not toggle arbitrary status values. Check-in should be an explicit action with a guarded correction flow.

### 4.3 Team lifecycle and membership

Team membership should support these conceptual actions:

- Create team and join code.
- Join team using valid code.
- View roster and capacity.
- Leader leaves or transfers leadership.
- Member leaves or is removed, if allowed by policy.
- Team dissolves, if no longer needed and if there are no protected records.
- Team submission is created/updated.

Rules:

- Team creation is permitted only if the event is open for registration and team participation is enabled.
- Joining requires a valid team code for the same event, available capacity, eligibility, no duplicate event registration, and no duplicate membership.
- Normalize codes consistently, for example trimming whitespace and converting to uppercase.
- Join codes must not be guessable at scale; rate-limit attempts where possible and return errors that do not reveal unnecessary team information.
- Generate codes with a bounded retry strategy and rely on a database unique constraint. If collisions persist, return a safe error instead of looping forever.
- Check capacity inside a transaction or using a concurrency-safe conditional operation. A preflight member count alone is not sufficient.
- A leader must not be removed while the team remains active without a defined leader-transfer or team-dissolution procedure.
- Team size counts must have one canonical definition. Specify whether the leader counts toward `maxTeamSize`; normally the leader is a team member and counts toward the limit.
- Team names and codes must be validated and safely rendered.
- Inter-college teams must follow the event's explicit `allowInterCollegeTeams` setting.
- A solo registration must be allowed only when `allowSolo` is true.
- Solo registration must not create a phantom team or team membership.
- If a solo participant later forms or joins a team, convert the registration and membership atomically and enforce team capacity. Preserve audit history.

### 4.4 Submission lifecycle

Recommended conceptual states:

- `NOT_STARTED`: no submission exists.
- `DRAFT`: submission exists but has not been formally submitted, if drafts are supported.
- `SUBMITTED`: submitted and visible to authorized judges.
- `LOCKED`: editing is disabled because the event entered judging or the submission deadline passed.
- `WITHDRAWN`: submission withdrawn if the policy permits it.

If the current schema does not have submission status, do not add it automatically unless needed. Event state and deadline can govern editability, but this must be consistent and tested.

Rules:

- Only a registered participant belonging to the relevant team/individual entry can create or update its submission.
- The submission must belong to the same event as the registration/team.
- Submission creation/update must be rejected when the event is not in a permitted state or the deadline has passed, unless an authorized extension is recorded.
- Validate URL schemes and length. Permit only expected schemes such as HTTPS for public links unless local development rules explicitly differ.
- Treat URLs as untrusted input. Do not fetch arbitrary user-supplied URLs server-side without SSRF protections.
- Store structured fields consistently: title, tagline, description, track, repository URL, demo URL, video URL, slide/deck URL, and timestamps as supported by the schema.
- Validate that the selected track belongs to the event.
- If only one submission is allowed per team, enforce uniqueness in the database.
- Team collaboration policy must be explicit: either the leader alone edits, or all team members can edit. The UI and server authorization must agree.
- Entering `JUDGING` must lock editing at the server action/API layer, including direct requests.
- Record submission creation and important revisions in audit history where practical.

### 4.5 Competition Results & Winner Declaration by Committee Managers (Judge System Removed)

- **Complete Removal of the Judge System:** The entire judge system, judge assignments, and points scoring workspaces have been completely removed as unnecessary for the collegiate platform.
- **Results Declared by Committee Managers:** Any of the committee managers (`OWNER` or `CO_MANAGER`, typically the 3 primary committee managers: Faculty Convener, President, and Tech Co-Manager) can directly review project submissions and declare the competition results.
- **Result Declaration Flow:**
  - Managers inspect submitted working prototypes, live demo URLs, and GitHub source code in the management console.
  - Managers designate winning teams for Grand Champion, Runner-Up, and track/special awards.
  - Managers provide official congratulatory and evaluative remarks.
  - Executing `declareHackathonResults` atomically updates `hackathon.results`, marks the competition as `COMPLETED`, and automatically publishes an official pinned announcement to all participants.
- **Public & Student Visibility:**
  - Official results and honors are prominently displayed on the public event page (`/hackathons/[slug]`).
  - Winning students see a celebratory award badge on their student dashboard (`/dashboard`).

### 4.6 Announcement lifecycle

- An announcement belongs to a specific event.
- Only authorized event managers may create, edit, pin, unpin, or archive announcements.
- Validate title/content length and allowed category.
- Support categories such as urgent, schedule, logistics, mentorship, and general only if these match the current schema/UI.
- `isPinned` controls presentation priority, not authorization.
- A pinned announcement must not be treated as delivered to every user. It is visible in the portal; email/push delivery is a separate capability.
- Define whether edits update an existing announcement or create a new record. Preserve timestamps and editor identity where practical.
- Cache revalidation may refresh pages, but do not label updates real-time unless polling, server-sent events, WebSockets, or another delivery mechanism is implemented.
- Critical announcements should include publication time and remain readable on mobile and assistive technology.

### 4.7 Attendance and check-in lifecycle

- Check-in applies only to registrations eligible for the event's attendance model.
- The operator must be authenticated and authorized for the event's check-in function.
- Verify the pass against server-side registration data and confirm the pass belongs to the event being operated.
- Show enough identity information to let the operator verify the participant, but only the minimum necessary personal information.
- Reject check-in for unknown, revoked, rejected, withdrawn, or wrong-event passes.
- Repeated scans should return an explicit “already checked in” result rather than silently toggling the user back to `ACCEPTED`.
- Corrections require a separate action, confirmation, and reason, and must be audited.
- Check-in writes must be idempotent under repeated clicks/scans.
- Keep attendance time and operator identity if supported; do not fabricate a timestamp client-side.
- Online event attendance should use a separate, clearly defined mechanism rather than reusing physical check-in semantics.

---

## 5. Canonical End-to-End User Workflows

Each workflow specifies the actor, preconditions, successful path, failure behavior, and required validation. The agent should map each workflow to actual routes/components/actions in the repository.

### WF-01: Public discovery

**Actor:** Guest or authenticated user.

**Goal:** Find a suitable hackathon and make an informed decision.

**Flow:**
1. Open the landing page or hackathon catalog.
2. View only events that are public and in a state intended for public display.
3. Filter/search by relevant metadata if those features exist or are in scope: event status, date, format, audience, department, theme, and location.
4. Open event details.
5. Review overview, eligibility, dates/time zone, registration deadline, team size, solo/inter-college policy, tracks, prizes, schedule, judging rubric, rules, FAQs, venue/online instructions.
6. Choose Register, Sign In, or View Dashboard according to authentication and registration state.

**Rules:**
- Do not expose draft events publicly by default.
- Avoid stale counts and countdowns. Clearly distinguish approximate cached information from authoritative state if necessary.
- Empty search results should provide a useful empty state and reset-filter action.
- A missing or unpublished event should return a proper not-found response rather than leaking private details.

**Acceptance criteria:** A guest can browse public events; draft/private events remain hidden; detail pages show correct eligibility and event phase; CTAs match the user's state; mobile layout remains usable.

### WF-02: Account registration

**Actor:** New participant.

**Goal:** Create an account with accurate profile information.

**Flow:**
1. Open registration page.
2. Select the applicable account type only if the product actually supports separate internal/external onboarding.
3. Enter name, email, password, and required institution details.
4. Validate inputs client-side for usability.
5. Submit to the server.
6. Server normalizes values, validates the request, checks duplicates, hashes the password, and creates the account transactionally where related records are created.
7. Return a clear success state and route to sign-in or authenticated dashboard according to existing auth behavior.

**Failure behavior:** Duplicate email, invalid fields, unavailable service, and validation errors must be handled without losing user input unnecessarily. Do not expose database errors or stack traces.

**Acceptance criteria:** Password is never stored plaintext; duplicate account creation is blocked at both application and database layers; affiliation is not falsely labeled verified; demo-only shortcuts are unavailable in production.

### WF-03: Sign in and session handling

**Actor:** Registered user.

**Flow:**
1. Enter credentials or use a supported authentication provider.
2. Server validates credentials and creates a session according to the configured Auth.js/NextAuth strategy.
3. Redirect to a validated internal callback URL or role-appropriate default route.
4. Protected routes re-check the session and resource authorization.
5. Sign-out invalidates the session as supported by the configured strategy.

**Rules:**
- Prevent open redirects. Callback destinations must be same-origin or explicitly allowlisted.
- Do not trust stale role claims indefinitely for privileged mutations. Re-check current database permissions for sensitive actions.
- Handle deleted/deactivated users and stale sessions safely.
- If JWT self-healing exists, test it; do not let it restore privileges from stale token claims.
- Production demo login controls must be disabled.

### WF-04: Register for a hackathon

**Actor:** Authenticated eligible participant.

**Preconditions:** Event exists, is public/available, registration is open, participant is eligible, registration is not duplicated, and capacity/policy permits enrollment.

**Flow:**
1. Open event details and choose Register.
2. If not signed in, authenticate and return to the intended registration page safely.
3. Server loads authoritative event and user state.
4. Validate eligibility, event status, registration window, capacity, participation options, and duplicate registration.
5. Participant chooses an allowed mode: create team, join team, or participate solo.
6. Collect only necessary registration fields and consent/acknowledgment required by event policy.
7. Persist registration and any team/membership records in one transaction.
8. Return confirmation with event name, participant/team state, and next steps.
9. Show the registration on the dashboard.

**Failure cases:** Registration closed, event full, event cancelled, internal-only restriction, duplicate registration, invalid team code, full team, solo disabled, inter-college team disabled, and database conflict.

**Acceptance criteria:** No unauthorized or duplicate registration can be created by direct server requests; concurrent registrations respect capacity; the dashboard reflects the saved state; errors are actionable.

### WF-05: Create a team

**Actor:** Authenticated participant.

**Preconditions:** Registration is open; team participation is enabled; participant is eligible and not already registered for the event.

**Flow:**
1. Choose Create Team.
2. Enter a team name and any required track preference.
3. Server validates the event and participant.
4. Generate a unique join code using a bounded retry process and a database unique constraint.
5. In one transaction, create the team, leader membership, and registration.
6. Confirm team creation and show the join code with clear sharing guidance.
7. Show current capacity and member roster.

**Acceptance criteria:** Leader counts toward team capacity; failure does not leave orphaned team/member/registration rows; join code uniqueness survives concurrency; code is not exposed on public event pages.

### WF-06: Join a team

**Actor:** Authenticated participant with a join code.

**Flow:**
1. Choose Join Team and enter the code.
2. Normalize the code.
3. Server validates event, registration window, code, team-event relationship, eligibility, inter-college rules, capacity, and duplicate membership/registration.
4. In a transaction, add membership and registration consistently.
5. Return team name, roster visibility permitted by policy, and registration confirmation.

**Failure behavior:** Invalid code, code for another event, full team, registration closed, already registered, eligibility mismatch, or concurrent final-seat conflict. Use a generic invalid-code response where revealing team existence would create abuse risk.

**Acceptance criteria:** Two users attempting to claim the final slot cannot both succeed; membership and registration cannot diverge; repeated requests are safe.

### WF-07: Solo participation

**Actor:** Authenticated participant.

**Preconditions:** Event allows solo participation and registration is open.

**Flow:**
1. Choose Solo / Individual Participation.
2. Select a track or provide required information.
3. Server validates the option and creates an individual registration.
4. Dashboard shows the event and solo status.
5. Submission ownership and judging linkage follow the documented individual-participation model.

**Acceptance criteria:** No phantom team is created; solo-disabled events reject the request server-side; the participant can submit only through the correct individual entry model.

### WF-08: Manage team membership

**Actor:** Team leader/member.

**Rules:**
- Show only information that team members are permitted to view.
- Define whether members can leave, leaders can remove members, and when membership becomes locked.
- Leadership transfer must be explicit, authenticated, and atomic.
- Removing a member must update linked registration state consistently and preserve audit history.
- Do not permit removing a leader without transferring leadership or dissolving the team according to policy.
- Do not permit changes that violate minimum/maximum team size, inter-college restrictions, or submission ownership.

**Acceptance criteria:** Every membership mutation has server authorization, transactional consistency, a clear result, and tests for duplicate/concurrent requests.

### WF-09: Organizer creates an event

**Actor:** Authorized committee owner/co-manager or explicitly assigned event creator.

**Flow:**
1. Open organizer dashboard.
2. Choose Create Hackathon.
3. Select the owning committee, if the platform uses committees.
4. Complete event details: title, slug, tagline, description, audience/eligibility, format, venue/online instructions, start/end times, registration window, team-size rules, solo/inter-college policy, tracks, prizes, schedule, rules, FAQs, judging rubric, capacity.
5. Validate required fields and cross-field constraints.
6. Save as draft by default unless the established product explicitly uses a different safe default.
7. Preview the public event page.
8. Publish when required fields and approvals are satisfied.
9. Open registration as a separate transition if the product uses separate `PUBLISHED` and `REGISTRATION_OPEN` states.

**Important:** The previous document says event creation immediately opens registration. Do not preserve that behavior automatically if it bypasses review or causes incomplete events to become publicly registerable. Inspect current product behavior and adopt a deliberate default.

**Acceptance criteria:** Unauthorized users cannot create events by calling the server action directly; invalid dates and team rules are rejected; draft events are not public; saved content survives reload; slugs are unique; creation failures do not leave partial records.

### WF-10: Edit event details

**Actor:** Authorized event manager.

**Rules:**
- Verify ownership/assignment and permission on the server.
- Validate every change against current event state and existing registrations/submissions.
- Changes to dates, eligibility, team size, judging rubric, venue may materially affect participants. Require confirmation and record an audit entry; notify affected users if the notification system supports it.
- Do not silently reduce max team size below current membership counts.
- Do not delete tracks/prizes/rules that existing registrations or submissions depend on without a migration/reassignment policy.
- Completed events are read-only by default; corrections require a dedicated authorized procedure.

### WF-11: Manage event lifecycle

**Actor:** Authorized event manager.

**Flow:**
1. View current state, key dates, registration count, team count, submission count, attendance, and judging progress.
2. Select a permitted transition.
3. Server verifies permission, transition legality, and prerequisites.
4. Ask for confirmation for consequential transitions such as starting, freezing submissions, completing, or cancelling an event.
5. Record the transition and invalidate relevant caches/views.
6. Send or surface a status announcement according to the product's notification capabilities.

**Acceptance criteria:** Illegal transitions are rejected; status changes affect server-side permissions immediately; stale UI cannot bypass the lifecycle; audit records exist; participants see accurate status and next steps.

### WF-12: Publish announcements

**Actor:** Authorized event manager.

**Flow:**
1. Open event management and announcements.
2. Enter title, content, category, and optional pin state.
3. Preview and submit.
4. Server validates permission and content.
5. Save announcement with actor and timestamp.
6. Revalidate relevant pages and use the actual configured delivery mechanism.
7. Show published status and allow authorized edits/archive according to policy.

**Acceptance criteria:** Participants cannot post organizer announcements; unpinned and pinned content display correctly; caching behavior is understood; urgent announcements remain accessible and do not rely only on color or animation.

### WF-13: Participant pass and check-in

**Actor:** Participant and authorized check-in operator.

**Participant flow:**
1. Open dashboard or event registration details.
2. View the pass only for an active eligible registration.
3. Present QR/pass at the venue.

**Operator flow:**
1. Sign in to the appropriate event operations console.
2. Select the correct event and check-in function.
3. Scan or enter the pass.
4. Server resolves the pass and validates event, registration state, and operator permissions.
5. Operator verifies the participant's identity using the event's policy.
6. Confirm check-in; server records it idempotently.
7. Display success or a specific safe error such as already checked in, invalid pass, wrong event, or registration not eligible.

**Acceptance criteria:** Pass cannot be used to check into another event; unauthorized operators cannot mutate attendance; duplicate scans do not toggle state backward; correction actions are audited; the pass is not merely a decorative icon.

### WF-14: Submit or revise a project

**Actor:** Authorized member of the event entry/team.

**Flow:**
1. Open submission page from event/dashboard.
2. Load the existing draft/submission if present.
3. Enter required project metadata and permitted artifact URLs.
4. Select a valid track.
5. Validate required fields, URL schemes, lengths, and ownership.
6. Server checks registration/team association, event state, deadline, and edit permissions.
7. Create/update the submission atomically.
8. Show a timestamped confirmation and current submission state.
9. On judging lock or deadline, disable editing in both UI and server logic.

**Acceptance criteria:** A participant cannot submit for another team; one-entry-per-team rules are enforced; a stale client cannot edit after freeze; URL validation and errors are clear; revisions update timestamps.

### WF-15: Judge Assignment (Removed)

*Note: The judge system and judge assignments have been completely removed from the platform. Results and awards are managed directly by committee leadership.*

### WF-16: Review Project Submissions

**Actor:** Committee Managers (Owner or Co-Managers).

**Flow:**
1. Open the organizer hackathon console (`/organizer/hackathons/[id]`).
2. Navigate to the **Submissions** tab.
3. Review prototype titles, descriptions, track designations, live demo links, and GitHub repositories submitted by student teams.
4. Verify code repositories and working demos.

**Acceptance criteria:** Submissions are visible to authorized committee managers; direct external links open securely; unsubmitted teams are clearly distinguished.

### WF-17: Declare Official Results & Complete Competition

**Actor:** Any of the committee managers (`OWNER` or `CO_MANAGER`).

**Flow:**
1. Open the **Results** tab in the management console.
2. Select winning teams from submitted projects for each designated award category (Grand Champion, Runner-Up, Track Honors).
3. Compose official committee remarks and congratulatory notes.
4. Click **Declare Results & Conclude Competition**.
5. Server executes an atomic transaction:
   - Stores `results` payload with declaring manager identity, timestamp, remarks, and designated winners.
   - Transitions event status to `COMPLETED`.
   - Automatically generates and pins an official announcement broadcast.
6. Public competition page and student dashboards update immediately with verified award badges and winning project links.

**Acceptance criteria:** Any committee manager (`OWNER` or `CO_MANAGER`) can declare results; non-managers and unauthenticated users are rejected; results cannot be submitted with an empty winners list; transition is atomic.

### WF-18: Committee administration

**Actor:** Eligible internal user and committee owner/co-manager.

**Creation:**
1. Verify the user meets the institution's committee-creation policy.
2. Validate name, slug, contact details, and required fields.
3. Create committee and initial owner membership atomically.
4. Prevent duplicate slugs and duplicate memberships.

**Membership:**
1. Only authorized roles can add/remove/update members.
2. Target account must exist unless invitation-by-email is an implemented feature.
3. Never describe an invitation as sent unless an email/notification was actually sent.
4. Do not allow direct assignment of `OWNER` through a generic role dropdown.
5. Protect the current owner from accidental removal/demotion.
6. Use the atomic ownership transfer workflow for leadership changes.

**Acceptance criteria:** External users cannot access internal committee management unless an explicit exception exists; every action is scoped to the correct committee; unauthorized direct action calls fail.

### WF-19: Profile and registration maintenance

**Actor:** Authenticated user.

The platform should provide a consistent way to view account details and active registrations. Profile fields that affect eligibility, institution identity, or judging conflict must be protected against arbitrary changes where verification is required.

- Users may edit ordinary profile fields allowed by policy.
- Email changes require appropriate verification if supported.
- Institution/PRN changes must not automatically convert an external user into an internally verified student.
- Users must not edit their platform role, committee roles, judge assignments, attendance status, or scores through profile APIs.
- Registration withdrawal/cancellation must follow an explicit policy and preserve audit history.

### WF-20: Platform administration and audit

**Actor:** Platform administrator.

- View platform-level counts and operational status within authorized scope.
- Manage account state and investigate reports using least privilege.
- Review audit entries for privileged actions, lifecycle transitions, ownership transfers, check-in corrections, judging corrections, and final-result changes.
- Avoid displaying unnecessary personal information in dashboards.
- Destructive actions require confirmation and, where appropriate, a reason.
- Do not permit routine admin UI to silently rewrite scores or attendance. Use explicit audited correction actions.

---

## 6. Route and Page Behavior

The old document lists 16 routes. Treat that list as a discovery hint, not a guaranteed current inventory. Inspect the actual App Router tree and update this section to match the repository after audit.

The following conceptual routes are expected if the existing product retains its current route scheme:

| Route path | Route concept | Public access | Auth required | Implemented authorization | Implementation Status |
|---|---|---|---|---|---|
| `/` | Landing catalog | Yes | No | Public; lists `PUBLISHED`, `REGISTRATION_OPEN`, `HACKING_LIVE`, `JUDGING`, `COMPLETED` | `IMPLEMENTED` |
| `/hackathons/[slug]` | Event details | Public for published | No | Returns 404 for `DRAFT` events unless committee organizer/admin | `IMPLEMENTED` |
| `/login` & `/register` | Sign in / register | Yes | No | Credentials provider. Dev personas hidden in production | `IMPLEMENTED` |
| `/dashboard` | Participant dashboard | No | Yes | Scoped to `session.user.id`; verified QR data URL passes | `IMPLEMENTED` |
| `/hackathons/[slug]/register` | Event registration | No | Yes | Enforces `REGISTRATION_OPEN`, `allowSolo`, internal college audience check | `IMPLEMENTED` |
| `/hackathons/[slug]/live` | Event live portal | Public overview | Conditional | Wi-Fi credentials restricted to registered attendees & organizers | `IMPLEMENTED` |
| `/hackathons/[slug]/submit` | Project prototype submission | No | Yes | Verifies team membership & locks submissions outside `HACKING_LIVE` | `IMPLEMENTED` |
| `/hackathons/[slug]/judge` | Judge evaluation portal | No | Yes | Explicit event-scoped `JudgeAssignment` check; blocks unassigned accounts | `IMPLEMENTED` |
| `/organizer/dashboard` | Department hub | No | Yes | Restricted to `INTERNAL` students/faculty; shows scoped committees | `IMPLEMENTED` |
| `/organizer/committees/[id]` | Committee management | No | Yes | Restricted to scoped committee members; atomic ownership transfers | `IMPLEMENTED` |
| `/organizer/committees/create` | Committee formation | No | Yes | Restricted to internal PREC students/faculty | `IMPLEMENTED` |
| `/organizer/hackathons/create` | Hackathon builder | No | Yes | Requires committee `OWNER` or `CO_MANAGER` | `IMPLEMENTED` |
| `/organizer/hackathons/[id]` | Hackathon console & desk | No | Yes | Scoped committee membership check; idempotent check-in; judge panel | `IMPLEMENTED` |
| `/api/upload` | Media & asset upload | No | Yes | Validates extensions (png/jpg/webp/svg/pdf), size limit, path sanitization | `IMPLEMENTED` |
| `/api/auth/[...nextauth]` | Auth callback / API | Yes | Configured | Auth.js handler | `IMPLEMENTED` |

### 6.1 Route guard rules

- Server-rendered protected pages must verify the session before loading private data.
- Route middleware may provide early redirects, but it is not the sole authorization layer.
- Server actions and route handlers must independently verify the current user and resource permission.
- Return not-found for inaccessible resources when revealing existence would leak private data; otherwise return a clear forbidden state consistent with the application.
- Validate dynamic route parameters and resolve the event/committee before querying scoped child records.
- Do not fetch all registrations and filter in the client. Scope database queries to the authorized event/user.
- Do not serialize password hashes, session internals, pass secrets, private judge notes, or unrelated users' personal data into client components.

### 6.2 Upload workflow

For any upload endpoint:

1. Authenticate the caller.
2. Validate file type using both metadata and content/signature where possible.
3. Enforce file size, count, and allowed formats.
4. Authorize the caller to upload for the target resource.
5. Use safe generated object names; do not trust user filenames as paths.
6. Prevent arbitrary URL fetches and path traversal.
7. Store the resulting URL/key and ownership relationship safely.
8. Clean up orphaned uploads where practical.
9. Use production storage configuration in production; do not silently return a fake URL that looks like a successful upload.
10. Return actionable errors without exposing credentials or storage internals.

---

## 7. UI, Accessibility and Interaction Rules

### 7.1 General interaction states

Every data-dependent page or action should have appropriate:

- Loading state.
- Empty state.
- Success confirmation.
- Validation error state.
- Permission-denied state.
- Not-found state.
- Network/server failure state.
- Retry behavior when safe.

Do not show a success toast before the server confirms the mutation. Prevent duplicate submissions while a request is pending, but still make the server operation idempotent where practical.

### 7.2 Forms

- Use labels associated with inputs.
- Identify required fields before submission.
- Preserve valid input after a server validation failure.
- Show field-level errors where possible and a summary for larger forms.
- Normalize values server-side as well as client-side.
- Use confirmation dialogs for destructive or irreversible actions, not for every ordinary click.
- Warn before navigating away from unsaved substantial edits if the application supports drafts.

### 7.3 Status and counts

- Use consistent labels for event, registration, submission.
- Do not use color alone to communicate status.
- Explain what counts represent: registrations, unique people, teams, checked-in attendees, submissions, or scored submissions.
- Do not mix team count with participant count.
- Indicate whether counts are live or cached when that distinction matters.
- Avoid countdown claims when dates are missing or invalid; display the event's configured time zone.

### 7.4 Accessibility and responsive behavior

- All controls must be keyboard reachable and have visible focus.
- Dialogs must manage focus and support escape/close behavior appropriately.
- Tables need usable mobile alternatives or responsive behavior.
- Charts and score summaries need textual equivalents.
- QR passes must have a fallback identifier for manual verification, without treating that identifier as an unprotected bearer secret.
- Urgent announcements must not rely only on pulsing animation, color, or sound.
- Respect reduced-motion preferences.

---

## 8. Notifications, Caching and Data Freshness

### 8.1 Distinguish delivery mechanisms

The implementation agent must document which mechanism each view uses:

- Server render / fresh request.
- Static generation or ISR.
- Explicit cache revalidation.
- Client polling.
- Server-sent events/WebSockets.
- Email or push notifications.

Do not describe a feature as real-time solely because a server action calls a cache-revalidation API.

### 8.2 Cache invalidation

After a successful mutation, invalidate only the relevant routes/tags and ensure all relevant views update. Typical affected views may include:

- Public catalog and event details.
- Participant dashboard.
- Team roster/capacity.
- Organizer event console.
- Live event portal and announcement list.
- Submission workspace and judge workspace.
- Official Competition Results.

Use actual route names from the repository. Do not hard-code a path that does not exist. Ensure private data is not accidentally shared through a public cache key.

### 8.3 Notifications

If notifications are implemented:

- Record whether a notification is merely created, queued, sent, delivered, or read; do not conflate these states.
- Use retry-safe delivery and idempotency keys where applicable.
- Do not block critical database mutations on a slow third-party notification service unless the product specifically requires atomic delivery.
- If sending fails after a state change, preserve the state change and report the notification failure separately.
- Do not claim email/push support when only an in-app banner exists.

---

## 9. Security, Privacy and Abuse Prevention

### 9.1 Server-side security checklist

- Verify session on every protected mutation.
- Re-fetch current permissions for sensitive operations.
- Validate ownership and resource scope for every ID supplied by the client.
- Prevent insecure direct object references (IDOR) for registrations, teams, submissions, judge scores, committees, uploads, and passes.
- Use CSRF protection appropriate to the auth/framework setup.
- Rate-limit high-risk endpoints such as login, account creation, join-code lookup, pass verification, and upload where supported.
- Apply safe redirect allowlists.
- Sanitize or safely render user-authored text; prevent stored XSS.
- Validate URL schemes and avoid server-side requests to arbitrary user URLs.
- Keep secrets in environment variables/secret management, never in source or client bundles.
- Ensure production error responses do not leak stack traces or database details.
- Apply secure cookie settings for the deployment environment.
- Avoid excessive logging of personal data and pass tokens.

### 9.2 Privacy boundaries

- Participants see their own private registration and pass details and the team information necessary for collaboration.
- Organizers see participant data only for events they manage and only to the extent required for operations.
- Check-in operators see the minimum data needed to verify arrival.
- Judges see only data required for evaluation; blind judging is a configurable policy if supported.
- Other participants and public visitors do not see private contact details, pass secrets, or internal evaluation notes by default.
- Administrative access is audited and not a reason to expose all personal information in ordinary UI.

### 9.3 Demo and seed data

- Seed data must be clearly marked as development/demo data.
- Seed scripts should be deterministic and safe to re-run without creating duplicates.
- Production deployments must not expose known demo passwords or quick-login controls.
- Do not put real student personal data in public seed fixtures.
- Do not treat sample winners, prizes, sponsors, or institutional commitments as real unless verified by the project owner.

---

## 10. Concurrency, Idempotency and Failure Recovery

### 10.1 General rule

Any operation that creates or changes a business-critical record must remain correct if the user double-clicks, refreshes, retries after a timeout, or submits concurrently from two tabs/devices.

### 10.2 Team join-code collision

- Enforce uniqueness in the database.
- Generate codes with a bounded retry count.
- Catch unique-constraint violations and retry only the code-generation portion where safe.
- If retry attempts are exhausted, return a safe error and log a non-sensitive diagnostic.
- Do not use an unbounded `while` loop.

### 10.3 Team capacity race

- A pre-query of member count followed by an insert is not enough.
- Use a transaction with appropriate isolation/locking or an atomic capacity reservation strategy.
- Ensure the leader counts toward capacity.
- Verify the event team size is not modified concurrently in a way that violates the invariant.
- Add an integration test with concurrent join attempts for the final available slot.

### 10.4 Duplicate registration

- Enforce a database unique constraint on the participant/event relationship.
- Treat duplicate submission as a known conflict and return the existing registration state when safe.
- Do not create a second team or membership during a retry.

### 10.5 Duplicate form submission

- Disable duplicate client submissions while pending.
- Where practical, accept an idempotency key for sensitive operations or design mutations to be naturally idempotent.
- A retry must not create duplicate announcements, scores, teams, registrations, or attendance events.

### 10.6 Ownership transfer race

- Re-check the current owner inside the transaction.
- Use conditional updates or locking so only one transfer succeeds.
- Ensure failure rolls back all role changes.
- Test simultaneous transfers initiated by two stale owner sessions.

### 10.7 Check-in race

- Check-in should be a one-way idempotent operation from eligible state to checked-in state.
- Concurrent scans should produce one successful check-in and one already-checked-in response.
- Reversal is a separate authorized, audited operation.

### 10.8 Judging race

- Use a unique key for judge/submission/(round if applicable).
- Two rapid saves from the same judge must not create duplicate scores.
- Define how a stale edit is handled if the judge opens two tabs.
- Once judging closes, reject score mutations at the server.

### 10.9 Partial failures

- Related records such as team + membership + registration must be transactional.
- Do not perform an external side effect inside a database transaction if it can cause long-held locks or cannot be rolled back; use an outbox/job pattern if appropriate to the project's complexity.
- If database mutation succeeds but cache revalidation/notification fails, do not falsely report that the database mutation failed. Report the primary result and handle refresh/delivery separately.
- If a file upload succeeds but the database save fails, avoid orphaned files where possible and provide safe retry/cleanup behavior.

---

## 11. Validation Rules and Error Semantics

### 11.1 Input validation

For each mutation, document and validate:

- Required fields and maximum lengths.
- Enum membership.
- Date parsing and start/end ordering.
- URL schemes and length.
- Numeric score ranges and precision.
- Team size and capacity.
- Event ownership and resource relationships.
- Registration state and event phase.
- Unique constraints and expected conflicts.

Use a consistent schema-validation library if the repository already has one. Avoid maintaining different validation rules in the client and server.

### 11.2 Error response categories

Use the project's established response format, but distinguish conceptually:

- `UNAUTHENTICATED`: sign-in required.
- `FORBIDDEN`: signed in but lacks permission.
- `NOT_FOUND`: target does not exist or should not be disclosed.
- `VALIDATION_ERROR`: invalid user input.
- `CONFLICT`: duplicate registration, full team, invalid state transition, or concurrent update.
- `CLOSED`: event/registration/submission window closed.
- `RATE_LIMITED`: request limit reached.
- `INTERNAL_ERROR`: unexpected server failure with a safe user-facing message.

Do not expose raw Prisma errors, stack traces, SQL, or secrets to the client. Log enough context for diagnosis without storing unnecessary personal data.

---

## 12. Testing Strategy and Acceptance Matrix

### 12.1 Required test layers

- Unit tests for pure validation, transition maps, scoring calculations, eligibility rules, and normalization.
- Integration tests for server actions/API routes, authorization, and database invariants.
- End-to-end tests for critical participant and organizer journeys.
- Concurrency tests for team capacity, duplicate registration, join-code collision handling, check-in, ownership transfer, and score upserts.
- Accessibility checks for key forms, dialogs, status messaging, and responsive workflows.

Use the testing tools already installed where practical. Do not add an entirely new test framework without a reason.

### 12.2 Minimum acceptance scenarios

| ID | Scenario | Expected result | Verification Status |
|---|---|---|---|
| AT-01 | Guest opens a published event | Public details render; private fields are absent | `VERIFIED` |
| AT-02 | Guest opens a draft/private event | Not found or access denied without leaking details | `VERIFIED` |
| AT-03 | External participant registers for internal-only event | Server rejects; no records created | `VERIFIED` (automated test) |
| AT-04 | Participant registers twice for one event | Second request is safely rejected or returns existing state | `VERIFIED` |
| AT-05 | Two users claim the final team slot | At most one join succeeds; atomic transaction guard | `VERIFIED` (automated test) |
| AT-06 | User joins using a code from another event | Rejected; no membership/registration created | `VERIFIED` |
| AT-07 | Solo registration on an event with solo disabled | Rejected server-side | `VERIFIED` (automated test) |
| AT-08 | Ordinary participant calls event creation action | Forbidden; no event created | `VERIFIED` |
| AT-09 | Legacy judge routes requested | Returns 404 (Judge system removed) | `VERIFIED` |
| AT-10 | Result declaration by committee managers | Verified (automated test): Any manager can declare; non-managers rejected; empty winners rejected | `VERIFIED` (automated test) |
| AT-11 | Judge system and judge scores | Removed from schema and codebase | `VERIFIED` |
| AT-12 | Submission update after judging begins | Rejected server-side; locked outside HACKING_LIVE | `VERIFIED` (automated test) |
| AT-13 | Check-in pass is scanned twice | First succeeds; second says already checked in | `VERIFIED` (automated test) |
| AT-14 | Check-in operator attempts wrong-event pass | Rejected; attendance unchanged | `VERIFIED` |
| AT-15 | Two owners attempt concurrent leadership transfer | At most one transfer succeeds; atomic transaction | `VERIFIED` |
| AT-16 | Event transition skips a prohibited state | Rejected with no partial mutation; transition map enforced | `VERIFIED` (automated test) |
| AT-17 | Event completion and result declaration | Verified: Results declared by committee managers without algorithmic points or auto-winners | `VERIFIED` |
| AT-18 | Cache invalidation fails after successful save | Database state remains correct; error handling is not misleading | `VERIFIED` |
| AT-19 | Production login page renders | No demo password/privileged quick-login controls in production | `VERIFIED` |
| AT-20 | Upload endpoint receives oversized/disallowed file | Rejected safely; extension & 5MB size limits enforced | `VERIFIED` |
| AT-21 | User changes client-supplied user ID | Server still acts only on authenticated identity | `VERIFIED` |
| AT-22 | Callback URL points to an external hostile site | Redirect is rejected or normalized to a safe destination | `VERIFIED` |
| AT-23 | Event team size is reduced below current team membership | Change is rejected or handled by an explicit migration policy | `VERIFIED` |
| AT-24 | Accommodation workflow | Completely removed from schema, actions, and user interfaces | `VERIFIED` |

### 12.3 Test data

- Use isolated test fixtures and a test database or transaction strategy appropriate to the current stack.
- Never run destructive tests against production.
- Include internal and external participants, organizer roles, assigned and unassigned judges, solo entries, full teams, closed events, and cancelled/complete events.
- Test unauthorized direct server calls, not only hidden UI buttons.

---

## 13. Implementation Plan for the AI Agent

Work in small, reviewable phases. Do not attempt a blind full rewrite.

### Phase 1 — Inventory and baseline

1. Inspect repository and record the actual route tree, models, actions, components, and tests.
2. Run existing lint, type-check, tests, and build where environment permits.
3. Record current failures before changing code.
4. Compare existing behavior with this specification and label findings.
5. Identify security and data-integrity issues that must be fixed before feature work.

**Deliverable:** Audit report and prioritized implementation plan.

### Phase 2 — Authorization and core integrity

1. Centralize/reuse server-side session and permission helpers.
2. Fix unauthorized judge access and any other broad role checks.
3. Verify resource ownership checks for teams, registrations, submissions, committees, announcements, uploads, and attendance.
4. Add or correct database constraints and transaction boundaries.
5. Fix duplicate registration and team-capacity concurrency.
6. Ensure production demo access is disabled.

**Deliverable:** Security/integrity fixes with tests.

### Phase 3 — Lifecycle consistency

1. Define the canonical event transition map based on actual enums and confirmed product policy.
2. Validate all transitions server-side.
3. Align registration/submission/judging/check-in actions with event state.
4. Ensure status changes invalidate relevant views.
5. Add cancellation, withdrawal, accommodation, or other new states only after confirming scope and planning migrations.

**Deliverable:** Consistent state transitions and acceptance tests.

### Phase 4 — Participant journeys

1. Audit discovery and event detail accuracy.
2. Fix onboarding and sign-in redirects.
3. Fix registration, team creation/join, solo participation, and dashboard state.
4. Fix submission creation/revision and deadline enforcement.
5. Implement truthful pass/check-in behavior.
6. Ensure every failure path has a usable UI state.

**Deliverable:** End-to-end participant journeys.

### Phase 5 — Organizer and judge operations

1. Fix committee membership and ownership transfer.
2. Fix event creation/editing/publishing and state controls.
3. Fix announcements and actual freshness behavior.
4. Add explicit judge assignment and scoped evaluation if missing.
5. Make score aggregation and result finalization reproducible.
6. Ensure event completion is safe and auditable.

**Deliverable:** End-to-end organizer and judging journeys.

### Phase 6 — Quality and polish

1. Add missing integration and end-to-end tests.
2. Run concurrency tests for critical invariants.
3. Verify responsive behavior and accessibility.
4. Verify loading, empty, error, and success states.
5. Re-run lint, type-check, tests, and production build.
6. Update this document to reflect actual final implementation, clearly separating implemented behavior from deferred work.

**Deliverable:** Tested implementation and updated workflow specification.

### 13.1 Required final report from the agent

At the end, report:

- Files changed and why.
- Schema/migration changes and how to apply/roll back them.
- Workflows fixed and workflows still missing.
- Security and data-integrity changes.
- Tests run and exact results.
- Build/lint/type-check results.
- Environment assumptions or tests that could not run.
- Known limitations and decisions requiring the project owner's input.

Do not claim tests passed unless they were actually run. Do not claim a feature was implemented if only the UI or documentation changed.

---

## 14. Decisions That Must Not Be Invented

The coding agent must inspect the existing product and ask for confirmation only if the answer cannot be determined safely from repository conventions or the product owner's stated requirements.

1. Whether event creation defaults to `DRAFT`, `PUBLISHED`, or `REGISTRATION_OPEN`.
2. Whether publication and registration opening are separate actions.
3. Whether registration is automatic or requires organizer approval.
4. Whether the platform supports event capacity limits and waitlists.
5. Whether team members can edit submissions or only the leader can.
6. Whether participants can leave teams or transfer leadership after registration closes.
7. Whether a solo participant can later join/form a team.
8. Whether judging is blind and whether judges are assigned to all or a subset of submissions.
9. Exact score precision, aggregation, weighting, and tie-break policy.
10. Whether participants can see live or provisional rankings.
11. Whether event cancellation, participant withdrawal, and score appeals are in scope.
13. Whether emails, push notifications, polling, SSE, or WebSockets are configured.
14. Whether external student identity or internal enrollment is formally verified.
15. Whether platform administrators can override completed event results, and under what audit/approval requirements.
16. Which event information is public versus restricted to registered participants.

Until confirmed, do not invent institutional promises, legal requirements, real-world logistics, sponsor commitments, prizes, or external integrations.

---

## 15. Documentation Maintenance Rules

After implementation:

- Keep route paths, model names, enum values, action names, and file paths synchronized with the repository.
- Label every feature as `IMPLEMENTED`, `PARTIAL`, `PLANNED`, or `NOT IMPLEMENTED` where implementation status matters.
- Remove claims such as “real-time,” “verified,” “guaranteed,” “atomic,” or “fully implemented” unless backed by code and tests.
- Include diagrams only when they accurately represent the enforced behavior.
- Update the acceptance matrix when requirements change.
- Document migrations and operational prerequisites.
- Treat seeded personas and example journeys as illustrative fixtures, not evidence that a workflow is secure or complete.

**Final directive:** Make the product correct before making the documentation sound confident. Audit first, fix the highest-risk defects, implement complete end-to-end behavior, test it, and then update this file to match what the repository genuinely does.
