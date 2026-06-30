import { spawn } from 'node:child_process';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const shell = process.platform === 'win32' ? process.env.ComSpec || 'cmd.exe' : npmCmd;

function runNpmScript(scriptName) {
  if (process.platform === 'win32') {
    return spawn(shell, ['/d', '/s', '/c', `${npmCmd} run ${scriptName}`], {
      stdio: 'inherit',
      shell: false
    });
  }

  return spawn(shell, ['run', scriptName], {
    stdio: 'inherit',
    shell: false
  });
}

const processes = [
  runNpmScript('dev:server'),
  runNpmScript('dev:client')
];

function stopAll(signal) {
  for (const child of processes) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}

process.on('SIGINT', () => {
  stopAll('SIGINT');
});

process.on('SIGTERM', () => {
  stopAll('SIGTERM');
});

for (const child of processes) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      stopAll('SIGTERM');
      process.exitCode = code;
    }
  });
}
