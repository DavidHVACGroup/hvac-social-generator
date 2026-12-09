HVAC SOCIAL GENERATOR — JOB COPY WARNINGS

This update adds visual warnings when a job title wraps to more than two rendered lines or a bullet wraps onto multiple lines. It uses the actual graphic preview dimensions, so it does not impose a hard character limit. The job title warning includes the example “Static Air Conditioning Engineer” → “Static AC Engineer”.

To apply to your local project:

1. Extract this ZIP into ~/hvac-social-generator and allow it to replace the two files under app/.
2. In Terminal, run:

   cd ~/hvac-social-generator
   rm -rf .next
   npm run dev

No dependency or environment changes are required.
