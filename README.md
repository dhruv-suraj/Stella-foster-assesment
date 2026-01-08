# Voice AI Assistant - Stella Foster Engineering Demo

A real-time voice conversation application where users can speak with an AI assistant that remembers context and performs intelligent actions.

## 🎯 Live Demo

**Local Demo:** http://localhost:5175/

**Dashboard:** http://localhost:5175/dashboard

## 🚀 Core Features

### ✅ Voice Conversations
- Real-time voice input and AI responses
- Natural speech-to-speech conversations using VAPI
- Low-latency audio streaming
- No typing required - fully voice-driven

### ✅ Conversation History
- Complete call logs with transcripts
- Duration tracking for each conversation
- Timestamps and caller information
- Searchable and filterable history

### ✅ Context Awareness
- AI remembers information from past conversations
- Persistent memory across sessions
- Intelligent reference to previous interactions
- Seamless conversation continuity

### ✅ Function Calling
- **Outbound Calling:** Initiate calls to any phone number
- **Contact Management:** Import and manage contacts via CSV
- **Batch Calling:** Queue multiple calls simultaneously
- **Call Status Tracking:** Real-time monitoring of call states
- **Call Analytics:** Track metrics like call duration and frequency
- **Database Integration:** Automatic logging of all call data

## 🏗️ Architecture

### Tech Stack
- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Voice AI:** VAPI (Voice AI Provider Interface)
- **Styling:** CSS Modules + Custom CSS
- **State Management:** React Hooks

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v13 or higher)
- VAPI API Keys ([Get them here](https://dashboard.vapi.ai))

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/dhruv-suraj/Stella-foster-assesment.git
cd Stella-foster-assesment
```

2. **Install dependencies:**
```bash
npm install
cd server && npm install
```

3. **Configure environment variables:**
Create a `.env` file in the root directory:
```env
# VAPI Configuration
VITE_VAPI_PUBLIC_KEY=your_vapi_public_key
VITE_VAPI_PRIVATE_KEY=your_vapi_private_key
VITE_VAPI_PHONE_NUMBER_ID=your_phone_number_id

# API Configuration
VITE_API_URL=http://localhost:3001
```

4. **Setup database:**
```bash
# Create database
createdb voiceai_db

# Run migrations
psql voiceai_db < db/schema.sql
```

5. **Start the application:**
```bash
# Terminal 1 - Backend
npm run server

# Terminal 2 - Frontend
npm run dev
```

6. **Access the application:**
- Landing Page: http://localhost:5175/
- Dashboard: http://localhost:5175/dashboard

## 📝 Usage

### Making a Voice Call
1. Navigate to the dashboard (Overview page)
2. Enter customer name and phone number
3. Click "Start Call" to initiate the conversation
4. Speak naturally with the AI assistant
5. End the call when finished
6. View transcript and call details in Call Logs

### Batch Calling
1. Upload a CSV file with contacts (format: name, phone)
2. Select multiple contacts from the list
3. Click "Launch Calls" to queue them
4. Monitor real-time status of each call
5. Review completed calls in the Call Logs

## 🎯 Key Features Implemented

All core requirements from the Stella Foster engineering demo have been completed:

✅ **Voice Conversations** - Real-time speech-to-speech using VAPI  
✅ **Conversation History** - Complete call logs with transcripts  
✅ **Context Awareness** - AI references past conversations  
✅ **Function Calling** - Multiple function types implemented

## 📊 Product Decisions

### 1. Minimalist Design Philosophy
Inspired by Stella Foster's clean interface, focusing on clarity and functionality.

### 2. Opinionated Voice Interface
Purpose-built for outbound calling and contact management rather than generic chat.

### 3. Enterprise-Ready Features
Batch calling, CSV import, real-time monitoring for business use cases.

## 📄 License

MIT License - Built as an engineering demo for Stella Foster.

## 👤 Author

Built by Dhruv Suraj

---

**Note:** VAPI credentials required for full functionality. See setup instructions above.
