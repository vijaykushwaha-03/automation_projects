# Handling credentials and push protection

This repository contains credentials that must NOT be pushed to a public remote.

What I changed locally
- Ensured a `.gitignore` exists with entries to ignore env and credential files.

What you should do next (pick one)

1) Keep credentials locally (recommended short path)

   - Add your secrets to the local files (for example `.env`, `Automatic_sent_Marketing_mail/.env`, `Automatic_sent_Marketing_mail/client_secret.json`).
   - Ensure these files are listed in `.gitignore`.
   - If the files were already tracked by Git, untrack them with:

     git rm --cached .env Automatic_sent_Marketing_mail/.env Automatic_sent_Marketing_mail/client_secret.json
     git commit -m "chore: stop tracking credential files"

   - Push: `git push -u origin main` (note: if your repo history contains secrets in earlier commits, GitHub may still block the push). See option 2 for removing secrets from history.

2) Remove secrets from repository history (if you committed them previously)

   - This rewrites history and affects collaborators. Read the GitHub docs before proceeding:
     https://docs.github.com/code-security/secret-scanning/working-with-secret-scanning-and-push-protection/working-with-push-protection-from-the-command-line#resolving-a-blocked-push

   - Two common approaches:
     - Use the BFG Repo-Cleaner (easier): https://rtyley.github.io/bfg-repo-cleaner/
     - Use `git filter-repo` (more flexible): https://github.com/newren/git-filter-repo

   - Example (BFG) workflow (PowerShell):

     # make a mirror clone
     git clone --mirror https://github.com/youruser/automation_projects.git
     cd automation_projects.git

     # create a text file 'secrets-to-remove.txt' listing filenames or secret patterns
     # run bfg to remove any file named .env or client_secret.json
     java -jar bfg.jar --delete-files .env --delete-files client_secret.json

     # finish cleanup and push the cleaned mirror
     git reflog expire --expire=now --all; git gc --prune=now --aggressive
     git push --force

   - After rewriting history, all collaborators must re-clone or follow the repo's instructions for handling a rewritten history.

3) If GitHub push protection blocks a push and you want a fast (but less secure) bypass

   - Use the unblock link in the push failure message (it requires repository admin rights). That will allow the specific secret or push to pass, but secrets will remain in the repo history (not recommended for public repos).

Notes and safety
- Never commit real secrets to public repos.
- Rotate any credentials that were exposed.

If you'd like, I can:
- Restore the credential files I edited back to the last committed state (I will do this now),
- Commit the `.gitignore` and this `README.md`,
- Try a push and report the exact GitHub response and next steps.
