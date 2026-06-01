<<<<<<< HEAD
# Expense Tracker App

A simple expense tracking web application with FastAPI backend and HTML/JavaScript frontend.

## Setup

### 1. Create Virtual Environment
```bash
python -m venv myenv
```

### 2. Activate Virtual Environment
**Windows:**
```bash
myenv\Scripts\activate
```

**Mac/Linux:**
```bash
source myenv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

## Running the App

### Start Backend Server
```bash
cd Backend
uvicorn main:app --reload
```
Or from the project root:
```bash
python backend.py
```
The app will run at: `http://localhost:8000`

### Open Frontend
Open your browser and go to:
```
http://localhost:8000
```

If you want to run frontend separately, you can still serve the `frontend` folder with a static server.
```bash
cd frontend
python -m http.server 8080
```
Then visit: `http://localhost:8080`

## API Endpoints

### Users
- `POST /users/register` - Register new user
- `POST /users/login` - Login user
- `GET /users/me` - Get current user
- `DELETE /users/{id}` - Delete user

### Expenses
- `POST /expenses/` - Create expense
- `GET /expenses/` - Get all expenses for user
- `DELETE /expenses/{id}` - Delete expense

## Features

- User registration and login
- Add, view, and delete expenses
- Track spending by category
- View total expenses and count
- Simple and clean UI
=======
# Expense-Tracker-Financial-Dashboard
A full-stack Expense Tracker and Financial Dashboard built with Python, Flask, SQLite, HTML, CSS, and JavaScript. Track income and expenses, visualize spending patterns with interactive charts, and gain real-time financial insights through an intuitive dashboard.
>>>>>>> 5bad556ed3711383f24505ff29fabb57a648ee86
