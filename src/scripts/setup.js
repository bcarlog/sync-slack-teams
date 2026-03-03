const os = require('os');
const fs = require('fs');
const path = require('path');

const serviceName = 'sync-slack-teams';
const homeDir = os.homedir();
const projectDir = process.cwd()
const nodePath = process.execPath;

const serviceContent = `
[Unit]
Description=Sync Slack-Teams 24/7
After=network.target

[Service]
Type=simple
WorkingDirectory=${projectDir}
ExecStart=${nodePath} dist/index.js
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
`;

const systemdPath = path.join(homeDir, `.config/systemd/user/${serviceName}.service`);

fs.mkdirSync(path.dirname(systemdPath), { recursive: true });
fs.writeFileSync(systemdPath, serviceContent);

console.log(`Service create => ${systemdPath}`);
console.log(`Run: systemctl --user enable --now ${serviceName}`);
