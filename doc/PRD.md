# Product Requirements Document (PRD)
## Project Codename: RESQ (Personal Safety / SOS Application)

**Version:** 1.0
**Status:** Draft for Engineering Kickoff
**Doc Purpose:** This PRD is written to be consumed by an AI coding assistant (Cursor / Claude Code / Copilot Workspace) as the source of truth for scaffolding and building the application. It contains functional requirements, technical architecture, data models, API contracts, and platform-specific constraints. Treat every section as binding context unless explicitly marked "Open Question."

---

## 1. Product Summary

RESQ is a mobile personal-safety application that lets a user trigger an emergency SOS through a fast physical gesture, automatically begins capturing evidence (photos, audio, live location), notifies the user's pre-configured trusted contacts in real time, and alerts nearby verified responders so help can reach the user as fast as possible.

The core value proposition: **reduce the time between "I am in danger" and "someone capable of helping knows exactly where I am and what's happening."**

---

## 2. Goals & Non-Goals

### 2.1 Goals
- Sub-3-second trigger-to-alert latency (from gesture to first notification landing on a contact's device).
- Reliable evidence capture (photo/audio/location) even under poor network conditions.
- Real-time location + audio streaming to trusted contacts during an active incident.
- Nearby verified-responder alerting with geo-matching.
- Production-grade scalability: designed to handle regional spikes (e.g., mass simultaneous triggers during a localized incident).
- Tamper-evident evidence trail suitable for later use with authorities.

### 2.2 Non-Goals (v1)
- Not a replacement for calling local emergency services (911/112/100) — RESQ complements, does not replace, official emergency dispatch.
- Not building a public crowd-broadcast (any nearby stranger can listen) model — this was explicitly rejected for privacy/safety liability reasons (see Section 4.9).
- Not building a native iOS/Android app per-platform in v1 — React Native cross-platform first, native modules only where OS restrictions force it.
- Not handling in-app emergency dispatch/legal liaison in v1 (future roadmap).

---

## 3. Platform Constraints — READ BEFORE BUILDING (Critical Context)

These are hard OS-level restrictions that shape the entire feature set. The AI assistant must respect these when generating trigger/background code — do NOT generate code that assumes silent background camera access, silent connectivity toggling, or real hardware-button interception, because these will fail App Store / Play Store review or simply not function.

| Constraint | iOS | Android |
|---|---|---|
| Intercept power button press | **Not possible.** Apple reserves this for its own Emergency SOS. | Not directly possible either — no public API hooks the physical power key. |
| Practical trigger alternative | Siri Shortcut, Control Center widget, Lock Screen widget, Apple Watch side button, in-app button, shake gesture (accelerometer) | Accessibility Service + `ACTION_SCREEN_ON/OFF` broadcast pattern (detect rapid on/off cycles) OR volume-button double-press (no special permission needed, easier Play Store approval) |
| Silently enable mobile data / GPS | Not allowed. Must prompt via system settings deep link. | Not allowed since Android 10+. Must prompt via system settings deep link. |
| Background camera capture | Camera access dies when app backgrounds. | Blocked from background services since Android 10+. |
| Practical capture strategy | Auto-launch app to foreground full-screen on trigger; capture only while foregrounded. | Foreground Service with persistent notification keeps capture alive; still must be user-visible (cannot be fully hidden — OS requires a notification). |
| Background audio recording | Possible with `UIBackgroundModes: audio` but requires active audio session and is heavily scrutinized in App Store review — must justify. | Foreground Service with microphone type declared. |

**Design implication:** The SOS UX must assume the app force-opens to a full-screen "Active Incident" view immediately upon trigger, on both platforms. This is not a limitation to hide — it should be embraced as the UX (a large, unmistakable "SOS Active" screen).

---

## 4. Functional Requirements

### 4.1 Trigger Mechanism
- **Primary trigger (Android):** Volume-button double/triple-press within a configurable time window (default 1.2s), detected via a foreground/background key-event listener.
- **Primary trigger (iOS):** Siri Shortcut phrase + Lock Screen widget button + optional in-app large SOS button. Apple Watch companion app trigger (stretch goal, v1.1).
- **Fallback trigger (both):** In-app persistent "Hold for 3 seconds" SOS button, accessible from a lock-screen widget where OS allows.
- **Shake gesture:** Accelerometer-based shake-to-trigger as secondary option, configurable sensitivity.
- **Cancel window:** 5–10 second countdown after trigger before contacts/responders are actually notified, with strong haptic feedback + prominent cancel button, to prevent false-alarm fatigue. This countdown does NOT delay evidence capture — recording starts immediately at trigger; only the *outbound alert* is delayed.
- **Silent mode toggle (default ON):** No audible "police is on the way" TTS announcement by default, since this can escalate danger in situations like stalking or domestic violence. Audible deterrent mode is opt-in, togglable in settings and per-trigger.

### 4.2 Post-Trigger Automated Actions
On confirmed trigger (after cancel window expires or is skipped by user):
1. Force-open app to full-screen "Active Incident" view (both platforms).
2. Prompt (not silently force) to enable mobile data / GPS if currently off, via system settings deep-link.
3. Begin foreground photo capture: front camera + rear camera, alternating or simultaneous capture every 2 seconds, only while app/service is in an allowed foreground/foreground-service state.
4. Begin live audio recording, streamed in chunks to backend.
5. Begin live GPS location streaming (high-frequency, e.g. every 2–5 seconds) via WebSocket.
6. If audible deterrent mode is enabled: play TTS message ("Police have been alerted. Authorities are en route. This incident is being recorded.").
7. Fan-out notification to all configured trusted contacts (push + SMS fallback).
8. Fan-out alert to nearby verified responders within configurable radius (see 4.9).
9. Begin tamper-evident evidence logging (hash + timestamp every captured asset).

### 4.3 Trusted Contacts ("My Circle")
- User can add contacts (Dad, Mom, Sibling, Friend, etc.) with name, relationship label, phone number, and optional app-linked account.
- Contacts who have the app installed and accept the invite become "connected contacts" — they get full real-time experience (live map, live photo feed, live audio stream) inside the app.
- Contacts without the app get SMS with a secure, time-limited web link showing live location on a map and status updates (degraded but functional experience — critical since you cannot assume the contact has the app).
- Minimum 1, recommended 3–5 trusted contacts required before SOS can be used meaningfully (soft nudge during onboarding, not a hard block).

### 4.4 Live Location Sharing
- Streamed via WebSocket to backend, fanned out to all active viewers (trusted contacts + responders) for the duration of the incident.
- Falls back to periodic SMS location pings if data connectivity drops (via Twilio or equivalent).
- Location history for the incident is persisted for the evidence trail even after incident closes.

### 4.5 Live Photo & Audio Feed
- Photos delivered to contacts' app in near-real-time (upload → object storage → push notification with thumbnail → full image on tap).
- Audio delivered as a live stream (WebRTC) to connected contacts where possible; falls back to near-real-time chunked upload/playback if WebRTC session can't establish.
- All media is end-to-end encrypted in transit and encrypted at rest.

### 4.6 Incident Lifecycle
States: `triggered` → `active` → `resolved_safe` | `resolved_false_alarm` | `escalated_to_authorities`
- User (or a trusted contact, with user's prior consent setting) can mark incident resolved.
- Resolution requires explicit confirmation UI to prevent accidental dismissal by an attacker who has taken the victim's phone (e.g., require a PIN or biometric to resolve, NOT just a tap).
- Full incident timeline (all events, media, location trail) is stored and viewable by the user afterward and exportable (e.g., as evidence for police).

### 4.7 Fake Incoming Call
- One-tap feature to simulate an incoming phone call with a customizable caller name, usable as a social de-escalation/exit tool independent of full SOS trigger.

### 4.8 Battery & Performance Safeguards
- Photo-capture-every-2-seconds and continuous GPS streaming are aggressive on battery — implement adaptive throttling (e.g., reduce to every 5–10s after the first 10 minutes, configurable) so the feature remains usable for hours, not just 20–30 minutes.
- Low-battery mode: if device battery drops below a threshold (e.g., 15%) during an active incident, automatically switch to a low-power mode (location-only pings, pause photo capture) and notify contacts of the battery status.

### 4.9 Nearby Responder Network (Revised USP — Important Change From Original Concept)
**Original idea (broadcast live audio to any nearby stranger with a "talking circle" UI) has been intentionally revised.** Broadcasting a live mic feed of a potential victim to unverified nearby members of the public is a serious privacy and misuse risk — it can be exploited by stalkers, or even by the attacker if they are the "nearest" person. This is treated as a hard product-safety constraint, not a style preference.

**Revised model:**
- "Nearby responders" = a **verified network** (background-checked volunteers, off-duty/registered security personnel, community wardens, or partnered local authorities), not the general public.
- Verified responders receive: incident location, a live map marker, and status updates. They do **not** receive raw live audio/video by default — only escalated access (e.g., if the user's trusted-contact circle is unreachable) grants deeper access, and this is logged and auditable.
- General nearby app users (not verified responders) can optionally receive a **non-identifying proximity alert** ("An SOS has been triggered nearby — if you can safely assist or call local authorities, please do") without any personal data, photo, or audio access. This preserves the "community awareness" spirit of the original idea without the liability of streaming a victim's live feed to strangers.
- The "big circle talking to the person" UI concept is preserved but **repurposed** for the *trusted contact / verified responder* experience, not the general public — see Section 6.3.

### 4.10 Notifications & Delivery Reliability
- Push via FCM (Android) / APNs (iOS) as primary channel.
- SMS/voice fallback via Twilio (or equivalent) when push delivery can't be confirmed within a short SLA window (e.g., 5 seconds) — critical since emergencies often coincide with degraded connectivity.
- Delivery status tracked per-contact (delivered / read / no response) and surfaced to the triggering user where possible.

---

## 5. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Latency | Trigger → first contact notification delivered: p95 < 3s under normal network conditions |
| Availability | 99.95% uptime target for core SOS trigger + notification path (this is the one path that cannot go down) |
| Scalability | Must handle regional traffic spikes (e.g., 10x baseline within seconds) without dropping incidents — design for horizontal autoscaling |
| Data retention | Incident evidence (photos, audio, location trail) retained minimum 90 days by default, configurable, exportable by user |
| Security | End-to-end encryption for live audio/media streams; encryption at rest for all stored evidence; strict RBAC on who can view an incident's data |
| Privacy | No default sharing of raw audio/video to unverified parties (see 4.9); explicit consent flows for all data sharing scopes |
| Compliance | Design with GDPR/DPDP (India) principles in mind: right to access, right to delete (except where legal hold applies to active/escalated incidents) |
| Offline resilience | Core evidence capture (photo/audio/location) must continue locally and sync when connectivity resumes if fully offline |

---

## 6. Technical Architecture

### 6.1 Tech Stack

**Mobile (client):**
- React Native (cross-platform), with native modules (Swift/Kotlin) where OS-level access is required (Accessibility Service on Android, Siri Shortcuts/Watch app on iOS, foreground services).
- State management: Redux Toolkit or Zustand.
- Real-time: Socket.io client + WebRTC client (e.g., `react-native-webrtc`) for live audio.

**Backend (server) — Microservices, event-driven:**
- **Primary framework:** NestJS (Node.js/TypeScript) for most services — structured, testable, good ecosystem.
- **Geo-matching hot path:** Go microservice for nearest-responder queries (performance-critical).
- **API Gateway:** Kong or NestJS gateway service, handling auth, rate limiting, routing.
- **Message broker:** Kafka (preferred for durability + replay) or RabbitMQ — used to decouple the SOS-trigger fan-out (notify contacts, notify responders, start evidence logging) into async, retryable event streams.
- **Real-time layer:** Socket.io (or native WebSocket) for location/status; WebRTC SFU (LiveKit or mediasoup) for live audio streaming to contacts.
- **Databases:**
  - PostgreSQL + PostGIS — users, contacts, incidents, geospatial queries.
  - Redis (with Redis Geo commands) — real-time "nearby responder" lookups, session/presence state.
  - TimescaleDB (or partitioned Postgres) — location history / telemetry time-series data.
  - S3-compatible object storage (encrypted) — photos, audio chunks, evidence exports.
- **Notifications:** FCM + APNs for push; Twilio (SMS + voice) for fallback.
- **Infra:** Kubernetes, multi-AZ minimum (multi-region for later scale), CDN for media delivery, autoscaling on the trigger/notification path specifically.

### 6.2 Core Microservices

| Service | Responsibility |
|---|---|
| Auth Service | OTP-based signup/login, JWT + refresh tokens, session management |
| User/Contacts Service | Profile management, trusted-contact graph, invite flows |
| Incident Service | Incident lifecycle (`triggered`→`active`→`resolved`), state machine, timeline/event log |
| Location Service | Ingests live GPS pings, geo-indexed storage, history |
| Media Service | Handles photo/audio upload, storage, encryption, thumbnailing |
| Notification/Fan-out Service | Consumes incident-triggered events, pushes to contacts via FCM/APNs/Twilio |
| Responder-Matching Service (Go) | Geo query for nearest verified responders using Redis Geo |
| Verification Service | Handles responder background-check status, badge/verification level |
| Audit/Evidence Service | Tamper-evident hashing + timestamping of all incident assets |

### 6.3 UI/UX Notes for the "Talking Circle" Concept
Preserve the original "big pulsing circle" visual metaphor from the founder's concept, but apply it to the **trusted contact / verified responder view**, not a public stranger feed:
- On the responder/contact's screen: a large circular waveform/pulse element represents the live audio connection to the person in the incident — visually communicates "I am connected and listening" even when the responder can't act immediately.
- On the victim's screen: the same circle motif shows "N contacts connected" and "help is being alerted" as calming, high-contrast visual feedback.

---

## 7. Data Models (Initial Schema Sketch)

```
User
- id, phone_number, name, email (optional), auth_provider, created_at
- emergency_message_settings (silent_mode: bool, tts_message: text)

TrustedContact
- id, user_id (owner), contact_name, relationship, phone_number, linked_user_id (nullable),
  invite_status (pending/accepted), access_level (full/location_only)

Incident
- id, user_id, status (triggered/active/resolved_safe/resolved_false_alarm/escalated),
  trigger_method (volume_button/shake/app_button/watch/shortcut), created_at, resolved_at,
  resolution_confirmed_by (user_pin/biometric)

LocationPing
- id, incident_id, lat, lng, accuracy, captured_at

MediaAsset
- id, incident_id, type (photo_front/photo_rear/audio_chunk), storage_url, hash, captured_at,
  uploaded_at

ResponderProfile
- id, user_id, verification_level (background_checked/community_warden/off_duty_leo),
  verification_status, active_radius_km

NotificationLog
- id, incident_id, recipient_id, channel (push/sms/voice), status (sent/delivered/read/failed), sent_at
```

---

## 8. API Contracts (Illustrative — expand during implementation)

```
POST   /v1/incidents/trigger          — create incident, starts cancel-window countdown
POST   /v1/incidents/:id/confirm      — confirms trigger past cancel window, starts fan-out
POST   /v1/incidents/:id/resolve      — requires pin/biometric confirmation payload
POST   /v1/incidents/:id/location     — stream location ping (also available via WebSocket)
POST   /v1/incidents/:id/media        — upload media chunk (photo/audio)
GET    /v1/incidents/:id/timeline     — full event/evidence timeline
GET    /v1/incidents/:id/live         — WebSocket upgrade for live location/status
POST   /v1/contacts                   — add trusted contact
POST   /v1/contacts/:id/invite        — send invite (push if app-linked, else SMS)
GET    /v1/responders/nearby?lat&lng&radius — internal, used by matching service
```

---

## 9. Milestones / Phased Roadmap

**Phase 0 — Foundations (Weeks 1–2)**
- Repo scaffolding (RN app + NestJS monorepo), CI/CD, auth service, basic user/contacts CRUD.

**Phase 1 — Core Trigger & Evidence Capture (Weeks 3–5)**
- Android volume-button trigger + foreground service capture pipeline.
- iOS Siri Shortcut + in-app trigger + foreground capture pipeline.
- Local evidence capture with offline queue + sync.

**Phase 2 — Real-Time Alerting (Weeks 6–8)**
- Incident service, WebSocket location streaming, push/SMS fan-out to trusted contacts.
- Web link fallback experience for non-app contacts.

**Phase 3 — Live Media Streaming (Weeks 9–11)**
- WebRTC live audio to connected contacts.
- Live photo feed delivery.

**Phase 4 — Responder Network (Weeks 12–14)**
- Responder verification flow, Redis Geo matching, non-identifying proximity alerts to general users.

**Phase 5 — Hardening & Scale (Weeks 15–17)**
- Load testing for regional spike scenarios, battery/throttling safeguards, evidence tamper-proofing, security audit, compliance review.

**Phase 6 — Beta & Launch (Weeks 18+)**
- Closed beta with real trusted-contact groups, iterate on false-alarm rate and latency metrics, then public launch.

---

## 10. Success Metrics

- Trigger-to-first-alert latency (p50/p95/p99).
- False-alarm rate vs. genuine incident rate (tune cancel-window UX against this).
- Contact response rate (% of incidents where at least one trusted contact acknowledges within 60s).
- Responder engagement rate in verified-responder markets.
- Crash-free session rate for the SOS trigger path specifically (this path needs its own SLO, separate from the rest of the app).
- Battery drain per hour during active incident (target and monitor).

---

## 11. Open Questions (Need Founder Decision Before Full Build)

1. Which region(s) launch first? (Determines responder-network partnerships, SMS/Twilio compliance, data residency requirements — e.g., India's DPDP Act if launching in India first.)
2. Do we integrate directly with local police/emergency dispatch APIs, or keep authorities out of v1 entirely and rely only on trusted contacts + verified responders?
3. Is the verified-responder network built in-house (recruit/vet volunteers) or partnered with an existing service (e.g., private security firms)?
4. Monetization model — freemium (basic SOS free, verified responder network as paid tier), B2B2C (sold via employers/universities), or pure free with grant/NGO backing?
5. Legal review needed on evidence-export format for law-enforcement admissibility per target launch country.

---

**End of PRD.** This document should be treated as living — update it as architecture decisions are finalized during Phase 0.
