const { execSync } = require('child_process');
const axios = require('axios');
const os = require('os');
const fs = require('fs');
const path = require('path');

const CREDENTIALS_PATH = path.join(os.homedir(), '.config', 'sync-slack-teams', 'config.json');

function loadCredentials() {
  try {
    const content = fs.readFileSync(CREDENTIALS_PATH, 'utf8');
    return JSON.parse(content);
  } catch (err) {
      console.error("Error: config not found ~/.config/sync-slack-teams/config.json");
      process.exit(1);
  }
}

function isWorkingHours() {
  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours();
  const minute = now.getMinutes();

  if (day === 0 || day === 6) return false;

  const currentTimeInMinutes = (hour * 60) + minute;
  const startInMinutes = 9 * 60;          // 09:00
  const endInMinutes = (18 * 60) + 30;    // 18:30

  return currentTimeInMinutes >= startInMinutes && currentTimeInMinutes <= endInMinutes;
}

const creds = loadCredentials();
const SLACK_TOKEN = `Bearer ${creds.token}`;
const SLACK_COOKIE = `d=${creds.cookie}`;
const SLACK_HOST = creds.host;
const INTERVALO_MS = 15000;

const setStatus = async (inCall) => {
  const profile = inCall 
    ? { status_text: "On Teams", status_emoji: ":teams:", status_expiration: 0 }
    : { status_text: "", status_emoji: "", status_expiration: 0 };

  try {
    const response = await axios.post(`${SLACK_HOST}/api/users.profile.set`, 
      { profile },
      {
        headers: { 
          'Authorization': SLACK_TOKEN,
          'Cookie': SLACK_COOKIE,
          'Content-Type': 'application/json; charset=utf-8'
        } 
      }
    );

    if (response.data.ok) {
      console.log(`[${new Date().toLocaleTimeString()}] Status UPDATED: ${inCall ? 'On teams' : 'Free'}`);
    } else {
      console.error("Error Slack API:", response.data.error);
    }
  } catch (err) {
      console.error("Error Network:", err.message);
  }
};

let wasInCall = false;

console.log("Sync-Slack-Teams");

setInterval(() => {
  try {
    const working = isWorkingHours();
    const audioOutputs = execSync('pactl list source-outputs').toString();
    const isInCall = audioOutputs.toLowerCase().includes('teams_for_linux');
    if (working) {
      if (isInCall !== wasInCall) {
        setStatus(isInCall);
        wasInCall = isInCall;
      }
    } else if (wasInCall) {
      setStatus(false);
      wasInCall = false;
    }
  } catch (e) {
  }
}, INTERVALO_MS);
