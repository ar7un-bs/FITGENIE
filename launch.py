"""Windows localhost web preview with hosted Supabase Auth and Postgres."""
import asyncio, getpass, os, re, secrets, ssl, subprocess, time, urllib.request
from pathlib import Path
import asyncpg

root = Path(__file__).resolve().parent
backend = root / 'backend'
mobile = root / 'mobile'
ref = 'ugofuedsjbujidilcsla'
config = backend / '.env'
async def setup():
    if config.exists():
        return
    print('One-time setup. In Supabase click Connect > Session pooler.')
    raw = input('Paste the session pooler host only (aws-...pooler.supabase.com): ').strip()
    match = re.fullmatch(r'\baws-\d+-eu-central-1\.pooler\.supabase\.com\b', raw)
    if not match:
        raise SystemExit('Expected the Frankfurt session pooler host. Reopen START to try again.')
    host = match.group()
    db = await asyncpg.connect(host=host, port=5432, user='postgres.'+ref,
        database='postgres', ssl=ssl.create_default_context(), timeout=20,
        password=getpass.getpass('Supabase database password (hidden, never saved): '))
    try:
        async with db.transaction():
            for role, suffix in [('fit_api',''),('fit_worker','.worker')]:
                path = backend / ('.env'+suffix)
                if path.exists():
                    raise SystemExit('Existing configuration detected. Stopping to protect it.')
                if not await db.fetchval("select exists(select 1 from pg_catalog.pg_roles where rolname=$1 and not rolbypassrls)",role):
                    raise SystemExit('Missing FitGenie role.')
                password = secrets.token_urlsafe(36)
                await db.execute(f"ALTER ROLE {role} PASSWORD '{password}'")
                url=f'postgresql+asyncpg://{role}.{ref}:{password}@{host}:5432/postgres?ssl=verify-full'
                text='DATABASE_URL='+url+'\nSTORAGE_BACKEND=local\n'
                if role=='fit_api':
                    text+=''.join(line.removeprefix('EXPO_PUBLIC_') for line in (mobile/'.env.local').read_text().splitlines(True) if line.startswith('EXPO_PUBLIC_SUPABASE_'))
                (backend/('.env'+suffix+'.new')).write_text(text)
        for suffix in ('.worker',''):
            (backend/('.env'+suffix+'.new')).rename(backend/('.env'+suffix))
    finally:
        await db.close()

if __name__=='__main__':
    import sys
    asyncio.run(setup())
    api=subprocess.Popen([sys.executable,'-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8000'],cwd=backend)
    try:
        for _ in range(60):
            if api.poll() is not None:
                raise SystemExit('Server stopped. Check the database connection above.')
            try:
                with urllib.request.urlopen('http://127.0.0.1:8000/health',timeout=2) as r:
                    if r.status==200: break
            except OSError:
                time.sleep(1)
        else:
            raise SystemExit('API startup timed out.')
        subprocess.run(['npm.cmd','run','web','--','--localhost'],cwd=mobile,check=True)
    finally:
        api.terminate()
