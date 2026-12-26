# HireSense
Local recruitment simulator built with JavaScript, Node.js 24 and SQLite.

![HireSense jobs dashboard](Preview.png)

## Run
Extract the ZIP or clone this repository. With Node.js 24 installed, double-click Start-Windows.bat. Alternatively run these commands in the project directory.

    npm ci --ignore-scripts --omit=optional
    node server.js

Open http://127.0.0.1:4180 and leave the terminal running. The first install needs internet for PDF.js. Run npm test for matching tests.

## Try the workflow
1. Open Résumé match and use the sample, paste text or choose a selectable-text PDF (first ten pages, under 5 MB) or TXT file. Scans require text extraction elsewhere.
2. Compare the eight sample jobs. Each score combines 75% exact listed skill coverage with 25% TF-IDF cosine similarity to the job text. The small corpus changes as jobs are added. Scores are illustrative, with no predictive hiring or ATS validity.
3. Select Apply now for a role, enter demo contact details, attach a PDF or TXT résumé or paste its text, answer the role-specific questions and review before submitting locally. Use View submission in either Applications or Recruiter. New job posts require 1–8 screening questions, one per line. Seeded questions are examples. Existing applications without saved answers retain their previous status.
4. Job sites lists 32 external destinations. No live listings are imported, no forms submitted and no emails sent.

This single-user educational sandbox has candidate and recruiter views sharing one database, without access separation. Use sample data only. Résumé text is processed on localhost without saving it during matching. Submitting a local application saves contact details, extracted résumé text and answers in SQLite, without retaining the uploaded file. Jobs, application names, notes and interview times persist in hiresense.db. Keep the server local.
