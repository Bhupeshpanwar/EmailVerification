# Email OTP Verification App

A full-stack app: user enters email → gets a 6-digit OTP by email → enters it → sees "Email Verified" confirmation.

- **backend/** — Node.js + Express + Nodemailer (sends the OTP, verifies it)
- **frontend/** — React (Vite) UI

## 1. Backend setup

```
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
- `EMAIL_USER` = the Gmail address that will send OTP emails
- `EMAIL_PASS` = a Gmail **App Password** (NOT your normal password — see below)
- `PORT` = 5000 (default)
- `CLIENT_URL` = http://localhost:5173 (default, must match frontend URL)

### How to get a Gmail App Password
1. Go to your Google Account → **Security**
2. Turn on **2-Step Verification** (required for App Passwords)
3. Go to **Security → App Passwords**
4. Generate one (choose "Mail" as the app), copy the 16-character password
5. Paste it into `EMAIL_PASS` in `.env`

Then run the backend:
```
npm start
```
You should see `🚀 Server running on http://localhost:5000` and `✅ Mail server is ready to send emails`.

## 2. Frontend setup

Open a **new terminal**:
```
cd frontend
npm install
npm run dev
```
Open the URL it prints (usually http://localhost:5173).

## 3. Try it
1. Enter your email → Send OTP
2. Check your inbox for the 6-digit code
3. Enter the code → Verify Email
4. You'll see a green "Email Verified!" screen + toast notification

## Notes / things to know
- OTPs are stored **in memory** on the backend (a JS Map) and expire after 5 minutes. Restarting the backend clears all pending OTPs — that's expected for this simple version.
- For production, replace the in-memory store with Redis or a database table with a TTL/expiry column, and add rate-limiting on `/api/send-otp` so people can't spam requests.
- If using an email provider other than Gmail (e.g. Outlook, SendGrid, Mailgun, AWS SES), change the `transporter` config in `backend/server.js` accordingly.
- Never commit your real `.env` file — only `.env.example` should be committed.
