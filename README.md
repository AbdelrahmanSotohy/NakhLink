<p align="center">
  <img src="assets/banner.svg" alt="NakhLink banner" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-app%20live%20%C2%B7%20hardware%20next-2E7D4F?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/region-Al%20Dhafra%2C%20UAE-C9A24B?style=for-the-badge" alt="Region">
  <img src="https://img.shields.io/badge/focus-date%20palm%20farming-1F5136?style=for-the-badge" alt="Focus">
</p>
<p align="center">
  <img src="https://img.shields.io/badge/IoT-hardware-3A8DDE?style=flat-square" alt="IoT">
  <img src="https://img.shields.io/badge/mobile-app-6C63FF?style=flat-square" alt="Mobile app">
  <img src="https://img.shields.io/badge/AI-image%20analysis-E67E22?style=flat-square" alt="AI">
  <img src="https://img.shields.io/badge/3D--printed-enclosures-8D6E63?style=flat-square" alt="3D printing">
  <img src="https://img.shields.io/badge/sustainability-water%20%26%20land-27AE60?style=flat-square" alt="Sustainability">
</p>

<p align="center">
  <b>One ecosystem. Three smart devices. One app.</b><br>
  Helping date palm farmers in Al Dhafra monitor, protect and manage their farms from their smartphones.
</p>

---

## 📑 Table of contents

1. [Overview](#-overview)
2. [The problem](#-the-problem)
3. [Our solution: the NakhLink ecosystem](#-our-solution-the-nakhlink-ecosystem)
4. [Hardware family](#-hardware-family)
5. [The NakhLink app](#-the-nakhlink-app)
6. [App prototype: try it now](#-app-prototype-try-it-now)
7. [System architecture](#%EF%B8%8F-system-architecture)
8. [How it works: example flows](#-how-it-works-example-flows)
9. [Problem → solution map](#-problem--solution-map)
10. [Development plan](#%EF%B8%8F-development-plan)
11. [MVP scope](#-mvp-scope)
12. [Measuring impact](#-measuring-impact)
13. [Risks and constraints](#%EF%B8%8F-risks-and-constraints)
14. [Beyond date palms](#-beyond-date-palms)
15. [Repository structure](#-repository-structure)
16. [Team](#-team)

---

## 🌴 Overview

**NakhLink** is an integrated smart agricultural ecosystem designed primarily for **date palm farmers in Al Dhafra**. It combines a **family of smart agricultural devices** with a **centralized mobile application**, so farmers can monitor, maintain and manage their farms through a single platform.

Rather than building isolated gadgets, NakhLink connects water management, cultivation suitability, pest protection, AI analysis, learning resources and a marketplace in **one accessible ecosystem**.

> **Our goal:** protect natural resources, reduce agricultural losses, improve resource efficiency and promote sustainable farming.

---

## 🔍 The problem

Through **direct discussions with local farmers**, we identified a set of interconnected challenges that affect productivity, environmental sustainability and farm management.

| # | Challenge area | What farmers face | Why it matters |
|:-:|---|---|---|
| 1 | 💧 **Water availability** | Limited and uncertain water supply | Water is the most critical resource in desert farming |
| 2 | 🚿 **Irrigation distribution** | Water not distributed evenly or efficiently | Waste in some areas, stressed trees in others |
| 3 | 🧪 **Water quality** | Little visibility into the quality of irrigation water | Poor water quality can harm soil and palm health |
| 4 | 🏜️ **Unsuitable cultivation areas** | Hard to know where palms will thrive | Planting in the wrong place wastes time, water and money |
| 5 | 🩺 **Palm health monitoring** | Difficult to check tree health regularly | Problems are found late, when they are harder to fix |
| 6 | 🐞 **Red palm weevil & threats** | Threats are hard to identify early | Late detection can lead to the loss of trees |
| 7 | ❓ **Knowing what to do** | Unclear which action keeps trees healthy and productive | Good data is useless without clear next steps |
| 8 | 📏 **Scale** | Farms with hundreds or thousands of palms | Manual monitoring and maintenance does not scale |
| 9 | 📚 **Access to guidance** | Limited agricultural guidance, especially for newcomers | Raises the barrier for people entering agriculture |
| 10 | 🛒 **Market access** | Few direct routes to customers | Farmers capture less value from their harvest |

---

## 💡 Our solution: the NakhLink ecosystem

<p align="center">
  <img src="assets/ecosystem.svg" alt="NakhLink ecosystem: three hardware devices and three digital services connected to one central app" width="85%">
</p>

The ecosystem has two layers connected through one app:

| Layer | Components | Role |
|---|---|---|
| **Hardware family** | AQUA · TERRA · GUARD | Sense what is happening on the farm: water, soil and pests |
| **Central app** | NakhLink mobile application | Brings all data together, raises alerts and recommends actions |
| **Digital services** | Vision · Academy · Market | Add AI analysis, learning and direct sales on top of the farm data |

---

## 🔧 Hardware family

<p align="center">
  <img src="assets/devices.svg" alt="The three NakhLink devices: AQUA, TERRA and GUARD" width="90%">
</p>

| Device | Focus | What it does | Problems it addresses |
|---|---|---|---|
| 💧 **NakhLink AQUA** | Water management | Monitors water **quality, availability, consumption and distribution** | #1, #2, #3 |
| 🌱 **NakhLink TERRA** | Cultivation suitability | Assesses **soil and environmental conditions** to identify suitable cultivation areas | #4 |
| 🛡️ **NakhLink GUARD** | Palm protection | Explores **monitoring, early detection and preventive technologies** against the red palm weevil | #5, #6 |

All devices share a common design approach:

- **Microcontroller-based** electronics with sensors and wireless communication
- **Custom 3D-printed enclosures** designed for field conditions
- **Data sent to the central app** for monitoring, alerts and analysis

<details>
<summary><b>📐 Candidate measurements per device (click to expand)</b></summary>

<br>

> These are the parameters we plan to investigate in Stage 1. Final sensors and components will depend on experimental results, availability and the development timeline.

| Device | Candidate measurements |
|---|---|
| **AQUA** | Water salinity / total dissolved solids, pH, turbidity, tank or well level, flow and consumption, distribution across irrigation lines |
| **TERRA** | Soil moisture, soil salinity / electrical conductivity, soil temperature, air temperature and humidity, light exposure |
| **GUARD** | In-trunk activity monitoring (e.g. acoustic or vibration sensing), trap monitoring, environmental conditions that favour infestation |

</details>

---

## 📱 The NakhLink app

The app is the heart of the ecosystem: **one place to see, understand and act**.

| Module | Feature | Description |
|---|---|---|
| 📊 **Dashboard** | Device monitoring | Live readings from AQUA, TERRA and GUARD devices across the farm |
| 🔔 **Alerts** | Intelligent alerts | Notifications when water, soil or pest readings need attention |
| 👁️ **NakhLink Vision** | AI image analysis | Photo-based **date variety identification** and **palm health assessment** |
| 🧭 **Recommendations** | Agricultural guidance | Suggested actions based on device data and analysis results |
| 🎓 **NakhLink Academy** | Learning & support | Educational resources and guidance for beginners entering agriculture |
| 🛒 **NakhLink Market** | Direct crop sales | A marketplace connecting farmers directly with customers |
| 💧 **Smart water** | Water management | Intelligent water management features built on AQUA data |

---

## 📲 App prototype: try it now

The software side of NakhLink is working today. The [`app/`](app) folder holds the mobile app in **English and Arabic**. It has a **device simulator** that stands in for AQUA, TERRA and GUARD until the hardware is ready, and a **shared backend** for the Market and the Vision dataset.

<table>
  <tr>
    <td align="center"><img src="assets/screenshots/home.png" width="200" alt="Home screen"><br><sub><b>Home</b>: farm health and live modules</sub></td>
    <td align="center"><img src="assets/screenshots/farm-map.png" width="200" alt="Farm map"><br><sub><b>Farm map</b>: palm flagged by GUARD</sub></td>
    <td align="center"><img src="assets/screenshots/alert.png" width="200" alt="Alert details"><br><sub><b>Alert</b>: recommended actions</sub></td>
    <td align="center"><img src="assets/screenshots/water.png" width="200" alt="AQUA water management"><br><sub><b>AQUA</b>: water quality and distribution</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/screenshots/terra.png" width="200" alt="TERRA suitability"><br><sub><b>TERRA</b>: FAO-based suitability</sub></td>
    <td align="center"><img src="assets/screenshots/vision.png" width="200" alt="Vision analysis"><br><sub><b>Vision</b>: AI analysis and dataset</sub></td>
    <td align="center"><img src="assets/screenshots/academy.png" width="200" alt="Academy"><br><sub><b>Academy</b>: 6 courses, 14 lessons</sub></td>
    <td align="center"><img src="assets/screenshots/market.png" width="200" alt="Market"><br><sub><b>Market</b>: real UAE prices</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/screenshots/home-ar.png" width="200" alt="Home in Arabic"><br><sub><b>العربية</b>: الرئيسية</sub></td>
    <td align="center"><img src="assets/screenshots/market-ar.png" width="200" alt="Market in Arabic"><br><sub><b>العربية</b>: السوق</sub></td>
    <td align="center"><img src="assets/screenshots/lesson-ar.png" width="200" alt="Lesson in Arabic"><br><sub><b>العربية</b>: الأكاديمية</sub></td>
    <td></td>
  </tr>
</table>

### What works today

| Feature | Status |
|---|---|
| 🌐 Full **Arabic and English** with right-to-left layout | ✅ Every screen, alert and lesson |
| 🏠 Dashboard, 🗺️ farm map, 📊 device pages with 24 h charts | ✅ Working (simulated device data) |
| 🔔 Intelligent alerts with recommended actions | ✅ Rule engine; **salinity and pH limits based on FAO data** |
| 🧪 Demo scenarios: weevil, leak, salinity, low tank, blocked line, offline device | ✅ Working |
| 👤 Accounts | ✅ Sign-in on the Claude link; profile and course progress saved per person |
| 🛒 Market: listings with **real photos**, order requests, orders | ✅ **Shared live** on the Claude link |
| 💰 UAE price guide with sources | ✅ Real 2025–2026 prices (Khalas, Barhi, Khenaizi, Fard, Lulu, Dabbas) |
| 📷 Vision: palm health and date variety analysis | ✅ **Real AI analysis** on the Claude link; simulated elsewhere |
| 🏷️ Vision training dataset: farmers label photos for our own model | ✅ Shared on the Claude link |
| 🎓 Academy: 6 courses, 14 lessons, in both languages | ✅ Sourced from FAO and ADAFSA; [expert review pending](docs/expert-review.md) |
| 📶 Offline use and 🔔 phone notifications | ✅ When installed from GitHub Pages |
| ✅ Automated tests (simulator, alert rules, translations, prices) | ✅ 16 tests: `npm test` |
| 🛡️ **GUARD scanner**: real device, Fast (2 min) or Thorough (15 min) acoustic scan with an 80% evidence rule, live progress, tree history | ✅ Firmware + app over **USB only** (no Wi-Fi, Bluetooth, internet or accounts) |
| 📡 AQUA and TERRA device connection | ⏳ Waiting for hardware (Stage 2) |

### Two ways to run it

| | Claude link (shared) | GitHub Pages or file (offline) |
|---|---|---|
| How | Open the team's NakhLink Claude link | Open `app/index.html`, or publish with GitHub Pages |
| Accounts and shared Market | ✅ | ❌ Saved on one device |
| Real AI Vision | ✅ | Simulated |
| Offline and phone notifications | ❌ | ✅ |

**GitHub Pages:** repo **Settings → Pages → Deploy from branch → `main` / root**. The app is then at `https://<your-username>.github.io/NakhLink/app/`. Open it on a phone and choose **Add to Home Screen**.

**Demo tip:** open **Settings → Demo scenarios** and trigger a red palm weevil detection. Tap the **ع** button at the top to switch to Arabic.

📄 More: [app/README.md](app/README.md) · [docs/data-model.md](docs/data-model.md) · [backend/README.md](backend/README.md) · [docs/expert-review.md](docs/expert-review.md)

---

## 🏗️ System architecture

```mermaid
flowchart TB
    subgraph FARM["🌴 Farm: field layer"]
        AQUA["💧 NakhLink AQUA<br/>water quality · level · flow"]
        TERRA["🌱 NakhLink TERRA<br/>soil · environment"]
        GUARD["🛡️ NakhLink GUARD<br/>red palm weevil detection"]
    end

    subgraph COMMS["📡 Communication layer"]
        LINK["Wireless communication<br/>(technology chosen in Stage 1)"]
    end

    subgraph BACKEND["☁️ Backend"]
        API["Device & app API"]
        DB[("Database")]
        AI["AI services<br/>image analysis · recommendations"]
        ALERT["Alert engine"]
    end

    subgraph APP["📱 NakhLink mobile app"]
        DASH["Dashboard & alerts"]
        VISION["Vision"]
        ACAD["Academy"]
        MARKET["Market"]
    end

    AQUA --> LINK
    TERRA --> LINK
    GUARD --> LINK
    LINK --> API
    API <--> DB
    API <--> AI
    API --> ALERT
    ALERT --> DASH
    API <--> DASH
    VISION <--> AI
    ACAD <--> API
    MARKET <--> API

    classDef farm fill:#EAF4EE,stroke:#2E7D4F,color:#14281D
    classDef comms fill:#FFF6E0,stroke:#C9A24B,color:#3D2E0A
    classDef back fill:#EEF3FB,stroke:#3A6FB0,color:#10223D
    classDef app fill:#F3EEFB,stroke:#6C63FF,color:#1E1640
    class AQUA,TERRA,GUARD farm
    class LINK comms
    class API,DB,AI,ALERT back
    class DASH,VISION,ACAD,MARKET app
```

| Layer | Responsibility |
|---|---|
| **Field layer** | Devices collect water, soil, environmental and pest data on the farm |
| **Communication layer** | Moves device data from the field to the backend wirelessly |
| **Backend** | Stores data, runs AI analysis, generates alerts and recommendations |
| **Mobile app** | Presents everything to the farmer and lets them act |

---

## 🔄 How it works: example flows

### Flow 1: early warning from NakhLink GUARD

```mermaid
sequenceDiagram
    autonumber
    participant G as 🛡️ GUARD device
    participant B as ☁️ Backend
    participant A as 📱 NakhLink app
    participant F as 👨‍🌾 Farmer

    G->>B: Sends monitoring data
    B->>B: Detects a possible weevil sign
    B->>A: Raises an alert with tree location
    A->>F: Push notification
    F->>A: Opens alert and views details
    A->>F: Shows recommended preventive actions
    F->>A: Marks action as taken
    A->>B: Logs action for follow-up monitoring
```

### Flow 2: palm health check with NakhLink Vision

```mermaid
flowchart LR
    A["📸 Farmer takes<br/>a photo"] --> B["👁️ Vision AI<br/>analyses image"]
    B --> C{"Result"}
    C -->|Variety| D["🌴 Date variety<br/>identified"]
    C -->|Health| E["🩺 Health<br/>assessment"]
    E --> F["🧭 Recommended<br/>next steps"]
    F --> G["🎓 Related lessons<br/>in Academy"]

    style A fill:#EAF4EE,stroke:#2E7D4F
    style B fill:#FFF1E0,stroke:#E67E22
    style D fill:#EAF4EE,stroke:#2E7D4F
    style E fill:#EAF4EE,stroke:#2E7D4F
    style F fill:#EEF3FB,stroke:#3A6FB0
    style G fill:#F3EEFB,stroke:#6C63FF
```

### Flow 3: from water data to smarter irrigation

```mermaid
flowchart LR
    A["💧 AQUA measures<br/>quality · level · flow"] --> B["☁️ Backend tracks<br/>usage & trends"]
    B --> C{"Issue<br/>found?"}
    C -->|No| D["📊 Dashboard<br/>shows status"]
    C -->|Yes| E["🔔 Alert:<br/>quality, leak or<br/>uneven distribution"]
    E --> F["🧭 Suggested<br/>irrigation change"]
    F --> G["🌴 Less waste,<br/>healthier palms"]
```

---

## 🧩 Problem → solution map

```mermaid
flowchart LR
    P1["Water availability"] --> S1["💧 AQUA"]
    P2["Irrigation distribution"] --> S1
    P3["Water quality"] --> S1
    P4["Unsuitable cultivation areas"] --> S2["🌱 TERRA"]
    P5["Palm health monitoring"] --> S3["🛡️ GUARD"]
    P6["Red palm weevil"] --> S3
    P5 --> S4["👁️ Vision"]
    P7["Knowing what to do"] --> S5["🧭 Recommendations"]
    P8["Managing large farms"] --> S6["📱 Central app"]
    P9["Limited guidance"] --> S7["🎓 Academy"]
    P10["Market access"] --> S8["🛒 Market"]

    classDef prob fill:#FCEFEE,stroke:#C0392B,color:#4A1610
    classDef sol fill:#EAF4EE,stroke:#2E7D4F,color:#14281D
    class P1,P2,P3,P4,P5,P6,P7,P8,P9,P10 prob
    class S1,S2,S3,S4,S5,S6,S7,S8 sol
```

---

## 🗺️ Development plan

```mermaid
flowchart LR
    S1["1️⃣ Architecture<br/>& components"] --> S2["2️⃣ Hardware<br/>prototypes"]
    S2 --> S3["3️⃣ App, database<br/>& device comms"]
    S3 --> S4["4️⃣ AI & smart<br/>water features"]
    S4 --> S5["5️⃣ Hardware +<br/>software integration"]
    S5 --> S6["6️⃣ Field testing<br/>with real users"]
    S6 -. "feedback & refinement" .-> S2

    classDef stage fill:#EAF4EE,stroke:#2E7D4F,color:#14281D
    class S1,S2,S3,S4,S5,S6 stage
```

| Stage | Name | Key activities | Output | Status |
|:-:|---|---|---|---|
| **1** | System design | Design the overall system architecture; identify suitable technologies and components | Architecture and component list | 🟡 In progress ([data model](docs/data-model.md)) |
| **2** | Hardware prototyping | Build electrical and mechanical prototypes using microcontrollers, sensors, wireless communication and custom 3D-printed enclosures | Working AQUA, TERRA and GUARD prototypes | ⏳ Planned |
| **3** | Software platform | Develop the central application, database and device communication system | App connected to devices | 🟢 App, accounts, shared database and Arabic done; device link waits for hardware |
| **4** | Intelligence | Investigate and implement AI-powered agricultural analysis and intelligent water management | Vision, recommendations and smart water features | 🟡 AI Vision via Claude and dataset collection live; own model next |
| **5** | Integration | Integrate hardware and software into one functional ecosystem | End-to-end working system | ⏳ Planned |
| **6** | Validation | Test with real users, collect feedback, evaluate environmental benefits, refine | Validated MVP and test report | ⏳ Planned |

---

## 🎯 MVP scope

Our priority is to deliver a **functional and validated MVP** that shows how integrated agricultural technologies can support sustainable palm farming in Al Dhafra.

| Priority | Feature | Notes |
|---|---|---|
| 🟢 **Must have** | AQUA, TERRA and GUARD prototypes sending data to the app | Core of the ecosystem |
| 🟢 **Must have** | Dashboard with live device readings and alerts | Main farmer-facing value |
| 🟢 **Must have** | Field test with local farmers | Validates the concept |
| 🟡 **Should have** | AI image analysis (variety identification, health assessment) | Depends on available training data |
| 🟡 **Should have** | Smart water management recommendations | Built on AQUA data |
| 🔵 **Could have** | NakhLink Academy learning content | Can start small and grow |
| 🔵 **Could have** | NakhLink Market prototype | Demonstrates direct-to-customer sales |

> ⚠️ Final capabilities will depend on experimental results, component availability and the development timeline.

---

## 📈 Measuring impact

We will evaluate NakhLink during Stage 6 using measurable indicators:

| Goal | Indicator we plan to measure | Source |
|---|---|---|
| 💧 Protect water resources | Water consumption before and after using AQUA | AQUA flow data |
| 🌴 Reduce agricultural losses | Time from first sign of a threat to farmer action | GUARD alerts, app logs |
| ⚙️ Improve efficiency | Time farmers spend on monitoring tasks | Farmer feedback |
| 🌱 Better planting decisions | Agreement between TERRA assessments and expert judgement | TERRA data, expert review |
| 🤖 Useful AI | Accuracy of Vision results on test images | Labelled test set |
| 👨‍🌾 Usability | Farmer satisfaction and ease-of-use ratings | Surveys and interviews |

---

## ⚠️ Risks and constraints

| Risk | Impact | Mitigation |
|---|---|---|
| Harsh desert conditions (heat, dust, sun) | Device damage or inaccurate readings | Custom 3D-printed enclosures; field testing |
| Weak connectivity on remote farms | Data not reaching the app | Evaluate wireless options in Stage 1; local buffering |
| Limited data for AI training | Lower Vision accuracy | Collect local images with farmers; keep AI as a "should have" |
| Early detection of red palm weevil is technically hard | GUARD may detect late or miss signs | Treat as exploratory; test several approaches |
| Component availability | Delays to prototypes | Choose widely available parts; keep alternatives |
| Short development timeline | Not all features delivered | Clear MVP priorities (see above) |

---

## 🌍 Beyond date palms

Although NakhLink is designed **primarily for date palm farming in Al Dhafra**, the same ecosystem (water monitoring, soil assessment, pest detection, AI analysis, learning and marketplace) can be adapted to support **other crops and agricultural applications**.

---

## 📁 Repository structure

```text
NakhLink/
├── README.md                 ← you are here
├── package.json              ← npm test
├── app/                      ← ✅ the NakhLink app (open app/index.html)
│   ├── index.html, sw.js     ← app shell and offline service worker
│   ├── css/styles.css
│   └── js/
│       ├── i18n.js, lang-ar.js        ← English / Arabic
│       ├── config.js                  ← devices, metrics, FAO-based thresholds
│       ├── sim.js                     ← device simulator and alert engine
│       ├── backend.js                 ← accounts, shared database, AI Vision, photos
│       ├── data.js                    ← Academy, Market, price guide
│       ├── notify.js                  ← phone notifications, offline
│       └── ui.js, screens-*.js, app.js
├── firmware/
│   └── guard/                ← ✅ GUARD ESP32-C3 firmware (PlatformIO, USB link)
├── backend/
│   ├── README.md             ← how the backend works, push notifications
│   └── supabase/schema.sql   ← database for self-hosting later
├── docs/
│   ├── data-model.md         ← device messages, metrics, alert rules, API
│   ├── guard-protocol.md     ← GUARD ↔ app USB messages
│   └── expert-review.md      ← thresholds, sources and sign-off checklist
├── tests/                    ← simulator, translation and price tests
└── assets/                   ← banner, figures, screenshots
```

Coming next:

```text
└── hardware/                 ← circuits, firmware and 3D enclosure files (aqua/, terra/, guard/)
```

---

## 👥 Team

**Team name: Dhabi tec**

| Members |
|---|
| Abdelrahman Mohamed Sotohy |
| Abdulrahman |
| Saif Alothali |
| Jouni Mikhael Ilyas |
| Karim Yasser Mohamed |

---

<p align="center">
  🌴 <b>NakhLink</b>: connecting farmers, palms and technology for a sustainable Al Dhafra.
</p>
