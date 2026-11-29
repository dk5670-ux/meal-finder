# Meal Finder

A two-screen React Native + Expo app for ISTE-252 Assignment 2. Search TheMealDB by meal name, then tap a result to see its ingredients and method. The native stack passes the meal ID to the detail screen.

## Run locally

Install Node.js 22 LTS or newer. Open a terminal in this folder, where package.json is located. Run:

    npm ci
    npm start

Press w for a browser preview. To run on a phone, connect to the same Wi-Fi and scan the QR code with a compatible Expo Go client (SDK 54). Press Ctrl+C in the terminal to stop.

## Files

- App.js contains the two screens, API requests, stack navigation and styles.
- app.json holds the Expo app name and settings.
- package.json lists the dependencies and start commands. package-lock.json records the installed versions.
- .gitignore excludes generated folders from Git.

## Try it

Search for chicken, open a recipe and go back. Search for zzznonexistentmeal to see the empty state. Disconnect from the internet and submit another search to see the retry button. Reconnect and retry.

## GitHub submission

Create an empty repository on GitHub named meal-finder. On its first page, choose “uploading an existing file.” Upload App.js, app.json, package.json, package-lock.json and README.md directly from this folder and commit the changes. If using Git locally, include .gitignore as well. Keep node_modules, .expo and dist on your computer.

Copy the repository URL from the browser into Assignment2.txt, replacing its entire contents. If your repository is private, grant your instructor access. Submit the text file in your course submission portal.
