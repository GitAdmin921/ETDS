# Build notes
The initial delivery focuses on the connected foundation: authentication, devices,
telemetry, live updates and alert review. Navigation entries for substations, societies,
AI intelligence, analytics and settings are placeholders ready for subsequent modules.
Do not treat illustrative demo thresholds as electrical protection settings.

## Dashboard preview

Run `npm install` and `npm run dev` from `frontend`. Open the Vite URL and
choose **Explore sample dashboard**, or append `?preview=1` to the URL.
Sample data stays in the browser and alert changes in preview are temporary.
Normal sign-in continues to use the configured ETDS backend.

The Three.js energy district is an illustrative model. Drag to orbit, scroll or
use the zoom buttons, and select a site in the model or its list.
The reset button restores the initial camera view. Devices without WebGL
support show a fallback message.
