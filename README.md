# TripLog 🌍✈️

TripLog is a Smart Travel Planner that helps users organize their trips, check local weather, find nearby places, and keep a personal travel record. It features a React frontend and a Node.js/Express backend powered by MongoDB.

## Tech Stack
- **Frontend:** React, Vite, Axios, Lucide-React
- **Backend:** Node.js, Express.js, Mongoose (MongoDB)
- **Authentication:** JWT, bcryptjs
- **APIs Used:** OpenWeatherMap, Foursquare

---

## Developer Setup Guide

Follow these instructions to get a local copy up and running on your machine.

### Prerequisites
Make sure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher recommended)
- [Git](https://git-scm.com/)
- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account (or a local MongoDB instance)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/TripLog.git
cd TripLog
```

### 2. Install Dependencies
Since this is a full-stack project, you need to install dependencies for both the frontend and the backend.

**For the Backend:**
```bash
cd backend
npm install
```

**For the Frontend:**
```bash
cd ../frontend
npm install
```

### 3. Environment Variables Setup
You will need to configure your environment variables for the backend to connect to the database and third-party APIs.

1. Navigate to the `backend` folder.
2. Make a copy of the `.env.example` file and rename it to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open the new `.env` file and fill in your actual API keys and MongoDB connection string:
   - `MONGO_URI`: Your MongoDB connection string (e.g., `mongodb+srv://<username>:<password>@cluster0...`)
   - `OPENWEATHERMAP_API_KEY`: Your key from [OpenWeatherMap](https://openweathermap.org/api)
   - `FOURSQUARE_API_KEY`: Your key from [Foursquare Places API](https://location.foursquare.com/developer/)
   - `JWT_SECRET`: Any random secure string used to sign auth tokens

### 4. Running the Application locally

To run the application, you'll need two terminal windows open—one for the backend and one for the frontend.

**Terminal 1: Start the Backend Server**
```bash
cd backend
node server.js
```
*If everything is configured correctly, you should see `MongoDB Connected...` in the console.*

**Terminal 2: Start the Frontend Dev Server**
```bash
cd frontend
npm run dev
```
*Vite will start the frontend. Open your browser and navigate to the URL provided in the console (usually `http://localhost:5173` or `http://localhost:3000`).*

---

## Contributing
1. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
2. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
3. Push to the Branch (`git push origin feature/AmazingFeature`)
4. Open a Pull Request