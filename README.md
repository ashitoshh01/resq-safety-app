# RESQ — Personal Safety & SOS Application

RESQ is a mobile personal-safety app that lets a user trigger an emergency SOS through a fast, discreet gesture. Once triggered, it automatically captures evidence (photos, audio, live location), alerts the user's trusted contacts in real time, and notifies a network of verified nearby responders — all designed to shrink the gap between "I'm in danger" and "someone capable of helping knows exactly where I am."

> 📄 Full product spec: see [`docs/PRD.md`](./docs/PRD.md) for the complete Product Requirements Document, including architecture, data models, API contracts, and phased roadmap.

---

## ✨ Core Features

- **Fast trigger gesture** — volume-button double-press (Android) / Siri Shortcut, widget, or in-app button (iOS)
- **Automatic evidence capture** — front + rear camera photos, live audio recording, high-frequency GPS
- **Real-time alerts to trusted contacts** — live location, live photo feed, live audio stream (WebRTC)
- **Verified responder network** — geo-matched alerts to background-checked responders, not the general public
- **Tamper-evident evidence trail** — hashed, timestamped incident logs usable as evidence later
- **Offline resilience** — SMS/voice fallback and local capture queue when data connectivity fails
- **Battery-aware operation** — adaptive throttling so the app stays usable for hours during an incident
- **Fake incoming call** — quick de-escalation/exit tool

---

## 🏗️ Tech Stack

**Mobile**
- React Native (cross-platform), with native modules (Swift / Kotlin) for OS-level triggers and background services
- Redux Toolkit / Zustand for state
- Socket.io client + WebRTC (`react-native-webrtc`) for real-time streams

**Backend**
- NestJS (Node.js/TypeScript) — core microservices
- Go — high-performance geo-matching service for nearby responders
- Kafka / RabbitMQ — async event fan-out on SOS trigger
- Socket.io + WebRTC SFU (LiveKit / mediasoup) — real-time location & audio
- PostgreSQL + PostGIS, Redis (Geo), TimescaleDB, S3-compatible object storage
- FCM + APNs for push, Twilio for SMS/voice fallback
- Kubernetes, multi-AZ deployment

See the [PRD](./docs/PRD.md#6-technical-architecture) for full architecture details.

---

## 📁 Repo Structure

```
resq-safety-app/
├── apps/
│   ├── mobile/              # React Native app
│   └── responder-web/       # Web fallback view for non-app trusted contacts (future)
├── services/
│   ├── auth-service/
│   ├── user-contacts-service/
│   ├── incident-service/
│   ├── location-service/
│   ├── media-service/
│   ├── notification-service/
│   ├── responder-matching-service/   # Go
│   └── verification-service/
├── packages/
│   └── shared-types/        # Shared TS types/interfaces across services & mobile
├── infra/
│   ├── k8s/
│   └── terraform/
├── docs/
│   └── PRD.md
└── README.md
```

*(Structure will evolve — see PRD Section 9 for phased build order.)*

---

## 🚀 Getting Started

> Setup instructions will be filled in as Phase 0 scaffolding lands. Placeholder below.

### Prerequisites
- Node.js (LTS)
- Yarn or pnpm
- React Native CLI + Xcode (iOS) / Android Studio (Android)
- Docker (for local backend services)
- PostgreSQL, Redis (or via Docker Compose)

### Mobile app
```bash
cd apps/mobile
yarn install
yarn ios      # or
yarn android
```

### Backend services
```bash
cd services/<service-name>
yarn install
yarn start:dev
```

---

## ⚠️ Important Platform Constraints

This app intentionally works around real OS-level restrictions — do not assume features like silent background camera capture or hardware power-button interception are possible. See [PRD Section 3](./docs/PRD.md#3-platform-constraints--read-before-building-critical-context) before implementing any trigger or capture logic.

---

## 🔒 Privacy & Safety Design Principles

- Live audio/video is **never** broadcast to unverified members of the public. Only trusted contacts and verified responders get full media access.
- General nearby users may receive a non-identifying proximity alert only — no personal data.
- All media is encrypted in transit and at rest.
- Incident resolution requires PIN/biometric confirmation to prevent an attacker from dismissing an active incident.

Full rationale in [PRD Section 4.9](./docs/PRD.md#49-nearby-responder-network-revised-usp--important-change-from-original-concept).

---

## 🗺️ Roadmap

See [PRD Section 9](./docs/PRD.md#9-milestones--phased-roadmap) for the full phased plan (Foundations → Trigger & Capture → Real-Time Alerting → Live Media → Responder Network → Hardening → Beta/Launch).

---

## 📜 License

TBD — currently private/proprietary. Update this section if the project is open-sourced.

---

## 🤝 Contributing

Contribution guidelines will be added once Phase 0 scaffolding is complete.
