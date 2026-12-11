// config.js - public settings for Google. These values are public and safe to keep here.
// NEVER put a client secret or password in this file.
export const GOOGLE = {
  clientId: '156823121332-b5cog6bct4qgbe83g2dfeine87cmukt4.apps.googleusercontent.com',
  apiKey: 'AIzaSyAaYwc1xY7CxrG8XXfCcegtNvhvJAqV6Ks',
  // The narrowest permissions: files this app made, and calendar events.
  scopes: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/calendar.events',
  driveFolderName: 'NoteNow',
  calendarId: 'primary',
};
export const APP_URL = 'https://notenow.github.io/notenow-app/';
export const APP_VERSION = '0.1.0';
