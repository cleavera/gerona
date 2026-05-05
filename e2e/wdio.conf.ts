import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import * as http from 'http';
import { spawn, ChildProcess } from 'child_process';
import type { Options } from '@wdio/types';

let tauriDriver: ChildProcess;
let viteServer: ChildProcess;
let testDataDir: string;

function waitForUrl(url: string, timeoutMs = 30000): Promise<void> {
    return new Promise((resolve, reject) => {
        const deadline = Date.now() + timeoutMs;
        function attempt() {
            http.get(url, res => {
                res.resume();
                resolve();
            }).on('error', () => {
                if (Date.now() >= deadline) {
                    reject(new Error(`Timed out waiting for ${url}`));
                } else {
                    setTimeout(attempt, 300);
                }
            });
        }
        attempt();
    });
}

const appBinary = path.resolve(__dirname, '../src-tauri/target/debug/gerona');

export const config: Options.Testrunner = {
    specs: ['./specs/**/*.spec.ts'],
    maxInstances: 1,
    hostname: '127.0.0.1',
    port: 4444,
    path: '/',
    capabilities: [{
        'tauri:options': {
            application: appBinary,
        },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }] as any,
    reporters: ['spec'],
    framework: 'mocha',
    mochaOpts: {
        ui: 'bdd',
        timeout: 30000,
    },

    async onPrepare() {
        testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gerona-e2e-'));
        process.env['GERONA_DATA_DIR'] = testDataDir;
        // Write lockfile so the debug binary can find the test dir even when
        // WebKitWebDriver strips env vars from the launched process.
        fs.writeFileSync('/tmp/gerona-e2e-testrun', testDataDir);
        console.log(`\nTest data directory: ${testDataDir}`);

        // Kill anything already on port 1420 to avoid "port in use" on repeated runs
        try {
            const { execSync } = require('child_process');
            const pid = execSync("ss -tlnp | grep ':1420 ' | grep -oP 'pid=\\K[0-9]+'", { encoding: 'utf8', shell: '/bin/bash' }).trim();
            if (pid) {
                process.kill(parseInt(pid, 10));
                await new Promise(r => setTimeout(r, 300));
            }
        } catch { /* nothing was using the port */ }

        // Kill any stale tauri-driver on port 4444 from a previous crashed run
        try {
            const { execSync } = require('child_process');
            const pid = execSync("ss -tlnp | grep ':4444 ' | grep -oP 'pid=\\K[0-9]+'", { encoding: 'utf8', shell: '/bin/bash' }).trim();
            if (pid) {
                process.kill(parseInt(pid, 10));
                await new Promise(r => setTimeout(r, 300));
            }
        } catch { /* nothing was using the port */ }

        // Start Vite dev server — the debug binary uses devPath (http://localhost:1420)
        const projectRoot = path.resolve(__dirname, '..');
        viteServer = spawn('npx', ['vite'], {
            cwd: projectRoot,
            stdio: [null, process.stdout, process.stderr],
            env: { ...process.env, BROWSER: 'none' },
        });

        // Ensure Vite is killed even if onComplete doesn't run
        const killVite = () => { try { viteServer?.kill(); } catch { /* ignore */ } };
        process.once('exit', killVite);
        process.once('SIGINT', killVite);
        process.once('SIGTERM', killVite);

        console.log('Waiting for Vite dev server on http://localhost:1420 ...');
        await waitForUrl('http://localhost:1420');
        console.log('Vite is ready.');
    },

    onComplete() {
        if (testDataDir) {
            fs.rmSync(testDataDir, { recursive: true, force: true });
        }
        try { fs.unlinkSync('/tmp/gerona-e2e-testrun'); } catch { /* ignore */ }
        if (viteServer) {
            viteServer.kill();
        }
    },

    beforeSession() {
        const dataDir = process.env['GERONA_DATA_DIR'] ?? '';
        tauriDriver = spawn(
            path.resolve(os.homedir(), '.cargo', 'bin', 'tauri-driver'),
            ['--port', '4444'],
            {
                stdio: [null, process.stdout, process.stderr],
                env: { ...process.env, GERONA_DATA_DIR: dataDir },
            },
        );
        return new Promise(resolve => setTimeout(resolve, 500));
    },

    afterSession() {
        tauriDriver.kill();
    },
};
