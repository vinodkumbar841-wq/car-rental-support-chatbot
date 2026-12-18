# AI-Powered Car Rental Customer Support Chatbot

A production-ready full-stack web application placing an intelligent AI Customer Support Chatbot at the center of a car rental platform, built with React, Three.js / React Three Fiber, Tailwind CSS, Framer Motion, Node.js, Express, Socket.IO, and MongoDB (Mongoose).

## Key Capabilities

- **3D Interactive Showcase**: React Three Fiber luxury vehicle turntable, animated particles, floating glassmorphism UI, and a 3D AI chatbot core.
- **Role-Based Dashboards**:
  - **Customer Dashboard**: Browse vehicles, book, track bookings, download PDF receipts, manage favorites, payments, support tickets, verified reviews, and chat history.
  - **Dealer Dashboard**: Manage fleet vehicles, availability, booking requests, customer messages, support tickets, and earnings reports (with PDF export).
  - **Admin Dashboard**: Full control over customers, dealer approvals, vehicles, bookings, AI chatbot configuration, Knowledge Base RAG documents, FAQs, live chat takeover, tickets, reviews, audit logs, and PDF/XLSX analytics exports.
- **AI Customer Support Chatbot**:
  - Real LLM integration (Google Gemini API via `.env`).
  - 12 validated backend tools (`search_vehicles`, `check_vehicle_availability`, `get_vehicle_details`, `create_booking`, `get_booking_status`, `modify_booking`, `request_booking_cancellation`, `get_rental_policy`, `create_support_ticket`, `escalate_to_human`, `get_customer_booking_history`, `get_payment_status`).
  - Roadside emergency detection, sentiment analysis, multilingual support, voice-to-text, text-to-speech, file/image attachments, and real-time Socket.IO human agent handoff.
- **Strict Real-Data Policy**: Zero mock data, zero demo credentials, and explicit configuration notices if external APIs (LLM, SMTP, Google OAuth) are not configured.

## Setup Instructions

### 1. Environment Variables
Copy `.env.example` to `backend/.env` and configure your credentials:
```bash
cp .env.example backend/.env
```
Required variables:
- `MONGO_URI` (e.g. `mongodb://127.0.0.1:27017/car_rental_support_chatbot`)
- `JWT_SECRET` (strong random secret)
- `CLIENT_URL` (`http://localhost:5173`)
- `GEMINI_API_KEY` for live Google Gemini LLM responses

### 2. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Provision an Administrator Account
Admin accounts cannot be created via public registration. Provision one securely via CLI:
```bash
cd backend
npm run provision:admin -- --name="Platform Admin" --email="admin@yourdomain.com" --password="YourStrongPassword123!"
```

### 4. Run Development Servers
Terminal 1 (Backend):
```bash
cd backend
npm run dev
```
Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

### 5. Run Automated Verification
```bash
cd backend
npm test
cd ../frontend
npm run build
```
