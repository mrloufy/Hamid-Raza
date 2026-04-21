# Firebase Setup Guide

Your project has been migrated from Supabase to Firebase Firestore.

## 1. Firebase Configuration
The Firebase SDK is initialized in `lib/firebase.ts`. It automatically uses the configuration found in `firebase-applet-config.json`, which was generated when the project was provisioned.

If you need to change the config manually, you can edit `firebase-applet-config.json`.

## 2. Enabling Firestore
Firestore has already been provisioned for your project. You can access the console here:
https://console.firebase.google.com/project/hamid-portfolio-7a2e3/firestore

## 3. Creating Collections
The app expects three primary collections:

### `projects`
Each document should have:
- `title` (string)
- `imageUrl` (string)
- `description` (string, optional)
- `category` (string, optional)
- `bookType` (string, optional)
- `isHidden` (boolean, optional)
- `createdAt` (timestamp)

### `categories`
Each document should have:
- `title` (string)
- `imageUrl` (string, optional)
- `description` (string, optional)
- `isHidden` (boolean, optional)
- `orderIndex` (number, optional)

### `site_config`
- Create a document with ID `main`.
- Add a field `content` (map) which will store the full site configuration.
- Add a field `updatedAt` (string).

## 4. Security Rules
The security rules are defined in `firestore.rules`. By default:
- Anyone can **read** projects, categories, and site config.
- Only authenticated users (admins) can **write** to these collections.

To deploy changes to rules, use the `deploy_firebase` tool or the Firebase Console.
