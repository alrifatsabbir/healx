<p align="center">
  <img src="frontend/assets/images/healx-logo-bg-white.png" alt="HealiiX Logo" width="340" style="border-radius: 12px; margin-bottom: 12px;" />
</p>

<h1 align="center">HealiiX — Online Doctor Directory Platform</h1>

<p align="center">
  <strong>Production-Grade Online Doctor Directory, Chamber Appointment Booking & AI Medical Assistant</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-v22+_LTS_|_v26_Active-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Hono-Framework-E36002?style=for-the-badge&logo=hono&logoColor=white" alt="Hono" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Gemini_AI-Bot-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Security-100%25_Audited_&_Patched-success?style=for-the-badge&logo=shield" alt="Security" />
</p>

---

## 🏛️ Academic & Institutional Context

<table align="center" border="0">
  <tr>
    <td width="130" align="center" valign="middle">
      <img src="frontend/assets/images/wub-logo.png" alt="World University of Bangladesh Logo" width="105" />
    </td>
    <td valign="middle">
      <strong>Institution:</strong> World University of Bangladesh (WUB)<br />
      <strong>Department:</strong> Department of Computer Science & Engineering (CSE)<br />
      <strong>Course:</strong> CSE Web Technologies Laboratory (Semester 6)<br />
      <strong>Project Category:</strong> Full-Stack Production-Grade Web Application Capstone
    </td>
  </tr>
</table>

> [!NOTE]
> While developed originally as an academic project at the **World University of Bangladesh**, **HealiiX** has been architected, battle-tested, and audited to meet modern enterprise production, security, and performance standards.

---

## 🩺 Overview & Vision

**HealiiX** is a production-grade online doctor directory and chamber appointment platform tailored for Bangladesh's healthcare infrastructure. It bridges the gap between specialized medical practitioners and patients across all **64 districts** with zero booking fees, verified BMDC (Bangladesh Medical and Dental Council) credentials, transparent consultation fees, and an intelligent AI triaging assistant.

### Key Highlights
- 📍 **All 64 Districts Active:** Location-based filtering covering divisions, districts, and local chambers.
- 👨‍⚕️ **150+ Verified Specialists:** Multi-specialty coverage (Cardiology, Neurology, Pediatrics, Gynecology, Dermatology, etc.).
- 🛡️ **Zero Booking Fees & Transparent Pricing:** Direct chamber appointments with authentic patient reviews.
- 📱 **Progressive Web App (PWA):** Installable directly on mobile and desktop devices with offline manifest support.
- 🔒 **Enterprise-Grade Security:** 100% remediation of OWASP Top 10 vulnerabilities (RBAC, IDOR, XSS, ReDoS, SSRF, Rate Limiting).

---

## 🏗️ Architecture & Technology Stack

```
                        ┌────────────────────────────────────────────────────────┐
                        │              Client Interfaces (PWA)                   │
                        │  HTML5 + Tailwind CSS + Vanilla ES6 Modules + Swiper   │
                        └───────────────────────────┬────────────────────────────┘
                                                    │ REST API / JSON
                                                    ▼
                        ┌────────────────────────────────────────────────────────┐
                        │            HealiiX Core Backend (Hono.js)              │
                        │       Node.js Runtime • JWT Auth • Rate Limiting       │
                        │       Strict CORS • Security Headers • RBAC Guard      │
                        └───┬───────────────────────┬────────────────────────┬───┘
                            │                       │                        │
                            ▼                       ▼                        ▼
                ┌──────────────────────┐ ┌────────────────────┐ ┌────────────────────────┐
                │    MongoDB Atlas     │ │   Gemini AI Bot    │ │   Nodemailer & Cloud   │
                │ Mongoose Collections │ │  Standalone Daemon │ │ SMTP Relay & Cloudinary│
                └──────────────────────┘ └────────────────────┘ └────────────────────────┘
```

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Frontend UI/UX** | HTML5, Tailwind CSS, Vanilla JavaScript (ES6+), Swiper.js, Heroicons, FontAwesome |
| **Progressive Web App** | Web App Manifest (`manifest.json`), Mobile PWA Install Prompts, Service-Worker readiness |
| **Backend Runtime & API** | Node.js (v22+ LTS / v26.x Active), [Hono](https://hono.dev/) Server Framework, `@hono/node-server` |
| **Database & ODM** | MongoDB Atlas, Mongoose ODM with Strict Schemas & Validation |
| **Authentication & RBAC** | JSON Web Tokens (`jsonwebtoken`), Bcrypt (`bcryptjs`), Role-Based Access Control |
| **Microservices & AI** | Google Gemini Generative AI Bot (`ai-bot/server.js`), 100 KB payload guard |
| **Media & Storage** | Cloudinary API for verified doctor photographs and chamber documents |
| **Notification Services** | Nodemailer (SMTP TLS verified) for instant OTP dispatch and appointment notifications |

---

## ⚡ Core Features

### 1. Patient Portal
- **Instant OTP Registration:** Secure passwordless verification ensuring genuine patient identity.
- **Doctor Directory Search:** Instant search by symptoms, doctor name, hospital, 64 districts, or 19+ clinical specialties.
- **Chamber Booking System:** Real-time schedule selection, slot reservation, and appointment tracking.
- **Confidential Health Records:** Private patient medical history protected by strict doctor-patient relationship authorization.

### 2. Doctor Portal & Onboarding
- **Multi-Step Onboarding:** BMDC license registration, degree accreditation, chamber scheduling, and consultation pricing.
- **Appointment Management:** Real-time dashboard to accept, reschedule, confirm, or complete patient bookings.
- **Profile Customization:** Chamber address management, visiting hours, and Cloudinary-powered profile photos.

### 3. Administrative Control Center
- **BMDC Verification Gateway:** Admin review pipeline to verify credentials and certify genuine medical doctors.
- **Doctor & User Moderation:** Comprehensive user management with status toggles and audit controls.
- **Analytics & Health Monitoring:** Secured diagnostic inspection with admin-only authorization.

### 4. Intelligent AI Health Assistant
- **Gemini-Powered Triage Bot:** Context-aware symptom discussion, specialty recommendations, and chamber guidance.
- **Sleek Minimalistic UI:** Floating glassmorphic widget with minimal cognitive load for patients in distress.
- **Built-in DoS Protection:** Memory-capped payload consumption.

---

## 🚀 Quick Start & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (Latest Stable LTS v22.x or Active v26.x — tested on `v26.12.1`)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas cluster URI)
- Modern web browser (Chrome, Edge, Firefox, Safari)

### 1. Clone the Repository
```bash
git clone https://github.com/alrifatsabbir/healx.git
cd healx
```

### 2. Configure Backend Environment Variables
Create a `.env` file inside the `backend/` directory:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/healiix?retryWrites=true&w=majority
JWT_SECRET=your_super_strong_production_jwt_secret_key_here
MAILER_HOST=smtp.your-provider.com
MAILER_PORT=465
MAILER_USER=notifications@yourdomain.com
MAILER_PASSWORD=your_smtp_password
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

### 3. Install & Start Backend Server
```bash
cd backend
npm install
npm run dev
```
The Hono backend API will run live at `http://localhost:5000`.

### 4. Start the AI Bot Microservice (Optional)
```bash
cd ../ai-bot
npm install
node server.js
```
The AI assistant microservice will launch on `http://localhost:3000`.

### 5. Launch Frontend
Serve the `frontend/` folder using any static server (e.g. VS Code Live Server or `npx serve`):
```bash
cd ../frontend
npx serve -l 5500
```
Open your browser and navigate to `http://localhost:5500/index.html`.

---

## 👨‍💻 Lead Developer & Architect

<table align="center" border="0">
  <tr>
    <td width="130" align="center" valign="middle">
      <img src="frontend/assets/images/rifat.png" alt="Al Rifat Sabbir" width="110" style="border-radius: 50%;" />
    </td>
    <td valign="middle">
      <h3>Al Rifat Sabbir</h3>
      <p>
        <strong>Lead Full-Stack Architect & Security Engineer</strong><br />
        Department of Computer Science & Engineering<br />
        World University of Bangladesh (WUB)<br />
        📧 <strong>Email:</strong> <a href="mailto:alrifatsabbir@gmail.com">alrifatsabbir@gmail.com</a><br />
        🌐 <strong>Project:</strong> HealiiX Healthcare Platform <br/>
        🌐 <strong>Portfolio:</strong> <a href="https://alrifatsabbir.me/">https://alrifatsabbir.me</a>
      </p>
    </td>
  </tr>
</table>

---

## 📄 License & Terms of Use

This project is licensed under the **HealiiX Source License (Commercial Restriction & Conditional Non-Commercial / NGO Use)**:

- 🚫 **Commercial Use:** Strictly prohibited without an executed, countersigned written contract and an agreed annual beneficiary royalty paid to the Author.
- 🤝 **Non-Commercial & NGO / Humanitarian Use:** Permissible for registered NGOs, charitable clinics, and non-profit healthcare initiatives. However, **prior formal discussion with the Author (<alrifatsabbir@gmail.com>) is mandatory before deploying or utilizing the platform at full scale**.
- 🔄 **Strict Share-Alike (Copyleft):** Any permitted modifications or derivative works must remain under this exact same license. Relicensing under MIT, GPL, or Apache is prohibited.

For the full legal text, please refer to [LICENSE.md](file:///d:/WUB/CSE%20Web%20Techonologies%20Lab%20S-6/Project/healx/LICENSE.md) and [LICENSE.txt](file:///d:/WUB/CSE%20Web%20Techonologies%20Lab%20S-6/Project/healx/LICENSE.txt).

---

<p align="center">
  <sub>Designed & Developed with ❤️ by <strong>Al Rifat Sabbir</strong> • World University of Bangladesh</sub>
</p>
