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
3. Apply locally with a fictional name. Open Recruiter to create a role, shortlist an application or select Interview and set a future time in IST. Check Interviews and Applications. Duplicate booking times and repeated applications to the same role are blocked.
4. Job sites lists 32 external destinations. No live listings are imported, no forms submitted and no emails sent.

This single-user educational sandbox has candidate and recruiter views sharing one database, without access separation. Use sample data only. Résumé text is processed on localhost without saving it. Jobs, application names, notes and interview times persist in hiresense.db. Keep the server local.
