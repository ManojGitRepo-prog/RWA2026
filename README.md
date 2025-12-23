# Maintenance Collection System

A modern web application for managing quarterly maintenance collection for residential welfare associations, with SQLite database integration.

## Features
- Add and manage flat owner records
- Track payment status (Paid/Pending)
- Generate and print professional invoices
- Generate payment reports
- Logo upload and management
- SQLite database for persistent storage

## Prerequisites
- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- A modern web browser (Chrome, Firefox, Edge)

## Installation

### 1. Install Dependencies
Open a terminal/command prompt in the project directory and run:
```bash
npm install
```

This will install the required packages:
- `express` - Web server framework
- `sqlite3` - SQLite database driver
- `cors` - Enable cross-origin requests
- `body-parser` - Parse request bodies

### 2. Start the Server
```bash
npm start
```

Or:
```bash
node server.js
```

You should see:
```
✓ Connected to SQLite database at: C:\Users\A463444\Downloads\my_excel_files\maintenance.db
✓ Owners table ready
✓ Settings table ready
✓ Server running on http://localhost:3000
```

### 3. Open the Application
Open `index.html` in your web browser by:
- Double-clicking the file, OR
- Right-click → Open with → Your browser

## Usage

### Adding Flat Owners
1. Fill in the form with flat number, owner name, contact, and amount
2. Click "Add Owner"
3. The owner will appear in the dashboard table

### Managing Payment Status
- Click "Mark Paid" or "Mark Unpaid" to toggle payment status
- Status is color-coded: Green (Paid) / Orange (Pending)

### Generating Invoices
1. Click "Print Invoice"
2. Select a flat from the dropdown (only paid owners appear)
3. Preview the invoice
4. Click "Print Invoice" to print or save as PDF

### Uploading Logo
1. Click "Upload Logo"
2. Select an image file
3. The logo will appear on all invoices

## Database Location
The SQLite database is stored at:
```
C:\Users\A463444\Downloads\my_excel_files\maintenance.db
```

You can backup this file to preserve your data.

## Troubleshooting

### Server Won't Start
- **Error: Cannot find module 'express'**
  - Run `npm install` to install dependencies

- **Port 3000 already in use**
  - Another application is using port 3000
  - Edit `server.js` and change `const PORT = 3000;` to a different port (e.g., 3001)

### Application Can't Connect to Server
- Make sure the server is running (`node server.js`)
- Check browser console for errors (F12 → Console)
- Verify the API URL in `script.js` matches your server port

### Data Not Persisting
- Ensure the server is running
- Check that the database directory exists and is writable
- Look for errors in the server console

## API Endpoints

- `GET /api/owners` - Get all owners
- `POST /api/owners` - Add new owner
- `PUT /api/owners/:id` - Update owner status
- `DELETE /api/owners/:id` - Delete owner
- `GET /api/logo` - Get logo
- `POST /api/logo` - Upload logo
- `GET /api/health` - Server health check

## Development

To view the database contents, use a SQLite browser tool:
- [DB Browser for SQLite](https://sqlitebrowser.org/) (Recommended)
- [SQLite Studio](https://sqlitestudio.pl/)

## License
This project is for internal use only.
