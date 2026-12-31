# Turning on sign-in

Until `config.js` is filled in, Footpath works as before, with no accounts.
Do these once. Menu names in the consoles change from time to time.

## 1. Firebase project (free "Spark" plan, no payment card)
1. At https://console.firebase.google.com create a new project. Use a **new** project, not the one holding your Maps key.
2. Turn on 2-step verification for your Google account. It now guards everyone's data.
3. **Authentication → Sign-in method**: enable **Google** only.
4. **Authentication → Settings → Authorized domains**: add `efeldmansurf.github.io`.
5. **Firestore Database → Create**, in **production mode**.
6. **Firestore → Rules**: paste all of `firestore.rules` and **Publish**.

## 2. Invite people and add the Maps key (in the Firestore **Data** tab)
- Collection `allow`: one document per person. The **document ID is their Google email in lower case**.
  Add one field, anything (for example `name`). Include yourself.
- Collection `config`, document `maps`, string field `key`: your Maps key.

To remove someone, delete their `allow` document. They lose access to every trip at once.

## 3. Lock down the Maps key (Google Cloud console → Credentials)
Invited people's browsers receive this key, so limit what it can do:
- Use a **new** key, and delete the one that was pasted into a chat earlier.
- Website restriction: `https://efeldmansurf.github.io/*`
- API restriction: Maps JavaScript API, Places API (New), Routes API only.
- Set a daily quota on each of those three, and a budget alert.
  A budget alert only emails you; quotas are what stop usage.

## 4. Connect the site
**Project settings → Your apps → Web app**: copy the config object into `config.js`:

    window.FIREBASE_CONFIG = { apiKey: "...", authDomain: "...", projectId: "...", appId: "..." };

This Firebase `apiKey` is designed to be public: it names the project, and `firestore.rules`
decides who can read anything. GitHub may still flag it because it looks like a Google key.
Never commit a service account file (`*.json` private key). This app doesn't need one.

## 5. Check your live setup before inviting anyone
The rules passed 52 checks in Firebase's local emulator. What that can't check is your own project:
that the rules were published, and that sign-in works on your site.
- An account that is not in `allow` is told it isn't invited.
- Your own account signs in, gets the map without pasting a key, and saves a change.
- A second invited account can't see your private trips.

## Not done yet
- Anyone can complete the Google sign-in step, so strangers may appear under Authentication → Users.
  They can't read or change anything.
- A Content-Security-Policy, and Firebase App Check (extra protection against scripted abuse).
- Members of a shared trip can see each other's email addresses.
- If two people edit a shared trip at the same moment, the second is told and must redo that change.
