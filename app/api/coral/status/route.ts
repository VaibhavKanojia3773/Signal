import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'

const execAsync = promisify(exec)

export async function GET() {
  const tests: Record<string, string> = {}
  
  // Test environment
  tests.APPDATA = process.env.APPDATA ?? 'NOT SET'
  tests.HOME = process.env.HOME ?? 'NOT SET'
  tests.PATH_excerpt = (process.env.PATH ?? '').slice(0, 200)
  tests.platform = process.platform
  
  // Test each coral path
  const paths = [
    'coral',
    'coral.exe',
    path.join(process.env.APPDATA ?? '', 'npm', 'coral.exe'),
    'C:\Users\HP\AppData\Roaming\npm\coral.exe',
    '/mnt/c/Users/HP/AppData/Roaming/npm/coral.exe',
    '/c/Users/HP/AppData/Roaming/npm/coral.exe',
  ]
  
  for (const p of paths) {
    if (!p || p === 'npm\coral.exe') continue
    try {
      const { stdout } = await execAsync(`"${p}" --version`, { timeout: 5000 })
      tests[`path_${p.slice(-30)}`] = `✓ ${stdout.trim()}`
    } catch (e) {
      tests[`path_${p.slice(-30)}`] = `✗ ${String(e).slice(0, 80)}`
    }
  }
  
  return Response.json(tests)
}
