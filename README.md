# AgriBot — Precision Agricultural Robotics Platform

AgriBot is a React + Vite agricultural robotics dashboard featuring ESP32 telemetry monitoring, robot controls, seed sowing, crop spraying, soil monitoring, Google Maps GPS field tracking, analytics, and Gmail alerts.

## Local Development

```bash
npm install
npm run dev
```

Create a `.env` file (based on `.env.example`) to enable Google Maps locally:

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

## Deploying on GitHub Pages

This project includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) and uses relative asset paths (`base: './'`) so it runs properly under any `https://<username>.github.io/<repo>/` URL.

1. In your GitHub repository, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. (Optional for Google Maps) Add `VITE_GOOGLE_MAPS_API_KEY` under **Settings → Secrets and variables → Actions**.
4. Push to the `main` branch (or run the workflow manually from the **Actions** tab).
5. For Google Sign-In on GitHub Pages, add `<username>.github.io` under **Firebase Console → Authentication → Settings → Authorized domains**.
