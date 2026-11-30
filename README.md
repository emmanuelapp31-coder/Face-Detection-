# FaceCheck — Emmanuel Face Detection

A Next.js web application that accepts an uploaded photo or a webcam capture and sends it to your existing dedicated Ultralytics inference endpoint. The Ultralytics API key stays on the server in a Vercel environment variable.

## Important: confirm the model's class label

This application compares the returned detection `name` with `TARGET_CLASS_NAME`. That label must exactly match the class name used when your model was trained (case-insensitive). The starter value is `Emmanuel`. If your model class is named `face`, `emmanuel_kyereh`, or something else, change the environment variable accordingly.

If the model was trained to detect generic faces rather than a unique class representing you, it can detect a face but cannot establish that the face belongs to you. A model trained with a distinct class for your face (and suitable negative examples) is needed for that specific task. Treat predictions as estimates, not verified identity.

## 1. Requirements

- Node.js 20.9 or newer
- An Ultralytics API key authorized for this dedicated endpoint
- Your endpoint must be running

## 2. Run locally

1. Extract the ZIP and open the folder in VS Code.
2. Open a terminal in that folder and run:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local`.
4. In `.env.local`, replace `ULTRALYTICS_API_KEY` with your private key. Confirm `TARGET_CLASS_NAME` matches your trained model's class label.
5. Start the app:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000.

Never put your Ultralytics API key in a `NEXT_PUBLIC_` variable or in browser-side code. Do not commit `.env.local` to GitHub.

## 3. Deploy to Vercel

1. Create a private GitHub repository and push this project (do not upload `.env.local`).
2. In Vercel, choose **Add New → Project**, import the repository, and deploy.
3. In Vercel project **Settings → Environment Variables**, add:
   - `ULTRALYTICS_ENDPOINT` = `https://predict-6b0ca13fea05a7ce27b5f63c-dproatj77a-od.a.run.app`
   - `ULTRALYTICS_API_KEY` = your private Ultralytics dedicated-endpoint API key
   - `TARGET_CLASS_NAME` = the exact model class label for your face
4. Redeploy after adding or changing environment variables.

Camera access on a deployed site requires HTTPS. Vercel provides HTTPS automatically.

## 4. How the connection works

The browser posts the image to `/api/detect`. The Next.js server forwards it to `POST https://...run.app/predict` as multipart form data with `Authorization: Bearer ...`, then returns a simplified result to the browser. This follows the Ultralytics dedicated-endpoint inference API.

## 5. Current limits and privacy

- Images are limited to 10 MB in this starter app.
- Each image is sent to the configured Ultralytics service for inference.
- This app does not save images or create user accounts.
- The app does not implement face recognition/liveness detection or anti-spoofing. Do not use it for access control, attendance enforcement, financial decisions, or other high-stakes identity checks.
